import React from 'react';
import { ArrowRight, Award, Briefcase, Clock, ShieldAlert, Trophy } from 'lucide-react';
import { createInitialClubManagement } from '../engine/clubOps';
import { getClubsForLeague, getLeagueDef } from '../engine/data';
import { formatRankOrdinal, translateLeagueName, translateObjective } from '../engine/i18n';
import {
  computeStandings,
  computeTopScorers,
  evaluateBoardVerdict,
  formatMoney,
} from '../engine/season';
import { createStarterSponsorContract } from '../engine/sponsors';
import type { CareerState } from '../engine/types';
import { ClubCrest } from './ClubCrest';
import { useLanguage } from './LanguageContext';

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
  const { lang, isRtl, t } = useLanguage();
  const userClub = career.clubs[career.userClubId];
  const leagueDef = getLeagueDef(career.leagueId);
  const leagueName = translateLeagueName(career.leagueId, leagueDef.name, lang);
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

  const veteranDecisions = userClub.squad.filter(
    (p) => p.retirementStatus && p.retirementStatus !== 'active'
  );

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
            {t('seasonEnd.header', { season: career.season, league: leagueName })}
          </div>
          <h2 className="font-display text-2xl font-bold leading-tight">
            {t('seasonEnd.finished', {
              club: userClub.name,
              rank: formatRankOrdinal(userRow.rank, lang),
            })}
          </h2>
        </div>
      </div>

      {/* Key Season Metrics */}
      <div className="grid grid-cols-2 gap-3 py-3 border-y border-slate-200 dark:border-slate-800">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">{t('seasonEnd.points')}</div>
          <div className="font-display text-xl font-bold font-mono-num">{userRow.points}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">{t('seasonEnd.record')}</div>
          <div className="font-display text-xl font-bold font-mono-num ltr-nums">
            {userRow.won}-{userRow.drawn}-{userRow.lost}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {t('seasonEnd.goalDiff')}
          </div>
          <div className="font-display text-xl font-bold font-mono-num ltr-nums">
            {userRow.gd >= 0 ? `+${userRow.gd}` : userRow.gd}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {t('seasonEnd.totalBonus')}
          </div>
          <div className="font-display text-xl font-bold font-mono-num text-emerald-600 dark:text-emerald-400 ltr-nums">
            +{formatMoney(board.prizeMoney + sponsorPayout)}
          </div>
        </div>
      </div>

      {/* League Honours & Sponsor Target */}
      <div className="space-y-2.5 text-sm">
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center gap-3">
          <Trophy className="w-5 h-5 text-amber-500 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {t('seasonEnd.champion')}
            </div>
            <div className="font-semibold truncate">
              {champion.clubName} ({t('dash.ptsShort', { pts: champion.points })})
            </div>
          </div>
        </div>
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center gap-3">
          <Award className="w-5 h-5 text-emerald-500 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {t('seasonEnd.goldenBoot')}
            </div>
            <div className="font-semibold truncate">
              {topScorer
                ? t('seasonEnd.goalsParen', {
                    name: topScorer.player.name,
                    goals: topScorer.player.goals,
                  })
                : '—'}
            </div>
          </div>
        </div>
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Briefcase className="w-5 h-5 text-indigo-500 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {activeSponsor.brandName} ·{' '}
                {translateObjective(activeSponsor.objectiveLabel, lang)}
              </div>
              <div className="font-semibold truncate">
                {sponsorMet ? t('seasonEnd.sponsorMet') : t('seasonEnd.sponsorMissed')}
              </div>
            </div>
          </div>
          <span
            className={`font-mono-num text-xs font-bold shrink-0 ltr-nums ${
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
            {t('seasonEnd.boardVerdict')}{' '}
            {board.verdict === 'PASSED'
              ? t('seasonEnd.verdictPassed')
              : board.verdict === 'WARNING'
                ? t('seasonEnd.verdictWarning')
                : t('seasonEnd.verdictSacked')}
          </span>
        </div>
        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{board.summary}</p>
      </div>

      {/* End-of-Season Retirements & Veteran Decisions */}
      {veteranDecisions.length > 0 && (
        <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2.5">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Clock className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
            <span>{t('retire.seasonEndTitle')}</span>
          </div>
          <div className="space-y-2">
            {veteranDecisions.map((p) => (
              <div key={p.id} className="text-xs space-y-0.5">
                <div className="flex items-center justify-between gap-2 font-semibold">
                  <span className="truncate">
                    #{p.shirtNumber} {p.name} ({t('setup.ageUnit', { age: p.age })})
                  </span>
                  <span className="font-mono-num text-slate-500 dark:text-slate-400 shrink-0">
                    {p.rating} {t('setup.ovr')}
                  </span>
                </div>
                <p
                  className={
                    p.retirementStatus === 'retiring_end_of_season'
                      ? 'text-rose-600 dark:text-rose-400 font-medium'
                      : p.retirementStatus === 'one_more_season'
                        ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                        : 'text-amber-600 dark:text-amber-400 font-medium'
                  }
                >
                  {p.retirementStatus === 'retiring_end_of_season'
                    ? t('retire.retiringAfterSeason', { season: career.season })
                    : p.retirementStatus === 'one_more_season'
                      ? t('retire.continuingNextSeason')
                      : t('retire.considering')}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="space-y-2.5 pt-1">
        <button
          type="button"
          onClick={onStartNewSeason}
          className="w-full h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-transform cursor-pointer"
        >
          <span>{t('seasonEnd.startNext', { season: career.season + 1 })}</span>
          <ArrowRight className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onBackToDashboard}
          className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors inline-flex items-center justify-center cursor-pointer"
        >
          {t('seasonEnd.inspectTable')}
        </button>
      </div>
    </section>
  );
};
