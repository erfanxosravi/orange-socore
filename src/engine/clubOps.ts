import { getLeagueDef } from './data';
import {
  buildSponsorContractOffer,
  createStarterSponsorContract,
  negotiateSponsorContract,
} from './sponsors';
import { applyFanActionReaction, getFanAttendanceMultiplier } from './fansAndRivals';
import { recalculateStockMarketPrices } from './stockMarketEngine';
import type {
  CareerState,
  Club,
  ClubManagementState,
  FanState,
  FinanceRecord,
  SponsorId,
  StandingsRow,
  TicketPriceTier,
} from './types';

export interface TicketOption {
  id: TicketPriceTier;
  label: string;
  price: number;
  hint: string;
}

export const TICKET_OPTIONS: TicketOption[] = [
  { id: 'budget', label: 'Budget', price: 28, hint: 'Packs seats & keeps fans loud' },
  { id: 'standard', label: 'Standard', price: 45, hint: 'Balanced fill & steady gate' },
  { id: 'premium', label: 'Premium', price: 65, hint: 'Best for strong form & rivals' },
  { id: 'vip', label: 'VIP', price: 88, hint: 'High margin for marquee clashes' },
];

export interface StadiumEventDef {
  id: string;
  title: string;
  subtitle: string;
  upfrontCost: number;
  baseRevenue: number;
}

export const STADIUM_EVENTS: StadiumEventDef[] = [
  {
    id: 'charity-cup',
    title: 'Legends & Youth Charity Cup',
    subtitle: 'Zero-cost community showcase',
    upfrontCost: 0,
    baseRevenue: 950_000,
  },
  {
    id: 'fan-expo',
    title: 'Stadium Tour & Fan Expo',
    subtitle: 'Club museum & sponsor showcase',
    upfrontCost: 300_000,
    baseRevenue: 1_550_000,
  },
  {
    id: 'music-concert',
    title: 'International Arena Concert',
    subtitle: 'Sold-out live stadium tour stop',
    upfrontCost: 650_000,
    baseRevenue: 2_650_000,
  },
  {
    id: 'summer-trophy',
    title: 'Invitational Super Cup',
    subtitle: 'Broadcast midweek mini-tournament',
    upfrontCost: 1_100_000,
    baseRevenue: 3_750_000,
  },
];

const STADIUM_TIER_NAMES = [
  'Original Ground',
  'Expanded Stands',
  'Modern Arena',
  'Premier Bowl',
  'World-Class Fortress',
];

export function createInitialClubManagement(club: Club): ClubManagementState {
  // Base capacity from 24,000 (smaller clubs) up to 74,000 (giants)
  const rawCap = 24_000 + Math.max(0, club.baseOvr - 70) * 2_800;
  const baseCapacity = Math.round(rawCap / 500) * 500;
  const starter = createStarterSponsorContract(club);
  return {
    stadiumLevel: 1,
    baseCapacity,
    ticketTier: 'standard',
    lastEventMatchday: 0,
    eventsHosted: 0,
    sponsorId: starter.sponsorId,
    activeSponsor: starter,
    merchLevel: 1,
    hospitalityLevel: 1,
  };
}

export function getStadiumCapacity(mgmt: ClubManagementState): number {
  const levelMult = 1 + (mgmt.stadiumLevel - 1) * 0.22;
  return Math.round((mgmt.baseCapacity * levelMult) / 500) * 500;
}

export function getStadiumTierLabel(level: number): string {
  return STADIUM_TIER_NAMES[Math.max(0, Math.min(STADIUM_TIER_NAMES.length - 1, level - 1))];
}

export function getStadiumUpgradeCost(club: Club, currentLevel: number): number {
  const tierScale = Math.max(0.55, (club.baseOvr - 62) / 22);
  const base = 7_500_000 * Math.pow(1.45, currentLevel - 1);
  return Math.round((base * tierScale) / 100_000) * 100_000;
}

export function getCommercialUpgradeCost(
  club: Club,
  currentLevel: number,
  kind: 'merch' | 'hospitality'
): number {
  const tierScale = Math.max(0.55, (club.baseOvr - 62) / 22);
  const root = kind === 'merch' ? 2_400_000 : 3_200_000;
  const raw = root * Math.pow(1.48, currentLevel - 1) * tierScale;
  return Math.round(raw / 100_000) * 100_000;
}

export function getTicketOption(tier: TicketPriceTier): TicketOption {
  return TICKET_OPTIONS.find((t) => t.id === tier) ?? TICKET_OPTIONS[1];
}

export interface DemandForecast {
  demandScore: number; // 0..100
  demandLabel: 'Surging' | 'High' | 'Steady' | 'Moderate';
  fillRate: number; // 0.35..1.0
  projectedAttendance: number;
  capacity: number;
  projectedGateIncome: number;
  reason: string;
}

export function estimateMatchdayTicketForecast(
  club: Club,
  mgmt: ClubManagementState,
  standings: StandingsRow[],
  opponentClub: Club | null,
  ticketTier: TicketPriceTier = mgmt.ticketTier,
  fanState?: FanState,
  isDerby = false
): DemandForecast {
  const capacity = getStadiumCapacity(mgmt);
  const userRank = standings.find((r) => r.clubId === club.id)?.rank ?? 5;
  const oppRank = opponentClub
    ? standings.find((r) => r.clubId === opponentClub.id)?.rank ?? 5
    : 5;

  let demand = 62 + Math.max(0, club.baseOvr - 75) * 1.1;
  let reason = 'Standard league fixture';

  if (isDerby) {
    demand += 24;
    reason = `Derby sellout atmosphere vs ${opponentClub?.shortName ?? 'rival'}`;
  } else if (oppRank <= 3) {
    demand += 20;
    reason = `Marquee clash vs Top-3 ${opponentClub?.shortName ?? 'rival'}`;
  } else if (oppRank <= 5) {
    demand += 10;
    reason = `Strong draw vs ${opponentClub?.shortName ?? 'top-half club'}`;
  }
  if (userRank <= 3) {
    demand += 8;
  }
  if (fanState?.protestActive) {
    demand -= 18;
    reason = 'Supporter protest reducing matchday turnout';
  }
  demand = Math.max(38, Math.min(99, Math.round(demand)));

  const demandLabel: DemandForecast['demandLabel'] =
    demand >= 88 ? 'Surging' : demand >= 76 ? 'High' : demand >= 64 ? 'Steady' : 'Moderate';

  const priceElasticity: Record<TicketPriceTier, number> = {
    budget: 1.18,
    standard: 0.98,
    premium: 0.82,
    vip: 0.63,
  };

  const fanMult = getFanAttendanceMultiplier(fanState);
  const rawFill = ((demand / 100) * priceElasticity[ticketTier] + (mgmt.stadiumLevel - 1) * 0.02) * fanMult;
  const fillRate = Math.max(0.36, Math.min(1, Number(rawFill.toFixed(2))));
  const projectedAttendance = Math.round(capacity * fillRate);
  const ticketPrice = getTicketOption(ticketTier).price;

  // Club scale factor translates realistic ticket receipts into football-manager budget scale
  const hospitalityBoost = 1 + (mgmt.hospitalityLevel - 1) * 0.14;
  const rawGate = projectedAttendance * ticketPrice * 1.25 * hospitalityBoost;
  const projectedGateIncome = Math.round(rawGate / 10_000) * 10_000;

  return {
    demandScore: demand,
    demandLabel,
    fillRate,
    projectedAttendance,
    capacity,
    projectedGateIncome,
    reason,
  };
}

export function getWeeklyCommercialBreakdown(
  club: Club,
  mgmt: ClubManagementState,
  wonLastMatch = false
): {
  sponsorBase: number;
  sponsorWinBonus: number;
  merchIncome: number;
  hospitalityIncome: number;
  totalGuaranteed: number;
  totalWithWin: number;
} {
  const leagueDef = getLeagueDef(club.leagueId);
  const scale = Math.max(0.55, leagueDef.tvPerMatch / 1_800_000) * (0.8 + (club.baseOvr - 70) * 0.025);
  const contract = mgmt.activeSponsor ?? buildSponsorContractOffer(club, mgmt.sponsorId, 1, 1);

  const sponsorBase = contract.weeklyBase;
  const sponsorWinBonus = contract.winBonus;
  const merchIncome =
    Math.round((420_000 * scale * (1 + (mgmt.merchLevel - 1) * 0.45)) / 10_000) * 10_000;
  const hospitalityIncome =
    Math.round(
      (340_000 * scale * (1 + (mgmt.hospitalityLevel - 1) * 0.42) * (1 + (mgmt.stadiumLevel - 1) * 0.12)) /
        10_000
    ) * 10_000;

  const totalGuaranteed = sponsorBase + merchIncome + hospitalityIncome;
  const totalWithWin = totalGuaranteed + (wonLastMatch ? sponsorWinBonus : 0);

  return {
    sponsorBase,
    sponsorWinBonus,
    merchIncome,
    hospitalityIncome,
    totalGuaranteed,
    totalWithWin,
  };
}

export function getEventProjectedNet(
  eventDef: StadiumEventDef,
  club: Club,
  mgmt: ClubManagementState
): { gross: number; cost: number; net: number } {
  const clubScale = 0.72 + Math.max(0, club.baseOvr - 70) * 0.032;
  const stadiumScale = 1 + (mgmt.stadiumLevel - 1) * 0.25;
  const gross = Math.round((eventDef.baseRevenue * clubScale * stadiumScale) / 10_000) * 10_000;
  return {
    gross,
    cost: eventDef.upfrontCost,
    net: gross - eventDef.upfrontCost,
  };
}

export function upgradeStadium(state: CareerState): { state: CareerState; error?: string } {
  const club = state.clubs[state.userClubId];
  const mgmt = state.clubManagement;
  if (mgmt.stadiumLevel >= 5) {
    return { state, error: 'Stadium is already at maximum Level 5.' };
  }
  const cost = getStadiumUpgradeCost(club, mgmt.stadiumLevel);
  if (club.budget < cost) {
    return { state, error: 'Insufficient budget for this stadium expansion.' };
  }

  const nextLevel = mgmt.stadiumLevel + 1;
  const nextMgmt: ClubManagementState = {
    ...mgmt,
    stadiumLevel: nextLevel,
  };
  const newCap = getStadiumCapacity(nextMgmt);

  const rec: FinanceRecord = {
    id: `fin-stad-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    matchday: Math.min(18, state.matchday),
    season: state.season,
    category: 'Stadium Upgrade',
    description: `Expanded ${club.stadium} to Lv.${nextLevel} (${newCap.toLocaleString()} seats)`,
    amount: -cost,
  };

  let nextState: CareerState = {
    ...state,
    clubs: { ...state.clubs, [club.id]: { ...club, budget: club.budget - cost } },
    clubManagement: nextMgmt,
    finances: [rec, ...state.finances],
  };

  if (nextState.stockMarket?.ownerControls?.[club.id]) {
    nextState = {
      ...nextState,
      stockMarket: {
        ...nextState.stockMarket,
        ownerControls: {
          ...nextState.stockMarket.ownerControls,
          [club.id]: {
            ...nextState.stockMarket.ownerControls[club.id],
            stadiumLevel: nextLevel,
          },
        },
      },
    };
  }

  nextState = recalculateStockMarketPrices(nextState, 'event', {
    focusClubId: club.id,
    eventBoost: 0.04,
    reasonEn: `${club.stadium} Expanded to Lv.${nextLevel}`,
    reasonFa: `توسعه ورزشگاه به سطح ${nextLevel}`,
  });

  return { state: nextState };
}

export function setTicketPriceTier(state: CareerState, ticketTier: TicketPriceTier): CareerState {
  const prevTier = state.clubManagement.ticketTier;
  let nextFans = state.fans;
  if (nextFans && nextFans[state.userClubId] && prevTier !== ticketTier) {
    const delta =
      ticketTier === 'budget' ? 5 : ticketTier === 'vip' ? -7 : ticketTier === 'premium' ? -3 : 1;
    const reasonEn =
      ticketTier === 'budget'
        ? 'Fans applaud affordable Budget ticket pricing.'
        : ticketTier === 'vip'
          ? 'Supporters frustrated by steep VIP ticket prices.'
          : ticketTier === 'premium'
            ? 'Some fans grumble at Premium ticket hike.'
            : 'Supporters welcome balanced Standard ticket pricing.';
    const reasonFa =
      ticketTier === 'budget'
        ? 'هواداران از کاهش قیمت بلیت استقبال کردند.'
        : ticketTier === 'vip'
          ? 'هواداران نسبت به قیمت بالای بلیت‌های VIP اعتراض دارند.'
          : ticketTier === 'premium'
            ? 'افزایش قیمت بلیت با گلایه بخشی از سکوها همراه شد.'
            : 'هواداران قیمت استاندارد بلیت را منصفانه می‌دانند.';
    nextFans = {
      ...nextFans,
      [state.userClubId]: applyFanActionReaction(
        nextFans[state.userClubId],
        delta,
        reasonEn,
        reasonFa,
        state.season,
        Math.min(18, state.matchday)
      ),
    };
  }
  return {
    ...state,
    clubManagement: {
      ...state.clubManagement,
      ticketTier,
    },
    fans: nextFans,
  };
}

export function hostStadiumEvent(
  state: CareerState,
  eventId: string
): { state: CareerState; netProfit?: number; error?: string } {
  const club = state.clubs[state.userClubId];
  const mgmt = state.clubManagement;
  if (state.seasonComplete) {
    return { state, error: 'Start the next season before scheduling stadium events.' };
  }
  if (mgmt.lastEventMatchday >= state.matchday) {
    return {
      state,
      error: `One stadium event per matchweek. Next slot opens on MD ${state.matchday + 1}.`,
    };
  }
  const def = STADIUM_EVENTS.find((e) => e.id === eventId);
  if (!def) return { state, error: 'Event not found.' };

  if (club.budget < def.upfrontCost) {
    return { state, error: 'Insufficient funds to cover event staging costs.' };
  }

  const { net } = getEventProjectedNet(def, club, mgmt);
  const rec: FinanceRecord = {
    id: `fin-evt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    matchday: state.matchday,
    season: state.season,
    category: 'Stadium Event',
    description: `${def.title} at ${club.stadium} (Net profit after costs)`,
    amount: net,
  };

  return {
    netProfit: net,
    state: {
      ...state,
      clubs: {
        ...state.clubs,
        [club.id]: { ...club, budget: club.budget + net },
      },
      clubManagement: {
        ...mgmt,
        lastEventMatchday: state.matchday,
        eventsHosted: mgmt.eventsHosted + 1,
      },
      finances: [rec, ...state.finances],
    },
  };
}

export function selectClubSponsor(
  state: CareerState,
  sponsorId: SponsorId,
  contractSeasons: 1 | 2 | 3 = 1
): { state: CareerState; netBonus?: number; error?: string } {
  return negotiateSponsorContract(state, sponsorId, contractSeasons);
}

export function upgradeCommercialFacility(
  state: CareerState,
  kind: 'merch' | 'hospitality'
): { state: CareerState; error?: string } {
  const club = state.clubs[state.userClubId];
  const mgmt = state.clubManagement;
  const currentLevel = kind === 'merch' ? mgmt.merchLevel : mgmt.hospitalityLevel;
  if (currentLevel >= 5) {
    return { state, error: 'Already at maximum Level 5.' };
  }

  const cost = getCommercialUpgradeCost(club, currentLevel, kind);
  if (club.budget < cost) {
    return { state, error: 'Insufficient budget for this commercial upgrade.' };
  }

  const nextLevel = currentLevel + 1;
  const nextMgmt: ClubManagementState =
    kind === 'merch'
      ? { ...mgmt, merchLevel: nextLevel }
      : { ...mgmt, hospitalityLevel: nextLevel };

  const label = kind === 'merch' ? 'Club Megastore & Merch' : 'VIP Hospitality & Partners';
  const rec: FinanceRecord = {
    id: `fin-com-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    matchday: Math.min(18, state.matchday),
    season: state.season,
    category: 'Club Upgrade',
    description: `Upgraded ${label} to Lv.${nextLevel}`,
    amount: -cost,
  };

  const nextState = recalculateStockMarketPrices(
    {
      ...state,
      clubs: { ...state.clubs, [club.id]: { ...club, budget: club.budget - cost } },
      clubManagement: nextMgmt,
      finances: [rec, ...state.finances],
    },
    'event',
    {
      focusClubId: club.id,
      eventBoost: 0.028,
      reasonEn: `${label} Upgraded to Lv.${nextLevel}`,
      reasonFa: `ارتقای بخش تجاری به سطح ${nextLevel}`,
    }
  );

  return { state: nextState };
}
