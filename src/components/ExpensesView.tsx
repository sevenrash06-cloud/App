import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  CATEGORIES,
  Expense,
  formatDateShort,
  formatMAD,
  getBudgetStatus,
  getCurrentMonthLabel,
  getDaysRemainingInMonth,
} from '../types';
import { CategoryIcon } from './CategoryIcon';

interface ExpensesViewProps {
  budget: number;
  expenses: Expense[];
  onSaveBudget: (value: number) => void;
  onOpenExpenseModal: () => void;
  onDeleteExpense: (id: number | string) => void;
}

export function ExpensesView({
  budget,
  expenses,
  onSaveBudget,
  onOpenExpenseModal,
  onDeleteExpense,
}: ExpensesViewProps) {
  const [editingBudget, setEditingBudget] = useState(budget <= 0);
  const [budgetDraft, setBudgetDraft] = useState(
    budget > 0 ? String(budget) : '',
  );
  const [budgetError, setBudgetError] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const prevBudgetRef = useRef(budget);

  useEffect(() => {
    if (prevBudgetRef.current <= 0 && budget > 0) {
      setEditingBudget(false);
      setBudgetDraft(String(budget));
    }
    prevBudgetRef.current = budget;
  }, [budget]);

  const totalSpent = useMemo(
    () => expenses.reduce((sum, item) => sum + item.amount, 0),
    [expenses],
  );
  const remaining = budget - totalSpent;
  const pct = budget > 0 ? (totalSpent / budget) * 100 : 0;
  const clampedPct = Math.min(Math.max(pct, 0), 100);
  const status = getBudgetStatus(budget, totalSpent);
  const daysLeft = getDaysRemainingInMonth();
  const dailyAllowance = budget > 0 && remaining > 0 ? remaining / daysLeft : 0;
  const monthLabel = getCurrentMonthLabel();

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expenses.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.note.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [expenses, categoryFilter, searchQuery]);

  const handleBudgetSubmit = (e: FormEvent) => {
    e.preventDefault();
    const val = parseFloat(budgetDraft);
    if (!Number.isFinite(val) || val <= 0) {
      setBudgetError('كتب مبلغ صحيح أكبر من 0');
      return;
    }
    setBudgetError('');
    onSaveBudget(val);
    setEditingBudget(false);
  };

  const openBudgetEdit = () => {
    setBudgetDraft(budget > 0 ? String(budget) : '');
    setBudgetError('');
    setEditingBudget(true);
  };

  const StatusIcon =
    status.tone === 'safe'
      ? CheckCircle2
      : status.tone === 'neutral'
        ? Wallet
        : AlertTriangle;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      {/* Summary / Balance Column */}
      <section className="lg:sticky lg:top-24 lg:col-span-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {monthLabel} · الباقي عندك هاد الشهر
              </p>
              <p
                className={`font-display tabular-nums mt-1.5 text-4xl font-extrabold tracking-tight sm:text-[42px] ${
                  remaining < 0
                    ? 'text-red-700 dark:text-red-400'
                    : budget === 0
                      ? 'text-slate-900 dark:text-slate-100'
                      : 'text-teal-800 dark:text-teal-400'
                }`}
              >
                {formatMAD(remaining)}
              </p>
            </div>
            {budget > 0 && !editingBudget && (
              <button
                type="button"
                onClick={openBudgetEdit}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>تعديل</span>
              </button>
            )}
          </div>

          {/* Inline Budget Form */}
          {(editingBudget || budget <= 0) && (
            <form onSubmit={handleBudgetSubmit} className="mt-5">
              <label
                htmlFor="budgetInput"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                الميزانية الشهرية (بالدرهم)
              </label>
              <div className="flex gap-2">
                <input
                  id="budgetInput"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={budgetDraft}
                  onChange={(e) => {
                    setBudgetDraft(e.target.value);
                    if (budgetError) setBudgetError('');
                  }}
                  placeholder="مثلا: 3000"
                  className="tabular-nums min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-base font-medium text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
                <button
                  type="submit"
                  className="min-h-[44px] shrink-0 whitespace-nowrap rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:bg-teal-600 dark:hover:bg-teal-500 dark:focus-visible:ring-offset-slate-900"
                >
                  حفظ
                </button>
                {budget > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBudget(false);
                      setBudgetError('');
                    }}
                    className="min-h-[44px] shrink-0 whitespace-nowrap rounded-xl px-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    إلغاء
                  </button>
                )}
              </div>
              {budgetError && (
                <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  {budgetError}
                </p>
              )}
            </form>
          )}

          {/* Progress bar */}
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className={`font-semibold ${status.textColor}`}>
                {status.label}
              </span>
              <span className="tabular-nums font-semibold text-slate-600 dark:text-slate-400">
                {budget > 0 ? `${Math.round(pct)}% من الميزانية` : '0%'}
              </span>
            </div>
            <div
              className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
              role="progressbar"
              aria-valuenow={Math.round(clampedPct)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="نسبة المصاريف من الميزانية"
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${clampedPct}%`,
                  backgroundColor: status.barColor,
                }}
              />
            </div>
          </div>

          {/* Humor / Guidance Line */}
          <div
            className={`mt-4 flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-medium ${status.surfaceClass} ${status.borderClass} ${status.textColor}`}
          >
            <StatusIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{status.message}</span>
          </div>

          {/* Key Figures Row */}
          <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                الميزانية
              </p>
              <p className="tabular-nums mt-0.5 text-base font-bold text-slate-900 dark:text-slate-100">
                {formatMAD(budget)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                المصاريف
              </p>
              <p className="tabular-nums mt-0.5 text-base font-bold text-red-700 dark:text-red-400">
                {formatMAD(totalSpent)}
              </p>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ليك فالنهار ({daysLeft} يوم)
              </p>
              <p className="tabular-nums mt-0.5 text-base font-bold text-slate-900 dark:text-slate-100">
                {budget > 0 && remaining > 0
                  ? formatMAD(Math.floor(dailyAllowance))
                  : '0 درهم'}
              </p>
            </div>
          </div>

          {/* Mobile primary button */}
          <button
            type="button"
            onClick={onOpenExpenseModal}
            className="mt-5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 lg:hidden dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>زيد مصروف جديد</span>
          </button>
        </div>
      </section>

      {/* Expenses List Column */}
      <section className="lg:col-span-7">
        <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 p-5 pb-4 dark:border-slate-800">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                آخر المصاريف
              </h2>
              <span className="tabular-nums text-xs font-medium text-slate-500 dark:text-slate-400">
                {expenses.length} مصروف
              </span>
            </div>

            {expenses.length > 0 && (
              <>
                {/* Search input */}
                <div className="relative mt-3.5">
                  <Search
                    className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="قلب على مصروف..."
                    aria-label="البحث في المصاريف"
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 pr-9 pl-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-950"
                  />
                </div>

                {/* Interactive Category Filter Buttons */}
                <div
                  role="tablist"
                  aria-label="تصفية حسب الفئة"
                  className="mt-3 flex gap-1.5 overflow-x-auto pb-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={categoryFilter === 'all'}
                    onClick={() => setCategoryFilter('all')}
                    className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors ${
                      categoryFilter === 'all'
                        ? 'bg-teal-700 text-white dark:bg-teal-600'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    الكل
                  </button>
                  {CATEGORIES.map((cat) => {
                    const active = categoryFilter === cat.name;
                    return (
                      <button
                        key={cat.name}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setCategoryFilter(cat.name)}
                        className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-teal-700 text-white dark:bg-teal-600'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                        }`}
                      >
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Rows */}
          {expenses.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                <Wallet className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="font-display mt-3 text-base font-bold text-slate-900 dark:text-slate-100">
                مزال ما قيدتي حتى مصروف
              </p>
              <p className="mx-auto mt-1 max-w-xs text-sm text-slate-500 dark:text-slate-400">
                غير تبدا تقيد مصاريفك اليومية، غادي يبان لك الحساب والباقي بشكل
                تلقائي.
              </p>
              <button
                type="button"
                onClick={onOpenExpenseModal}
                className="mt-5 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 active:scale-[0.98] dark:bg-teal-600 dark:hover:bg-teal-500"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>قيد أول مصروف</span>
              </button>
            </div>
          ) : filteredExpenses.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                ما كاين حتى مصروف بهاد التصفية.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('all');
                  setSearchQuery('');
                }}
                className="mt-3 text-sm font-semibold text-teal-700 hover:underline dark:text-teal-400"
              >
                رجع عرض الكل
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredExpenses.map((expense) => (
                <li
                  key={expense.id}
                  className="flex min-h-[68px] items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-slate-50/70 sm:px-5 dark:hover:bg-slate-800/50"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <CategoryIcon category={expense.category} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {expense.note}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <span>{expense.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDateShort(expense.date)}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                    <span className="tabular-nums text-sm font-bold text-red-700 sm:text-base dark:text-red-400">
                      -{formatMAD(expense.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteExpense(expense.id)}
                      aria-label={`مسح ${expense.note}`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:text-slate-500 dark:hover:bg-red-950/60 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
