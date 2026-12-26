import { FormEvent, useEffect, useRef, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, X } from 'lucide-react';
import { CreditType, FIELD_LIMITS, getTodayISO } from '../types';

interface CreditModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (payload: {
    type: CreditType;
    name: string;
    amount: number;
    note?: string;
    date: string;
  }) => void;
}

export function CreditModal({ open, onClose, onAdd }: CreditModalProps) {
  const [type, setType] = useState<CreditType>('to_me');
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [error, setError] = useState('');
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setError('');
    setDate(getTodayISO());
    const timer = window.setTimeout(() => {
      nameRef.current?.focus();
    }, 60);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const numeric = parseFloat(amount);
    if (!cleanName) {
      setError('كتب سمية الشخص أولا');
      return;
    }
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError('كتب مبلغ صحيح أكبر من 0 درهم');
      return;
    }
    if (numeric > FIELD_LIMITS.maxAmount) {
      setError('المبلغ كبير بزاف');
      return;
    }
    onAdd({
      type,
      name: cleanName,
      amount: numeric,
      note: note.trim() || undefined,
      date,
    });
    setName('');
    setAmount('');
    setNote('');
    setType('to_me');
    setError('');
    onClose();
  };

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-[2px] sm:items-center sm:p-4 dark:bg-black/70"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="creditModalTitle"
    >
      <div className="animate-sheet-up pb-safe w-full max-w-md rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6 dark:border dark:border-slate-800 dark:bg-slate-900">
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700"
        />

        <div className="flex items-center justify-between gap-3">
          <h2
            id="creditModalTitle"
            className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
          >
            قيد كريدي جديد
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Type segmented buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setType('to_me')}
              aria-pressed={type === 'to_me'}
              className={`flex min-h-[54px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold transition-colors sm:text-sm ${
                type === 'to_me'
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <ArrowDownLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">سلفتو (ليّ)</span>
            </button>
            <button
              type="button"
              onClick={() => setType('i_owe')}
              aria-pressed={type === 'i_owe'}
              className={`flex min-h-[54px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold transition-colors sm:text-sm ${
                type === 'i_owe'
                  ? 'border-red-600 bg-red-50 text-red-800 dark:border-red-500 dark:bg-red-950/60 dark:text-red-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">تسلفت منو (عليّ)</span>
            </button>
          </div>

          <div>
            <label
              htmlFor="creditPersonName"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              سمية الشخص
            </label>
            <input
              ref={nameRef}
              id="creditPersonName"
              type="text"
              maxLength={FIELD_LIMITS.maxNameLen}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="مثلا: كريم"
              className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="creditAmountInput"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                المبلغ بالدرهم
              </label>
              <input
                id="creditAmountInput"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (error) setError('');
                }}
                placeholder="مثلا: 150"
                className="tabular-nums min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base font-bold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>
            <div>
              <label
                htmlFor="creditDateInput"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                التاريخ
              </label>
              <input
                id="creditDateInput"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="tabular-nums min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="creditNoteInput"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              ملاحظة (اختياري)
            </label>
            <input
              id="creditNoteInput"
              type="text"
              maxLength={FIELD_LIMITS.maxNoteLen}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثلا: باش يخلص الكوموند"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              className="min-h-[48px] flex-1 rounded-xl bg-teal-700 px-5 text-sm font-bold text-white transition-colors hover:bg-teal-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:bg-teal-600 dark:hover:bg-teal-500 dark:focus-visible:ring-offset-slate-900"
            >
              حفظ فالدفتـر
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] rounded-xl bg-slate-100 px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
