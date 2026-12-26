import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  HandCoins,
  Plus,
} from 'lucide-react';
import { CreditEntry, formatDateShort, formatMAD } from '../types';

interface CreditViewProps {
  credits: CreditEntry[];
  onOpenCreditModal: () => void;
  onSettleCredit: (id: number | string) => void;
}

type CreditFilter = 'all' | 'to_me' | 'i_owe';

export function CreditView({
  credits,
  onOpenCreditModal,
  onSettleCredit,
}: CreditViewProps) {
  const [filter, setFilter] = useState<CreditFilter>('all');

  const totalOwedToMe = useMemo(
    () =>
      credits
        .filter((c) => c.type === 'to_me')
        .reduce((sum, c) => sum + c.amount, 0),
    [credits],
  );

  const totalIOwe = useMemo(
    () =>
      credits
        .filter((c) => c.type === 'i_owe')
        .reduce((sum, c) => sum + c.amount, 0),
    [credits],
  );

  const net = totalOwedToMe - totalIOwe;

  const filteredCredits = useMemo(() => {
    if (filter === 'all') return credits;
    return credits.filter((c) => c.type === filter);
  }, [credits, filter]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      {/* Summary Column */}
      <section className="lg:sticky lg:top-24 lg:col-span-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            صافي دفتر الكريدي
          </p>
          <p
            className={`font-display tabular-nums mt-1.5 text-3xl font-extrabold tracking-tight sm:text-4xl ${
              net > 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : net < 0
                  ? 'text-red-700 dark:text-red-400'
                  : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {net > 0 ? '+' : ''}
            {formatMAD(net)}
          </p>
          <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            {net > 0
              ? 'فالصالحة ديالك: كتسال كتر من اللي كيتسالوك'
              : net < 0
                ? 'كيتسالو ليك كتر من اللي كتسال'
                : 'مقادين، ما كاين لا فائض لا عجز'}
          </p>

          <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                <ArrowDownLeft
                  className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <span>كتسال للناس (ليّ)</span>
              </div>
              <p className="tabular-nums mt-1 text-xl font-bold text-emerald-700 dark:text-emerald-400">
                {formatMAD(totalOwedToMe)}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                <ArrowUpRight
                  className="h-3.5 w-3.5 text-red-600 dark:text-red-400"
                  aria-hidden="true"
                />
                <span>كيتسالو ليك (عليّ)</span>
              </div>
              <p className="tabular-nums mt-1 text-xl font-bold text-red-700 dark:text-red-400">
                {formatMAD(totalIOwe)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenCreditModal}
            className="mt-5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 lg:hidden dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>زيد كريدي</span>
          </button>
        </div>
      </section>

      {/* Credit Ledger Column */}
      <section className="lg:col-span-7">
        <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 p-5 pb-4 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  دفتر الكريدي
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {credits.length} تقييدة مسجلة
                </p>
              </div>

              {credits.length > 0 && (
                <div
                  role="tablist"
                  aria-label="تصفية الكريدي"
                  className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
                >
                  {(
                    [
                      { id: 'all', label: 'الكل' },
                      { id: 'to_me', label: 'ليّ' },
                      { id: 'i_owe', label: 'عليّ' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={filter === item.id}
                      onClick={() => setFilter(item.id)}
                      className={`min-h-[34px] whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                        filter === item.id
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {credits.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                <HandCoins className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="font-display mt-3 text-base font-bold text-slate-900 dark:text-slate-100">
                دفتر الكريدي خاوي
              </p>
              <p className="mx-auto mt-1 max-w-xs text-sm text-slate-500 dark:text-slate-400">
                ما كتسال لحد ما كيتسالك. إلا سلفتي شي واحد ولا تسلفتي قيدها هنا
                باش ما تنساش.
              </p>
              <button
                type="button"
                onClick={onOpenCreditModal}
                className="mt-5 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 active:scale-[0.98] dark:bg-teal-600 dark:hover:bg-teal-500"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>زيد كريدي</span>
              </button>
            </div>
          ) : filteredCredits.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                ما كاين حتى كريدي فهاد القسم.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredCredits.map((entry) => {
                const isToMe = entry.type === 'to_me';
                return (
                  <li
                    key={entry.id}
                    className="flex min-h-[72px] items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50/70 sm:px-5 dark:hover:bg-slate-800/50"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          isToMe
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                            : 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-400'
                        }`}
                      >
                        {isToMe ? (
                          <ArrowDownLeft
                            className="h-5 w-5"
                            aria-hidden="true"
                          />
                        ) : (
                          <ArrowUpRight
                            className="h-5 w-5"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {entry.name}
                        </p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <span
                            className={`font-medium ${
                              isToMe
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-red-700 dark:text-red-400'
                            }`}
                          >
                            {isToMe ? 'كتسالو' : 'كيتسالك'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDateShort(entry.date)}</span>
                          {entry.note && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{entry.note}</span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <span
                        className={`tabular-nums text-sm font-bold sm:text-base ${
                          isToMe
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {formatMAD(entry.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSettleCredit(entry.id)}
                        className="inline-flex min-h-[38px] items-center gap-1 whitespace-nowrap rounded-lg border border-teal-200 bg-teal-50 px-3 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-900/60"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>تخلص</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
