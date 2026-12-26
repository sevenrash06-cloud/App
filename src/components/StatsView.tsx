import { useMemo, useState } from 'react';
import { BarChart3, Download, Plus, RotateCcw } from 'lucide-react';
import { Expense, formatMAD, getCategoryMeta } from '../types';
import { CategoryIcon } from './CategoryIcon';

interface StatsViewProps {
  budget: number;
  expenses: Expense[];
  onExportCSV: () => void;
  onClearExpenses: () => void;
  onOpenExpenseModal: () => void;
}

interface CategoryStat {
  category: string;
  amount: number;
  count: number;
  pct: number;
  color: string;
}

export function StatsView({
  budget,
  expenses,
  onExportCSV,
  onClearExpenses,
  onOpenExpenseModal,
}: StatsViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const totalSpent = useMemo(
    () => expenses.reduce((sum, item) => sum + item.amount, 0),
    [expenses],
  );

  const stats: CategoryStat[] = useMemo(() => {
    if (totalSpent === 0) return [];
    const grouped: Record<string, { amount: number; count: number }> = {};
    for (const item of expenses) {
      if (!grouped[item.category]) {
        grouped[item.category] = { amount: 0, count: 0 };
      }
      grouped[item.category].amount += item.amount;
      grouped[item.category].count += 1;
    }
    return Object.entries(grouped)
      .map(([category, data]) => ({
        category,
        amount: Math.round(data.amount * 100) / 100,
        count: data.count,
        pct: (data.amount / totalSpent) * 100,
        color: getCategoryMeta(category).color,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [expenses, totalSpent]);

  const topCategory = stats[0] ?? null;
  const averageExpense =
    expenses.length > 0 ? totalSpent / expenses.length : 0;
  const budgetPct = budget > 0 ? Math.round((totalSpent / budget) * 100) : null;

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;

  if (expenses.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          <BarChart3 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="font-display mt-3 text-lg font-bold text-slate-900 dark:text-slate-100">
          مزال ما كاينين مصاريف للإحصائيات
        </h2>
        <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
          قيد مصاريفك باش تشوف توزيع الفلوس ديالك حسب كل فئة والنسبة المئوية.
        </p>
        <button
          type="button"
          onClick={onOpenExpenseModal}
          className="mt-5 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>زيد مصروف</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header row with actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-slate-100">
            فين مشاو فلوسك؟
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            تحليل مبسط لمصاريفك حسب الفئات المسجلة
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportCSV}
            className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>تصدير CSV</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-red-700 transition-colors hover:border-red-200 hover:bg-red-50 dark:border-slate-700 dark:bg-slate-900 dark:text-red-400 dark:hover:border-red-900 dark:hover:bg-red-950/50"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>شهر جديد</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-2.5 py-1 dark:border-red-900 dark:bg-red-950/60">
              <span className="text-xs font-semibold text-red-800 dark:text-red-200">
                متأكد تمسح الكل؟
              </span>
              <button
                type="button"
                onClick={() => {
                  onClearExpenses();
                  setConfirmReset(false);
                }}
                className="min-h-[32px] whitespace-nowrap rounded-lg bg-red-600 px-2.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                نعم، مسح
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[32px] whitespace-nowrap rounded-lg px-2 text-xs font-semibold text-slate-700 hover:bg-white/70 dark:text-slate-200 dark:hover:bg-slate-800/70"
              >
                إلغاء
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Donut & KPI summary */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col items-center">
            <div className="relative h-48 w-48">
              <svg
                viewBox="0 0 160 160"
                className="h-full w-full -rotate-90"
                role="img"
                aria-label="رسم دائري لتوزيع المصاريف"
              >
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  className="text-slate-100 dark:text-slate-800"
                  strokeWidth="18"
                />
                {stats.map((segment) => {
                  const segLength = (segment.pct / 100) * circumference;
                  const dashOffset = -runningOffset;
                  runningOffset += segLength;
                  return (
                    <circle
                      key={segment.category}
                      cx="80"
                      cy="80"
                      r={radius}
                      fill="none"
                      stroke={segment.color}
                      strokeWidth="18"
                      strokeDasharray={`${segLength} ${circumference}`}
                      strokeDashoffset={dashOffset}
                      className="transition-all duration-300"
                    />
                  );
                })}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  المجموع
                </span>
                <span className="font-display tabular-nums mt-0.5 text-xl font-extrabold text-slate-900 dark:text-slate-100">
                  {formatMAD(totalSpent)}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                أكثر فئة صرفتي فيها
              </p>
              <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                {topCategory ? topCategory.category : '-'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                عدد المصاريف
              </p>
              <p className="tabular-nums mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                {expenses.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                متوسط المصروف
              </p>
              <p className="tabular-nums mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                {formatMAD(Math.round(averageExpense))}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                نسبة من الميزانية
              </p>
              <p className="tabular-nums mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                {budgetPct !== null ? `${budgetPct}%` : 'غير محددة'}
              </p>
            </div>
          </div>
        </div>

        {/* Category breakdown bars */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            التفاصيل حسب الفئة
          </h3>
          <div className="mt-5 space-y-5">
            {stats.map((item) => {
              const roundedPct = Math.round(item.pct);
              return (
                <div key={item.category}>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <CategoryIcon category={item.category} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {item.category}
                        </p>
                        <p className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
                          {item.count} عملية
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-left">
                      <p className="tabular-nums text-sm font-bold text-slate-900 dark:text-slate-100">
                        {formatMAD(item.amount)}
                      </p>
                      <p className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
                        {roundedPct}%
                      </p>
                    </div>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(item.pct, 2)}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
