import { getLeagueDef } from './data';
import { assignAvailableShirtNumber } from './hallOfFame';
import { calculateClubValuation } from './clubGrowth';
import { recalculateStockMarketPrices } from './stockMarketEngine';
import type {
  CareerState,
  Club,
  FinanceRecord,
  LeagueId,
  Player,
  PlayerPersonality,
  Position,
  ScoutingRegion,
  YouthAcademyState,
  YouthProspect,
} from './types';

const REGION_POOLS: Record<
  ScoutingRegion,
  { first: string[]; last: string[]; nats: string[]; cost: number; labelEn: string; labelFa: string }
> = {
  domestic: {
    first: ['Leo', 'Mateo', 'Lucas', 'Noah', 'Hugo', 'Kieran', 'Emre', 'Diogo', 'Jules', 'Finn'],
    last: ['Walker', 'Navarro', 'Bauer', 'Moreau', 'Costa', 'Kaya', 'Bennett', 'Vidal', 'Richter', 'Ferreira'],
    nats: ['ENG', 'ESP', 'GER', 'FRA', 'POR', 'TUR'],
    cost: 450_000,
    labelEn: 'Domestic',
    labelFa: 'داخلی',
  },
  europe: {
    first: ['Luka', 'Soren', 'Nils', 'Matteo', 'Bram', 'Kacper', 'Filip', 'Milo', 'Viktor', 'Enzo'],
    last: ['Kovacic', 'Lindholm', 'De Vries', 'Conti', 'Nowak', 'Horvat', 'Bianchi', 'Janssen', 'Svensson', 'Mancini'],
    nats: ['CRO', 'NED', 'ITA', 'DEN', 'POL', 'BEL', 'SRB', 'SWE'],
    cost: 900_000,
    labelEn: 'Europe',
    labelFa: 'اروپا',
  },
  'south-america': {
    first: ['Thiago', 'Enzo', 'Gabriel', 'Matías', 'Cauã', 'Facundo', 'João', 'Bautista', 'Vitor', 'Santiago'],
    last: ['Ribeiro', 'Almada', 'Barbosa', 'Medina', 'Oliveira', 'Peralta', 'Teixeira', 'Sosa', 'Mendes', 'Salinas'],
    nats: ['BRA', 'ARG', 'URU', 'COL', 'ECU'],
    cost: 1_250_000,
    labelEn: 'South America',
    labelFa: 'آمریکای جنوبی',
  },
  africa: {
    first: ['Ibrahim', 'Amadou', 'Moussa', 'Kofi', 'Youssef', 'Ousmane', 'Tariq', 'Sadio', 'Karim', 'Lamine'],
    last: ['Diallo', 'Traoré', 'Mensah', 'El-Idrissi', 'Konaté', 'Sarr', 'Camara', 'Okafor', 'Bamba', 'Ndiaye'],
    nats: ['SEN', 'CIV', 'MAR', 'NGA', 'GHA', 'MLI', 'CMR'],
    cost: 1_100_000,
    labelEn: 'Africa',
    labelFa: 'آفریقا',
  },
  global: {
    first: ['Kaito', 'Min-Jun', 'Aiden', 'Sora', 'Diego', 'Amir', 'Riku', 'Jayden', 'Tarek', 'Liam'],
    last: ['Tanaka', 'Park', 'Reynolds', 'Sato', 'Vargas', 'Hosseini', 'Nakamura', 'Brooks', 'Al-Mansoor', 'O’Connor'],
    nats: ['JPN', 'KOR', 'USA', 'IRN', 'MEX', 'AUS', 'CAN'],
    cost: 1_550_000,
    labelEn: 'Global Network',
    labelFa: 'شبکه جهانی',
  },
};

export const SCOUTING_REGIONS: Array<{
  id: ScoutingRegion;
  labelEn: string;
  labelFa: string;
  cost: number;
}> = (Object.keys(REGION_POOLS) as ScoutingRegion[]).map((id) => ({
  id,
  labelEn: REGION_POOLS[id].labelEn,
  labelFa: REGION_POOLS[id].labelFa,
  cost: REGION_POOLS[id].cost,
}));

function leagueDefaultNat(leagueId: LeagueId): string {
  switch (leagueId) {
    case 'premier-league':
      return 'ENG';
    case 'la-liga':
      return 'ESP';
    case 'bundesliga':
      return 'GER';
    case 'ligue-1':
      return 'FRA';
    case 'liga-portugal':
      return 'POR';
    case 'super-lig':
      return 'TUR';
    case 'persian-gulf-pro-league':
      return 'IRN';
    case 'mls':
      return 'USA';
  }
}

function roleForPos(pos: Position, rng: () => number): string {
  const map: Record<Position, string[]> = {
    GK: ['GK'],
    DEF: ['CB', 'LB', 'RB'],
    MID: ['CDM', 'CM', 'CAM'],
    FWD: ['ST', 'LW', 'RW'],
  };
  const choices = map[pos];
  return choices[Math.floor(rng() * choices.length)];
}

export function generateYouthProspect(
  leagueId: LeagueId,
  region: ScoutingRegion,
  facilityLevel: number,
  coachLevel: number,
  season: number,
  rng: () => number = Math.random
): YouthProspect {
  const pool = REGION_POOLS[region];
  const first = pool.first[Math.floor(rng() * pool.first.length)];
  const last = pool.last[Math.floor(rng() * pool.last.length)];
  const nat =
    region === 'domestic'
      ? leagueDefaultNat(leagueId)
      : pool.nats[Math.floor(rng() * pool.nats.length)];

  const posRoll = rng();
  const position: Position =
    posRoll < 0.12 ? 'GK' : posRoll < 0.44 ? 'DEF' : posRoll < 0.76 ? 'MID' : 'FWD';

  const age = 15 + Math.floor(rng() * 4); // 15..18
  const regionPotBonus = region === 'south-america' || region === 'global' ? 3 : region === 'europe' ? 2 : 0;
  const rating = Math.max(
    54,
    Math.min(73, Math.round(55 + (age - 15) * 2.5 + facilityLevel * 1.4 + rng() * 6))
  );
  const potential = Math.max(
    rating + 8,
    Math.min(95, Math.round(70 + facilityLevel * 2.6 + coachLevel * 1.6 + regionPotBonus + rng() * 11))
  );

  // Better coaches narrow the scouting uncertainty range
  const spread = Math.max(2, 8 - coachLevel);
  const scoutedPotMin = Math.max(rating + 4, potential - spread);
  const scoutedPotMax = Math.min(96, potential + spread);

  const personalities: PlayerPersonality[] = ['driven', 'loyal', 'balanced', 'relaxed'];
  const personality = personalities[Math.floor(rng() * personalities.length)];

  return {
    id: `yp-${season}-${Date.now().toString(36)}-${Math.floor(rng() * 1e6)}`,
    name: `${first} ${last}`,
    age,
    position,
    role: roleForPos(position, rng),
    nationality: nat,
    rating,
    potential,
    scoutedPotMin,
    scoutedPotMax,
    personality,
    academyAppearances: 0,
    academyGoals: 0,
    academyAssists: 0,
    joinedSeason: season,
    developmentTrend: personality === 'driven' ? 'surging' : 'steady',
  };
}

export function createInitialYouthAcademy(
  club: Club,
  season: number,
  rng: () => number = Math.random
): YouthAcademyState {
  const facilityLevel = club.baseOvr >= 82 ? 2 : 1;
  const coachLevel = club.baseOvr >= 82 ? 2 : 1;
  const prospects: YouthProspect[] = [];
  for (let i = 0; i < 4; i++) {
    prospects.push(generateYouthProspect(club.leagueId, 'domestic', facilityLevel, coachLevel, season, rng));
  }
  return {
    facilityLevel,
    coachLevel,
    scoutingRegion: 'domestic',
    lastScoutMatchday: 0,
    youthLeaguePoints: 0,
    youthLeaguePlayed: 0,
    youthLeagueWins: 0,
    prospects,
  };
}

export function getAcademyUpgradeCost(club: Club, currentLevel: number, kind: 'facility' | 'coach'): number {
  const tierScale = Math.max(0.55, (club.baseOvr - 64) / 20);
  const root = kind === 'facility' ? 3_400_000 : 2_200_000;
  return Math.round((root * Math.pow(1.5, currentLevel - 1) * tierScale) / 100_000) * 100_000;
}

export function upgradeYouthAcademy(
  state: CareerState,
  kind: 'facility' | 'coach'
): { state: CareerState; error?: string } {
  const club = state.clubs[state.userClubId];
  const academy = state.youthAcademy ?? createInitialYouthAcademy(club, state.season);
  const curLevel = kind === 'facility' ? academy.facilityLevel : academy.coachLevel;

  if (curLevel >= 5) {
    return { state, error: 'Already at maximum Level 5.' };
  }
  const cost = getAcademyUpgradeCost(club, curLevel, kind);
  if (club.budget < cost) {
    return { state, error: 'Insufficient budget for this academy upgrade.' };
  }

  const nextLevel = curLevel + 1;
  const nextAcademy: YouthAcademyState =
    kind === 'facility'
      ? { ...academy, facilityLevel: nextLevel }
      : { ...academy, coachLevel: nextLevel };

  const nextClub: Club = { ...club, budget: club.budget - cost };
  const label = kind === 'facility' ? 'Youth Academy Facilities' : 'Youth Coaching Staff';
  const rec: FinanceRecord = {
    id: `fin-ya-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    matchday: Math.min(18, state.matchday),
    season: state.season,
    category: 'Club Upgrade',
    description: `Upgraded ${label} to Lv.${nextLevel}`,
    amount: -cost,
  };

  // Sync valuation in clubReputations if present
  let nextReps = state.clubReputations;
  if (nextReps && nextReps[club.id]) {
    const r = nextReps[club.id];
    nextReps = {
      ...nextReps,
      [club.id]: {
        ...r,
        clubValuation: calculateClubValuation(nextClub, r, state.clubManagement, nextAcademy.facilityLevel),
      },
    };
  }

  let nextState: CareerState = {
    ...state,
    clubs: { ...state.clubs, [club.id]: nextClub },
    youthAcademy: nextAcademy,
    clubReputations: nextReps,
    finances: [rec, ...state.finances],
  };

  if (kind === 'facility' && nextState.stockMarket?.ownerControls?.[club.id]) {
    nextState = {
      ...nextState,
      stockMarket: {
        ...nextState.stockMarket,
        ownerControls: {
          ...nextState.stockMarket.ownerControls,
          [club.id]: {
            ...nextState.stockMarket.ownerControls[club.id],
            academyLevel: nextLevel,
          },
        },
      },
    };
  }

  nextState = recalculateStockMarketPrices(nextState, 'event', {
    focusClubId: club.id,
    eventBoost: 0.025,
    reasonEn: `${label} Upgraded to Lv.${nextLevel}`,
    reasonFa: `آکادمی جوانان به سطح ${nextLevel} ارتقا یافت`,
  });

  return { state: nextState };
}

export function scoutYouthRegion(
  state: CareerState,
  region: ScoutingRegion,
  rng: () => number = Math.random
): { state: CareerState; found?: YouthProspect[]; error?: string } {
  const club = state.clubs[state.userClubId];
  const academy = state.youthAcademy ?? createInitialYouthAcademy(club, state.season, rng);

  if (academy.lastScoutMatchday >= state.matchday) {
    return {
      state,
      error: `Scouting trip already run on Matchday ${state.matchday}. Next trip opens next matchweek.`,
    };
  }
  if (academy.prospects.length >= 10) {
    return {
      state,
      error: 'Youth academy is full (10 prospects). Promote or release a prospect first.',
    };
  }

  const pool = REGION_POOLS[region];
  if (club.budget < pool.cost) {
    return { state, error: 'Insufficient budget for this scouting trip.' };
  }

  const slots = Math.min(2, 10 - academy.prospects.length);
  const found: YouthProspect[] = [];
  for (let i = 0; i < slots; i++) {
    found.push(
      generateYouthProspect(
        club.leagueId,
        region,
        academy.facilityLevel,
        academy.coachLevel,
        state.season,
        rng
      )
    );
  }

  const rec: FinanceRecord = {
    id: `fin-sc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    matchday: Math.min(18, state.matchday),
    season: state.season,
    category: 'Club Upgrade',
    description: `Youth Scouting Expedition (${pool.labelEn}) — ${found.length} prospect(s) signed`,
    amount: -pool.cost,
  };

  return {
    found,
    state: {
      ...state,
      clubs: { ...state.clubs, [club.id]: { ...club, budget: club.budget - pool.cost } },
      youthAcademy: {
        ...academy,
        scoutingRegion: region,
        lastScoutMatchday: state.matchday,
        prospects: [...found, ...academy.prospects],
      },
      finances: [rec, ...state.finances],
    },
  };
}

/**
 * Simulates a U18 youth league matchday and realistic prospect growth.
 * Some prospects surge toward star potential, while others stall realistically.
 */
export function simulateYouthMatchday(
  academy: YouthAcademyState,
  rng: () => number = Math.random,
  extraGrowthBoost = 0
): YouthAcademyState {
  if (academy.prospects.length === 0) return academy;

  const avgRating =
    academy.prospects.reduce((s, p) => s + p.rating, 0) / academy.prospects.length;
  const winProb = Math.max(0.25, Math.min(0.8, 0.35 + (avgRating - 58) * 0.025 + academy.coachLevel * 0.04));
  const roll = rng();
  const won = roll < winProb;
  const drew = !won && roll < winProb + 0.25;

  const updatedProspects: YouthProspect[] = academy.prospects.map((p) => {
    const headroom = Math.max(0, p.potential - p.rating);
    const personalityMult =
      p.personality === 'driven' ? 1.3 : p.personality === 'relaxed' ? 0.72 : 1.0;
    const growthChance =
      (0.11 + academy.facilityLevel * 0.035 + academy.coachLevel * 0.04 + extraGrowthBoost) * personalityMult;

    let nextRating = p.rating;
    let trend = p.developmentTrend;
    if (headroom > 0 && rng() < growthChance) {
      nextRating = Math.min(p.potential, p.rating + 1);
      trend = 'surging';
    } else if (rng() < 0.14 && p.personality === 'relaxed') {
      trend = 'stalled';
    } else if (headroom <= 2) {
      trend = 'stalled';
    } else {
      trend = 'steady';
    }

    const goalAdd =
      p.position === 'FWD' && rng() < 0.38
        ? 1
        : p.position === 'MID' && rng() < 0.2
          ? 1
          : 0;
    const assistAdd =
      (p.position === 'MID' || p.position === 'FWD') && rng() < 0.24 ? 1 : 0;

    return {
      ...p,
      rating: nextRating,
      academyAppearances: p.academyAppearances + 1,
      academyGoals: p.academyGoals + goalAdd,
      academyAssists: p.academyAssists + assistAdd,
      developmentTrend: trend,
      scoutedPotMin: Math.min(p.potential, Math.max(nextRating + 2, p.scoutedPotMin)),
    };
  });

  return {
    ...academy,
    youthLeaguePlayed: academy.youthLeaguePlayed + 1,
    youthLeagueWins: academy.youthLeagueWins + (won ? 1 : 0),
    youthLeaguePoints: academy.youthLeaguePoints + (won ? 3 : drew ? 1 : 0),
    prospects: updatedProspects,
  };
}

export function promoteYouthProspect(
  state: CareerState,
  prospectId: string
): { state: CareerState; promoted?: Player; error?: string } {
  const club = state.clubs[state.userClubId];
  const academy = state.youthAcademy;
  if (!academy) return { state, error: 'Youth academy not initialized.' };

  const prospect = academy.prospects.find((p) => p.id === prospectId);
  if (!prospect) return { state, error: 'Youth prospect not found.' };
  if (club.squad.length >= 28) {
    return { state, error: 'First-team squad is full (28 players). Sell or loan a player first.' };
  }

  const retiredNums = state.retiredNumbers?.[club.id] ?? [];
  const shirtNumber = assignAvailableShirtNumber(
    club.squad.map((p) => p.shirtNumber),
    retiredNums,
    prospect.position
  );
  const leagueDef = getLeagueDef(club.leagueId);
  const baseValue = Math.round(
    (800_000 + Math.max(0, prospect.rating - 56) * 280_000 + Math.max(0, prospect.potential - 75) * 320_000) /
      100_000
  ) * 100_000;
  const wage = Math.max(8_000, Math.round((leagueDef.tvPerMatch / 220_000) * 6_500));

  const promoted: Player = {
    id: `grad-${prospect.id}`,
    name: prospect.name,
    position: prospect.position,
    role: prospect.role,
    age: Math.max(16, prospect.age),
    rating: prospect.rating,
    potential: prospect.potential,
    peakRating: prospect.rating,
    value: baseValue,
    wage,
    goals: 0,
    assists: 0,
    appearances: 0,
    yellowCards: 0,
    redCards: 0,
    suspendedMatches: 0,
    nationality: prospect.nationality,
    monthsAtClub: 12,
    shirtNumber,
    fitness: 88,
    ambition: prospect.personality === 'driven' ? 88 : 74,
    motivation: 92,
    personality: prospect.personality,
    careerAppearances: 0,
    careerGoals: 0,
    careerAssists: 0,
    careerTrophies: 0,
    retirementStatus: 'active',
    contractYears: 4,
    releaseClause: Math.round(baseValue * 2.4),
    morale: 88,
    fatigue: 12,
    sharpness: 80,
    isAcademyGraduate: true,
    injuryHistory: [],
  };

  return {
    promoted,
    state: {
      ...state,
      clubs: {
        ...state.clubs,
        [club.id]: {
          ...club,
          squad: [...club.squad, promoted],
        },
      },
      youthAcademy: {
        ...academy,
        prospects: academy.prospects.filter((p) => p.id !== prospectId),
      },
    },
  };
}

export function advanceYouthAcademySeason(
  academy: YouthAcademyState,
  club: Club,
  nextSeason: number,
  rng: () => number = Math.random
): YouthAcademyState {
  // Age existing prospects; remove any who aged past 19 unpromoted and replenish intake
  const aged = academy.prospects
    .map((p) => ({
      ...p,
      age: p.age + 1,
      rating: Math.min(p.potential, p.rating + (p.developmentTrend === 'surging' ? 2 : 1)),
    }))
    .filter((p) => p.age <= 19);

  while (aged.length < 4) {
    aged.push(
      generateYouthProspect(
        club.leagueId,
        academy.scoutingRegion,
        academy.facilityLevel,
        academy.coachLevel,
        nextSeason,
        rng
      )
    );
  }

  return {
    ...academy,
    lastScoutMatchday: 0,
    youthLeaguePoints: 0,
    youthLeaguePlayed: 0,
    youthLeagueWins: 0,
    prospects: aged,
  };
}
