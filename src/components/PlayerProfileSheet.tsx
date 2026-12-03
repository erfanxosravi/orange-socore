import React, { useEffect } from 'react';
import { Award, Crown, Medal, Star, Trophy, X } from 'lucide-react';
import { ensurePlayerAchievements } from '../engine/awardsEngine';
import { formatMoney } from '../engine/season';
import type { Player } from '../engine/types';
import { useLanguage } from './LanguageContext';

interface PlayerProfileSheetProps {
  player: Player | null;
  clubName: string;
  onClose: () => void;
}

export const PlayerProfileSheet: React.FC<PlayerProfileSheetProps> = ({
  player,
  clubName,
  onClose,
}) => {
  const { lang, t } = useLanguage();

  useEffect(() => {
    if (!player) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [player, onClose]);

  if (!player) return null;

  const ach = ensurePlayerAchievements(player);
  const careerApps = Math.max(player.careerAppearances ?? 0, player.appearances);
  const careerGoals = Math.max(player.careerGoals ?? 0, player.goals);
  const careerAssists = Math.max(player.careerAssists ?? 0, player.assists);
  const avgRating =
    player.matchRatingSum && player.appearances > 0
      ? (player.matchRatingSum / player.appearances).toFixed(2)
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={player.name}
        className="w-full max-w-lg max-h-[86dvh] overflow-y-auto bg-white dark:bg-neutral-900 rounded-t-3xl border-t border-neutral-200 dark:border-neutral-800 px-4 pt-3 pb-6 pb-safe space-y-4 animate-sheet-up shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative flex items-center justify-between pt-1">
          <div className="flex items-center gap-3 min-w-0 pe-10">
            <div className="w-12 h-12 rounded-2xl bg-orange-500 text-white font-mono-num font-bold text-lg flex flex-col items-center justify-center shrink-0">
              <span className="leading-none">{player.rating}</span>
              <span className="text-[9px] uppercase opacity-90">{player.role}</span>
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-2xl font-bold leading-tight truncate">
                #{player.shirtNumber} {player.name}
              </h2>
              <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                {clubName} · {player.nationality} · {t('setup.ageUnit', { age: player.age })} ·{' '}
                <span className="ltr-nums">{formatMoney(player.value)}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('setup.closePreview')}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Career Totals */}
        <div className="grid grid-cols-4 gap-2 py-3 border-y border-neutral-200 dark:border-neutral-800 text-center font-mono-num">
          <div>
            <div className="text-lg font-bold">{careerApps}</div>
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
              {t('plAch.careerApps')}
            </div>
          </div>
          <div>
            <div className="text-lg font-bold text-orange-600 dark:text-orange-400">
              {careerGoals}
            </div>
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
              {t('plAch.careerGoals')}
            </div>
          </div>
          <div>
            <div className="text-lg font-bold">{careerAssists}</div>
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
              {t('plAch.careerAssists')}
            </div>
          </div>
          <div>
            <div className="text-lg font-bold text-amber-500">
              {avgRating ?? `${player.peakRating ?? player.rating}`}
            </div>
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
              {avgRating ? t('plAch.avgRating') : t('plAch.peakOvr')}
            </div>
          </div>
        </div>

        {/* Career Trophies & Honours Summary */}
        <section className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900 dark:text-white">
            <Trophy className="w-4 h-4 text-orange-500" aria-hidden="true" />
            <span>{t('plAch.honoursTitle')}</span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center font-mono-num">
            <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
              <div className="text-base font-bold">{ach.leagueTitles}</div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                {t('plAch.leagueTitles')}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
              <div className="text-base font-bold text-orange-600 dark:text-orange-400">
                {ach.championsLeagueTitles}
              </div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                {t('plAch.uclTitles')}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
              <div className="text-base font-bold">{ach.internationalTrophies}</div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                {t('plAch.intlTrophies')}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
              <div className="text-base font-bold text-amber-500">{ach.bestPlayerAwards}</div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                {t('plAch.bestPlayer')}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
              <div className="text-base font-bold text-orange-500">{ach.goldenBoots}</div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                {t('plAch.goldenBoots')}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
              <div className="text-base font-bold">{ach.individualAwards.length}</div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                {t('plAch.totalAwards')}
              </div>
            </div>
          </div>
        </section>

        {/* Individual Awards by Season */}
        <section className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <Crown className="w-4 h-4 text-orange-500" aria-hidden="true" />
            <span>{t('plAch.awardsHistory')}</span>
          </div>
          {ach.individualAwards.length === 0 ? (
            <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 text-xs text-neutral-500 dark:text-neutral-400">
              {t('plAch.noAwardsYet')}
            </div>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
              {ach.individualAwards.map((aw, idx) => (
                <div
                  key={`${aw.awardId}-${aw.season}-${idx}`}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Medal className="w-3.5 h-3.5 text-orange-500 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="font-semibold truncate">
                        {lang === 'fa' ? aw.awardNameFa : aw.awardName}
                      </div>
                      <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                        {aw.clubName}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-num text-[11px] font-bold text-orange-600 dark:text-orange-400 shrink-0">
                    {t('intl.seasonLabel', { season: aw.season })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Personal Records */}
        {(lang === 'fa' ? ach.personalRecordsFa : ach.personalRecords).length > 0 && (
          <section className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <Star className="w-4 h-4 text-amber-500" aria-hidden="true" />
              <span>{t('plAch.personalRecords')}</span>
            </div>
            <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 space-y-1 text-xs text-neutral-700 dark:text-neutral-300">
              {(lang === 'fa' ? ach.personalRecordsFa : ach.personalRecords).map((rec, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <Award className="w-3 h-3 text-orange-500 shrink-0" aria-hidden="true" />
                  <span>{rec}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
