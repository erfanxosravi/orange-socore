import React from 'react';
import { ArrowRight, Award, Briefcase, ShieldAlert, Trophy } from 'lucide-react';
import { createInitialClubManagement } from '../engine/clubOps';
import { getClubsForLeague, getLeagueDef } from '../engine/data';
import {
  computeStandings,
  computeTopScorers,
  evaluateBoardVerdict,
  formatMoney,
  getOrdinal,
} from '../engine/season';
import { createStarterSponsorContract } from '../engine/sponsors';
import type { CareerState } from '../engine/types';
import { ClubCrest } from './ClubCrest';

interface SeasonEndViewProps {
  career: CareerState;
  onStartNewSeason: () => void;
  onBackToDashboard: () => void;
}

export const SeasonEndView: React.FC<SeasonEndViewProps> = ({
  career,
  onStartNewSeason,
  onBackToDashboard,
}) => {
  const userClub = career.clubs[career.userClubId];
  const leagueDef = getLeagueDef(career.leagueId);
  const leagueClubs = getClubsForLeague(career.clubs, career.leagueId);
  const standings = computeStandings(leagueClubs, career.fixtures);
  const userRow = standings.find((r) => r.clubId === userClub.id) ?? standings[0];
  const champion = standings[0];
  const topScorer = computeTopScorers(leagueClubs, 1)[0];
  const board = evaluateBoardVerdict(userClub, userRow.rank);
  const mgmt = career.clubManagement ?? createInitialClubManagement(userClub);
  const activeSponsor = mgmt.activeSponsor ?? createStarterSponsorContract(userClub);
  const sponsorMet =
    userRow.rank <= activeSponsor.targetMaxRank && activeSponsor.seasonsRemaining > 0;
  const sponsorPayout = sponsorMet ? activeSponsor.objectiveBonus : 0;

  return (
    <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-4 space-y-5">
      <div className="flex items-center gap-3.5">
        <ClubCrest
          shortName={userClub.shortName}
          primaryColor={userClub.primaryColor}
          secondaryColor={userClub.secondaryColor}
          size="xl"
        />
        <div className="min-w-0">
          <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            End of Season {career.season} · {leagueDef.name}
          </div>
          <h2 className="font-display text-2xl font-bold leading-tight">
            {userClub.name} Finished {userRow.rank}
            {getOrdinal(userRow.rank)}
          </h2>
        </div>
      </div>

      {/* Key Season Metrics */}
      <div className="grid grid-cols-2 gap-3 py-3 border-y border-slate-200 dark:border-slate-800">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Points</div>
          <div className="font-display text-xl font-bold font-mono-num">{userRow.points}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Record</div>
          <div className="font-display text-xl font-bold font-mono-num">
            {userRow.won}-{userRow.drawn}-{userRow.lost}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Goal Diff</div>
          <div className="font-display text-xl font-bold font-mono-num">
            {userRow.gd >= 0 ? `+${userRow.gd}` : userRow.gd}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Total End Bonus</div>
          <div className="font-display text-xl font-bold font-mono-num text-emerald-600 dark:text-emerald-400">
            +{formatMoney(board.prizeMoney + sponsorPayout)}
          </div>
        </div>
      </div>

      {/* League Honours & Sponsor Target */}
      <div className="space-y-2.5 text-sm">
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center gap-3">
          <Trophy className="w-5 h-5 text-amber-500 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-xs text-slate-500 dark:text-slate-400">League Champion</div>
            <div className="font-semibold truncate">
              {champion.clubName} ({champion.points} pts)
            </div>
          </div>
        </div>
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center gap-3">
          <Award className="w-5 h-5 text-emerald-500 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-xs text-slate-500 dark:text-slate-400">Golden Boot</div>
            <div className="font-semibold truncate">
              {topScorer ? `${topScorer.player.name} (${topScorer.player.goals} goals)` : 'N/A'}
            </div>
          </div>
        </div>
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Briefcase className="w-5 h-5 text-indigo-500 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {activeSponsor.brandName} · {activeSponsor.objectiveLabel}
              </div>
              <div className="font-semibold truncate">
                {sponsorMet ? 'Sponsor Target Achieved' : 'Sponsor Target Missed'}
              </div>
            </div>
          </div>
          <span
            className={`font-mono-num text-xs font-bold shrink-0 ${
              sponsorMet
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-slate-400'
            }`}
          >
            {sponsorMet ? `+${formatMoney(sponsorPayout)}` : '€0'}
          </span>
        </div>
      </div>

      {/* Board Verdict */}
      <div
        className={`p-3.5 rounded-2xl border space-y-1.5 ${
          board.verdict === 'PASSED'
            ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-800'
            : board.verdict === 'WARNING'
              ? 'bg-amber-50 dark:bg-amber-950/35 border-amber-300 dark:border-amber-800'
              : 'bg-rose-50 dark:bg-rose-950/35 border-rose-300 dark:border-rose-800'
        }`}
      >
        <div className="flex items-center gap-2 font-semibold text-sm">
          <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            Board Verdict:{' '}
            {board.verdict === 'PASSED'
              ? 'Objective Achieved'
              : board.verdict === 'WARNING'
                ? 'Below Target — Warning'
                : 'Final Notice'}
          </span>
        </div>
        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{board.summary}</p>
      </div>

      {/* Actions */}
      <div className="space-y-2.5 pt-1">
        <button
          type="button"
          onClick={onStartNewSeason}
          className="w-full h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-transform cursor-pointer"
        >
          <span>Start Season {career.season + 1} (Age Squad +1 Yr)</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onBackToDashboard}
          className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors inline-flex items-center justify-center cursor-pointer"
        >
          Inspect Final Standings
        </button>
      </div>
    </section>
  );
};
