import React, { Suspense, lazy, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Briefcase,
  Building,
  Calendar,
  ChevronRight,
  Globe,
  GraduationCap,
  Heart,
  Moon,
  RotateCcw,
  Sun,
  Ticket,
  TrendingUp,
  Users,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from 'lucide-react';
import { stadiumAudio } from '../engine/audioEngine';
import { createInitialClubReputation } from '../engine/clubGrowth';
import {
  createInitialClubManagement,
  estimateMatchdayTicketForecast,
  getEventProjectedNet,
  getStadiumCapacity,
  getStadiumTierLabel,
  getStadiumUpgradeCost,
  getTicketOption,
  getWeeklyCommercialBreakdown,
  STADIUM_EVENTS,
  TICKET_OPTIONS,
} from '../engine/clubOps';
import { getClubsForLeague, getLeagueDef } from '../engine/data';
import { createInitialFanState, findRivalry, getClubRivalries } from '../engine/fansAndRivals';
import { getClubHarmony } from '../engine/harmony';
import {
  translateDemandLabel,
  translateLeagueName,
  translateObjective,
  translateStadiumEvent,
  translateStadiumTier,
  translateTicketTier,
  type TranslationKey,
} from '../engine/i18n';
import {
  ensureManagerProfile,
  getManagerFullName,
  type ManagerProfileInput,
} from '../engine/managerEngine';
import { computeStandings, formatMoney } from '../engine/season';
import { createStarterSponsorContract, getSponsorBrand } from '../engine/sponsors';
import { createInitialYouthAcademy } from '../engine/youthAcademy';
import type {
  AudioSettings,
  CareerState,
  ScoutingRegion,
  SponsorId,
  TicketPriceTier,
} from '../engine/types';
import { ClubCrest } from './ClubCrest';
import { useLanguage } from './LanguageContext';

const AudioSettingsPanel = lazy(() =>
  import('./AudioSettingsPanel').then((m) => ({ default: m.AudioSettingsPanel }))
);
const ClubGrowthView = lazy(() =>
  import('./ClubGrowthView').then((m) => ({ default: m.ClubGrowthView }))
);
const ClubHallOfFameView = lazy(() =>
  import('./ClubHallOfFameView').then((m) => ({ default: m.ClubHallOfFameView }))
);
const ClubHistoryLegacyView = lazy(() =>
  import('./ClubHistoryLegacyView').then((m) => ({ default: m.ClubHistoryLegacyView }))
);
const ClubSponsorsView = lazy(() =>
  import('./ClubSponsorsView').then((m) => ({ default: m.ClubSponsorsView }))
);
const FansRivalriesView = lazy(() =>
  import('./FansRivalriesView').then((m) => ({ default: m.FansRivalriesView }))
);
const FinancesView = lazy(() =>
  import('./FinancesView').then((m) => ({ default: m.FinancesView }))
);
const ManagerProfileView = lazy(() =>
  import('./ManagerProfileView').then((m) => ({ default: m.ManagerProfileView }))
);
const YouthAcademyView = lazy(() =>
  import('./YouthAcademyView').then((m) => ({ default: m.YouthAcademyView }))
);

const ClubSectionFallback: React.FC = () => (
  <div className="h-44 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 animate-pulse" />
);

type ClubSection =
  | 'hub'
  | 'manager'
  | 'finances'
  | 'stadium'
  | 'sponsors'
  | 'events'
  | 'growth'
  | 'fans'
  | 'academy'
  | 'hall-of-fame'
  | 'history'
  | 'audio';

interface ClubViewProps {
  career: CareerState;
  theme: 'dark' | 'light';
  audioSettings: AudioSettings;
  onUpdateAudioSettings: (next: AudioSettings) => void;
  onToggleTheme: () => void;
  onResetCareer: () => void;
  onUpdateManager?: (patch: Partial<ManagerProfileInput>) => { ok: boolean; error?: string };
  onUpgradeStadium: () => string | undefined;
  onSetTicketTier: (tier: TicketPriceTier) => void;
  onHostEvent: (eventId: string) => { netProfit?: number; error?: string };
  onNegotiateSponsor: (
    sponsorId: SponsorId,
    seasons: 1 | 2 | 3
  ) => { netBonus?: number; error?: string };
  onUpgradeCommercial: (kind: 'merch' | 'hospitality') => string | undefined;
  onInductHallOfFame: (
    playerId: string,
    retireAlso?: boolean
  ) => { playerName?: string; reassignedNote?: string; error?: string };
  onRetireShirtNumber: (
    hofEntryId: string
  ) => { retiredNumber?: number; reassignedNote?: string; error?: string };
  onUpgradeTraining?: () => string | undefined;
  onUpgradeAcademy?: (kind: 'facility' | 'coach') => string | undefined;
  onScoutYouth?: (region: ScoutingRegion) => { foundCount?: number; error?: string };
  onPromoteYouth?: (prospectId: string) => { playerName?: string; error?: string };
  onExtendManagerContract?: () => { success: boolean; messageEn: string; messageFa: string };
  onAcceptManagerOffer?: (offerId: string) => { error?: string };
  onNegotiateManagerOffer?: (
    offerId: string,
    desiredSalary: number,
    desiredYears: number
  ) => { accepted: boolean; messageEn: string; messageFa: string };
  onRejectManagerOffer?: (offerId: string) => void;
}

const SECTION_TITLE_KEYS: Record<Exclude<ClubSection, 'hub'>, TranslationKey> = {
  manager: 'club.secManager',
  finances: 'club.secFinances',
  stadium: 'club.secStadium',
  sponsors: 'club.secSponsors',
  events: 'club.secEvents',
  growth: 'club.secGrowth',
  fans: 'club.secFans',
  academy: 'club.secAcademy',
  'hall-of-fame': 'club.secHof',
  history: 'club.secHistory',
  audio: 'club.secAudio',
};

const ClubViewInner: React.FC<ClubViewProps> = ({
  career,
  theme,
  audioSettings,
  onUpdateAudioSettings,
  onToggleTheme,
  onResetCareer,
  onUpdateManager,
  onUpgradeStadium,
  onSetTicketTier,
  onHostEvent,
  onNegotiateSponsor,
  onUpgradeCommercial,
  onInductHallOfFame,
  onRetireShirtNumber,
  onUpgradeTraining,
  onUpgradeAcademy,
  onScoutYouth,
  onPromoteYouth,
  onExtendManagerContract,
  onAcceptManagerOffer,
  onNegotiateManagerOffer,
  onRejectManagerOffer,
}) => {
  const { lang, isRtl, setLang, t } = useLanguage();
  const [section, setSection] = useState<ClubSection>('hub');
  const [confirmReset, setConfirmReset] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const userClub = career.clubs[career.userClubId];
  const manager = ensureManagerProfile(career);
  const managerFullName = getManagerFullName(manager);
  const leagueDef = getLeagueDef(career.leagueId);
  const localizedLeague = translateLeagueName(career.leagueId, leagueDef.name, lang);
  const harmony = getClubHarmony(userClub);
  const mgmt = career.clubManagement ?? createInitialClubManagement(userClub);
  const activeSponsor = mgmt.activeSponsor ?? createStarterSponsorContract(userClub);
  const sponsorBrand = getSponsorBrand(activeSponsor.sponsorId);
  const fanState = career.fans?.[userClub.id] ?? createInitialFanState(userClub);
  const academy = career.youthAcademy ?? createInitialYouthAcademy(userClub, career.season);
  const rep =
    career.clubReputations?.[userClub.id] ??
    createInitialClubReputation(
      userClub,
      career.clubHistories?.[userClub.id],
      mgmt,
      academy.facilityLevel
    );
  const clubRivalries = useMemo(
    () => getClubRivalries(career.rivalries ?? [], userClub.id),
    [career.rivalries, userClub.id]
  );

  const capacity = getStadiumCapacity(mgmt);
  const stadiumTierLabel = translateStadiumTier(
    mgmt.stadiumLevel,
    getStadiumTierLabel(mgmt.stadiumLevel),
    lang
  );
  const stadiumUpgradeCost = getStadiumUpgradeCost(userClub, mgmt.stadiumLevel);
  const nextCapacity = getStadiumCapacity({
    ...mgmt,
    stadiumLevel: Math.min(5, mgmt.stadiumLevel + 1),
  });

  const leagueClubs = useMemo(
    () => getClubsForLeague(career.clubs, career.leagueId),
    [career.clubs, career.leagueId]
  );
  const standings = useMemo(
    () => computeStandings(leagueClubs, career.fixtures),
    [leagueClubs, career.fixtures]
  );
  const nextHomeFixture = useMemo(
    () =>
      career.fixtures.find(
        (f) => !f.played && f.homeClubId === userClub.id && f.matchday >= career.matchday
      ) ?? null,
    [career.fixtures, userClub.id, career.matchday]
  );
  const nextHomeOpp = nextHomeFixture ? career.clubs[nextHomeFixture.awayClubId] ?? null : null;
  const nextHomeIsDerby = Boolean(
    nextHomeOpp && findRivalry(career.rivalries ?? [], userClub.id, nextHomeOpp.id)
  );
  const ticketForecast = useMemo(
    () =>
      estimateMatchdayTicketForecast(
        userClub,
        mgmt,
        standings,
        nextHomeOpp,
        mgmt.ticketTier,
        fanState,
        nextHomeIsDerby
      ),
    [userClub, mgmt, standings, nextHomeOpp, fanState, nextHomeIsDerby]
  );
  const commercial = useMemo(
    () => getWeeklyCommercialBreakdown(userClub, mgmt, false),
    [userClub, mgmt]
  );
  const weeklyWages = useMemo(
    () => userClub.squad.reduce((sum, p) => sum + p.wage, 0),
    [userClub.squad]
  );

  const hofLegends = career.hallOfFame?.[userClub.id] ?? [];
  const retiredNumbers = career.retiredNumbers?.[userClub.id] ?? [];
  const eventAvailable = !career.seasonComplete && mgmt.lastEventMatchday < career.matchday;
  const activeTicketOpt = getTicketOption(mgmt.ticketTier);
  const activeTicketLabel = translateTicketTier(mgmt.ticketTier, lang).label;
  const pendingManagerOffersCount = useMemo(
    () =>
      (career.managerOffers ?? []).filter(
        (o) => o.status === 'pending' || o.status === 'negotiated'
      ).length,
    [career.managerOffers]
  );
  const chevronClass = `w-4 h-4 text-neutral-400 shrink-0 ${isRtl ? 'rotate-180' : ''}`;

  const openSection = (next: ClubSection) => {
    setSection(next);
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleStadiumUpgradeClick = () => {
    const err = onUpgradeStadium();
    if (err) {
      setFeedback({ type: 'err', text: err });
    } else {
      setFeedback({
        type: 'ok',
        text: t('club.fbStadiumExpanded', {
          stadium: userClub.stadium,
          lv: mgmt.stadiumLevel + 1,
          cap: nextCapacity.toLocaleString(),
        }),
      });
    }
  };

  const handleTicketSelect = (tier: TicketPriceTier) => {
    onSetTicketTier(tier);
    const opt = TICKET_OPTIONS.find((item) => item.id === tier);
    setFeedback({
      type: 'ok',
      text: t('club.fbTicketSet', {
        tier: translateTicketTier(tier, lang).label,
        price: opt?.price ?? 45,
      }),
    });
  };

  const handleEventClick = (eventId: string, title: string) => {
    const res = onHostEvent(eventId);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
    } else {
      setFeedback({
        type: 'ok',
        text: t('club.fbEventHosted', {
          title,
          amount: formatMoney(res.netProfit ?? 0),
        }),
      });
    }
  };

  const handleSponsorNegotiate = (sponsorId: SponsorId, seasons: 1 | 2 | 3) => {
    const brand = getSponsorBrand(sponsorId);
    const res = onNegotiateSponsor(sponsorId, seasons);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
    } else {
      const cash = res.netBonus ?? 0;
      setFeedback({
        type: 'ok',
        text: t('club.fbSponsorSigned', {
          seasons,
          brand: brand.name,
          bonus: `${cash >= 0 ? '+' : ''}${formatMoney(cash)}`,
        }),
      });
    }
  };

  const handleCommercialUpgradeClick = (kind: 'merch' | 'hospitality') => {
    const err = onUpgradeCommercial(kind);
    if (err) {
      setFeedback({ type: 'err', text: err });
    } else {
      const label = kind === 'merch' ? t('spon.megastoreTitle') : t('spon.hospitalityTitle');
      const nextLv = kind === 'merch' ? mgmt.merchLevel + 1 : mgmt.hospitalityLevel + 1;
      setFeedback({
        type: 'ok',
        text: t('club.fbCommercialUpgraded', { label, lv: nextLv }),
      });
    }
  };

  const handleInductPlayer = (playerId: string, retireAlso = false) => {
    const res = onInductHallOfFame(playerId, retireAlso);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
    } else {
      setFeedback({
        type: 'ok',
        text: `${t('club.fbInducted', {
          name: res.playerName ?? 'Player',
          club: userClub.shortName,
        })}${res.reassignedNote ? ` (${res.reassignedNote})` : ''}`,
      });
    }
  };

  const handleRetireNumber = (hofEntryId: string) => {
    const res = onRetireShirtNumber(hofEntryId);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
    } else {
      setFeedback({
        type: 'ok',
        text: `${t('club.fbRetired', {
          num: res.retiredNumber ?? 0,
          club: userClub.name,
        })}${res.reassignedNote ? ` ${res.reassignedNote}.` : ''}`,
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Focused Sub-view Top Navigation Bar */}
      {section !== 'hub' && (
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => openSection('hub')}
            className="min-h-[44px] px-3 -ms-1 rounded-xl text-xs font-semibold text-orange-600 dark:text-orange-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-800/60 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} aria-hidden="true" />
            <span>{t('club.hub')}</span>
          </button>
          <h2 className="font-display text-lg font-bold truncate">
            {t(SECTION_TITLE_KEYS[section])}
          </h2>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 ${
            feedback.type === 'ok'
              ? 'bg-orange-50 dark:bg-orange-950/40 border-orange-300 dark:border-orange-700 text-orange-900 dark:text-orange-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            aria-label={t('transfers.dismiss')}
            onClick={() => setFeedback(null)}
            className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* CLUB HUB LANDING */}
      {section === 'hub' && (
        <div className="space-y-4">
          {/* Clean Club Identity Card */}
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <ClubCrest
                  shortName={userClub.shortName}
                  primaryColor={userClub.primaryColor}
                  secondaryColor={userClub.secondaryColor}
                  size="lg"
                />
                <div className="min-w-0">
                  <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                    {localizedLeague} · {userClub.stadium}
                  </div>
                  <h2 className="font-display text-2xl font-bold truncate">{userClub.name}</h2>
                  <div className="text-xs font-semibold text-orange-600 dark:text-orange-400 truncate">
                    {t('prof.manager', { name: managerFullName })}
                  </div>
                </div>
              </div>
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center font-display font-bold text-xs text-white shrink-0"
                style={{ backgroundColor: sponsorBrand.brandColor }}
                title={activeSponsor.brandName}
              >
                {sponsorBrand.monogram}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-neutral-100 dark:border-neutral-800 font-mono-num">
              <div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {t('club.budget')}
                </div>
                <div className="text-sm font-bold text-orange-600 dark:text-orange-400 mt-0.5 ltr-nums">
                  {formatMoney(userClub.budget)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {t('club.netWeek')}
                </div>
                <div
                  className={`text-sm font-bold mt-0.5 ltr-nums ${
                    commercial.totalGuaranteed - weeklyWages >= 0
                      ? 'text-orange-600 dark:text-orange-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {commercial.totalGuaranteed - weeklyWages >= 0 ? '+' : ''}
                  {formatMoney(commercial.totalGuaranteed - weeklyWages)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {t('club.trophies')}
                </div>
                <div className="text-sm font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                  {t('club.titlesCount', { count: career.trophiesWon ?? 0 })}
                </div>
              </div>
            </div>

            <div className="pt-2.5 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-2 text-xs">
              <span className="text-neutral-500 dark:text-neutral-400 truncate">
                {t('club.board')}{' '}
                <strong className="text-neutral-800 dark:text-neutral-200">
                  {translateObjective(userClub.objective.label, lang)}
                </strong>
              </span>
              <span className="font-mono-num font-semibold text-orange-600 dark:text-orange-400 shrink-0 ltr-nums">
                +{formatMoney(userClub.objective.prizeBonus)}
              </span>
            </div>
          </section>

          {/* Group 1: Commercial & Operations */}
          <section className="space-y-1.5">
            <h3 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              {t('club.groupCommercial')}
            </h3>
            <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 divide-y divide-neutral-100 dark:divide-neutral-800 overflow-hidden">
              <button
                type="button"
                onClick={() => openSection('manager')}
                className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-start active:bg-neutral-100 dark:active:bg-neutral-800 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-orange-500 text-white flex items-center justify-center shrink-0 font-display text-xs font-bold">
                    {manager.firstName[0] ?? 'M'}
                    {manager.lastName[0] ?? 'G'}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm flex items-center gap-2">
                      <span>{t('club.secManager')}</span>
                      {pendingManagerOffersCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-orange-500 text-white font-mono-num text-[10px] font-bold">
                          {pendingManagerOffersCount}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {managerFullName} · {t('mgr.repShort', { rep: manager.reputation })}
                    </div>
                  </div>
                </div>
                <ChevronRight className={chevronClass} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => openSection('growth')}
                className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-start active:bg-neutral-100 dark:active:bg-neutral-800 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <TrendingUp className="w-4.5 h-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm">{t('club.secGrowth')}</div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {t('club.growthSummary', {
                        val: formatMoney(rep.clubValuation),
                        rep: rep.overallRep,
                        lv: rep.trainingLevel,
                      })}
                    </div>
                  </div>
                </div>
                <ChevronRight className={chevronClass} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => openSection('finances')}
                className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-start active:bg-neutral-100 dark:active:bg-neutral-800 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-orange-600/12 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
                    <Wallet className="w-4.5 h-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm">{t('club.secFinances')}</div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {t('club.recordsPayroll', {
                        count: career.finances.length,
                        amount: formatMoney(weeklyWages),
                      })}
                    </div>
                  </div>
                </div>
                <ChevronRight className={chevronClass} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => openSection('stadium')}
                className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-start active:bg-neutral-100 dark:active:bg-neutral-800 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-sky-600/12 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                    <Building className="w-4.5 h-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm">{t('club.secStadium')}</div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {t('club.stadiumSummary', {
                        lv: mgmt.stadiumLevel,
                        cap: capacity.toLocaleString(),
                        tier: activeTicketLabel,
                        price: activeTicketOpt.price,
                      })}
                    </div>
                  </div>
                </div>
                <ChevronRight className={chevronClass} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => openSection('sponsors')}
                className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-start active:bg-neutral-100 dark:active:bg-neutral-800 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-indigo-600/12 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <Briefcase className="w-4.5 h-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm">{t('club.secSponsors')}</div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {t('club.sponsorSummary', {
                        brand: activeSponsor.brandName,
                        years: activeSponsor.seasonsRemaining,
                        lv: mgmt.merchLevel,
                      })}
                    </div>
                  </div>
                </div>
                <ChevronRight className={chevronClass} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => openSection('events')}
                className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-start active:bg-neutral-100 dark:active:bg-neutral-800 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-violet-600/12 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                    <Calendar className="w-4.5 h-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm">{t('club.secEvents')}</div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {career.seasonComplete
                        ? t('club.eventsSeasonDone')
                        : eventAvailable
                          ? t('club.eventsOpen', { md: career.matchday })
                          : t('club.eventsBooked', { md: career.matchday })}
                    </div>
                  </div>
                </div>
                <ChevronRight className={chevronClass} aria-hidden="true" />
              </button>
            </div>
          </section>

          {/* Group 2: Legacy, Academy & Supporter Culture */}
          <section className="space-y-1.5">
            <h3 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              {t('club.groupLegacy')}
            </h3>
            <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 divide-y divide-neutral-100 dark:divide-neutral-800 overflow-hidden">
              <button
                type="button"
                onClick={() => openSection('academy')}
                className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-start active:bg-neutral-100 dark:active:bg-neutral-800 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-orange-600/12 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
                    <GraduationCap className="w-4.5 h-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm">{t('club.secAcademy')}</div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {t('club.academySummary', {
                        count: academy.prospects.length,
                        lv: academy.facilityLevel,
                      })}
                    </div>
                  </div>
                </div>
                <ChevronRight className={chevronClass} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => openSection('fans')}
                className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-start active:bg-neutral-100 dark:active:bg-neutral-800 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                    <Heart className="w-4.5 h-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm">{t('club.secFans')}</div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {t('club.fansSummary', {
                        sat: fanState.satisfaction,
                        rivals: clubRivalries.length,
                      })}
                    </div>
                  </div>
                </div>
                <ChevronRight className={chevronClass} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => openSection('hall-of-fame')}
                className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-start active:bg-neutral-100 dark:active:bg-neutral-800 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Award className="w-4.5 h-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm">{t('club.hofTitle')}</div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {t('club.hofSummary', {
                        legends: hofLegends.length,
                        retired: retiredNumbers.length,
                      })}
                    </div>
                  </div>
                </div>
                <ChevronRight className={chevronClass} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => openSection('history')}
                className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-start active:bg-neutral-100 dark:active:bg-neutral-800 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-orange-600/12 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
                    <Users className="w-4.5 h-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm">{t('club.harmonyHistoryTitle')}</div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {t('club.harmonyHistorySummary', {
                        score: harmony.harmonyScore,
                        bonus: harmony.avgBonus.toFixed(1),
                        seasons: career.history.length,
                      })}
                    </div>
                  </div>
                </div>
                <ChevronRight className={chevronClass} aria-hidden="true" />
              </button>
            </div>
          </section>

          {/* Group 3: App Preferences */}
          <section className="space-y-1.5">
            <h3 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              {t('club.groupPreferences')}
            </h3>
            <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 divide-y divide-neutral-100 dark:divide-neutral-800 overflow-hidden">
              <button
                type="button"
                onClick={() => setLang(lang === 'fa' ? 'en' : 'fa')}
                aria-label={t('lang.switchAria')}
                className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between text-sm font-medium active:bg-neutral-100 dark:active:bg-neutral-800 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Globe className="w-4 h-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
                  <span>{t('lang.label')}</span>
                </div>
                <span className="text-xs font-semibold text-orange-600 dark:text-orange-400">
                  {lang === 'fa' ? 'فارسی' : 'English'}
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? t('theme.switchLight') : t('theme.switchDark')}
                className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between text-sm font-medium active:bg-neutral-100 dark:active:bg-neutral-800 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  {theme === 'dark' ? (
                    <Sun className="w-4 h-4 text-amber-500" aria-hidden="true" />
                  ) : (
                    <Moon className="w-4 h-4 text-neutral-600" aria-hidden="true" />
                  )}
                  <span>{t('theme.appearance')}</span>
                </div>
                <span className="text-xs font-semibold text-orange-600 dark:text-orange-400">
                  {theme === 'dark' ? t('theme.dark') : t('theme.light')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => openSection('audio')}
                className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between text-sm font-medium active:bg-neutral-100 dark:active:bg-neutral-800 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {audioSettings.muted ? (
                    <VolumeX className="w-4 h-4 text-rose-500 shrink-0" aria-hidden="true" />
                  ) : (
                    <Volume2
                      className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span>{t('club.secAudio')}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-xs font-semibold text-orange-600 dark:text-orange-400 font-mono-num">
                    {audioSettings.muted
                      ? t('club.audioMuted')
                      : t('club.audioCrowd', { pct: audioSettings.crowd })}
                  </span>
                  <ChevronRight className={chevronClass} aria-hidden="true" />
                </div>
              </button>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between text-sm font-medium text-rose-600 dark:text-rose-400 active:bg-rose-50 dark:active:bg-rose-950/30 cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>{t('club.startNewCareer')}</span>
                  </div>
                  <span className="text-xs opacity-80">{t('club.resetSave')}</span>
                </button>
              ) : (
                <div className="p-4 space-y-3 bg-rose-50/60 dark:bg-rose-950/25">
                  <p className="text-xs text-rose-900 dark:text-rose-200 font-medium">
                    {t('club.resetConfirmText', { club: userClub.name })}
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="min-h-[44px] rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-semibold cursor-pointer"
                    >
                      {t('club.keepPlaying')}
                    </button>
                    <button
                      type="button"
                      onClick={onResetCareer}
                      className="min-h-[44px] rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      {t('club.confirmReset')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      <Suspense fallback={<ClubSectionFallback />}>
        {/* SECTION: MANAGER PROFILE */}
        {section === 'manager' && (
          <ManagerProfileView
            career={career}
            onUpdateManager={(patch) =>
              onUpdateManager?.(patch) ?? { ok: false, error: 'Unavailable' }
            }
            onExtendManagerContract={onExtendManagerContract}
            onAcceptManagerOffer={onAcceptManagerOffer}
            onNegotiateManagerOffer={onNegotiateManagerOffer}
            onRejectManagerOffer={onRejectManagerOffer}
          />
        )}

        {/* SECTION: CLUB VALUE & REPUTATION */}
        {section === 'growth' && (
          <ClubGrowthView
            career={career}
            onUpgradeTraining={() => onUpgradeTraining?.()}
          />
        )}

        {/* SECTION: FANS & RIVALRIES */}
        {section === 'fans' && <FansRivalriesView career={career} />}

        {/* SECTION: YOUTH ACADEMY */}
        {section === 'academy' && (
          <YouthAcademyView
            career={career}
            onUpgradeAcademy={(kind) => onUpgradeAcademy?.(kind)}
            onScoutYouth={(region) => onScoutYouth?.(region) ?? { error: 'Unavailable' }}
            onPromoteYouth={(id) => onPromoteYouth?.(id) ?? { error: 'Unavailable' }}
          />
        )}

        {/* SECTION: FINANCES */}
        {section === 'finances' && <FinancesView career={career} />}

        {/* SECTION: SPONSORSHIPS & COMMERCIAL */}
        {section === 'sponsors' && (
          <ClubSponsorsView
            career={career}
            userClub={userClub}
            mgmt={mgmt}
            onNegotiateSponsor={handleSponsorNegotiate}
            onUpgradeCommercial={handleCommercialUpgradeClick}
          />
        )}

        {/* SECTION: HALL OF FAME & RETIRED SHIRTS */}
        {section === 'hall-of-fame' && (
          <ClubHallOfFameView
            career={career}
            userClub={userClub}
            onInductPlayer={handleInductPlayer}
            onRetireNumber={handleRetireNumber}
          />
        )}

        {/* SECTION: COMPLETE CLUB HISTORY & LEGACY */}
        {section === 'history' && <ClubHistoryLegacyView career={career} />}

        {/* SECTION: MATCHDAY AUDIO SETTINGS */}
        {section === 'audio' && (
          <AudioSettingsPanel
            settings={audioSettings}
            onChange={onUpdateAudioSettings}
            onTestSound={() => stadiumAudio.playPreviewStadiumAtmosphere(audioSettings)}
          />
        )}
      </Suspense>

      {/* SECTION: STADIUM & TICKET PRICING */}
      {section === 'stadium' && (
        <div className="space-y-4">
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" aria-hidden="true" />
                  <span>{t('club.stadiumInfra')}</span>
                </div>
                <h3 className="font-display text-lg font-bold truncate mt-0.5">{userClub.stadium}</h3>
              </div>
              <span className="font-mono-num text-xs font-bold text-orange-600 dark:text-orange-400 shrink-0">
                {t('club.lvOf5', { lv: mgmt.stadiumLevel })}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 py-2.5 border-y border-neutral-100 dark:border-neutral-800">
              <div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400">
                  {t('club.seatCapacity')}
                </div>
                <div className="font-display text-xl font-bold font-mono-num">
                  {capacity.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400">
                  {t('club.facilityTier')}
                </div>
                <div className="text-sm font-semibold mt-1">{stadiumTierLabel}</div>
              </div>
            </div>

            {mgmt.stadiumLevel < 5 ? (
              <div className="space-y-2">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {t('club.expandDesc', { cap: nextCapacity.toLocaleString() })}
                </p>
                <button
                  type="button"
                  disabled={userClub.budget < stadiumUpgradeCost}
                  onClick={handleStadiumUpgradeClick}
                  className="w-full h-12 rounded-xl bg-orange-500 hover:bg-orange-400 active:scale-[0.98] disabled:bg-neutral-200 dark:disabled:bg-neutral-800 disabled:text-neutral-400 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-transform cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>
                    {t('club.upgradeToLv', {
                      lv: mgmt.stadiumLevel + 1,
                      cost: formatMoney(stadiumUpgradeCost),
                    })}
                  </span>
                </button>
              </div>
            ) : (
              <div className="py-2 text-xs font-semibold text-orange-600 dark:text-orange-400">
                {t('club.maxStadium')}
              </div>
            )}
          </section>

          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                  <Ticket className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" aria-hidden="true" />
                  <span>{t('club.ticketPricing')}</span>
                </div>
                <h3 className="font-semibold text-sm mt-0.5">
                  {nextHomeFixture && nextHomeOpp
                    ? t('club.nextHome', {
                        md: nextHomeFixture.matchday,
                        opp: nextHomeOpp.shortName,
                      })
                    : t('club.seasonGateForecast')}
                </h3>
              </div>
              <span className="font-mono-num text-xs font-bold text-orange-600 dark:text-orange-400 shrink-0">
                {translateDemandLabel(ticketForecast.demandLabel, lang)} ({ticketForecast.demandScore}%)
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {TICKET_OPTIONS.map((opt) => {
                const active = mgmt.ticketTier === opt.id;
                const localizedTier = translateTicketTier(opt.id, lang);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleTicketSelect(opt.id)}
                    className={`min-h-[64px] p-3 rounded-xl border text-start transition-colors active:scale-[0.98] cursor-pointer ${
                      active
                        ? 'border-orange-600 bg-orange-50/70 dark:bg-orange-950/35'
                        : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-xs">{localizedTier.label}</span>
                      <span className="font-mono-num text-sm font-bold text-orange-600 dark:text-orange-400 ltr-nums">
                        €{opt.price}
                      </span>
                    </div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 leading-tight">
                      {localizedTier.hint}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2.5 border-t border-neutral-100 dark:border-neutral-800 space-y-1 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-neutral-500 dark:text-neutral-400">{t('club.matchFactor')}</span>
                <span className="font-medium truncate max-w-[200px]">{ticketForecast.reason}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-500 dark:text-neutral-400">
                  {t('club.projectedAttendance')}
                </span>
                <span className="font-mono-num font-semibold ltr-nums">
                  {ticketForecast.projectedAttendance.toLocaleString()} /{' '}
                  {ticketForecast.capacity.toLocaleString()} ({Math.round(ticketForecast.fillRate * 100)}
                  %)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-500 dark:text-neutral-400">
                  {t('club.projectedHomeGate')}
                </span>
                <span className="font-mono-num font-bold text-orange-600 dark:text-orange-400 ltr-nums">
                  +{formatMoney(ticketForecast.projectedGateIncome)}
                </span>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* SECTION: STADIUM EVENTS */}
      {section === 'events' && (
        <div className="space-y-3">
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" aria-hidden="true" />
                <span>{t('club.matchweekAvail')}</span>
              </div>
              <div className="font-semibold text-sm mt-0.5">
                {career.seasonComplete
                  ? t('club.eventsOffseason')
                  : eventAvailable
                    ? t('club.eventsOpen', { md: career.matchday })
                    : t('club.eventsBookedNext', {
                        md: career.matchday,
                        nextMd: career.matchday + 1,
                      })}
              </div>
            </div>
            <div className="text-end font-mono-num shrink-0">
              <div className="text-lg font-bold">{mgmt.eventsHosted}</div>
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {t('club.hosted')}
              </div>
            </div>
          </section>

          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 divide-y divide-neutral-100 dark:divide-neutral-800 overflow-hidden">
            {STADIUM_EVENTS.map((ev) => {
              const { cost, net } = getEventProjectedNet(ev, userClub, mgmt);
              const canAfford = userClub.budget >= cost;
              const disabled = !eventAvailable || !canAfford;
              const localizedEv = translateStadiumEvent(ev.id, ev.title, ev.subtitle, lang);

              return (
                <div key={ev.id} className="p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="font-semibold text-sm text-neutral-900 dark:text-neutral-100 truncate">
                      {localizedEv.title}
                    </div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {localizedEv.subtitle} ·{' '}
                      {cost === 0
                        ? t('club.noCost')
                        : t('club.cost', { amount: formatMoney(cost) })}
                    </div>
                    <div className="font-mono-num text-xs font-bold text-orange-600 dark:text-orange-400">
                      {t('club.netProfit', { amount: formatMoney(net) })}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={t('club.hostAria', { title: localizedEv.title })}
                    onClick={() => handleEventClick(ev.id, localizedEv.title)}
                    className="min-h-[44px] min-w-[84px] px-3.5 rounded-xl bg-orange-500 hover:bg-orange-400 active:scale-[0.97] disabled:bg-neutral-200 dark:disabled:bg-neutral-800 disabled:text-neutral-400 text-white text-xs font-semibold inline-flex items-center justify-center shrink-0 transition-transform cursor-pointer disabled:cursor-not-allowed"
                  >
                    {t('club.host')}
                  </button>
                </div>
              );
            })}
          </section>
        </div>
      )}

    </div>
  );
};

export const ClubView = React.memo(ClubViewInner);
