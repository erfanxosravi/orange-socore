import React from 'react';
import { ChevronRight } from 'lucide-react';
import { getClubsForLeague } from '../engine/data';
import { computeStandings, computeTopScorers } from '../engine/season';
import type { CareerState } from '../engine/types';
import { ClubCrest } from './ClubCrest';

interface StandingsViewProps {
  career: CareerState;
  mode: 'table' | 'scorers';
  onSelectClub?: (clubId: string) => void;
}

export const StandingsView: React.FC<StandingsViewProps> = ({ career, mode, onSelectClub }) => {
  const leagueClubs = getClubsForLeague(career.clubs, career.leagueId);
  const standings = computeStandings(leagueClubs, career.fixtures);
  const scorers = computeTopScorers(leagueClubs, 20);

  if (mode === 'table') {
    return (
      <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <th className="py-3 pl-3.5 pr-1.5 text-left font-medium w-8">#</th>
              <th className="py-3 px-1.5 text-left font-medium">Club</th>
              <th className="py-3 px-1.5 text-right font-medium">P</th>
              <th className="py-3 px-1.5 text-right font-medium">GD</th>
              <th className="py-3 px-1.5 text-right font-medium">Pts</th>
              <th className="py-3 pl-1.5 pr-3.5 text-right font-medium">Form</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {standings.map((row) => {
              const isUser = row.clubId === career.userClubId;
              return (
                <tr
                  key={row.clubId}
                  onClick={() => onSelectClub?.(row.clubId)}
                  className={`transition-colors ${
                    onSelectClub
                      ? 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 active:bg-slate-100 dark:active:bg-slate-800'
                      : ''
                  } ${isUser ? 'bg-emerald-50/80 dark:bg-emerald-950/35 font-semibold' : ''}`}
                >
                  <td className="py-2.5 pl-3.5 pr-1.5 font-mono-num text-xs">
                    <span
                      className={
                        row.rank === 1
                          ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                          : row.rank <= 3
                            ? 'text-sky-600 dark:text-sky-400 font-semibold'
                            : row.rank >= 9
                              ? 'text-rose-600 dark:text-rose-400 font-semibold'
                              : 'text-slate-500 dark:text-slate-400'
                      }
                    >
                      {row.rank}
                    </span>
                  </td>
                  <td className="py-1.5 px-1.5">
                    {onSelectClub ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectClub(row.clubId);
                        }}
                        aria-label={`View ${row.clubName} profile`}
                        className="min-h-[44px] w-full flex items-center justify-between gap-1.5 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <ClubCrest
                            shortName={row.shortName}
                            primaryColor={row.primaryColor}
                            secondaryColor={row.secondaryColor}
                            size="sm"
                          />
                          <span className="truncate max-w-[116px]">{row.clubName}</span>
                        </div>
                        <ChevronRight
                          className="w-3.5 h-3.5 text-slate-400 shrink-0"
                          aria-hidden="true"
                        />
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 min-w-0">
                        <ClubCrest
                          shortName={row.shortName}
                          primaryColor={row.primaryColor}
                          secondaryColor={row.secondaryColor}
                          size="sm"
                        />
                        <span className="truncate max-w-[130px]">{row.clubName}</span>
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-1.5 text-right font-mono-num text-xs">{row.played}</td>
                  <td className="py-2.5 px-1.5 text-right font-mono-num text-xs">
                    {row.gd > 0 ? `+${row.gd}` : row.gd}
                  </td>
                  <td className="py-2.5 px-1.5 text-right font-mono-num font-bold text-sm">
                    {row.points}
                  </td>
                  <td className="py-2.5 pl-1.5 pr-3.5">
                    <div className="flex items-center justify-end gap-0.5">
                      {row.form.length === 0 ? (
                        <span className="text-xs text-slate-400">-</span>
                      ) : (
                        row.form.slice(-3).map((res, idx) => (
                          <span
                            key={idx}
                            className={`w-4 h-4 rounded text-[9px] font-bold font-mono-num flex items-center justify-center ${
                              res === 'W'
                                ? 'bg-emerald-600 text-white'
                                : res === 'D'
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'bg-rose-600 text-white'
                            }`}
                          >
                            {res}
                          </span>
                        ))
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="px-3.5 py-2.5 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            <span>1st: Champion</span>
            <span>2nd–3rd: Continental</span>
            <span>9th–10th: Relegation</span>
          </div>
          {onSelectClub && (
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">
              Tap club for profile
            </span>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
      {scorers.map((entry, idx) => {
        const isUser = entry.clubId === career.userClubId;
        return (
          <button
            key={entry.player.id}
            type="button"
            onClick={() => onSelectClub?.(entry.clubId)}
            className={`w-full px-3.5 py-3 flex items-center justify-between gap-3 text-left transition-colors ${
              onSelectClub
                ? 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 active:bg-slate-100 dark:active:bg-slate-800'
                : ''
            } ${isUser ? 'bg-emerald-50/70 dark:bg-emerald-950/30' : ''}`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-6 font-mono-num text-xs font-bold text-slate-500 dark:text-slate-400 shrink-0">
                {idx + 1}
              </span>
              <div className="min-w-0">
                <div className="font-semibold text-sm truncate">{entry.player.name}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {entry.clubName} · {entry.player.role} · {entry.player.rating} OVR
                </div>
              </div>
            </div>

            <div className="text-right shrink-0 font-mono-num">
              <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 leading-none">
                {entry.player.goals} G
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                {entry.player.assists}A · {entry.player.appearances} Apps
              </div>
            </div>
          </button>
        );
      })}
    </section>
  );
};
