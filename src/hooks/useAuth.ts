import { useCallback, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<{
    ok: boolean;
    errorMessage?: string;
  }> => {
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      return { ok: true };
    } catch (error) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return { ok: false };
      }
      if (code === 'auth/popup-blocked') {
        return {
          ok: false,
          errorMessage: 'المتصفح سد نافذة تسجيل الدخول، سمح بالـ Pop-up وعاود جرب',
        };
      }
      return {
        ok: false,
        errorMessage: 'وقع مشكل فـ تسجيل الدخول بجوجل، عاود جرب من بعد',
      };
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setAuthBusy(true);
    try {
      await firebaseSignOut(auth);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  return {
    user,
    authReady,
    authBusy,
    signInWithGoogle,
    signOut,
  };
}
