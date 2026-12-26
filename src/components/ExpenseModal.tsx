import { FormEvent, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { CATEGORIES, CategoryMeta, FIELD_LIMITS, getTodayISO } from '../types';
import { CategoryIcon } from './CategoryIcon';

interface ExpenseModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (payload: {
    amount: number;
    icon: string;
    category: string;
    note: string;
    date: string;
  }) => void;
}

const QUICK_AMOUNTS = [10, 20, 50, 100];

export function ExpenseModal({ open, onClose, onAdd }: ExpenseModalProps) {
  const [amount, setAmount] = useState('');
  const [selectedCat, setSelectedCat] = useState<CategoryMeta>(CATEGORIES[0]);
  const [note, setNote] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [error, setError] = useState('');
  const amountRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setError('');
    setDate(getTodayISO());
    const timer = window.setTimeout(() => {
      amountRef.current?.focus();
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

  const handleQuickAdd = (value: number) => {
    const current = parseFloat(amount);
    const next = Number.isFinite(current) && current > 0 ? current + value : value;
    setAmount(String(next));
    if (error) setError('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError('كتب ثمن صحيح أكبر من 0 درهم');
      return;
    }
    if (numeric > FIELD_LIMITS.maxAmount) {
      setError('المبلغ كبير بزاف');
      return;
    }
    onAdd({
      amount: numeric,
      icon: selectedCat.icon,
      category: selectedCat.name,
      note,
      date,
    });
    setAmount('');
    setNote('');
    setSelectedCat(CATEGORIES[0]);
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
      aria-labelledby="expenseModalTitle"
    >
      <div className="animate-sheet-up pb-safe w-full max-w-md rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6 dark:border dark:border-slate-800 dark:bg-slate-900">
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700"
        />

        <div className="flex items-center justify-between gap-3">
          <h2
            id="expenseModalTitle"
            className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
          >
            شنو شريتي دابا؟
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
          {/* Amount */}
          <div>
            <label
              htmlFor="expenseAmountInput"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              الثمن بالدرهم
            </label>
            <input
              ref={amountRef}
              id="expenseAmountInput"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                if (error) setError('');
              }}
              placeholder="مثلا: 25"
              className="tabular-nums min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-4 text-lg font-bold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            <div className="mt-2 flex items-center gap-1.5">
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleQuickAdd(val)}
                  className="tabular-nums min-h-[34px] flex-1 rounded-lg bg-slate-100 text-xs font-semibold text-slate-700 transition-colors hover:bg-teal-50 hover:text-teal-800 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-teal-950 dark:hover:text-teal-300"
                >
                  +{val}
                </button>
              ))}
            </div>
            {error && (
              <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                {error}
              </p>
            )}
          </div>

          {/* Categories */}
          <div>
            <span className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              الفئة
            </span>
            <div className="grid grid-cols-4 gap-2">
              {CATEGORIES.map((cat) => {
                const selected = selectedCat.name === cat.name;
                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => setSelectedCat(cat)}
                    aria-pressed={selected}
                    className={`flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-xl border p-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                      selected
                        ? 'border-teal-600 bg-teal-50 text-teal-900 dark:border-teal-500 dark:bg-teal-950/60 dark:text-teal-200'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <CategoryIcon category={cat.name} size="sm" />
                    <span className="whitespace-nowrap">{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Note & Date */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="expenseNoteInput"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                ملاحظة صغيرة (اختياري)
              </label>
              <input
                id="expenseNoteInput"
                type="text"
                maxLength={FIELD_LIMITS.maxNoteLen}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="مثلا: قهوة مع الدراري"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>
            <div>
              <label
                htmlFor="expenseDateInput"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                التاريخ
              </label>
              <input
                id="expenseDateInput"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="tabular-nums min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              className="min-h-[48px] flex-1 rounded-xl bg-teal-700 px-5 text-sm font-bold text-white transition-colors hover:bg-teal-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:bg-teal-600 dark:hover:bg-teal-500 dark:focus-visible:ring-offset-slate-900"
            >
              قيد المصروف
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
