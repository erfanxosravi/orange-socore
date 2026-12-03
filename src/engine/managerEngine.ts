import type {
  AppLanguage,
  CareerState,
  ManagerAvatarId,
  ManagerCareerHistoryEntry,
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
    labelEn: 'Touchline Suit',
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
    descEn: 'Seasoned touchline authority with calm composure',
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

export function ensureManagerProfile(state: CareerState): ManagerProfile {
  if (state.manager && state.manager.firstName && state.manager.lastName) {
    return state.manager;
  }
  const base = createDefaultManagerProfile();
  // Reconstruct stats from existing history/fixtures if migrating an older save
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
  return {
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
  isDerby = false
): ManagerProfile {
  const won = userGoals > oppGoals;
  const drew = userGoals === oppGoals;
  const repDelta = won ? (isDerby ? 2 : 1) : drew ? 0 : isDerby ? -2 : -1;

  return {
    ...manager,
    reputation: Math.max(30, Math.min(99, manager.reputation + repDelta)),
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

  return {
    ...manager,
    reputation: Math.max(35, Math.min(99, manager.reputation + repBoost)),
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
      : `Touchline Talk: ${name} keeps ${clubName} firmly in the title and European hunt.`;
  }
  return lang === 'fa'
    ? `پیام ${name} به هواداران ${clubName}: «تمرکز کامل روی بازی بعدی و بازگشت به مسیر پیروزی است.»`
    : `Manager's Word: ${name} rallies ${clubName} supporters ahead of a decisive run of fixtures.`;
}
