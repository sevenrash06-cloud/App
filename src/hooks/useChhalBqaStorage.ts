import { useCallback, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import {
  CreditEntry,
  CreditType,
  Expense,
  FIELD_LIMITS,
  STORAGE_KEYS,
  getTodayISO,
  normalizeDateISO,
} from '../types';

function readNumber(key: string): number {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? parseFloat(raw) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function readArray<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private browsing errors gracefully.
  }
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export function useChhalBqaStorage(user: User | null, authReady: boolean) {
  const [localBudget, setLocalBudget] = useState<number>(() =>
    readNumber(STORAGE_KEYS.budget),
  );
  const [localExpenses, setLocalExpenses] = useState<Expense[]>(() =>
    readArray<Expense>(STORAGE_KEYS.expenses),
  );
  const [localCredits, setLocalCredits] = useState<CreditEntry[]>(() =>
    readArray<CreditEntry>(STORAGE_KEYS.credits),
  );

  const [cloudBudget, setCloudBudget] = useState<number>(0);
  const [cloudExpenses, setCloudExpenses] = useState<Expense[]>([]);
  const [cloudCredits, setCloudCredits] = useState<CreditEntry[]>([]);
  const [cloudReady, setCloudReady] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [canImportLocal, setCanImportLocal] = useState(false);
  const [importDismissedForUid, setImportDismissedForUid] = useState<string | null>(
    null,
  );
  const parentEnsuredForUid = useRef<string | null>(null);

  const uid = user?.uid ?? null;
  const isCloudMode = Boolean(authReady && uid);

  // Persist local state when offline / signed out
  useEffect(() => {
    writeStorage(STORAGE_KEYS.budget, String(localBudget));
  }, [localBudget]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.expenses, JSON.stringify(localExpenses));
  }, [localExpenses]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.credits, JSON.stringify(localCredits));
  }, [localCredits]);

  // Ensure /users/{uid} parent document exists before subcollection writes
  const ensureUserDoc = useCallback(
    async (targetUid: string, initialBudget = 0) => {
      if (parentEnsuredForUid.current === targetUid) return;
      const userPath = `users/${targetUid}`;
      const userRef = doc(db, 'users', targetUid);
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const safeBudget = Math.min(
            Math.max(0, Number.isFinite(initialBudget) ? initialBudget : 0),
            FIELD_LIMITS.maxAmount,
          );
          await setDoc(userRef, {
            ownerId: targetUid,
            budget: Math.round(safeBudget * 100) / 100,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        parentEnsuredForUid.current = targetUid;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, userPath);
      }
    },
    [],
  );

  // Subscribe to Firestore live updates when signed in
  useEffect(() => {
    if (!authReady || !uid) {
      setCloudReady(false);
      setCloudBudget(0);
      setCloudExpenses([]);
      setCloudCredits([]);
      setCanImportLocal(false);
      parentEnsuredForUid.current = null;
      return;
    }

    let cancelled = false;
    setCloudReady(false);

    let budgetLoaded = false;
    let expensesLoaded = false;
    let creditsLoaded = false;
    let latestBudget = 0;
    let latestExpensesCount = 0;
    let latestCreditsCount = 0;

    const evaluateImportOffer = () => {
      if (!budgetLoaded || !expensesLoaded || !creditsLoaded || cancelled) return;
      setCloudReady(true);
      const hasLocalData =
        readNumber(STORAGE_KEYS.budget) > 0 ||
        readArray<Expense>(STORAGE_KEYS.expenses).length > 0 ||
        readArray<CreditEntry>(STORAGE_KEYS.credits).length > 0;
      const isCloudEmpty =
        latestBudget === 0 && latestExpensesCount === 0 && latestCreditsCount === 0;
      if (hasLocalData && isCloudEmpty && importDismissedForUid !== uid) {
        setCanImportLocal(true);
      } else {
        setCanImportLocal(false);
      }
    };

    const userDocRef = doc(db, 'users', uid);
    const unsubBudget = onSnapshot(
      userDocRef,
      (snap) => {
        if (cancelled) return;
        if (snap.exists()) {
          parentEnsuredForUid.current = uid;
          const val = Number(snap.data().budget);
          latestBudget = Number.isFinite(val) && val >= 0 ? val : 0;
          setCloudBudget(latestBudget);
        } else {
          latestBudget = 0;
          setCloudBudget(0);
        }
        budgetLoaded = true;
        evaluateImportOffer();
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${uid}`);
      },
    );

    const expensesPath = `users/${uid}/expenses`;
    const expensesQuery = query(
      collection(db, 'users', uid, 'expenses'),
      where('ownerId', '==', uid),
      limit(200),
    );
    const unsubExpenses = onSnapshot(
      expensesQuery,
      (snap) => {
        if (cancelled) return;
        const list: Expense[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            docId: d.id,
            amount: Number(data.amount) || 0,
            icon: String(data.icon || '🎲'),
            category: String(data.category || 'أخرى'),
            note: String(data.note || data.category || 'أخرى'),
            date: typeof data.date === 'string' ? data.date : undefined,
            clientOrder: Number(data.clientOrder) || 0,
          };
        });
        list.sort((a, b) => (b.clientOrder || 0) - (a.clientOrder || 0));
        latestExpensesCount = list.length;
        setCloudExpenses(list);
        expensesLoaded = true;
        evaluateImportOffer();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, expensesPath);
      },
    );

    const creditsPath = `users/${uid}/credits`;
    const creditsQuery = query(
      collection(db, 'users', uid, 'credits'),
      where('ownerId', '==', uid),
      limit(200),
    );
    const unsubCredits = onSnapshot(
      creditsQuery,
      (snap) => {
        if (cancelled) return;
        const list: CreditEntry[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            docId: d.id,
            type: data.type === 'i_owe' ? 'i_owe' : 'to_me',
            name: String(data.name || ''),
            amount: Number(data.amount) || 0,
            note: typeof data.note === 'string' ? data.note : undefined,
            date: typeof data.date === 'string' ? data.date : undefined,
            clientOrder: Number(data.clientOrder) || 0,
          };
        });
        list.sort((a, b) => (b.clientOrder || 0) - (a.clientOrder || 0));
        latestCreditsCount = list.length;
        setCloudCredits(list);
        creditsLoaded = true;
        evaluateImportOffer();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, creditsPath);
      },
    );

    return () => {
      cancelled = true;
      unsubBudget();
      unsubExpenses();
      unsubCredits();
    };
  }, [authReady, uid, importDismissedForUid]);

  const budget = isCloudMode ? cloudBudget : localBudget;
  const expenses = isCloudMode ? cloudExpenses : localExpenses;
  const credits = isCloudMode ? cloudCredits : localCredits;

  const saveBudget = useCallback(
    async (value: number) => {
      if (!Number.isFinite(value) || value < 0) return;
      const safeVal = Math.min(
        Math.round(value * 100) / 100,
        FIELD_LIMITS.maxAmount,
      );
      if (!isCloudMode || !uid) {
        setLocalBudget(safeVal);
        return;
      }

      setSyncing(true);
      const userPath = `users/${uid}`;
      const userRef = doc(db, 'users', uid);
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          await setDoc(userRef, {
            ownerId: uid,
            budget: safeVal,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(userRef, {
            budget: safeVal,
            updatedAt: serverTimestamp(),
          });
        }
        parentEnsuredForUid.current = uid;
        setCanImportLocal(false);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, userPath);
      } finally {
        setSyncing(false);
      }
    },
    [isCloudMode, uid],
  );

  const addExpense = useCallback(
    async (payload: {
      amount: number;
      icon: string;
      category: string;
      note: string;
      date?: string;
    }): Promise<Expense | null> => {
      if (!Number.isFinite(payload.amount) || payload.amount <= 0) return null;
      const safeAmount = Math.min(
        Math.round(payload.amount * 100) / 100,
        FIELD_LIMITS.maxAmount,
      );
      const safeCategory =
        clampString(payload.category, FIELD_LIMITS.maxCategoryLen) || 'أخرى';
      const safeIcon = clampString(payload.icon, FIELD_LIMITS.maxIconLen) || '🎲';
      const safeNote =
        clampString(payload.note, FIELD_LIMITS.maxNoteLen) || safeCategory;
      const safeDate = normalizeDateISO(payload.date);
      const clientOrder = Date.now();

      if (!isCloudMode || !uid) {
        const entry: Expense = {
          id: clientOrder + Math.floor(Math.random() * 1000),
          amount: safeAmount,
          icon: safeIcon,
          category: safeCategory,
          note: safeNote,
          date: safeDate,
          clientOrder,
        };
        setLocalExpenses((prev) => [entry, ...prev]);
        return entry;
      }

      setSyncing(true);
      const expenseId = makeDocId('exp');
      const expPath = `users/${uid}/expenses/${expenseId}`;
      try {
        await ensureUserDoc(uid, 0);
        await setDoc(doc(db, 'users', uid, 'expenses', expenseId), {
          ownerId: uid,
          amount: safeAmount,
          icon: safeIcon,
          category: safeCategory,
          note: safeNote,
          date: safeDate,
          clientOrder,
          createdAt: serverTimestamp(),
        });
        setCanImportLocal(false);
        return {
          id: expenseId,
          docId: expenseId,
          amount: safeAmount,
          icon: safeIcon,
          category: safeCategory,
          note: safeNote,
          date: safeDate,
          clientOrder,
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, expPath);
      } finally {
        setSyncing(false);
      }
    },
    [isCloudMode, uid, ensureUserDoc],
  );

  const deleteExpense = useCallback(
    async (
      id: number | string,
    ): Promise<{ removed: Expense; index: number } | null> => {
      if (!isCloudMode || !uid) {
        let result: { removed: Expense; index: number } | null = null;
        setLocalExpenses((prev) => {
          const index = prev.findIndex((item) => item.id === id);
          if (index === -1) return prev;
          result = { removed: prev[index], index };
          return prev.filter((item) => item.id !== id);
        });
        return result;
      }

      const index = cloudExpenses.findIndex((item) => item.id === id);
      if (index === -1) return null;
      const removed = cloudExpenses[index];
      const targetDocId = removed.docId || String(removed.id);
      const expPath = `users/${uid}/expenses/${targetDocId}`;

      setSyncing(true);
      try {
        await deleteDoc(doc(db, 'users', uid, 'expenses', targetDocId));
        return { removed, index };
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, expPath);
      } finally {
        setSyncing(false);
      }
    },
    [isCloudMode, uid, cloudExpenses],
  );

  const restoreExpense = useCallback(
    async (removed: Expense, index: number) => {
      if (!isCloudMode || !uid) {
        setLocalExpenses((prev) => {
          if (prev.some((e) => e.id === removed.id)) return prev;
          const next = [...prev];
          next.splice(Math.min(Math.max(0, index), next.length), 0, removed);
          return next;
        });
        return;
      }

      const expenseId = removed.docId || makeDocId('exp');
      const expPath = `users/${uid}/expenses/${expenseId}`;
      setSyncing(true);
      try {
        await ensureUserDoc(uid, 0);
        const safeCategory =
          clampString(removed.category, FIELD_LIMITS.maxCategoryLen) || 'أخرى';
        await setDoc(doc(db, 'users', uid, 'expenses', expenseId), {
          ownerId: uid,
          amount: Math.min(Math.max(0.01, removed.amount), FIELD_LIMITS.maxAmount),
          icon: clampString(removed.icon, FIELD_LIMITS.maxIconLen) || '🎲',
          category: safeCategory,
          note: clampString(removed.note, FIELD_LIMITS.maxNoteLen) || safeCategory,
          date: normalizeDateISO(removed.date),
          clientOrder: removed.clientOrder || Date.now(),
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, expPath);
      } finally {
        setSyncing(false);
      }
    },
    [isCloudMode, uid, ensureUserDoc],
  );

  const clearExpenses = useCallback(async (): Promise<Expense[]> => {
    if (!isCloudMode || !uid) {
      let backup: Expense[] = [];
      setLocalExpenses((prev) => {
        backup = prev;
        return [];
      });
      return backup;
    }

    const backup = [...cloudExpenses];
    if (backup.length === 0) return backup;

    setSyncing(true);
    const basePath = `users/${uid}/expenses`;
    try {
      const batch = writeBatch(db);
      for (const item of backup) {
        const docId = item.docId || String(item.id);
        batch.delete(doc(db, 'users', uid, 'expenses', docId));
      }
      await batch.commit();
      return backup;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, basePath);
    } finally {
      setSyncing(false);
    }
  }, [isCloudMode, uid, cloudExpenses]);

  const restoreAllExpenses = useCallback(
    async (backup: Expense[]) => {
      if (!isCloudMode || !uid) {
        setLocalExpenses(backup);
        return;
      }
      if (backup.length === 0) return;

      setSyncing(true);
      const basePath = `users/${uid}/expenses`;
      try {
        await ensureUserDoc(uid, 0);
        const batch = writeBatch(db);
        for (const item of backup) {
          const docId = item.docId || makeDocId('exp');
          const safeCategory =
            clampString(item.category, FIELD_LIMITS.maxCategoryLen) || 'أخرى';
          batch.set(doc(db, 'users', uid, 'expenses', docId), {
            ownerId: uid,
            amount: Math.min(Math.max(0.01, item.amount), FIELD_LIMITS.maxAmount),
            icon: clampString(item.icon, FIELD_LIMITS.maxIconLen) || '🎲',
            category: safeCategory,
            note: clampString(item.note, FIELD_LIMITS.maxNoteLen) || safeCategory,
            date: normalizeDateISO(item.date),
            clientOrder: item.clientOrder || Date.now(),
            createdAt: serverTimestamp(),
          });
        }
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, basePath);
      } finally {
        setSyncing(false);
      }
    },
    [isCloudMode, uid, ensureUserDoc],
  );

  const addCredit = useCallback(
    async (payload: {
      type: CreditType;
      name: string;
      amount: number;
      note?: string;
      date?: string;
    }): Promise<CreditEntry | null> => {
      const safeName = clampString(payload.name, FIELD_LIMITS.maxNameLen);
      if (!safeName || !Number.isFinite(payload.amount) || payload.amount <= 0) {
        return null;
      }
      const safeAmount = Math.min(
        Math.round(payload.amount * 100) / 100,
        FIELD_LIMITS.maxAmount,
      );
      const safeNote = payload.note
        ? clampString(payload.note, FIELD_LIMITS.maxNoteLen)
        : '';
      const safeDate = normalizeDateISO(payload.date);
      const clientOrder = Date.now();

      if (!isCloudMode || !uid) {
        const entry: CreditEntry = {
          id: clientOrder + Math.floor(Math.random() * 1000),
          type: payload.type,
          name: safeName,
          amount: safeAmount,
          note: safeNote || undefined,
          date: safeDate,
          clientOrder,
        };
        setLocalCredits((prev) => [entry, ...prev]);
        return entry;
      }

      setSyncing(true);
      const creditId = makeDocId('crd');
      const creditPath = `users/${uid}/credits/${creditId}`;
      try {
        await ensureUserDoc(uid, 0);
        const docPayload: Record<string, unknown> = {
          ownerId: uid,
          type: payload.type,
          name: safeName,
          amount: safeAmount,
          date: safeDate,
          clientOrder,
          createdAt: serverTimestamp(),
        };
        if (safeNote) {
          docPayload.note = safeNote;
        }
        await setDoc(doc(db, 'users', uid, 'credits', creditId), docPayload);
        setCanImportLocal(false);
        return {
          id: creditId,
          docId: creditId,
          type: payload.type,
          name: safeName,
          amount: safeAmount,
          note: safeNote || undefined,
          date: safeDate,
          clientOrder,
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, creditPath);
      } finally {
        setSyncing(false);
      }
    },
    [isCloudMode, uid, ensureUserDoc],
  );

  const settleCredit = useCallback(
    async (
      id: number | string,
    ): Promise<{ removed: CreditEntry; index: number } | null> => {
      if (!isCloudMode || !uid) {
        let result: { removed: CreditEntry; index: number } | null = null;
        setLocalCredits((prev) => {
          const index = prev.findIndex((item) => item.id === id);
          if (index === -1) return prev;
          result = { removed: prev[index], index };
          return prev.filter((item) => item.id !== id);
        });
        return result;
      }

      const index = cloudCredits.findIndex((item) => item.id === id);
      if (index === -1) return null;
      const removed = cloudCredits[index];
      const targetDocId = removed.docId || String(removed.id);
      const creditPath = `users/${uid}/credits/${targetDocId}`;

      setSyncing(true);
      try {
        await deleteDoc(doc(db, 'users', uid, 'credits', targetDocId));
        return { removed, index };
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, creditPath);
      } finally {
        setSyncing(false);
      }
    },
    [isCloudMode, uid, cloudCredits],
  );

  const restoreCredit = useCallback(
    async (removed: CreditEntry, index: number) => {
      if (!isCloudMode || !uid) {
        setLocalCredits((prev) => {
          if (prev.some((c) => c.id === removed.id)) return prev;
          const next = [...prev];
          next.splice(Math.min(Math.max(0, index), next.length), 0, removed);
          return next;
        });
        return;
      }

      const creditId = removed.docId || makeDocId('crd');
      const creditPath = `users/${uid}/credits/${creditId}`;
      setSyncing(true);
      try {
        await ensureUserDoc(uid, 0);
        const docPayload: Record<string, unknown> = {
          ownerId: uid,
          type: removed.type,
          name: clampString(removed.name, FIELD_LIMITS.maxNameLen) || 'شخص',
          amount: Math.min(Math.max(0.01, removed.amount), FIELD_LIMITS.maxAmount),
          date: normalizeDateISO(removed.date),
          clientOrder: removed.clientOrder || Date.now(),
          createdAt: serverTimestamp(),
        };
        const safeNote = removed.note
          ? clampString(removed.note, FIELD_LIMITS.maxNoteLen)
          : '';
        if (safeNote) {
          docPayload.note = safeNote;
        }
        await setDoc(doc(db, 'users', uid, 'credits', creditId), docPayload);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, creditPath);
      } finally {
        setSyncing(false);
      }
    },
    [isCloudMode, uid, ensureUserDoc],
  );

  const importLocalToCloud = useCallback(async () => {
    if (!uid) return false;
    setSyncing(true);
    try {
      const savedBudget = readNumber(STORAGE_KEYS.budget);
      const savedExpenses = readArray<Expense>(STORAGE_KEYS.expenses).slice(0, 150);
      const savedCredits = readArray<CreditEntry>(STORAGE_KEYS.credits).slice(0, 150);

      await ensureUserDoc(uid, savedBudget);
      if (savedBudget > 0) {
        await updateDoc(doc(db, 'users', uid), {
          budget: Math.min(savedBudget, FIELD_LIMITS.maxAmount),
          updatedAt: serverTimestamp(),
        });
      }

      const batch = writeBatch(db);
      savedExpenses.forEach((item, idx) => {
        const expId = makeDocId(`imp_e${idx}`);
        const safeCategory =
          clampString(item.category, FIELD_LIMITS.maxCategoryLen) || 'أخرى';
        batch.set(doc(db, 'users', uid, 'expenses', expId), {
          ownerId: uid,
          amount: Math.min(Math.max(0.01, item.amount), FIELD_LIMITS.maxAmount),
          icon: clampString(item.icon, FIELD_LIMITS.maxIconLen) || '🎲',
          category: safeCategory,
          note: clampString(item.note, FIELD_LIMITS.maxNoteLen) || safeCategory,
          date: normalizeDateISO(item.date),
          clientOrder: item.clientOrder || Date.now() - idx,
          createdAt: serverTimestamp(),
        });
      });

      savedCredits.forEach((item, idx) => {
        const crdId = makeDocId(`imp_c${idx}`);
        const docPayload: Record<string, unknown> = {
          ownerId: uid,
          type: item.type === 'i_owe' ? 'i_owe' : 'to_me',
          name: clampString(item.name, FIELD_LIMITS.maxNameLen) || 'شخص',
          amount: Math.min(Math.max(0.01, item.amount), FIELD_LIMITS.maxAmount),
          date: normalizeDateISO(item.date),
          clientOrder: item.clientOrder || Date.now() - idx,
          createdAt: serverTimestamp(),
        };
        const safeNote = item.note
          ? clampString(item.note, FIELD_LIMITS.maxNoteLen)
          : '';
        if (safeNote) {
          docPayload.note = safeNote;
        }
        batch.set(doc(db, 'users', uid, 'credits', crdId), docPayload);
      });

      if (savedExpenses.length > 0 || savedCredits.length > 0) {
        await batch.commit();
      }
      setCanImportLocal(false);
      setImportDismissedForUid(uid);
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    } finally {
      setSyncing(false);
    }
  }, [uid, ensureUserDoc]);

  const dismissLocalImport = useCallback(() => {
    if (uid) setImportDismissedForUid(uid);
    setCanImportLocal(false);
  }, [uid]);

  const exportExpensesCSV = useCallback(() => {
    const header = ['التاريخ', 'الفئة', 'الوصف', 'المبلغ (درهم)'];
    const escapeCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const rows = expenses.map((e) => [
      e.date || '',
      escapeCell(e.category),
      escapeCell(e.note),
      String(e.amount),
    ]);
    const csvContent =
      '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `chhal-bqa-${getTodayISO()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [expenses]);

  return {
    budget,
    expenses,
    credits,
    isCloudMode,
    cloudReady,
    syncing,
    canImportLocal,
    importLocalToCloud,
    dismissLocalImport,
    saveBudget,
    addExpense,
    deleteExpense,
    restoreExpense,
    clearExpenses,
    restoreAllExpenses,
    addCredit,
    settleCredit,
    restoreCredit,
    exportExpensesCSV,
  };
}
