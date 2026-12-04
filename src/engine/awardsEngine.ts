import { GLOBAL_NON_UEFA_CLUBS, INTERNATIONAL_COMPETITIONS } from './internationalCompetitions';
import { getManagerFullName } from './managerEngine';
import type {
  AwardCeremonyEdition,
  AwardNewsNotification,
  AwardNominee,
  AwardResult,
  CareerState,
  Club,
  ConfederationId,
  GlobalAwardCategory,
  GlobalAwardId,
  GlobalAwardsState,
  GlobalRankingsSnapshot,
  InternationalCompetitionsState,
  ManagerProfile,
  Player,
  PlayerCareerAchievements,
  Position,
} from './types';

export interface GlobalAwardDef {
  id: GlobalAwardId;
  category: GlobalAwardCategory;
  nameEn: string;
  nameFa: string;
  subtitleEn: string;
  subtitleFa: string;
  isGoldenBoot?: boolean;
  isBestPlayer?: boolean;
}

export const GLOBAL_AWARDS: Record<GlobalAwardId, GlobalAwardDef> = {
  // European Awards (6)
  'ballon-dor': {
    id: 'ballon-dor',
    category: 'europe',
    nameEn: "Ballon d'Or",
    nameFa: 'توپ طلا (Ballon d\'Or)',
    subtitleEn: 'Most prestigious individual honor in world football',
    subtitleFa: 'معتبرترین جایزه فردی فوتبال جهان',
    isBestPlayer: true,
  },
  'european-golden-shoe': {
    id: 'european-golden-shoe',
    category: 'europe',
    nameEn: 'European Golden Shoe',
    nameFa: 'کفش طلای اروپا',
    subtitleEn: 'Leading goalscorer across European domestic leagues',
    subtitleFa: 'بهترین گلزن لیگ‌های داخلی اروپا',
    isGoldenBoot: true,
  },
  'uefa-poty': {
    id: 'uefa-poty',
    category: 'europe',
    nameEn: "UEFA Men's Player of the Year",
    nameFa: 'بهترین بازیکن سال اروپا (UEFA)',
    subtitleEn: 'Best overall performer playing for a European club',
    subtitleFa: 'برترین بازیکن شاغل در باشگاه‌های اروپایی',
    isBestPlayer: true,
  },
  'ucl-pots': {
    id: 'ucl-pots',
    category: 'europe',
    nameEn: 'UEFA Champions League Player of the Season',
    nameFa: 'بهترین بازیکن فصل لیگ قهرمانان اروپا',
    subtitleEn: 'Standout star of the UEFA Champions League campaign',
    subtitleFa: 'درخشان‌ترین ستاره فصل لیگ قهرمانان اروپا',
    isBestPlayer: true,
  },
  'golden-boy': {
    id: 'golden-boy',
    category: 'europe',
    nameEn: 'Golden Boy',
    nameFa: 'پسر طلایی (Golden Boy)',
    subtitleEn: 'Best U21 rising star in world football',
    subtitleFa: 'بهترین بازیکن زیر ۲۱ سال فوتبال',
  },
  'european-golden-boy': {
    id: 'european-golden-boy',
    category: 'europe',
    nameEn: 'European Golden Boy Award',
    nameFa: 'جایزه پسر طلایی اروپا',
    subtitleEn: 'Outstanding U21 breakout talent in European leagues',
    subtitleFa: 'پدیده برتر زیر ۲۱ سال لیگ‌های اروپایی',
  },

  // Asian Awards (3)
  'afc-poty': {
    id: 'afc-poty',
    category: 'asia',
    nameEn: 'AFC Player of the Year',
    nameFa: 'مرد سال فوتبال آسیا (AFC)',
    subtitleEn: 'Best Asian player competing inside AFC Asian clubs',
    subtitleFa: 'بهترین بازیکن آسیایی شاغل در باشگاه‌های آسیا',
    isBestPlayer: true,
  },
  'afc-intl-poty': {
    id: 'afc-intl-poty',
    category: 'asia',
    nameEn: 'AFC Asian International Player of the Year',
    nameFa: 'بهترین لژیونر سال آسیا',
    subtitleEn: 'Best Asian player starring outside Asia in top global leagues',
    subtitleFa: 'برترین بازیکن آسیایی شاغل در لیگ‌های خارج از آسیا',
    isBestPlayer: true,
  },
  'best-asian-young': {
    id: 'best-asian-young',
    category: 'asia',
    nameEn: 'Best Asian Young Player',
    nameFa: 'بهترین بازیکن جوان سال آسیا',
    subtitleEn: 'Top U21 Asian talent across Asian and European football',
    subtitleFa: 'برترین استعداد زیر ۲۱ سال فوتبال آسیا',
  },

  // Global Awards (7)
  'fifa-the-best': {
    id: 'fifa-the-best',
    category: 'global',
    nameEn: "FIFA The Best Men's Player",
    nameFa: 'بهترین بازیکن سال فیفا (The Best)',
    subtitleEn: 'Global excellence across club leagues & international cups',
    subtitleFa: 'برترین بازیکن سال جهان بر اساس عملکرد باشگاهی و قاره‌ای',
    isBestPlayer: true,
  },
  'fifa-puskas': {
    id: 'fifa-puskas',
    category: 'global',
    nameEn: 'FIFA Puskás Award',
    nameFa: 'جایزه پوشکاش فیفا',
    subtitleEn: 'Most spectacular goal & attacking brilliance of the season',
    subtitleFa: 'زیباترین گل و درخشان‌ترین حرکت تهاجمی فصل',
  },
  'world-golden-boot': {
    id: 'world-golden-boot',
    category: 'global',
    nameEn: 'World Golden Boot',
    nameFa: 'کفش طلای جهان',
    subtitleEn: 'Top combined goalscorer across domestic and international play',
    subtitleFa: 'برترین گلزن مجموع رقابت‌های داخلی و بین‌المللی جهان',
    isGoldenBoot: true,
  },
  'best-goalkeeper': {
    id: 'best-goalkeeper',
    category: 'global',
    nameEn: 'Best Goalkeeper Award',
    nameFa: 'بهترین دروازه‌بان جهان',
    subtitleEn: 'Evaluated on clean sheets, saves, and big-match reliability',
    subtitleFa: 'بر اساس کلین‌شیت، مهارها و درخشش در بازی‌های بزرگ',
  },
  'best-defender': {
    id: 'best-defender',
    category: 'global',
    nameEn: 'Best Defender Award',
    nameFa: 'بهترین مدافع جهان',
    subtitleEn: 'Evaluated on defensive solidity, clean sheets, and consistency',
    subtitleFa: 'بر اساس استحکام دفاعی، کلین‌شیت و ثبات در طول فصل',
  },
  'best-midfielder': {
    id: 'best-midfielder',
    category: 'global',
    nameEn: 'Best Midfielder Award',
    nameFa: 'بهترین هافبک جهان',
    subtitleEn: 'Evaluated on assists, creativity, passing, and match control',
    subtitleFa: 'بر اساس پاس گل، خلاقیت، کنترل میانه میدان و تأثیرگذاری',
  },
  'best-young-player': {
    id: 'best-young-player',
    category: 'global',
    nameEn: 'Best Young Player Award',
    nameFa: 'بهترین بازیکن جوان جهان',
    subtitleEn: 'Top global U21 prodigy across all confederations',
    subtitleFa: 'برترین پدیده زیر ۲۱ سال در سراسر فوتبال جهان',
  },
};

export const GLOBAL_AWARD_LIST: GlobalAwardDef[] = Object.values(GLOBAL_AWARDS);

const NATIONALITY_TO_CONFEDERATION: Record<string, ConfederationId> = {
  // Asia (AFC)
  IRN: 'AFC',
  JPN: 'AFC',
  KOR: 'AFC',
  KSA: 'AFC',
  QAT: 'AFC',
  UAE: 'AFC',
  AUS: 'AFC',
  UZB: 'AFC',
  IRQ: 'AFC',
  JOR: 'AFC',
  CHN: 'AFC',
  // South America (CONMEBOL)
  BRA: 'CONMEBOL',
  ARG: 'CONMEBOL',
  URU: 'CONMEBOL',
  COL: 'CONMEBOL',
  CHI: 'CONMEBOL',
  ECU: 'CONMEBOL',
  PAR: 'CONMEBOL',
  VEN: 'CONMEBOL',
  PER: 'CONMEBOL',
  // Africa (CAF)
  EGY: 'CAF',
  MAR: 'CAF',
  SEN: 'CAF',
  NGA: 'CAF',
  CIV: 'CAF',
  ALG: 'CAF',
  TUN: 'CAF',
  GHA: 'CAF',
  CMR: 'CAF',
  MLI: 'CAF',
  RSA: 'CAF',
  GAB: 'CAF',
  COD: 'CAF',
  GUI: 'CAF',
  ANG: 'CAF',
  // North America (CONCACAF)
  USA: 'CONCACAF',
  MEX: 'CONCACAF',
  CAN: 'CONCACAF',
  JAM: 'CONCACAF',
  CRC: 'CONCACAF',
  PAN: 'CONCACAF',
};

export function getConfederationForNationality(nat: string): ConfederationId {
  return NATIONALITY_TO_CONFEDERATION[nat.toUpperCase()] ?? 'UEFA';
}

export function ensurePlayerAchievements(player: Player): PlayerCareerAchievements {
  if (player.achievements) return player.achievements;
  const age = player.age;
  const r = player.rating;
  const leagueTitles =
    r >= 87 && age >= 25
      ? Math.min(6, Math.floor((age - 21) / 3))
      : r >= 82 && age >= 26
        ? Math.min(3, Math.floor((age - 23) / 4))
        : 0;
  const uclTitles = r >= 88 && age >= 26 ? Math.min(3, Math.floor((age - 23) / 5)) : 0;
  const personalRecords: string[] = [];
  const personalRecordsFa: string[] = [];
  if (r >= 88) {
    personalRecords.push(`World-Class Peak Rating (${player.peakRating ?? r} OVR)`);
    personalRecordsFa.push(`اوج سطح جهانی (قدرت ${player.peakRating ?? r})`);
  }
  return {
    individualAwards: [],
    goldenBoots: 0,
    bestPlayerAwards: 0,
    leagueTitles,
    championsLeagueTitles: uclTitles,
    internationalTrophies: uclTitles,
    personalRecords,
    personalRecordsFa,
  };
}

// Curated global benchmark players (Asian international stars, young Asian prospects, etc.)
// merged cleanly if not already on a domestic club squad so Asian & global awards always have rich authentic nominees!
interface GlobalBenchmarkStar {
  id: string;
  name: string;
  clubId: string;
  clubName: string;
  shortName: string;
  primaryColor: string;
  nationality: string;
  clubConfederation: ConfederationId;
  position: Position;
  age: number;
  rating: number;
  baseGoals: number;
  baseAssists: number;
  baseCleanSheets: number;
}

const GLOBAL_BENCHMARK_STARS: GlobalBenchmarkStar[] = [
  {
    id: 'ext-taremi',
    name: 'Mehdi Taremi',
    clubId: 'ext-inter',
    clubName: 'Inter Milan',
    shortName: 'INT',
    primaryColor: '#1d4ed8',
    nationality: 'IRN',
    clubConfederation: 'UEFA',
    position: 'FWD',
    age: 32,
    rating: 82,
    baseGoals: 11,
    baseAssists: 6,
    baseCleanSheets: 0,
  },
  {
    id: 'ext-kubo',
    name: 'Takefusa Kubo',
    clubId: 'ext-rso',
    clubName: 'Real Sociedad',
    shortName: 'RSO',
    primaryColor: '#2563eb',
    nationality: 'JPN',
    clubConfederation: 'UEFA',
    position: 'FWD',
    age: 23,
    rating: 83,
    baseGoals: 9,
    baseAssists: 9,
    baseCleanSheets: 0,
  },
  {
    id: 'ext-saeid-y',
    name: 'Yasin Salmani',
    clubId: 'afc-persepolis',
    clubName: 'Persepolis FC',
    shortName: 'PRS',
    primaryColor: '#dc2626',
    nationality: 'IRN',
    clubConfederation: 'AFC',
    position: 'MID',
    age: 20,
    rating: 77,
    baseGoals: 5,
    baseAssists: 8,
    baseCleanSheets: 0,
  },
  {
    id: 'ext-yang',
    name: 'Yang Min-hyeok',
    clubId: 'afc-ulsan',
    clubName: 'Ulsan HD',
    shortName: 'ULS',
    primaryColor: '#1d4ed8',
    nationality: 'KOR',
    clubConfederation: 'AFC',
    position: 'FWD',
    age: 19,
    rating: 78,
    baseGoals: 9,
    baseAssists: 6,
    baseCleanSheets: 0,
  },
  {
    id: 'ext-fayzullaev',
    name: 'Abbosbek Fayzullaev',
    clubId: 'afc-hilal',
    clubName: 'Al-Hilal',
    shortName: 'HIL',
    primaryColor: '#1d4ed8',
    nationality: 'UZB',
    clubConfederation: 'AFC',
    position: 'MID',
    age: 21,
    rating: 79,
    baseGoals: 7,
    baseAssists: 9,
    baseCleanSheets: 0,
  },
  {
    id: 'ext-pulisic',
    name: 'Christian Pulisic',
    clubId: 'ext-milan',
    clubName: 'AC Milan',
    shortName: 'MIL',
    primaryColor: '#dc2626',
    nationality: 'USA',
    clubConfederation: 'UEFA',
    position: 'FWD',
    age: 26,
    rating: 84,
    baseGoals: 12,
    baseAssists: 8,
    baseCleanSheets: 0,
  },
];

interface EvaluatedPlayer extends AwardNominee {
  clubConfederation: ConfederationId;
  inUcl: boolean;
  uclGoals: number;
  wonUcl: boolean;
  wonLeague: boolean;
  wonContinental: boolean;
  isDomesticClub: boolean;
}

function buildEvaluatedPlayerPool(
  clubs: Record<string, Club>,
  userClubId: string,
  intlState?: InternationalCompetitionsState,
  leagueChampionClubId?: string,
  matchday = 18
): EvaluatedPlayer[] {
  const pool: EvaluatedPlayer[] = [];
  const seenNames = new Set<string>();
  const progressFactor = Math.max(0.25, Math.min(1, matchday / 18));

  // Build quick lookup of international participants, champions, and scorers
  const uclEdition = intlState?.editions?.ucl;
  const uclClubIds = new Set(uclEdition?.participants.map((p) => p.id) ?? []);
  const uclScorersMap = new Map<string, number>();
  for (const sc of uclEdition?.topScorers ?? []) {
    uclScorersMap.set(sc.playerId, sc.goals);
  }
  const intlScorersMap = new Map<string, number>();
  const clubTrophiesThisSeason = new Map<string, string[]>();
  const clubWonUcl = new Set<string>();
  const clubWonContinental = new Set<string>();

  if (leagueChampionClubId) {
    clubTrophiesThisSeason.set(leagueChampionClubId, ['Domestic League']);
  }

  if (intlState) {
    for (const [compId, ed] of Object.entries(intlState.editions)) {
      for (const sc of ed.topScorers) {
        intlScorersMap.set(sc.playerId, (intlScorersMap.get(sc.playerId) ?? 0) + sc.goals);
      }
      if (ed.championId) {
        const def = INTERNATIONAL_COMPETITIONS[compId as keyof typeof INTERNATIONAL_COMPETITIONS];
        const prev = clubTrophiesThisSeason.get(ed.championId) ?? [];
        prev.push(def.nameEn);
        clubTrophiesThisSeason.set(ed.championId, prev);
        clubWonContinental.add(ed.championId);
        if (compId === 'ucl') clubWonUcl.add(ed.championId);
      }
    }
  }

  // 1. All real players across all 60 European clubs (starting XI + key contributors)
  for (const club of Object.values(clubs)) {
    const trophies = clubTrophiesThisSeason.get(club.id) ?? [];
    const inUcl = uclClubIds.has(club.id);
    const wonUcl = clubWonUcl.has(club.id);
    const wonLeague = club.id === leagueChampionClubId;
    const wonContinental = clubWonContinental.has(club.id);

    // Note: clubs outside user's active domestic league don't play user's domestic fixtures,
    // so we derive deterministic season-equivalent stats for them scaled by matchday & OVR!
    const hasPlayedDomestic = club.squad.some((p) => p.appearances > 0);

    for (let idx = 0; idx < club.squad.length; idx++) {
      const p = club.squad[idx];
      seenNames.add(p.name.toLowerCase());
      const isStarter = idx < 11;
      const uclGoals = uclScorersMap.get(p.id) ?? 0;
      const intlGoals = Math.max(p.internationalGoals ?? 0, intlScorersMap.get(p.id) ?? 0);

      let apps = p.appearances;
      let goals = p.goals;
      let assists = p.assists;
      let cleanSheets = p.cleanSheets ?? 0;

      if (!hasPlayedDomestic && isStarter) {
        // Deterministic season-equivalent stats for clubs in the other 5 European leagues
        const seedHash = (p.name.length * 13 + p.rating * 7 + p.shirtNumber * 5) % 11;
        apps = Math.max(1, Math.round(16 * progressFactor));
        if (p.position === 'FWD') {
          goals = Math.max(0, Math.round(((p.rating - 71) * 0.85 + seedHash * 0.25) * progressFactor));
          assists = Math.max(0, Math.round(((p.rating - 73) * 0.36 + (seedHash % 5) * 0.3) * progressFactor));
        } else if (p.position === 'MID') {
          goals = Math.max(0, Math.round(((p.rating - 74) * 0.42 + (seedHash % 4) * 0.25) * progressFactor));
          assists = Math.max(0, Math.round(((p.rating - 71) * 0.58 + (seedHash % 6) * 0.25) * progressFactor));
        } else if (p.position === 'DEF') {
          goals = Math.max(0, Math.round(((p.rating - 78) * 0.22 + (seedHash % 3) * 0.2) * progressFactor));
          assists = Math.max(0, Math.round(((p.rating - 75) * 0.28 + (seedHash % 4) * 0.2) * progressFactor));
          cleanSheets = Math.max(0, Math.round(((p.rating - 71) * 0.52 + (seedHash % 3) * 0.3) * progressFactor));
        } else {
          cleanSheets = Math.max(0, Math.round(((p.rating - 70) * 0.58 + (seedHash % 4) * 0.3) * progressFactor));
        }
      }

      const avgMatchRating =
        p.matchRatingSum && p.appearances > 0
          ? Number((p.matchRatingSum / p.appearances).toFixed(2))
          : Number(
              Math.min(
                9.4,
                Math.max(
                  6.2,
                  6.55 +
                    (p.rating - 74) * 0.085 +
                    goals * 0.04 +
                    assists * 0.035 +
                    cleanSheets * 0.045 +
                    intlGoals * 0.06
                )
              ).toFixed(2)
            );

      const baseScore = computeOverallPerformanceScore({
        position: p.position,
        rating: p.rating,
        goals,
        assists,
        appearances: apps,
        cleanSheets,
        avgMatchRating,
        internationalGoals: intlGoals,
        wonLeague,
        wonUcl,
        wonContinental,
      });

      pool.push({
        playerId: p.id,
        playerName: p.name,
        clubId: club.id,
        clubName: club.name,
        shortName: club.shortName,
        primaryColor: club.primaryColor,
        nationality: p.nationality,
        confederation: getConfederationForNationality(p.nationality),
        clubConfederation: 'UEFA',
        position: p.position,
        age: p.age,
        rating: p.rating,
        goals,
        assists,
        appearances: apps,
        cleanSheets,
        avgMatchRating,
        internationalGoals: intlGoals,
        trophiesWonSeason: trophies,
        score: baseScore,
        isUserClubPlayer: club.id === userClubId,
        inUcl,
        uclGoals,
        wonUcl,
        wonLeague,
        wonContinental,
        isDomesticClub: true,
      });
    }
  }

  // 2. Non-UEFA continental club stars (AFC, CONMEBOL, CAF, CONCACAF)
  for (const confed of ['AFC', 'CONMEBOL', 'CAF', 'CONCACAF'] as const) {
    for (const club of GLOBAL_NON_UEFA_CLUBS[confed]) {
      if (seenNames.has(club.starPlayerName.toLowerCase())) continue;
      seenNames.add(club.starPlayerName.toLowerCase());
      const pid = `${club.id}-star`;
      const intlGoals = intlScorersMap.get(pid) ?? 0;
      const trophies = clubTrophiesThisSeason.get(club.id) ?? [];
      const wonContinental = clubWonContinental.has(club.id);
      const apps = Math.max(1, Math.round(17 * progressFactor));
      const goals =
        club.starPlayerPos === 'FWD'
          ? Math.round(((club.starPlayerOvr - 70) * 0.88 + 2) * progressFactor)
          : club.starPlayerPos === 'MID'
            ? Math.round(((club.starPlayerOvr - 72) * 0.45 + 1) * progressFactor)
            : club.starPlayerPos === 'DEF'
              ? Math.round(2 * progressFactor)
              : 0;
      const assists =
        club.starPlayerPos === 'MID'
          ? Math.round(((club.starPlayerOvr - 70) * 0.6) * progressFactor)
          : club.starPlayerPos === 'FWD'
            ? Math.round(((club.starPlayerOvr - 72) * 0.38) * progressFactor)
            : club.starPlayerPos === 'DEF'
              ? Math.round(3 * progressFactor)
              : 0;
      const cleanSheets =
        club.starPlayerPos === 'GK' || club.starPlayerPos === 'DEF'
          ? Math.round(((club.starPlayerOvr - 69) * 0.55) * progressFactor)
          : 0;
      const avgMatchRating = Number(
        Math.min(
          9.1,
          6.6 + (club.starPlayerOvr - 73) * 0.08 + goals * 0.035 + intlGoals * 0.06
        ).toFixed(2)
      );
      const score = computeOverallPerformanceScore({
        position: club.starPlayerPos,
        rating: club.starPlayerOvr,
        goals,
        assists,
        appearances: apps,
        cleanSheets,
        avgMatchRating,
        internationalGoals: intlGoals,
        wonLeague: false,
        wonUcl: false,
        wonContinental,
      });

      pool.push({
        playerId: pid,
        playerName: club.starPlayerName,
        clubId: club.id,
        clubName: club.name,
        shortName: club.shortName,
        primaryColor: club.primaryColor,
        nationality: club.starPlayerNat,
        confederation: getConfederationForNationality(club.starPlayerNat),
        clubConfederation: confed,
        position: club.starPlayerPos,
        age: club.starPlayerAge,
        rating: club.starPlayerOvr,
        goals,
        assists,
        appearances: apps,
        cleanSheets,
        avgMatchRating,
        internationalGoals: intlGoals,
        trophiesWonSeason: trophies,
        score,
        isUserClubPlayer: false,
        inUcl: false,
        uclGoals: 0,
        wonUcl: false,
        wonLeague: false,
        wonContinental,
        isDomesticClub: false,
      });
    }
  }

  // 3. Additional global benchmark stars (ensures Asian International & Asian Young Player always have real nominees)
  for (const star of GLOBAL_BENCHMARK_STARS) {
    if (seenNames.has(star.name.toLowerCase())) continue;
    seenNames.add(star.name.toLowerCase());
    const goals = Math.round(star.baseGoals * progressFactor);
    const assists = Math.round(star.baseAssists * progressFactor);
    const cleanSheets = Math.round(star.baseCleanSheets * progressFactor);
    const apps = Math.max(1, Math.round(16 * progressFactor));
    const avgMatchRating = Number(
      Math.min(8.9, 6.65 + (star.rating - 74) * 0.08 + goals * 0.035 + assists * 0.03).toFixed(2)
    );
    const score = computeOverallPerformanceScore({
      position: star.position,
      rating: star.rating,
      goals,
      assists,
      appearances: apps,
      cleanSheets,
      avgMatchRating,
      internationalGoals: Math.round(2 * progressFactor),
      wonLeague: false,
      wonUcl: false,
      wonContinental: false,
    });
    pool.push({
      playerId: star.id,
      playerName: star.name,
      clubId: star.clubId,
      clubName: star.clubName,
      shortName: star.shortName,
      primaryColor: star.primaryColor,
      nationality: star.nationality,
      confederation: getConfederationForNationality(star.nationality),
      clubConfederation: star.clubConfederation,
      position: star.position,
      age: star.age,
      rating: star.rating,
      goals,
      assists,
      appearances: apps,
      cleanSheets,
      avgMatchRating,
      internationalGoals: Math.round(2 * progressFactor),
      trophiesWonSeason: [],
      score,
      isUserClubPlayer: false,
      inUcl: star.clubConfederation === 'UEFA',
      uclGoals: star.clubConfederation === 'UEFA' ? Math.round(2 * progressFactor) : 0,
      wonUcl: false,
      wonLeague: false,
      wonContinental: false,
      isDomesticClub: false,
    });
  }

  return pool;
}

export function computeOverallPerformanceScore(input: {
  position: Position;
  rating: number;
  goals: number;
  assists: number;
  appearances: number;
  cleanSheets: number;
  avgMatchRating: number;
  internationalGoals: number;
  wonLeague: boolean;
  wonUcl: boolean;
  wonContinental: boolean;
}): number {
  const consistency = Math.min(18, input.appearances) * 0.9;
  const ratingComponent = input.rating * 1.15 + input.avgMatchRating * 11;
  const trophyBonus =
    (input.wonUcl ? 18 : 0) + (input.wonLeague ? 11 : 0) + (input.wonContinental ? 10 : 0);

  let roleScore = 0;
  if (input.position === 'FWD') {
    roleScore =
      input.goals * 4.4 +
      input.assists * 2.4 +
      input.internationalGoals * 4.5 +
      input.avgMatchRating * 2.5;
  } else if (input.position === 'MID') {
    roleScore =
      input.assists * 4.2 +
      input.goals * 3.1 +
      input.internationalGoals * 3.6 +
      input.avgMatchRating * 3.2;
  } else if (input.position === 'DEF') {
    roleScore =
      input.cleanSheets * 3.4 +
      input.goals * 2.4 +
      input.assists * 2.4 +
      input.avgMatchRating * 2.4;
  } else {
    // GK
    roleScore = input.cleanSheets * 3.6 + input.avgMatchRating * 2.4;
  }

  return Number((ratingComponent + roleScore + consistency + trophyBonus).toFixed(2));
}

function scoreCandidateForAward(awardId: GlobalAwardId, p: EvaluatedPlayer): number | null {
  switch (awardId) {
    case 'ballon-dor':
      return (
        p.score +
        (p.wonUcl ? 16 : 0) +
        (p.wonLeague ? 9 : 0) +
        p.uclGoals * 2.8 +
        (p.clubConfederation === 'UEFA' ? 6 : 0)
      );
    case 'fifa-the-best':
      return (
        p.score +
        p.avgMatchRating * 4 +
        (p.wonContinental ? 12 : 0) +
        (p.wonLeague ? 8 : 0) +
        p.internationalGoals * 2.2
      );
    case 'european-golden-shoe':
      if (p.clubConfederation !== 'UEFA') return null;
      return p.goals * 10 + p.assists * 0.4 + p.rating * 0.1;
    case 'world-golden-boot':
      return (p.goals + p.internationalGoals) * 10 + p.assists * 0.4 + p.rating * 0.1;
    case 'uefa-poty':
      if (p.clubConfederation !== 'UEFA') return null;
      return p.score + (p.wonUcl ? 18 : 0) + p.uclGoals * 3.2;
    case 'ucl-pots':
      if (!p.inUcl) return null;
      return (
        p.score * 0.65 +
        p.uclGoals * 12 +
        (p.wonUcl ? 24 : 0) +
        p.rating * 0.8
      );
    case 'golden-boy':
      if (p.age > 21) return null;
      return p.score + (22 - p.age) * 1.5;
    case 'european-golden-boy':
      if (p.age > 21 || p.clubConfederation !== 'UEFA') return null;
      return p.score + (22 - p.age) * 1.5 + (p.inUcl ? 5 : 0);
    case 'afc-poty':
      if (p.confederation !== 'AFC' || p.clubConfederation !== 'AFC') return null;
      return p.score + (p.wonContinental ? 15 : 0) + p.internationalGoals * 3.5;
    case 'afc-intl-poty':
      if (p.confederation !== 'AFC' || p.clubConfederation === 'AFC') return null;
      return p.score + (p.clubConfederation === 'UEFA' ? 8 : 0) + p.internationalGoals * 2.5;
    case 'best-asian-young':
      if (p.confederation !== 'AFC' || p.age > 21) return null;
      return p.score + (22 - p.age) * 2;
    case 'fifa-puskas':
      if (p.goals + p.internationalGoals <= 0) return null;
      // Rewards prolific attacking flair & decisive goal threat deterministically
      return (
        (p.goals + p.internationalGoals) * 4.2 +
        p.assists * 2.4 +
        p.rating * 0.9 +
        (p.position === 'MID' ? 5 : p.position === 'FWD' ? 4 : 2)
      );
    case 'best-goalkeeper':
      if (p.position !== 'GK') return null;
      return p.cleanSheets * 7.5 + p.rating * 1.6 + p.avgMatchRating * 10 + (p.wonUcl ? 14 : 0) + (p.wonLeague ? 8 : 0);
    case 'best-defender':
      if (p.position !== 'DEF') return null;
      return (
        p.cleanSheets * 5.8 +
        p.rating * 1.5 +
        p.avgMatchRating * 10 +
        p.goals * 2.5 +
        p.assists * 2.5 +
        (p.wonUcl ? 14 : 0) +
        (p.wonLeague ? 8 : 0)
      );
    case 'best-midfielder':
      if (p.position !== 'MID') return null;
      return (
        p.assists * 5.5 +
        p.goals * 3.2 +
        p.rating * 1.45 +
        p.avgMatchRating * 11 +
        (p.wonUcl ? 14 : 0) +
        (p.wonLeague ? 8 : 0)
      );
    case 'best-young-player':
      if (p.age > 21) return null;
      return p.score + p.goals * 1.5 + p.assists * 1.5 + (22 - p.age) * 1.2;
  }
}

function toNominee(p: EvaluatedPlayer, awardScore: number): AwardNominee {
  return {
    playerId: p.playerId,
    playerName: p.playerName,
    clubId: p.clubId,
    clubName: p.clubName,
    shortName: p.shortName,
    primaryColor: p.primaryColor,
    nationality: p.nationality,
    confederation: p.confederation,
    position: p.position,
    age: p.age,
    rating: p.rating,
    goals: p.goals,
    assists: p.assists,
    appearances: p.appearances,
    cleanSheets: p.cleanSheets,
    avgMatchRating: p.avgMatchRating,
    internationalGoals: p.internationalGoals,
    trophiesWonSeason: p.trophiesWonSeason,
    score: Number(awardScore.toFixed(1)),
    isUserClubPlayer: p.isUserClubPlayer,
  };
}

const rankingsCache = new WeakMap<Record<string, Club>, Map<string, GlobalRankingsSnapshot>>();
const projectedAwardsCache = new WeakMap<Record<string, Club>, Map<string, AwardResult[]>>();

export function computeGlobalRankings(
  clubs: Record<string, Club>,
  userClubId: string,
  season: number,
  intlState?: InternationalCompetitionsState,
  leagueChampionClubId?: string,
  matchday = 18
): GlobalRankingsSnapshot {
  const key = `${userClubId}|${season}|${leagueChampionClubId ?? ''}|${matchday}`;
  let clubCache = rankingsCache.get(clubs);
  if (!intlState) {
    const cached = clubCache?.get(key);
    if (cached) return cached;
  }
  const pool = buildEvaluatedPlayerPool(clubs, userClubId, intlState, leagueChampionClubId, matchday);
  const rankSlice = (items: EvaluatedPlayer[], limit = 10): AwardNominee[] =>
    [...items]
      .sort((a, b) => b.score - a.score || b.rating - a.rating || b.goals - a.goals)
      .slice(0, limit)
      .map((p) => toNominee(p, p.score));

  const result: GlobalRankingsSnapshot = {
    season,
    world: rankSlice(pool, 15),
    europe: rankSlice(pool.filter((p) => p.confederation === 'UEFA'), 10),
    asia: rankSlice(pool.filter((p) => p.confederation === 'AFC'), 10),
    africa: rankSlice(pool.filter((p) => p.confederation === 'CAF'), 10),
    southAmerica: rankSlice(pool.filter((p) => p.confederation === 'CONMEBOL'), 10),
    northAmerica: rankSlice(pool.filter((p) => p.confederation === 'CONCACAF'), 10),
    young: rankSlice(pool.filter((p) => p.age <= 21), 10),
    byPosition: {
      GK: rankSlice(pool.filter((p) => p.position === 'GK'), 8),
      DEF: rankSlice(pool.filter((p) => p.position === 'DEF'), 8),
      MID: rankSlice(pool.filter((p) => p.position === 'MID'), 8),
      FWD: rankSlice(pool.filter((p) => p.position === 'FWD'), 8),
    },
  };
  if (!intlState) {
    if (!clubCache) {
      clubCache = new Map();
      rankingsCache.set(clubs, clubCache);
    }
    clubCache.set(key, result);
  }
  return result;
}

export function createInitialGlobalAwardsState(
  clubs: Record<string, Club>,
  userClubId: string,
  season: number,
  intlState?: InternationalCompetitionsState
): GlobalAwardsState {
  const currentRankings = computeGlobalRankings(clubs, userClubId, season, intlState, undefined, 1);
  return {
    currentRankings,
    ceremonyHistory: [],
    news: [],
  };
}

export function evaluateProjectedAwards(
  clubs: Record<string, Club>,
  userClubId: string,
  intlState?: InternationalCompetitionsState,
  leagueChampionClubId?: string,
  matchday = 18
): AwardResult[] {
  const key = `${userClubId}|${leagueChampionClubId ?? ''}|${matchday}`;
  let clubCache = projectedAwardsCache.get(clubs);
  if (clubCache && clubCache.has(key) && !intlState) {
    return clubCache.get(key)!;
  }
  const pool = buildEvaluatedPlayerPool(clubs, userClubId, intlState, leagueChampionClubId, matchday);
  const results: AwardResult[] = [];

  for (const def of GLOBAL_AWARD_LIST) {
    const scored: { player: EvaluatedPlayer; score: number }[] = [];
    for (const p of pool) {
      const s = scoreCandidateForAward(def.id, p);
      if (s !== null) scored.push({ player: p, score: s });
    }
    scored.sort(
      (a, b) =>
        b.score - a.score ||
        b.player.goals - a.player.goals ||
        b.player.rating - a.player.rating ||
        a.player.playerName.localeCompare(b.player.playerName)
    );

    // Fallback to top world pool if a specialized pool is ever empty
    const effective =
      scored.length > 0
        ? scored
        : [...pool]
            .sort((a, b) => b.score - a.score)
            .slice(0, 5)
            .map((player) => ({ player, score: player.score }));

    const nominees = effective.slice(0, 5).map((item) => toNominee(item.player, item.score));
    const finalists = nominees.slice(0, 3);
    const winner = nominees[0];

    results.push({
      awardId: def.id,
      category: def.category,
      winner,
      finalists,
      nominees,
    });
  }

  if (!intlState) {
    if (!clubCache) {
      clubCache = new Map();
      projectedAwardsCache.set(clubs, clubCache);
    }
    clubCache.set(key, results);
  }

  return results;
}

export interface AnnualAwardsOutcome {
  globalAwards: GlobalAwardsState;
  clubs: Record<string, Club>;
  userClubAwardsCount: number;
}

/**
 * Runs the official end-of-season Annual Awards Ceremony across all 16 awards,
 * updates player career achievements (awards, Golden Boots, league titles, personal records),
 * generates bilingual award news referencing the manager when user's players win,
 * and archives the ceremony into awards history.
 */
export function runAnnualAwardsCeremony(
  state: CareerState,
  leagueChampionClubId: string,
  manager?: ManagerProfile
): AnnualAwardsOutcome {
  const season = state.season;
  const intlState = state.internationalCompetitions;
  const awards = evaluateProjectedAwards(
    state.clubs,
    state.userClubId,
    intlState,
    leagueChampionClubId,
    18
  );
  const rankings = computeGlobalRankings(
    state.clubs,
    state.userClubId,
    season,
    intlState,
    leagueChampionClubId,
    18
  );

  const managerName = getManagerFullName(manager);
  const news: AwardNewsNotification[] = [];
  const nextClubs: Record<string, Club> = { ...state.clubs };
  let userClubAwardsCount = 0;

  // Credit domestic league champion squad with leagueTitles in achievements
  const domChamp = nextClubs[leagueChampionClubId];
  if (domChamp) {
    nextClubs[leagueChampionClubId] = {
      ...domChamp,
      squad: domChamp.squad.map((p) => {
        const ach = ensurePlayerAchievements(p);
        return {
          ...p,
          achievements: {
            ...ach,
            leagueTitles: ach.leagueTitles + 1,
          },
        };
      }),
    };
  }

  // Apply every award winner to their domestic Player record & generate prestigious award news
  const prestigiousNewsIds = new Set<GlobalAwardId>([
    'ballon-dor',
    'fifa-the-best',
    'european-golden-shoe',
    'uefa-poty',
    'ucl-pots',
    'afc-poty',
    'afc-intl-poty',
    'golden-boy',
    'world-golden-boot',
    'best-goalkeeper',
  ]);

  for (const res of awards) {
    const def = GLOBAL_AWARDS[res.awardId];
    const w = res.winner;
    if (w.isUserClubPlayer) userClubAwardsCount++;

    const club = nextClubs[w.clubId];
    if (club) {
      nextClubs[w.clubId] = {
        ...club,
        squad: club.squad.map((p) => {
          if (p.id !== w.playerId) return p;
          const ach = ensurePlayerAchievements(p);
          const alreadyHas = ach.individualAwards.some(
            (a) => a.season === season && a.awardId === res.awardId
          );
          if (alreadyHas) return p;
          const nextRecords = [...ach.personalRecords];
          const nextRecordsFa = [...ach.personalRecordsFa];
          if (res.awardId === 'ballon-dor') {
            nextRecords.unshift(`Season ${season} Ballon d'Or Winner`);
            nextRecordsFa.unshift(`برنده توپ طلا در فصل ${season}`);
          } else if (def.isGoldenBoot && w.goals > 0) {
            nextRecords.unshift(`Season ${season} ${def.nameEn} (${w.goals}G)`);
            nextRecordsFa.unshift(`${def.nameFa} فصل ${season} (${w.goals} گل)`);
          }
          return {
            ...p,
            achievements: {
              ...ach,
              individualAwards: [
                {
                  season,
                  awardId: res.awardId,
                  awardName: def.nameEn,
                  awardNameFa: def.nameFa,
                  clubName: club.name,
                },
                ...ach.individualAwards,
              ],
              goldenBoots: ach.goldenBoots + (def.isGoldenBoot ? 1 : 0),
              bestPlayerAwards: ach.bestPlayerAwards + (def.isBestPlayer ? 1 : 0),
              personalRecords: nextRecords.slice(0, 8),
              personalRecordsFa: nextRecordsFa.slice(0, 8),
            },
          };
        }),
      };
    }

    if (w.isUserClubPlayer || prestigiousNewsIds.has(res.awardId)) {
      news.push({
        id: `awd-news-s${season}-${res.awardId}`,
        season,
        awardId: res.awardId,
        headline: `${w.playerName} wins ${def.nameEn}!`,
        headlineFa: `${w.playerName} برنده ${def.nameFa} شد!`,
        detail: w.isUserClubPlayer
          ? `Managed by ${managerName} at ${w.clubName}, ${w.playerName} claimed the ${def.nameEn} after ${w.goals}G & ${w.assists}A.`
          : `${w.clubName} star ${w.playerName} edged ${res.finalists[1]?.playerName ?? 'rivals'} to win the Season ${season} ${def.nameEn}.`,
        detailFa: w.isUserClubPlayer
          ? `${w.playerName} تحت هدایت ${managerName} در ${w.clubName} با ${w.goals} گل و ${w.assists} پاس گل فاتح ${def.nameFa} شد.`
          : `ستاره ${w.clubName} یعنی ${w.playerName} با عبور از ${res.finalists[1]?.playerName ?? 'رقبا'} برنده ${def.nameFa} فصل ${season} شد.`,
        isUserClub: w.isUserClubPlayer,
      });
    }
  }

  // Sort user club news first
  news.sort((a, b) => Number(b.isUserClub) - Number(a.isUserClub));

  const ceremony: AwardCeremonyEdition = {
    season,
    awards,
    rankings,
    news: news.slice(0, 12),
  };

  const prev = state.globalAwards;
  const nextHistory = [
    ceremony,
    ...(prev?.ceremonyHistory ?? []).filter((c) => c.season !== season),
  ];

  return {
    globalAwards: {
      currentRankings: rankings,
      latestCeremony: ceremony,
      ceremonyHistory: nextHistory,
      news: [...ceremony.news, ...(prev?.news ?? [])].slice(0, 30),
    },
    clubs: nextClubs,
    userClubAwardsCount,
  };
}
