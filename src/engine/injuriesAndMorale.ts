import { TACTICAL_STYLES } from './tacticsEngine';
import type {
  CareerState,
  Club,
  DressingRoomState,
  InjurySeverity,
  InjuryType,
  Player,
  PlayerInjury,
  PlayerRelationship,
  RehabPlan,
  TacticalStyle,
  TrainingIntensity,
} from './types';

// ---------- SYSTEM 9: REALISTIC INJURY & MEDICAL SYSTEM ----------

export function ensurePlayerCondition(p: Player): Player {
  return {
    ...p,
    morale: p.morale ?? 74,
    fatigue: p.fatigue ?? 16,
    sharpness: p.sharpness ?? 82,
    contractYears: p.contractYears ?? 3,
    potential: p.potential ?? Math.max(p.rating, p.age <= 22 ? Math.min(93, p.rating + 6) : p.rating),
    injuryHistory: p.injuryHistory ?? [],
    redCards: p.redCards ?? 0,
    suspendedMatches: p.suspendedMatches ?? 0,
  };
}

export function getInjuryMeta(type: InjuryType): {
  labelEn: string;
  labelFa: string;
  severity: InjurySeverity;
  minMatches: number;
  maxMatches: number;
} {
  switch (type) {
    case 'minor-knock':
      return { labelEn: 'Minor Knock', labelFa: 'ضرب‌دیدگی جزئی', severity: 'minor', minMatches: 1, maxMatches: 1 };
    case 'muscle-strain':
      return { labelEn: 'Muscle Strain', labelFa: 'کشیدگی عضلانی', severity: 'minor', minMatches: 1, maxMatches: 2 };
    case 'hamstring':
      return { labelEn: 'Hamstring Tear', labelFa: 'آسیب همسترینگ', severity: 'moderate', minMatches: 2, maxMatches: 4 };
    case 'ligament-tear':
      return { labelEn: 'Ligament Tear', labelFa: 'پارگی رباط', severity: 'severe', minMatches: 4, maxMatches: 7 };
    case 'fracture':
      return { labelEn: 'Stress Fracture', labelFa: 'شکستگی', severity: 'severe', minMatches: 5, maxMatches: 8 };
  }
}

export function createPlayerInjury(
  player: Player,
  type: InjuryType,
  matchday: number,
  season: number,
  rng: () => number = Math.random
): PlayerInjury {
  const meta = getInjuryMeta(type);
  const agePenalty = player.age >= 33 ? 1 : 0;
  const baseMatches =
    meta.minMatches + Math.floor(rng() * (meta.maxMatches - meta.minMatches + 1)) + agePenalty;
  return {
    type,
    severity: meta.severity,
    matchesRemaining: baseMatches,
    initialMatches: baseMatches,
    rehabPlan: 'standard',
    diagnosedMatchday: matchday,
    diagnosedSeason: season,
    reinjuryRisk: meta.severity === 'severe' ? 0.22 : meta.severity === 'moderate' ? 0.14 : 0.06,
  };
}

/**
 * Evaluates in-match injury probability influenced by fatigue, age, pressing style, and injury history.
 */
export function rollInMatchInjury(
  player: Player,
  style: TacticalStyle,
  trainingIntensity: TrainingIntensity,
  rng: () => number = Math.random
): { type: InjuryType; severity: InjurySeverity } | null {
  const fatigue = player.fatigue ?? 18;
  const styleMult = TACTICAL_STYLES[style]?.injuryRiskMult ?? 1;
  const intensityMult = trainingIntensity === 'intense' ? 1.25 : trainingIntensity === 'light' ? 0.8 : 1;
  const fatigueFactor = fatigue >= 75 ? 2.4 : fatigue >= 55 ? 1.55 : 0.85;
  const ageFactor = player.age >= 34 ? 1.35 : player.age <= 21 ? 0.85 : 1.0;
  const historyFactor = 1 + Math.min(0.6, (player.injuryHistory?.length ?? 0) * 0.12);

  // Per-match injury check (roughly 2-5% for a tired/hard-pressed squad per minute window)
  const prob = 0.0085 * styleMult * intensityMult * fatigueFactor * ageFactor * historyFactor;
  if (rng() >= prob) return null;

  const r = rng();
  const type: InjuryType =
    r < 0.34
      ? 'minor-knock'
      : r < 0.64
        ? 'muscle-strain'
        : r < 0.84
          ? 'hamstring'
          : r < 0.94
            ? 'ligament-tear'
            : 'fracture';
  return { type, severity: getInjuryMeta(type).severity };
}

/**
 * Match-performance rating penalty from fatigue, low sharpness, or rushed recovery.
 */
export function getPlayerConditionModifier(player: Player): number {
  if (player.injury) return -18;
  if ((player.suspendedMatches ?? 0) > 0) return -18;
  const fatigue = player.fatigue ?? 18;
  const sharpness = player.sharpness ?? 82;
  const morale = player.morale ?? 74;

  let mod = 0;
  if (fatigue >= 80) mod -= 4.2;
  else if (fatigue >= 65) mod -= 2.2;
  else if (fatigue >= 50) mod -= 0.9;

  if (sharpness < 60) mod -= 1.5;
  else if (sharpness >= 90) mod += 0.7;

  if (morale >= 85) mod += 1.2;
  else if (morale <= 42) mod -= 1.8;

  return mod;
}

/**
 * Advances fatigue, match sharpness, injury recovery, and suspensions after a matchday.
 */
export function applyPostMatchdayConditionUpdate(
  club: Club,
  starterIds: Set<string>,
  matchInjuries: Array<{ playerId: string; type: InjuryType }>,
  redCardIds: Set<string>,
  style: TacticalStyle,
  trainingIntensity: TrainingIntensity,
  matchday: number,
  season: number,
  trainingLevel = 1,
  rng: () => number = Math.random
): Club {
  const styleLoad = TACTICAL_STYLES[style]?.fatigueLoad ?? 1.0;
  const intensityLoad = trainingIntensity === 'intense' ? 6 : trainingIntensity === 'light' ? -3 : 1;
  const recoveryBoost = trainingLevel * 1.4;
  const injuryMap = new Map<string, InjuryType>();
  for (const inj of matchInjuries) {
    injuryMap.set(inj.playerId, inj.type);
  }

  const nextSquad = club.squad.map((raw) => {
    const p = ensurePlayerCondition(raw);
    const played = starterIds.has(p.id);
    const prevInjury = p.injury;
    let nextInjury: PlayerInjury | undefined = prevInjury;
    let history = [...(p.injuryHistory ?? [])];

    // Decrement active suspension if they sat this match out
    let suspendedMatches = p.suspendedMatches ?? 0;
    if (redCardIds.has(p.id)) {
      suspendedMatches = 1;
    } else if (suspendedMatches > 0 && !played) {
      suspendedMatches = Math.max(0, suspendedMatches - 1);
    }

    // Progress existing injury recovery
    if (prevInjury) {
      const recoveryStep = prevInjury.rehabPlan === 'physio-rehab' ? (rng() < 0.35 ? 2 : 1) : 1;
      const remaining = Math.max(0, prevInjury.matchesRemaining - recoveryStep);
      if (remaining === 0) {
        history = [
          {
            season: prevInjury.diagnosedSeason,
            matchday: prevInjury.diagnosedMatchday,
            type: prevInjury.type,
            severity: prevInjury.severity,
            matchesMissed: prevInjury.initialMatches,
          },
          ...history,
        ].slice(0, 8);
        nextInjury = undefined;
      } else {
        nextInjury = { ...prevInjury, matchesRemaining: remaining };
      }
    }

    // Apply newly sustained match injury
    const newInjType = injuryMap.get(p.id);
    if (newInjType && !nextInjury) {
      nextInjury = createPlayerInjury(p, newInjType, matchday, season, rng);
    }

    // Small training injury risk when intensity is 'intense' and player is fatigued
    if (!nextInjury && !played && trainingIntensity === 'intense' && (p.fatigue ?? 20) >= 62 && rng() < 0.03) {
      nextInjury = createPlayerInjury(p, 'muscle-strain', matchday, season, rng);
    }

    const baseFatigue = p.fatigue ?? 18;
    const nextFatigue = nextInjury
      ? Math.max(10, baseFatigue - 12)
      : played
        ? Math.min(98, Math.round(baseFatigue + 15 * styleLoad + intensityLoad - recoveryBoost))
        : Math.max(6, Math.round(baseFatigue - 16 - recoveryBoost + Math.max(0, intensityLoad)));

    const nextSharpness = nextInjury
      ? Math.max(45, (p.sharpness ?? 80) - 8)
      : played
        ? Math.min(100, (p.sharpness ?? 80) + 5)
        : Math.max(55, (p.sharpness ?? 80) - 2);

    return {
      ...p,
      fatigue: nextFatigue,
      sharpness: nextSharpness,
      injury: nextInjury,
      injuryHistory: history,
      suspendedMatches,
      redCards: (p.redCards ?? 0) + (redCardIds.has(p.id) ? 1 : 0),
    };
  });

  return { ...club, squad: nextSquad };
}

/**
 * Sets medical rehab plan for an injured player.
 * 'physio-rehab' costs €350k to safely speed up healing & cut reinjury risk.
 * 'rush-back' immediately trims 1 match off recovery (or clears a 1-match knock) at high reinjury risk.
 */
export function setPlayerRehabPlan(
  state: CareerState,
  playerId: string,
  plan: RehabPlan
): { state: CareerState; error?: string } {
  const club = state.clubs[state.userClubId];
  const player = club.squad.find((p) => p.id === playerId);
  if (!player || !player.injury) {
    return { state, error: 'Player is not currently injured.' };
  }

  let budgetDelta = 0;
  let nextInjury: PlayerInjury | undefined = { ...player.injury, rehabPlan: plan };
  let nextFatigue = player.fatigue ?? 25;

  if (plan === 'physio-rehab') {
    if (player.injury.rehabPlan === 'physio-rehab') {
      return { state, error: 'Specialist physio rehab is already active.' };
    }
    const fee = 350_000;
    if (club.budget < fee) {
      return { state, error: 'Insufficient budget (€0.35M required for specialist physio).' };
    }
    budgetDelta = -fee;
    nextInjury = {
      ...nextInjury,
      reinjuryRisk: Math.max(0.02, Number((nextInjury.reinjuryRisk * 0.5).toFixed(2))),
    };
  } else if (plan === 'rush-back') {
    if (player.injury.severity === 'severe' && player.injury.matchesRemaining > 2) {
      return { state, error: 'Medical staff forbid rushing back a severe injury this early.' };
    }
    const reduced = Math.max(0, player.injury.matchesRemaining - 1);
    if (reduced === 0) {
      nextInjury = undefined;
      nextFatigue = Math.min(92, nextFatigue + 22);
    } else {
      nextInjury = {
        ...nextInjury,
        matchesRemaining: reduced,
        reinjuryRisk: Math.min(0.65, Number((nextInjury.reinjuryRisk + 0.25).toFixed(2))),
      };
    }
  }

  const nextSquad = club.squad.map((p) =>
    p.id === playerId
      ? {
          ...p,
          fatigue: nextFatigue,
          injury: nextInjury,
          morale: plan === 'rush-back' ? Math.max(35, (p.morale ?? 74) - 5) : Math.min(100, (p.morale ?? 74) + 3),
        }
      : p
  );

  return {
    state: {
      ...state,
      clubs: {
        ...state.clubs,
        [club.id]: {
          ...club,
          budget: club.budget + budgetDelta,
          squad: nextSquad,
        },
      },
    },
  };
}

// ---------- SYSTEM 10: PLAYER RELATIONSHIPS & DRESSING ROOM ----------

export function pickDefaultCaptainId(club: Club): string | undefined {
  const candidates = [...club.squad].sort((a, b) => {
    const scoreA = a.monthsAtClub * 0.9 + a.rating * 1.4 + (a.age >= 26 ? 10 : 0);
    const scoreB = b.monthsAtClub * 0.9 + b.rating * 1.4 + (b.age >= 26 ? 10 : 0);
    return scoreB - scoreA;
  });
  return candidates[0]?.id;
}

export function buildDressingRoom(
  club: Club,
  prev?: DressingRoomState
): DressingRoomState {
  const squad = club.squad.map(ensurePlayerCondition);
  const captainStillHere = prev?.captainId && squad.some((p) => p.id === prev.captainId);
  const captainId = captainStillHere ? prev.captainId : pickDefaultCaptainId(club);

  const relationships: PlayerRelationship[] = [];
  const seenPairs = new Set<string>();
  const addRel = (
    a: Player,
    b: Player,
    kind: PlayerRelationship['kind'],
    strength: number,
    note: string,
    noteFa: string
  ) => {
    const key = [a.id, b.id].sort().join(':');
    if (seenPairs.has(key)) return;
    seenPairs.add(key);
    relationships.push({
      id: `rel-${key}`,
      playerAId: a.id,
      playerBId: b.id,
      playerAName: a.name,
      playerBName: b.name,
      kind,
      strength,
      note,
      noteFa,
    });
  };

  // 1. Veteran Mentorships (age >= 29 mentoring age <= 22 in same positional unit)
  const veterans = squad.filter((p) => p.age >= 29 && p.rating >= 74);
  const youngsters = squad.filter((p) => p.age <= 22);
  for (const vet of veterans) {
    const mentee = youngsters.find(
      (y) => y.position === vet.position && !seenPairs.has([vet.id, y.id].sort().join(':'))
    );
    if (mentee && relationships.filter((r) => r.kind === 'mentorship').length < 3) {
      addRel(
        vet,
        mentee,
        'mentorship',
        Math.min(96, 70 + Math.round((vet.rating - 70) * 1.2)),
        `${vet.name} mentors young ${mentee.name} in training.`,
        `${vet.name} به بازیکن جوان ${mentee.name} در تمرینات مشاوره می‌دهد.`
      );
    }
  }

  // 2. Friendships (shared nationality or long-serving starting XI partners)
  for (let i = 0; i < Math.min(14, squad.length); i++) {
    for (let j = i + 1; j < Math.min(16, squad.length); j++) {
      if (relationships.filter((r) => r.kind === 'friendship').length >= 4) break;
      const a = squad[i];
      const b = squad[j];
      const sameNat = a.nationality === b.nationality;
      const sharedUnit = a.position === b.position && a.monthsAtClub >= 18 && b.monthsAtClub >= 18;
      if (sameNat || sharedUnit) {
        addRel(
          a,
          b,
          'friendship',
          sameNat ? 84 : 76,
          sameNat
            ? `Close bond sharing ${a.nationality} roots and strong on-pitch chemistry.`
            : `Long-standing partnership inside the ${a.position} unit.`,
          sameNat
            ? `دوستی نزدیک و هماهنگی بالا بین دو هم‌وطن (${a.nationality}).`
            : `همکاری طولانی‌مدت و درک متقابل در خط ${a.position}.`
        );
      }
    }
  }

  // 3. Conflicts (bench frustration / competing for same spot with low morale)
  const frustratedBench = squad
    .slice(11)
    .filter((p) => (p.morale ?? 74) < 55 || p.transferRequested || (p.rating >= 77 && p.appearances <= 1));
  for (const unhappy of frustratedBench.slice(0, 2)) {
    const rivalStarter = squad
      .slice(0, 11)
      .find((s) => s.position === unhappy.position && s.id !== unhappy.id);
    if (rivalStarter) {
      addRel(
        unhappy,
        rivalStarter,
        'conflict',
        68,
        `${unhappy.name} is frustrated fighting ${rivalStarter.name} for starting minutes.`,
        `تنش بین ${unhappy.name} و ${rivalStarter.name} بر سر جایگاه ترکیب اصلی.`
      );
    }
  }

  const avgMorale =
    squad.reduce((sum, p) => sum + (p.morale ?? 74), 0) / Math.max(1, squad.length);
  const friendships = relationships.filter((r) => r.kind === 'friendship').length;
  const mentorships = relationships.filter((r) => r.kind === 'mentorship').length;
  const conflicts = relationships.filter((r) => r.kind === 'conflict').length;
  const captain = squad.find((p) => p.id === captainId);
  const captainLeadership = captain ? (captain.monthsAtClub >= 24 ? 5 : 2) + (captain.rating >= 80 ? 3 : 1) : 0;

  const atmosphereScore = Math.max(
    18,
    Math.min(100, Math.round(avgMorale * 0.78 + friendships * 4 + mentorships * 3.5 + captainLeadership - conflicts * 9))
  );

  // Chemistry boost fed directly into match simulation (-2 .. +3)
  const chemistryBoost =
    atmosphereScore >= 86
      ? 2.8
      : atmosphereScore >= 74
        ? 1.6
        : atmosphereScore >= 60
          ? 0.5
          : atmosphereScore >= 45
            ? -0.6
            : -1.8;

  return {
    captainId,
    atmosphereScore,
    relationships,
    chemistryBoost,
  };
}

export function updateSquadMoraleAfterMatch(
  club: Club,
  starterIds: Set<string>,
  outcome: 'W' | 'D' | 'L',
  isDerby: boolean
): Club {
  const teamDelta =
    outcome === 'W' ? (isDerby ? 7 : 4) : outcome === 'D' ? 0 : isDerby ? -7 : -4;

  const nextSquad = club.squad.map((raw) => {
    const p = ensurePlayerCondition(raw);
    const played = starterIds.has(p.id);
    const playTimeDelta = played ? 2 : p.rating >= club.baseOvr - 2 && !p.injury ? -3 : -1;
    const nextMorale = Math.max(20, Math.min(100, (p.morale ?? 74) + teamDelta + playTimeDelta));
    return {
      ...p,
      morale: nextMorale,
    };
  });

  return { ...club, squad: nextSquad };
}

/**
 * Applies emotional morale drop to close friends/mentees when a player is sold or leaves.
 */
export function applyDepartureMoraleImpact(
  club: Club,
  departedPlayerId: string,
  dressingRoom?: DressingRoomState
): { club: Club; affectedNames: string[] } {
  if (!dressingRoom) return { club, affectedNames: [] };
  const closeIds = new Set<string>();
  for (const rel of dressingRoom.relationships) {
    if (rel.kind === 'conflict') continue;
    if (rel.playerAId === departedPlayerId) closeIds.add(rel.playerBId);
    if (rel.playerBId === departedPlayerId) closeIds.add(rel.playerAId);
  }
  if (closeIds.size === 0) return { club, affectedNames: [] };

  const affectedNames: string[] = [];
  const nextSquad = club.squad.map((p) => {
    if (!closeIds.has(p.id)) return p;
    affectedNames.push(p.name);
    return {
      ...p,
      morale: Math.max(25, (p.morale ?? 74) - 8),
    };
  });

  return { club: { ...club, squad: nextSquad }, affectedNames };
}

export function setTeamCaptain(state: CareerState, playerId: string): CareerState {
  const club = state.clubs[state.userClubId];
  if (!club.squad.some((p) => p.id === playerId)) return state;
  const prev = state.dressingRoom ?? buildDressingRoom(club);
  const updated = buildDressingRoom(club, { ...prev, captainId: playerId });
  return {
    ...state,
    dressingRoom: updated,
  };
}
