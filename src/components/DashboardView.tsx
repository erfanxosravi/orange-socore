import React, { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bell,
  Clock,
  Flame,
  Globe,
  Heart,
  Play,
  Shield,
  TrendingUp,
  Trophy,
  Users,
  Wallet,
} from 'lucide-react';
import { createInitialClubReputation } from '../engine/clubGrowth';
import { getClubsForLeague, getLeagueDef } from '../engine/data';
import { createInitialFanState, findRivalry } from '../engine/fansAndRivals';
import { getTeamLineRatings } from '../engine/formations';
import { getClubHarmony } from '../engine/harmony';
import {
  formatFormLetter,
  formatRankOrdinal,
  translateHarmonyNext,
  translateHarmonyTier,
  translateLeagueName,
  translateMentality,
  translateObjective,
} from '../engine/i18n';
import {
  getNextPlayableUserInternationalMatch,
  getUpcomingUserInternationalMatches,
  INTERNATIONAL_COMPETITIONS,
} from '../engine/internationalCompetitions';
import {
  buildManagerPressHeadline,
  ensureManagerProfile,
  getManagerFullName,
  getManagerInitials,
  MANAGER_AVATARS,
} from '../engine/managerEngine';
import { computeStandings, computeTopScorers, formatMoney } from '../engine/season';
import type { CareerState } from '../engine/types';
import { ClubCrest } from './ClubCrest';
import { useLanguage } from './LanguageContext';
import { NationalityBadge } from './NationalityBadge';

export type NavTab = 'dashboard' | 'tactics' | 'league' | 'transfers' | 'club';
export type LeagueSubTab = 'table' | 'fixtures' | 'scorers' | 'international' | 'awards';

interface DashboardViewProps {
  career: CareerState;
  onNavigate: (tab: NavTab, leagueSub?: LeagueSubTab) => void;
  onPlayNextMatch: () => void;
  onPlayInternationalMatch?: (matchId: string) => void;
  onOpenSeasonEnd: () => void;
}

const DashboardViewInner: React.FC<DashboardViewProps> = ({
  career,
  onNavigate,
  onPlayNextMatch,
  onPlayInternationalMatch,
  onOpenSeasonEnd,
}) => {
  const { lang, isRtl, t } = useLanguage();
  const userClub = career.clubs[career.userClubId];
  const leagueDef = getLeagueDef(career.leagueId);
  const leagueName = translateLeagueName(leagueDef.id, leagueDef.name, lang);
  const leagueClubs = useMemo(
    () => getClubsForLeague(career.clubs, career.leagueId),
    [career.clubs, career.leagueId]
  );
  const standings = useMemo(
    () => computeStandings(leagueClubs, career.fixtures),
    [leagueClubs, career.fixtures]
  );
  const userRow = useMemo(
    () => standings.find((r) => r.clubId === userClub.id) ?? standings[0],
    [standings, userClub.id]
  );
  const lineRatings = getTeamLineRatings(userClub);
  const harmony = getClubHarmony(userClub);
  const fanState = career.fans?.[userClub.id] ?? createInitialFanState(userClub);
  const clubRep =
    career.clubReputations?.[userClub.id] ??
    createInitialClubReputation(
      userClub,
      career.clubHistories?.[userClub.id],
      career.clubManagement,
      career.youthAcademy?.facilityLevel ?? 1
    );
  const injuredCount = useMemo(
    () => userClub.squad.filter((p) => Boolean(p.injury)).length,
    [userClub.squad]
  );
  const scorers = useMemo(() => computeTopScorers([userClub], 3), [userClub]);
  const ArrowEnd = isRtl ? ArrowLeft : ArrowRight;

  const nextFixture = useMemo(
    () =>
      career.fixtures.find(
        (f) =>
          !f.played &&
          f.matchday === career.matchday &&
          (f.homeClubId === userClub.id || f.awayClubId === userClub.id)
      ),
    [career.fixtures, career.matchday, userClub.id]
  );
  const homeClub = nextFixture ? career.clubs[nextFixture.homeClubId] : null;
  const awayClub = nextFixture ? career.clubs[nextFixture.awayClubId] : null;
  const nextRivalry = useMemo(
    () => (homeClub && awayClub ? findRivalry(career.rivalries ?? [], homeClub.id, awayClub.id) : null),
    [career.rivalries, homeClub, awayClub]
  );

  const lastMatches = useMemo(
    () =>
      career.fixtures
        .filter((f) => f.played && (f.homeClubId === userClub.id || f.awayClubId === userClub.id))
        .slice(-3)
        .reverse(),
    [career.fixtures, userClub.id]
  );

  const retirementAlerts = useMemo(
    () =>
      [...(career.retirementNotifications ?? [])]
        .sort((a, b) => {
          const aUser = a.clubId === userClub.id ? 1 : 0;
          const bUser = b.clubId === userClub.id ? 1 : 0;
          if (bUser !== aUser) return bUser - aUser;
          return b.matchday - a.matchday;
        })
        .slice(0, 4),
    [career.retirementNotifications, userClub.id]
  );

  const manager = ensureManagerProfile(career);
  const managerFullName = getManagerFullName(manager);
  const managerAvatar =
    MANAGER_AVATARS.find((a) => a.id === manager.avatarId) ?? MANAGER_AVATARS[0];
  const pressHeadline = buildManagerPressHeadline(
    manager,
    userClub.name,
    userRow.rank,
    career.matchday,
    lang
  );

  const userEuroEdition = (['ucl', 'uel', 'uecl'] as const)
    .map((id) => career.internationalCompetitions?.editions[id])
    .find((ed) => ed?.userParticipating);
  const userEuroDef = userEuroEdition ? INTERNATIONAL_COMPETITIONS[userEuroEdition.competitionId] : null;
  const nextPlayableIntl = useMemo(
    () => getNextPlayableUserInternationalMatch(career),
    [career]
  );
  const nextScheduledIntl = useMemo(
    () => getUpcomingUserInternationalMatches(career)[0] ?? null,
    [career]
  );
  const latestAwardNews = career.globalAwards?.news?.[0] ?? null;
  const unreadAlerts = useMemo(
    () => (career.notifications ?? []).filter((n) => !n.read),
    [career.notifications]
  );

  return (
    <div className="space-y-4">
      {/* Manager Identity & Press Desk Banner */}
      <button
        type="button"
        onClick={() => onNavigate('club')}
        className="w-full border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3.5 flex items-center gap-3 text-start active:scale-[0.99] transition-transform cursor-pointer"
      >
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center font-display text-sm font-extrabold text-white shrink-0 border border-white/15"
          style={{ backgroundColor: managerAvatar.accent }}
        >
          {getManagerInitials(manager)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-orange-600 dark:text-orange-400">
            <span className="truncate">{managerFullName}</span>
            <span className="text-neutral-400">·</span>
            <span className="font-mono-num shrink-0">{t('mgr.repShort', { rep: manager.reputation })}</span>
          </div>
          <div className="text-xs text-neutral-700 dark:text-neutral-300 truncate mt-0.5">
            {pressHeadline}
          </div>
        </div>
        <ArrowEnd className="w-4 h-4 text-neutral-400 shrink-0" aria-hidden="true" />
      </button>

      {/* Unread Career, Transfer & Job Offer Alerts */}
      {unreadAlerts.length > 0 && (
        <section className="border border-orange-300/70 dark:border-orange-800/70 rounded-2xl bg-orange-50/60 dark:bg-orange-950/25 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-orange-200/70 dark:border-orange-800/50 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-orange-700 dark:text-orange-300">
              <Bell className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t('dash.alertsTitle', { count: unreadAlerts.length })}</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('transfers')}
              className="text-[11px] font-semibold text-orange-700 dark:text-orange-300 cursor-pointer"
            >
              {t('dash.viewAllAlerts')}
            </button>
          </div>
          <div className="divide-y divide-orange-200/50 dark:divide-orange-800/40">
            {unreadAlerts.slice(0, 3).map((alert) => (
              <button
                key={alert.id}
                type="button"
                onClick={() => onNavigate((alert.actionTab as NavTab) ?? 'transfers')}
                className="w-full px-4 py-2.5 text-start flex items-center justify-between gap-2 hover:bg-orange-100/40 dark:hover:bg-orange-900/20 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                    {lang === 'fa' ? alert.titleFa : alert.title}
                  </div>
                  <div className="text-[11px] text-neutral-600 dark:text-neutral-400 truncate">
                    {lang === 'fa' ? alert.bodyFa : alert.body}
                  </div>
                </div>
                <ArrowEnd className="w-3.5 h-3.5 text-orange-500 shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Continental Matchday Spotlight (when user has a playable European / International tie) */}
      {nextPlayableIntl && onPlayInternationalMatch && (
        <section
          className="border-2 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3"
          style={{ borderColor: nextPlayableIntl.def.accentColor }}
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-orange-600 dark:text-orange-400">
              <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t('dash.intlMatchdayTag')}</span>
            </span>
            <span
              className="px-2 py-0.5 rounded-md text-[10px] font-bold text-white shrink-0"
              style={{ backgroundColor: nextPlayableIntl.def.accentColor }}
            >
              {lang === 'fa' ? nextPlayableIntl.def.nameFa : nextPlayableIntl.def.nameEn}
            </span>
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 py-1" dir="ltr">
            <div className="flex flex-col items-center text-center min-w-0 gap-1">
              <ClubCrest
                shortName={nextPlayableIntl.match.homeShortName}
                primaryColor={nextPlayableIntl.match.homeColor}
                secondaryColor="#ffffff"
                size="md"
              />
              <span className="text-xs font-bold truncate max-w-full">
                {nextPlayableIntl.match.homeClubName}
              </span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <span className="text-[10px] font-bold uppercase text-orange-600 dark:text-orange-400">
                {nextPlayableIntl.match.stage === 'final'
                  ? t('intl.stageFinal')
                  : nextPlayableIntl.match.stage === 'super-cup'
                    ? t('intl.stageSuperCup')
                    : nextPlayableIntl.match.stage === 'semi-finals'
                      ? `${t('intl.stageSF')} L${nextPlayableIntl.match.leg ?? 1}`
                      : nextPlayableIntl.match.stage === 'quarter-finals'
                        ? `${t('intl.stageQF')} L${nextPlayableIntl.match.leg ?? 1}`
                        : `MD ${nextPlayableIntl.match.scheduledMatchday}`}
              </span>
              <span className="font-display text-sm font-extrabold text-neutral-400">
                {t('dash.vs')}
              </span>
            </div>
            <div className="flex flex-col items-center text-center min-w-0 gap-1">
              <ClubCrest
                shortName={nextPlayableIntl.match.awayShortName}
                primaryColor={nextPlayableIntl.match.awayColor}
                secondaryColor="#ffffff"
                size="md"
              />
              <span className="text-xs font-bold truncate max-w-full">
                {nextPlayableIntl.match.awayClubName}
              </span>
            </div>
          </div>

          {career.seasonComplete && (
            <p className="text-[11px] text-center font-medium text-amber-700 dark:text-amber-300">
              {t('dash.finalPendingNote', { season: career.season })}
            </p>
          )}

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => onPlayInternationalMatch(nextPlayableIntl.match.id)}
              className="w-full h-11 rounded-xl text-white text-sm font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer"
              style={{ backgroundColor: nextPlayableIntl.def.accentColor }}
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>
                {t('dash.playIntlMatch', { comp: nextPlayableIntl.def.shortCode })}
              </span>
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onNavigate('tactics')}
                className="h-10 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/80 text-xs font-semibold cursor-pointer"
              >
                {t('intl.prepSquad')}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('league', 'international')}
                className="h-10 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/80 text-xs font-semibold cursor-pointer"
              >
                {t('dash.openComp')}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Primary Matchday Hero Card */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-4">
        {career.seasonComplete ? (
          <div className="space-y-3">
            <div className="space-y-1">
              <div className="text-xs font-medium text-orange-600 dark:text-orange-400">
                {t('dash.seasonComplete', { season: career.season, league: leagueName })}
              </div>
              <h2 className="font-display text-2xl font-bold">
                {t('dash.finished', {
                  rank: formatRankOrdinal(userRow.rank, lang),
                  pts: userRow.points,
                })}
              </h2>
              <p className="text-xs text-neutral-600 dark:text-neutral-400">
                {t('dash.reviewVerdict', { nextSeason: career.season + 1 })}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSeasonEnd}
              className="w-full h-12 rounded-xl bg-orange-500 hover:bg-orange-400 active:scale-[0.98] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-transform cursor-pointer"
            >
              <Trophy className="w-4 h-4" aria-hidden="true" />
              <span>{t('dash.viewVerdict')}</span>
            </button>
          </div>
        ) : nextFixture && homeClub && awayClub ? (
          <>
            <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
              <span className="font-semibold text-orange-600 dark:text-orange-400">
                {t('dash.seasonMd', { season: career.season, md: career.matchday })}
              </span>
              <span className="truncate">{homeClub.stadium}</span>
            </div>

            {nextRivalry && (
              <div className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-amber-700 dark:text-amber-300 inline-flex items-center gap-1.5 truncate">
                  <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{lang === 'fa' ? nextRivalry.nameFa : nextRivalry.name}</span>
                </span>
                <span className="font-mono-num text-[11px] font-bold text-amber-600 dark:text-amber-400 shrink-0 ltr-nums">
                  {nextRivalry.intensity}%
                </span>
              </div>
            )}

            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 py-1">
              <div className="flex flex-col items-center text-center min-w-0 gap-2">
                <ClubCrest
                  shortName={homeClub.shortName}
                  primaryColor={homeClub.primaryColor}
                  secondaryColor={homeClub.secondaryColor}
                  size="lg"
                />
                <div className="min-w-0 w-full">
                  <div dir="auto" className="font-display text-base font-bold leading-tight truncate">
                    {homeClub.name}
                  </div>
                  <div className="text-[11px] font-mono-num text-neutral-500 dark:text-neutral-400">
                    {t('dash.homeOvr', { ovr: getTeamLineRatings(homeClub).overall })}
                  </div>
                </div>
              </div>

              <span className="font-display text-base font-bold text-neutral-400 px-1">
                {t('dash.vs')}
              </span>

              <div className="flex flex-col items-center text-center min-w-0 gap-2">
                <ClubCrest
                  shortName={awayClub.shortName}
                  primaryColor={awayClub.primaryColor}
                  secondaryColor={awayClub.secondaryColor}
                  size="lg"
                />
                <div className="min-w-0 w-full">
                  <div dir="auto" className="font-display text-base font-bold leading-tight truncate">
                    {awayClub.name}
                  </div>
                  <div className="text-[11px] font-mono-num text-neutral-500 dark:text-neutral-400">
                    {t('dash.awayOvr', { ovr: getTeamLineRatings(awayClub).overall })}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={onPlayNextMatch}
                className="w-full h-12 rounded-xl bg-orange-500 hover:bg-orange-400 active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-transform cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>{t('dash.kickOff', { md: career.matchday })}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tactics')}
                className="w-full h-11 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/80 active:scale-[0.99] text-xs font-semibold text-neutral-800 dark:text-neutral-200 transition-transform cursor-pointer"
              >
                {t('dash.editLineup', {
                  formation: userClub.formation,
                  mentality: translateMentality(userClub.mentality, lang),
                })}
              </button>
            </div>
          </>
        ) : null}
      </section>

      {/* 2x2 Quick Shortcut Metric Tiles */}
      <section className="grid grid-cols-2 gap-3" aria-label={t('dash.shortcutsAria')}>
        <button
          type="button"
          onClick={() => onNavigate('league', 'table')}
          className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3.5 text-start active:scale-[0.98] transition-transform cursor-pointer"
        >
          <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center justify-between">
            <span>{t('dash.leaguePosition')}</span>
            <Trophy className="w-3.5 h-3.5 text-neutral-400" aria-hidden="true" />
          </div>
          <div className="font-display text-2xl font-bold font-mono-num mt-1">
            {formatRankOrdinal(userRow.rank, lang)}
            <span className="text-xs font-sans font-normal text-neutral-500 dark:text-neutral-400 ms-1.5">
              {t('dash.ptsShort', { pts: userRow.points })}
            </span>
          </div>
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 truncate">
            {t('dash.target', { objective: translateObjective(userClub.objective.label, lang) })}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('transfers')}
          className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3.5 text-start active:scale-[0.98] transition-transform cursor-pointer"
        >
          <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center justify-between">
            <span>{t('dash.transferBudget')}</span>
            <Wallet className="w-3.5 h-3.5 text-neutral-400" aria-hidden="true" />
          </div>
          <div className="font-display text-2xl font-bold font-mono-num ltr-nums text-orange-600 dark:text-orange-400 mt-1">
            {formatMoney(userClub.budget)}
          </div>
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 truncate">
            {t('dash.tapMarket')}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tactics')}
          className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3.5 text-start active:scale-[0.98] transition-transform cursor-pointer"
        >
          <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center justify-between">
            <span>{t('dash.startingXI')}</span>
            <Shield className="w-3.5 h-3.5 text-neutral-400" aria-hidden="true" />
          </div>
          <div className="font-display text-2xl font-bold font-mono-num ltr-nums mt-1">
            {lineRatings.overall} {t('setup.ovr')}
          </div>
          <div className="text-[11px] font-mono-num text-neutral-500 dark:text-neutral-400 mt-1 truncate">
            {t('dash.lineBreakdown', {
              att: lineRatings.attack,
              mid: lineRatings.midfield,
              def: lineRatings.defense,
            })}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('league', 'fixtures')}
          className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3.5 text-start active:scale-[0.98] transition-transform cursor-pointer"
        >
          <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center justify-between">
            <span>{t('dash.recentForm')}</span>
            <TrendingUp className="w-3.5 h-3.5 text-neutral-400" aria-hidden="true" />
          </div>
          <div className="flex items-center gap-1 mt-2 min-h-[24px]">
            {userRow.form.length === 0 ? (
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                {t('dash.noMatchesYet')}
              </span>
            ) : (
              userRow.form.slice(-4).map((res, i) => (
                <span
                  key={i}
                  className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold font-mono-num ${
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
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1.5 truncate">
            {t('dash.viewFixtures')}
          </div>
        </button>
      </section>

      {/* World Competitions & Global Awards Shortcuts */}
      <section className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('league', 'international')}
          className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3.5 text-start active:scale-[0.98] transition-transform cursor-pointer space-y-1"
        >
          <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center justify-between gap-1">
            <span className="truncate">{t('dash.intlCups')}</span>
            <Globe className="w-3.5 h-3.5 text-orange-500 shrink-0" aria-hidden="true" />
          </div>
          <div className="font-semibold text-xs text-neutral-900 dark:text-white truncate">
            {userEuroDef
              ? lang === 'fa'
                ? userEuroDef.nameFa
                : userEuroDef.nameEn
              : t('dash.view10Cups')}
          </div>
          <div className="text-[11px] text-orange-600 dark:text-orange-400 truncate">
            {nextScheduledIntl
              ? `${nextScheduledIntl.def.shortCode} · MD ${nextScheduledIntl.match.scheduledMatchday}`
              : userEuroEdition
                ? (lang === 'fa' ? userEuroEdition.userStatusFa : userEuroEdition.userStatus) ??
                  t('dash.globalCupsHint')
                : t('dash.globalCupsHint')}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('league', 'awards')}
          className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3.5 text-start active:scale-[0.98] transition-transform cursor-pointer space-y-1"
        >
          <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center justify-between gap-1">
            <span className="truncate">{t('dash.globalAwards')}</span>
            <Award className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
          </div>
          <div className="font-semibold text-xs text-neutral-900 dark:text-white truncate">
            {t('dash.ballonAndRankings')}
          </div>
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
            {latestAwardNews
              ? lang === 'fa'
                ? latestAwardNews.headlineFa
                : latestAwardNews.headline
              : t('dash.awardsRaceLive')}
          </div>
        </button>
      </section>

      {/* Club Pulse Strip (Fans · Valuation · Medical) */}
      <section className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => onNavigate('club')}
          className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3 text-start active:scale-[0.98] transition-transform cursor-pointer"
        >
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center justify-between gap-1">
            <span className="truncate">{t('dash.pulseFans')}</span>
            <Heart className="w-3 h-3 text-rose-500 shrink-0" aria-hidden="true" />
          </div>
          <div className="font-mono-num text-sm font-bold mt-1 ltr-nums">
            {fanState.satisfaction}%
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('club')}
          className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3 text-start active:scale-[0.98] transition-transform cursor-pointer"
        >
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
            {t('dash.pulseValue')}
          </div>
          <div className="font-mono-num text-sm font-bold text-orange-600 dark:text-orange-400 mt-1 ltr-nums truncate">
            {formatMoney(clubRep.clubValuation)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tactics')}
          className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3 text-start active:scale-[0.98] transition-transform cursor-pointer"
        >
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
            {t('dash.pulseHealth')}
          </div>
          <div
            className={`text-xs font-bold mt-1.5 truncate ${
              injuredCount > 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-orange-600 dark:text-orange-400'
            }`}
          >
            {injuredCount > 0
              ? t('dash.pulseInjured', { count: injuredCount })
              : t('dash.pulseFit')}
          </div>
        </button>
      </section>

      {/* Team Harmony Summary Card */}
      <button
        type="button"
        onClick={() => onNavigate('tactics')}
        className="w-full border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 text-start space-y-2.5 active:scale-[0.99] transition-transform cursor-pointer"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold min-w-0">
            <Users className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {t('dash.teamHarmony', { tier: translateHarmonyTier(harmony.tierLabel, lang) })}
            </span>
          </div>
          <span className="font-mono-num ltr-nums text-sm font-bold text-orange-600 dark:text-orange-400 shrink-0">
            {harmony.harmonyScore}% (+{harmony.avgBonus.toFixed(1)})
          </span>
        </div>
        <div className="h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
          <div
            className="w-full h-full bg-orange-500 transition-transform duration-300 gpu-bar gpu-bar-dir"
            style={{ transform: `scaleX(${Math.max(0.02, Math.min(1, harmony.harmonyScore / 100))})` }}
          />
        </div>
        <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
          <span className="truncate">
            {t('dash.harmonyNext', {
              months: harmony.avgMonths,
              next: translateHarmonyNext(harmony.nextMilestoneLabel, lang),
            })}
          </span>
          <ArrowEnd className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </div>
      </button>

      {/* Player Retirement Notifications */}
      {retirementAlerts.length > 0 && (
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Clock className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
              <span>{t('retire.sectionTitle')}</span>
            </div>
            <span className="text-xs font-mono-num text-neutral-500 dark:text-neutral-400">
              {retirementAlerts.length}
            </span>
          </div>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
            {retirementAlerts.map((note) => {
              const message =
                note.status === 'retiring_end_of_season'
                  ? t('retire.announced')
                  : note.status === 'one_more_season'
                    ? t('retire.oneMore')
                    : t('retire.considering');
              const accent =
                note.status === 'retiring_end_of_season'
                  ? 'text-rose-600 dark:text-rose-400'
                  : note.status === 'one_more_season'
                    ? 'text-orange-600 dark:text-orange-400'
                    : 'text-amber-600 dark:text-amber-400';

              return (
                <div key={note.id} className="px-4 py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-semibold text-sm truncate">
                      {note.playerName}
                      <span className="text-xs font-normal text-neutral-500 dark:text-neutral-400 ms-1.5">
                        ({note.clubName})
                      </span>
                    </div>
                    <span className="text-[11px] font-mono-num text-neutral-500 dark:text-neutral-400 shrink-0">
                      {t('setup.ageUnit', { age: note.age })} · {note.rating} {t('setup.ovr')}
                    </span>
                  </div>
                  <p className={`text-xs font-medium leading-snug ${accent}`}>{message}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Standings Snapshot (Top 5) */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <h3 className="font-semibold text-sm">{t('dash.snapshot', { league: leagueName })}</h3>
          <button
            type="button"
            onClick={() => onNavigate('league', 'table')}
            className="min-h-[36px] px-1 text-xs font-medium text-orange-600 dark:text-orange-400 inline-flex items-center gap-1 cursor-pointer"
          >
            <span>{t('dash.fullTable')}</span>
            <ArrowEnd className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-neutral-500 dark:text-neutral-400 border-b border-neutral-200 dark:border-neutral-800">
              <th className="py-2 ps-4 pe-2 text-start font-medium w-8">#</th>
              <th className="py-2 px-2 text-start font-medium">{t('dash.colClub')}</th>
              <th className="py-2 px-2 text-end font-medium">{t('dash.colP')}</th>
              <th className="py-2 px-2 text-end font-medium">{t('dash.colGD')}</th>
              <th className="py-2 ps-2 pe-4 text-end font-medium">{t('dash.colPts')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
            {standings.slice(0, 5).map((row) => {
              const isUser = row.clubId === userClub.id;
              return (
                <tr
                  key={row.clubId}
                  className={isUser ? 'bg-orange-50/70 dark:bg-orange-950/35 font-semibold' : ''}
                >
                  <td className="py-2.5 ps-4 pe-2 font-mono-num text-xs text-neutral-500 dark:text-neutral-400">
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
                  <td className="py-2.5 px-2 text-end font-mono-num text-xs">{row.played}</td>
                  <td className="py-2.5 px-2 text-end font-mono-num ltr-nums text-xs">
                    {row.gd > 0 ? `+${row.gd}` : row.gd}
                  </td>
                  <td className="py-2.5 ps-2 pe-4 text-end font-mono-num font-bold">
                    {row.points}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Club Top Scorers & Recent Results */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <h3 className="font-semibold text-sm">{t('dash.clubTopScorers')}</h3>
          <button
            type="button"
            onClick={() => onNavigate('league', 'scorers')}
            className="min-h-[36px] px-1 text-xs font-medium text-orange-600 dark:text-orange-400 cursor-pointer"
          >
            {t('dash.leagueLeaders')}
          </button>
        </div>
        <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
          {scorers.map((entry) => (
            <div
              key={entry.player.id}
              className="px-4 py-2.5 flex items-center justify-between text-sm gap-2"
            >
              <div className="min-w-0">
                <div className="font-medium truncate">
                  <span className="font-mono-num ltr-nums text-xs text-neutral-500 dark:text-neutral-400 me-1.5">
                    #{entry.player.shirtNumber}
                  </span>
                  {entry.player.name}
                </div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5 mt-0.5">
                  <NationalityBadge nationality={entry.player.nationality} compact />
                  <span>
                    {entry.player.role} · {t('setup.ovr')} {entry.player.rating}
                  </span>
                </div>
              </div>
              <div className="text-end font-mono-num shrink-0">
                <span className="font-bold">{t('dash.goalsShort', { g: entry.player.goals })}</span>
                <span className="text-xs text-neutral-500 dark:text-neutral-400 ms-2">
                  {t('dash.assistsShort', { a: entry.player.assists })}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {lastMatches.length > 0 && (
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
            <h3 className="font-semibold text-sm">{t('dash.recentResults')}</h3>
            <button
              type="button"
              onClick={() => onNavigate('league', 'fixtures')}
              className="min-h-[36px] px-1 text-xs font-medium text-orange-600 dark:text-orange-400 cursor-pointer"
            >
              {t('dash.allFixtures')}
            </button>
          </div>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {lastMatches.map((fx) => {
              const h = career.clubs[fx.homeClubId];
              const a = career.clubs[fx.awayClubId];
              return (
                <div
                  key={fx.id}
                  className="px-4 py-2.5 flex items-center justify-between text-sm"
                >
                  <span className="text-xs font-mono-num text-neutral-500 dark:text-neutral-400 w-10 shrink-0">
                    {t('dash.mdShort', { md: fx.matchday })}
                  </span>
                  <div className="flex-1 flex items-center justify-center gap-2 min-w-0" dir="ltr">
                    <span className="flex-1 truncate font-medium text-right">{h.shortName}</span>
                    <span className="font-mono-num ltr-nums font-bold px-2.5 py-0.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 shrink-0">
                      {fx.homeGoals} - {fx.awayGoals}
                    </span>
                    <span className="flex-1 truncate font-medium text-left">{a.shortName}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};

export const DashboardView = React.memo(DashboardViewInner);
