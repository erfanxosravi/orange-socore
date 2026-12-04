import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getClubsForLeague } from '../engine/data';
import { formatFormLetter } from '../engine/i18n';
import { computeStandings, computeTopAssists, computeTopScorers } from '../engine/season';
import { computeMlsConferenceTables } from '../engine/mlsAndCups';
import type { CareerState, StandingsRow } from '../engine/types';
import { ClubCrest } from './ClubCrest';
import { useLanguage } from './LanguageContext';
import { NationalityBadge } from './NationalityBadge';

interface StandingsViewProps {
  career: CareerState;
  mode: 'table' | 'scorers';
  onSelectClub?: (clubId: string) => void;
}

export const StandingsView: React.FC<StandingsViewProps> = React.memo(({ career, mode, onSelectClub }) => {
  const { lang, isRtl, t } = useLanguage();
  const leagueClubs = useMemo(
    () => getClubsForLeague(career.clubs, career.leagueId),
    [career.clubs, career.leagueId]
  );
  const standings = useMemo(
    () => (mode === 'table' ? computeStandings(leagueClubs, career.fixtures) : []),
    [mode, leagueClubs, career.fixtures]
  );
  const mlsTables = useMemo(
    () =>
      mode === 'table' && career.leagueId === 'mls'
        ? computeMlsConferenceTables(career.clubs, career.fixtures, standings)
        : null,
    [mode, career.leagueId, career.clubs, career.fixtures, standings]
  );
  const [leaderboardTab, setLeaderboardTab] = useState<'scorers' | 'assists'>('scorers');
  const scorers = useMemo(
    () => (mode === 'scorers' ? computeTopScorers(leagueClubs, 20) : []),
    [mode, leagueClubs]
  );
  const topAssisters = useMemo(
    () => (mode === 'scorers' ? computeTopAssists(leagueClubs, 20) : []),
    [mode, leagueClubs]
  );
  const ChevronEnd = isRtl ? ChevronLeft : ChevronRight;

  const renderTableCard = (
    rows: StandingsRow[],
    title?: string,
    highlightCutoff = 3,
    showRelegation = true
  ) => (
    <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
      {title && (
        <div className="px-3.5 py-2.5 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/40 font-display text-sm font-bold">
          {title}
        </div>
      )}
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-neutral-500 dark:text-neutral-400 border-b border-neutral-200 dark:border-neutral-800">
            <th className="py-3 ps-3.5 pe-1.5 text-start font-medium w-8">#</th>
            <th className="py-3 px-1.5 text-start font-medium">{t('dash.colClub')}</th>
            <th className="py-3 px-1.5 text-end font-medium">{t('dash.colP')}</th>
            <th className="py-3 px-1.5 text-end font-medium">{t('dash.colGD')}</th>
            <th className="py-3 px-1.5 text-end font-medium">{t('dash.colPts')}</th>
            <th className="py-3 ps-1.5 pe-3.5 text-end font-medium">{t('dash.colForm')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
          {rows.map((row) => {
            const isUser = row.clubId === career.userClubId;
            return (
              <tr
                key={row.clubId}
                onClick={() => onSelectClub?.(row.clubId)}
                className={`transition-colors ${
                  onSelectClub
                    ? 'cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/50 active:bg-neutral-100 dark:active:bg-neutral-800'
                    : ''
                } ${isUser ? 'bg-orange-50/80 dark:bg-orange-950/35 font-semibold' : ''}`}
              >
                <td className="py-2.5 ps-3.5 pe-1.5 font-mono-num text-xs">
                  <span
                    className={
                      row.rank === 1
                        ? 'text-orange-600 dark:text-orange-400 font-bold'
                        : row.rank <= highlightCutoff
                          ? 'text-sky-600 dark:text-sky-400 font-semibold'
                          : showRelegation && row.rank >= 9
                            ? 'text-rose-600 dark:text-rose-400 font-semibold'
                            : 'text-neutral-500 dark:text-neutral-400'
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
                      aria-label={t('standings.viewProfileAria', { club: row.clubName })}
                      className="min-h-[44px] w-full flex items-center justify-between gap-1.5 text-start cursor-pointer"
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
                      <ChevronEnd
                        className="w-3.5 h-3.5 text-neutral-400 shrink-0"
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
                <td className="py-2.5 px-1.5 text-end font-mono-num text-xs">{row.played}</td>
                <td className="py-2.5 px-1.5 text-end font-mono-num ltr-nums text-xs">
                  {row.gd > 0 ? `+${row.gd}` : row.gd}
                </td>
                <td className="py-2.5 px-1.5 text-end font-mono-num font-bold text-sm">
                  {row.points}
                </td>
                <td className="py-2.5 ps-1.5 pe-3.5">
                  <div className="flex items-center justify-end gap-0.5">
                    {row.form.length === 0 ? (
                      <span className="text-xs text-neutral-400">-</span>
                    ) : (
                      row.form.slice(-3).map((res, idx) => (
                        <span
                          key={idx}
                          className={`w-4 h-4 rounded text-[9px] font-bold font-mono-num flex items-center justify-center ${
                            res === 'W'
                              ? 'bg-orange-500 text-white'
                              : res === 'D'
                                ? 'bg-amber-500 text-neutral-950'
                                : 'bg-rose-600 text-white'
                          }`}
                        >
                          {formatFormLetter(res, lang)}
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
      {!title && (
        <div className="px-3.5 py-2.5 border-t border-neutral-200 dark:border-neutral-800 text-[11px] text-neutral-500 dark:text-neutral-400 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            <span>{t('standings.legendChamp')}</span>
            <span>{t('standings.legendCont')}</span>
            <span>{t('standings.legendRel')}</span>
          </div>
          {onSelectClub && (
            <span className="text-orange-600 dark:text-orange-400 font-medium">
              {t('standings.tapProfile')}
            </span>
          )}
        </div>
      )}
    </section>
  );

  if (mode === 'table') {
    if (mlsTables) {
      return (
        <div className="space-y-4">
          {renderTableCard(mlsTables.east, t('cup.mlsEastConf'), 4, false)}
          {renderTableCard(mlsTables.west, t('cup.mlsWestConf'), 4, false)}
          {renderTableCard(mlsTables.supportersShield, t('cup.supportersShield'), 3, false)}
        </div>
      );
    }
    return renderTableCard(standings);
  }

  const activeList = leaderboardTab === 'assists' ? topAssisters : scorers;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800">
        <button
          type="button"
          onClick={() => setLeaderboardTab('scorers')}
          data-testid="league-leaderboard-scorers"
          className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            leaderboardTab === 'scorers'
              ? 'bg-orange-500 text-white shadow-xs'
              : 'text-neutral-600 dark:text-neutral-400'
          }`}
        >
          {t('standings.topScorers')}
        </button>
        <button
          type="button"
          onClick={() => setLeaderboardTab('assists')}
          data-testid="league-leaderboard-assists"
          className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            leaderboardTab === 'assists'
              ? 'bg-orange-500 text-white shadow-xs'
              : 'text-neutral-600 dark:text-neutral-400'
          }`}
        >
          {t('standings.topAssists')}
        </button>
      </div>

      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 divide-y divide-neutral-100 dark:divide-neutral-800/80 overflow-hidden">
        {activeList.map((entry, idx) => {
          const isUser = entry.clubId === career.userClubId;
          return (
            <button
              key={entry.player.id}
              type="button"
              onClick={() => onSelectClub?.(entry.clubId)}
              className={`w-full px-3.5 py-3 flex items-center justify-between gap-3 text-start transition-colors perf-list-row-sm ${
                onSelectClub
                  ? 'cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/50 active:bg-neutral-100 dark:active:bg-neutral-800'
                  : ''
              } ${isUser ? 'bg-orange-50/70 dark:bg-orange-950/30' : ''}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-6 font-mono-num text-xs font-bold text-neutral-500 dark:text-neutral-400 shrink-0">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <div className="font-semibold text-sm truncate flex items-center gap-1.5">
                    <span className="truncate">{entry.player.name}</span>
                    <NationalityBadge nationality={entry.player.nationality} compact />
                  </div>
                  <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                    {entry.clubName} · {entry.player.role} · {entry.player.rating} {t('setup.ovr')}
                  </div>
                </div>
              </div>

              <div className="text-end shrink-0 font-mono-num">
                {leaderboardTab === 'assists' ? (
                  <>
                    <div className="text-base font-bold text-orange-600 dark:text-orange-400 leading-none">
                      {t('dash.assistsShort', { a: entry.player.assists })}
                    </div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
                      {t('standings.goalsAndApps', {
                        g: entry.player.goals,
                        apps: entry.player.appearances,
                      })}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-base font-bold text-orange-600 dark:text-orange-400 leading-none">
                      {t('dash.goalsShort', { g: entry.player.goals })}
                    </div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
                      {t('standings.apps', {
                        a: entry.player.assists,
                        apps: entry.player.appearances,
                      })}
                    </div>
                  </>
                )}
              </div>
            </button>
          );
        })}
      </section>
    </div>
  );
});
