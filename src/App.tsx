import { useCallback, useEffect, useRef, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { CreditModal } from './components/CreditModal';
import { CreditView } from './components/CreditView';
import { ExpenseModal } from './components/ExpenseModal';
import { ExpensesView } from './components/ExpensesView';
import { StatsView } from './components/StatsView';
import { Toast, ToastData } from './components/Toast';
import { TopBar } from './components/TopBar';
import { UtilityBar } from './components/UtilityBar';
import { useAuth } from './hooks/useAuth';
import { useChhalBqaStorage } from './hooks/useChhalBqaStorage';
import { useTheme } from './hooks/useTheme';
import { TabId, formatMAD } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [creditModalOpen, setCreditModalOpen] = useState(false);
  const [toast, setToast] = useState<ToastData | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const { theme, toggleTheme } = useTheme();
  const { user, authReady, authBusy, signInWithGoogle, signOut } = useAuth();

  const {
    budget,
    expenses,
    credits,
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
  } = useChhalBqaStorage(user, authReady);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback((message: string, onUndo?: () => void) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message, onUndo });
    toastTimerRef.current = window.setTimeout(
      () => {
        setToast(null);
        toastTimerRef.current = null;
      },
      onUndo ? 5500 : 3200,
    );
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handlePrimaryAction = () => {
    if (activeTab === 'credit') {
      setCreditModalOpen(true);
    } else {
      setExpenseModalOpen(true);
    }
  };

  const handleSignIn = async () => {
    const res = await signInWithGoogle();
    if (res.ok) {
      showToast('مرحبا بيك! دابا بياناتك كتتزامن فالسحابة');
    } else if (res.errorMessage) {
      showToast(res.errorMessage);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    showToast('خرجتي من الحساب، رجعتي للوضع المحلي');
  };

  const handleImportLocal = async () => {
    try {
      const ok = await importLocalToCloud();
      if (ok) {
        showToast('تنقلات البيانات ديالك للسحابة بنجاح');
      }
    } catch {
      showToast('وقع مشكل فـ نقل البيانات، عاود جرب');
    }
  };

  const handleSaveBudget = async (value: number) => {
    try {
      await saveBudget(value);
      showToast(`تبدلات الميزانية: ${formatMAD(value)}`);
    } catch {
      showToast('تعذر حفظ الميزانية دابا، عاود جرب');
    }
  };

  const handleAddExpense = async (payload: {
    amount: number;
    icon: string;
    category: string;
    note: string;
    date: string;
  }) => {
    try {
      const added = await addExpense(payload);
      if (added) {
        showToast(`تقيد مصروف ${formatMAD(added.amount)}`);
      }
    } catch {
      showToast('تعذر حفظ المصروف دابا، عاود جرب');
    }
  };

  const handleDeleteExpense = async (id: number | string) => {
    try {
      const result = await deleteExpense(id);
      if (result) {
        showToast(`تم مسح "${result.removed.note}"`, () => {
          void restoreExpense(result.removed, result.index);
        });
      }
    } catch {
      showToast('تعذر مسح المصروف دابا، عاود جرب');
    }
  };

  const handleClearExpenses = async () => {
    try {
      const backup = await clearExpenses();
      if (backup.length > 0) {
        showToast('تم تصفير مصاريف الشهر', () => {
          void restoreAllExpenses(backup);
        });
      }
    } catch {
      showToast('تعذر تصفير المصاريف دابا، عاود جرب');
    }
  };

  const handleAddCredit = async (payload: {
    type: 'to_me' | 'i_owe';
    name: string;
    amount: number;
    note?: string;
    date: string;
  }) => {
    try {
      const added = await addCredit(payload);
      if (added) {
        showToast(`تقيد كريدي مع ${added.name}`);
      }
    } catch {
      showToast('تعذر حفظ الكريدي دابا، عاود جرب');
    }
  };

  const handleSettleCredit = async (id: number | string) => {
    try {
      const result = await settleCredit(id);
      if (result) {
        showToast(`تخلص الحساب مع ${result.removed.name}`, () => {
          void restoreCredit(result.removed, result.index);
        });
      }
    } catch {
      showToast('تعذر تحديث حالة الكريدي دابا، عاود جرب');
    }
  };

  const handleExportCSV = () => {
    exportExpensesCSV();
    showToast('تم تحميل ملف CSV ديال المصاريف');
  };

  return (
    <div className="min-h-screen bg-[#f4f6f8] text-slate-900 transition-colors duration-150 dark:bg-slate-950 dark:text-slate-100">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onPrimaryAction={handlePrimaryAction}
      />

      <main className="mx-auto max-w-6xl px-4 pt-4 pb-24 sm:px-6 sm:pt-6 lg:pb-12">
        <UtilityBar
          user={user}
          authReady={authReady}
          authBusy={authBusy}
          cloudReady={cloudReady}
          syncing={syncing}
          theme={theme}
          canImportLocal={canImportLocal}
          onToggleTheme={toggleTheme}
          onSignIn={() => void handleSignIn()}
          onSignOut={() => void handleSignOut()}
          onImportLocal={() => void handleImportLocal()}
          onDismissImport={dismissLocalImport}
        />

        {activeTab === 'home' && (
          <ExpensesView
            budget={budget}
            expenses={expenses}
            onSaveBudget={(val) => void handleSaveBudget(val)}
            onOpenExpenseModal={() => setExpenseModalOpen(true)}
            onDeleteExpense={(id) => void handleDeleteExpense(id)}
          />
        )}

        {activeTab === 'stats' && (
          <StatsView
            budget={budget}
            expenses={expenses}
            onExportCSV={handleExportCSV}
            onClearExpenses={() => void handleClearExpenses()}
            onOpenExpenseModal={() => setExpenseModalOpen(true)}
          />
        )}

        {activeTab === 'credit' && (
          <CreditView
            credits={credits}
            onOpenCreditModal={() => setCreditModalOpen(true)}
            onSettleCredit={(id) => void handleSettleCredit(id)}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />

      <ExpenseModal
        open={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        onAdd={(payload) => void handleAddExpense(payload)}
      />

      <CreditModal
        open={creditModalOpen}
        onClose={() => setCreditModalOpen(false)}
        onAdd={(payload) => void handleAddCredit(payload)}
      />

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
