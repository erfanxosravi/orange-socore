import { calculatePlayerValue, calculatePlayerWage } from './data';
import { assignAvailableShirtNumber } from './hallOfFame';
import type {
  CareerState,
  Club,
  HallOfFameEntry,
  Player,
  PlayerPersonality,
  Position,
  RetiredPlayerRecord,
  RetirementNotification,
  RetirementStatus,
} from './types';

export interface IconicVeteranSeed {
  name: string;
  position: Position;
  role: string;
  age: number;
  rating: number;
  peakRating: number;
  nationality: string;
  clubHint: string;
  fitness: number;
  ambition: number;
  motivation: number;
  personality: PlayerPersonality;
  careerAppearances: number;
  careerGoals: number;
  careerAssists: number;
  careerTrophies: number;
  shirtNumber: number;
}

/**
 * Iconic real-world veteran longevity profiles.
 * Demonstrates how elite fitness, ambition, and sustained output allow legends
 * like Cristiano Ronaldo and Lionel Messi to keep playing well past 38 without forced retirement.
 */
export const ICONIC_VETERAN_PROFILES: Record<string, IconicVeteranSeed> = {
  'Cristiano Ronaldo': {
    name: 'Cristiano Ronaldo',
    position: 'FWD',
    role: 'ST',
    age: 40,
    rating: 86,
    peakRating: 94,
    nationality: 'POR',
    clubHint: 'Al-Nassr',
    fitness: 96,
    ambition: 99,
    motivation: 97,
    personality: 'driven',
    careerAppearances: 1265,
    careerGoals: 928,
    careerAssists: 257,
    careerTrophies: 35,
    shirtNumber: 7,
  },
  'Lionel Messi': {
    name: 'Lionel Messi',
    position: 'FWD',
    role: 'RW',
    age: 38,
    rating: 88,
    peakRating: 94,
    nationality: 'ARG',
    clubHint: 'Inter Miami',
    fitness: 89,
    ambition: 94,
    motivation: 93,
    personality: 'driven',
    careerAppearances: 1095,
    careerGoals: 858,
    careerAssists: 382,
    careerTrophies: 46,
    shirtNumber: 10,
  },
  'Luka Modrić': {
    name: 'Luka Modrić',
    position: 'MID',
    role: 'CM',
    age: 39,
    rating: 85,
    peakRating: 91,
    nationality: 'CRO',
    clubHint: 'Real Madrid',
    fitness: 88,
    ambition: 93,
    motivation: 90,
    personality: 'loyal',
    careerAppearances: 880,
    careerGoals: 96,
    careerAssists: 148,
    careerTrophies: 31,
    shirtNumber: 10,
  },
  'Manuel Neuer': {
    name: 'Manuel Neuer',
    position: 'GK',
    role: 'GK',
    age: 38,
    rating: 85,
    peakRating: 92,
    nationality: 'GER',
    clubHint: 'Bayern Munich',
    fitness: 86,
    ambition: 92,
    motivation: 89,
    personality: 'driven',
    careerAppearances: 840,
    careerGoals: 0,
    careerAssists: 7,
    careerTrophies: 30,
    shirtNumber: 1,
  },
  'Robert Lewandowski': {
    name: 'Robert Lewandowski',
    position: 'FWD',
    role: 'ST',
    age: 36,
    rating: 88,
    peakRating: 92,
    nationality: 'POL',
    clubHint: 'FC Barcelona',
    fitness: 93,
    ambition: 95,
    motivation: 92,
    personality: 'driven',
    careerAppearances: 825,
    careerGoals: 655,
    careerAssists: 162,
    careerTrophies: 29,
    shirtNumber: 9,
  },
  'Thomas Müller': {
    name: 'Thomas Müller',
    position: 'MID',
    role: 'CAM',
    age: 35,
    rating: 81,
    peakRating: 88,
    nationality: 'GER',
    clubHint: 'Bayern Munich',
    fitness: 84,
    ambition: 87,
    motivation: 85,
    personality: 'loyal',
    careerAppearances: 865,
    careerGoals: 292,
    careerAssists: 310,
    careerTrophies: 33,
    shirtNumber: 25,
  },
  Dante: {
    name: 'Dante',
    position: 'DEF',
    role: 'CB',
    age: 41,
    rating: 78,
    peakRating: 84,
    nationality: 'BRA',
    clubHint: 'OGC Nice',
    fitness: 85,
    ambition: 86,
    motivation: 84,
    personality: 'loyal',
    careerAppearances: 690,
    careerGoals: 26,
    careerAssists: 21,
    careerTrophies: 11,
    shirtNumber: 4,
  },
  'Edin Džeko': {
    name: 'Edin Džeko',
    position: 'FWD',
    role: 'ST',
    age: 38,
    rating: 82,
    peakRating: 86,
    nationality: 'BIH',
    clubHint: 'Fenerbahçe',
    fitness: 87,
    ambition: 90,
    motivation: 88,
    personality: 'driven',
    careerAppearances: 830,
    careerGoals: 410,
    careerAssists: 145,
    careerTrophies: 8,
    shirtNumber: 9,
  },
  'Fernando Muslera': {
    name: 'Fernando Muslera',
    position: 'GK',
    role: 'GK',
    age: 38,
    rating: 82,
    peakRating: 85,
    nationality: 'URU',
    clubHint: 'Galatasaray',
    fitness: 86,
    ambition: 88,
    motivation: 87,
    personality: 'loyal',
    careerAppearances: 740,
    careerGoals: 1,
    careerAssists: 2,
    careerTrophies: 18,
    shirtNumber: 1,
  },
  'Dries Mertens': {
    name: 'Dries Mertens',
    position: 'MID',
    role: 'CAM',
    age: 37,
    rating: 81,
    peakRating: 87,
    nationality: 'BEL',
    clubHint: 'Galatasaray',
    fitness: 83,
    ambition: 85,
    motivation: 82,
    personality: 'balanced',
    careerAppearances: 790,
    careerGoals: 274,
    careerAssists: 225,
    careerTrophies: 6,
    shirtNumber: 10,
  },
  'Iago Aspas': {
    name: 'Iago Aspas',
    position: 'FWD',
    role: 'ST',
    age: 37,
    rating: 82,
    peakRating: 86,
    nationality: 'ESP',
    clubHint: 'Celta Vigo',
    fitness: 85,
    ambition: 88,
    motivation: 88,
    personality: 'loyal',
    careerAppearances: 585,
    careerGoals: 235,
    careerAssists: 94,
    careerTrophies: 1,
    shirtNumber: 10,
  },
  'Dušan Tadić': {
    name: 'Dušan Tadić',
    position: 'FWD',
    role: 'LW',
    age: 36,
    rating: 82,
    peakRating: 85,
    nationality: 'SRB',
    clubHint: 'Fenerbahçe',
    fitness: 88,
    ambition: 90,
    motivation: 87,
    personality: 'driven',
    careerAppearances: 760,
    careerGoals: 230,
    careerAssists: 285,
    careerTrophies: 7,
    shirtNumber: 10,
  },
  'Ángel Di María': {
    name: 'Ángel Di María',
    position: 'FWD',
    role: 'RW',
    age: 36,
    rating: 83,
    peakRating: 88,
    nationality: 'ARG',
    clubHint: 'SL Benfica',
    fitness: 85,
    ambition: 91,
    motivation: 87,
    personality: 'driven',
    careerAppearances: 845,
    careerGoals: 215,
    careerAssists: 295,
    careerTrophies: 35,
    shirtNumber: 11,
  },
  'Nicolás Otamendi': {
    name: 'Nicolás Otamendi',
    position: 'DEF',
    role: 'CB',
    age: 36,
    rating: 81,
    peakRating: 85,
    nationality: 'ARG',
    clubHint: 'SL Benfica',
    fitness: 84,
    ambition: 88,
    motivation: 85,
    personality: 'driven',
    careerAppearances: 695,
    careerGoals: 45,
    careerAssists: 18,
    careerTrophies: 24,
    shirtNumber: 30,
  },
};

function stableNameHash(name: string): number {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function createIconicVeteranPlayer(
  key: 'ronaldo' | 'messi',
  idPrefix = 'icon'
): Player {
  const seed =
    key === 'ronaldo'
      ? ICONIC_VETERAN_PROFILES['Cristiano Ronaldo']
      : ICONIC_VETERAN_PROFILES['Lionel Messi'];
  return {
    id: `${idPrefix}-${key}`,
    name: seed.name,
    position: seed.position,
    role: seed.role,
    age: seed.age,
    rating: seed.rating,
    value: calculatePlayerValue(seed.rating, seed.age),
    wage: calculatePlayerWage(seed.rating),
    goals: 0,
    assists: 0,
    appearances: 0,
    yellowCards: 0,
    nationality: seed.nationality,
    monthsAtClub: 12,
    shirtNumber: seed.shirtNumber,
    peakRating: seed.peakRating,
    fitness: seed.fitness,
    ambition: seed.ambition,
    motivation: seed.motivation,
    personality: seed.personality,
    careerAppearances: seed.careerAppearances,
    careerGoals: seed.careerGoals,
    careerAssists: seed.careerAssists,
    careerTrophies: seed.careerTrophies,
    retirementStatus: 'active',
  };
}

/**
 * Ensures any player (newly generated or loaded from an older save) has
 * consistent peakRating, fitness, ambition, motivation, personality, and career totals.
 */
export function ensurePlayerCareerProfile(player: Player): Player {
  const iconic = ICONIC_VETERAN_PROFILES[player.name];
  if (iconic) {
    return {
      ...player,
      peakRating: Math.max(player.peakRating ?? iconic.peakRating, player.rating),
      fitness: player.fitness ?? iconic.fitness,
      ambition: player.ambition ?? iconic.ambition,
      motivation: player.motivation ?? iconic.motivation,
      personality: player.personality ?? iconic.personality,
      careerAppearances: player.careerAppearances ?? iconic.careerAppearances,
      careerGoals: player.careerGoals ?? iconic.careerGoals,
      careerAssists: player.careerAssists ?? iconic.careerAssists,
      careerTrophies: player.careerTrophies ?? iconic.careerTrophies,
      retirementStatus: player.retirementStatus ?? 'active',
    };
  }

  const hash = stableNameHash(player.name);
  const personalities: PlayerPersonality[] = ['driven', 'loyal', 'balanced', 'relaxed'];
  const inferredPersonality = player.personality ?? personalities[hash % personalities.length];

  // Older players likely peaked slightly higher earlier in their careers
  const ageDeclineEstimate =
    player.age >= 36 ? 4 + (hash % 4) : player.age >= 33 ? 2 + (hash % 3) : 0;
  const inferredPeak = Math.min(
    95,
    Math.max(player.rating, player.peakRating ?? player.rating + ageDeclineEstimate)
  );

  // Baseline physical condition & mentality
  const agePenalty = Math.max(0, player.age - 31) * 2.8;
  const gkLongevity = player.position === 'GK' ? 7 : 0;
  const personalityFitBonus = inferredPersonality === 'driven' ? 8 : inferredPersonality === 'relaxed' ? -6 : 0;
  const inferredFitness = Math.max(
    32,
    Math.min(97, Math.round(84 - agePenalty + gkLongevity + personalityFitBonus + ((hash % 13) - 6)))
  );

  const inferredAmbition = Math.max(
    40,
    Math.min(
      98,
      Math.round(
        (inferredPersonality === 'driven'
          ? 86
          : inferredPersonality === 'loyal'
            ? 78
            : inferredPersonality === 'balanced'
              ? 72
              : 60) +
          ((hash >> 3) % 13) -
          6
      )
    )
  );

  const inferredMotivation = Math.max(
    35,
    Math.min(
      98,
      Math.round(
        inferredAmbition - Math.max(0, player.age - 34) * 2.2 + ((hash >> 5) % 11) - 5
      )
    )
  );

  const proYears = Math.max(1, player.age - 18);
  const appsPerYear = player.rating >= 82 ? 36 : player.rating >= 76 ? 30 : 24;
  const inferredCareerApps = player.careerAppearances ?? Math.round(proYears * appsPerYear);
  const goalRate =
    player.position === 'FWD'
      ? 0.36
      : player.position === 'MID'
        ? 0.14
        : player.position === 'DEF'
          ? 0.04
          : 0;
  const assistRate =
    player.position === 'MID'
      ? 0.2
      : player.position === 'FWD'
        ? 0.15
        : player.position === 'DEF'
          ? 0.05
          : 0.005;

  return {
    ...player,
    peakRating: inferredPeak,
    fitness: player.fitness ?? inferredFitness,
    ambition: player.ambition ?? inferredAmbition,
    motivation: player.motivation ?? inferredMotivation,
    personality: inferredPersonality,
    careerAppearances: inferredCareerApps,
    careerGoals: player.careerGoals ?? Math.round(inferredCareerApps * goalRate),
    careerAssists: player.careerAssists ?? Math.round(inferredCareerApps * assistRate),
    careerTrophies:
      player.careerTrophies ??
      (inferredPeak >= 86 ? 4 + (hash % 7) : inferredPeak >= 81 ? 1 + (hash % 4) : hash % 2),
    retirementStatus: player.retirementStatus ?? 'active',
  };
}

/**
 * Computes a player's current performance ratio relative to their career peak (0.0 .. 1.0).
 * A ratio below 0.50 indicates a steep drop below 50% of peak performance.
 */
export function computePerformanceRatio(rawPlayer: Player): number {
  const player = ensurePlayerCareerProfile(rawPlayer);
  const peak = Math.max(player.rating, player.peakRating ?? player.rating);
  const ratingDrop = Math.max(0, peak - player.rating);

  // 12+ OVR drop from peak represents losing half of peak rating dominance
  const ratingRatio = Math.max(0.15, Math.min(1, 1 - ratingDrop / 24));
  const fitnessRatio = Math.max(0.2, Math.min(1, (player.fitness ?? 75) / 100));

  // Factor current-season match output when matches have been played
  let outputFactor = 0.78;
  if (player.appearances >= 4) {
    const contribPerGame = (player.goals + player.assists * 0.75) / player.appearances;
    if (player.position === 'FWD') {
      outputFactor = Math.min(1, 0.55 + contribPerGame * 0.85);
    } else if (player.position === 'MID') {
      outputFactor = Math.min(1, 0.62 + contribPerGame * 1.1);
    } else {
      // GK / DEF judged primarily on regular starts + rating
      outputFactor = Math.min(1, 0.72 + (player.appearances / 18) * 0.25);
    }
  } else {
    // Before mid-season or backup role, rely cleanly on rating & fitness
    outputFactor = (ratingRatio + fitnessRatio) / 2;
  }

  const composite = ratingRatio * 0.5 + fitnessRatio * 0.35 + outputFactor * 0.15;
  return Number(Math.max(0.1, Math.min(1, composite)).toFixed(3));
}

export interface RetirementEvaluationResult {
  nextStatus: RetirementStatus;
  changed: boolean;
  retirementScore: number;
  performanceRatio: number;
  voluntaryHighNote: boolean;
}

/**
 * Calculates retirement inclination (0.0 .. 0.88).
 * Never returns 1.0 purely due to age: elite fitness, ambition, motivation, and
 * sustained performance keep veterans playing even at 39-41+.
 */
export function computeRetirementInclination(rawPlayer: Player): {
  probability: number;
  performanceRatio: number;
  voluntaryHighNote: boolean;
} {
  const player = ensurePlayerCareerProfile(rawPlayer);
  const performanceRatio = computePerformanceRatio(player);
  const gkAgeOffset = player.position === 'GK' ? 2 : 0;
  const effectiveAge = player.age - gkAgeOffset;

  // Players under 34 only consider early retirement if suffering a drastic <50% peak collapse
  if (effectiveAge < 34 && performanceRatio >= 0.5) {
    return { probability: 0, performanceRatio, voluntaryHighNote: false };
  }
  if (player.age < 32) {
    return { probability: 0, performanceRatio, voluntaryHighNote: false };
  }

  // Gradual age factor starting meaningfully around 35-38
  let ageWeight = 0;
  if (effectiveAge >= 35) {
    ageWeight = Math.min(0.42, (effectiveAge - 34) * 0.068);
  } else if (effectiveAge === 34) {
    ageWeight = 0.05;
  }

  // Sharp increase if current performance drops below 50% of peak
  let declineWeight = 0;
  if (performanceRatio < 0.5) {
    declineWeight = 0.34 + (0.5 - performanceRatio) * 0.7;
  } else if (performanceRatio < 0.68) {
    declineWeight = (0.68 - performanceRatio) * 0.65;
  } else if (performanceRatio >= 0.82) {
    // Still performing near peak strongly resists retirement
    declineWeight = -0.18;
  }

  const fitness = player.fitness ?? 75;
  const ambition = player.ambition ?? 75;
  const motivation = player.motivation ?? 75;

  // Elite fitness + ambition + motivation strongly suppress retirement (Ronaldo / Messi model)
  const longevityResist =
    Math.max(0, (fitness - 78) * 0.009) +
    Math.max(0, (ambition - 80) * 0.01) +
    Math.max(0, (motivation - 80) * 0.009);

  // Low fitness / low motivation accelerate retirement
  const fatiguePush =
    Math.max(0, (66 - fitness) * 0.008) + Math.max(0, (65 - motivation) * 0.008);

  const personalityMod =
    player.personality === 'driven'
      ? -0.13
      : player.personality === 'loyal'
        ? -0.05
        : player.personality === 'relaxed'
          ? 0.1
          : 0.02;

  // Voluntary retirement on a high note (accomplished veteran still playing well)
  const accomplished = (player.careerTrophies ?? 0) >= 6 || (player.peakRating ?? 0) >= 85;
  const voluntaryHighNote =
    effectiveAge >= 36 &&
    performanceRatio >= 0.72 &&
    accomplished &&
    (player.personality === 'balanced' || player.personality === 'relaxed');
  const voluntaryBoost = voluntaryHighNote ? 0.09 : 0;

  const rawProb =
    ageWeight + declineWeight + fatiguePush + personalityMod + voluntaryBoost - longevityResist;

  // Never auto-force 100% retirement purely from age; cap at 0.88
  const probability = Number(Math.max(0.02, Math.min(0.88, rawProb)).toFixed(3));
  return { probability, performanceRatio, voluntaryHighNote };
}

/**
 * Evaluates a single player's retirement decision dynamically.
 * Supports:
 * - Staying active
 * - Entering "considering"
 * - Choosing "one_more_season" despite age/decline
 * - Announcing "retiring_end_of_season" (including voluntary retirement while still performing well)
 */
export function evaluatePlayerRetirementDecision(
  rawPlayer: Player,
  season: number,
  isSeasonEndCheck: boolean,
  rng: () => number = Math.random
): RetirementEvaluationResult {
  const player = ensurePlayerCareerProfile(rawPlayer);
  const currentStatus = player.retirementStatus ?? 'active';

  // Already announced retirement for this season
  if (currentStatus === 'retiring_end_of_season') {
    return {
      nextStatus: 'retiring_end_of_season',
      changed: false,
      retirementScore: 1,
      performanceRatio: computePerformanceRatio(player),
      voluntaryHighNote: false,
    };
  }

  // Already committed to one more season during this season
  if (
    currentStatus === 'one_more_season' &&
    player.retirementAnnouncementSeason === season &&
    !isSeasonEndCheck
  ) {
    return {
      nextStatus: 'one_more_season',
      changed: false,
      retirementScore: 0,
      performanceRatio: computePerformanceRatio(player),
      voluntaryHighNote: false,
    };
  }

  const { probability, performanceRatio, voluntaryHighNote } =
    computeRetirementInclination(player);

  if (probability <= 0) {
    return {
      nextStatus: currentStatus,
      changed: false,
      retirementScore: 0,
      performanceRatio,
      voluntaryHighNote,
    };
  }

  // Resolve players who were previously "considering"
  if (currentStatus === 'considering') {
    const roll = rng();
    const retireThreshold = Math.min(0.82, Math.max(0.18, probability * 1.15));
    if (roll < retireThreshold) {
      return {
        nextStatus: 'retiring_end_of_season',
        changed: true,
        retirementScore: probability,
        performanceRatio,
        voluntaryHighNote,
      };
    }
    return {
      nextStatus: 'one_more_season',
      changed: true,
      retirementScore: probability,
      performanceRatio,
      voluntaryHighNote,
    };
  }

  // Active player check
  const roll = rng();
  const checkScale = isSeasonEndCheck ? 0.92 : 0.62;
  const triggerThreshold = probability * checkScale;

  if (roll < triggerThreshold) {
    // High probability or season-end check can directly announce retirement or one more season
    const subRoll = rng();
    if (isSeasonEndCheck) {
      if (subRoll < Math.min(0.75, probability + 0.1)) {
        return {
          nextStatus: 'retiring_end_of_season',
          changed: true,
          retirementScore: probability,
          performanceRatio,
          voluntaryHighNote,
        };
      }
      return {
        nextStatus: 'one_more_season',
        changed: true,
        retirementScore: probability,
        performanceRatio,
        voluntaryHighNote,
      };
    }

    // Mid-season: usually starts considering, or directly announces if inclination is strong
    if (probability >= 0.55 && subRoll < 0.45) {
      return {
        nextStatus: 'retiring_end_of_season',
        changed: true,
        retirementScore: probability,
        performanceRatio,
        voluntaryHighNote,
      };
    }
    if (subRoll > 0.78 && (player.personality === 'driven' || player.personality === 'loyal')) {
      return {
        nextStatus: 'one_more_season',
        changed: true,
        retirementScore: probability,
        performanceRatio,
        voluntaryHighNote,
      };
    }
    return {
      nextStatus: 'considering',
      changed: true,
      retirementScore: probability,
      performanceRatio,
      voluntaryHighNote,
    };
  }

  return {
    nextStatus: currentStatus,
    changed: false,
    retirementScore: probability,
    performanceRatio,
    voluntaryHighNote,
  };
}

export function shouldInductRetiredPlayerToHallOfFame(
  rawPlayer: Player,
  clubTrophiesWon = 0
): { induct: boolean; legendaryRecognition: boolean } {
  const player = ensurePlayerCareerProfile(rawPlayer);
  const peak = Math.max(player.rating, player.peakRating ?? player.rating);
  const apps = (player.careerAppearances ?? 0) + player.appearances;
  const goals = (player.careerGoals ?? 0) + player.goals;
  const trophies = (player.careerTrophies ?? 0) + clubTrophiesWon;

  const legendaryRecognition =
    peak >= 87 || trophies >= 10 || goals >= 180 || apps >= 450;

  const induct =
    legendaryRecognition ||
    peak >= 81 ||
    apps >= 140 ||
    goals >= 45 ||
    trophies >= 2 ||
    player.monthsAtClub >= 12;

  return { induct, legendaryRecognition };
}

export function buildRetiredHallOfFameEntry(
  rawPlayer: Player,
  club: Club,
  season: number,
  legendaryRecognition: boolean
): HallOfFameEntry {
  const player = ensurePlayerCareerProfile(rawPlayer);
  const peak = Math.max(player.rating, player.peakRating ?? player.rating);
  const apps = (player.careerAppearances ?? 0) + player.appearances;
  const goals = (player.careerGoals ?? 0) + player.goals;
  const assists = (player.careerAssists ?? 0) + player.assists;
  const trophies = player.careerTrophies ?? 0;

  const achievements: string[] = [];
  if (legendaryRecognition) {
    achievements.push('Legendary Career Recognition');
  }
  if (trophies > 0) {
    achievements.push(`${trophies}x Career Major Trophies`);
  }
  if (goals >= 20) {
    achievements.push(`${goals} Career Goals`);
  }
  if (assists >= 20) {
    achievements.push(`${assists} Career Assists`);
  }
  achievements.push(`Retired at Age ${player.age} (${apps} Apps)`);

  const startYear = Math.max(2005, 2026 + season - 1 - Math.max(1, Math.floor(player.age - 18)));
  const endYear = 2026 + season - 1;

  return {
    id: `hof-ret-${club.id}-${player.id}-s${season}`,
    playerId: player.id,
    playerName: player.name,
    position: player.position,
    role: player.role,
    nationality: player.nationality,
    shirtNumber: player.shirtNumber,
    retiredNumber: false,
    era: `${startYear}–${endYear}`,
    appearances: apps,
    goals,
    assists,
    trophies,
    ratingPeak: peak,
    memorableMoment: legendaryRecognition
      ? `Retired as an all-time icon at ${club.name} after ${apps} career appearances and ${trophies} major trophies.`
      : `Hung up his boots at ${club.name} in Season ${season} after a distinguished career of ${apps} matches.`,
    achievements,
    inductedSeason: season,
    inductedByUser: false,
    legendaryRecognition,
    retiredFromCareer: true,
  };
}

const ACADEMY_FIRST_NAMES = [
  'Lucas', 'Mateo', 'Hugo', 'Noah', 'Leo', 'Liam', 'Gabriel', 'Daniel',
  'Enzo', 'Tiago', 'Emre', 'Arda', 'Sam', 'Julian', 'Nico', 'Kieran',
];
const ACADEMY_LAST_NAMES = [
  'Vidal', 'Moreira', 'Keller', 'Bauer', 'Mendes', 'Carvalho', 'Kaya', 'Yılmaz',
  'Bennett', 'Fletcher', 'Moreau', 'Laurent', 'Navarro', 'Rojas', 'Lind', 'Costa',
];

function generateAcademyReplacement(
  club: Club,
  position: Position,
  role: string,
  season: number,
  usedNumbers: Set<number>,
  retiredNumbers: number[],
  blockedNames: Set<string>,
  rng: () => number
): Player {
  let name = 'Academy Prospect';
  for (let attempt = 0; attempt < 25; attempt++) {
    const f = ACADEMY_FIRST_NAMES[Math.floor(rng() * ACADEMY_FIRST_NAMES.length)];
    const l = ACADEMY_LAST_NAMES[Math.floor(rng() * ACADEMY_LAST_NAMES.length)];
    const candidate = `${f} ${l}`;
    if (!blockedNames.has(candidate)) {
      name = candidate;
      blockedNames.add(candidate);
      break;
    }
  }

  const age = 18 + Math.floor(rng() * 3);
  const rating = Math.max(66, Math.min(77, club.baseOvr - 8 + Math.floor(rng() * 4)));
  const shirtNumber = assignAvailableShirtNumber(usedNumbers, retiredNumbers, position);
  usedNumbers.add(shirtNumber);

  return ensurePlayerCareerProfile({
    id: `${club.id}-acad-s${season}-${Math.floor(rng() * 99999)}`,
    name,
    position,
    role,
    age,
    rating,
    value: calculatePlayerValue(rating, age),
    wage: calculatePlayerWage(rating),
    goals: 0,
    assists: 0,
    appearances: 0,
    yellowCards: 0,
    nationality: 'EUR',
    monthsAtClub: 0,
    shirtNumber,
    peakRating: rating,
    fitness: 86 + Math.floor(rng() * 8),
    ambition: 76 + Math.floor(rng() * 14),
    motivation: 84 + Math.floor(rng() * 10),
    careerAppearances: 0,
    careerGoals: 0,
    careerAssists: 0,
    careerTrophies: 0,
    retirementStatus: 'active',
  });
}

/**
 * Runs periodic mid-season retirement checks (e.g. MD 5, 10, 14, 17, 18) across the user's club
 * and league clubs, updating player statuses and emitting clean notifications.
 */
export function processMidSeasonRetirementCheck(
  clubs: Record<string, Club>,
  userClubId: string,
  leagueClubIds: Set<string>,
  existingNotifications: RetirementNotification[],
  season: number,
  matchday: number,
  rng: () => number = Math.random
): {
  clubs: Record<string, Club>;
  notifications: RetirementNotification[];
} {
  const checkMatchdays = new Set([5, 10, 14, 17, 18]);
  if (!checkMatchdays.has(matchday)) {
    return { clubs, notifications: existingNotifications };
  }

  const nextClubs: Record<string, Club> = { ...clubs };
  const newNotifications: RetirementNotification[] = [];

  for (const clubId of leagueClubIds) {
    const club = nextClubs[clubId];
    if (!club) continue;
    let clubChanged = false;

    const updatedSquad = club.squad.map((rawPlayer) => {
      const player = ensurePlayerCareerProfile(rawPlayer);
      if (player.loanInfo) return player;
      if (player.age < 34) return player;

      const evalRes = evaluatePlayerRetirementDecision(player, season, false, rng);
      if (!evalRes.changed || evalRes.nextStatus === 'active') {
        return player;
      }

      clubChanged = true;
      const isNotable = clubId === userClubId || (player.peakRating ?? player.rating) >= 84;
      if (isNotable) {
        newNotifications.push({
          id: `ret-notif-s${season}-md${matchday}-${player.id}-${evalRes.nextStatus}`,
          playerId: player.id,
          playerName: player.name,
          clubId: club.id,
          clubName: club.name,
          age: player.age,
          rating: player.rating,
          peakRating: player.peakRating ?? player.rating,
          status: evalRes.nextStatus,
          performanceRatio: evalRes.performanceRatio,
          season,
          matchday,
        });
      }

      return {
        ...player,
        retirementStatus: evalRes.nextStatus,
        retirementAnnouncementSeason: season,
      };
    });

    if (clubChanged) {
      nextClubs[clubId] = { ...club, squad: updatedSquad };
    }
  }

  if (newNotifications.length === 0) {
    return { clubs: nextClubs, notifications: existingNotifications };
  }

  // Deduplicate by playerId keeping the latest status notification first
  const seenKeys = new Set<string>();
  const merged: RetirementNotification[] = [];
  for (const n of [...newNotifications, ...existingNotifications]) {
    const key = `${n.season}-${n.playerId}-${n.status}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    merged.push(n);
  }

  return {
    clubs: nextClubs,
    notifications: merged.slice(0, 24),
  };
}

/**
 * Processes end-of-season retirements across all clubs before aging into the next season:
 * 1. Accumulates season stats into career totals & updates peakRating.
 * 2. Resolves considering veterans & evaluates active 35+ players.
 * 3. Removes retiring players from squads, saves their RetiredPlayerRecord,
 *    inducts deserving legends into their club's Hall of Fame, and promotes an academy
 *    replacement if a club drops below 20 players.
 * 4. Keeps non-retiring players (including "one_more_season") active for the next season.
 */
export function processEndOfSeasonRetirements(
  state: CareerState,
  championClubId: string,
  rng: () => number = Math.random
): {
  clubs: Record<string, Club>;
  hallOfFame: Record<string, HallOfFameEntry[]>;
  retiredPlayers: RetiredPlayerRecord[];
  notifications: RetirementNotification[];
  seasonRetirements: RetiredPlayerRecord[];
} {
  const nextClubs: Record<string, Club> = {};
  const nextHallOfFame: Record<string, HallOfFameEntry[]> = { ...(state.hallOfFame ?? {}) };
  const existingRetired = state.retiredPlayers ?? [];
  const seasonRetirements: RetiredPlayerRecord[] = [];
  const nextNotifications: RetirementNotification[] = [];

  const blockedNames = new Set<string>(existingRetired.map((r) => r.playerName));
  for (const club of Object.values(state.clubs)) {
    for (const p of club.squad) {
      blockedNames.add(p.name);
    }
  }

  for (const [clubId, club] of Object.entries(state.clubs)) {
    const wonLeague = clubId === championClubId ? 1 : 0;
    const activeSurvivors: Player[] = [];
    const retiringPositions: { pos: Position; role: string }[] = [];

    for (const rawPlayer of club.squad) {
      const profiled = ensurePlayerCareerProfile(rawPlayer);
      // Accumulate this season's stats into cumulative career totals
      const withAccumulatedCareer: Player = {
        ...profiled,
        peakRating: Math.max(profiled.peakRating ?? profiled.rating, profiled.rating),
        careerAppearances: (profiled.careerAppearances ?? 0) + profiled.appearances,
        careerGoals: (profiled.careerGoals ?? 0) + profiled.goals,
        careerAssists: (profiled.careerAssists ?? 0) + profiled.assists,
        careerTrophies: (profiled.careerTrophies ?? 0) + wonLeague,
      };

      const evalRes = withAccumulatedCareer.loanInfo
        ? { changed: false, nextStatus: 'active' as const, performanceRatio: 1 }
        : evaluatePlayerRetirementDecision(
            withAccumulatedCareer,
            state.season,
            true,
            rng
          );

      if (!withAccumulatedCareer.loanInfo && evalRes.nextStatus === 'retiring_end_of_season') {
        const { induct, legendaryRecognition } = shouldInductRetiredPlayerToHallOfFame(
          withAccumulatedCareer,
          0
        );

        let inductedNow = false;
        if (induct) {
          const clubHof = nextHallOfFame[clubId] ?? [];
          const existingIdx = clubHof.findIndex(
            (e) =>
              e.playerId === withAccumulatedCareer.id ||
              e.playerName === withAccumulatedCareer.name
          );
          if (existingIdx === -1) {
            const hofEntry = buildRetiredHallOfFameEntry(
              { ...withAccumulatedCareer, appearances: 0, goals: 0, assists: 0 },
              club,
              state.season,
              legendaryRecognition
            );
            nextHallOfFame[clubId] = [hofEntry, ...clubHof];
            inductedNow = true;
          } else {
            const existing = clubHof[existingIdx];
            const updatedEntry: HallOfFameEntry = {
              ...existing,
              appearances: Math.max(
                existing.appearances,
                withAccumulatedCareer.careerAppearances ?? existing.appearances
              ),
              goals: Math.max(
                existing.goals,
                withAccumulatedCareer.careerGoals ?? existing.goals
              ),
              assists: Math.max(
                existing.assists,
                withAccumulatedCareer.careerAssists ?? existing.assists
              ),
              trophies: Math.max(
                existing.trophies,
                withAccumulatedCareer.careerTrophies ?? existing.trophies
              ),
              ratingPeak: Math.max(
                existing.ratingPeak,
                withAccumulatedCareer.peakRating ?? withAccumulatedCareer.rating
              ),
              legendaryRecognition: Boolean(existing.legendaryRecognition || legendaryRecognition),
              retiredFromCareer: true,
            };
            const copy = [...clubHof];
            copy[existingIdx] = updatedEntry;
            nextHallOfFame[clubId] = copy;
            inductedNow = true;
          }
        }

        const record: RetiredPlayerRecord = {
          id: `ret-${withAccumulatedCareer.id}-s${state.season}`,
          playerName: withAccumulatedCareer.name,
          clubId: club.id,
          clubName: club.name,
          position: withAccumulatedCareer.position,
          role: withAccumulatedCareer.role,
          nationality: withAccumulatedCareer.nationality,
          shirtNumber: withAccumulatedCareer.shirtNumber,
          retiredAge: withAccumulatedCareer.age,
          retiredSeason: state.season,
          peakRating: withAccumulatedCareer.peakRating ?? withAccumulatedCareer.rating,
          finalRating: withAccumulatedCareer.rating,
          careerAppearances: withAccumulatedCareer.careerAppearances ?? 0,
          careerGoals: withAccumulatedCareer.careerGoals ?? 0,
          careerAssists: withAccumulatedCareer.careerAssists ?? 0,
          careerTrophies: withAccumulatedCareer.careerTrophies ?? 0,
          hallOfFameInducted: inductedNow,
          legendaryRecognition,
        };
        seasonRetirements.push(record);
        blockedNames.add(record.playerName);
        retiringPositions.push({
          pos: withAccumulatedCareer.position,
          role: withAccumulatedCareer.role,
        });
      } else {
        // Player continues playing into the next season!
        if (
          evalRes.nextStatus === 'one_more_season' &&
          (clubId === state.userClubId ||
            (withAccumulatedCareer.peakRating ?? withAccumulatedCareer.rating) >= 85)
        ) {
          nextNotifications.push({
            id: `ret-notif-s${state.season + 1}-md1-${withAccumulatedCareer.id}-one_more_season`,
            playerId: withAccumulatedCareer.id,
            playerName: withAccumulatedCareer.name,
            clubId: club.id,
            clubName: club.name,
            age: withAccumulatedCareer.age + 1,
            rating: withAccumulatedCareer.rating,
            peakRating: withAccumulatedCareer.peakRating ?? withAccumulatedCareer.rating,
            status: 'one_more_season',
            performanceRatio: evalRes.performanceRatio,
            season: state.season + 1,
            matchday: 1,
          });
        }
        activeSurvivors.push({
          ...withAccumulatedCareer,
          retirementStatus:
            evalRes.nextStatus === 'one_more_season' ? 'one_more_season' : 'active',
          retirementAnnouncementSeason:
            evalRes.nextStatus === 'one_more_season' ? state.season + 1 : undefined,
        });
      }
    }

    // Promote youth academy replacements if retiring players dropped the squad below 20
    const usedNumbers = new Set(activeSurvivors.map((p) => p.shirtNumber));
    const retiredNumbers = state.retiredNumbers?.[clubId] ?? [];
    let replaceIdx = 0;
    while (activeSurvivors.length < 20 && replaceIdx < retiringPositions.length) {
      const slot = retiringPositions[replaceIdx++];
      activeSurvivors.push(
        generateAcademyReplacement(
          club,
          slot.pos,
          slot.role,
          state.season + 1,
          usedNumbers,
          retiredNumbers,
          blockedNames,
          rng
        )
      );
    }

    nextClubs[clubId] = {
      ...club,
      squad: activeSurvivors,
    };
  }

  return {
    clubs: nextClubs,
    hallOfFame: nextHallOfFame,
    retiredPlayers: [...seasonRetirements, ...existingRetired],
    notifications: nextNotifications.slice(0, 16),
    seasonRetirements,
  };
}
