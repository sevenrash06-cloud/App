import { User } from 'firebase/auth';
import {
  Cloud,
  CloudOff,
  Loader2,
  LogOut,
  Moon,
  Sun,
  Upload,
} from 'lucide-react';
import { ThemeMode } from '../hooks/useTheme';

interface UtilityBarProps {
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  cloudReady: boolean;
  syncing: boolean;
  theme: ThemeMode;
  canImportLocal: boolean;
  onToggleTheme: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onImportLocal: () => void;
  onDismissImport: () => void;
}

export function UtilityBar({
  user,
  authReady,
  authBusy,
  cloudReady,
  syncing,
  theme,
  canImportLocal,
  onToggleTheme,
  onSignIn,
  onSignOut,
  onImportLocal,
  onDismissImport,
}: UtilityBarProps) {
  return (
    <div className="mb-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Cloud Sync / Account control */}
        <div className="flex min-w-0 items-center gap-2">
          {!authReady ? (
            <div className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>جاري التحقق من الحساب...</span>
            </div>
          ) : user ? (
            <div className="flex min-w-0 items-center gap-2.5">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'صورة الحساب'}
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 shrink-0 rounded-full border border-slate-200 object-cover dark:border-slate-700"
                />
              ) : (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                  {(user.displayName || user.email || 'م').slice(0, 1)}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                  {user.displayName || user.email}
                </p>
                <p className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {syncing || !cloudReady ? (
                    <>
                      <Loader2
                        className="h-3 w-3 animate-spin text-teal-600 dark:text-teal-400"
                        aria-hidden="true"
                      />
                      <span>جاري المزامنة</span>
                    </>
                  ) : (
                    <>
                      <Cloud
                        className="h-3 w-3 text-teal-700 dark:text-teal-400"
                        aria-hidden="true"
                      />
                      <span>محفوظ فالسحابة</span>
                    </>
                  )}
                </p>
              </div>
              <button
                type="button"
                disabled={authBusy}
                onClick={onSignOut}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>خروج</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={authBusy}
                onClick={onSignIn}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 transition-colors hover:border-teal-300 hover:bg-teal-50/50 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-teal-700 dark:hover:bg-teal-950/40"
              >
                {authBusy ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin text-teal-700 dark:text-teal-400"
                    aria-hidden="true"
                  />
                ) : (
                  <Cloud
                    className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400"
                    aria-hidden="true"
                  />
                )}
                <span>دخول بجوجل للمزامنة</span>
              </button>
              <span className="hidden items-center gap-1 text-xs text-slate-500 sm:inline-flex dark:text-slate-400">
                <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>محفوظ محلياً على جهازك</span>
              </span>
            </div>
          )}
        </div>

        {/* Light / Dark Mode toggle */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'تفعيل الوضع النهاري' : 'تفعيل الوضع الليلي'}
          className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <span>الوضع النهاري</span>
            </>
          ) : (
            <>
              <Moon className="h-4 w-4 text-slate-600" aria-hidden="true" />
              <span>الوضع الليلي</span>
            </>
          )}
        </button>
      </div>

      {/* One-time migration offer banner when user has local data and empty cloud account */}
      {canImportLocal && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm dark:border-teal-900/80 dark:bg-teal-950/50">
          <div className="flex min-w-0 items-center gap-2 text-teal-900 dark:text-teal-200">
            <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="font-medium">
              عندك بيانات محفوظة محلياً، واش تبغي تنقلها لحسابك فالسحابة؟
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              disabled={syncing}
              onClick={onImportLocal}
              className="min-h-[36px] whitespace-nowrap rounded-lg bg-teal-700 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-60"
            >
              نقل البيانات
            </button>
            <button
              type="button"
              onClick={onDismissImport}
              className="min-h-[36px] whitespace-nowrap rounded-lg px-2.5 text-xs font-semibold text-teal-800 hover:bg-teal-100/70 dark:text-teal-300 dark:hover:bg-teal-900/60"
            >
              لا، شكرا
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
