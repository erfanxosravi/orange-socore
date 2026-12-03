import React, { useState } from 'react';
import { Award, Lock, Shirt, Sparkles, Star, Trophy } from 'lucide-react';
import { getHallOfFameEligibility } from '../engine/hallOfFame';
import type { CareerState, Club, HallOfFameEntry } from '../engine/types';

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
  const [tab, setTab] = useState<'legends' | 'induct'>('legends');

  const legends: HallOfFameEntry[] = career.hallOfFame?.[userClub.id] ?? [];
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
      <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Shirt className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>Retired Shirt Numbers</span>
          </div>
          <span className="font-mono-num text-xs font-semibold text-slate-500 dark:text-slate-400">
            {retiredNumbers.length} Locked
          </span>
        </div>

        {retiredNumbers.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            No numbers retired at {userClub.name} yet. Retire a club legend&apos;s shirt below to lock it permanently from squad selection.
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {retiredNumbers.map((num) => {
              const holder = legendByRetiredNum.get(num);
              const surname = holder ? holder.playerName.split(' ').slice(-1)[0] : 'Legend';
              return (
                <div
                  key={num}
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex flex-col items-center text-center gap-1"
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center font-display font-bold text-base shadow-xs border"
                    style={{
                      backgroundColor: userClub.primaryColor,
                      color: userClub.secondaryColor,
                      borderColor: userClub.secondaryColor,
                    }}
                  >
                    #{num}
                  </div>
                  <div className="text-xs font-semibold truncate w-full">{surname}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                    <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                    <span>Retired</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Switcher: Club Legends | Recognize Squad */}
      <div
        className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800"
        role="tablist"
        aria-label="Hall of Fame sections"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'legends'}
          onClick={() => setTab('legends')}
          className={`min-h-[44px] px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
            tab === 'legends'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Club Legends ({legends.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'induct'}
          onClick={() => setTab('induct')}
          className={`min-h-[44px] px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
            tab === 'induct'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Recognize Squad
        </button>
      </div>

      {tab === 'legends' ? (
        <div className="space-y-3">
          {legends.map((entry) => {
            const isRetired = retiredNumbers.includes(entry.shirtNumber) || entry.retiredNumber;
            return (
              <article
                key={entry.id}
                className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-11 h-11 rounded-xl flex flex-col items-center justify-center font-mono-num shrink-0 border"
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
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {entry.role} · {entry.nationality} · {entry.era}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-amber-600 dark:text-amber-400 shrink-0">
                    {entry.ratingPeak} Peak
                  </span>
                </div>

                {/* Career Stats Strip */}
                <div className="grid grid-cols-4 gap-1.5 text-center font-mono-num text-xs py-2 border-y border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="font-bold">{entry.appearances}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Apps</div>
                  </div>
                  <div>
                    <div className="font-bold">{entry.goals}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Goals</div>
                  </div>
                  <div>
                    <div className="font-bold">{entry.assists}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Assists</div>
                  </div>
                  <div>
                    <div className="font-bold text-amber-600 dark:text-amber-400">
                      {entry.trophies}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Trophies</div>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    &ldquo;{entry.memorableMoment}&rdquo;
                  </p>
                  <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 flex items-start gap-1.5">
                    <Trophy className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{entry.achievements.join(' · ')}</span>
                  </div>
                </div>

                {isRetired ? (
                  <div className="pt-1 flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Shirt #{entry.shirtNumber} Permanently Retired</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onRetireNumber(entry.id)}
                    aria-label={`Retire shirt #${entry.shirtNumber} for ${entry.playerName}`}
                    className="w-full min-h-[44px] rounded-xl border border-amber-400/70 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform cursor-pointer"
                  >
                    <Shirt className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Retire #{entry.shirtNumber} Shirt</span>
                  </button>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Induct Active Squad Legends</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Players qualify at 10+ apps, 8+ goal contributions, 12+ months loyalty, or a title campaign.
            </p>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {userClub.squad.map((player) => {
              const status = getHallOfFameEligibility(player, career);
              const numberTakenRetired = retiredNumbers.includes(player.shirtNumber);
              return (
                <div key={player.id} className="p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono-num text-xs font-bold text-slate-500 dark:text-slate-400 shrink-0">
                          #{player.shirtNumber}
                        </span>
                        <span className="font-semibold text-sm truncate">{player.name}</span>
                        <span className="font-mono-num text-xs font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                          {player.rating}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {player.role} · {player.appearances} apps · {player.goals}G/{player.assists}A ·{' '}
                        {Math.floor(player.monthsAtClub)}m
                      </div>
                      <div
                        className={`text-[11px] mt-0.5 font-medium ${
                          status.alreadyInducted || status.eligible
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {status.progressLabel}
                      </div>
                    </div>

                    {status.alreadyInducted ? (
                      <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1 shrink-0">
                        <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                        <span>Legend</span>
                      </span>
                    ) : !status.eligible ? (
                      <span className="text-[11px] font-medium text-slate-400 shrink-0">
                        Locked
                      </span>
                    ) : null}
                  </div>

                  {status.eligible && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onInductPlayer(player.id, false)}
                        className="min-h-[44px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Induct</span>
                      </button>
                      <button
                        type="button"
                        disabled={numberTakenRetired}
                        onClick={() => onInductPlayer(player.id, true)}
                        className="min-h-[44px] px-3 rounded-xl border border-amber-400/80 bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 active:scale-[0.98] disabled:opacity-40 transition-transform cursor-pointer"
                      >
                        <Shirt className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Induct &amp; Retire #{player.shirtNumber}</span>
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
