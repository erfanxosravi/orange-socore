import { createInitialGlobalAwardsState, ensurePlayerAchievements } from './awardsEngine';
import { buildInitialClubReputations } from './clubGrowth';
import { buildInitialClubHistories } from './clubHistory';
import { createInitialClubManagement } from './clubOps';
import {
  DEFAULT_MATCH_SPEED_SETTINGS,
  normalizeMatchSpeedSettings,
} from './commentarySync';
import { LEAGUES, buildAllClubs, buildInitialAbroadPlayers, getClubsForLeague } from './data';
import { buildInitialFanStates, buildInitialRivalries } from './fansAndRivals';
import { deduplicateSquadPlayers } from './formations';
import { assignAvailableShirtNumber, assignSquadShirtNumbers, buildInitialHallOfFameAndRetired } from './hallOfFame';
import { buildDressingRoom, ensurePlayerCondition } from './injuriesAndMorale';
import {
  INTERNATIONAL_COMPETITIONS,
  computeCompetitionGroups,
  createInitialInternationalCompetitions,
} from './internationalCompetitions';
import { ensureManagerContract, ensureManagerProfile } from './managerEngine';
import {
  createInitialDomesticCups,
  ensureAllMlsClubsHaveConferencesAndDps,
} from './mlsAndCups';
import { ensurePlayerNationalityProfile } from './nationality';
import {
  createInitialNationalTeamState,
  generateNationalTeamJobOffers,
} from './nationalTeamEngine';
import { ensurePlayerCareerProfile } from './retirement';
import { generateDoubleRoundRobin } from './schedule';
import { createStarterSponsorContract } from './sponsors';
import { DEFAULT_AUDIO_SETTINGS, normalizeAudioSettings } from './stadiumAudioLogic';
import { ensureStockMarketState } from './stockMarketEngine';
import { createDefaultClubTactics } from './tacticsEngine';
import { createInitialYouthAcademy } from './youthAcademy';
import type { AppLanguage, AudioSettings, CareerState, LeagueId, MatchSpeedSettings } from './types';

const CAREER_STORAGE_KEY = 'orange_socor_career_v1';
const THEME_STORAGE_KEY = 'orange_socor_theme_v1';
const AUDIO_STORAGE_KEY = 'orange_socor_audio_v1';
const LANGUAGE_STORAGE_KEY = 'orange_socor_lang_v1';
const SPEED_STORAGE_KEY = 'orange_socor_speed_v1';

export function saveCareer(state: CareerState): void {
  try {
    localStorage.setItem(CAREER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

let pendingCareerState: CareerState | null = null;
let pendingSaveTimeout: number | null = null;
let pendingIdleHandle: number | null = null;

export function clearPendingCareerSave(): void {
  pendingCareerState = null;
  if (typeof window === 'undefined') return;
  if (pendingSaveTimeout !== null) {
    window.clearTimeout(pendingSaveTimeout);
    pendingSaveTimeout = null;
  }
  if (pendingIdleHandle !== null) {
    const win = window as Window & { cancelIdleCallback?: (id: number) => void };
    win.cancelIdleCallback?.(pendingIdleHandle);
    pendingIdleHandle = null;
  }
}

export function flushPendingCareerSave(): void {
  const snapshot = pendingCareerState;
  clearPendingCareerSave();
  if (snapshot) {
    saveCareer(snapshot);
  }
}

export function scheduleSaveCareer(state: CareerState, delayMs = 450): void {
  if (typeof window === 'undefined') {
    saveCareer(state);
    return;
  }
  pendingCareerState = state;
  if (pendingSaveTimeout !== null) {
    window.clearTimeout(pendingSaveTimeout);
    pendingSaveTimeout = null;
  }
  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (pendingIdleHandle !== null) {
    win.cancelIdleCallback?.(pendingIdleHandle);
    pendingIdleHandle = null;
  }

  pendingSaveTimeout = window.setTimeout(() => {
    pendingSaveTimeout = null;
    if (typeof win.requestIdleCallback === 'function') {
      pendingIdleHandle = win.requestIdleCallback(
        () => {
          pendingIdleHandle = null;
          flushPendingCareerSave();
        },
        { timeout: 1200 }
      );
    } else {
      flushPendingCareerSave();
    }
  }, Math.max(80, delayMs));
}

export function registerLifecycleSaveFlush(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }
  const onPageHide = () => flushPendingCareerSave();
  const onVisibilityChange = () => {
    if (document.hidden) flushPendingCareerSave();
  };
  window.addEventListener('pagehide', onPageHide);
  document.addEventListener('visibilitychange', onVisibilityChange);
  return () => {
    window.removeEventListener('pagehide', onPageHide);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}

export function migrateCareerState(parsed: CareerState): CareerState {
  // Backfill any newly added league clubs (e.g. PGPL & MLS) onto older saves
  const allFreshClubs = buildAllClubs();
  for (const [cid, freshClub] of Object.entries(allFreshClubs)) {
    if (!parsed.clubs[cid]) {
      parsed.clubs[cid] = freshClub;
    }
  }
  parsed.clubs = ensureAllMlsClubsHaveConferencesAndDps(parsed.clubs);

  if (!parsed.hallOfFame || !parsed.retiredNumbers) {
    const seeded = buildInitialHallOfFameAndRetired(parsed.clubs);
    parsed.hallOfFame = parsed.hallOfFame ?? seeded.hallOfFame;
    parsed.retiredNumbers = parsed.retiredNumbers ?? seeded.retiredNumbers;
  }

  for (const [clubId, club] of Object.entries(parsed.clubs)) {
    const deduped = deduplicateSquadPlayers(club.squad);
    const normalized = deduped.map((p) => {
      const prepped = ensurePlayerNationalityProfile(
        ensurePlayerCondition(
          ensurePlayerCareerProfile({
            ...p,
            monthsAtClub: typeof p.monthsAtClub === 'number' ? p.monthsAtClub : 1,
            shirtNumber: typeof p.shirtNumber === 'number' ? p.shirtNumber : 0,
            availabilityStatus: p.availabilityStatus ?? 'not-for-sale',
          })
        )
      );
      return {
        ...prepped,
        achievements: ensurePlayerAchievements(prepped),
      };
    });
    club.squad = assignSquadShirtNumbers(normalized, parsed.retiredNumbers[clubId] ?? []);
    if (!club.tactics) {
      club.tactics = createDefaultClubTactics(club);
    }
  }

  if (Array.isArray(parsed.transferMarket)) {
    parsed.transferMarket = parsed.transferMarket.map((t) => ({
      ...t,
      player: ensurePlayerNationalityProfile(ensurePlayerCareerProfile(t.player)),
    }));
  }

  const userClub = parsed.clubs[parsed.userClubId];
  if (!parsed.clubManagement && userClub) {
    parsed.clubManagement = createInitialClubManagement(userClub);
  } else if (parsed.clubManagement && !parsed.clubManagement.activeSponsor && userClub) {
    const starter = createStarterSponsorContract(userClub);
    parsed.clubManagement.sponsorId = starter.sponsorId;
    parsed.clubManagement.activeSponsor = starter;
  }

  if (typeof parsed.trophiesWon !== 'number') {
    parsed.trophiesWon = (parsed.history ?? []).filter((h) => h.finalRank === 1).length;
  }

  if (!Array.isArray(parsed.retirementNotifications)) {
    parsed.retirementNotifications = [];
  }
  if (!Array.isArray(parsed.retiredPlayers)) {
    parsed.retiredPlayers = [];
  }

  // Migrate all 10 major systems seamlessly for existing save files
  if (!parsed.clubHistories) {
    parsed.clubHistories = buildInitialClubHistories(parsed.clubs, parsed.hallOfFame);
  }
  if (!parsed.fans) {
    parsed.fans = buildInitialFanStates(parsed.clubs);
  }
  if (!Array.isArray(parsed.rivalries)) {
    parsed.rivalries = buildInitialRivalries(parsed.clubs);
  }
  if (!Array.isArray(parsed.activeLoans)) {
    parsed.activeLoans = [];
  }
  if (!Array.isArray(parsed.loanHistory)) {
    parsed.loanHistory = [];
  }
  parsed.activeLoans = parsed.activeLoans.map((deal) => {
    const pid = deal.playerId ?? deal.player.id;
    const duration = Math.max(1, deal.durationSeasons ?? deal.seasonsRemaining ?? 1);
    const startedSeason = deal.startedSeason ?? parsed.season ?? 1;
    const startMatchday = deal.startMatchday ?? 1;
    const endSeason = deal.endSeason ?? startedSeason + duration - 1;
    const endMatchday = deal.endMatchday ?? 18;
    const originalContractYears = Math.max(
      2,
      deal.originalContractYears ?? deal.player.contractYears ?? 3
    );

    const loanInfo = {
      loanId: deal.id,
      parentClubId: deal.fromClubId,
      parentClubName: deal.fromClubName,
      loanClubId: deal.toClubId,
      loanClubName: deal.toClubName,
      startSeason: startedSeason,
      startMatchday,
      endSeason,
      endMatchday,
      durationSeasons: duration,
      originalContractYears,
    };

    const toClub = parsed.clubs[deal.toClubId];
    const fromClub = parsed.clubs[deal.fromClubId];

    // Prevent duplicate registration if player somehow remained in fromClub
    if (fromClub && toClub) {
      fromClub.squad = fromClub.squad.filter((p) => p.id !== pid);
    }

    // Heal old saves where loanOutSquadPlayer left the player out of destination club's squad
    let syncedPlayer = deal.player;
    if (toClub) {
      const existingIdx = toClub.squad.findIndex((p) => p.id === pid);
      if (existingIdx >= 0) {
        const liveWithLoan = {
          ...toClub.squad[existingIdx],
          loanInfo: toClub.squad[existingIdx].loanInfo ?? loanInfo,
        };
        toClub.squad[existingIdx] = liveWithLoan;
        syncedPlayer = liveWithLoan;
      } else {
        const retired = parsed.retiredNumbers?.[toClub.id] ?? [];
        const assignedNo = assignAvailableShirtNumber(
          toClub.squad.map((p) => p.shirtNumber),
          retired,
          deal.player.position
        );
        const healedPlayer = {
          ...deal.player,
          shirtNumber: assignedNo,
          loanInfo,
        };
        toClub.squad = [...toClub.squad, healedPlayer];
        syncedPlayer = healedPlayer;
      }
    }

    return {
      ...deal,
      playerId: pid,
      player: syncedPlayer,
      direction: deal.toClubId === parsed.userClubId ? 'in' : deal.fromClubId === parsed.userClubId ? 'out' : deal.direction,
      durationSeasons: duration,
      startMatchday,
      endSeason,
      endMatchday,
      status: deal.status ?? 'active',
      wageCoveredPct: deal.wageCoveredPct ?? 100,
      originalContractYears,
      conditions:
        deal.conditions ??
        `${duration}-season loan · Automatic return at S${endSeason} end`,
      conditionsFa:
        deal.conditionsFa ??
        `قرارداد قرضی ${duration} فصله · بازگشت خودکار در پایان فصل ${endSeason}`,
    };
  });
  if (!Array.isArray(parsed.transferNews)) {
    parsed.transferNews = [];
  }
  if (!parsed.youthAcademy && userClub) {
    parsed.youthAcademy = createInitialYouthAcademy(userClub, parsed.season ?? 1);
  }
  if (!parsed.clubReputations && userClub) {
    parsed.clubReputations = buildInitialClubReputations(
      parsed.clubs,
      parsed.clubHistories,
      parsed.userClubId,
      parsed.clubManagement,
      parsed.youthAcademy?.facilityLevel ?? 1
    );
  }
  if (userClub) {
    parsed.dressingRoom = buildDressingRoom(
      userClub,
      parsed.dressingRoom,
      parsed.season ?? 1,
      parsed.matchday ?? 1
    );
  }

  // Migrate Manager Identity, Contract, International Competitions & Global Awards seamlessly
  parsed.manager = ensureManagerProfile(parsed);
  if (userClub) {
    parsed.manager = ensureManagerContract(parsed.manager, userClub, parsed.season ?? 1);
  }
  if (!parsed.internationalCompetitions && userClub) {
    parsed.internationalCompetitions = createInitialInternationalCompetitions(
      parsed.clubs,
      parsed.leagueId,
      parsed.userClubId,
      parsed.season ?? 1
    );
  } else if (parsed.internationalCompetitions) {
    for (const [compId, ed] of Object.entries(parsed.internationalCompetitions.editions)) {
      const def = INTERNATIONAL_COMPETITIONS[compId as keyof typeof INTERNATIONAL_COMPETITIONS];
      if (!def || !ed) continue;
      ed.format = ed.format ?? def.format;
      ed.topAssisters = ed.topAssisters ?? [];
      ed.playerStats = ed.playerStats ?? [];
      if (ed.format === 'group-stage' && !ed.groups) {
        ed.groups = computeCompetitionGroups(ed.participants, ed.matches);
      }
    }
  }
  if (!parsed.globalAwards && userClub) {
    parsed.globalAwards = createInitialGlobalAwardsState(
      parsed.clubs,
      parsed.userClubId,
      parsed.season ?? 1,
      parsed.internationalCompetitions
    );
  }

  if (!Array.isArray(parsed.transferOffers)) parsed.transferOffers = [];
  if (!Array.isArray(parsed.transferHistoryLog)) parsed.transferHistoryLog = [];
  if (!Array.isArray(parsed.playerTransferRequests)) parsed.playerTransferRequests = [];
  if (!Array.isArray(parsed.shortlistPlayerIds)) parsed.shortlistPlayerIds = [];
  if (!Array.isArray(parsed.managerOffers)) parsed.managerOffers = [];
  if (!Array.isArray(parsed.notifications)) parsed.notifications = [];
  if (typeof parsed.autoLineupEnabled !== 'boolean') parsed.autoLineupEnabled = false;
  if (typeof parsed.squadRotationEnabled !== 'boolean') parsed.squadRotationEnabled = false;
  if (typeof parsed.autoSubMinorInjuries !== 'boolean') parsed.autoSubMinorInjuries = true;

  if (!parsed.leagueFixtures) {
    parsed.leagueFixtures = {};
  }
  parsed.leagueFixtures[parsed.leagueId] = parsed.fixtures;
  for (const l of LEAGUES) {
    const lid = l.id as LeagueId;
    if (!parsed.leagueFixtures[lid] || parsed.leagueFixtures[lid]!.length === 0) {
      const lClubs = getClubsForLeague(parsed.clubs, lid);
      if (lClubs.length >= 2) {
        parsed.leagueFixtures[lid] = generateDoubleRoundRobin(lClubs);
      }
    }
  }

  // Backfill 4 new expansion systems onto legacy saves
  if (!Array.isArray(parsed.abroadPlayers) || parsed.abroadPlayers.length === 0) {
    parsed.abroadPlayers = buildInitialAbroadPlayers();
  }
  if (!parsed.domesticCups || Object.keys(parsed.domesticCups).length < LEAGUES.length) {
    parsed.domesticCups = {
      ...createInitialDomesticCups(parsed.clubs, parsed.season ?? 1, parsed.userClubId),
      ...(parsed.domesticCups ?? {}),
    };
  }
  parsed.stockMarket = ensureStockMarketState(parsed);
  if (!parsed.nationalTeam) {
    parsed.nationalTeam = createInitialNationalTeamState();
    const withNtOffers = generateNationalTeamJobOffers(parsed).state;
    parsed.nationalTeam = withNtOffers.nationalTeam;
    parsed.notifications = withNtOffers.notifications;
  }

  return parsed;
}

export function loadCareer(): CareerState | null {
  try {
    const raw = localStorage.getItem(CAREER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CareerState;
    if (!parsed || parsed.version !== 1 || !parsed.userClubId || !parsed.clubs) {
      return null;
    }
    return migrateCareerState(parsed);
  } catch {
    return null;
  }
}

export function clearSavedCareer(): void {
  clearPendingCareerSave();
  try {
    localStorage.removeItem(CAREER_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function saveTheme(theme: 'dark' | 'light'): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore
  }
}

export function loadTheme(): 'dark' | 'light' {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    return val === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveAudioSettings(settings: AudioSettings): void {
  try {
    localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(normalizeAudioSettings(settings)));
  } catch {
    // Ignore
  }
}

export function loadAudioSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(AUDIO_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return normalizeAudioSettings(parsed);
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

export function loadLanguage(): AppLanguage | null {
  try {
    const val = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (val === 'fa' || val === 'en') return val;
    return null;
  } catch {
    return null;
  }
}

export function saveLanguage(lang: AppLanguage): void {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // Ignore
  }
}

export function loadMatchSpeedSettings(): MatchSpeedSettings {
  try {
    const raw = localStorage.getItem(SPEED_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_MATCH_SPEED_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<MatchSpeedSettings>;
    return normalizeMatchSpeedSettings(parsed);
  } catch {
    return { ...DEFAULT_MATCH_SPEED_SETTINGS };
  }
}

export function saveMatchSpeedSettings(settings: MatchSpeedSettings): void {
  try {
    localStorage.setItem(
      SPEED_STORAGE_KEY,
      JSON.stringify(normalizeMatchSpeedSettings(settings))
    );
  } catch {
    // Ignore
  }
}
