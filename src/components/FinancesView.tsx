import React, { useMemo, useState } from 'react';
import { createInitialClubManagement, getWeeklyCommercialBreakdown } from '../engine/clubOps';
import { translateFinanceCategory } from '../engine/i18n';
import { formatMoney } from '../engine/season';
import type { CareerState, FinanceRecord } from '../engine/types';
import { useLanguage } from './LanguageContext';

interface FinancesViewProps {
  career: CareerState;
}

type FinanceFilter = 'all' | 'income' | 'expense';

export const FinancesView: React.FC<FinancesViewProps> = ({ career }) => {
  const { lang, t } = useLanguage();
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
      <section className="grid grid-cols-2 gap-3" aria-label={t('fin.summaryAria')}>
        <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3.5">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            {t('fin.availableBudget')}
          </div>
          <div className="font-display text-xl font-bold font-mono-num text-orange-600 dark:text-orange-400 mt-1 ltr-nums">
            {formatMoney(userClub.budget)}
          </div>
        </div>
        <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3.5">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            {t('fin.commercialWk')}
          </div>
          <div className="font-display text-xl font-bold font-mono-num text-orange-600 dark:text-orange-400 mt-1 ltr-nums">
            +{formatMoney(commercial.totalGuaranteed)}
          </div>
        </div>
        <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3.5">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">{t('fin.weeklyWages')}</div>
          <div className="font-display text-xl font-bold font-mono-num mt-1 ltr-nums">
            -{formatMoney(weeklyWages)}
          </div>
        </div>
        <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3.5">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            {t('fin.seasonNetCash')}
          </div>
          <div
            className={`font-display text-xl font-bold font-mono-num mt-1 ltr-nums ${
              seasonIncome - seasonExpenses >= 0
                ? 'text-orange-600 dark:text-orange-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {seasonIncome - seasonExpenses >= 0 ? '+' : ''}
            {formatMoney(seasonIncome - seasonExpenses)}
          </div>
        </div>
      </section>

      <div
        className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800"
        role="tablist"
        aria-label={t('fin.filterAria')}
      >
        {(
          [
            { id: 'all', label: t('fin.all') },
            { id: 'income', label: t('fin.income') },
            { id: 'expense', label: t('fin.expenses') },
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
                ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <h3 className="font-semibold text-sm">{t('fin.ledgerTitle')}</h3>
          <span className="text-xs font-mono-num text-neutral-500 dark:text-neutral-400">
            {t('fin.entriesCount', { count: visibleRecords.length })}
          </span>
        </div>

        {visibleRecords.length === 0 ? (
          <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
            {t('fin.empty')}
          </div>
        ) : (
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
            {visibleRecords.map((rec) => (
              <div key={rec.id} className="p-3.5 flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-neutral-800 dark:text-neutral-200 leading-snug">
                    {rec.description}
                  </div>
                  <div className="text-xs font-mono-num text-neutral-500 dark:text-neutral-400 mt-0.5">
                    S{rec.season} · {t('dash.mdShort', { md: rec.matchday })} ·{' '}
                    {translateFinanceCategory(rec.category, lang)}
                  </div>
                </div>
                <div
                  className={`shrink-0 font-mono-num text-sm font-bold whitespace-nowrap ltr-nums ${
                    rec.amount >= 0
                      ? 'text-orange-600 dark:text-orange-400'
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
