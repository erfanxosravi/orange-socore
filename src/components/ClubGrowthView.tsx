import React, { useState } from 'react';
import { Building2, Dumbbell, Globe, ShieldCheck, Star, TrendingUp } from 'lucide-react';
import {
  createInitialClubReputation,
  getReputationTierLabel,
  getTrainingUpgradeCost,
} from '../engine/clubGrowth';
import { formatMoney } from '../engine/season';
import type { CareerState } from '../engine/types';
import { useLanguage } from './LanguageContext';

interface ClubGrowthViewProps {
  career: CareerState;
  onUpgradeTraining: () => string | undefined;
}

export const ClubGrowthView: React.FC<ClubGrowthViewProps> = ({ career, onUpgradeTraining }) => {
  const { lang, t } = useLanguage();
  const userClub = career.clubs[career.userClubId];
  const rep =
    career.clubReputations?.[userClub.id] ??
    createInitialClubReputation(
      userClub,
      career.clubHistories?.[userClub.id],
      career.clubManagement,
      career.youthAcademy?.facilityLevel ?? 1
    );
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const trainingCost = getTrainingUpgradeCost(userClub, rep.trainingLevel);
  const tierLabel = getReputationTierLabel(rep.overallRep, lang);

  const handleUpgrade = () => {
    const err = onUpgradeTraining();
    if (err) {
      setNotice({ type: 'err', text: err });
    } else {
      setNotice({
        type: 'ok',
        text: t('growth.trainingUpgraded', { lv: rep.trainingLevel + 1 }),
      });
    }
  };

  return (
    <div className="space-y-4">
      {notice && (
        <div
          role="status"
          className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium ${
            notice.type === 'ok'
              ? 'bg-orange-50 dark:bg-orange-950/40 border-orange-300 dark:border-orange-700 text-orange-900 dark:text-orange-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Club Valuation & Financial Stability Hero */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" aria-hidden="true" />
              <span>{t('growth.valuation')}</span>
            </div>
            <div className="font-display text-3xl font-extrabold font-mono-num ltr-nums text-orange-600 dark:text-orange-400 mt-0.5">
              {formatMoney(rep.clubValuation)}
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-bold shrink-0">
            {tierLabel}
          </span>
        </div>

        <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
          {t('growth.valuationDesc')}
        </p>

        <div className="pt-2.5 border-t border-neutral-100 dark:border-neutral-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 text-neutral-600 dark:text-neutral-300 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" aria-hidden="true" />
              <span>{t('growth.financialStability')}</span>
            </span>
            <span className="font-mono-num font-bold ltr-nums">{rep.financialStability}/100</span>
          </div>
          <div className="h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                rep.financialStability >= 70
                  ? 'bg-orange-500'
                  : rep.financialStability >= 45
                    ? 'bg-amber-500'
                    : 'bg-rose-600'
              }`}
              style={{ width: `${rep.financialStability}%` }}
            />
          </div>
        </div>
      </section>

      {/* Domestic & International Reputation */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Globe className="w-4 h-4 text-sky-500" aria-hidden="true" />
            <span>{t('growth.reputationProfile')}</span>
          </div>
          <span className="font-mono-num text-sm font-bold text-amber-600 dark:text-amber-400 inline-flex items-center gap-1">
            <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            <span className="ltr-nums">{rep.overallRep}/100</span>
          </span>
        </div>

        <div className="space-y-3">
          {[
            { label: t('growth.domesticRep'), val: rep.domesticRep, color: 'bg-orange-500' },
            { label: t('growth.internationalRep'), val: rep.internationalRep, color: 'bg-sky-600' },
            { label: t('growth.overallRep'), val: rep.overallRep, color: 'bg-amber-500' },
          ].map((row) => (
            <div key={row.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-600 dark:text-neutral-300 font-medium">{row.label}</span>
                <span className="font-mono-num font-bold ltr-nums">{row.val}/100</span>
              </div>
              <div className="h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                <div className={`h-full ${row.color}`} style={{ width: `${row.val}%` }} />
              </div>
            </div>
          ))}
        </div>

        <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 flex items-start gap-2 text-xs text-neutral-500 dark:text-neutral-400">
          <TrendingUp className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{t('growth.repImpactHint')}</span>
        </div>
      </section>

      {/* Training Complex Upgrade */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Dumbbell className="w-4 h-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
            <span>{t('growth.trainingComplex')}</span>
          </div>
          <span className="font-mono-num text-xs font-bold text-orange-600 dark:text-orange-400">
            {t('club.lvOf5', { lv: rep.trainingLevel })}
          </span>
        </div>

        <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
          {t('growth.trainingDesc')}
        </p>

        {rep.trainingLevel < 5 ? (
          <button
            type="button"
            disabled={userClub.budget < trainingCost}
            onClick={handleUpgrade}
            className="w-full h-12 rounded-xl bg-orange-500 hover:bg-orange-400 active:scale-[0.98] disabled:bg-neutral-200 dark:disabled:bg-neutral-800 disabled:text-neutral-400 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-transform cursor-pointer disabled:cursor-not-allowed"
          >
            <span>
              {t('club.upgradeToLv', {
                lv: rep.trainingLevel + 1,
                cost: formatMoney(trainingCost),
              })}
            </span>
          </button>
        ) : (
          <div className="text-xs font-semibold text-orange-600 dark:text-orange-400">
            {t('growth.maxTraining')}
          </div>
        )}
      </section>
    </div>
  );
};
