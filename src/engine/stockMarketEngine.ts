import type {
  CareerState,
  Club,
  ClubDirectorRole,
  ClubDirectorStaff,
  ClubOwnershipControlState,
  ClubStockProfile,
  ClubStrategicDirection,
  GameNotification,
  OwnershipTier,
  StandingsRow,
  StockMarketState,
  StockTransaction,
  StockTrendDirection,
  TakeoverNegotiation,
} from './types';

export const TOTAL_CLUB_SHARES = 10_000; // 100 shares = 1% ownership
export const SHARES_PER_PERCENT = 100;
export const INITIAL_PERSONAL_CAPITAL = 22_000_000;

const MAJORITY_OWNER_NAMES = [
  'Sovereign Athletic Group',
  'City Football Consortium',
  'Supporters Trust Foundation',
  'Capital Partners Global',
  'Heritage Sports Holdings',
  'Continental Equity Group',
  'National Industrial Trust',
  'Atlantic Sports Ventures',
];

const AI_COACH_CANDIDATES = [
  { name: 'Marco Bellini', rating: 78, salary: 42_000 },
  { name: 'Henrik Lindqvist', rating: 81, salary: 58_000 },
  { name: 'Mateo Álvarez', rating: 84, salary: 76_000 },
  { name: 'Ali Daei-Pour', rating: 77, salary: 35_000 },
  { name: 'Jordan Brooks', rating: 79, salary: 48_000 },
  { name: 'Thierry Moreau', rating: 83, salary: 70_000 },
];

const DIRECTOR_CANDIDATES: Record<
  ClubDirectorRole,
  Array<{ name: string; rating: number; weeklySalary: number; specialtyEn: string; specialtyFa: string }>
> = {
  sporting: [
    { name: 'Rui Costa Pinto', rating: 85, weeklySalary: 32_000, specialtyEn: 'Global Scouting & Negotiation', specialtyFa: 'استعدادیابی جهانی و مذاکره' },
    { name: 'Kourosh Farhadi', rating: 79, weeklySalary: 22_000, specialtyEn: 'Squad Balance & Value Buys', specialtyFa: 'تعادل ترکیب و خریدهای هوشمند' },
  ],
  commercial: [
    { name: 'Elena Vance', rating: 86, weeklySalary: 30_000, specialtyEn: 'Global Sponsorships & Media', specialtyFa: 'اسپانسرینگ جهانی و رسانه' },
    { name: 'Carlos Mendoza', rating: 80, weeklySalary: 24_000, specialtyEn: 'Matchday & Merchandising', specialtyFa: 'درآمد روز مسابقه و برندینگ' },
  ],
  academy: [
    { name: 'Lukas Weber', rating: 84, weeklySalary: 25_000, specialtyEn: 'Wonderkid Development', specialtyFa: 'پرورش استعدادهای جوان' },
    { name: 'Arash Bahrami', rating: 78, weeklySalary: 18_000, specialtyEn: 'Domestic Youth Pipeline', specialtyFa: 'آکادمی و پایه بومی' },
  ],
};

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function roundPct(n: number): number {
  return Math.round(n * 10) / 10;
}

export const OWNER_SPONSOR_PACKAGES = [
  {
    id: 'apex-airways',
    name: 'Apex International Airways',
    nameFa: 'هواپیمایی بین‌المللی اپکس',
    minOvr: 70,
    signingBonusBase: 2_400_000,
    weeklyBonusBase: 260_000,
  },
  {
    id: 'solaris-tech',
    name: 'Solaris Cloud & AI',
    nameFa: 'فناوری ابری سولاریس',
    minOvr: 74,
    signingBonusBase: 3_600_000,
    weeklyBonusBase: 380_000,
  },
  {
    id: 'meridian-bank',
    name: 'Meridian Global Banking',
    nameFa: 'بانک جهانی مریدین',
    minOvr: 78,
    signingBonusBase: 5_200_000,
    weeklyBonusBase: 520_000,
  },
  {
    id: 'crown-energy',
    name: 'Crown Sovereign Partners',
    nameFa: 'گروه سرمایه‌گذاری کرون',
    minOvr: 82,
    signingBonusBase: 7_500_000,
    weeklyBonusBase: 720_000,
  },
] as const;

export function getOwnershipTier(userPct: number): OwnershipTier {
  if (userPct >= 51) return 'majority';
  if (userPct >= 50) return 'co-owner';
  if (userPct >= 25) return 'major';
  if (userPct > 0) return 'minority';
  return 'none';
}

export function hasClubControllingOwnership(
  profile?: Pick<ClubStockProfile, 'userPct' | 'votingStructure'>
): boolean {
  if (!profile) return false;
  if (profile.userPct >= 51) return true;
  return profile.votingStructure === 'one-share-one-vote' && profile.userPct >= 50;
}

export function computeInitialClubValuationAndDebt(
  club: Club,
  repOverall?: number
): { valuation: number; debt: number } {
  const squadValue = club.squad.reduce((s, p) => s + (p.value || 1_000_000), 0);
  const rep = repOverall ?? club.baseOvr;
  const leagueBoost =
    club.leagueId === 'premier-league'
      ? 1.45
      : club.leagueId === 'la-liga' || club.leagueId === 'bundesliga'
        ? 1.32
        : club.leagueId === 'ligue-1'
          ? 1.2
          : club.leagueId === 'mls'
            ? 1.18
            : club.leagueId === 'persian-gulf-pro-league'
              ? 0.72
              : 0.95;

  const rawValuation = (squadValue * 1.15 + club.budget * 1.4 + Math.pow(Math.max(60, rep) - 55, 2.2) * 320_000) * leagueBoost;
  const valuation = Math.max(25_000_000, Math.round(rawValuation / 500_000) * 500_000);
  const h = hashSeed(club.id);
  const debtRatio = 0.06 + (h % 19) * 0.01; // 6% .. 24% of valuation
  const debt = Math.round((valuation * debtRatio) / 100_000) * 100_000;
  return { valuation, debt };
}

export function createClubStockProfile(
  club: Club,
  repOverall?: number,
  season = 1
): ClubStockProfile {
  const h = hashSeed(club.id);
  const { valuation, debt } = computeInitialClubValuationAndDebt(club, repOverall);
  const sharePrice = Math.max(1_000, Math.round(valuation / TOTAL_CLUB_SHARES));
  const exactVal = sharePrice * TOTAL_CLUB_SHARES;

  // Deterministic split summing cleanly to 100.0
  const majorityOwnerPct = roundPct(42 + (h % 16)); // 42..57%
  const publicFloatPct = roundPct(18 + ((h >> 3) % 15)); // 18..32%
  const institutionalInvestorsPct = roundPct(100 - majorityOwnerPct - publicFloatPct);
  const votingStructure: ClubStockProfile['votingStructure'] =
    h % 5 === 0 ? 'dual-class-founder' : 'one-share-one-vote';

  return {
    clubId: club.id,
    leagueId: club.leagueId,
    totalShares: TOTAL_CLUB_SHARES,
    sharePrice,
    previousSharePrice: sharePrice,
    valuation: exactVal,
    debt,
    dividendYieldAnnual: Number((0.015 + ((h % 28) * 0.001)).toFixed(3)),
    demandIndex: 45 + (h % 25),
    volatility: Number((0.06 + ((h >> 2) % 14) * 0.01).toFixed(2)),
    trend: 'stable',
    votingStructure,
    majorityOwnerName: MAJORITY_OWNER_NAMES[h % MAJORITY_OWNER_NAMES.length],
    majorityOwnerPct,
    institutionalInvestorsPct,
    publicFloatPct,
    userPct: 0,
    avgPurchasePricePerPct: 0,
    priceHistory: [
      {
        season,
        matchday: 0,
        pricePerShare: sharePrice,
        valuation: exactVal,
        reason: 'IPO / Opening Season Listing',
        reasonFa: 'ارزش‌گذاری اولیه ابتدای فصل',
      },
    ],
    lastDriverSummary: 'Opening season valuation.',
    lastDriverSummaryFa: 'ارزش‌گذاری افتتاحیه فصل.',
  };
}

export function createInitialStockMarket(
  clubs: Record<string, Club>,
  clubReputations?: Record<string, { overallRep: number }>,
  season = 1
): StockMarketState {
  const stocks: Record<string, ClubStockProfile> = {};
  for (const club of Object.values(clubs)) {
    stocks[club.id] = createClubStockProfile(
      club,
      clubReputations?.[club.id]?.overallRep,
      season
    );
  }
  return {
    personalBalance: INITIAL_PERSONAL_CAPITAL,
    totalSalaryEarned: 0,
    totalDividendsEarned: 0,
    realizedTradingProfit: 0,
    stocks,
    transactions: [],
    takeovers: [],
    ownerControls: {},
    lastUpdatedMatchday: 0,
    lastUpdatedSeason: season,
  };
}

export function ensureStockMarketState(state: CareerState): StockMarketState {
  const base =
    state.stockMarket ?? createInitialStockMarket(state.clubs, state.clubReputations, state.season);
  const nextStocks = { ...base.stocks };
  let stocksChanged = !state.stockMarket;
  for (const club of Object.values(state.clubs)) {
    if (!nextStocks[club.id]) {
      nextStocks[club.id] = createClubStockProfile(
        club,
        state.clubReputations?.[club.id]?.overallRep,
        state.season
      );
      stocksChanged = true;
    }
  }

  let controlsChanged = false;
  const nextOwnerControls: Record<string, ClubOwnershipControlState> = {
    ...(base.ownerControls ?? {}),
  };
  for (const [cid, ctrl] of Object.entries(nextOwnerControls)) {
    const isUserClub = cid === state.userClubId;
    const expectedStad = isUserClub
      ? state.clubManagement?.stadiumLevel ?? ctrl.stadiumLevel ?? 1
      : ctrl.stadiumLevel ?? 1;
    const expectedTrain = isUserClub
      ? state.clubReputations?.[cid]?.trainingLevel ?? ctrl.trainingLevel ?? 1
      : ctrl.trainingLevel ?? 1;
    const expectedAcad = isUserClub
      ? state.youthAcademy?.facilityLevel ?? ctrl.academyLevel ?? 1
      : ctrl.academyLevel ?? 1;
    if (
      ctrl.stadiumLevel !== expectedStad ||
      ctrl.trainingLevel !== expectedTrain ||
      ctrl.academyLevel !== expectedAcad
    ) {
      nextOwnerControls[cid] = {
        ...ctrl,
        stadiumLevel: expectedStad,
        trainingLevel: expectedTrain,
        academyLevel: expectedAcad,
      };
      controlsChanged = true;
    }
  }

  if (!stocksChanged && !controlsChanged) {
    return base;
  }
  return {
    ...base,
    stocks: nextStocks,
    ownerControls: nextOwnerControls,
  };
}

export function getPctCost(profile: ClubStockProfile, pct: number): number {
  const pricePerPct = profile.sharePrice * SHARES_PER_PERCENT;
  return Math.round(pricePerPct * pct);
}

export function createDefaultOwnerControl(
  club: Club,
  userClubId: string,
  state?: Pick<CareerState, 'clubManagement' | 'clubReputations' | 'youthAcademy'>
): ClubOwnershipControlState {
  const isUsersCoachedClub = club.id === userClubId;
  return {
    clubId: club.id,
    aiManagerName: `${club.shortName} Head Coach`,
    aiManagerRating: Math.min(88, Math.max(70, club.baseOvr + 1)),
    aiManagerSalary: Math.max(18_000, Math.round((club.baseOvr - 62) * 2_400)),
    userIsHeadCoach: isUsersCoachedClub,
    strategicDirection: 'sustainable-growth',
    approvedTransferBudgetPct: 100,
    totalPersonalCapitalInjected: 0,
    stadiumLevel: isUsersCoachedClub
      ? state?.clubManagement?.stadiumLevel ?? 1
      : club.baseOvr >= 82
        ? 2
        : 1,
    trainingLevel: isUsersCoachedClub
      ? state?.clubReputations?.[club.id]?.trainingLevel ?? 1
      : club.baseOvr >= 82
        ? 2
        : 1,
    academyLevel: isUsersCoachedClub
      ? state?.youthAcademy?.facilityLevel ?? 1
      : club.baseOvr >= 82
        ? 2
        : 1,
    directors: {},
  };
}

export function accrueManagerSalaryToPersonalBalance(
  state: CareerState,
  extraPersonalIncome = 0
): CareerState {
  const market = ensureStockMarketState(state);
  const clubWeekly = state.manager?.contract?.weeklySalary ?? 28_000;
  const ntWeekly = state.nationalTeam?.activeNationCode ? (state.nationalTeam.contractWeeklySalary ?? 0) : 0;
  const payout = Math.round(clubWeekly + ntWeekly + extraPersonalIncome);
  if (payout <= 0) return { ...state, stockMarket: market };
  return {
    ...state,
    stockMarket: {
      ...market,
      personalBalance: market.personalBalance + payout,
      totalSalaryEarned: market.totalSalaryEarned + payout,
    },
  };
}

export function buyClubShares(
  state: CareerState,
  clubId: string,
  pctToBuy: number
): { state: CareerState; error?: string } {
  const market = ensureStockMarketState(state);
  const profile = market.stocks[clubId];
  const club = state.clubs[clubId];
  if (!profile || !club) return { state, error: 'Club stock not found.' };

  const cleanPct = roundPct(pctToBuy);
  if (cleanPct <= 0) return { state, error: 'Invalid share percentage.' };

  if (cleanPct > profile.publicFloatPct + 0.001) {
    return {
      state,
      error: `Only ${profile.publicFloatPct.toFixed(1)}% public float is available on the open market. Use Takeover Negotiation to acquire majority or institutional shares.`,
    };
  }

  const cost = getPctCost(profile, cleanPct);
  if (cost > market.personalBalance) {
    return {
      state,
      error: `Insufficient personal capital (€${(market.personalBalance / 1_000_000).toFixed(2)}M available vs €${(cost / 1_000_000).toFixed(2)}M needed).`,
    };
  }

  const prevUserPct = profile.userPct;
  const nextUserPct = roundPct(prevUserPct + cleanPct);
  const nextFloat = roundPct(Math.max(0, profile.publicFloatPct - cleanPct));
  const pricePerPct = profile.sharePrice * SHARES_PER_PERCENT;
  const weightedAvg =
    nextUserPct > 0
      ? Math.round((profile.avgPurchasePricePerPct * prevUserPct + pricePerPct * cleanPct) / nextUserPct)
      : 0;

  // Buying demand puts gentle upward pressure on demandIndex & slight price nudge
  const demandBoost = Math.min(18, Math.round(cleanPct * 1.4));
  const nextDemand = Math.min(98, profile.demandIndex + demandBoost);
  const priceImpact = 1 + Math.min(0.03, cleanPct * 0.0025);
  const nextSharePrice = Math.round(profile.sharePrice * priceImpact);
  const nextValuation = nextSharePrice * TOTAL_CLUB_SHARES;

  const updatedProfile: ClubStockProfile = {
    ...profile,
    previousSharePrice: profile.sharePrice,
    sharePrice: nextSharePrice,
    valuation: nextValuation,
    publicFloatPct: nextFloat,
    userPct: nextUserPct,
    avgPurchasePricePerPct: weightedAvg,
    demandIndex: nextDemand,
    trend: nextSharePrice > profile.sharePrice ? 'rising' : profile.trend,
    lastDriverSummary: `Investor demand lifted price after ${cleanPct.toFixed(1)}% public float purchase.`,
    lastDriverSummaryFa: `تقاضای خرید ${cleanPct.toFixed(1)}٪ سهام عمومی باعث رشد قیمت شد.`,
  };

  const tx: StockTransaction = {
    id: `stx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    season: state.season,
    matchday: Math.min(18, state.matchday),
    clubId,
    clubName: club.name,
    type: 'buy',
    sharesPct: cleanPct,
    pricePerPct,
    totalAmount: -cost,
    note: `Purchased ${cleanPct.toFixed(1)}% public shares in ${club.shortName}`,
    noteFa: `خرید ${cleanPct.toFixed(1)}٪ سهام عمومی ${club.shortName}`,
  };

  const nextOwnerControls = { ...market.ownerControls };
  if (hasClubControllingOwnership(updatedProfile) && !nextOwnerControls[clubId]) {
    nextOwnerControls[clubId] = createDefaultOwnerControl(club, state.userClubId, state);
  }

  return {
    state: {
      ...state,
      stockMarket: {
        ...market,
        personalBalance: market.personalBalance - cost,
        stocks: { ...market.stocks, [clubId]: updatedProfile },
        transactions: [tx, ...market.transactions].slice(0, 80),
        ownerControls: nextOwnerControls,
      },
    },
  };
}

export function sellClubShares(
  state: CareerState,
  clubId: string,
  pctToSell: number
): { state: CareerState; error?: string } {
  const market = ensureStockMarketState(state);
  const profile = market.stocks[clubId];
  const club = state.clubs[clubId];
  if (!profile || !club) return { state, error: 'Club stock not found.' };

  const cleanPct = roundPct(pctToSell);
  if (cleanPct <= 0 || cleanPct > profile.userPct + 0.001) {
    return { state, error: 'You do not own enough shares to sell that percentage.' };
  }

  const pricePerPct = profile.sharePrice * SHARES_PER_PERCENT;
  const proceeds = Math.round(pricePerPct * cleanPct);
  const costBasis = Math.round(profile.avgPurchasePricePerPct * cleanPct);
  const profit = proceeds - costBasis;

  const nextUserPct = roundPct(Math.max(0, profile.userPct - cleanPct));
  const nextFloat = roundPct(profile.publicFloatPct + cleanPct);
  const nextDemand = Math.max(18, profile.demandIndex - Math.min(15, Math.round(cleanPct * 1.2)));
  const sellDip = 1 - Math.min(0.03, cleanPct * 0.002);
  const nextSharePrice = Math.max(500, Math.round(profile.sharePrice * sellDip));

  const updatedProfile: ClubStockProfile = {
    ...profile,
    previousSharePrice: profile.sharePrice,
    sharePrice: nextSharePrice,
    valuation: nextSharePrice * TOTAL_CLUB_SHARES,
    publicFloatPct: nextFloat,
    userPct: nextUserPct,
    avgPurchasePricePerPct: nextUserPct <= 0 ? 0 : profile.avgPurchasePricePerPct,
    demandIndex: nextDemand,
    trend: nextSharePrice < profile.sharePrice ? 'falling' : profile.trend,
    lastDriverSummary: `${cleanPct.toFixed(1)}% stake sold back into public float.`,
    lastDriverSummaryFa: `فروش ${cleanPct.toFixed(1)}٪ سهام به بازار عمومی انجام شد.`,
  };

  const tx: StockTransaction = {
    id: `stx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    season: state.season,
    matchday: Math.min(18, state.matchday),
    clubId,
    clubName: club.name,
    type: 'sell',
    sharesPct: cleanPct,
    pricePerPct,
    totalAmount: proceeds,
    note: `Sold ${cleanPct.toFixed(1)}% shares in ${club.shortName} (${profit >= 0 ? '+' : ''}€${(profit / 1_000_000).toFixed(2)}M P/L)`,
    noteFa: `فروش ${cleanPct.toFixed(1)}٪ سهام ${club.shortName}`,
  };

  const nextOwnerControls = { ...market.ownerControls };
  if (!hasClubControllingOwnership(updatedProfile) && nextOwnerControls[clubId]) {
    delete nextOwnerControls[clubId];
  }

  return {
    state: {
      ...state,
      stockMarket: {
        ...market,
        personalBalance: market.personalBalance + proceeds,
        realizedTradingProfit: market.realizedTradingProfit + profit,
        stocks: { ...market.stocks, [clubId]: updatedProfile },
        transactions: [tx, ...market.transactions].slice(0, 80),
        ownerControls: nextOwnerControls,
      },
    },
  };
}

// ─── Dynamic Stock Market Valuation & Dividends ───────────────────────────────

export function recalculateStockMarketPrices(
  state: CareerState,
  trigger: 'half-season' | 'season-end' | 'event',
  options?: {
    standingsByLeague?: Map<string, StandingsRow[]>;
    focusClubId?: string;
    eventBoost?: number; // e.g. +0.08 or -0.07
    reasonEn?: string;
    reasonFa?: string;
    rng?: () => number;
  }
): CareerState {
  const rng = options?.rng ?? Math.random;
  const market = ensureStockMarketState(state);
  const nextStocks = { ...market.stocks };
  const nextTransactions = [...market.transactions];
  const nextNotifications = [...(state.notifications ?? [])];
  let personalBalance = market.personalBalance;
  let totalDividendsEarned = market.totalDividendsEarned;

  const rankByClubId = new Map<string, number>();
  if (options?.standingsByLeague) {
    for (const rows of options.standingsByLeague.values()) {
      for (const r of rows) {
        rankByClubId.set(r.clubId, r.rank);
      }
    }
  }

  for (const club of Object.values(state.clubs)) {
    if (options?.focusClubId && club.id !== options.focusClubId) continue;
    const prof = nextStocks[club.id] ?? createClubStockProfile(club, state.clubReputations?.[club.id]?.overallRep, state.season);

    const rank = rankByClubId.get(club.id) ?? 5;
    const fanSat = state.fans?.[club.id]?.satisfaction ?? 65;
    const protestPenalty = state.fans?.[club.id]?.protestActive ? -0.07 : 0;
    const rep = state.clubReputations?.[club.id]?.overallRep ?? club.baseOvr;

    // Sporting score: top 3 rise, bottom 3 fall
    const rankFactor = (5.5 - rank) * 0.015; // +6.75% for 1st, -6.75% for 10th
    // Financial health & debt drag
    const debtRatio = prof.valuation > 0 ? prof.debt / prof.valuation : 0.12;
    const debtDrag = debtRatio > 0.25 ? -(debtRatio - 0.2) * 0.22 : 0.012;
    const budgetHealth = club.budget > 45_000_000 ? 0.02 : club.budget < 4_000_000 ? -0.04 : 0;
    // Fan sentiment & reputation
    const sentimentFactor = ((fanSat - 60) / 100) * 0.05 + protestPenalty + ((rep - 74) / 100) * 0.025;
    // Demand & supply pressure + ownership infrastructure/brand strength
    const demandFactor = ((prof.demandIndex - 50) / 100) * 0.04;
    const ownerCtrl = market.ownerControls[club.id];
    const infraFactor = ownerCtrl
      ? (((ownerCtrl.stadiumLevel ?? 1) + (ownerCtrl.trainingLevel ?? 1) + (ownerCtrl.academyLevel ?? 1) - 3) * 0.004) +
        (ownerCtrl.strategicDirection === 'global-brand' ? 0.012 : 0) +
        (ownerCtrl.directors.commercial ? 0.008 : 0)
      : 0;
    // Non-guaranteed market risk (can pull down even strong clubs unexpectedly)
    const shock = (rng() - 0.51) * (prof.volatility * 0.9);
    const eventFactor = options?.eventBoost ?? 0;

    const rawDeltaPct =
      trigger === 'event'
        ? eventFactor + shock * 0.35
        : rankFactor + debtDrag + budgetHealth + sentimentFactor + demandFactor + infraFactor + shock;

    const clampedDelta = Math.max(-0.22, Math.min(0.26, rawDeltaPct));
    const nextPrice = Math.max(800, Math.round(prof.sharePrice * (1 + clampedDelta)));
    const nextVal = nextPrice * TOTAL_CLUB_SHARES;

    let trend: StockTrendDirection = 'stable';
    if (clampedDelta >= 0.09) trend = 'surging';
    else if (clampedDelta >= 0.025) trend = 'rising';
    else if (clampedDelta <= -0.04) trend = 'falling';
    else if (Math.abs(shock) >= 0.06) trend = 'volatile';

    let reasonEn = options?.reasonEn ?? (trigger === 'half-season' ? 'Half-Season Market Review' : 'End-of-Season Valuation Update');
    let reasonFa = options?.reasonFa ?? (trigger === 'half-season' ? 'به‌روزرسانی ارزش سهام نیم‌فصل' : 'به‌روزرسانی ارزش سهام پایان فصل');
    if (trigger !== 'event') {
      if (protestPenalty < 0) {
        reasonEn = 'Fan protests & board tension pressured valuation';
        reasonFa = 'اعتراض هواداران ارزش سهام را تحت فشار گذاشت';
      } else if (rank <= 2) {
        reasonEn = 'Title race surge boosted investor confidence';
        reasonFa = 'رقابت قهرمانی باعث جهش قیمت سهام شد';
      } else if (rank >= 8) {
        reasonEn = 'Relegation pressure dragged club equity lower';
        reasonFa = 'خطر سقوط باعث افت ارزش سهام باشگاه شد';
      }
    }

    // Pay dividends at half-season & season-end for held shares if club is financially stable
    if ((trigger === 'half-season' || trigger === 'season-end') && prof.userPct > 0) {
      const profitable = club.budget >= 5_000_000 && rank <= 7;
      if (profitable) {
        const halfYearYield = prof.dividendYieldAnnual / 2;
        const holdingValue = prof.userPct * SHARES_PER_PERCENT * nextPrice;
        const dividend = Math.round(holdingValue * halfYearYield);
        if (dividend > 0) {
          personalBalance += dividend;
          totalDividendsEarned += dividend;
          nextTransactions.unshift({
            id: `stx-div-${club.id}-${state.season}-${state.matchday}`,
            season: state.season,
            matchday: Math.min(18, state.matchday),
            clubId: club.id,
            clubName: club.name,
            type: 'dividend',
            sharesPct: prof.userPct,
            pricePerPct: nextPrice * SHARES_PER_PERCENT,
            totalAmount: dividend,
            note: `${club.shortName} shareholder dividend payout (${prof.userPct.toFixed(1)}%)`,
            noteFa: `سود نقدی سهامداری ${club.shortName} (${prof.userPct.toFixed(1)}٪)`,
          });
        }
      }
    }

    nextStocks[club.id] = {
      ...prof,
      previousSharePrice: prof.sharePrice,
      sharePrice: nextPrice,
      valuation: nextVal,
      trend,
      lastDriverSummary: reasonEn,
      lastDriverSummaryFa: reasonFa,
      priceHistory: [
        ...prof.priceHistory,
        {
          season: state.season,
          matchday: Math.min(18, state.matchday),
          pricePerShare: nextPrice,
          valuation: nextVal,
          reason: reasonEn,
          reasonFa: reasonFa,
        },
      ].slice(-24),
    };
  }

  if (trigger === 'half-season' || trigger === 'season-end') {
    const ownedCount = Object.values(nextStocks).filter((s) => s.userPct > 0).length;
    const totalClubsCount = Object.keys(nextStocks).length;
    if (ownedCount > 0) {
      nextNotifications.unshift({
        id: `notif-mkt-${state.season}-${state.matchday}`,
        category: 'stock-market',
        title: trigger === 'half-season' ? 'Half-Season Stock Market Review' : 'Season-End Club Market Valuation',
        titleFa: trigger === 'half-season' ? 'به‌روزرسانی بازار سهام در نیم‌فصل' : 'به‌روزرسانی پایان فصل بورس باشگاه‌ها',
        body: `Share prices updated across all ${totalClubsCount} clubs based on table rank, finances, and supporter mood (${ownedCount} holdings).`,
        bodyFa: `قیمت سهام ${totalClubsCount} باشگاه بر اساس عملکرد ورزشی، وضعیت مالی و رضایت هواداران به‌روزرسانی شد (${ownedCount} سهم در سبد شما).`,
        season: state.season,
        matchday: Math.min(18, state.matchday),
        read: false,
        actionTab: 'stock-market',
      });
    }
  }

  return {
    ...state,
    notifications: nextNotifications.slice(0, 50),
    stockMarket: {
      ...market,
      personalBalance,
      totalDividendsEarned,
      stocks: nextStocks,
      transactions: nextTransactions.slice(0, 80),
      lastUpdatedMatchday: Math.min(18, state.matchday),
      lastUpdatedSeason: state.season,
    },
  };
}

// ─── Takeover Negotiations ────────────────────────────────────────────────────

export function initiateTakeoverNegotiation(
  state: CareerState,
  clubId: string,
  targetTotalUserPct = 51,
  rng: () => number = Math.random
): { state: CareerState; negotiation?: TakeoverNegotiation; error?: string } {
  const market = ensureStockMarketState(state);
  const profile = market.stocks[clubId];
  const club = state.clubs[clubId];
  if (!profile || !club) return { state, error: 'Club not found.' };

  const clampedTarget = Math.min(90, Math.max(25, roundPct(targetTotalUserPct)));
  if (profile.userPct >= clampedTarget) {
    return { state, error: `You already own ${profile.userPct.toFixed(1)}% of ${club.name}.` };
  }

  const existing = market.takeovers.find(
    (t) => t.clubId === clubId && (t.status === 'active' || t.status === 'countered' || t.status === 'agreed-pending-confirm')
  );
  if (existing) {
    return { state, error: `A takeover negotiation with ${club.name} is already underway.` };
  }

  const additionalPctNeeded = roundPct(clampedTarget - profile.userPct);
  const availableInstitutionalPlusMajority = roundPct(
    profile.institutionalInvestorsPct + profile.majorityOwnerPct
  );
  if (additionalPctNeeded > availableInstitutionalPlusMajority + profile.publicFloatPct) {
    return { state, error: 'Insufficient locked shares available for this takeover target.' };
  }

  const sellerType: TakeoverNegotiation['sellerType'] =
    clampedTarget >= 51 || profile.institutionalInvestorsPct < additionalPctNeeded
      ? 'majority-owner'
      : 'institutional';

  const marketValueOfBlock = getPctCost(profile, additionalPctNeeded);
  const controlPremium = clampedTarget >= 51 ? 1.28 : 1.15;
  const dualClassPremium = profile.votingStructure === 'dual-class-founder' ? 1.12 : 1.0;
  const resistance = Math.min(
    92,
    Math.max(
      25,
      Math.round(
        35 +
          (profile.votingStructure === 'dual-class-founder' ? 22 : 0) +
          ((state.fans?.[clubId]?.loyalty ?? 70) > 80 ? 15 : 0) +
          (clampedTarget >= 51 ? 14 : 0)
      )
    )
  );
  const competingBidderPresent = rng() < (club.baseOvr >= 80 ? 0.45 : 0.25);
  const baseAskingAmount = Math.round(
    marketValueOfBlock * controlPremium * dualClassPremium * (competingBidderPresent ? 1.09 : 1)
  );
  const assumedDebt = Math.round(profile.debt * (additionalPctNeeded / 100));

  const neg: TakeoverNegotiation = {
    id: `takeover-${clubId}-${Date.now()}`,
    clubId,
    clubName: club.name,
    targetTotalUserPct: clampedTarget,
    additionalPctNeeded,
    sellerType,
    sellerName: sellerType === 'majority-owner' ? profile.majorityOwnerName : 'Institutional Investors Syndicate',
    baseAskingAmount,
    currentDemandAmount: baseAskingAmount,
    userOfferAmount: Math.round(baseAskingAmount * 0.88),
    assumedDebt,
    competingBidderPresent,
    shareholderResistance: resistance,
    round: 1,
    maxRounds: 4,
    status: 'active',
    agreementSummaryEn: `Acquisition of ${additionalPctNeeded.toFixed(1)}% voting shares in ${club.name} (+ €${(assumedDebt / 1_000_000).toFixed(1)}M attributable club debt liability).`,
    agreementSummaryFa: `تملک ${additionalPctNeeded.toFixed(1)}٪ سهام دارای حق رأی باشگاه ${club.name} (به همراه ${(assumedDebt / 1_000_000).toFixed(1)} میلیون یورو بدهی سهم‌الشرکه باشگاه).`,
    history: [
      {
        round: 1,
        actor: 'board',
        amount: baseAskingAmount,
        noteEn: `Opening board valuation: €${(baseAskingAmount / 1_000_000).toFixed(2)}M (${competingBidderPresent ? 'competing consortium active' : 'exclusive talks'}).`,
        noteFa: `قیمت پیشنهادی هیئت‌مدیره: ${(baseAskingAmount / 1_000_000).toFixed(2)} میلیون یورو.`,
      },
    ],
  };

  return {
    negotiation: neg,
    state: {
      ...state,
      stockMarket: {
        ...market,
        takeovers: [neg, ...market.takeovers].slice(0, 20),
      },
    },
  };
}

export function submitTakeoverOffer(
  state: CareerState,
  takeoverId: string,
  offerAmount: number,
  rng: () => number = Math.random
): { state: CareerState; negotiation?: TakeoverNegotiation; error?: string } {
  const market = ensureStockMarketState(state);
  const existing = market.takeovers.find((t) => t.id === takeoverId);
  if (!existing) return { state, error: 'Takeover negotiation not found.' };
  if (existing.status === 'completed' || existing.status === 'rejected' || existing.status === 'withdrawn') {
    return { state, error: 'This takeover negotiation is already closed.' };
  }
  if (offerAmount > market.personalBalance) {
    return { state, error: 'Your personal capital is lower than this takeover bid.' };
  }

  const nextRound = existing.round + 1;
  const acceptanceThreshold =
    existing.currentDemandAmount * (0.91 + existing.shareholderResistance * 0.0007);

  let nextStatus: TakeoverNegotiation['status'] = existing.status;
  let nextDemand = existing.currentDemandAmount;
  let noteEn = '';
  let noteFa = '';

  if (offerAmount < existing.baseAskingAmount * 0.62) {
    nextStatus = 'rejected';
    noteEn = 'Board & shareholders rejected the bid as severely undervaluing the club.';
    noteFa = 'هیئت‌مدیره پیشنهاد را به دلیل فاصله زیاد با ارزش واقعی باشگاه رد کرد.';
  } else if (offerAmount >= acceptanceThreshold) {
    nextStatus = 'agreed-pending-confirm';
    nextDemand = offerAmount;
    noteEn = `Terms agreed at €${(offerAmount / 1_000_000).toFixed(2)}M! Ready for Final Takeover Confirmation.`;
    noteFa = `توافق اولیه با مبلغ ${(offerAmount / 1_000_000).toFixed(2)} میلیون یورو انجام شد! آماده تایید نهایی.`;
  } else if (nextRound > existing.maxRounds) {
    nextStatus = 'rejected';
    noteEn = 'Shareholders ended takeover talks after final round without agreement.';
    noteFa = 'مذاکرات تصاحب پس از پایان مهلت به نتیجه نرسید.';
  } else {
    nextStatus = 'countered';
    const concession = 0.35 + rng() * 0.25;
    nextDemand = Math.max(
      offerAmount + 250_000,
      Math.round(existing.currentDemandAmount - (existing.currentDemandAmount - offerAmount) * concession)
    );
    noteEn = `Board countered at €${(nextDemand / 1_000_000).toFixed(2)}M (${existing.competingBidderPresent ? 'rival bid pressure' : 'shareholder approval requirement'}).`;
    noteFa = `پیشنهاد متقابل هیئت‌مدیره: ${(nextDemand / 1_000_000).toFixed(2)} میلیون یورو.`;
  }

  const updated: TakeoverNegotiation = {
    ...existing,
    round: nextRound,
    userOfferAmount: offerAmount,
    currentDemandAmount: nextDemand,
    status: nextStatus,
    history: [
      ...existing.history,
      {
        round: nextRound,
        actor: 'user',
        amount: offerAmount,
        noteEn: `Submitted bid: €${(offerAmount / 1_000_000).toFixed(2)}M`,
        noteFa: `ارسال پیشنهاد ${(offerAmount / 1_000_000).toFixed(2)} میلیون یورو`,
      },
      {
        round: nextRound,
        actor: 'board',
        amount: nextDemand,
        noteEn,
        noteFa,
      },
    ],
  };

  return {
    negotiation: updated,
    state: {
      ...state,
      stockMarket: {
        ...market,
        takeovers: market.takeovers.map((t) => (t.id === takeoverId ? updated : t)),
      },
    },
  };
}

export function confirmTakeoverDeal(
  state: CareerState,
  takeoverId: string
): { state: CareerState; error?: string } {
  const market = ensureStockMarketState(state);
  const neg = market.takeovers.find((t) => t.id === takeoverId);
  if (!neg) return { state, error: 'Takeover negotiation not found.' };
  if (neg.status !== 'agreed-pending-confirm') {
    return { state, error: 'Agreement terms have not been reached yet.' };
  }
  const finalCost = neg.currentDemandAmount;
  if (market.personalBalance < finalCost) {
    return { state, error: 'Insufficient personal capital to finalize this takeover.' };
  }

  const prof = market.stocks[neg.clubId];
  const club = state.clubs[neg.clubId];
  if (!prof || !club) return { state, error: 'Club not found.' };

  // Reallocate needed shares cleanly so sum stays 100.0%
  let remaining = neg.additionalPctNeeded;
  let nextInst = prof.institutionalInvestorsPct;
  let nextMaj = prof.majorityOwnerPct;
  let nextFloat = prof.publicFloatPct;

  const takeFromInst = Math.min(nextInst, remaining);
  nextInst = roundPct(nextInst - takeFromInst);
  remaining = roundPct(remaining - takeFromInst);

  if (remaining > 0) {
    const takeFromMaj = Math.min(nextMaj, remaining);
    nextMaj = roundPct(nextMaj - takeFromMaj);
    remaining = roundPct(remaining - takeFromMaj);
  }
  if (remaining > 0) {
    const takeFromFloat = Math.min(nextFloat, remaining);
    nextFloat = roundPct(nextFloat - takeFromFloat);
    remaining = roundPct(remaining - takeFromFloat);
  }

  const nextUserPct = roundPct(100 - nextInst - nextMaj - nextFloat);
  const pricePerPct = Math.round(finalCost / Math.max(0.1, neg.additionalPctNeeded));
  const weightedAvg =
    nextUserPct > 0
      ? Math.round((prof.avgPurchasePricePerPct * prof.userPct + finalCost) / nextUserPct)
      : pricePerPct;

  const updatedProfile: ClubStockProfile = {
    ...prof,
    majorityOwnerPct: nextMaj,
    institutionalInvestorsPct: nextInst,
    publicFloatPct: nextFloat,
    userPct: nextUserPct,
    avgPurchasePricePerPct: weightedAvg,
    majorityOwnerName: nextUserPct >= 51 ? 'Your Holdings (Majority Owner)' : prof.majorityOwnerName,
    demandIndex: Math.min(95, prof.demandIndex + 12),
    lastDriverSummary: `Club takeover completed! You now control ${nextUserPct.toFixed(1)}% of ${club.name}.`,
    lastDriverSummaryFa: `تصاحب باشگاه کامل شد! اکنون ${nextUserPct.toFixed(1)}٪ مالکیت ${club.name} در اختیار شماست.`,
  };

  const completedNeg: TakeoverNegotiation = {
    ...neg,
    status: 'completed',
  };

  const tx: StockTransaction = {
    id: `stx-tk-${Date.now()}`,
    season: state.season,
    matchday: Math.min(18, state.matchday),
    clubId: club.id,
    clubName: club.name,
    type: 'takeover',
    sharesPct: neg.additionalPctNeeded,
    pricePerPct,
    totalAmount: -finalCost,
    note: `Takeover deal confirmed: acquired ${neg.additionalPctNeeded.toFixed(1)}% (now ${nextUserPct.toFixed(1)}%) of ${club.name}`,
    noteFa: `قرارداد تصاحب نهایی شد: خرید ${neg.additionalPctNeeded.toFixed(1)}٪ سهام ${club.name}`,
  };

  const nextOwnerControls = { ...market.ownerControls };
  const hasControl = hasClubControllingOwnership(updatedProfile);
  if (hasControl && !nextOwnerControls[club.id]) {
    nextOwnerControls[club.id] = createDefaultOwnerControl(club, state.userClubId, state);
  }

  const notif: GameNotification = {
    id: `notif-tk-${club.id}-${Date.now()}`,
    category: 'takeover',
    title: hasControl ? `Controlling Owner of ${club.name}!` : `Major Stake Acquired in ${club.name}`,
    titleFa: hasControl ? `مالکیت کنترلی ${club.name} به نام شما ثبت شد!` : `سهام عمده ${club.name} خریداری شد`,
    body: hasControl
      ? `You now hold ${nextUserPct.toFixed(1)}% and full Club Owner Management rights are unlocked.`
      : `Your ownership in ${club.name} reached ${nextUserPct.toFixed(1)}%.`,
    bodyFa: hasControl
      ? `اکنون ${nextUserPct.toFixed(1)}٪ سهام را در اختیار دارید و پنل مدیریت مالکیتی باز شد.`
      : `سهم شما در ${club.name} به ${nextUserPct.toFixed(1)}٪ رسید.`,
    season: state.season,
    matchday: Math.min(18, state.matchday),
    read: false,
    actionTab: hasControl ? 'owner-hub' : 'stock-market',
    relatedId: club.id,
  };

  let nextState: CareerState = {
    ...state,
    notifications: [notif, ...(state.notifications ?? [])].slice(0, 50),
    stockMarket: {
      ...market,
      personalBalance: market.personalBalance - finalCost,
      stocks: { ...market.stocks, [club.id]: updatedProfile },
      transactions: [tx, ...market.transactions].slice(0, 80),
      takeovers: market.takeovers.map((t) => (t.id === takeoverId ? completedNeg : t)),
      ownerControls: nextOwnerControls,
    },
  };

  // Trigger a major club takeover stock price reaction
  nextState = recalculateStockMarketPrices(nextState, 'event', {
    focusClubId: club.id,
    eventBoost: 0.06,
    reasonEn: 'Ownership Takeover & New Strategic Era',
    reasonFa: 'تغییر مالکیت و ورود به دوران مدیریتی جدید',
  });

  return { state: nextState };
}

export function withdrawTakeoverNegotiation(state: CareerState, takeoverId: string): CareerState {
  const market = ensureStockMarketState(state);
  return {
    ...state,
    stockMarket: {
      ...market,
      takeovers: market.takeovers.map((t) =>
        t.id === takeoverId ? { ...t, status: 'withdrawn' } : t
      ),
    },
  };
}

// ─── Club Owner Management Controls (Unlocked at Controlling Ownership) ──────

export function getOwnedMajorityClubs(state: CareerState): Club[] {
  const market = ensureStockMarketState(state);
  return Object.values(state.clubs).filter((c) => hasClubControllingOwnership(market.stocks[c.id]));
}

export function appointOwnedClubManager(
  state: CareerState,
  clubId: string,
  candidateIndex: number
): { state: CareerState; error?: string } {
  const market = ensureStockMarketState(state);
  if (!hasClubControllingOwnership(market.stocks[clubId])) {
    return { state, error: 'Controlling ownership (51%+, or 50% one-share-one-vote) required to appoint head coaches.' };
  }
  const club = state.clubs[clubId];
  if (!club) return { state, error: 'Club not found.' };
  const candidate = AI_COACH_CANDIDATES[candidateIndex % AI_COACH_CANDIDATES.length];
  const current = market.ownerControls[clubId] ?? createDefaultOwnerControl(club, state.userClubId, state);

  return {
    state: {
      ...state,
      stockMarket: {
        ...market,
        ownerControls: {
          ...market.ownerControls,
          [clubId]: {
            ...current,
            aiManagerName: candidate.name,
            aiManagerRating: candidate.rating,
            aiManagerSalary: candidate.salary,
            userIsHeadCoach: false,
          },
        },
      },
    },
  };
}

export function toggleOwnerCoachRole(
  state: CareerState,
  clubId: string,
  actAsHeadCoach: boolean
): { state: CareerState; error?: string } {
  const market = ensureStockMarketState(state);
  if (!hasClubControllingOwnership(market.stocks[clubId])) {
    return { state, error: 'Controlling ownership required.' };
  }
  const club = state.clubs[clubId];
  if (!club) return { state, error: 'Club not found.' };
  const current = market.ownerControls[clubId] ?? createDefaultOwnerControl(club, state.userClubId, state);

  const managerFullName = state.manager
    ? `${state.manager.firstName} ${state.manager.lastName}`.trim()
    : current.aiManagerName;

  return {
    state: {
      ...state,
      stockMarket: {
        ...market,
        ownerControls: {
          ...market.ownerControls,
          [clubId]: {
            ...current,
            userIsHeadCoach: actAsHeadCoach,
            aiManagerName: actAsHeadCoach ? managerFullName : current.aiManagerName,
          },
        },
      },
    },
  };
}

export function dismissOwnedClubManager(
  state: CareerState,
  clubId: string
): { state: CareerState; error?: string } {
  const market = ensureStockMarketState(state);
  if (!hasClubControllingOwnership(market.stocks[clubId])) {
    return { state, error: 'Controlling ownership required.' };
  }
  const club = state.clubs[clubId];
  if (!club) return { state, error: 'Club not found.' };
  const current = market.ownerControls[clubId] ?? createDefaultOwnerControl(club, state.userClubId, state);
  const severance = current.aiManagerSalary * 6;
  const nextBudget = Math.max(0, club.budget - severance);

  return {
    state: {
      ...state,
      clubs: {
        ...state.clubs,
        [clubId]: { ...club, budget: nextBudget },
      },
      stockMarket: {
        ...market,
        ownerControls: {
          ...market.ownerControls,
          [clubId]: {
            ...current,
            aiManagerName: `${club.shortName} Interim Caretaker`,
            aiManagerRating: 72,
            aiManagerSalary: 16_000,
            userIsHeadCoach: false,
          },
        },
      },
    },
  };
}

export function hireClubDirector(
  state: CareerState,
  clubId: string,
  role: ClubDirectorRole,
  candidateIndex = 0
): { state: CareerState; error?: string } {
  const market = ensureStockMarketState(state);
  if (!hasClubControllingOwnership(market.stocks[clubId])) {
    return { state, error: 'Controlling ownership required.' };
  }
  const club = state.clubs[clubId];
  if (!club) return { state, error: 'Club not found.' };

  const pool = DIRECTOR_CANDIDATES[role];
  const pick = pool[candidateIndex % pool.length];
  const director: ClubDirectorStaff = { role, ...pick };
  const current = market.ownerControls[clubId] ?? createDefaultOwnerControl(club, state.userClubId, state);

  return {
    state: {
      ...state,
      stockMarket: {
        ...market,
        ownerControls: {
          ...market.ownerControls,
          [clubId]: {
            ...current,
            directors: {
              ...current.directors,
              [role]: director,
            },
          },
        },
      },
    },
  };
}

export function dismissClubDirector(
  state: CareerState,
  clubId: string,
  role: ClubDirectorRole
): { state: CareerState; error?: string } {
  const market = ensureStockMarketState(state);
  if (!hasClubControllingOwnership(market.stocks[clubId])) {
    return { state, error: 'Controlling ownership required.' };
  }
  const club = state.clubs[clubId];
  if (!club) return { state, error: 'Club not found.' };
  const current = market.ownerControls[clubId] ?? createDefaultOwnerControl(club, state.userClubId, state);
  const nextDirs = { ...current.directors };
  delete nextDirs[role];

  return {
    state: {
      ...state,
      stockMarket: {
        ...market,
        ownerControls: {
          ...market.ownerControls,
          [clubId]: {
            ...current,
            directors: nextDirs,
          },
        },
      },
    },
  };
}

export function setOwnedClubDirectionAndBudget(
  state: CareerState,
  clubId: string,
  direction: ClubStrategicDirection,
  approvedTransferBudgetPct: number
): { state: CareerState; error?: string } {
  const market = ensureStockMarketState(state);
  if (!hasClubControllingOwnership(market.stocks[clubId])) {
    return { state, error: 'Controlling ownership required.' };
  }
  const club = state.clubs[clubId];
  if (!club) return { state, error: 'Club not found.' };
  const current = market.ownerControls[clubId] ?? createDefaultOwnerControl(club, state.userClubId, state);
  const clampedPct = Math.min(160, Math.max(50, Math.round(approvedTransferBudgetPct)));

  return {
    state: {
      ...state,
      stockMarket: {
        ...market,
        ownerControls: {
          ...market.ownerControls,
          [clubId]: {
            ...current,
            strategicDirection: direction,
            approvedTransferBudgetPct: clampedPct,
          },
        },
      },
    },
  };
}

export function computePersonalCapitalInjectionAmount(
  personalBalance: number,
  pct: 10 | 25 | 50
): number {
  if (!Number.isFinite(personalBalance) || personalBalance <= 0) return 0;
  const computed = Math.floor(personalBalance * (pct / 100));
  return Math.max(0, Math.min(Math.floor(personalBalance), computed));
}

function formatInjectionCompactEn(amount: number): string {
  if (amount >= 1_000_000_000) return `€${(amount / 1_000_000_000).toFixed(2)}B`;
  if (amount >= 1_000_000) return `€${(amount / 1_000_000).toFixed(2)}M`;
  return `€${Math.round(amount / 1_000)}K`;
}

function formatInjectionCompactFa(amount: number): string {
  if (amount >= 1_000_000_000) return `${(amount / 1_000_000_000).toFixed(2)} میلیارد یورو`;
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(2)} میلیون یورو`;
  return `${Math.round(amount / 1_000)} هزار یورو`;
}

export function injectPersonalCapitalToOwnedClub(
  state: CareerState,
  clubId: string,
  amount: number
): { state: CareerState; error?: string } {
  const market = ensureStockMarketState(state);
  if (!hasClubControllingOwnership(market.stocks[clubId])) {
    return { state, error: 'Controlling ownership required to inject club capital.' };
  }
  const club = state.clubs[clubId];
  if (!club) return { state, error: 'Club not found.' };
  const cleanAmount = Math.round(amount);
  if (cleanAmount <= 0 || cleanAmount > market.personalBalance) {
    return { state, error: 'Insufficient personal capital for this injection.' };
  }

  const current = market.ownerControls[clubId] ?? createDefaultOwnerControl(club, state.userClubId, state);
  const tx: StockTransaction = {
    id: `stx-inj-${Date.now()}`,
    season: state.season,
    matchday: Math.min(18, state.matchday),
    clubId,
    clubName: club.name,
    type: 'capital-injection',
    sharesPct: 0,
    pricePerPct: 0,
    totalAmount: -cleanAmount,
    note: `Owner injected ${formatInjectionCompactEn(cleanAmount)} personal funds into ${club.shortName} transfer budget`,
    noteFa: `تزریق ${formatInjectionCompactFa(cleanAmount)} سرمایه شخصی به بودجه ${club.shortName}`,
  };

  let nextState: CareerState = {
    ...state,
    clubs: {
      ...state.clubs,
      [clubId]: {
        ...club,
        budget: club.budget + cleanAmount,
      },
    },
    stockMarket: {
      ...market,
      personalBalance: market.personalBalance - cleanAmount,
      transactions: [tx, ...market.transactions].slice(0, 80),
      ownerControls: {
        ...market.ownerControls,
        [clubId]: {
          ...current,
          totalPersonalCapitalInjected: current.totalPersonalCapitalInjected + cleanAmount,
        },
      },
    },
  };

  nextState = recalculateStockMarketPrices(nextState, 'event', {
    focusClubId: clubId,
    eventBoost: 0.03,
    reasonEn: 'Owner Capital Injection Strengthened Finances',
    reasonFa: 'تزریق سرمایه مالک وضعیت مالی باشگاه را تقویت کرد',
  });

  return { state: nextState };
}

export function repayOwnedClubDebt(
  state: CareerState,
  clubId: string,
  amount: number
): { state: CareerState; error?: string } {
  const market = ensureStockMarketState(state);
  if (!hasClubControllingOwnership(market.stocks[clubId])) {
    return { state, error: 'Controlling ownership required.' };
  }
  const prof = market.stocks[clubId];
  const club = state.clubs[clubId];
  if (!prof || !club) return { state, error: 'Club not found.' };
  const pay = Math.min(prof.debt, Math.round(amount));
  if (pay <= 0) return { state, error: 'No debt remaining to repay.' };
  if (pay > market.personalBalance) return { state, error: 'Insufficient personal capital.' };

  let nextState: CareerState = {
    ...state,
    stockMarket: {
      ...market,
      personalBalance: market.personalBalance - pay,
      stocks: {
        ...market.stocks,
        [clubId]: {
          ...prof,
          debt: prof.debt - pay,
        },
      },
    },
  };

  nextState = recalculateStockMarketPrices(nextState, 'event', {
    focusClubId: clubId,
    eventBoost: 0.04,
    reasonEn: 'Club Debt Reduced by Owner',
    reasonFa: 'کاهش بدهی باشگاه توسط مالک',
  });

  return { state: nextState };
}

export function getOwnedClubInfraCost(
  club: Club,
  currentLevel: number,
  kind: 'stadium' | 'training' | 'academy'
): number {
  const scale = Math.max(0.55, (club.baseOvr - 64) / 20);
  const root = kind === 'stadium' ? 5_800_000 : kind === 'training' ? 4_000_000 : 3_200_000;
  return Math.round((root * Math.pow(1.48, Math.max(0, currentLevel - 1)) * scale) / 100_000) * 100_000;
}

export function investOwnedClubInfrastructure(
  state: CareerState,
  clubId: string,
  kind: 'stadium' | 'training' | 'academy'
): { state: CareerState; error?: string } {
  const market = ensureStockMarketState(state);
  if (!hasClubControllingOwnership(market.stocks[clubId])) {
    return { state, error: 'Controlling ownership required to approve infrastructure expansion.' };
  }
  const club = state.clubs[clubId];
  if (!club) return { state, error: 'Club not found.' };

  const current = market.ownerControls[clubId] ?? createDefaultOwnerControl(club, state.userClubId, state);
  const curLv =
    kind === 'stadium'
      ? current.stadiumLevel ?? 1
      : kind === 'training'
        ? current.trainingLevel ?? 1
        : current.academyLevel ?? 1;
  if (curLv >= 5) {
    return { state, error: 'Facility is already at maximum Level 5.' };
  }

  const cost = getOwnedClubInfraCost(club, curLv, kind);
  if (club.budget < cost) {
    return { state, error: 'Insufficient club budget for this expansion. Inject capital or build reserves.' };
  }

  const nextLv = curLv + 1;
  const nextClub: Club = { ...club, budget: club.budget - cost };
  const nextCtrl: ClubOwnershipControlState = {
    ...current,
    stadiumLevel: kind === 'stadium' ? nextLv : current.stadiumLevel ?? 1,
    trainingLevel: kind === 'training' ? nextLv : current.trainingLevel ?? 1,
    academyLevel: kind === 'academy' ? nextLv : current.academyLevel ?? 1,
  };

  let nextMgmt = state.clubManagement;
  let nextAcademy = state.youthAcademy;
  let nextReps = state.clubReputations;
  if (clubId === state.userClubId) {
    if (kind === 'stadium' && nextMgmt) {
      nextMgmt = { ...nextMgmt, stadiumLevel: nextLv };
    } else if (kind === 'academy' && nextAcademy) {
      nextAcademy = { ...nextAcademy, facilityLevel: nextLv };
    }
  }
  if (nextReps && nextReps[clubId] && kind === 'training') {
    nextReps = {
      ...nextReps,
      [clubId]: {
        ...nextReps[clubId],
        trainingLevel: nextLv,
      },
    };
  }

  const labelEn =
    kind === 'stadium' ? 'Stadium Expansion' : kind === 'training' ? 'Training Complex' : 'Youth Academy';
  const labelFa =
    kind === 'stadium' ? 'توسعه ورزشگاه' : kind === 'training' ? 'کمپ تمرینی' : 'آکادمی پایه';

  const finances =
    clubId === state.userClubId
      ? [
          {
            id: `fin-own-infra-${Date.now()}`,
            matchday: Math.min(18, state.matchday),
            season: state.season,
            category: (kind === 'stadium' ? 'Stadium Upgrade' : 'Club Upgrade') as CareerState['finances'][number]['category'],
            description: `Owner approved ${labelEn} Lv.${nextLv}`,
            amount: -cost,
          },
          ...state.finances,
        ]
      : state.finances;

  let nextState: CareerState = {
    ...state,
    clubs: { ...state.clubs, [clubId]: nextClub },
    clubManagement: nextMgmt,
    youthAcademy: nextAcademy,
    clubReputations: nextReps,
    finances,
    stockMarket: {
      ...market,
      ownerControls: {
        ...market.ownerControls,
        [clubId]: nextCtrl,
      },
    },
  };

  nextState = recalculateStockMarketPrices(nextState, 'event', {
    focusClubId: clubId,
    eventBoost: 0.045,
    reasonEn: `${labelEn} Upgraded to Level ${nextLv}`,
    reasonFa: `${labelFa} به سطح ${nextLv} ارتقا یافت`,
  });

  return { state: nextState };
}

export function approveOwnedClubSponsor(
  state: CareerState,
  clubId: string,
  packageId: string
): { state: CareerState; error?: string } {
  const market = ensureStockMarketState(state);
  if (!hasClubControllingOwnership(market.stocks[clubId])) {
    return { state, error: 'Controlling ownership required to approve major sponsorships.' };
  }
  const club = state.clubs[clubId];
  if (!club) return { state, error: 'Club not found.' };
  const pkg = OWNER_SPONSOR_PACKAGES.find((p) => p.id === packageId);
  if (!pkg) return { state, error: 'Sponsorship package not found.' };
  if (club.baseOvr < pkg.minOvr) {
    return { state, error: `${pkg.name} requires a minimum squad prestige of ${pkg.minOvr} OVR.` };
  }

  const current = market.ownerControls[clubId] ?? createDefaultOwnerControl(club, state.userClubId, state);
  if (current.sponsorName === pkg.name) {
    return { state, error: `${pkg.name} is already an active board partner.` };
  }

  const dirBonus = current.strategicDirection === 'global-brand' ? 1.2 : 1.0;
  const commBonus = current.directors.commercial ? 1.15 : 1.0;
  const scale = Math.max(0.65, 0.75 + (club.baseOvr - 70) * 0.03) * dirBonus * commBonus;
  const signingBonus = Math.round((pkg.signingBonusBase * scale) / 50_000) * 50_000;
  const weeklyBonus = Math.round((pkg.weeklyBonusBase * scale) / 10_000) * 10_000;

  const finances =
    clubId === state.userClubId
      ? [
          {
            id: `fin-own-sp-${Date.now()}`,
            matchday: Math.min(18, state.matchday),
            season: state.season,
            category: 'Commercial & Sponsors' as const,
            description: `Owner approved ${pkg.name} strategic sponsorship`,
            amount: signingBonus,
          },
          ...state.finances,
        ]
      : state.finances;

  let nextState: CareerState = {
    ...state,
    clubs: {
      ...state.clubs,
      [clubId]: {
        ...club,
        budget: club.budget + signingBonus,
      },
    },
    finances,
    stockMarket: {
      ...market,
      ownerControls: {
        ...market.ownerControls,
        [clubId]: {
          ...current,
          sponsorName: pkg.name,
          sponsorWeeklyBonus: weeklyBonus,
        },
      },
    },
  };

  nextState = recalculateStockMarketPrices(nextState, 'event', {
    focusClubId: clubId,
    eventBoost: 0.05,
    reasonEn: `Major Commercial Deal Signed with ${pkg.name}`,
    reasonFa: `قرارداد بزرگ تجاری با ${pkg.nameFa} امضا شد`,
  });

  return { state: nextState };
}

export function applyOwnerControlsMatchdayEffects(state: CareerState): CareerState {
  const market = ensureStockMarketState(state);
  const nextClubs = { ...state.clubs };
  const nextStocks = { ...market.stocks };
  const extraFinances: CareerState['finances'] = [];
  let changed = false;

  for (const [clubId, ctrl] of Object.entries(market.ownerControls)) {
    const prof = nextStocks[clubId];
    const club = nextClubs[clubId];
    if (!club || !prof || !hasClubControllingOwnership(prof)) continue;
    changed = true;

    const coachCost = ctrl.userIsHeadCoach ? 0 : ctrl.aiManagerSalary;
    const directorCost = Object.values(ctrl.directors).reduce(
      (sum, d) => sum + (d?.weeklySalary ?? 0),
      0
    );
    const commercialDirectorBoost = ctrl.directors.commercial
      ? Math.round(ctrl.directors.commercial.rating * 4_500)
      : 0;
    const globalBrandBoost = ctrl.strategicDirection === 'global-brand' ? 220_000 : 0;
    const sponsorBonus = ctrl.sponsorWeeklyBonus ?? 0;
    const budgetEfficiencyBoost =
      ctrl.approvedTransferBudgetPct >= 120 ? 120_000 : ctrl.approvedTransferBudgetPct <= 75 ? 160_000 : 0;

    const netWeeklyDelta =
      sponsorBonus + commercialDirectorBoost + globalBrandBoost + budgetEfficiencyBoost - coachCost - directorCost;

    let nextDebt = prof.debt;
    let debtPayment = 0;
    if (ctrl.strategicDirection === 'sustainable-growth' && prof.debt > 0 && club.budget + netWeeklyDelta > 10_000_000) {
      debtPayment = Math.min(prof.debt, Math.round(prof.debt * 0.025));
      nextDebt -= debtPayment;
    }

    nextClubs[clubId] = {
      ...club,
      budget: Math.max(0, club.budget + netWeeklyDelta - debtPayment),
    };
    nextStocks[clubId] = {
      ...prof,
      debt: nextDebt,
      demandIndex: Math.min(
        98,
        prof.demandIndex + (ctrl.strategicDirection === 'global-brand' ? 1 : 0)
      ),
    };

    if (clubId === state.userClubId && (directorCost > 0 || coachCost > 0 || sponsorBonus + commercialDirectorBoost > 0)) {
      extraFinances.push({
        id: `fin-own-wk-s${state.season}-md${state.matchday}`,
        matchday: Math.min(18, state.matchday),
        season: state.season,
        category: 'Commercial & Sponsors',
        description: `Board executive net balance (Partner/Director revenue vs staff salaries)`,
        amount: netWeeklyDelta,
      });
    }
  }

  if (!changed) return state;

  return {
    ...state,
    clubs: nextClubs,
    finances: [...extraFinances, ...state.finances],
    stockMarket: {
      ...market,
      stocks: nextStocks,
    },
  };
}

export const STOCK_MARKET_DIRECTOR_POOLS = DIRECTOR_CANDIDATES;
export const STOCK_MARKET_COACH_POOL = AI_COACH_CANDIDATES;
