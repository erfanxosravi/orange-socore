import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { CareerState } from '../engine/types';
import { ClubCrest } from './ClubCrest';

interface FixturesViewProps {
  career: CareerState;
  onSelectClub?: (clubId: string) => void;
}

export const FixturesView: React.FC<FixturesViewProps> = ({ career, onSelectClub }) => {
  const defaultMd = Math.min(18, Math.max(1, career.matchday));
  const [selectedMd, setSelectedMd] = useState<number>(defaultMd);
  const [myClubOnly, setMyClubOnly] = useState<boolean>(false);

  const visibleFixtures = myClubOnly
    ? career.fixtures.filter(
        (f) => f.homeClubId === career.userClubId || f.awayClubId === career.userClubId
      )
    : career.fixtures.filter((f) => f.matchday === selectedMd);

  return (
    <div className="space-y-3.5">
      {/* Matchday Stepper + Club Filter */}
      <div className="space-y-2.5">
        {!myClubOnly && (
          <div className="flex items-center justify-between gap-1 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-1">
            <button
              type="button"
              aria-label="Previous matchday"
              disabled={selectedMd <= 1}
              onClick={() => setSelectedMd((m) => Math.max(1, m - 1))}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <select
              aria-label="Select matchday"
              value={selectedMd}
              onChange={(e) => setSelectedMd(Number(e.target.value))}
              className="flex-1 text-center bg-transparent text-base font-mono-num font-semibold py-2 focus:outline-none cursor-pointer"
            >
              {Array.from({ length: 18 }, (_, i) => i + 1).map((md) => (
                <option key={md} value={md} className="dark:bg-slate-900">
                  Matchday {md} of 18
                </option>
              ))}
            </select>
            <button
              type="button"
              aria-label="Next matchday"
              disabled={selectedMd >= 18}
              onClick={() => setSelectedMd((m) => Math.min(18, m + 1))}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setMyClubOnly((v) => !v)}
          className={`w-full min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
            myClubOnly
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          {myClubOnly ? 'Showing: My Club Full Schedule (Tap for All)' : 'Filter: My Club Schedule Only'}
        </button>
      </div>

      {/* Match Cards */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
        {visibleFixtures.map((fx) => {
          const home = career.clubs[fx.homeClubId];
          const away = career.clubs[fx.awayClubId];
          const involvesUser =
            fx.homeClubId === career.userClubId || fx.awayClubId === career.userClubId;
          const goals = fx.events.filter((e) => e.type === 'goal');

          return (
            <div
              key={fx.id}
              className={`p-3.5 space-y-2 ${
                involvesUser ? 'bg-emerald-50/50 dark:bg-emerald-950/25' : ''
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                <span>Matchday {fx.matchday}</span>
                <span>{fx.played ? 'Full Time' : 'Upcoming'}</span>
              </div>

              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => onSelectClub?.(home.id)}
                  className="min-h-[44px] flex items-center justify-end gap-2 min-w-0 cursor-pointer hover:text-emerald-600 dark:hover:text-emerald-400"
                >
                  <span className="text-xs font-semibold truncate text-right">{home.name}</span>
                  <div className="shrink-0">
                    <ClubCrest
                      shortName={home.shortName}
                      primaryColor={home.primaryColor}
                      secondaryColor={home.secondaryColor}
                      size="sm"
                    />
                  </div>
                </button>

                <div className="min-w-[54px] text-center shrink-0">
                  {fx.played ? (
                    <span className="font-mono-num font-bold text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 whitespace-nowrap">
                      {fx.homeGoals} - {fx.awayGoals}
                    </span>
                  ) : (
                    <span className="text-xs font-mono-num text-slate-400">vs</span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onSelectClub?.(away.id)}
                  className="min-h-[44px] flex items-center gap-2 min-w-0 cursor-pointer hover:text-emerald-600 dark:hover:text-emerald-400"
                >
                  <div className="shrink-0">
                    <ClubCrest
                      shortName={away.shortName}
                      primaryColor={away.primaryColor}
                      secondaryColor={away.secondaryColor}
                      size="sm"
                    />
                  </div>
                  <span className="text-xs font-semibold truncate text-left">{away.name}</span>
                </button>
              </div>

              {fx.played && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-0.5 pt-0.5">
                  <div>
                    Shots {fx.homeShots}–{fx.awayShots} · On Target {fx.homeOnTarget}–
                    {fx.awayOnTarget} · Poss {fx.homePossession}%–{100 - fx.homePossession}%
                  </div>
                  {goals.length > 0 && (
                    <div className="text-slate-600 dark:text-slate-300">
                      Scorers: {goals.map((g) => `${g.playerName} (${g.minute}')`).join(', ')}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
};
