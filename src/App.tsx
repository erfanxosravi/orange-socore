import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Bell,
  Briefcase,
  ChevronRight,
  Globe,
  Home,
  Moon,
  RotateCcw,
  Settings,
  Shield,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CareerSetup } from './components/CareerSetup';
import { ClubCrest } from './components/ClubCrest';
import { DashboardView, type LeagueSubTab, type NavTab } from './components/DashboardView';
import { LanguageProvider } from './components/LanguageContext';
import { LanguagePickerModal } from './components/LanguagePickerModal';
import {
  applyPerformanceTierToRoot,
  classifyDevicePerformanceTier,
  detectHardwareCapabilities,
  resolveAdaptiveBudget,
  scheduleIdleWork,
  startAdaptiveFrameMonitor,
  type PerformanceTier,
} from './engine/performance';

const AudioSettingsPanel = lazy(() =>
  import('./components/AudioSettingsPanel').then((m) => ({ default: m.AudioSettingsPanel }))
);
const ClubView = lazy(() => import('./components/ClubView').then((m) => ({ default: m.ClubView })));
const LeagueHubView = lazy(() =>
  import('./components/LeagueHubView').then((m) => ({ default: m.LeagueHubView }))
);
const LiveMatchView = lazy(() =>
  import('./components/LiveMatchView').then((m) => ({ default: m.LiveMatchView }))
);
const SeasonEndView = lazy(() =>
  import('./components/SeasonEndView').then((m) => ({ default: m.SeasonEndView }))
);
const TacticsView = lazy(() =>
  import('./components/TacticsView').then((m) => ({ default: m.TacticsView }))
);
const TransfersView = lazy(() =>
  import('./components/TransfersView').then((m) => ({ default: m.TransfersView }))
);
const StockMarketView = lazy(() =>
  import('./components/StockMarketView').then((m) => ({ default: m.StockMarketView }))
);
const ClubOwnerView = lazy(() =>
  import('./components/ClubOwnerView').then((m) => ({ default: m.ClubOwnerView }))
);
const NationalTeamView = lazy(() =>
  import('./components/NationalTeamView').then((m) => ({ default: m.NationalTeamView }))
);
import { stadiumAudio } from './engine/audioEngine';
import { upgradeTrainingFacility } from './engine/clubGrowth';
import {
  hostStadiumEvent,
  selectClubSponsor,
  setTicketPriceTier,
  upgradeCommercialFacility,
  upgradeStadium,
} from './engine/clubOps';
import { getClubsForLeague, getLeagueDef } from './engine/data';
import { findRivalry } from './engine/fansAndRivals';
import { inductPlayerToHallOfFame, retireShirtNumber } from './engine/hallOfFame';
import { translate, translateLeagueName, type TranslationKey } from './engine/i18n';
import { setPlayerRehabPlan, setTeamCaptain } from './engine/injuriesAndMorale';
import {
  buildInternationalMatchSimContext,
  getNextPlayableUserInternationalMatch,
} from './engine/internationalCompetitions';
import {
  arrangePairMeeting,
  assignPairTraining,
  getPairwiseMatchEffects,
  organizeTeamBuilding,
  requestLeadershipIntervention,
  resolveRelationshipEventChoice,
  sendTeammateSupport,
  talkToPlayerInPair,
  type RelationshipActionResult,
} from './engine/relationshipsEngine';
import {
  acceptManagerJobOffer,
  extendManagerContract,
  negotiateManagerJobOffer,
  rejectManagerJobOffer,
  updateManagerProfile,
  type ManagerProfileInput,
} from './engine/managerEngine';
import {
  advanceToNewSeason,
  applySquadManagementPreferences,
  buyMarketPlayer,
  computeStandings,
  createNewCareer,
  markNotificationsRead,
  resolvePostMatchTransition,
  sellSquadPlayer,
  simulateUserInternationalMatch,
} from './engine/season';
import {
  clearSavedCareer,
  loadAudioSettings,
  loadCareer,
  loadLanguage,
  loadTheme,
  registerLifecycleSaveFlush,
  saveAudioSettings,
  saveCareer,
  saveLanguage,
  saveTheme,
  scheduleSaveCareer,
} from './engine/storage';
import {
  runTacticalTrainingSession,
  setClubTrainingIntensity,
  updateClubTacticalSetup,
  updateSlotInstruction,
} from './engine/tacticsEngine';
import {
  resolvePlayerTransferRequest,
  respondToIncomingOffer,
  respondToOutgoingCounteroffer,
  setUserPlayerAvailability,
  submitOutgoingTransferOffer,
  toggleShortlistPlayer,
  type SubmitOutgoingOfferParams,
} from './engine/transferRequests';
import {
  exerciseLoanBuyOption,
  extendLoanDeal,
  loanOutSquadPlayer,
  negotiateMarketTransfer,
  recallLoanedOutPlayer,
} from './engine/transfersEngine';
import {
  promoteYouthProspect,
  scoutYouthRegion,
  upgradeYouthAcademy,
} from './engine/youthAcademy';
import {
  toggleClubDesignatedPlayer,
} from './engine/mlsAndCups';
import {
  acceptNationalTeamOffer,
  buildNationalTeamMatchSimContext,
  callUpPlayerToNationalSquad,
  negotiateNationalTeamOffer,
  rejectNationalTeamOffer,
  removePlayerFromNationalSquad,
  resignNationalTeam,
  runNationalTeamTrainingCamp,
  scheduleNationalTeamFriendly,
  swapNationalSquadPlayers,
  updateNationalTeamTactics,
} from './engine/nationalTeamEngine';
import {
  appointOwnedClubManager,
  approveOwnedClubSponsor,
  buyClubShares,
  confirmTakeoverDeal,
  dismissClubDirector,
  dismissOwnedClubManager,
  hireClubDirector,
  injectPersonalCapitalToOwnedClub,
  initiateTakeoverNegotiation,
  investOwnedClubInfrastructure,
  repayOwnedClubDebt,
  sellClubShares,
  setOwnedClubDirectionAndBudget,
  submitTakeoverOffer,
  toggleOwnerCoachRole,
  withdrawTakeoverNegotiation,
} from './engine/stockMarketEngine';
import type {
  AppLanguage,
  AudioSettings,
  CareerState,
  Club,
  ClubDirectorRole,
  ClubStrategicDirection,
  ContractOffer,
  DefensiveLineLevel,
  Fixture,
  FormationId,
  LeagueId,
  LiveMatchState,
  Mentality,
  PassingStyleOption,
  PlayerInstruction,
  PressingIntensityLevel,
  RehabPlan,
  ScoutingRegion,
  SponsorId,
  TacticalStyle,
  TeamBuildingActivityId,
  TeamWidthOption,
  TicketPriceTier,
  TrainingIntensity,
  TransferAvailabilityStatus,
} from './engine/types';

type ActiveLiveMatchTarget =
  | { kind: 'domestic' }
  | { kind: 'international'; matchId: string }
  | { kind: 'mls-playoff'; matchId: string }
  | { kind: 'domestic-cup'; matchId: string }
  | { kind: 'national-team'; matchId: string };

const NAV_ITEMS: { id: NavTab; labelKey: TranslationKey; icon: React.FC<{ className?: string }> }[] = [
  { id: 'dashboard', labelKey: 'nav.home', icon: Home },
  { id: 'tactics', labelKey: 'nav.squad', icon: Shield },
  { id: 'league', labelKey: 'nav.league', icon: Trophy },
  { id: 'transfers', labelKey: 'nav.market', icon: ArrowLeftRight },
  { id: 'club', labelKey: 'nav.club', icon: Briefcase },
];

function getInitialLanguageSetup(): { lang: AppLanguage; needsPick: boolean } {
  const params = new URLSearchParams(window.location.search);
  const urlLang = params.get('lang');
  if (urlLang === 'fa' || urlLang === 'en') {
    saveLanguage(urlLang);
    return { lang: urlLang, needsPick: false };
  }
  const stored = loadLanguage();
  if (stored) {
    return { lang: stored, needsPick: false };
  }
  if (params.get('autostart') === '1') {
    return { lang: 'en', needsPick: false };
  }
  return { lang: 'en', needsPick: true };
}

const TabSuspenseFallback: React.FC = () => (
  <div className="space-y-3 animate-pulse" aria-hidden="true">
    <div className="h-24 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800" />
    <div className="h-40 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800" />
  </div>
);

export default function App() {
  const initialLangSetup = useMemo(() => getInitialLanguageSetup(), []);
  const initialPerfTier = useMemo(
    () => classifyDevicePerformanceTier(detectHardwareCapabilities()),
    []
  );
  const [perfTier, setPerfTier] = useState<PerformanceTier>(initialPerfTier);
  const perfBudget = useMemo(() => resolveAdaptiveBudget(perfTier), [perfTier]);

  const [language, setLanguage] = useState<AppLanguage>(initialLangSetup.lang);
  const [needsLanguagePick, setNeedsLanguagePick] = useState<boolean>(initialLangSetup.needsPick);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => loadTheme());
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => loadAudioSettings());
  const [savedCareer, setSavedCareer] = useState<CareerState | null>(() => loadCareer());
  const [career, setCareer] = useState<CareerState | null>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const existing = loadCareer();
      if (existing) return existing;
      const fresh = createNewCareer('premier-league', 'ars');
      saveCareer(fresh);
      return fresh;
    }
    return null;
  });
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [leagueSubTab, setLeagueSubTab] = useState<LeagueSubTab>('table');
  const [leagueResetTick, setLeagueResetTick] = useState<number>(0);
  const [inLiveMatch, setInLiveMatch] = useState<boolean>(false);
  const [liveMatchTarget, setLiveMatchTarget] = useState<ActiveLiveMatchTarget>({
    kind: 'domestic',
  });
  const [showSeasonEnd, setShowSeasonEnd] = useState<boolean>(false);
  const [showInboxModal, setShowInboxModal] = useState<boolean>(false);
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [settingsSubView, setSettingsSubView] = useState<'main' | 'audio'>('main');
  const [confirmCareerReset, setConfirmCareerReset] = useState<boolean>(false);

  const openSettingsModal = () => {
    setSettingsSubView('main');
    setConfirmCareerReset(false);
    setShowSettingsModal(true);
  };

  const closeSettingsModal = () => {
    setShowSettingsModal(false);
    setSettingsSubView('main');
    setConfirmCareerReset(false);
  };

  // Sync Tailwind dark class on <html> and browser theme-color meta
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0a0a0a' : '#fafafa');
    }
    saveTheme(theme);
  }, [theme]);

  // Sync language, RTL direction, and document title
  useEffect(() => {
    const root = document.documentElement;
    root.lang = language;
    root.dir = language === 'fa' ? 'rtl' : 'ltr';
    document.title =
      language === 'fa'
        ? 'Orange Socor- OS — شبیه‌ساز مربیگری فوتبال'
        : 'Orange Socor- OS — Football Career Manager';
    if (!needsLanguagePick) {
      saveLanguage(language);
    }
  }, [language, needsLanguagePick]);

  // Sync body state attribute
  useEffect(() => {
    if (needsLanguagePick) {
      document.body.dataset.state = 'language';
    } else if (!career) {
      document.body.dataset.state = 'title';
    } else if (inLiveMatch) {
      document.body.dataset.state = 'match';
    } else if (showSeasonEnd) {
      document.body.dataset.state = 'season_end';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [needsLanguagePick, career, inLiveMatch, showSeasonEnd]);

  // Apply adaptive mobile performance tier & monitor frame stability on non-high tiers
  useEffect(() => {
    applyPerformanceTierToRoot(perfTier);
    if (!perfBudget.enableFrameMonitor) return;
    return startAdaptiveFrameMonitor(perfTier, (nextTier) => {
      setPerfTier(nextTier);
    });
  }, [perfTier, perfBudget.enableFrameMonitor]);

  // Register pagehide/visibility flush once so debounced saves persist reliably
  useEffect(() => {
    return registerLifecycleSaveFlush();
  }, []);

  // Idle-warm lazy view chunks after initial dashboard paint
  useEffect(() => {
    if (!career) return;
    return scheduleIdleWork(() => {
      void import('./components/TacticsView');
      void import('./components/LeagueHubView');
      void import('./components/TransfersView');
      void import('./components/ClubView');
      void import('./components/LiveMatchView');
      void import('./components/StockMarketView');
      void import('./components/ClubOwnerView');
      void import('./components/NationalTeamView');
    }, perfBudget.idlePreloadDelayMs);
  }, [Boolean(career), perfBudget.idlePreloadDelayMs]);

  // Debounced background autosave whenever career changes (no main-thread freeze)
  useEffect(() => {
    if (career) {
      scheduleSaveCareer(career, perfBudget.saveDebounceMs);
    }
  }, [career, perfBudget.saveDebounceMs]);

  // Sync AudioSettings with storage and Web Audio engine
  useEffect(() => {
    saveAudioSettings(audioSettings);
    stadiumAudio.updateSettings(audioSettings);
  }, [audioSettings]);

  const currentStandings = useMemo(() => {
    if (!career) return [];
    return computeStandings(getClubsForLeague(career.clubs, career.leagueId), career.fixtures);
  }, [career]);

  const { marketAlertCount, clubOfferCount, pendingMarketItems, totalInboxAlerts } = useMemo(() => {
    if (!career) {
      return { marketAlertCount: 0, clubOfferCount: 0, pendingMarketItems: 0, totalInboxAlerts: 0 };
    }
    let pendingOffersAndReq = 0;
    for (const o of career.transferOffers ?? []) {
      if (
        (o.direction === 'incoming' || o.status === 'countered') &&
        (o.status === 'pending' || o.status === 'countered')
      ) {
        pendingOffersAndReq++;
      }
    }
    for (const r of career.playerTransferRequests ?? []) {
      if (r.status === 'pending') pendingOffersAndReq++;
    }
    let unreadNotifsCount = 0;
    for (const n of career.notifications ?? []) {
      if (!n.read) unreadNotifsCount++;
    }
    let clubCount = 0;
    for (const o of career.managerOffers ?? []) {
      if (o.status === 'pending' || o.status === 'negotiated') clubCount++;
    }
    return {
      marketAlertCount: pendingOffersAndReq,
      clubOfferCount: clubCount,
      pendingMarketItems: pendingOffersAndReq,
      totalInboxAlerts: pendingOffersAndReq + unreadNotifsCount + clubCount,
    };
  }, [career]);

  const handleSelectInitialLanguage = (nextLang: AppLanguage) => {
    setLanguage(nextLang);
    setNeedsLanguagePick(false);
    saveLanguage(nextLang);
  };

  const handleChangeLanguage = (nextLang: AppLanguage) => {
    setLanguage(nextLang);
    setNeedsLanguagePick(false);
    saveLanguage(nextLang);
  };

  const handleUpdateAudioSettings = (next: AudioSettings) => {
    setAudioSettings(next);
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleNavigate = (tab: NavTab, sub?: LeagueSubTab) => {
    setShowSeasonEnd(false);
    if (tab === 'league') {
      setLeagueResetTick((t) => t + 1);
    }
    setActiveTab(tab);
    if (sub) setLeagueSubTab(sub);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleStartCareer = (
    leagueId: LeagueId,
    clubId: string,
    managerInput?: ManagerProfileInput
  ) => {
    const fresh = createNewCareer(leagueId, clubId, Math.random, managerInput);
    setCareer(fresh);
    setActiveTab('dashboard');
    setInLiveMatch(false);
    setShowSeasonEnd(false);
  };

  const handleUpdateManager = (
    patch: Partial<ManagerProfileInput>
  ): { ok: boolean; error?: string } => {
    if (!career) return { ok: false, error: 'No active career.' };
    const res = updateManagerProfile(career, patch);
    if (!res.error) {
      setCareer(res.state);
      return { ok: true };
    }
    return { ok: false, error: res.error };
  };

  const handleContinueCareer = () => {
    if (savedCareer) {
      setCareer(savedCareer);
      setActiveTab('dashboard');
      setInLiveMatch(false);
      setShowSeasonEnd(savedCareer.seasonComplete);
    }
  };

  const handleUpdateUserClub = (nextClub: Club) => {
    setCareer((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [nextClub.id]: nextClub,
        },
      };
    });
  };

  const handlePlayDomesticMatch = () => {
    setShowSeasonEnd(false);
    setLiveMatchTarget({ kind: 'domestic' });
    setInLiveMatch(true);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handlePlayInternationalMatch = (matchId: string) => {
    setShowSeasonEnd(false);
    setLiveMatchTarget({ kind: 'international', matchId });
    setInLiveMatch(true);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handlePlayMlsPlayoffMatch = (matchId: string) => {
    setShowSeasonEnd(false);
    setLiveMatchTarget({ kind: 'mls-playoff', matchId });
    setInLiveMatch(true);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handlePlayDomesticCupMatch = (matchId: string) => {
    setShowSeasonEnd(false);
    setLiveMatchTarget({ kind: 'domestic-cup', matchId });
    setInLiveMatch(true);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handlePlayNationalMatch = (matchId: string) => {
    setShowSeasonEnd(false);
    setLiveMatchTarget({ kind: 'national-team', matchId });
    setInLiveMatch(true);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleSimulateInternationalMatch = (matchId: string) => {
    setCareer((prev) => (prev ? simulateUserInternationalMatch(prev, matchId) : prev));
  };

  const handleFinishMatchday = (result: LiveMatchState) => {
    if (!career) return;
    const resolution = resolvePostMatchTransition(career, liveMatchTarget, result);
    setCareer(resolution.state);
    setLiveMatchTarget({ kind: 'domestic' });
    setInLiveMatch(false);
    setShowSeasonEnd(resolution.openSeasonEnd);
    setActiveTab(resolution.nextTab);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleBuyPlayer = (targetId: string): string | undefined => {
    if (!career) return 'No active career.';
    const res = buyMarketPlayer(career, targetId);
    if (!res.error) {
      setCareer(res.state);
    }
    return res.error;
  };

  const handleSellPlayer = (playerId: string): string | undefined => {
    if (!career) return 'No active career.';
    const res = sellSquadPlayer(career, playerId);
    if (!res.error) {
      setCareer(res.state);
    }
    return res.error;
  };

  const handleNegotiateTransfer = (targetId: string, offer: ContractOffer) => {
    if (!career) {
      return {
        accepted: false,
        reasonEn: 'No active career.',
        reasonFa: 'کریر فعالی وجود ندارد.',
        error: 'No active career.',
      };
    }
    const res = negotiateMarketTransfer(career, targetId, offer);
    if (res.evaluation.accepted && !res.error) {
      setCareer(res.state);
    }
    return {
      accepted: res.evaluation.accepted,
      reasonEn: res.evaluation.reasonEn,
      reasonFa: res.evaluation.reasonFa,
      error: res.error,
    };
  };

  const handleLoanOut = (
    playerId: string,
    durationSeasons = 1
  ): { toClubName?: string; error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = loanOutSquadPlayer(career, playerId, Math.random, durationSeasons);
    if (!res.error) setCareer(res.state);
    return { toClubName: res.deal?.toClubName, error: res.error };
  };

  const handleRecallLoan = (loanId: string): string | undefined => {
    if (!career) return 'No active career.';
    const res = recallLoanedOutPlayer(career, loanId);
    if (!res.error) setCareer(res.state);
    return res.error;
  };

  const handleExtendLoan = (loanId: string, extraSeasons = 1): string | undefined => {
    if (!career) return 'No active career.';
    const res = extendLoanDeal(career, loanId, extraSeasons);
    if (!res.error) setCareer(res.state);
    return res.error;
  };

  const handleExerciseBuyOption = (loanId: string): string | undefined => {
    if (!career) return 'No active career.';
    const res = exerciseLoanBuyOption(career, loanId);
    if (!res.error) setCareer(res.state);
    return res.error;
  };

  const handleSetAvailability = (
    playerId: string,
    status: TransferAvailabilityStatus,
    askingPrice?: number
  ): string | undefined => {
    if (!career) return 'No active career.';
    const res = setUserPlayerAvailability(career, playerId, status, askingPrice);
    if (!res.error) setCareer(res.state);
    return res.error;
  };

  const handleToggleShortlist = (playerId: string) => {
    setCareer((prev) => (prev ? toggleShortlistPlayer(prev, playerId) : prev));
  };

  const handleSubmitOutgoingOffer = (params: SubmitOutgoingOfferParams) => {
    if (!career) return { error: 'No active career.' };
    const res = submitOutgoingTransferOffer(career, params);
    if (!res.error) setCareer(res.state);
    return { offer: res.offer, error: res.error };
  };

  const handleRespondOutgoingCounter = (
    offerId: string,
    action: 'accept-counter' | 'counter' | 'withdraw',
    newFee?: number,
    newBuyOptionFee?: number
  ) => {
    if (!career) return { error: 'No active career.' };
    const res = respondToOutgoingCounteroffer(career, offerId, action, newFee, newBuyOptionFee);
    if (!res.error) setCareer(res.state);
    return { offer: res.offer, error: res.error };
  };

  const handleRespondIncomingOffer = (
    offerId: string,
    action: 'accept' | 'reject' | 'counter',
    counterFee?: number,
    counterBuyOptionFee?: number
  ) => {
    if (!career) return { error: 'No active career.' };
    const res = respondToIncomingOffer(career, offerId, action, counterFee, counterBuyOptionFee);
    if (!res.error) setCareer(res.state);
    return { offer: res.offer, error: res.error };
  };

  const handleResolvePlayerRequest = (
    requestId: string,
    action: 'accept-list' | 'negotiate-role' | 'convince-stay'
  ) => {
    if (!career) {
      return {
        success: false,
        messageEn: 'No active career.',
        messageFa: 'کریر فعالی وجود ندارد.',
      };
    }
    const res = resolvePlayerTransferRequest(career, requestId, action);
    setCareer(res.state);
    return {
      success: res.success,
      messageEn: res.messageEn,
      messageFa: res.messageFa,
    };
  };

  const handleMarkNotificationsRead = (id?: string) => {
    setCareer((prev) => (prev ? markNotificationsRead(prev, id) : prev));
  };

  const handleExtendManagerContract = () => {
    if (!career) {
      return {
        success: false,
        messageEn: 'No active career.',
        messageFa: 'کریر فعالی وجود ندارد.',
      };
    }
    const res = extendManagerContract(career);
    if (res.success) setCareer(res.state);
    return {
      success: res.success,
      messageEn: res.messageEn,
      messageFa: res.messageFa,
    };
  };

  const handleAcceptManagerOffer = (offerId: string): { error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = acceptManagerJobOffer(career, offerId);
    if (!res.error) {
      setCareer(res.state);
      setActiveTab('dashboard');
      setShowSeasonEnd(false);
    }
    return { error: res.error };
  };

  const handleNegotiateManagerOffer = (
    offerId: string,
    desiredSalary: number,
    desiredYears: number
  ) => {
    if (!career) {
      return {
        accepted: false,
        messageEn: 'No active career.',
        messageFa: 'کریر فعالی وجود ندارد.',
      };
    }
    const res = negotiateManagerJobOffer(career, offerId, desiredSalary, desiredYears);
    setCareer(res.state);
    return {
      accepted: res.accepted,
      messageEn: res.messageEn,
      messageFa: res.messageFa,
    };
  };

  const handleRejectManagerOffer = (offerId: string) => {
    setCareer((prev) => (prev ? rejectManagerJobOffer(prev, offerId) : prev));
  };

  const handleUpdateAutomationPrefs = (patch: {
    autoLineupEnabled?: boolean;
    squadRotationEnabled?: boolean;
    autoSubMinorInjuries?: boolean;
  }) => {
    setCareer((prev) => (prev ? applySquadManagementPreferences(prev, patch) : prev));
  };

  const handleUpdateTacticalSetup = (
    venue: 'home' | 'away',
    patch: Partial<{
      style: TacticalStyle;
      mentality: Mentality;
      formation: FormationId;
      defensiveLine: DefensiveLineLevel;
      pressingIntensity: PressingIntensityLevel;
      passingStyle: PassingStyleOption;
      teamWidth: TeamWidthOption;
    }>
  ) => {
    setCareer((prev) => (prev ? updateClubTacticalSetup(prev, venue, patch) : prev));
  };

  const handleUpdateSlotInstruction = (
    venue: 'home' | 'away',
    slotIdx: number,
    instruction: PlayerInstruction
  ) => {
    setCareer((prev) => (prev ? updateSlotInstruction(prev, venue, slotIdx, instruction) : prev));
  };

  const handleSetTrainingIntensity = (intensity: TrainingIntensity) => {
    setCareer((prev) => (prev ? setClubTrainingIntensity(prev, intensity) : prev));
  };

  const handleRunTacticalTraining = (): { gain?: number; error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = runTacticalTrainingSession(career);
    if (!res.error) setCareer(res.state);
    return { gain: res.gain, error: res.error };
  };

  const handleSetRehabPlan = (playerId: string, plan: RehabPlan): string | undefined => {
    if (!career) return 'No active career.';
    const res = setPlayerRehabPlan(career, playerId, plan);
    if (!res.error) setCareer(res.state);
    return res.error;
  };

  const handleSetCaptain = (playerId: string) => {
    setCareer((prev) => (prev ? setTeamCaptain(prev, playerId) : prev));
  };

  const applyRelResult = (res: RelationshipActionResult): RelationshipActionResult => {
    if (!res.error) setCareer(res.state);
    return res;
  };

  const handleTalkToPlayerInPair = (
    targetId: string,
    partnerId: string,
    tone: 'encourage' | 'advice' | 'firm'
  ): RelationshipActionResult => {
    if (!career) {
      return { state: {} as CareerState, success: false, messageEn: 'No active career.', messageFa: 'کریر فعالی نیست.', error: 'No active career.' };
    }
    return applyRelResult(talkToPlayerInPair(career, targetId, partnerId, tone));
  };

  const handleArrangePairMeeting = (
    playerAId: string,
    playerBId: string,
    approach: 'mediate' | 'clear-air' | 'compromise'
  ): RelationshipActionResult => {
    if (!career) {
      return { state: {} as CareerState, success: false, messageEn: 'No active career.', messageFa: 'کریر فعالی نیست.', error: 'No active career.' };
    }
    return applyRelResult(arrangePairMeeting(career, playerAId, playerBId, approach));
  };

  const handleOrganizeTeamBuilding = (activityId: TeamBuildingActivityId): RelationshipActionResult => {
    if (!career) {
      return { state: {} as CareerState, success: false, messageEn: 'No active career.', messageFa: 'کریر فعالی نیست.', error: 'No active career.' };
    }
    return applyRelResult(organizeTeamBuilding(career, activityId));
  };

  const handleAssignPairTraining = (
    playerAId: string,
    playerBId: string
  ): RelationshipActionResult => {
    if (!career) {
      return { state: {} as CareerState, success: false, messageEn: 'No active career.', messageFa: 'کریر فعالی نیست.', error: 'No active career.' };
    }
    return applyRelResult(assignPairTraining(career, playerAId, playerBId));
  };

  const handleRequestLeadershipIntervention = (
    playerAId: string,
    playerBId: string,
    leaderId?: string
  ): RelationshipActionResult => {
    if (!career) {
      return { state: {} as CareerState, success: false, messageEn: 'No active career.', messageFa: 'کریر فعالی نیست.', error: 'No active career.' };
    }
    return applyRelResult(requestLeadershipIntervention(career, playerAId, playerBId, leaderId));
  };

  const handleResolveRelationshipEvent = (
    eventId: string,
    choiceId: string
  ): RelationshipActionResult => {
    if (!career) {
      return { state: {} as CareerState, success: false, messageEn: 'No active career.', messageFa: 'کریر فعالی نیست.', error: 'No active career.' };
    }
    return applyRelResult(resolveRelationshipEventChoice(career, eventId, choiceId));
  };

  const handleSupportInjuredPlayer = (playerId: string): RelationshipActionResult => {
    if (!career) {
      return { state: {} as CareerState, success: false, messageEn: 'No active career.', messageFa: 'کریر فعالی نیست.', error: 'No active career.' };
    }
    return applyRelResult(sendTeammateSupport(career, playerId));
  };

  const handleUpgradeTraining = (): string | undefined => {
    if (!career) return 'No active career.';
    const res = upgradeTrainingFacility(career);
    if (!res.error) setCareer(res.state);
    return res.error;
  };

  const handleUpgradeAcademy = (kind: 'facility' | 'coach'): string | undefined => {
    if (!career) return 'No active career.';
    const res = upgradeYouthAcademy(career, kind);
    if (!res.error) setCareer(res.state);
    return res.error;
  };

  const handleScoutYouth = (region: ScoutingRegion): { foundCount?: number; error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = scoutYouthRegion(career, region);
    if (!res.error) setCareer(res.state);
    return { foundCount: res.found?.length, error: res.error };
  };

  const handlePromoteYouth = (prospectId: string): { playerName?: string; error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = promoteYouthProspect(career, prospectId);
    if (!res.error) setCareer(res.state);
    return { playerName: res.promoted?.name, error: res.error };
  };

  const handleStartNewSeason = () => {
    setCareer((prev) => (prev ? advanceToNewSeason(prev) : prev));
    setShowSeasonEnd(false);
    setActiveTab('dashboard');
  };

  const handleResetCareer = () => {
    clearSavedCareer();
    setSavedCareer(null);
    setCareer(null);
    setInLiveMatch(false);
    setShowSeasonEnd(false);
    closeSettingsModal();
  };

  const handleUpgradeStadium = (): string | undefined => {
    if (!career) return 'No active career.';
    const res = upgradeStadium(career);
    if (!res.error) setCareer(res.state);
    return res.error;
  };

  const handleSetTicketTier = (tier: TicketPriceTier) => {
    setCareer((prev) => (prev ? setTicketPriceTier(prev, tier) : prev));
  };

  const handleHostEvent = (eventId: string): { netProfit?: number; error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = hostStadiumEvent(career, eventId);
    if (!res.error) setCareer(res.state);
    return { netProfit: res.netProfit, error: res.error };
  };

  const handleNegotiateSponsor = (
    sponsorId: SponsorId,
    seasons: 1 | 2 | 3
  ): { netBonus?: number; error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = selectClubSponsor(career, sponsorId, seasons);
    if (!res.error) setCareer(res.state);
    return { netBonus: res.netBonus, error: res.error };
  };

  const handleUpgradeCommercial = (kind: 'merch' | 'hospitality'): string | undefined => {
    if (!career) return 'No active career.';
    const res = upgradeCommercialFacility(career, kind);
    if (!res.error) setCareer(res.state);
    return res.error;
  };

  const handleInductHallOfFame = (
    playerId: string,
    retireAlso = false
  ): { playerName?: string; reassignedNote?: string; error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = inductPlayerToHallOfFame(career, playerId, retireAlso);
    if (!res.error) setCareer(res.state);
    return {
      playerName: res.entry?.playerName,
      reassignedNote: res.reassignedNote,
      error: res.error,
    };
  };

  const handleRetireShirtNumber = (
    hofEntryId: string
  ): { retiredNumber?: number; reassignedNote?: string; error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = retireShirtNumber(career, hofEntryId);
    if (!res.error) setCareer(res.state);
    return {
      retiredNumber: res.retiredNumber,
      reassignedNote: res.reassignedNote,
      error: res.error,
    };
  };

  const handleToggleDesignatedPlayer = (playerId: string): string | undefined => {
    if (!career) return 'No active career.';
    const res = toggleClubDesignatedPlayer(career, playerId);
    if (!res.error) setCareer(res.state);
    return res.error;
  };

  // Stock Market & Club Ownership handlers
  const handleBuyShares = (clubId: string, pct: number): string | undefined => {
    if (!career) return 'No active career.';
    const res = buyClubShares(career, clubId, pct);
    if (!res.error) setCareer(res.state);
    return res.error;
  };

  const handleSellShares = (clubId: string, pct: number): string | undefined => {
    if (!career) return 'No active career.';
    const res = sellClubShares(career, clubId, pct);
    if (!res.error) setCareer(res.state);
    return res.error;
  };

  const handleInitiateTakeover = (clubId: string, targetPct?: number): { error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = initiateTakeoverNegotiation(career, clubId, targetPct);
    if (!res.error) setCareer(res.state);
    return { error: res.error };
  };

  const handleSubmitTakeoverOffer = (
    takeoverId: string,
    offerAmount: number
  ): { error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = submitTakeoverOffer(career, takeoverId, offerAmount);
    if (!res.error) setCareer(res.state);
    return { error: res.error };
  };

  const handleConfirmTakeover = (takeoverId: string): string | undefined => {
    if (!career) return 'No active career.';
    const res = confirmTakeoverDeal(career, takeoverId);
    if (!res.error) setCareer(res.state);
    return res.error;
  };

  const handleWithdrawTakeover = (takeoverId: string) => {
    setCareer((prev) => (prev ? withdrawTakeoverNegotiation(prev, takeoverId) : prev));
  };

  const handleAppointOwnedCoach = (clubId: string, candidateIndex: number): { error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = appointOwnedClubManager(career, clubId, candidateIndex);
    if (!res.error) setCareer(res.state);
    return { error: res.error };
  };

  const handleToggleOwnedCoachRole = (
    clubId: string,
    actAsHeadCoach: boolean
  ): { error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = toggleOwnerCoachRole(career, clubId, actAsHeadCoach);
    if (!res.error) setCareer(res.state);
    return { error: res.error };
  };

  const handleDismissOwnedCoach = (clubId: string): { error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = dismissOwnedClubManager(career, clubId);
    if (!res.error) setCareer(res.state);
    return { error: res.error };
  };

  const handleHireClubDirector = (
    clubId: string,
    role: ClubDirectorRole,
    candidateIndex: number
  ): { error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = hireClubDirector(career, clubId, role, candidateIndex);
    if (!res.error) setCareer(res.state);
    return { error: res.error };
  };

  const handleDismissClubDirector = (
    clubId: string,
    role: ClubDirectorRole
  ): { error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = dismissClubDirector(career, clubId, role);
    if (!res.error) setCareer(res.state);
    return { error: res.error };
  };

  const handleSetOwnedStrategy = (
    clubId: string,
    direction: ClubStrategicDirection,
    approvedPct: number
  ): { error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = setOwnedClubDirectionAndBudget(career, clubId, direction, approvedPct);
    if (!res.error) setCareer(res.state);
    return { error: res.error };
  };

  const handleInjectOwnedCapital = (clubId: string, amount: number): { error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = injectPersonalCapitalToOwnedClub(career, clubId, amount);
    if (!res.error) setCareer(res.state);
    return { error: res.error };
  };

  const handleRepayOwnedDebt = (clubId: string, amount: number): { error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = repayOwnedClubDebt(career, clubId, amount);
    if (!res.error) setCareer(res.state);
    return { error: res.error };
  };

  const handleInvestOwnedInfra = (
    clubId: string,
    kind: 'stadium' | 'training' | 'academy'
  ): { error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = investOwnedClubInfrastructure(career, clubId, kind);
    if (!res.error) setCareer(res.state);
    return { error: res.error };
  };

  const handleApproveOwnedSponsor = (clubId: string, packageId: string): { error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = approveOwnedClubSponsor(career, clubId, packageId);
    if (!res.error) setCareer(res.state);
    return { error: res.error };
  };

  // National Team handlers
  const handleAcceptNtOffer = (offerId: string): { error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = acceptNationalTeamOffer(career, offerId);
    if (!res.error) setCareer(res.state);
    return { error: res.error };
  };

  const handleNegotiateNtOffer = (
    offerId: string,
    salary: number,
    contractYears?: number
  ): { error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = negotiateNationalTeamOffer(career, offerId, salary, contractYears);
    if (!res.error) setCareer(res.state);
    return { error: res.error };
  };

  const handleRejectNtOffer = (offerId: string) => {
    setCareer((prev) => (prev ? rejectNationalTeamOffer(prev, offerId) : prev));
  };

  const handleResignNt = () => {
    setCareer((prev) => (prev ? resignNationalTeam(prev) : prev));
  };

  const handleCallUpNtPlayer = (playerId: string): { error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = callUpPlayerToNationalSquad(career, playerId);
    if (!res.error) setCareer(res.state);
    return { error: res.error };
  };

  const handleRemoveNtPlayer = (playerId: string): { error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = removePlayerFromNationalSquad(career, playerId);
    if (!res.error) setCareer(res.state);
    return { error: res.error };
  };

  const handleSwapNtPlayers = (indexA: number, indexB: number) => {
    setCareer((prev) => (prev ? swapNationalSquadPlayers(prev, indexA, indexB) : prev));
  };

  const handleUpdateNtTactics = (
    formation: FormationId,
    mentality: Mentality,
    style: TacticalStyle
  ) => {
    setCareer((prev) =>
      prev ? updateNationalTeamTactics(prev, formation, mentality, style) : prev
    );
  };

  const handleRunNtCamp = (): { error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = runNationalTeamTrainingCamp(career);
    if (!res.error) setCareer(res.state);
    return { error: res.error };
  };

  const handleScheduleNtFriendly = (opponentCode: string): { error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = scheduleNationalTeamFriendly(career, opponentCode);
    if (!res.error) setCareer(res.state);
    return { error: res.error };
  };

  if (needsLanguagePick) {
    return (
      <LanguageProvider lang={language} onChangeLang={handleChangeLanguage}>
        <div className="min-h-dvh bg-neutral-200 dark:bg-black">
          <LanguagePickerModal onSelectLanguage={handleSelectInitialLanguage} />
        </div>
      </LanguageProvider>
    );
  }

  if (!career) {
    const savedSummary = savedCareer
      ? {
          clubName: savedCareer.clubs[savedCareer.userClubId]?.name ?? 'Saved Club',
          shortName: savedCareer.clubs[savedCareer.userClubId]?.shortName ?? 'SAV',
          leagueName: translateLeagueName(
            savedCareer.leagueId,
            getLeagueDef(savedCareer.leagueId).name,
            language
          ),
          season: savedCareer.season,
          matchday: Math.min(18, savedCareer.matchday),
        }
      : undefined;

    return (
      <LanguageProvider lang={language} onChangeLang={handleChangeLanguage}>
        <div className="min-h-dvh bg-neutral-200 dark:bg-black">
          <CareerSetup
            hasSavedCareer={Boolean(savedCareer)}
            savedClubSummary={savedSummary}
            theme={theme}
            onToggleTheme={toggleTheme}
            onContinueCareer={handleContinueCareer}
            onStartCareer={handleStartCareer}
          />
        </div>
      </LanguageProvider>
    );
  }

  const userClub = career.clubs[career.userClubId];
  const nextFixture = career.fixtures.find(
    (f) =>
      !f.played &&
      f.matchday === career.matchday &&
      (f.homeClubId === userClub.id || f.awayClubId === userClub.id)
  );
  const nextMatchRivalry = nextFixture
    ? findRivalry(career.rivalries ?? [], nextFixture.homeClubId, nextFixture.awayClubId)
    : null;
  const nextPlayableIntlMatch = getNextPlayableUserInternationalMatch(career);
  const userRelEffects = getPairwiseMatchEffects(userClub, career.dressingRoom);
  const userChemBoost = userRelEffects.chemistryMod;

  // Build active LiveMatchView props (domestic, continental, MLS playoffs, domestic cup, or national team)
  let intlMatchProps: ReturnType<typeof buildInternationalMatchSimContext> = null;
  if (inLiveMatch && liveMatchTarget.kind === 'international' && career.internationalCompetitions) {
    for (const ed of Object.values(career.internationalCompetitions.editions)) {
      const m = ed.matches.find((item) => item.id === liveMatchTarget.matchId);
      if (m) {
        intlMatchProps = buildInternationalMatchSimContext(
          m,
          ed.matches,
          career.clubs,
          career.rivalries ?? [],
          userClub.id,
          career.autoSubMinorInjuries ?? true
        );
        break;
      }
    }
  }

  let specialMatchProps: {
    fixture: Fixture;
    homeClub: Club;
    awayClub: Club;
    simUserClubId: string;
    isClubMatch: boolean;
    mustHaveWinner: boolean;
    competitionContext: NonNullable<LiveMatchState['competitionContext']>;
    rivalry: ReturnType<typeof findRivalry>;
  } | null = null;

  if (inLiveMatch && liveMatchTarget.kind === 'mls-playoff' && career.mlsPlayoffs) {
    const m = career.mlsPlayoffs.matches.find((item) => item.id === liveMatchTarget.matchId);
    const homeClub = m ? career.clubs[m.homeClubId] : undefined;
    const awayClub = m ? career.clubs[m.awayClubId] : undefined;
    if (m && homeClub && awayClub) {
      const stage =
        m.stage === 'mls-cup-final'
          ? 'final'
          : m.stage === 'conference-finals'
            ? 'semi-finals'
            : 'quarter-finals';
      specialMatchProps = {
        fixture: {
          id: m.id,
          matchday: 19,
          homeClubId: homeClub.id,
          awayClubId: awayClub.id,
          played: false,
          homeGoals: 0,
          awayGoals: 0,
          homeShots: 0,
          awayShots: 0,
          homeOnTarget: 0,
          awayOnTarget: 0,
          homePossession: 50,
          events: [],
        },
        homeClub,
        awayClub,
        simUserClubId: userClub.id,
        isClubMatch: true,
        mustHaveWinner: true,
        competitionContext: {
          competitionId: 'ucl',
          competitionNameEn: 'MLS Cup Playoffs',
          competitionNameFa: 'پلی‌آف جام MLS',
          shortCode: 'MLS CUP',
          accentColor: '#f97316',
          stage,
          isFinal: m.stage === 'mls-cup-final',
          matchId: m.id,
        },
        rivalry: findRivalry(career.rivalries ?? [], homeClub.id, awayClub.id),
      };
    }
  } else if (inLiveMatch && liveMatchTarget.kind === 'domestic-cup') {
    const ed = career.domesticCups?.[career.leagueId];
    const m = ed?.matches.find((item) => item.id === liveMatchTarget.matchId);
    const homeClub = m ? career.clubs[m.homeClubId] : undefined;
    const awayClub = m ? career.clubs[m.awayClubId] : undefined;
    if (ed && m && homeClub && awayClub) {
      const stage =
        m.stage === 'final' ? 'final' : m.stage === 'semi-finals' ? 'semi-finals' : 'quarter-finals';
      specialMatchProps = {
        fixture: {
          id: m.id,
          matchday: m.scheduledMatchday,
          homeClubId: homeClub.id,
          awayClubId: awayClub.id,
          played: false,
          homeGoals: 0,
          awayGoals: 0,
          homeShots: 0,
          awayShots: 0,
          homeOnTarget: 0,
          awayOnTarget: 0,
          homePossession: 50,
          events: [],
        },
        homeClub,
        awayClub,
        simUserClubId: userClub.id,
        isClubMatch: true,
        mustHaveWinner: true,
        competitionContext: {
          competitionId: 'ucl',
          competitionNameEn: ed.cupNameEn,
          competitionNameFa: ed.cupNameFa,
          shortCode:
            career.leagueId === 'persian-gulf-pro-league'
              ? 'HAZFI'
              : career.leagueId === 'mls'
                ? 'USOC'
                : 'CUP',
          accentColor: '#10b981',
          stage,
          isFinal: m.stage === 'final',
          matchId: m.id,
        },
        rivalry: findRivalry(career.rivalries ?? [], homeClub.id, awayClub.id),
      };
    }
  } else if (inLiveMatch && liveMatchTarget.kind === 'national-team') {
    const ntCtx = buildNationalTeamMatchSimContext(career, liveMatchTarget.matchId);
    if (ntCtx) {
      const stage =
        ntCtx.match.stage === 'final'
          ? 'final'
          : ntCtx.match.stage === 'semi-finals'
            ? 'semi-finals'
            : ntCtx.match.stage === 'quarter-finals'
              ? 'quarter-finals'
              : 'league-phase';
      specialMatchProps = {
        fixture: ntCtx.fixture,
        homeClub: ntCtx.homeClub,
        awayClub: ntCtx.awayClub,
        simUserClubId: ntCtx.userNationClubId,
        isClubMatch: false,
        mustHaveWinner: Boolean(ntCtx.match.mustHaveWinner),
        competitionContext: {
          competitionId: 'ucl',
          competitionNameEn: ntCtx.match.competitionNameEn,
          competitionNameFa: ntCtx.match.competitionNameFa,
          shortCode: ntCtx.match.competitionId.toUpperCase().slice(0, 6),
          accentColor: '#0ea5e9',
          stage,
          isFinal: ntCtx.match.stage === 'final',
          matchId: ntCtx.match.id,
        },
        rivalry: null,
      };
    }
  }

  return (
    <LanguageProvider lang={language} onChangeLang={handleChangeLanguage}>
      <div className="min-h-dvh bg-neutral-200 dark:bg-black">
        <div className="min-h-dvh w-full max-w-lg mx-auto bg-neutral-50 text-neutral-950 dark:bg-neutral-950 dark:text-white pb-22 flex flex-col">
          {/* Compact Header: Club Identity + Notifications & Settings */}
          <header className="sticky top-0 z-30 pt-safe border-b border-neutral-200/80 dark:border-neutral-800/80 bg-white/95 dark:bg-neutral-950/92 backdrop-blur-md">
            <div className="px-4 h-13 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <ClubCrest
                  shortName={userClub.shortName}
                  primaryColor={userClub.primaryColor}
                  secondaryColor={userClub.secondaryColor}
                  size="sm"
                />
                <span className="font-display text-lg font-bold tracking-tight truncate whitespace-nowrap">
                  {userClub.name}
                </span>
              </div>

              <div className="flex items-center gap-0.5 shrink-0">
                {inLiveMatch ? (
                  <span className="text-xs font-mono-num font-medium text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                    {liveMatchTarget.kind === 'international' && intlMatchProps?.simContext.competitionContext
                      ? intlMatchProps.simContext.competitionContext.shortCode
                      : specialMatchProps
                        ? specialMatchProps.competitionContext.shortCode
                        : translate(language, 'topbar.mdLive', { md: career.matchday })}
                  </span>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowInboxModal(true)}
                      aria-label={translate(language, 'header.notificationsAria')}
                      className="relative min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800/70 transition-colors cursor-pointer"
                    >
                      <Bell className="w-[19px] h-[19px]" aria-hidden="true" />
                      {totalInboxAlerts > 0 && (
                        <span className="absolute top-2 end-2 min-w-[16px] h-4 px-1 rounded-full bg-orange-500 text-white font-mono-num text-[10px] font-bold flex items-center justify-center leading-none">
                          {totalInboxAlerts > 9 ? '9+' : totalInboxAlerts}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={openSettingsModal}
                      aria-label={translate(language, 'header.settingsAria')}
                      className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800/70 transition-colors cursor-pointer"
                    >
                      <Settings className="w-[19px] h-[19px]" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="px-3.5 pt-4 flex-1">
            <Suspense fallback={<TabSuspenseFallback />}>
              {inLiveMatch && liveMatchTarget.kind === 'international' && intlMatchProps ? (
                <LiveMatchView
                  key={`intl-${liveMatchTarget.matchId}`}
                  fixture={intlMatchProps.fixture}
                  homeClub={intlMatchProps.homeClub}
                  awayClub={intlMatchProps.awayClub}
                  userClubId={userClub.id}
                  standings={currentStandings}
                  rivalry={intlMatchProps.rivalry}
                  homeChemistryBoost={
                    intlMatchProps.homeClub.id === userClub.id ? userChemBoost : 0
                  }
                  awayChemistryBoost={
                    intlMatchProps.awayClub.id === userClub.id ? userChemBoost : 0
                  }
                  homePassingCoordBonus={
                    intlMatchProps.homeClub.id === userClub.id ? userRelEffects.passingCoordBonus : 0
                  }
                  awayPassingCoordBonus={
                    intlMatchProps.awayClub.id === userClub.id ? userRelEffects.passingCoordBonus : 0
                  }
                  homeDisciplineRiskMod={
                    intlMatchProps.homeClub.id === userClub.id ? userRelEffects.disciplineRiskMod : 0
                  }
                  awayDisciplineRiskMod={
                    intlMatchProps.awayClub.id === userClub.id ? userRelEffects.disciplineRiskMod : 0
                  }
                  autoSubMinorInjuries={career.autoSubMinorInjuries ?? true}
                  mustHaveWinner={intlMatchProps.simContext.mustHaveWinner}
                  aggregateHomeBase={intlMatchProps.simContext.aggregateHomeBase}
                  aggregateAwayBase={intlMatchProps.simContext.aggregateAwayBase}
                  competitionContext={intlMatchProps.simContext.competitionContext}
                  audioSettings={audioSettings}
                  maxCommentaryRows={perfBudget.maxLiveCommentaryRows}
                  onFinishMatchday={handleFinishMatchday}
                />
              ) : inLiveMatch && specialMatchProps ? (
                <LiveMatchView
                  key={`sp-${specialMatchProps.fixture.id}`}
                  fixture={specialMatchProps.fixture}
                  homeClub={specialMatchProps.homeClub}
                  awayClub={specialMatchProps.awayClub}
                  userClubId={specialMatchProps.simUserClubId}
                  standings={currentStandings}
                  rivalry={specialMatchProps.rivalry}
                  homeChemistryBoost={
                    specialMatchProps.isClubMatch && specialMatchProps.homeClub.id === userClub.id
                      ? userChemBoost
                      : 0
                  }
                  awayChemistryBoost={
                    specialMatchProps.isClubMatch && specialMatchProps.awayClub.id === userClub.id
                      ? userChemBoost
                      : 0
                  }
                  homePassingCoordBonus={
                    specialMatchProps.isClubMatch && specialMatchProps.homeClub.id === userClub.id
                      ? userRelEffects.passingCoordBonus
                      : 0
                  }
                  awayPassingCoordBonus={
                    specialMatchProps.isClubMatch && specialMatchProps.awayClub.id === userClub.id
                      ? userRelEffects.passingCoordBonus
                      : 0
                  }
                  homeDisciplineRiskMod={
                    specialMatchProps.isClubMatch && specialMatchProps.homeClub.id === userClub.id
                      ? userRelEffects.disciplineRiskMod
                      : 0
                  }
                  awayDisciplineRiskMod={
                    specialMatchProps.isClubMatch && specialMatchProps.awayClub.id === userClub.id
                      ? userRelEffects.disciplineRiskMod
                      : 0
                  }
                  autoSubMinorInjuries={career.autoSubMinorInjuries ?? true}
                  mustHaveWinner={specialMatchProps.mustHaveWinner}
                  competitionContext={specialMatchProps.competitionContext}
                  audioSettings={audioSettings}
                  maxCommentaryRows={perfBudget.maxLiveCommentaryRows}
                  onFinishMatchday={handleFinishMatchday}
                />
              ) : inLiveMatch && nextFixture ? (
                <LiveMatchView
                  key={`dom-${nextFixture.id}`}
                  fixture={nextFixture}
                  homeClub={career.clubs[nextFixture.homeClubId]}
                  awayClub={career.clubs[nextFixture.awayClubId]}
                  userClubId={userClub.id}
                  standings={currentStandings}
                  rivalry={nextMatchRivalry}
                  homeChemistryBoost={nextFixture.homeClubId === userClub.id ? userChemBoost : 0}
                  awayChemistryBoost={nextFixture.awayClubId === userClub.id ? userChemBoost : 0}
                  homePassingCoordBonus={
                    nextFixture.homeClubId === userClub.id ? userRelEffects.passingCoordBonus : 0
                  }
                  awayPassingCoordBonus={
                    nextFixture.awayClubId === userClub.id ? userRelEffects.passingCoordBonus : 0
                  }
                  homeDisciplineRiskMod={
                    nextFixture.homeClubId === userClub.id ? userRelEffects.disciplineRiskMod : 0
                  }
                  awayDisciplineRiskMod={
                    nextFixture.awayClubId === userClub.id ? userRelEffects.disciplineRiskMod : 0
                  }
                  autoSubMinorInjuries={career.autoSubMinorInjuries ?? true}
                  audioSettings={audioSettings}
                  maxCommentaryRows={perfBudget.maxLiveCommentaryRows}
                  onFinishMatchday={handleFinishMatchday}
                />
              ) : showSeasonEnd && career.seasonComplete ? (
                <SeasonEndView
                  career={career}
                  onStartNewSeason={handleStartNewSeason}
                  onBackToDashboard={() => handleNavigate('league', 'table')}
                  onOpenAwards={() => handleNavigate('league', 'awards')}
                  onPlayPendingIntl={handlePlayInternationalMatch}
                />
              ) : activeTab === 'dashboard' ? (
                <DashboardView
                  career={career}
                  onNavigate={handleNavigate}
                  onPlayNextMatch={handlePlayDomesticMatch}
                  onPlayInternationalMatch={handlePlayInternationalMatch}
                  onPlayMlsPlayoffMatch={handlePlayMlsPlayoffMatch}
                  onPlayDomesticCupMatch={handlePlayDomesticCupMatch}
                  onPlayNationalMatch={handlePlayNationalMatch}
                  onOpenSeasonEnd={() => setShowSeasonEnd(true)}
                />
              ) : activeTab === 'tactics' ? (
                <TacticsView
                  club={userClub}
                  season={career.season}
                  matchday={career.matchday}
                  dressingRoom={career.dressingRoom}
                  onUpdateClub={handleUpdateUserClub}
                  onUpdateTacticalSetup={handleUpdateTacticalSetup}
                  onUpdateSlotInstruction={handleUpdateSlotInstruction}
                  onSetTrainingIntensity={handleSetTrainingIntensity}
                  onRunTacticalTraining={handleRunTacticalTraining}
                  onSetRehabPlan={handleSetRehabPlan}
                  onSetCaptain={handleSetCaptain}
                  onTalkToPlayerInPair={handleTalkToPlayerInPair}
                  onArrangePairMeeting={handleArrangePairMeeting}
                  onOrganizeTeamBuilding={handleOrganizeTeamBuilding}
                  onAssignPairTraining={handleAssignPairTraining}
                  onRequestLeadershipIntervention={handleRequestLeadershipIntervention}
                  onResolveRelationshipEvent={handleResolveRelationshipEvent}
                  onSupportInjuredPlayer={handleSupportInjuredPlayer}
                  autoLineupEnabled={Boolean(career.autoLineupEnabled)}
                  squadRotationEnabled={Boolean(career.squadRotationEnabled)}
                  autoSubMinorInjuries={career.autoSubMinorInjuries ?? true}
                  onUpdateAutomationPrefs={handleUpdateAutomationPrefs}
                />
              ) : activeTab === 'league' ? (
                <LeagueHubView
                  career={career}
                  subTab={leagueSubTab}
                  resetSignal={leagueResetTick}
                  onChangeSubTab={setLeagueSubTab}
                  onPlayIntlMatch={handlePlayInternationalMatch}
                  onSimulateIntlMatch={handleSimulateInternationalMatch}
                  onPlayDomesticCupMatch={handlePlayDomesticCupMatch}
                  onPlayMlsPlayoffMatch={handlePlayMlsPlayoffMatch}
                  onPrepareSquad={() => handleNavigate('tactics')}
                />
              ) : activeTab === 'transfers' ? (
                <TransfersView
                  career={career}
                  initialSearchBatchSize={perfBudget.initialSearchBatchSize}
                  searchBatchStep={perfBudget.searchBatchStep}
                  onBuyPlayer={handleBuyPlayer}
                  onSellPlayer={handleSellPlayer}
                  onNegotiateTransfer={handleNegotiateTransfer}
                  onLoanOut={handleLoanOut}
                  onRecallLoan={handleRecallLoan}
                  onExtendLoan={handleExtendLoan}
                  onExerciseBuyOption={handleExerciseBuyOption}
                  onSetAvailability={handleSetAvailability}
                  onToggleShortlist={handleToggleShortlist}
                  onSubmitOutgoingOffer={handleSubmitOutgoingOffer}
                  onRespondOutgoingCounter={handleRespondOutgoingCounter}
                  onRespondIncomingOffer={handleRespondIncomingOffer}
                  onResolvePlayerRequest={handleResolvePlayerRequest}
                  onAcceptManagerOffer={handleAcceptManagerOffer}
                  onNegotiateManagerOffer={handleNegotiateManagerOffer}
                  onRejectManagerOffer={handleRejectManagerOffer}
                  onToggleDesignatedPlayer={handleToggleDesignatedPlayer}
                />
              ) : activeTab === 'stock-market' ? (
                <StockMarketView
                  career={career}
                  onBack={() => handleNavigate('club')}
                  onBuyShares={handleBuyShares}
                  onSellShares={handleSellShares}
                  onInitiateTakeover={handleInitiateTakeover}
                  onSubmitTakeoverOffer={handleSubmitTakeoverOffer}
                  onConfirmTakeover={handleConfirmTakeover}
                  onWithdrawTakeover={handleWithdrawTakeover}
                  onOpenOwnerHub={() => handleNavigate('owner-hub')}
                />
              ) : activeTab === 'owner-hub' ? (
                <ClubOwnerView
                  career={career}
                  onBack={() => handleNavigate('club')}
                  onOpenStockMarket={() => handleNavigate('stock-market')}
                  onAppointCoach={handleAppointOwnedCoach}
                  onToggleCoachRole={handleToggleOwnedCoachRole}
                  onDismissCoach={handleDismissOwnedCoach}
                  onHireDirector={handleHireClubDirector}
                  onDismissDirector={handleDismissClubDirector}
                  onSetStrategy={handleSetOwnedStrategy}
                  onInjectCapital={handleInjectOwnedCapital}
                  onRepayDebt={handleRepayOwnedDebt}
                  onInvestInfra={handleInvestOwnedInfra}
                  onApproveSponsor={handleApproveOwnedSponsor}
                />
              ) : activeTab === 'national-team' ? (
                <NationalTeamView
                  career={career}
                  onBack={() => handleNavigate('club')}
                  onAcceptOffer={handleAcceptNtOffer}
                  onNegotiateOffer={handleNegotiateNtOffer}
                  onRejectOffer={handleRejectNtOffer}
                  onResign={handleResignNt}
                  onCallUpPlayer={handleCallUpNtPlayer}
                  onRemovePlayer={handleRemoveNtPlayer}
                  onSwapPlayers={handleSwapNtPlayers}
                  onUpdateTactics={handleUpdateNtTactics}
                  onRunCamp={handleRunNtCamp}
                  onScheduleFriendly={handleScheduleNtFriendly}
                  onPlayNationalMatch={handlePlayNationalMatch}
                />
              ) : (
                <ClubView
                  career={career}
                  onNavigateTab={handleNavigate}
                  onUpdateManager={handleUpdateManager}
                  onUpgradeStadium={handleUpgradeStadium}
                  onSetTicketTier={handleSetTicketTier}
                  onHostEvent={handleHostEvent}
                  onNegotiateSponsor={handleNegotiateSponsor}
                  onUpgradeCommercial={handleUpgradeCommercial}
                  onInductHallOfFame={handleInductHallOfFame}
                  onRetireShirtNumber={handleRetireShirtNumber}
                  onUpgradeTraining={handleUpgradeTraining}
                  onUpgradeAcademy={handleUpgradeAcademy}
                  onScoutYouth={handleScoutYouth}
                  onPromoteYouth={handlePromoteYouth}
                  onExtendManagerContract={handleExtendManagerContract}
                  onAcceptManagerOffer={handleAcceptManagerOffer}
                  onNegotiateManagerOffer={handleNegotiateManagerOffer}
                  onRejectManagerOffer={handleRejectManagerOffer}
                />
              )}
            </Suspense>
          </main>

          {/* Dedicated 5-Tab Mobile Bottom Bar */}
          {!inLiveMatch && (
            <nav
              aria-label={translate(language, 'nav.mobileAria')}
              className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg z-30 h-[62px] pb-safe bg-white/95 dark:bg-neutral-950/92 backdrop-blur-md border-t border-neutral-200/80 dark:border-neutral-800/80 grid grid-cols-5"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isClubSubRoute =
                  activeTab === 'stock-market' ||
                  activeTab === 'owner-hub' ||
                  activeTab === 'national-team';
                const isActive =
                  !showSeasonEnd &&
                  (activeTab === item.id || (item.id === 'club' && isClubSubRoute));
                const showDot =
                  (item.id === 'transfers' && marketAlertCount > 0) ||
                  (item.id === 'club' && clubOfferCount > 0);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-1 text-[11px] cursor-pointer active:scale-95 transition-colors ${
                      isActive
                        ? 'text-orange-500 font-semibold'
                        : 'text-neutral-400 dark:text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 font-medium'
                    }`}
                  >
                    <div
                      className={`relative w-10 h-7 rounded-full flex items-center justify-center transition-colors ${
                        isActive ? 'bg-orange-500/14 dark:bg-orange-500/20' : ''
                      }`}
                    >
                      <Icon className="w-[19px] h-[19px]" aria-hidden="true" />
                      {showDot && (
                        <span className="absolute top-1 end-1.5 w-1.5 h-1.5 rounded-full bg-orange-500" />
                      )}
                    </div>
                    <span className="truncate max-w-full leading-none">
                      {translate(language, item.labelKey)}
                    </span>
                    <span
                      className={`w-1 h-1 rounded-full transition-opacity ${
                        isActive ? 'bg-orange-500 opacity-100' : 'opacity-0'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </nav>
          )}

          {/* Header Notifications & Alerts Inbox Modal */}
          {showInboxModal && (
            <div
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
              onClick={() => setShowInboxModal(false)}
            >
              <div
                className="w-full max-w-lg max-h-[82dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4 space-y-3 animate-sheet-up"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-neutral-500 dark:text-neutral-400" aria-hidden="true" />
                    <h2 className="font-display text-lg font-bold">
                      {translate(language, 'header.inboxTitle')}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    {(career.notifications ?? []).some((n) => !n.read) && (
                      <button
                        type="button"
                        onClick={() => handleMarkNotificationsRead()}
                        className="text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
                      >
                        {translate(language, 'header.markAllRead')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowInboxModal(false)}
                      className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center cursor-pointer"
                      aria-label="Close"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {pendingMarketItems > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowInboxModal(false);
                      handleNavigate('transfers');
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800/80 text-start text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    {translate(language, 'header.pendingOffersNote', { count: pendingMarketItems })}
                  </button>
                )}

                {clubOfferCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowInboxModal(false);
                      handleNavigate('club');
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800/80 text-start text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    {translate(language, 'header.pendingJobsNote', { count: clubOfferCount })}
                  </button>
                )}

                {(career.notifications ?? []).length === 0 ? (
                  pendingMarketItems === 0 && clubOfferCount === 0 && (
                    <p className="py-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
                      {translate(language, 'header.noNotifications')}
                    </p>
                  )
                ) : (
                  <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                    {(career.notifications ?? []).slice(0, 12).map((note) => (
                      <button
                        key={note.id}
                        type="button"
                        onClick={() => {
                          handleMarkNotificationsRead(note.id);
                          setShowInboxModal(false);
                          if (note.actionTab) {
                            handleNavigate(note.actionTab as NavTab);
                          }
                        }}
                        className={`w-full py-3 text-start space-y-0.5 cursor-pointer ${
                          note.read ? 'opacity-65' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                            {language === 'fa' ? note.titleFa : note.title}
                          </span>
                          <span className="flex items-center gap-1.5 shrink-0">
                            <span className="font-mono-num text-[10px] text-neutral-400">
                              S{note.season} MD{note.matchday}
                            </span>
                            {!note.read && (
                              <span className="w-2 h-2 rounded-full bg-orange-500 shrink-0" />
                            )}
                          </span>
                        </div>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-snug">
                          {language === 'fa' ? note.bodyFa : note.body}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Header Preferences & Settings Modal */}
          {showSettingsModal && (
            <div
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
              onClick={closeSettingsModal}
            >
              <div
                className="w-full max-w-lg max-h-[85dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4 space-y-3 animate-sheet-up"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {settingsSubView === 'audio' ? (
                      <button
                        type="button"
                        onClick={() => setSettingsSubView('main')}
                        className="min-h-[36px] px-2 -ms-1 rounded-xl text-xs font-semibold text-orange-600 dark:text-orange-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <ArrowLeft
                          className={`w-4 h-4 ${language === 'fa' ? 'rotate-180' : ''}`}
                          aria-hidden="true"
                        />
                        <span>{translate(language, 'club.groupPreferences')}</span>
                      </button>
                    ) : (
                      <Settings className="w-4 h-4 text-neutral-500 dark:text-neutral-400 shrink-0" aria-hidden="true" />
                    )}
                    <h2 className="font-display text-lg font-bold truncate">
                      {settingsSubView === 'audio'
                        ? translate(language, 'club.secAudio')
                        : translate(language, 'club.groupPreferences')}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={closeSettingsModal}
                    className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center cursor-pointer shrink-0"
                    aria-label="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {settingsSubView === 'audio' ? (
                  <Suspense
                    fallback={
                      <div className="h-56 rounded-2xl bg-neutral-100 dark:bg-neutral-800 animate-pulse" />
                    }
                  >
                    <AudioSettingsPanel
                      settings={audioSettings}
                      onChange={handleUpdateAudioSettings}
                      onTestSound={() => stadiumAudio.playPreviewStadiumAtmosphere(audioSettings)}
                    />
                  </Suspense>
                ) : (
                  <div className="divide-y divide-neutral-100 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => handleChangeLanguage(language === 'fa' ? 'en' : 'fa')}
                      aria-label={translate(language, 'lang.switchAria')}
                      className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between text-sm font-medium hover:bg-neutral-50 dark:hover:bg-neutral-800/50 active:bg-neutral-100 dark:active:bg-neutral-800 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-3">
                        <Globe className="w-4 h-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
                        <span>{translate(language, 'lang.label')}</span>
                      </span>
                      <span className="text-xs font-semibold text-orange-600 dark:text-orange-400">
                        {language === 'fa' ? 'فارسی' : 'English'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={toggleTheme}
                      aria-label={
                        theme === 'dark'
                          ? translate(language, 'theme.switchLight')
                          : translate(language, 'theme.switchDark')
                      }
                      className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between text-sm font-medium hover:bg-neutral-50 dark:hover:bg-neutral-800/50 active:bg-neutral-100 dark:active:bg-neutral-800 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-3">
                        {theme === 'dark' ? (
                          <Sun className="w-4 h-4 text-amber-500" aria-hidden="true" />
                        ) : (
                          <Moon className="w-4 h-4 text-neutral-600" aria-hidden="true" />
                        )}
                        <span>{translate(language, 'theme.appearance')}</span>
                      </span>
                      <span className="text-xs font-semibold text-orange-600 dark:text-orange-400">
                        {theme === 'dark'
                          ? translate(language, 'theme.dark')
                          : translate(language, 'theme.light')}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSettingsSubView('audio')}
                      className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between text-sm font-medium hover:bg-neutral-50 dark:hover:bg-neutral-800/50 active:bg-neutral-100 dark:active:bg-neutral-800 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-3 min-w-0">
                        {audioSettings.muted ? (
                          <VolumeX className="w-4 h-4 text-rose-500 shrink-0" aria-hidden="true" />
                        ) : (
                          <Volume2
                            className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <span>{translate(language, 'club.secAudio')}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 shrink-0">
                        <span className="text-xs font-semibold text-orange-600 dark:text-orange-400 font-mono-num">
                          {audioSettings.muted
                            ? translate(language, 'club.audioMuted')
                            : translate(language, 'club.audioCrowd', { pct: audioSettings.crowd })}
                        </span>
                        <ChevronRight
                          className={`w-4 h-4 text-neutral-400 shrink-0 ${
                            language === 'fa' ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </span>
                    </button>

                    {!confirmCareerReset ? (
                      <button
                        type="button"
                        onClick={() => setConfirmCareerReset(true)}
                        className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50/60 dark:hover:bg-rose-950/20 active:bg-rose-50 dark:active:bg-rose-950/30 cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-3">
                          <RotateCcw className="w-4 h-4" aria-hidden="true" />
                          <span>{translate(language, 'club.startNewCareer')}</span>
                        </span>
                        <span className="text-xs opacity-80">
                          {translate(language, 'club.resetSave')}
                        </span>
                      </button>
                    ) : (
                      <div className="p-4 space-y-3 bg-rose-50/60 dark:bg-rose-950/25">
                        <p className="text-xs text-rose-900 dark:text-rose-200 font-medium">
                          {translate(language, 'club.resetConfirmText', { club: userClub.name })}
                        </p>
                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => setConfirmCareerReset(false)}
                            className="min-h-[44px] rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-semibold cursor-pointer"
                          >
                            {translate(language, 'club.keepPlaying')}
                          </button>
                          <button
                            type="button"
                            onClick={handleResetCareer}
                            className="min-h-[44px] rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                          >
                            {translate(language, 'club.confirmReset')}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </LanguageProvider>
  );
}
