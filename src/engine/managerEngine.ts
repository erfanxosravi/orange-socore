import { createInitialClubManagement } from './clubOps';
import { getClubsForLeague, getLeagueDef } from './data';
import { buildDressingRoom } from './injuriesAndMorale';
import { generateDoubleRoundRobin } from './schedule';
import { createInitialYouthAcademy } from './youthAcademy';
import type {
  AppLanguage,
  CareerState,
  Club,
  Fixture,
  GameNotification,
  LeagueId,
  ManagerAvatarId,
  ManagerCareerHistoryEntry,
  ManagerContractInfo,
  ManagerJobOffer,
  ManagerProfile,
} from './types';

export interface ManagerAvatarOption {
  id: ManagerAvatarId;
  labelEn: string;
  labelFa: string;
  descEn: string;
  descFa: string;
  accent: string;
  initialsBg: string;
}

export const MANAGER_AVATARS: ManagerAvatarOption[] = [
  {
    id: 'classic-suit',
    labelEn: 'Orange Socor Suit',
    labelFa: 'کت‌وشلوار رسمی',
    descEn: 'Tailored dark blazer & championship poise',
    descFa: 'استایل رسمی کلاسیک کنار خط طولی',
    accent: '#f97316',
    initialsBg: '#1c1917',
  },
  {
    id: 'tracksuit',
    labelEn: 'Training Tracksuit',
    labelFa: 'گرمکن تمرینی',
    descEn: 'Hands-on modern pitchside coach',
    descFa: 'مربی پرانرژی و فعال در تمرین و مسابقه',
    accent: '#ea580c',
    initialsBg: '#262626',
  },
  {
    id: 'tactician',
    labelEn: 'Master Tactician',
    labelFa: 'مغز متفکر تاکتیکی',
    descEn: 'Analytical strategist with clipboard precision',
    descFa: 'تحلیلگر دقیق و استاد چیدمان‌های تاکتیکی',
    accent: '#fb923c',
    initialsBg: '#171717',
  },
  {
    id: 'modern-boss',
    labelEn: 'Modern Boss',
    labelFa: 'سرمربی مدرن',
    descEn: 'Sleek monochrome turtleneck & high-press aura',
    descFa: 'سبک مدرن اروپایی با رهبری قاطع',
    accent: '#f59e0b',
    initialsBg: '#1f1f1f',
  },
  {
    id: 'veteran-coach',
    labelEn: 'Veteran Commander',
    labelFa: 'مربی باتجربه',
    descEn: 'Seasoned Orange Socor authority with calm composure',
    descFa: 'آرامش و تجربه بالا در بازی‌های بزرگ',
    accent: '#d97706',
    initialsBg: '#27272a',
  },
  {
    id: 'legend',
    labelEn: 'Former Legend',
    labelFa: 'اسطوره سابق',
    descEn: 'Iconic ex-player commanding instant dressing-room respect',
    descFa: 'ستاره پیشین با احترام ویژه در رختکن',
    accent: '#f97316',
    initialsBg: '#292524',
  },
];

export interface ManagerNationalityOption {
  code: string;
  labelEn: string;
  labelFa: string;
}

export const MANAGER_NATIONALITIES: ManagerNationalityOption[] = [
  { code: 'IRN', labelEn: 'Iran', labelFa: 'ایران' },
  { code: 'ENG', labelEn: 'England', labelFa: 'انگلستان' },
  { code: 'ESP', labelEn: 'Spain', labelFa: 'اسپانیا' },
  { code: 'GER', labelEn: 'Germany', labelFa: 'آلمان' },
  { code: 'FRA', labelEn: 'France', labelFa: 'فرانسه' },
  { code: 'ITA', labelEn: 'Italy', labelFa: 'ایتالیا' },
  { code: 'POR', labelEn: 'Portugal', labelFa: 'پرتغال' },
  { code: 'TUR', labelEn: 'Turkey', labelFa: 'ترکیه' },
  { code: 'BRA', labelEn: 'Brazil', labelFa: 'برزیل' },
  { code: 'ARG', labelEn: 'Argentina', labelFa: 'آرژانتین' },
  { code: 'NED', labelEn: 'Netherlands', labelFa: 'هلند' },
  { code: 'JPN', labelEn: 'Japan', labelFa: 'ژاپن' },
  { code: 'KOR', labelEn: 'South Korea', labelFa: 'کره جنوبی' },
  { code: 'MAR', labelEn: 'Morocco', labelFa: 'مراکش' },
  { code: 'USA', labelEn: 'United States', labelFa: 'ایالات متحده' },
  { code: 'MEX', labelEn: 'Mexico', labelFa: 'مکزیک' },
  { code: 'CRO', labelEn: 'Croatia', labelFa: 'کرواسی' },
  { code: 'BEL', labelEn: 'Belgium', labelFa: 'بلژیک' },
];

export interface ManagerProfileInput {
  firstName: string;
  lastName: string;
  nationality: string;
  dateOfBirth?: string;
  avatarId?: ManagerAvatarId;
}

export function createDefaultManagerProfile(input?: Partial<ManagerProfileInput>): ManagerProfile {
  const firstName = input?.firstName?.trim() || 'Alex';
  const lastName = input?.lastName?.trim() || 'Mercer';
  const nationality = input?.nationality?.trim() || 'ENG';
  const dateOfBirth = input?.dateOfBirth?.trim() || undefined;
  const avatarId: ManagerAvatarId = input?.avatarId ?? 'classic-suit';

  return {
    firstName,
    lastName,
    nationality,
    dateOfBirth,
    avatarId,
    reputation: 64,
    joinedSeason: 1,
    stats: {
      matchesManaged: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      trophies: 0,
      leagueTitles: 0,
      continentalTitles: 0,
      playerMajorAwards: 0,
    },
    history: [],
  };
}

export function computeExpectedBoardGoal(club: Club): { en: string; fa: string } {
  const rank = club.objective.targetMaxRank;
  if (rank === 1) {
    return { en: 'Win the League Title', fa: 'قهرمانی در لیگ' };
  }
  if (rank <= 3) {
    return { en: `Finish Top ${rank} & UCL Qualification`, fa: `کسب رتبه Top ${rank} و سهمیه لیگ قهرمانان` };
  }
  if (rank <= 5) {
    return { en: `Finish Top ${rank} & European Football`, fa: `کسب رتبه Top ${rank} و سهمیه اروپایی` };
  }
  return { en: `Finish Top ${rank} & Secure Stability`, fa: `کسب رتبه Top ${rank} و ثبات در لیگ` };
}

export function ensureManagerContract(
  manager: ManagerProfile,
  club: Club,
  season: number
): ManagerProfile {
  if (manager.contract && manager.contract.clubId === club.id) {
    return manager;
  }
  const baseWeekly = Math.max(
    18_000,
    Math.round(((club.baseOvr * 650 + manager.reputation * 350) - 22_000) / 1_000) * 1_000
  );
  const exp = computeExpectedBoardGoal(club);
  const contract: ManagerContractInfo = {
    clubId: club.id,
    clubName: club.name,
    weeklySalary: baseWeekly,
    yearsRemaining: 3,
    signedSeason: season,
    boardExpectation: exp.en,
    boardExpectationFa: exp.fa,
    jobSecurity: 78,
  };
  return {
    ...manager,
    contract,
  };
}

export function ensureManagerProfile(state: CareerState): ManagerProfile {
  if (state.manager && state.manager.firstName && state.manager.lastName) {
    const club = state.clubs[state.userClubId];
    return club ? ensureManagerContract(state.manager, club, state.season) : state.manager;
  }
  const base = createDefaultManagerProfile();
  const playedUserFixtures = state.fixtures.filter(
    (f) => f.played && (f.homeClubId === state.userClubId || f.awayClubId === state.userClubId)
  );
  let wins = 0;
  let draws = 0;
  let losses = 0;
  let gf = 0;
  let ga = 0;
  for (const fx of playedUserFixtures) {
    const isHome = fx.homeClubId === state.userClubId;
    const ug = isHome ? fx.homeGoals : fx.awayGoals;
    const og = isHome ? fx.awayGoals : fx.homeGoals;
    gf += ug;
    ga += og;
    if (ug > og) wins++;
    else if (ug === og) draws++;
    else losses++;
  }
  const pastHistory: ManagerCareerHistoryEntry[] = (state.history ?? []).map((h) => ({
    season: h.season,
    clubId: state.userClubId,
    clubName: h.clubName,
    leagueName: h.leagueName,
    finalRank: h.finalRank,
    trophies: h.finalRank === 1 ? [`${h.leagueName} Title`] : [],
    highlight:
      h.finalRank === 1
        ? `Won ${h.leagueName} with ${h.points} pts`
        : `Finished #${h.finalRank} (${h.won}W-${h.drawn}D-${h.lost}L)`,
    highlightFa:
      h.finalRank === 1
        ? `قهرمانی در ${h.leagueName} با ${h.points} امتیاز`
        : `رتبه ${h.finalRank} (${h.won} برد، ${h.drawn} مساوی، ${h.lost} باخت)`,
  }));
  const leagueTitles = pastHistory.filter((h) => h.finalRank === 1).length;
  const built: ManagerProfile = {
    ...base,
    stats: {
      matchesManaged: playedUserFixtures.length + pastHistory.length * 18,
      wins,
      draws,
      losses,
      goalsFor: gf,
      goalsAgainst: ga,
      trophies: Math.max(state.trophiesWon ?? 0, leagueTitles),
      leagueTitles,
      continentalTitles: 0,
      playerMajorAwards: 0,
    },
    history: pastHistory,
  };
  const club = state.clubs[state.userClubId];
  return club ? ensureManagerContract(built, club, state.season) : built;
}

export function getManagerFullName(manager?: ManagerProfile): string {
  if (!manager) return 'Alex Mercer';
  const full = `${manager.firstName ?? ''} ${manager.lastName ?? ''}`.trim();
  return full.length > 0 ? full : 'Alex Mercer';
}

export function getManagerInitials(manager?: ManagerProfile): string {
  if (!manager) return 'AM';
  const f = (manager.firstName?.trim()[0] ?? 'A').toUpperCase();
  const l = (manager.lastName?.trim()[0] ?? 'M').toUpperCase();
  return `${f}${l}`;
}

export function getManagerNationalityLabel(code: string, lang: AppLanguage): string {
  const found = MANAGER_NATIONALITIES.find((n) => n.code === code);
  if (!found) return code;
  return lang === 'fa' ? found.labelFa : found.labelEn;
}

export function updateManagerProfile(
  state: CareerState,
  patch: Partial<ManagerProfileInput>
): { state: CareerState; error?: string } {
  const current = ensureManagerProfile(state);
  const firstName = patch.firstName !== undefined ? patch.firstName.trim() : current.firstName;
  const lastName = patch.lastName !== undefined ? patch.lastName.trim() : current.lastName;

  if (!firstName || !lastName) {
    return { state, error: 'First name and last name are required.' };
  }

  const updated: ManagerProfile = {
    ...current,
    firstName: firstName.slice(0, 28),
    lastName: lastName.slice(0, 28),
    nationality: patch.nationality?.trim() || current.nationality,
    dateOfBirth:
      patch.dateOfBirth !== undefined
        ? patch.dateOfBirth.trim() || undefined
        : current.dateOfBirth,
    avatarId: patch.avatarId ?? current.avatarId,
  };

  return {
    state: {
      ...state,
      manager: updated,
    },
  };
}

export function recordManagerMatchResult(
  manager: ManagerProfile,
  userGoals: number,
  oppGoals: number,
  isDerby = false,
  userRank?: number,
  targetMaxRank?: number
): ManagerProfile {
  const won = userGoals > oppGoals;
  const drew = userGoals === oppGoals;
  const repDelta = won ? (isDerby ? 2 : 1) : drew ? 0 : isDerby ? -2 : -1;

  let nextContract = manager.contract;
  if (nextContract) {
    let securityDelta = won ? 3 : drew ? 0 : -4;
    if (userRank && targetMaxRank) {
      if (userRank <= targetMaxRank) securityDelta += 1;
      else if (userRank > targetMaxRank + 2) securityDelta -= 2;
    }
    nextContract = {
      ...nextContract,
      jobSecurity: Math.max(15, Math.min(100, nextContract.jobSecurity + securityDelta)),
    };
  }

  return {
    ...manager,
    reputation: Math.max(30, Math.min(99, manager.reputation + repDelta)),
    contract: nextContract,
    stats: {
      ...manager.stats,
      matchesManaged: manager.stats.matchesManaged + 1,
      wins: manager.stats.wins + (won ? 1 : 0),
      draws: manager.stats.draws + (drew ? 1 : 0),
      losses: manager.stats.losses + (!won && !drew ? 1 : 0),
      goalsFor: manager.stats.goalsFor + userGoals,
      goalsAgainst: manager.stats.goalsAgainst + oppGoals,
    },
  };
}

export function extendManagerContract(
  state: CareerState
): { state: CareerState; success: boolean; messageEn: string; messageFa: string } {
  const manager = ensureManagerProfile(state);
  const club = state.clubs[state.userClubId];
  if (!club || !manager.contract) {
    return {
      state,
      success: false,
      messageEn: 'Contract details unavailable.',
      messageFa: 'اطلاعات قرارداد در دسترس نیست.',
    };
  }

  if (manager.contract.jobSecurity < 48) {
    return {
      state,
      success: false,
      messageEn: 'The board wants improved league results and higher job security (48%+) before extending.',
      messageFa: 'هیئت‌مدیره برای تمدید قرارداد خواستار نتایج بهتر و امنیت شغلی بالای ۴۸٪ است.',
    };
  }

  const raise = Math.round(
    (manager.contract.weeklySalary * (manager.reputation >= 78 ? 1.2 : 1.12)) / 1_000
  ) * 1_000;

  const updated: ManagerProfile = {
    ...manager,
    contract: {
      ...manager.contract,
      weeklySalary: raise,
      yearsRemaining: 3,
      signedSeason: state.season,
      jobSecurity: Math.min(100, manager.contract.jobSecurity + 10),
    },
  };

  return {
    state: {
      ...state,
      manager: updated,
    },
    success: true,
    messageEn: `Signed a fresh 3-year contract extension with ${club.shortName} at €${Math.round(raise / 1_000)}K/wk!`,
    messageFa: `قرارداد شما با ${club.shortName} به مدت ۳ سال با دستمزد هفتگی ${Math.round(raise / 1_000)}K یورو تمدید شد!`,
  };
}

export function recordManagerSeasonSummary(
  manager: ManagerProfile,
  entry: ManagerCareerHistoryEntry,
  wonLeague: boolean,
  continentalTrophiesWon: number,
  playerMajorAwardsWon: number
): ManagerProfile {
  const totalNewTrophies = (wonLeague ? 1 : 0) + continentalTrophiesWon;
  const repBoost =
    (wonLeague ? 6 : entry.finalRank <= 4 ? 2 : -2) +
    continentalTrophiesWon * 7 +
    Math.min(4, playerMajorAwardsWon);

  const nextContract = manager.contract
    ? {
        ...manager.contract,
        yearsRemaining: Math.max(1, manager.contract.yearsRemaining - 1),
      }
    : undefined;

  return {
    ...manager,
    reputation: Math.max(35, Math.min(99, manager.reputation + repBoost)),
    contract: nextContract,
    stats: {
      ...manager.stats,
      trophies: manager.stats.trophies + totalNewTrophies,
      leagueTitles: manager.stats.leagueTitles + (wonLeague ? 1 : 0),
      continentalTitles: manager.stats.continentalTitles + continentalTrophiesWon,
      playerMajorAwards: manager.stats.playerMajorAwards + playerMajorAwardsWon,
    },
    history: [entry, ...manager.history],
  };
}

function rankClubInLeagueFixtures(
  clubs: Club[],
  fixtures: Fixture[],
  targetClubId: string
): number {
  const table = new Map<string, { id: string; pts: number; gd: number; gf: number }>();
  for (const c of clubs) {
    table.set(c.id, { id: c.id, pts: 0, gd: 0, gf: 0 });
  }
  for (const fx of fixtures) {
    if (!fx.played) continue;
    const h = table.get(fx.homeClubId);
    const a = table.get(fx.awayClubId);
    if (!h || !a) continue;
    h.gf += fx.homeGoals;
    h.gd += fx.homeGoals - fx.awayGoals;
    a.gf += fx.awayGoals;
    a.gd += fx.awayGoals - fx.homeGoals;
    if (fx.homeGoals > fx.awayGoals) h.pts += 3;
    else if (fx.homeGoals < fx.awayGoals) a.pts += 3;
    else {
      h.pts += 1;
      a.pts += 1;
    }
  }
  const sorted = Array.from(table.values()).sort((x, y) => {
    if (y.pts !== x.pts) return y.pts - x.pts;
    if (y.gd !== x.gd) return y.gd - x.gd;
    return y.gf - x.gf;
  });
  const idx = sorted.findIndex((r) => r.id === targetClubId);
  return idx >= 0 ? idx + 1 : 5;
}

function describeFinancialStatus(budget: number): { en: string; fa: string } {
  if (budget >= 65_000_000) return { en: 'Wealthy / Elite', fa: 'ثروتمند و قدرتمند' };
  if (budget >= 30_000_000) return { en: 'Strong', fa: 'قوی و باثبات' };
  if (budget >= 14_000_000) return { en: 'Balanced', fa: 'متعادل' };
  return { en: 'Tight', fa: 'محدود' };
}

/**
 * Generates realistic managerial job offers from AI clubs across all 6 leagues
 * based on user manager reputation, trophies, win rate, and club expectations.
 */
export function generateManagerJobOffers(
  state: CareerState,
  rng: () => number = Math.random
): CareerState {
  const md = Math.min(18, state.matchday);
  if (md < 5 && state.season <= 1) return state;

  const manager = ensureManagerProfile(state);
  const existingOffers = state.managerOffers ?? [];
  const activeOfferClubIds = new Set(
    existingOffers
      .filter((o) => o.status === 'pending' || o.status === 'negotiated')
      .map((o) => o.clubId)
  );
  if (activeOfferClubIds.size >= 4) return state;

  const winRate =
    manager.stats.matchesManaged > 0
      ? manager.stats.wins / manager.stats.matchesManaged
      : 0.5;
  const hasTrophies = manager.stats.trophies > 0;

  // Big clubs expect proven track records; smaller clubs give high-potential bosses a chance
  const candidateClubs = Object.values(state.clubs).filter((club) => {
    if (club.id === state.userClubId) return false;
    if (activeOfferClubIds.has(club.id)) return false;

    const leagueClubs = getClubsForLeague(state.clubs, club.leagueId);
    const leagueFx = state.leagueFixtures?.[club.leagueId] ?? [];
    const clubRank = rankClubInLeagueFixtures(leagueClubs, leagueFx, club.id);
    const underperforming = clubRank > club.objective.targetMaxRank + 1;

    if (club.baseOvr >= 83) {
      return (manager.reputation >= 74 || hasTrophies) && winRate >= 0.45 && (underperforming || state.seasonComplete);
    }
    if (club.baseOvr >= 77) {
      return manager.reputation >= 64 && winRate >= 0.38 && (underperforming || rng() < 0.25);
    }
    return manager.reputation >= 56 && (underperforming || rng() < 0.35);
  });

  if (candidateClubs.length === 0) return state;
  if (!state.seasonComplete && rng() > 0.48) return state;

  const chosen = candidateClubs[Math.floor(rng() * candidateClubs.length)];
  const leagueDef = getLeagueDef(chosen.leagueId);
  const leagueClubs = getClubsForLeague(state.clubs, chosen.leagueId);
  const leagueFx = state.leagueFixtures?.[chosen.leagueId] ?? [];
  const clubRank = rankClubInLeagueFixtures(leagueClubs, leagueFx, chosen.id);
  const squadOvr = Math.round(
    chosen.squad.slice(0, 11).reduce((sum, p) => sum + p.rating, 0) / Math.max(1, Math.min(11, chosen.squad.length))
  );
  const finStatus = describeFinancialStatus(chosen.budget);
  const exp = computeExpectedBoardGoal(chosen);
  const clubRep = state.clubReputations?.[chosen.id]?.overallRep ?? chosen.baseOvr;

  const baseSalary = Math.max(
    22_000,
    Math.round(((chosen.baseOvr * 720 + manager.reputation * 360) - 21_000) / 1_000) * 1_000
  );
  const years = chosen.baseOvr >= 82 ? 3 : 2 + Math.floor(rng() * 2);

  const isElite = chosen.baseOvr >= 83;
  const reasonEn = isElite
    ? `${chosen.name} want an accomplished trophy-winning leader (${manager.reputation} Rep) to restore their dominance.`
    : `${chosen.name} view your tactical project as the ideal fit to climb from #${clubRank} in ${leagueDef.name}.`;
  const reasonFa = isElite
    ? `باشگاه بزرگ ${chosen.name} به دنبال سرمربی باتجربه و افتخارآفرین (اعتبار ${manager.reputation}) برای بازگشت به اوج است.`
    : `باشگاه ${chosen.name} شما را بهترین گزینه برای ارتقای جایگاه تیم از رتبه ${clubRank} در ${leagueDef.name} می‌داند.`;

  const offer: ManagerJobOffer = {
    id: `mjob-${state.season}-${md}-${chosen.id}`,
    clubId: chosen.id,
    clubName: chosen.name,
    clubShortName: chosen.shortName,
    primaryColor: chosen.primaryColor,
    secondaryColor: chosen.secondaryColor,
    leagueId: chosen.leagueId,
    leagueName: leagueDef.name,
    clubReputation: clubRep,
    leagueRank: clubRank,
    squadOvr,
    transferBudget: chosen.budget,
    financialStatus: finStatus.en,
    financialStatusFa: finStatus.fa,
    boardExpectation: exp.en,
    boardExpectationFa: exp.fa,
    proposedSalary: baseSalary,
    contractYears: years,
    status: 'pending',
    reason: reasonEn,
    reasonFa: reasonFa,
    createdSeason: state.season,
    createdMatchday: md,
  };

  const notif: GameNotification = {
    id: `notif-${offer.id}`,
    category: 'manager-offer',
    title: `Manager Job Offer: ${chosen.name}`,
    titleFa: `پیشنهاد سرمربی‌گری: ${chosen.name}`,
    body: `${chosen.name} (${leagueDef.name}) offered you a ${years}-year contract at €${Math.round(baseSalary / 1_000)}K/wk.`,
    bodyFa: `باشگاه ${chosen.name} (${leagueDef.name}) قرارداد ${years} ساله با دستمزد ${Math.round(baseSalary / 1_000)}K یورو پیشنهاد داد.`,
    season: state.season,
    matchday: md,
    read: false,
    actionTab: 'transfers',
    relatedId: offer.id,
  };

  return {
    ...state,
    managerOffers: [offer, ...existingOffers].slice(0, 14),
    notifications: [notif, ...(state.notifications ?? [])].slice(0, 40),
  };
}

export function negotiateManagerJobOffer(
  state: CareerState,
  offerId: string,
  desiredSalary: number,
  desiredYears: number
): { state: CareerState; accepted: boolean; messageEn: string; messageFa: string } {
  const offers = state.managerOffers ?? [];
  const target = offers.find((o) => o.id === offerId);
  if (!target) {
    return {
      state,
      accepted: false,
      messageEn: 'Job offer not found.',
      messageFa: 'پیشنهاد شغلی یافت نشد.',
    };
  }

  const maxSalary = Math.round((target.proposedSalary * 1.24) / 1_000) * 1_000;
  const clampedYears = Math.max(1, Math.min(5, desiredYears));

  if (desiredSalary > maxSalary * 1.15) {
    const rejected: ManagerJobOffer = { ...target, status: 'rejected' };
    return {
      accepted: false,
      messageEn: `${target.clubName} withdrew their offer due to excessive wage demands.`,
      messageFa: `${target.clubName} به دلیل درخواست دستمزد بسیار بالا پیشنهاد را پس گرفت.`,
      state: {
        ...state,
        managerOffers: offers.map((o) => (o.id === offerId ? rejected : o)),
      },
    };
  }

  const agreedSalary = Math.min(maxSalary, Math.max(18_000, desiredSalary));
  const updated: ManagerJobOffer = {
    ...target,
    proposedSalary: agreedSalary,
    contractYears: clampedYears,
    status: 'negotiated',
  };
  return {
    accepted: true,
    messageEn: `${target.clubName} revised terms to €${Math.round(agreedSalary / 1_000)}K/wk for ${clampedYears} years.`,
    messageFa: `${target.clubName} شرایط جدید (${Math.round(agreedSalary / 1_000)}K یورو در هفته، ${clampedYears} سال) را تأیید کرد.`,
    state: {
      ...state,
      managerOffers: offers.map((o) => (o.id === offerId ? updated : o)),
    },
  };
}

export function rejectManagerJobOffer(state: CareerState, offerId: string): CareerState {
  return {
    ...state,
    managerOffers: (state.managerOffers ?? []).map((o) =>
      o.id === offerId ? { ...o, status: 'rejected' } : o
    ),
  };
}

/**
 * Switches user manager to the offering club while keeping career history, trophies,
 * stats, and running league simulation intact across all 6 leagues.
 */
export function acceptManagerJobOffer(
  state: CareerState,
  offerId: string
): { state: CareerState; error?: string } {
  const offers = state.managerOffers ?? [];
  const offer = offers.find((o) => o.id === offerId);
  if (!offer) return { state, error: 'Job offer not found.' };
  const newClub = state.clubs[offer.clubId];
  if (!newClub) return { state, error: 'Offering club no longer exists.' };

  const oldClub = state.clubs[state.userClubId];
  const prevLeagueDef = getLeagueDef(state.leagueId);
  const currentManager = ensureManagerProfile(state);

  // Archive partial/current spell at oldClub if matches were played
  const oldLeagueClubs = getClubsForLeague(state.clubs, state.leagueId);
  const oldRank = rankClubInLeagueFixtures(oldLeagueClubs, state.fixtures, state.userClubId);
  const playedUserThisSeason = state.fixtures.filter(
    (f) => f.played && (f.homeClubId === state.userClubId || f.awayClubId === state.userClubId)
  ).length;

  const alreadyLoggedCurrent = currentManager.history.some(
    (h) => h.season === state.season && h.clubId === state.userClubId
  );

  const spellEntry: ManagerCareerHistoryEntry[] =
    oldClub && playedUserThisSeason > 0 && !alreadyLoggedCurrent
      ? [
          {
            season: state.season,
            clubId: oldClub.id,
            clubName: oldClub.name,
            leagueName: prevLeagueDef.name,
            finalRank: oldRank,
            trophies: [],
            highlight: `Managed ${oldClub.shortName} (${playedUserThisSeason} matches, #${oldRank}) before joining ${newClub.shortName}`,
            highlightFa: `هدایت ${oldClub.shortName} (${playedUserThisSeason} بازی، رتبه ${oldRank}) پیش از انتقال به ${newClub.shortName}`,
          },
        ]
      : [];

  const nextManager: ManagerProfile = {
    ...currentManager,
    joinedSeason: state.season,
    reputation: Math.min(99, currentManager.reputation + (newClub.baseOvr >= 81 ? 2 : 1)),
    history: [...spellEntry, ...currentManager.history],
    contract: {
      clubId: newClub.id,
      clubName: newClub.name,
      weeklySalary: offer.proposedSalary,
      yearsRemaining: offer.contractYears,
      signedSeason: state.season,
      boardExpectation: offer.boardExpectation,
      boardExpectationFa: offer.boardExpectationFa,
      jobSecurity: 82,
    },
  };

  // Switch active league fixtures cleanly using all-league fixture store
  const nextLeagueFixtures: Partial<Record<LeagueId, Fixture[]>> = {
    ...(state.leagueFixtures ?? {}),
    [state.leagueId]: state.fixtures,
  };
  let targetFixtures = nextLeagueFixtures[offer.leagueId];
  if (!targetFixtures || targetFixtures.length === 0) {
    targetFixtures = generateDoubleRoundRobin(getClubsForLeague(state.clubs, offer.leagueId));
    nextLeagueFixtures[offer.leagueId] = targetFixtures;
  }

  // Re-sync international competition user participation markers for new club
  let nextIntl = state.internationalCompetitions;
  if (nextIntl) {
    const updatedEditions = { ...nextIntl.editions };
    for (const [k, ed] of Object.entries(updatedEditions)) {
      const userIn = ed.participants.some((p) => p.id === newClub.id);
      updatedEditions[k as keyof typeof updatedEditions] = {
        ...ed,
        userParticipating: userIn,
        userStatus: userIn ? (ed.championId === newClub.id ? 'Champions!' : 'Active Participant') : 'Not Qualified',
        userStatusFa: userIn ? (ed.championId === newClub.id ? 'قهرمان!' : 'حاضر در رقابت') : 'غایب در این دوره',
      };
    }
    nextIntl = { ...nextIntl, editions: updatedEditions };
  }

  // Mark offer accepted and dismiss remaining offers cleanly
  const nextOffers = offers.map((o) =>
    o.id === offerId ? { ...o, status: 'accepted' as const } : o.status === 'pending' || o.status === 'negotiated' ? { ...o, status: 'expired' as const } : o
  );

  const appointNotif: GameNotification = {
    id: `notif-appointed-${state.season}-${state.matchday}-${newClub.id}`,
    category: 'manager-offer',
    title: `Appointed Manager of ${newClub.name}!`,
    titleFa: `انتصاب به عنوان سرمربی ${newClub.name}!`,
    body: `Welcome to ${newClub.stadium}! The board expects you to ${offer.boardExpectation.toLowerCase()}.`,
    bodyFa: `به ورزشگاه ${newClub.stadium} خوش آمدید! هدف هیئت‌مدیره: ${offer.boardExpectationFa}.`,
    season: state.season,
    matchday: Math.min(18, state.matchday),
    read: false,
    actionTab: 'club',
  };

  return {
    state: {
      ...state,
      leagueId: offer.leagueId,
      userClubId: newClub.id,
      fixtures: targetFixtures,
      leagueFixtures: nextLeagueFixtures,
      manager: nextManager,
      clubManagement: createInitialClubManagement(newClub),
      youthAcademy: createInitialYouthAcademy(newClub, state.season),
      dressingRoom: buildDressingRoom(newClub),
      internationalCompetitions: nextIntl,
      activeLoans: (state.activeLoans ?? []).map((l) => ({
        ...l,
        direction: l.toClubId === newClub.id ? ('in' as const) : ('out' as const),
      })),
      transferOffers: (state.transferOffers ?? []).map((o) =>
        o.status === 'pending' || o.status === 'countered' ? { ...o, status: 'expired' as const } : o
      ),
      playerTransferRequests: [],
      managerOffers: nextOffers,
      notifications: [appointNotif, ...(state.notifications ?? [])].slice(0, 40),
    },
  };
}

/**
 * Simulates AI club managerial hiring and firing decisions across leagues when
 * clubs drastically underperform expectations.
 */
export function simulateAiManagerMovements(
  state: CareerState,
  rng: () => number = Math.random
): CareerState {
  const md = Math.min(18, state.matchday);
  if (md < 6 || md % 3 !== 0) return state;

  const struggling = Object.values(state.clubs).filter((club) => {
    if (club.id === state.userClubId) return false;
    const lClubs = getClubsForLeague(state.clubs, club.leagueId);
    const fx = state.leagueFixtures?.[club.leagueId] ?? [];
    const rank = rankClubInLeagueFixtures(lClubs, fx, club.id);
    return rank >= club.objective.targetMaxRank + 4;
  });

  if (struggling.length === 0 || rng() > 0.55) return state;
  const picked = struggling[Math.floor(rng() * struggling.length)];

  // New manager bounce slightly lifts squad morale
  const updatedClub: Club = {
    ...picked,
    squad: picked.squad.map((p) => ({
      ...p,
      morale: Math.min(86, (p.morale ?? 65) + 5),
    })),
  };

  const newsNotif: GameNotification = {
    id: `notif-aimgr-${state.season}-${md}-${picked.id}`,
    category: 'ai-manager',
    title: `Manager Change at ${picked.shortName}`,
    titleFa: `تغییر سرمربی در ${picked.shortName}`,
    body: `${picked.name} dismissed their head coach after poor form and appointed a new tactician.`,
    bodyFa: `باشگاه ${picked.name} پس از نتایج ضعیف سرمربی خود را برکنار کرد و مربی جدیدی برگزید.`,
    season: state.season,
    matchday: md,
    read: false,
  };

  return {
    ...state,
    clubs: {
      ...state.clubs,
      [picked.id]: updatedClub,
    },
    notifications: [newsNotif, ...(state.notifications ?? [])].slice(0, 40),
  };
}

export function buildManagerPressHeadline(
  manager: ManagerProfile,
  clubName: string,
  rank: number,
  matchday: number,
  lang: AppLanguage
): string {
  const name = getManagerFullName(manager);
  if (matchday <= 1) {
    return lang === 'fa'
      ? `نشست خبری ${name}: «با ${clubName} برای فتح جام‌های داخلی و بین‌المللی آماده‌ایم.»`
      : `Press Conference: ${name} vows to guide ${clubName} to domestic and international glory.`;
  }
  if (rank === 1) {
    return lang === 'fa'
      ? `تمجید رسانه‌ها از ${name}: ${clubName} با اقتدار در صدر جدول می‌تازد.`
      : `Media Praise: ${name}'s ${clubName} set the pace at the top of the table.`;
  }
  if (rank <= 3) {
    return lang === 'fa'
      ? `گفت‌وگو با ${name}: ${clubName} همچنان مدعی جدی کورس قهرمانی و سهمیه اروپاست.`
      : `Orange Socor Talk: ${name} keeps ${clubName} firmly in the title and European hunt.`;
  }
  return lang === 'fa'
    ? `پیام ${name} به هواداران ${clubName}: «تمرکز کامل روی بازی بعدی و بازگشت به مسیر پیروزی است.»`
    : `Manager's Word: ${name} rallies ${clubName} supporters ahead of a decisive run of fixtures.`;
}
