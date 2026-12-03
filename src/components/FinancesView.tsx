import React, { useMemo, useState } from 'react';
import { createInitialClubManagement, getWeeklyCommercialBreakdown } from '../engine/clubOps';
import { formatMoney } from '../engine/season';
import type { CareerState, FinanceRecord } from '../engine/types';

interface FinancesViewProps {
  career: CareerState;
}

type FinanceFilter = 'all' | 'income' | 'expense';

export const FinancesView: React.FC<FinancesViewProps> = ({ career }) => {
  const [filter, setFilter] = useState<FinanceFilter>('all');

  const userClub = career.clubs[career.userClubId];
  const mgmt = career.clubManagement ?? createInitialClubManagement(userClub);
  const weeklyWages = userClub.squad.reduce((sum, p) => sum + p.wage, 0);
  const commercial = getWeeklyCommercialBreakdown(userClub, mgmt, false);
  const seasonRecords = career.finances.filter((f) => f.season === career.season);
  const seasonIncome = seasonRecords
    .filter((f) => f.amount > 0)
    .reduce((sum, f) => sum + f.amount, 0);
  const seasonExpenses = seasonRecords
    .filter((f) => f.amount < 0)
    .reduce((sum, f) => sum + Math.abs(f.amount), 0);

  const visibleRecords: FinanceRecord[] = useMemo(() => {
    if (filter === 'income') return career.finances.filter((f) => f.amount > 0);
    if (filter === 'expense') return career.finances.filter((f) => f.amount < 0);
    return career.finances;
  }, [career.finances, filter]);

  return (
    <div className="space-y-4">
      <section className="grid grid-cols-2 gap-3" aria-label="Financial summary">
        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-3.5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Available Budget</div>
          <div className="font-display text-xl font-bold font-mono-num text-emerald-600 dark:text-emerald-400 mt-1">
            {formatMoney(userClub.budget)}
          </div>
        </div>
        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-3.5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Commercial / Wk</div>
          <div className="font-display text-xl font-bold font-mono-num text-emerald-600 dark:text-emerald-400 mt-1">
            +{formatMoney(commercial.totalGuaranteed)}
          </div>
        </div>
        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-3.5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Weekly Wages</div>
          <div className="font-display text-xl font-bold font-mono-num mt-1">
            -{formatMoney(weeklyWages)}
          </div>
        </div>
        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-3.5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Season Net Cash</div>
          <div
            className={`font-display text-xl font-bold font-mono-num mt-1 ${
              seasonIncome - seasonExpenses >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {seasonIncome - seasonExpenses >= 0 ? '+' : ''}
            {formatMoney(seasonIncome - seasonExpenses)}
          </div>
        </div>
      </section>

      <div
        className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800"
        role="tablist"
        aria-label="Filter financial ledger"
      >
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'income', label: 'Income' },
            { id: 'expense', label: 'Expenses' },
          ] as { id: FinanceFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={filter === tab.id}
            onClick={() => setFilter(tab.id)}
            className={`min-h-[40px] px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              filter === tab.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-semibold text-sm">Transaction Ledger</h3>
          <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
            {visibleRecords.length} Entries
          </span>
        </div>

        {visibleRecords.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            Matchday receipts, sponsor payouts, wages, and transfers appear here.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {visibleRecords.map((rec) => (
              <div key={rec.id} className="p-3.5 flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-slate-800 dark:text-slate-200 leading-snug">
                    {rec.description}
                  </div>
                  <div className="text-xs font-mono-num text-slate-500 dark:text-slate-400 mt-0.5">
                    S{rec.season} · MD{rec.matchday} · {rec.category}
                  </div>
                </div>
                <div
                  className={`shrink-0 font-mono-num text-sm font-bold whitespace-nowrap ${
                    rec.amount >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {rec.amount >= 0 ? `+${formatMoney(rec.amount)}` : formatMoney(rec.amount)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
