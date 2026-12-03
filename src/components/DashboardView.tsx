import React from 'react';
import { ArrowRight, Play, Shield, TrendingUp, Trophy, Users, Wallet } from 'lucide-react';
import { getClubsForLeague, getLeagueDef } from '../engine/data';
import { getTeamLineRatings } from '../engine/formations';
import { getClubHarmony } from '../engine/harmony';
import { computeStandings, computeTopScorers, formatMoney, getOrdinal } from '../engine/season';
import type { CareerState } from '../engine/types';
import { ClubCrest } from './ClubCrest';

export type NavTab = 'dashboard' | 'tactics' | 'league' | 'transfers' | 'club';
export type LeagueSubTab = 'table' | 'fixtures' | 'scorers';

interface DashboardViewProps {
  career: CareerState;
  onNavigate: (tab: NavTab, leagueSub?: LeagueSubTab) => void;
  onPlayNextMatch: () => void;
  onOpenSeasonEnd: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  career,
  onNavigate,
  onPlayNextMatch,
  onOpenSeasonEnd,
}) => {
  const userClub = career.clubs[career.userClubId];
  const leagueDef = getLeagueDef(career.leagueId);
  const leagueClubs = getClubsForLeague(career.clubs, career.leagueId);
  const standings = computeStandings(leagueClubs, career.fixtures);
  const userRow = standings.find((r) => r.clubId === userClub.id) ?? standings[0];
  const lineRatings = getTeamLineRatings(userClub);
  const harmony = getClubHarmony(userClub);
  const scorers = computeTopScorers([userClub], 3);

  const nextFixture = career.fixtures.find(
    (f) =>
      !f.played &&
      f.matchday === career.matchday &&
      (f.homeClubId === userClub.id || f.awayClubId === userClub.id)
  );
  const homeClub = nextFixture ? career.clubs[nextFixture.homeClubId] : null;
  const awayClub = nextFixture ? career.clubs[nextFixture.awayClubId] : null;

  const lastMatches = career.fixtures
    .filter((f) => f.played && (f.homeClubId === userClub.id || f.awayClubId === userClub.id))
    .slice(-3)
    .reverse();

  return (
    <div className="space-y-4">
      {/* Primary Matchday Hero Card */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-4 space-y-4">
        {career.seasonComplete ? (
          <div className="space-y-3">
            <div className="space-y-1">
              <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                Season {career.season} Complete · {leagueDef.name}
              </div>
              <h2 className="font-display text-2xl font-bold">
                Finished {userRow.rank}
                {getOrdinal(userRow.rank)} ({userRow.points} pts)
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Review the board verdict, prize payout, and prepare for Season {career.season + 1}.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSeasonEnd}
              className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-transform cursor-pointer"
            >
              <Trophy className="w-4 h-4" aria-hidden="true" />
              <span>View Season Verdict</span>
            </button>
          </div>
        ) : nextFixture && homeClub && awayClub ? (
          <>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                Season {career.season} · MD {career.matchday} of 18
              </span>
              <span className="truncate">{homeClub.stadium}</span>
            </div>

            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 py-1">
              <div className="flex flex-col items-center text-center min-w-0 gap-2">
                <ClubCrest
                  shortName={homeClub.shortName}
                  primaryColor={homeClub.primaryColor}
                  secondaryColor={homeClub.secondaryColor}
                  size="lg"
                />
                <div className="min-w-0 w-full">
                  <div className="font-display text-base font-bold leading-tight truncate">
                    {homeClub.name}
                  </div>
                  <div className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                    Home · {getTeamLineRatings(homeClub).overall} OVR
                  </div>
                </div>
              </div>

              <span className="font-display text-base font-bold text-slate-400 px-1">vs</span>

              <div className="flex flex-col items-center text-center min-w-0 gap-2">
                <ClubCrest
                  shortName={awayClub.shortName}
                  primaryColor={awayClub.primaryColor}
                  secondaryColor={awayClub.secondaryColor}
                  size="lg"
                />
                <div className="min-w-0 w-full">
                  <div className="font-display text-base font-bold leading-tight truncate">
                    {awayClub.name}
                  </div>
                  <div className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                    Away · {getTeamLineRatings(awayClub).overall} OVR
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={onPlayNextMatch}
                className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-transform cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Kick Off Matchday {career.matchday}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tactics')}
                className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 active:scale-[0.99] text-xs font-semibold text-slate-800 dark:text-slate-200 transition-transform cursor-pointer"
              >
                Edit Lineup ({userClub.formation} · {userClub.mentality})
              </button>
            </div>
          </>
        ) : null}
      </section>

      {/* 2x2 Quick Shortcut Metric Tiles */}
      <section className="grid grid-cols-2 gap-3" aria-label="Club overview shortcuts">
        <button
          type="button"
          onClick={() => onNavigate('league', 'table')}
          className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-3.5 text-left active:scale-[0.98] transition-transform cursor-pointer"
        >
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>League Position</span>
            <Trophy className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          </div>
          <div className="font-display text-2xl font-bold font-mono-num mt-1">
            {userRow.rank}
            {getOrdinal(userRow.rank)}
            <span className="text-xs font-sans font-normal text-slate-500 dark:text-slate-400 ml-1.5">
              {userRow.points} pts
            </span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
            Target: {userClub.objective.label}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('transfers')}
          className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-3.5 text-left active:scale-[0.98] transition-transform cursor-pointer"
        >
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Transfer Budget</span>
            <Wallet className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          </div>
          <div className="font-display text-2xl font-bold font-mono-num text-emerald-600 dark:text-emerald-400 mt-1">
            {formatMoney(userClub.budget)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
            Tap to open market
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tactics')}
          className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-3.5 text-left active:scale-[0.98] transition-transform cursor-pointer"
        >
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Starting XI</span>
            <Shield className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          </div>
          <div className="font-display text-2xl font-bold font-mono-num mt-1">
            {lineRatings.overall} OVR
          </div>
          <div className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400 mt-1 truncate">
            A {lineRatings.attack} · M {lineRatings.midfield} · D {lineRatings.defense}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('league', 'fixtures')}
          className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-3.5 text-left active:scale-[0.98] transition-transform cursor-pointer"
        >
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Recent Form</span>
            <TrendingUp className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          </div>
          <div className="flex items-center gap-1 mt-2 min-h-[24px]">
            {userRow.form.length === 0 ? (
              <span className="text-xs text-slate-500 dark:text-slate-400">No matches yet</span>
            ) : (
              userRow.form.slice(-4).map((res, i) => (
                <span
                  key={i}
                  className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold font-mono-num ${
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
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 truncate">
            View fixtures &amp; results
          </div>
        </button>
      </section>

      {/* Team Harmony Summary Card */}
      <button
        type="button"
        onClick={() => onNavigate('tactics')}
        className="w-full border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-4 text-left space-y-2.5 active:scale-[0.99] transition-transform cursor-pointer"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>Team Harmony · {harmony.tierLabel}</span>
          </div>
          <span className="font-mono-num text-sm font-bold text-emerald-600 dark:text-emerald-400">
            {harmony.harmonyScore}% (+{harmony.avgBonus.toFixed(1)})
          </span>
        </div>
        <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-emerald-600 transition-all duration-300"
            style={{ width: `${harmony.harmonyScore}%` }}
          />
        </div>
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="truncate">
            {harmony.avgMonths}m avg · Next: {harmony.nextMilestoneLabel}
          </span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </div>
      </button>

      {/* Standings Snapshot (Top 5) */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-semibold text-sm">{leagueDef.name} Snapshot</h3>
          <button
            type="button"
            onClick={() => onNavigate('league', 'table')}
            className="min-h-[36px] px-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Full Table</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <th className="py-2 pl-4 pr-2 text-left font-medium w-8">#</th>
              <th className="py-2 px-2 text-left font-medium">Club</th>
              <th className="py-2 px-2 text-right font-medium">P</th>
              <th className="py-2 px-2 text-right font-medium">GD</th>
              <th className="py-2 pl-2 pr-4 text-right font-medium">Pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {standings.slice(0, 5).map((row) => {
              const isUser = row.clubId === userClub.id;
              return (
                <tr
                  key={row.clubId}
                  className={isUser ? 'bg-emerald-50/70 dark:bg-emerald-950/35 font-semibold' : ''}
                >
                  <td className="py-2.5 pl-4 pr-2 font-mono-num text-xs text-slate-500 dark:text-slate-400">
                    {row.rank}
                  </td>
                  <td className="py-2.5 px-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <ClubCrest
                        shortName={row.shortName}
                        primaryColor={row.primaryColor}
                        secondaryColor={row.secondaryColor}
                        size="sm"
                      />
                      <span className="truncate max-w-[160px]">{row.clubName}</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono-num text-xs">{row.played}</td>
                  <td className="py-2.5 px-2 text-right font-mono-num text-xs">
                    {row.gd > 0 ? `+${row.gd}` : row.gd}
                  </td>
                  <td className="py-2.5 pl-2 pr-4 text-right font-mono-num font-bold">
                    {row.points}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Club Top Scorers & Recent Results */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-semibold text-sm">Club Top Scorers</h3>
          <button
            type="button"
            onClick={() => onNavigate('league', 'scorers')}
            className="min-h-[36px] px-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 cursor-pointer"
          >
            League Leaders
          </button>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {scorers.map((entry) => (
            <div
              key={entry.player.id}
              className="px-4 py-2.5 flex items-center justify-between text-sm"
            >
              <div className="min-w-0">
                <div className="font-medium truncate">
                  <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400 mr-1.5">
                    #{entry.player.shirtNumber}
                  </span>
                  {entry.player.name}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {entry.player.role} · OVR {entry.player.rating}
                </div>
              </div>
              <div className="text-right font-mono-num shrink-0">
                <span className="font-bold">{entry.player.goals} G</span>
                <span className="text-xs text-slate-500 dark:text-slate-400 ml-2">
                  {entry.player.assists} A
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {lastMatches.length > 0 && (
        <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-semibold text-sm">Recent Results</h3>
            <button
              type="button"
              onClick={() => onNavigate('league', 'fixtures')}
              className="min-h-[36px] px-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 cursor-pointer"
            >
              All Fixtures
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {lastMatches.map((fx) => {
              const h = career.clubs[fx.homeClubId];
              const a = career.clubs[fx.awayClubId];
              return (
                <div
                  key={fx.id}
                  className="px-4 py-2.5 flex items-center justify-between text-sm"
                >
                  <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400 w-10">
                    MD{fx.matchday}
                  </span>
                  <span className="flex-1 truncate font-medium text-right pr-2">
                    {h.shortName}
                  </span>
                  <span className="font-mono-num font-bold px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                    {fx.homeGoals} - {fx.awayGoals}
                  </span>
                  <span className="flex-1 truncate font-medium pl-2">{a.shortName}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
