import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  Calendar,
  Crown,
  Flag,
  Flame,
  Globe,
  Heart,
  Newspaper,
  Play,
  SlidersHorizontal,
  Trophy,
  Users,
  X,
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
import {
  DOMESTIC_CUP_META,
  getNextPlayableMlsPlayoffMatch,
  getNextPlayableUserDomesticCupMatch,
} from '../engine/mlsAndCups';
import {
  getNationalTeamDef,
  getNextPlayableNationalTeamMatch,
} from '../engine/nationalTeamEngine';
import { computeStandings, computeTopScorers, formatMoney } from '../engine/season';
import { ensureStockMarketState, getOwnedMajorityClubs } from '../engine/stockMarketEngine';
import type { CareerState } from '../engine/types';
import { ClubCrest } from './ClubCrest';
import { useLanguage } from './LanguageContext';
import { NationalityBadge } from './NationalityBadge';

export type NavTab =
  | 'dashboard'
  | 'tactics'
  | 'league'
  | 'transfers'
  | 'club'
  | 'stock-market'
  | 'owner-hub'
  | 'national-team';
export type LeagueSubTab = 'table' | 'fixtures' | 'cup' | 'scorers' | 'international' | 'awards';

interface DashboardViewProps {
  career: CareerState;
  onNavigate: (tab: NavTab, leagueSub?: LeagueSubTab) => void;
  onPlayNextMatch: () => void;
  onPlayInternationalMatch?: (matchId: string) => void;
  onPlayMlsPlayoffMatch?: (matchId: string) => void;
  onPlayDomesticCupMatch?: (matchId: string) => void;
  onPlayNationalMatch?: (matchId: string) => void;
  onOpenSeasonEnd: () => void;
}

interface NewsStoryItem {
  id: string;
  tag: string;
  headline: string;
  body: string;
  meta: string;
  actionLabel?: string;
  onAction?: () => void;
}

const DashboardViewInner: React.FC<DashboardViewProps> = ({
  career,
  onNavigate,
  onPlayNextMatch,
  onPlayInternationalMatch,
  onPlayMlsPlayoffMatch,
  onPlayDomesticCupMatch,
  onPlayNationalMatch,
  onOpenSeasonEnd,
}) => {
  const { lang, isRtl, t } = useLanguage();
  const [activeStory, setActiveStory] = useState<NewsStoryItem | null>(null);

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
  const domHomeClub = nextFixture ? career.clubs[nextFixture.homeClubId] : null;
  const domAwayClub = nextFixture ? career.clubs[nextFixture.awayClubId] : null;
  const domRivalry = useMemo(
    () =>
      domHomeClub && domAwayClub
        ? findRivalry(career.rivalries ?? [], domHomeClub.id, domAwayClub.id)
        : null,
    [career.rivalries, domHomeClub, domAwayClub]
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
        .slice(0, 3),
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

  const userEuroEdition = (
    ['ucl', 'uel', 'uecl', 'acle', 'acl2', 'concacaf-cc', 'libertadores', 'sudamericana', 'caf-cl'] as const
  )
    .map((id) => career.internationalCompetitions?.editions[id])
    .find((ed) => ed?.userParticipating);
  const userEuroDef = userEuroEdition
    ? INTERNATIONAL_COMPETITIONS[userEuroEdition.competitionId]
    : null;
  const nextPlayableIntl = useMemo(
    () => getNextPlayableUserInternationalMatch(career),
    [career]
  );
  const nextScheduledIntl = useMemo(
    () => getUpcomingUserInternationalMatches(career)[0] ?? null,
    [career]
  );
  const nextPlayablePlayoff = useMemo(
    () => getNextPlayableMlsPlayoffMatch(career),
    [career]
  );
  const nextPlayableCup = useMemo(
    () => getNextPlayableUserDomesticCupMatch(career),
    [career]
  );
  const nextPlayableNt = useMemo(
    () => getNextPlayableNationalTeamMatch(career),
    [career]
  );
  const stockMarket = useMemo(() => ensureStockMarketState(career), [career]);
  const ownedClubs = useMemo(() => getOwnedMajorityClubs(career), [career]);
  const userOwnerCtrl = stockMarket.ownerControls[userClub.id];
  const holdingsCount = useMemo(
    () => Object.values(stockMarket.stocks).filter((s) => s.userPct > 0).length,
    [stockMarket.stocks]
  );
  const ntState = career.nationalTeam;
  const activeNationDef = ntState?.activeNationCode
    ? getNationalTeamDef(ntState.activeNationCode)
    : null;
  const ntOfferCount = useMemo(
    () =>
      (ntState?.jobOffers ?? []).filter((o) => o.status === 'pending' || o.status === 'negotiated')
        .length,
    [ntState?.jobOffers]
  );
  const latestAwardNews = career.globalAwards?.news?.[0] ?? null;

  // Build compact news feed items with unclipped full story details on tap
  const newsItems = useMemo<NewsStoryItem[]>(() => {
    const items: NewsStoryItem[] = [
      {
        id: 'press-conference',
        tag: t('dash.newsPressTag'),
        headline: pressHeadline,
        body: pressHeadline,
        meta: `${managerFullName} · ${t('mgr.repShort', { rep: manager.reputation })}`,
        actionLabel: t('dash.clubInfoTitle'),
        onAction: () => onNavigate('club'),
      },
    ];

    if (latestAwardNews) {
      const headline = lang === 'fa' ? latestAwardNews.headlineFa : latestAwardNews.headline;
      items.push({
        id: `award-${latestAwardNews.id ?? 'latest'}`,
        tag: t('dash.globalAwards'),
        headline,
        body: headline,
        meta: `${leagueName} · S${career.season}`,
        actionLabel: t('dash.globalAwards'),
        onAction: () => onNavigate('league', 'awards'),
      });
    }

    for (const note of retirementAlerts) {
      const msg =
        note.status === 'retiring_end_of_season'
          ? t('retire.announced')
          : note.status === 'one_more_season'
            ? t('retire.oneMore')
            : t('retire.considering');
      items.push({
        id: `ret-${note.id}`,
        tag: t('retire.sectionTitle'),
        headline: `${note.playerName} (${note.clubName}) — ${msg}`,
        body: `${note.playerName} (${note.clubName}, ${t('setup.ageUnit', { age: note.age })}) — ${msg}`,
        meta: `${note.rating} ${t('setup.ovr')}`,
        actionLabel: t('nav.squad'),
        onAction: () => onNavigate('tactics'),
      });
    }

    return items;
  }, [
    pressHeadline,
    managerFullName,
    manager.reputation,
    latestAwardNews,
    retirementAlerts,
    lang,
    leagueName,
    career.season,
    t,
    onNavigate,
  ]);

  // Unified single Next Match Hero resolution
  const heroMatch = useMemo(() => {
    if (nextPlayablePlayoff && onPlayMlsPlayoffMatch) {
      const hClub = career.clubs[nextPlayablePlayoff.homeClubId];
      const aClub = career.clubs[nextPlayablePlayoff.awayClubId];
      if (hClub && aClub) {
        const stageLabel =
          nextPlayablePlayoff.stage === 'mls-cup-final'
            ? t('cup.stageFinal')
            : nextPlayablePlayoff.stage === 'conference-finals'
              ? t('cup.stageSf')
              : t('cup.stageQf');
        return {
          kind: 'playoff' as const,
          kicker: `MLS Cup Playoffs · ${stageLabel}`,
          chipLabel: stageLabel,
          isHighlightChip: true,
          stadium: hClub.stadium,
          homeName: hClub.name,
          homeShort: hClub.shortName,
          homePrimary: hClub.primaryColor,
          homeSecondary: hClub.secondaryColor,
          homeStrength: getTeamLineRatings(hClub).overall,
          awayName: aClub.name,
          awayShort: aClub.shortName,
          awayPrimary: aClub.primaryColor,
          awaySecondary: aClub.secondaryColor,
          awayStrength: getTeamLineRatings(aClub).overall,
          ctaLabel: t('cup.playPlayoff'),
          onKickOff: () => onPlayMlsPlayoffMatch(nextPlayablePlayoff.id),
        };
      }
    }

    if (nextPlayableIntl && onPlayInternationalMatch) {
      const m = nextPlayableIntl.match;
      const hClub = career.clubs[m.homeClubId];
      const aClub = career.clubs[m.awayClubId];
      const homeStrength = hClub
        ? getTeamLineRatings(hClub).overall
        : Math.max(68, Math.min(92, lineRatings.overall - 2));
      const awayStrength = aClub
        ? getTeamLineRatings(aClub).overall
        : Math.max(68, Math.min(92, lineRatings.overall - 2));
      const stageChip =
        m.stage === 'final'
          ? `${nextPlayableIntl.def.shortCode} · ${t('intl.stageFinal')}`
          : m.stage === 'super-cup'
            ? `${nextPlayableIntl.def.shortCode} · ${t('intl.stageSuperCup')}`
            : m.stage === 'semi-finals'
              ? `${nextPlayableIntl.def.shortCode} · ${t('intl.stageSF')} L${m.leg ?? 1}`
              : m.stage === 'quarter-finals'
                ? `${nextPlayableIntl.def.shortCode} · ${t('intl.stageQF')} L${m.leg ?? 1}`
                : `${nextPlayableIntl.def.shortCode} · MD ${m.scheduledMatchday}`;

      return {
        kind: 'international' as const,
        kicker: t('dash.intlMatchdayTag'),
        chipLabel: stageChip,
        isHighlightChip: true,
        stadium: hClub?.stadium ?? (lang === 'fa' ? nextPlayableIntl.def.nameFa : nextPlayableIntl.def.nameEn),
        homeName: m.homeClubName,
        homeShort: m.homeShortName,
        homePrimary: m.homeColor,
        homeSecondary: hClub?.secondaryColor ?? '#ffffff',
        homeStrength,
        awayName: m.awayClubName,
        awayShort: m.awayShortName,
        awayPrimary: m.awayColor,
        awaySecondary: aClub?.secondaryColor ?? '#ffffff',
        awayStrength,
        ctaLabel: t('dash.kickOffShort'),
        onKickOff: () => onPlayInternationalMatch(m.id),
      };
    }

    if (!career.seasonComplete && nextFixture && domHomeClub && domAwayClub) {
      return {
        kind: 'domestic' as const,
        kicker: t('dash.seasonMd', { season: career.season, md: career.matchday }),
        chipLabel: domRivalry
          ? lang === 'fa'
            ? domRivalry.nameFa
            : domRivalry.name
          : leagueName,
        isHighlightChip: Boolean(domRivalry),
        stadium: domHomeClub.stadium,
        homeName: domHomeClub.name,
        homeShort: domHomeClub.shortName,
        homePrimary: domHomeClub.primaryColor,
        homeSecondary: domHomeClub.secondaryColor,
        homeStrength: getTeamLineRatings(domHomeClub).overall,
        awayName: domAwayClub.name,
        awayShort: domAwayClub.shortName,
        awayPrimary: domAwayClub.primaryColor,
        awaySecondary: domAwayClub.secondaryColor,
        awayStrength: getTeamLineRatings(domAwayClub).overall,
        ctaLabel: t('dash.kickOffShort'),
        onKickOff: onPlayNextMatch,
      };
    }

    if (nextPlayableCup && onPlayDomesticCupMatch) {
      const hClub = career.clubs[nextPlayableCup.homeClubId];
      const aClub = career.clubs[nextPlayableCup.awayClubId];
      if (hClub && aClub) {
        const cupMeta = DOMESTIC_CUP_META[career.leagueId];
        const cupName = lang === 'fa' ? cupMeta.nameFa : cupMeta.nameEn;
        const stageLabel =
          nextPlayableCup.stage === 'final'
            ? t('cup.stageFinal')
            : nextPlayableCup.stage === 'semi-finals'
              ? t('cup.stageSf')
              : t('cup.stageQf');
        return {
          kind: 'cup' as const,
          kicker: `${cupName} · ${stageLabel}`,
          chipLabel: cupName,
          isHighlightChip: true,
          stadium: hClub.stadium,
          homeName: hClub.name,
          homeShort: hClub.shortName,
          homePrimary: hClub.primaryColor,
          homeSecondary: hClub.secondaryColor,
          homeStrength: getTeamLineRatings(hClub).overall,
          awayName: aClub.name,
          awayShort: aClub.shortName,
          awayPrimary: aClub.primaryColor,
          awaySecondary: aClub.secondaryColor,
          awayStrength: getTeamLineRatings(aClub).overall,
          ctaLabel: t('cup.playMatch'),
          onKickOff: () => onPlayDomesticCupMatch(nextPlayableCup.id),
        };
      }
    }

    if (nextPlayableNt && onPlayNationalMatch) {
      const hNat = getNationalTeamDef(nextPlayableNt.homeCode);
      const aNat = getNationalTeamDef(nextPlayableNt.awayCode);
      const compName = lang === 'fa' ? nextPlayableNt.competitionNameFa : nextPlayableNt.competitionNameEn;
      return {
        kind: 'national' as const,
        kicker: compName,
        chipLabel: nextPlayableNt.stage,
        isHighlightChip: true,
        stadium: `${hNat.nameEn} National Stadium`,
        homeName: lang === 'fa' ? hNat.nameFa : hNat.nameEn,
        homeShort: hNat.code,
        homePrimary: hNat.primaryColor,
        homeSecondary: hNat.secondaryColor,
        homeStrength: hNat.baseStrength,
        awayName: lang === 'fa' ? aNat.nameFa : aNat.nameEn,
        awayShort: aNat.code,
        awayPrimary: aNat.primaryColor,
        awaySecondary: aNat.secondaryColor,
        awayStrength: aNat.baseStrength,
        ctaLabel: t('dash.kickOffShort'),
        onKickOff: () => onPlayNationalMatch(nextPlayableNt.id),
      };
    }

    return null;
  }, [
    nextPlayablePlayoff,
    onPlayMlsPlayoffMatch,
    nextPlayableIntl,
    onPlayInternationalMatch,
    career.clubs,
    career.seasonComplete,
    career.season,
    career.matchday,
    career.leagueId,
    nextFixture,
    domHomeClub,
    domAwayClub,
    domRivalry,
    leagueName,
    lineRatings.overall,
    lang,
    t,
    onPlayNextMatch,
    nextPlayableCup,
    onPlayDomesticCupMatch,
    nextPlayableNt,
    onPlayNationalMatch,
  ]);

  const strengthHomePct = heroMatch
    ? Math.max(
        25,
        Math.min(
          75,
          Math.round(
            (heroMatch.homeStrength / Math.max(1, heroMatch.homeStrength + heroMatch.awayStrength)) *
              100
          )
        )
      )
    : 50;

  const totalTrophies = career.trophiesWon ?? 0;

  return (
    <div className="space-y-4 pb-2">
      {/* 1. Primary Hero Card — Next Match (Single Focus CTA) */}
      <section className="relative overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-gradient-to-b from-neutral-50 via-white to-white dark:from-neutral-900 dark:via-neutral-900 dark:to-neutral-950 p-4 sm:p-5 space-y-4">
        {career.seasonComplete && !heroMatch ? (
          <div className="space-y-3.5">
            <div className="space-y-1">
              <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                {t('dash.seasonComplete', { season: career.season, league: leagueName })}
              </div>
              <h2 className="font-display text-2xl font-bold tracking-tight">
                {t('dash.finished', {
                  rank: formatRankOrdinal(userRow.rank, lang),
                  pts: userRow.points,
                })}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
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
        ) : heroMatch ? (
          <>
            {/* Top Meta Row: Matchday/Stadium + Soft Red Competition/Rivalry Chip */}
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 text-xs text-neutral-500 dark:text-neutral-400 truncate">
                <span className="font-medium text-neutral-700 dark:text-neutral-300">
                  {heroMatch.kicker}
                </span>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span>{heroMatch.stadium}</span>
              </div>
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-medium shrink-0 inline-flex items-center gap-1 border ${
                  heroMatch.isHighlightChip
                    ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20'
                    : 'bg-neutral-100 dark:bg-neutral-800/90 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700'
                }`}
              >
                {heroMatch.kind === 'international' ? (
                  <Globe className="w-3 h-3 shrink-0" aria-hidden="true" />
                ) : heroMatch.isHighlightChip ? (
                  <Flame className="w-3 h-3 shrink-0" aria-hidden="true" />
                ) : null}
                <span className="truncate max-w-[130px]">{heroMatch.chipLabel}</span>
              </span>
            </div>

            {/* Matchup Display: Large Crests + Soft Ambient Glow + Subtle Strength Comparison */}
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3 pt-1" dir="ltr">
              <div className="flex flex-col items-center text-center min-w-0 gap-2">
                <div className="relative flex items-center justify-center">
                  <div
                    className="absolute inset-0 scale-125 rounded-full blur-xl opacity-20 dark:opacity-25 pointer-events-none"
                    style={{ backgroundColor: heroMatch.homePrimary }}
                    aria-hidden="true"
                  />
                  <ClubCrest
                    shortName={heroMatch.homeShort}
                    primaryColor={heroMatch.homePrimary}
                    secondaryColor={heroMatch.homeSecondary}
                    size="xl"
                  />
                </div>
                <span
                  dir="auto"
                  className="font-display text-base sm:text-lg font-bold leading-tight truncate max-w-full"
                >
                  {heroMatch.homeName}
                </span>
              </div>

              <div className="flex flex-col items-center gap-1.5 px-1 min-w-[74px]">
                <div className="flex items-baseline gap-1.5 font-display tabular-nums">
                  <span className="text-lg font-bold text-neutral-800 dark:text-neutral-100">
                    {heroMatch.homeStrength}
                  </span>
                  <span className="text-[11px] font-sans font-medium text-neutral-400 dark:text-neutral-500 uppercase">
                    {t('dash.vs')}
                  </span>
                  <span className="text-lg font-bold text-neutral-800 dark:text-neutral-100">
                    {heroMatch.awayStrength}
                  </span>
                </div>
                {/* Thin Strength Comparison Indicator */}
                <div className="w-16 h-1 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden flex">
                  <div
                    className="h-full bg-neutral-700 dark:bg-neutral-200 transition-all duration-300"
                    style={{ width: `${strengthHomePct}%` }}
                  />
                  <div
                    className="h-full bg-neutral-400 dark:bg-neutral-600 flex-1"
                  />
                </div>
              </div>

              <div className="flex flex-col items-center text-center min-w-0 gap-2">
                <div className="relative flex items-center justify-center">
                  <div
                    className="absolute inset-0 scale-125 rounded-full blur-xl opacity-20 dark:opacity-25 pointer-events-none"
                    style={{ backgroundColor: heroMatch.awayPrimary }}
                    aria-hidden="true"
                  />
                  <ClubCrest
                    shortName={heroMatch.awayShort}
                    primaryColor={heroMatch.awayPrimary}
                    secondaryColor={heroMatch.awaySecondary}
                    size="xl"
                  />
                </div>
                <span
                  dir="auto"
                  className="font-display text-base sm:text-lg font-bold leading-tight truncate max-w-full"
                >
                  {heroMatch.awayName}
                </span>
              </div>
            </div>

            {/* Subtle Secondary Lineup Action + Single Prominent Kick Off CTA */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between gap-2 px-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => onNavigate('tactics')}
                  className="min-h-[32px] inline-flex items-center gap-1.5 text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white font-medium transition-colors cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-neutral-400 shrink-0" aria-hidden="true" />
                  <span>{t('dash.editLineupShort')}</span>
                  <span className="text-neutral-400 dark:text-neutral-500">· {userClub.formation}</span>
                </button>
                {heroMatch.kind === 'international' && (
                  <button
                    type="button"
                    onClick={() => onNavigate('league', 'international')}
                    className="min-h-[32px] text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white font-medium transition-colors cursor-pointer truncate"
                  >
                    {t('dash.openComp')}
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={heroMatch.onKickOff}
                className="w-full h-12 rounded-xl bg-orange-500 hover:bg-orange-400 active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm shadow-orange-500/20 transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>{heroMatch.ctaLabel}</span>
              </button>

              {userOwnerCtrl && !userOwnerCtrl.userIsHeadCoach && (
                <div className="pt-0.5 flex items-center justify-center gap-1.5 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                  <Crown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t('dash.ownerModeBadge', { coach: userOwnerCtrl.aiManagerName })}</span>
                </div>
              )}
            </div>
          </>
        ) : null}
      </section>

      {/* Secondary Playable Fixtures (Domestic Cup / National Team) */}
      {((nextPlayableCup && onPlayDomesticCupMatch && heroMatch?.kind !== 'cup') ||
        (nextPlayableNt && onPlayNationalMatch && heroMatch?.kind !== 'national')) && (
        <div className="space-y-2">
          {nextPlayableCup && onPlayDomesticCupMatch && heroMatch?.kind !== 'cup' && (
            <div className="px-3.5 py-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/8 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Trophy className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold truncate">
                  {t('dash.secondaryCupAlert', {
                    comp:
                      lang === 'fa'
                        ? DOMESTIC_CUP_META[career.leagueId].nameFa
                        : DOMESTIC_CUP_META[career.leagueId].nameEn,
                  })}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onPlayDomesticCupMatch(nextPlayableCup.id)}
                className="min-h-[34px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-white text-xs font-semibold shrink-0 cursor-pointer"
              >
                {t('cup.playMatch')}
              </button>
            </div>
          )}

          {nextPlayableNt && onPlayNationalMatch && heroMatch?.kind !== 'national' && (
            <div className="px-3.5 py-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/8 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Flag className="w-4 h-4 text-emerald-500 shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold truncate">
                  {t('dash.secondaryNtAlert', {
                    comp:
                      lang === 'fa'
                        ? nextPlayableNt.competitionNameFa
                        : nextPlayableNt.competitionNameEn,
                    nation: activeNationDef
                      ? lang === 'fa'
                        ? activeNationDef.nameFa
                        : activeNationDef.nameEn
                      : nextPlayableNt.homeCode,
                  })}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onPlayNationalMatch(nextPlayableNt.id)}
                className="min-h-[34px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shrink-0 cursor-pointer"
              >
                {t('dash.kickOffShort')}
              </button>
            </div>
          )}
        </div>
      )}

      {/* 2. Compact 3-Column Club Statistics Bar */}
      <section
        className="grid grid-cols-3 divide-x divide-neutral-200 dark:divide-neutral-800 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden"
        aria-label={t('dash.shortcutsAria')}
      >
        <button
          type="button"
          onClick={() => onNavigate('league', 'table')}
          className="px-3 py-3.5 text-center hover:bg-neutral-50 dark:hover:bg-neutral-800/50 active:bg-neutral-100 dark:active:bg-neutral-800 transition-colors cursor-pointer min-w-0"
        >
          <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 truncate">
            {t('dash.statPosition')}
          </div>
          <div className="font-display text-2xl sm:text-[26px] font-bold tabular-nums text-neutral-950 dark:text-white mt-0.5 leading-tight">
            {formatRankOrdinal(userRow.rank, lang)}
          </div>
          <div className="text-[10px] text-neutral-400 dark:text-neutral-500 truncate mt-0.5">
            {t('dash.ptsShort', { pts: userRow.points })}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('transfers')}
          className="px-3 py-3.5 text-center hover:bg-neutral-50 dark:hover:bg-neutral-800/50 active:bg-neutral-100 dark:active:bg-neutral-800 transition-colors cursor-pointer min-w-0"
        >
          <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 truncate">
            {t('dash.statBudget')}
          </div>
          <div className="font-display text-2xl sm:text-[26px] font-bold tabular-nums ltr-nums text-emerald-600 dark:text-emerald-400 mt-0.5 leading-tight truncate">
            {formatMoney(userClub.budget)}
          </div>
          <div className="text-[10px] text-neutral-400 dark:text-neutral-500 truncate mt-0.5">
            {translateObjective(userClub.objective.label, lang)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tactics')}
          className="px-3 py-3.5 text-center hover:bg-neutral-50 dark:hover:bg-neutral-800/50 active:bg-neutral-100 dark:active:bg-neutral-800 transition-colors cursor-pointer min-w-0"
        >
          <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 truncate">
            {t('dash.statRating')}
          </div>
          <div className="font-display text-2xl sm:text-[26px] font-bold tabular-nums ltr-nums text-neutral-950 dark:text-white mt-0.5 leading-tight">
            {lineRatings.overall}{' '}
            <span className="text-xs font-sans font-semibold text-neutral-400 dark:text-neutral-500">
              {t('setup.ovr')}
            </span>
          </div>
          <div className="font-mono-num text-[10px] text-neutral-400 dark:text-neutral-500 truncate mt-0.5 ltr-nums">
            {t('dash.lineBreakdown', {
              att: lineRatings.attack,
              mid: lineRatings.midfield,
              def: lineRatings.defense,
            })}
          </div>
        </button>
      </section>

      {/* 3. Compact News & Press Ticker / Horizontal Carousel */}
      {newsItems.length === 1 ? (
        <button
          type="button"
          onClick={() => setActiveStory(newsItems[0])}
          className="w-full rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3.5 py-2.5 flex items-center gap-2.5 text-start hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors cursor-pointer"
        >
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center font-display text-[11px] font-bold text-white shrink-0"
            style={{ backgroundColor: managerAvatar.accent }}
          >
            {getManagerInitials(manager)}
          </div>
          <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 shrink-0">
            {newsItems[0].tag}
          </span>
          <span className="text-xs text-neutral-800 dark:text-neutral-200 truncate flex-1 min-w-0">
            {newsItems[0].headline}
          </span>
          <ArrowEnd className="w-3.5 h-3.5 text-neutral-400 shrink-0" aria-hidden="true" />
        </button>
      ) : (
        <div
          className="flex gap-2.5 overflow-x-auto no-scrollbar snap-x"
          aria-label={t('dash.newsTitle')}
        >
          {newsItems.map((story) => (
            <button
              key={story.id}
              type="button"
              onClick={() => setActiveStory(story)}
              className="snap-start shrink-0 w-[84%] sm:w-[78%] rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3.5 py-2.5 flex items-center gap-2.5 text-start hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors cursor-pointer"
            >
              <Newspaper className="w-4 h-4 text-neutral-400 shrink-0" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-medium text-neutral-500 dark:text-neutral-400 truncate">
                  {story.tag}
                </div>
                <div className="text-xs font-medium text-neutral-900 dark:text-neutral-100 truncate">
                  {story.headline}
                </div>
              </div>
              <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 shrink-0">
                {t('dash.readStory')}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* 4. Compact Empty State OR Recent Form & Results */}
      {userRow.form.length === 0 && lastMatches.length === 0 ? (
        <div className="px-4 py-3 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-800 bg-white/60 dark:bg-neutral-900/50 flex items-center gap-2.5 text-xs text-neutral-500 dark:text-neutral-400">
          <Calendar className="w-4 h-4 text-neutral-400 shrink-0" aria-hidden="true" />
          <span>{t('dash.firstMatchWaiting')}</span>
        </div>
      ) : (
        <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">
              {t('dash.recentResults')}
            </span>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1">
                {userRow.form.slice(-4).map((res, i) => (
                  <span
                    key={i}
                    className={`w-5 h-5 rounded flex items-center justify-center text-[10px] font-bold font-mono-num ${
                      res === 'W'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : res === 'D'
                          ? 'bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                          : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {formatFormLetter(res, lang)}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('league', 'fixtures')}
                className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                {t('dash.allFixtures')}
              </button>
            </div>
          </div>
          {lastMatches.length > 0 && (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
              {lastMatches.map((fx) => {
                const h = career.clubs[fx.homeClubId];
                const a = career.clubs[fx.awayClubId];
                return (
                  <div
                    key={fx.id}
                    className="px-4 py-2.5 flex items-center justify-between text-xs"
                  >
                    <span className="font-mono-num text-neutral-400 dark:text-neutral-500 w-10 shrink-0">
                      {t('dash.mdShort', { md: fx.matchday })}
                    </span>
                    <div className="flex-1 flex items-center justify-center gap-2 min-w-0" dir="ltr">
                      <span className="flex-1 truncate font-medium text-right">{h.shortName}</span>
                      <span className="font-mono-num ltr-nums font-bold px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 shrink-0">
                        {fx.homeGoals} - {fx.awayGoals}
                      </span>
                      <span className="flex-1 truncate font-medium text-left">{a.shortName}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 5. Other Essential Club Management Information */}
      <section className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => onNavigate('club')}
          className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3 text-start hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors cursor-pointer"
        >
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center justify-between gap-1">
            <span className="truncate">{t('dash.pulseFans')}</span>
            <Heart className="w-3 h-3 text-rose-500 shrink-0" aria-hidden="true" />
          </div>
          <div className="text-sm font-bold tabular-nums mt-1 ltr-nums">
            {fanState.satisfaction}%
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('club')}
          className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3 text-start hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors cursor-pointer"
        >
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
            {t('dash.pulseValue')}
          </div>
          <div className="text-sm font-bold tabular-nums text-neutral-900 dark:text-white mt-1 ltr-nums truncate">
            {formatMoney(clubRep.clubValuation)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tactics')}
          className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3 text-start hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors cursor-pointer"
        >
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
            {t('dash.pulseHealth')}
          </div>
          <div
            className={`text-xs font-semibold mt-1.5 truncate ${
              injuredCount > 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {injuredCount > 0
              ? t('dash.pulseInjured', { count: injuredCount })
              : t('dash.pulseFit')}
          </div>
        </button>
      </section>

      {/* Team Harmony Compact Row */}
      <button
        type="button"
        onClick={() => onNavigate('tactics')}
        className="w-full border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3.5 text-start space-y-2 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors cursor-pointer"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold min-w-0">
            <Users className="w-3.5 h-3.5 text-neutral-400 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {t('dash.teamHarmony', { tier: translateHarmonyTier(harmony.tierLabel, lang) })}
            </span>
          </div>
          <span className="font-mono-num ltr-nums text-xs font-bold text-neutral-800 dark:text-neutral-200 shrink-0">
            {harmony.harmonyScore}% (+{harmony.avgBonus.toFixed(1)})
          </span>
        </div>
        <div className="h-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
          <div
            className="w-full h-full bg-neutral-700 dark:bg-neutral-300 transition-transform duration-300 gpu-bar gpu-bar-dir"
            style={{ transform: `scaleX(${Math.max(0.02, Math.min(1, harmony.harmonyScore / 100))})` }}
          />
        </div>
        <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
          <span className="truncate">
            {t('dash.harmonyNext', {
              months: harmony.avgMonths,
              next: translateHarmonyNext(harmony.nextMilestoneLabel, lang),
            })}
          </span>
          <ArrowEnd className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </div>
      </button>

      {/* League Standings Snapshot (Top 5) */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
          <h3 className="font-semibold text-sm">{t('dash.snapshot', { league: leagueName })}</h3>
          <button
            type="button"
            onClick={() => onNavigate('league', 'table')}
            className="min-h-[32px] px-1 text-xs font-medium text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
          >
            <span>{t('dash.fullTable')}</span>
            <ArrowEnd className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-neutral-500 dark:text-neutral-400 border-b border-neutral-100 dark:border-neutral-800">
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
                  className={isUser ? 'bg-orange-500/8 dark:bg-orange-500/12 font-semibold' : ''}
                >
                  <td
                    className={`py-2.5 ps-4 pe-2 font-mono-num text-xs ${
                      isUser
                        ? 'text-orange-600 dark:text-orange-400 font-bold'
                        : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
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
                  <td className="py-2.5 px-2 text-end font-mono-num text-xs tabular-nums">
                    {row.played}
                  </td>
                  <td className="py-2.5 px-2 text-end font-mono-num ltr-nums text-xs tabular-nums">
                    {row.gd > 0 ? `+${row.gd}` : row.gd}
                  </td>
                  <td className="py-2.5 ps-2 pe-4 text-end font-mono-num font-bold tabular-nums">
                    {row.points}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Club Top Scorers */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
          <h3 className="font-semibold text-sm">{t('dash.clubTopScorers')}</h3>
          <button
            type="button"
            onClick={() => onNavigate('league', 'scorers')}
            className="min-h-[32px] px-1 text-xs font-medium text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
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
                  <span className="font-mono-num ltr-nums text-xs text-neutral-400 dark:text-neutral-500 me-1.5">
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
              <div className="text-end font-mono-num shrink-0 tabular-nums">
                <span className="font-bold">{t('dash.goalsShort', { g: entry.player.goals })}</span>
                <span className="text-xs text-neutral-500 dark:text-neutral-400 ms-2">
                  {t('dash.assistsShort', { a: entry.player.assists })}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Separate Lower Section: Trophies, Continental Cups & Awards */}
      <section className="pt-2 space-y-2.5">
        <h3 className="px-1 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
          {t('dash.awardsLegacyTitle')}
        </h3>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('league', 'international')}
            className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3.5 text-start hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors cursor-pointer space-y-1"
          >
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center justify-between gap-1">
              <span className="truncate">{t('dash.continentalLabel')}</span>
              <Globe className="w-3.5 h-3.5 text-neutral-400 shrink-0" aria-hidden="true" />
            </div>
            <div className="font-semibold text-xs text-neutral-900 dark:text-white truncate">
              {userEuroDef
                ? lang === 'fa'
                  ? userEuroDef.nameFa
                  : userEuroDef.nameEn
                : t('dash.view10Cups')}
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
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
            className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3.5 text-start hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors cursor-pointer space-y-1"
          >
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center justify-between gap-1">
              <span className="truncate">{t('dash.globalAwards')}</span>
              <Award className="w-3.5 h-3.5 text-neutral-400 shrink-0" aria-hidden="true" />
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
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('stock-market')}
            className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3.5 text-start hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors cursor-pointer space-y-1"
          >
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center justify-between gap-1">
              <span className="truncate">{t('dash.investorHub')}</span>
              <Building2 className="w-3.5 h-3.5 text-orange-500 shrink-0" aria-hidden="true" />
            </div>
            <div className="font-semibold text-xs text-neutral-900 dark:text-white truncate ltr-nums">
              {t('dash.personalCapital', { amount: formatMoney(stockMarket.personalBalance) })}
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
              {t('dash.holdingsSummary', { count: holdingsCount, owned: ownedClubs.length })}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('national-team')}
            className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3.5 text-start hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors cursor-pointer space-y-1"
          >
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center justify-between gap-1">
              <span className="truncate">{t('dash.ntCardTitle')}</span>
              <Flag className="w-3.5 h-3.5 text-emerald-500 shrink-0" aria-hidden="true" />
            </div>
            <div className="font-semibold text-xs text-neutral-900 dark:text-white truncate">
              {activeNationDef
                ? lang === 'fa'
                  ? activeNationDef.nameFa
                  : activeNationDef.nameEn
                : t('dash.ntOpenHub')}
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
              {activeNationDef
                ? t('dash.ntActiveSummary', {
                    nation: activeNationDef.code,
                    rank: activeNationDef.worldRanking,
                  })
                : t('dash.ntOffersSummary', { count: ntOfferCount })}
            </div>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('club')}
          className="w-full border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 px-4 py-3 flex items-center justify-between gap-3 text-start hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Trophy className="w-4 h-4 text-neutral-400 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-neutral-900 dark:text-white truncate">
                {t('dash.clubTrophiesLabel')}
              </div>
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                {t('dash.hallOfFameLink')}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="font-display text-base font-bold tabular-nums text-neutral-900 dark:text-white">
              {t('dash.trophiesCount', { count: totalTrophies })}
            </span>
            <ArrowEnd className="w-3.5 h-3.5 text-neutral-400" aria-hidden="true" />
          </div>
        </button>
      </section>

      {/* Full News Story Modal Sheet */}
      {activeStory && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setActiveStory(null)}
        >
          <div
            className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-5 space-y-4 animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                {activeStory.tag} · {activeStory.meta}
              </span>
              <button
                type="button"
                onClick={() => setActiveStory(null)}
                className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm sm:text-base font-medium leading-relaxed text-neutral-900 dark:text-neutral-100">
              {activeStory.body}
            </p>

            {activeStory.onAction && activeStory.actionLabel && (
              <button
                type="button"
                onClick={() => {
                  const action = activeStory.onAction;
                  setActiveStory(null);
                  action?.();
                }}
                className="w-full h-11 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer"
              >
                {activeStory.actionLabel}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const DashboardView = React.memo(DashboardViewInner);
