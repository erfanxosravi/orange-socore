import React, { useState } from 'react';
import { Award, Lock, Shirt, Sparkles, Star, Trophy } from 'lucide-react';
import { getHallOfFameEligibility } from '../engine/hallOfFame';
import type { CareerState, Club, HallOfFameEntry } from '../engine/types';
import { useLanguage } from './LanguageContext';

interface ClubHallOfFameViewProps {
  career: CareerState;
  userClub: Club;
  onInductPlayer: (playerId: string, retireAlso?: boolean) => void;
  onRetireNumber: (hofEntryId: string) => void;
}

export const ClubHallOfFameView: React.FC<ClubHallOfFameViewProps> = ({
  career,
  userClub,
  onInductPlayer,
  onRetireNumber,
}) => {
  const { t } = useLanguage();
  const [tab, setTab] = useState<'legends' | 'induct'>('legends');

  const legends: HallOfFameEntry[] = career.hallOfFame?.[userClub.id] ?? [];
  const retiredClubPlayers = (career.retiredPlayers ?? []).filter(
    (r) => r.clubId === userClub.id
  );
  const retiredNumbers: number[] = [...(career.retiredNumbers?.[userClub.id] ?? [])].sort(
    (a, b) => a - b
  );

  const legendByRetiredNum = new Map<number, HallOfFameEntry>();
  for (const entry of legends) {
    if (entry.retiredNumber) {
      legendByRetiredNum.set(entry.shirtNumber, entry);
    }
  }

  return (
    <div className="space-y-4">
      {/* Retired Shirt Numbers Rafters */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Shirt className="w-4 h-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
            <span>{t('hof.retiredTitle')}</span>
          </div>
          <span className="font-mono-num text-xs font-semibold text-neutral-500 dark:text-neutral-400">
            {t('hof.lockedCount', { count: retiredNumbers.length })}
          </span>
        </div>

        {retiredNumbers.length === 0 ? (
          <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
            {t('hof.noRetired', { club: userClub.name })}
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {retiredNumbers.map((num) => {
              const holder = legendByRetiredNum.get(num);
              const surname = holder ? holder.playerName.split(' ').slice(-1)[0] : t('hof.legend');
              return (
                <div
                  key={num}
                  className="p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 flex flex-col items-center text-center gap-1"
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center font-display font-bold text-base shadow-xs border ltr-nums"
                    style={{
                      backgroundColor: userClub.primaryColor,
                      color: userClub.secondaryColor,
                      borderColor: userClub.secondaryColor,
                    }}
                  >
                    #{num}
                  </div>
                  <div className="text-xs font-semibold truncate w-full">{surname}</div>
                  <div className="text-[10px] text-neutral-500 dark:text-neutral-400 inline-flex items-center gap-1">
                    <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                    <span>{t('hof.retired')}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Switcher: Club Legends | Recognize Squad */}
      <div
        className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800"
        role="tablist"
        aria-label={t('club.secHof')}
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'legends'}
          onClick={() => setTab('legends')}
          className={`min-h-[44px] px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
            tab === 'legends'
              ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
              : 'text-neutral-600 dark:text-neutral-400'
          }`}
        >
          {t('hof.tabLegends', { count: legends.length })}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'induct'}
          onClick={() => setTab('induct')}
          className={`min-h-[44px] px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
            tab === 'induct'
              ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
              : 'text-neutral-600 dark:text-neutral-400'
          }`}
        >
          {t('hof.tabInduct')}
        </button>
      </div>

      {tab === 'legends' ? (
        <div className="space-y-3">
          {legends.map((entry) => {
            const isRetired = retiredNumbers.includes(entry.shirtNumber) || entry.retiredNumber;
            return (
              <article
                key={entry.id}
                className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-11 h-11 rounded-xl flex flex-col items-center justify-center font-mono-num shrink-0 border ltr-nums"
                      style={{
                        backgroundColor: userClub.primaryColor,
                        color: userClub.secondaryColor,
                        borderColor: userClub.secondaryColor,
                      }}
                    >
                      <span className="text-sm font-bold leading-none">#{entry.shirtNumber}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-base font-bold truncate">
                        {entry.playerName}
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                        {entry.role} · {entry.nationality} · {entry.era}
                      </div>
                      {entry.legendaryRecognition && (
                        <div className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 inline-flex items-center gap-1 mt-0.5">
                          <Star className="w-3 h-3 fill-current" aria-hidden="true" />
                          <span>{t('retire.legendaryBadge')}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-amber-600 dark:text-amber-400 shrink-0">
                    {t('hof.peak', { ovr: entry.ratingPeak })}
                  </span>
                </div>

                {/* Career Stats Strip */}
                <div className="grid grid-cols-4 gap-1.5 text-center font-mono-num text-xs py-2 border-y border-neutral-100 dark:border-neutral-800">
                  <div>
                    <div className="font-bold">{entry.appearances}</div>
                    <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                      {t('hof.apps')}
                    </div>
                  </div>
                  <div>
                    <div className="font-bold">{entry.goals}</div>
                    <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                      {t('hof.goals')}
                    </div>
                  </div>
                  <div>
                    <div className="font-bold">{entry.assists}</div>
                    <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                      {t('hof.assists')}
                    </div>
                  </div>
                  <div>
                    <div className="font-bold text-amber-600 dark:text-amber-400">
                      {entry.trophies}
                    </div>
                    <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                      {t('hof.trophies')}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <p className="text-neutral-700 dark:text-neutral-300 leading-relaxed">
                    &ldquo;{entry.memorableMoment}&rdquo;
                  </p>
                  <div className="text-[11px] font-medium text-orange-700 dark:text-orange-400 flex items-start gap-1.5">
                    <Trophy className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{entry.achievements.join(' · ')}</span>
                  </div>
                </div>

                {isRetired ? (
                  <div className="pt-1 flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('hof.permanentlyRetired', { num: entry.shirtNumber })}</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onRetireNumber(entry.id)}
                    aria-label={t('hof.retireShirt', { num: entry.shirtNumber })}
                    className="w-full min-h-[44px] rounded-xl border border-amber-400/70 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform cursor-pointer"
                  >
                    <Shirt className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('hof.retireShirt', { num: entry.shirtNumber })}</span>
                  </button>
                )}
              </article>
            );
          })}

          {retiredClubPlayers.length > 0 && (
            <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
              <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                <h3 className="font-semibold text-sm">{t('retire.retiredLegendsTitle')}</h3>
                <span className="text-xs font-mono-num text-neutral-500 dark:text-neutral-400">
                  {retiredClubPlayers.length}
                </span>
              </div>
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                {retiredClubPlayers.map((rec) => (
                  <div key={rec.id} className="px-4 py-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm truncate">
                        #{rec.shirtNumber} {rec.playerName}
                      </span>
                      <span className="text-[11px] font-mono-num text-amber-600 dark:text-amber-400 shrink-0">
                        {t('hof.peak', { ovr: rec.peakRating })}
                      </span>
                    </div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      {t('retire.retiredAgeSeason', {
                        age: rec.retiredAge,
                        season: rec.retiredSeason,
                      })}{' '}
                      ·{' '}
                      {t('prof.legendStats', {
                        apps: rec.careerAppearances,
                        goals: rec.careerGoals,
                        assists: rec.careerAssists,
                        trophies: rec.careerTrophies,
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Award className="w-4 h-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
              <span>{t('hof.inductTitle')}</span>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">{t('hof.inductDesc')}</p>
          </div>

          <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
            {userClub.squad.map((player) => {
              const status = getHallOfFameEligibility(player, career);
              const numberTakenRetired = retiredNumbers.includes(player.shirtNumber);
              return (
                <div key={player.id} className="p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono-num text-xs font-bold text-neutral-500 dark:text-neutral-400 shrink-0 ltr-nums">
                          #{player.shirtNumber}
                        </span>
                        <span className="font-semibold text-sm truncate">{player.name}</span>
                        <span className="font-mono-num text-xs font-bold text-orange-600 dark:text-orange-400 shrink-0">
                          {player.rating}
                        </span>
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 truncate">
                        {player.role} · {t('prof.played', { count: player.appearances })} ·{' '}
                        {t('dash.goalsShort', { g: player.goals })} ·{' '}
                        {t('dash.assistsShort', { a: player.assists })}
                      </div>
                      <div
                        className={`text-[11px] mt-0.5 font-medium ${
                          status.alreadyInducted || status.eligible
                            ? 'text-orange-600 dark:text-orange-400'
                            : 'text-neutral-500 dark:text-neutral-400'
                        }`}
                      >
                        {status.progressLabel}
                      </div>
                    </div>

                    {status.alreadyInducted ? (
                      <span className="text-xs font-semibold text-orange-600 dark:text-orange-400 inline-flex items-center gap-1 shrink-0">
                        <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                        <span>{t('hof.legend')}</span>
                      </span>
                    ) : !status.eligible ? (
                      <span className="text-[11px] font-medium text-neutral-400 shrink-0">
                        {t('hof.locked')}
                      </span>
                    ) : null}
                  </div>

                  {status.eligible && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onInductPlayer(player.id, false)}
                        className="min-h-[44px] px-3 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t('hof.induct')}</span>
                      </button>
                      <button
                        type="button"
                        disabled={numberTakenRetired}
                        onClick={() => onInductPlayer(player.id, true)}
                        className="min-h-[44px] px-3 rounded-xl border border-amber-400/80 bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 active:scale-[0.98] disabled:opacity-40 transition-transform cursor-pointer"
                      >
                        <Shirt className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t('hof.inductAndRetire', { num: player.shirtNumber })}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
