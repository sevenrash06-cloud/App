import { RotateCcw, X } from 'lucide-react';

export interface ToastData {
  id: number;
  message: string;
  onUndo?: () => void;
}

interface ToastProps {
  toast: ToastData | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-toast-in fixed bottom-20 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-lg lg:bottom-6 dark:border dark:border-slate-700 dark:bg-slate-800"
    >
      <span className="truncate font-medium">{toast.message}</span>
      <div className="flex shrink-0 items-center gap-1">
        {toast.onUndo && (
          <button
            type="button"
            onClick={() => {
              toast.onUndo?.();
              onDismiss();
            }}
            className="inline-flex min-h-[34px] items-center gap-1 whitespace-nowrap rounded-lg bg-teal-600 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-teal-500"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>تراجع</span>
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="إغلاق الإشعار"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
