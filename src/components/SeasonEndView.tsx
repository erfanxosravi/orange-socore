import React from 'react';
import { ArrowRight, Award, Briefcase, Clock, Crown, Globe, ShieldAlert, Trophy } from 'lucide-react';
import { GLOBAL_AWARDS } from '../engine/awardsEngine';
import { createInitialClubManagement } from '../engine/clubOps';
import { getClubsForLeague, getLeagueDef } from '../engine/data';
import { formatRankOrdinal, translateLeagueName, translateObjective } from '../engine/i18n';
import {
  getNextPlayableUserInternationalMatch,
  INTERNATIONAL_COMPETITIONS,
} from '../engine/internationalCompetitions';
import { ensureManagerProfile, getManagerFullName } from '../engine/managerEngine';
import {
  computeStandings,
  computeTopScorers,
  evaluateBoardVerdict,
  formatMoney,
} from '../engine/season';
import { createStarterSponsorContract } from '../engine/sponsors';
import type { CareerState, GlobalAwardId } from '../engine/types';
import { ClubCrest } from './ClubCrest';
import { useLanguage } from './LanguageContext';

interface SeasonEndViewProps {
  career: CareerState;
  onStartNewSeason: () => void;
  onBackToDashboard: () => void;
  onOpenAwards?: () => void;
  onPlayPendingIntl?: (matchId: string) => void;
}

export const SeasonEndView: React.FC<SeasonEndViewProps> = ({
  career,
  onStartNewSeason,
  onBackToDashboard,
  onOpenAwards,
  onPlayPendingIntl,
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

  const manager = ensureManagerProfile(career);
  const managerFullName = getManagerFullName(manager);
  const ceremony = career.globalAwards?.ceremonyHistory.find((c) => c.season === career.season);
  const headlineAwardIds: GlobalAwardId[] = [
    'ballon-dor',
    'fifa-the-best',
    'european-golden-shoe',
    'ucl-pots',
    'afc-poty',
  ];
  const headlineAwards = (ceremony?.awards ?? []).filter((a) =>
    headlineAwardIds.includes(a.awardId)
  );
  const uclEdition = career.internationalCompetitions?.editions.ucl;
  const acleEdition = career.internationalCompetitions?.editions.acle;
  const pendingIntl = getNextPlayableUserInternationalMatch(career);
  const userLoans = (career.activeLoans ?? []).filter(
    (d) => d.fromClubId === userClub.id || d.toClubId === userClub.id
  );

  return (
    <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-5">
      <div className="flex items-center gap-3.5">
        <ClubCrest
          shortName={userClub.shortName}
          primaryColor={userClub.primaryColor}
          secondaryColor={userClub.secondaryColor}
          size="xl"
        />
        <div className="min-w-0">
          <div className="text-xs font-medium text-orange-600 dark:text-orange-400">
            {t('seasonEnd.header', { season: career.season, league: leagueName })} · {managerFullName}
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
      <div className="grid grid-cols-2 gap-3 py-3 border-y border-neutral-200 dark:border-neutral-800">
        <div>
          <div className="text-xs text-neutral-500 dark:text-neutral-400">{t('seasonEnd.points')}</div>
          <div className="font-display text-xl font-bold font-mono-num">{userRow.points}</div>
        </div>
        <div>
          <div className="text-xs text-neutral-500 dark:text-neutral-400">{t('seasonEnd.record')}</div>
          <div className="font-display text-xl font-bold font-mono-num ltr-nums">
            {userRow.won}-{userRow.drawn}-{userRow.lost}
          </div>
        </div>
        <div>
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            {t('seasonEnd.goalDiff')}
          </div>
          <div className="font-display text-xl font-bold font-mono-num ltr-nums">
            {userRow.gd >= 0 ? `+${userRow.gd}` : userRow.gd}
          </div>
        </div>
        <div>
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            {t('seasonEnd.totalBonus')}
          </div>
          <div className="font-display text-xl font-bold font-mono-num text-orange-600 dark:text-orange-400 ltr-nums">
            +{formatMoney(board.prizeMoney + sponsorPayout)}
          </div>
        </div>
      </div>

      {/* League Honours & Sponsor Target */}
      <div className="space-y-2.5 text-sm">
        <div className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 flex items-center gap-3">
          <Trophy className="w-5 h-5 text-amber-500 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">
              {t('seasonEnd.champion')}
            </div>
            <div className="font-semibold truncate">
              {champion.clubName} ({t('dash.ptsShort', { pts: champion.points })})
            </div>
          </div>
        </div>
        <div className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 flex items-center gap-3">
          <Award className="w-5 h-5 text-orange-500 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">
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
        <div className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Briefcase className="w-5 h-5 text-indigo-500 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-xs text-neutral-500 dark:text-neutral-400">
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
                ? 'text-orange-600 dark:text-orange-400'
                : 'text-neutral-400'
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
            ? 'bg-orange-50 dark:bg-orange-950/35 border-orange-300 dark:border-orange-800'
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
        <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed">{board.summary}</p>
      </div>

      {/* End-of-Season Retirements & Veteran Decisions */}
      {veteranDecisions.length > 0 && (
        <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 space-y-2.5">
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
                  <span className="font-mono-num text-neutral-500 dark:text-neutral-400 shrink-0">
                    {p.rating} {t('setup.ovr')}
                  </span>
                </div>
                <p
                  className={
                    p.retirementStatus === 'retiring_end_of_season'
                      ? 'text-rose-600 dark:text-rose-400 font-medium'
                      : p.retirementStatus === 'one_more_season'
                        ? 'text-orange-600 dark:text-orange-400 font-medium'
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

      {/* End-of-Season Loans Overview */}
      {userLoans.length > 0 && (
        <div className="p-3.5 rounded-2xl border border-sky-500/30 bg-sky-500/5 space-y-2.5">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Clock className="w-4 h-4 text-sky-500 shrink-0" aria-hidden="true" />
            <span>{t('seasonEnd.loansTitle')}</span>
          </div>
          <div className="space-y-2">
            {userLoans.map((deal) => {
              const isOut = deal.fromClubId === userClub.id;
              const expiringNow = deal.seasonsRemaining <= 1;
              return (
                <div key={deal.id} className="text-xs flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">
                      {deal.player.name}{' '}
                      <span className="text-neutral-500 font-normal">
                        ({isOut ? deal.toClubName : deal.fromClubName})
                      </span>
                    </div>
                    <div
                      className={
                        expiringNow
                          ? 'text-sky-700 dark:text-sky-300 font-medium'
                          : 'text-neutral-500 dark:text-neutral-400'
                      }
                    >
                      {expiringNow
                        ? t('seasonEnd.loansResolving', { season: career.season })
                        : t('seasonEnd.loansContinuing')}
                    </div>
                  </div>
                  <span className="font-mono-num text-[11px] font-bold shrink-0 px-2 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300">
                    {isOut ? t('transfers.loanOutTo', { club: deal.toClubName }) : t('transfers.loanInFrom', { club: deal.fromClubName })}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Annual Global Awards Ceremony & International Champions */}
      {(headlineAwards.length > 0 || uclEdition?.championName) && (
        <div className="p-3.5 rounded-2xl border border-orange-500/35 bg-orange-500/5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-sm">
              <Crown className="w-4 h-4 text-orange-500 shrink-0" aria-hidden="true" />
              <span>{t('seasonEnd.awardsCeremonyTitle')}</span>
            </div>
            {onOpenAwards && (
              <button
                type="button"
                onClick={onOpenAwards}
                className="text-xs font-semibold text-orange-600 dark:text-orange-400 cursor-pointer"
              >
                {t('seasonEnd.viewAllAwards')}
              </button>
            )}
          </div>

          {uclEdition?.championName && (
            <div className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-neutral-200 dark:border-neutral-800">
              <span className="inline-flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 truncate">
                <Globe className="w-3.5 h-3.5 text-orange-500 shrink-0" aria-hidden="true" />
                <span>
                  {lang === 'fa'
                    ? INTERNATIONAL_COMPETITIONS.ucl.nameFa
                    : INTERNATIONAL_COMPETITIONS.ucl.nameEn}
                </span>
              </span>
              <span className="font-bold text-neutral-900 dark:text-white shrink-0">
                {uclEdition.championName}
              </span>
            </div>
          )}

          {acleEdition?.championName && (
            <div className="flex items-center justify-between gap-2 text-xs py-1 border-b border-neutral-200 dark:border-neutral-800">
              <span className="text-neutral-500 dark:text-neutral-400 truncate">
                {lang === 'fa'
                  ? INTERNATIONAL_COMPETITIONS.acle.nameFa
                  : INTERNATIONAL_COMPETITIONS.acle.nameEn}
              </span>
              <span className="font-bold text-neutral-900 dark:text-white shrink-0">
                {acleEdition.championName}
              </span>
            </div>
          )}

          <div className="space-y-1.5">
            {headlineAwards.map((res) => {
              const def = GLOBAL_AWARDS[res.awardId];
              return (
                <div key={res.awardId} className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-neutral-500 dark:text-neutral-400 truncate">
                    {lang === 'fa' ? def.nameFa : def.nameEn}
                  </span>
                  <span className="font-semibold text-neutral-900 dark:text-white truncate shrink-0 max-w-[55%] text-end">
                    {res.winner.playerName}{' '}
                    <span className="text-neutral-500 font-normal">({res.winner.shortName})</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="space-y-2.5 pt-1">
        {pendingIntl && onPlayPendingIntl && (
          <div className="p-3 rounded-xl border border-amber-400/70 bg-amber-50 dark:bg-amber-950/35 space-y-2">
            <p className="text-xs font-semibold text-amber-800 dark:text-amber-200">
              {t('seasonEnd.pendingFinalWarning', { season: career.season })}
            </p>
            <button
              type="button"
              onClick={() => onPlayPendingIntl(pendingIntl.match.id)}
              className="w-full h-11 rounded-xl text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              style={{ backgroundColor: pendingIntl.def.accentColor }}
            >
              <Globe className="w-4 h-4" aria-hidden="true" />
              <span>
                {t('seasonEnd.playPendingFinal')} ({pendingIntl.def.shortCode})
              </span>
            </button>
          </div>
        )}
        <button
          type="button"
          onClick={onStartNewSeason}
          className="w-full h-12 rounded-2xl bg-orange-500 hover:bg-orange-400 active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-transform cursor-pointer"
        >
          <span>{t('seasonEnd.startNext', { season: career.season + 1 })}</span>
          <ArrowRight className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onBackToDashboard}
          className="w-full h-11 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors inline-flex items-center justify-center cursor-pointer"
        >
          {t('seasonEnd.inspectTable')}
        </button>
      </div>
    </section>
  );
};
