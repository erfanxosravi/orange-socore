import React, { useState } from 'react';
import { Award, GraduationCap, Search, Sparkles, TrendingUp, UserPlus } from 'lucide-react';
import { formatMoney } from '../engine/season';
import {
  createInitialYouthAcademy,
  getAcademyUpgradeCost,
  SCOUTING_REGIONS,
} from '../engine/youthAcademy';
import type { CareerState, ScoutingRegion, YouthProspect } from '../engine/types';
import { useLanguage } from './LanguageContext';

interface YouthAcademyViewProps {
  career: CareerState;
  onUpgradeAcademy: (kind: 'facility' | 'coach') => string | undefined;
  onScoutYouth: (region: ScoutingRegion) => { foundCount?: number; error?: string };
  onPromoteYouth: (prospectId: string) => { playerName?: string; error?: string };
}

export const YouthAcademyView: React.FC<YouthAcademyViewProps> = ({
  career,
  onUpgradeAcademy,
  onScoutYouth,
  onPromoteYouth,
}) => {
  const { lang, t } = useLanguage();
  const userClub = career.clubs[career.userClubId];
  const academy = career.youthAcademy ?? createInitialYouthAcademy(userClub, career.season);
  const [selectedRegion, setSelectedRegion] = useState<ScoutingRegion>(academy.scoutingRegion);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const facilityCost = getAcademyUpgradeCost(userClub, academy.facilityLevel, 'facility');
  const coachCost = getAcademyUpgradeCost(userClub, academy.coachLevel, 'coach');
  const scoutAvailable = !career.seasonComplete && academy.lastScoutMatchday < career.matchday;
  const activeRegionMeta =
    SCOUTING_REGIONS.find((r) => r.id === selectedRegion) ?? SCOUTING_REGIONS[0];

  const handleUpgrade = (kind: 'facility' | 'coach') => {
    const err = onUpgradeAcademy(kind);
    if (err) {
      setNotice({ type: 'err', text: err });
    } else {
      const nextLv = kind === 'facility' ? academy.facilityLevel + 1 : academy.coachLevel + 1;
      setNotice({
        type: 'ok',
        text: t('ya.upgradedFeedback', {
          label: kind === 'facility' ? t('ya.facilities') : t('ya.coaches'),
          lv: nextLv,
        }),
      });
    }
  };

  const handleScout = () => {
    const res = onScoutYouth(selectedRegion);
    if (res.error) {
      setNotice({ type: 'err', text: res.error });
    } else {
      setNotice({
        type: 'ok',
        text: t('ya.scoutedFeedback', {
          count: res.foundCount ?? 1,
          region: lang === 'fa' ? activeRegionMeta.labelFa : activeRegionMeta.labelEn,
        }),
      });
    }
  };

  const handlePromote = (prospect: YouthProspect) => {
    const res = onPromoteYouth(prospect.id);
    if (res.error) {
      setNotice({ type: 'err', text: res.error });
    } else {
      setNotice({
        type: 'ok',
        text: t('ya.promotedFeedback', { name: res.playerName ?? prospect.name }),
      });
    }
  };

  const trendLabel = (trend: YouthProspect['developmentTrend']) => {
    if (trend === 'surging') return t('ya.trendSurging');
    if (trend === 'stalled') return t('ya.trendStalled');
    return t('ya.trendSteady');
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

      {/* Academy Overview & U18 Record */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-4.5 h-4.5 text-orange-600 dark:text-orange-400" aria-hidden="true" />
            <h3 className="font-semibold text-sm">{t('ya.u18Summary')}</h3>
          </div>
          <span className="font-mono-num text-xs font-semibold text-neutral-500 dark:text-neutral-400">
            {t('ya.prospectCount', { count: academy.prospects.length })}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center font-mono-num">
          <div className="py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
            <div className="text-base font-bold">{academy.youthLeaguePlayed}</div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">{t('ya.u18Played')}</div>
          </div>
          <div className="py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
            <div className="text-base font-bold text-orange-600 dark:text-orange-400">
              {academy.youthLeagueWins}
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">{t('ya.u18Wins')}</div>
          </div>
          <div className="py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
            <div className="text-base font-bold">{academy.youthLeaguePoints}</div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">{t('ya.u18Points')}</div>
          </div>
        </div>

        {/* Facility & Coach Upgrades */}
        <div className="grid grid-cols-1 gap-2.5 pt-2 border-t border-neutral-100 dark:border-neutral-800">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold flex items-center gap-1.5">
                <span>{t('ya.facilities')}</span>
                <span className="font-mono-num text-orange-600 dark:text-orange-400">
                  {t('club.lvOf5', { lv: academy.facilityLevel })}
                </span>
              </div>
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {t('ya.facilitiesHint')}
              </div>
            </div>
            {academy.facilityLevel < 5 ? (
              <button
                type="button"
                disabled={userClub.budget < facilityCost}
                onClick={() => handleUpgrade('facility')}
                className="min-h-[44px] px-3 rounded-xl bg-orange-500 hover:bg-orange-400 active:scale-[0.97] disabled:bg-neutral-200 dark:disabled:bg-neutral-800 disabled:text-neutral-400 text-white text-xs font-semibold shrink-0 cursor-pointer disabled:cursor-not-allowed ltr-nums"
              >
                {formatMoney(facilityCost)}
              </button>
            ) : (
              <span className="text-xs font-semibold text-orange-600 dark:text-orange-400 shrink-0">
                {t('ya.maxLevel')}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-neutral-100 dark:border-neutral-800">
            <div className="min-w-0">
              <div className="text-xs font-semibold flex items-center gap-1.5">
                <span>{t('ya.coaches')}</span>
                <span className="font-mono-num text-orange-600 dark:text-orange-400">
                  {t('club.lvOf5', { lv: academy.coachLevel })}
                </span>
              </div>
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {t('ya.coachesHint')}
              </div>
            </div>
            {academy.coachLevel < 5 ? (
              <button
                type="button"
                disabled={userClub.budget < coachCost}
                onClick={() => handleUpgrade('coach')}
                className="min-h-[44px] px-3 rounded-xl bg-orange-500 hover:bg-orange-400 active:scale-[0.97] disabled:bg-neutral-200 dark:disabled:bg-neutral-800 disabled:text-neutral-400 text-white text-xs font-semibold shrink-0 cursor-pointer disabled:cursor-not-allowed ltr-nums"
              >
                {formatMoney(coachCost)}
              </button>
            ) : (
              <span className="text-xs font-semibold text-orange-600 dark:text-orange-400 shrink-0">
                {t('ya.maxLevel')}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Regional Scouting Network */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Search className="w-4 h-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
            <span>{t('ya.scoutingNetwork')}</span>
          </div>
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
            {scoutAvailable ? t('ya.scoutReady') : t('ya.scoutDoneMd')}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {SCOUTING_REGIONS.map((region) => {
            const active = selectedRegion === region.id;
            return (
              <button
                key={region.id}
                type="button"
                onClick={() => setSelectedRegion(region.id)}
                className={`min-h-[48px] px-3 py-2 rounded-xl border text-start transition-colors cursor-pointer ${
                  active
                    ? 'border-orange-600 bg-orange-50/70 dark:bg-orange-950/35'
                    : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-800/40'
                }`}
              >
                <div className="text-xs font-semibold truncate">
                  {lang === 'fa' ? region.labelFa : region.labelEn}
                </div>
                <div className="text-[11px] font-mono-num text-orange-600 dark:text-orange-400 ltr-nums">
                  {formatMoney(region.cost)}
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={!scoutAvailable || userClub.budget < activeRegionMeta.cost || academy.prospects.length >= 10}
          onClick={handleScout}
          className="w-full h-11 rounded-xl bg-orange-500 hover:bg-orange-400 active:scale-[0.98] disabled:bg-neutral-200 dark:disabled:bg-neutral-800 disabled:text-neutral-400 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-transform cursor-pointer disabled:cursor-not-allowed"
        >
          <Sparkles className="w-4 h-4" aria-hidden="true" />
          <span>
            {t('ya.dispatchScouts', {
              region: lang === 'fa' ? activeRegionMeta.labelFa : activeRegionMeta.labelEn,
              cost: formatMoney(activeRegionMeta.cost),
            })}
          </span>
        </button>
      </section>

      {/* Prospects Roster */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Award className="w-4 h-4 text-amber-500" aria-hidden="true" />
            <span>{t('ya.academyProspects')}</span>
          </div>
          <span className="text-xs text-neutral-500 dark:text-neutral-400">
            {t('ya.squadSpace', { count: userClub.squad.length })}
          </span>
        </div>

        {academy.prospects.length === 0 ? (
          <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
            {t('ya.noProspects')}
          </div>
        ) : (
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
            {academy.prospects.map((prospect) => (
              <div key={prospect.id} className="p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono-num text-[11px] font-bold px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 shrink-0">
                      {prospect.role}
                    </span>
                    <span className="font-semibold text-sm truncate">{prospect.name}</span>
                  </div>
                  <div className="text-xs text-neutral-500 dark:text-neutral-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span>{t('setup.ageUnit', { age: prospect.age })}</span>
                    <span>· {prospect.nationality}</span>
                    <span className="font-mono-num text-orange-600 dark:text-orange-400 font-semibold ltr-nums">
                      {prospect.rating} {t('setup.ovr')}
                    </span>
                    <span className="font-mono-num text-amber-600 dark:text-amber-400 font-semibold ltr-nums">
                      {t('ya.potRange', { min: prospect.scoutedPotMin, max: prospect.scoutedPotMax })}
                    </span>
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        prospect.developmentTrend === 'surging'
                          ? 'text-orange-600 dark:text-orange-400'
                          : prospect.developmentTrend === 'stalled'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-neutral-500 dark:text-neutral-400'
                      }`}
                    >
                      <TrendingUp className="w-3 h-3" aria-hidden="true" />
                      {trendLabel(prospect.developmentTrend)}
                    </span>
                    <span>
                      · U18: {prospect.academyAppearances}A / {prospect.academyGoals}G / {prospect.academyAssists}Ast
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={userClub.squad.length >= 28}
                  onClick={() => handlePromote(prospect)}
                  className="min-h-[44px] px-3 rounded-xl bg-orange-500 hover:bg-orange-400 active:scale-[0.97] disabled:bg-neutral-200 dark:disabled:bg-neutral-800 disabled:text-neutral-400 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('ya.promote')}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
