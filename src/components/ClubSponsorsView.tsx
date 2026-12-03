import React, { useState } from 'react';
import { Briefcase, Check, Lock, ShoppingBag, Sparkles, Target } from 'lucide-react';
import { getCommercialUpgradeCost, getWeeklyCommercialBreakdown } from '../engine/clubOps';
import {
  translateObjective,
  translateSponsorIndustry,
  translateSponsorTier,
} from '../engine/i18n';
import { formatMoney } from '../engine/season';
import {
  buildSponsorContractOffer,
  createStarterSponsorContract,
  getEarlyTerminationFee,
  getSponsorBrand,
  isSponsorUnlocked,
  REAL_SPONSOR_BRANDS,
} from '../engine/sponsors';
import type { CareerState, Club, ClubManagementState, SponsorId } from '../engine/types';
import { useLanguage } from './LanguageContext';

interface ClubSponsorsViewProps {
  career: CareerState;
  userClub: Club;
  mgmt: ClubManagementState;
  onNegotiateSponsor: (sponsorId: SponsorId, seasons: 1 | 2 | 3) => void;
  onUpgradeCommercial: (kind: 'merch' | 'hospitality') => void;
}

const CONTRACT_TERMS: (1 | 2 | 3)[] = [1, 2, 3];

export const ClubSponsorsView: React.FC<ClubSponsorsViewProps> = ({
  career,
  userClub,
  mgmt,
  onNegotiateSponsor,
  onUpgradeCommercial,
}) => {
  const { lang, t } = useLanguage();
  const [subTab, setSubTab] = useState<'sponsors' | 'facilities'>('sponsors');
  const [selectedTerm, setSelectedTerm] = useState<1 | 2 | 3>(2);

  const activeContract = mgmt.activeSponsor ?? createStarterSponsorContract(userClub);
  const activeBrand = getSponsorBrand(activeContract.sponsorId);
  const exitFee = getEarlyTerminationFee(activeContract);
  const commercial = getWeeklyCommercialBreakdown(userClub, mgmt, false);

  const merchCost = getCommercialUpgradeCost(userClub, mgmt.merchLevel, 'merch');
  const hospCost = getCommercialUpgradeCost(userClub, mgmt.hospitalityLevel, 'hospitality');

  return (
    <div className="space-y-4">
      {/* Active Sponsorship Overview Card */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center font-display font-bold text-sm text-white shrink-0 shadow-xs"
              style={{ backgroundColor: activeBrand.brandColor }}
            >
              {activeBrand.monogram}
            </div>
            <div className="min-w-0">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t('spon.activePartner', {
                  industry: translateSponsorIndustry(activeBrand.industry, lang),
                })}
              </div>
              <h3 className="font-display text-lg font-bold truncate">{activeContract.brandName}</h3>
            </div>
          </div>
          <span className="font-mono-num text-xs font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
            {activeContract.seasonsRemaining > 0
              ? t('spon.yrLeft', {
                  rem: activeContract.seasonsRemaining,
                  total: activeContract.contractSeasons,
                })
              : t('spon.expired')}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 py-2.5 border-y border-slate-100 dark:border-slate-800 font-mono-num text-xs">
          <div>
            <div className="text-slate-500 dark:text-slate-400 text-[11px]">
              {t('spon.weeklyBase')}
            </div>
            <div className="font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 ltr-nums">
              +{formatMoney(activeContract.weeklyBase)}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400 text-[11px]">
              {t('spon.winBonus')}
            </div>
            <div className="font-bold mt-0.5 ltr-nums">+{formatMoney(activeContract.winBonus)}</div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400 text-[11px]">
              {t('spon.totalComWk')}
            </div>
            <div className="font-bold mt-0.5 ltr-nums">
              +{formatMoney(commercial.totalGuaranteed)}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <Target className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>
              {t('spon.seasonGoal')}{' '}
              <strong>{translateObjective(activeContract.objectiveLabel, lang)}</strong>
            </span>
          </span>
          <span className="font-mono-num font-bold text-emerald-600 dark:text-emerald-400 ltr-nums">
            +{formatMoney(activeContract.objectiveBonus)}
          </span>
        </div>
      </section>

      {/* Switcher: Sponsorship Deals | Merch & Hospitality */}
      <div
        className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800"
        role="tablist"
        aria-label={t('club.secSponsors')}
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'sponsors'}
          onClick={() => setSubTab('sponsors')}
          className={`min-h-[44px] px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
            subTab === 'sponsors'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          {t('spon.tabDeals', { count: REAL_SPONSOR_BRANDS.length })}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'facilities'}
          onClick={() => setSubTab('facilities')}
          className={`min-h-[44px] px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
            subTab === 'facilities'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          {t('spon.tabFacilities')}
        </button>
      </div>

      {subTab === 'sponsors' ? (
        <div className="space-y-3">
          {/* Contract Length Negotiator */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>{t('spon.negotiateTerm')}</span>
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {t('spon.longerDealsHint')}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              {CONTRACT_TERMS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setSelectedTerm(term)}
                  className={`min-h-[44px] px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    selectedTerm === term
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {term === 1
                    ? t('spon.seasonUnit', { count: term })
                    : t('spon.seasonsUnit', { count: term })}
                </button>
              ))}
            </div>
            {exitFee > 0 && (
              <div className="text-[11px] text-amber-700 dark:text-amber-400">
                {t('spon.buyoutWarning', { fee: formatMoney(exitFee) })}
              </div>
            )}
          </section>

          {/* Brand Offers */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            {REAL_SPONSOR_BRANDS.map((brand) => {
              const unlocked = isSponsorUnlocked(brand, userClub, career.trophiesWon ?? 0);
              const offer = buildSponsorContractOffer(
                userClub,
                brand.id,
                selectedTerm,
                career.season
              );
              const isExactCurrent =
                activeContract.sponsorId === brand.id &&
                activeContract.contractSeasons === selectedTerm &&
                activeContract.seasonsRemaining > 0;
              const netSigning = offer.signingBonus - (isExactCurrent ? 0 : exitFee);
              const cantAffordBuyout = userClub.budget + netSigning < 0;
              const localizedObj = translateObjective(offer.objectiveLabel, lang);

              return (
                <div key={brand.id} className="p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center font-display font-bold text-xs text-white shrink-0"
                        style={{ backgroundColor: brand.brandColor }}
                      >
                        {brand.monogram}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-sm truncate">{brand.name}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {translateSponsorTier(brand.tier, lang)} ·{' '}
                          {translateSponsorIndustry(brand.industry, lang)}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!unlocked || isExactCurrent || cantAffordBuyout}
                      aria-label={`${t('spon.signTerm', { term: selectedTerm })} ${brand.name}`}
                      onClick={() => onNegotiateSponsor(brand.id, selectedTerm)}
                      className={`min-h-[44px] min-w-[96px] px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 transition-transform cursor-pointer disabled:cursor-not-allowed ${
                        isExactCurrent
                          ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                          : !unlocked
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                            : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 active:scale-[0.97]'
                      }`}
                    >
                      {isExactCurrent ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t('spon.active')}</span>
                        </>
                      ) : !unlocked ? (
                        <>
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {brand.minOvr}+ {t('setup.ovr')}
                          </span>
                        </>
                      ) : (
                        <span>{t('spon.signTerm', { term: selectedTerm })}</span>
                      )}
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] font-mono-num">
                    <div className="min-w-0">
                      <span className="text-slate-500 dark:text-slate-400 block truncate">
                        {t('spon.signBonus')}
                      </span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 ltr-nums">
                        {netSigning >= 0 ? '+' : ''}
                        {formatMoney(netSigning)}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="text-slate-500 dark:text-slate-400 block truncate">
                        {t('spon.weeklyWin')}
                      </span>
                      <span className="font-semibold ltr-nums">
                        +{formatMoney(offer.weeklyBase)} / +{formatMoney(offer.winBonus)}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span
                        className="text-slate-500 dark:text-slate-400 block truncate"
                        title={localizedObj}
                      >
                        {localizedObj}
                      </span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400 ltr-nums">
                        +{formatMoney(offer.objectiveBonus)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      ) : (
        <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          <div className="p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <ShoppingBag className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>{t('spon.megastoreTitle')}</span>
              </div>
              <span className="font-mono-num text-xs font-bold text-emerald-600 dark:text-emerald-400">
                {t('club.lvOf5', { lv: mgmt.merchLevel })} ·{' '}
                <span className="ltr-nums">+{formatMoney(commercial.merchIncome)}</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('spon.megastoreDesc')}
            </p>
            {mgmt.merchLevel < 5 ? (
              <button
                type="button"
                disabled={userClub.budget < merchCost}
                onClick={() => onUpgradeCommercial('merch')}
                className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 text-white text-xs font-semibold inline-flex items-center justify-center transition-transform cursor-pointer disabled:cursor-not-allowed"
              >
                {t('spon.upgradeMerch', {
                  lv: mgmt.merchLevel + 1,
                  cost: formatMoney(merchCost),
                })}
              </button>
            ) : (
              <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {t('spon.maxMerch')}
              </div>
            )}
          </div>

          <div className="p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>{t('spon.hospitalityTitle')}</span>
              </div>
              <span className="font-mono-num text-xs font-bold text-emerald-600 dark:text-emerald-400">
                {t('club.lvOf5', { lv: mgmt.hospitalityLevel })} ·{' '}
                <span className="ltr-nums">+{formatMoney(commercial.hospitalityIncome)}</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t('spon.hospitalityDesc')}
            </p>
            {mgmt.hospitalityLevel < 5 ? (
              <button
                type="button"
                disabled={userClub.budget < hospCost}
                onClick={() => onUpgradeCommercial('hospitality')}
                className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 text-white text-xs font-semibold inline-flex items-center justify-center transition-transform cursor-pointer disabled:cursor-not-allowed"
              >
                {t('spon.upgradeHosp', {
                  lv: mgmt.hospitalityLevel + 1,
                  cost: formatMoney(hospCost),
                })}
              </button>
            ) : (
              <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {t('spon.maxHosp')}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
