import { getPlayerChemistryBonus, getPlayerMonths } from './harmony';
import type { Club, FormationId, Mentality, Player, Position } from './types';

export interface FormationSlot {
  index: number;
  position: Position;
  label: string;
  x: number; // 0..100 (left to right on vertical pitch)
  y: number; // 0..100 (top attacking end -> bottom GK end)
}

export const FORMATIONS: Record<FormationId, FormationSlot[]> = {
  '4-3-3': [
    { index: 0, position: 'GK', label: 'GK', x: 50, y: 87 },
    { index: 1, position: 'DEF', label: 'LB', x: 16, y: 70 },
    { index: 2, position: 'DEF', label: 'CB', x: 38, y: 73 },
    { index: 3, position: 'DEF', label: 'CB', x: 62, y: 73 },
    { index: 4, position: 'DEF', label: 'RB', x: 84, y: 70 },
    { index: 5, position: 'MID', label: 'LCM', x: 26, y: 48 },
    { index: 6, position: 'MID', label: 'CDM', x: 50, y: 54 },
    { index: 7, position: 'MID', label: 'RCM', x: 74, y: 48 },
    { index: 8, position: 'FWD', label: 'LW', x: 20, y: 22 },
    { index: 9, position: 'FWD', label: 'ST', x: 50, y: 16 },
    { index: 10, position: 'FWD', label: 'RW', x: 80, y: 22 },
  ],
  '4-4-2': [
    { index: 0, position: 'GK', label: 'GK', x: 50, y: 87 },
    { index: 1, position: 'DEF', label: 'LB', x: 16, y: 70 },
    { index: 2, position: 'DEF', label: 'CB', x: 38, y: 73 },
    { index: 3, position: 'DEF', label: 'CB', x: 62, y: 73 },
    { index: 4, position: 'DEF', label: 'RB', x: 84, y: 70 },
    { index: 5, position: 'MID', label: 'LM', x: 16, y: 46 },
    { index: 6, position: 'MID', label: 'LCM', x: 39, y: 51 },
    { index: 7, position: 'MID', label: 'RCM', x: 61, y: 51 },
    { index: 8, position: 'MID', label: 'RM', x: 84, y: 46 },
    { index: 9, position: 'FWD', label: 'LST', x: 36, y: 19 },
    { index: 10, position: 'FWD', label: 'RST', x: 64, y: 19 },
  ],
  '3-5-2': [
    { index: 0, position: 'GK', label: 'GK', x: 50, y: 87 },
    { index: 1, position: 'DEF', label: 'LCB', x: 26, y: 71 },
    { index: 2, position: 'DEF', label: 'CB', x: 50, y: 73 },
    { index: 3, position: 'DEF', label: 'RCB', x: 74, y: 71 },
    { index: 4, position: 'MID', label: 'LWB', x: 13, y: 49 },
    { index: 5, position: 'MID', label: 'LCM', x: 34, y: 51 },
    { index: 6, position: 'MID', label: 'CAM', x: 50, y: 38 },
    { index: 7, position: 'MID', label: 'RCM', x: 66, y: 51 },
    { index: 8, position: 'MID', label: 'RWB', x: 87, y: 49 },
    { index: 9, position: 'FWD', label: 'LST', x: 37, y: 18 },
    { index: 10, position: 'FWD', label: 'RST', x: 63, y: 18 },
  ],
  '4-5-1': [
    { index: 0, position: 'GK', label: 'GK', x: 50, y: 87 },
    { index: 1, position: 'DEF', label: 'LB', x: 16, y: 70 },
    { index: 2, position: 'DEF', label: 'CB', x: 38, y: 73 },
    { index: 3, position: 'DEF', label: 'CB', x: 62, y: 73 },
    { index: 4, position: 'DEF', label: 'RB', x: 84, y: 70 },
    { index: 5, position: 'MID', label: 'LM', x: 14, y: 44 },
    { index: 6, position: 'MID', label: 'LCM', x: 34, y: 51 },
    { index: 7, position: 'MID', label: 'CAM', x: 50, y: 37 },
    { index: 8, position: 'MID', label: 'RCM', x: 66, y: 51 },
    { index: 9, position: 'MID', label: 'RM', x: 86, y: 44 },
    { index: 10, position: 'FWD', label: 'ST', x: 50, y: 17 },
  ],
  '4-2-3-1': [
    { index: 0, position: 'GK', label: 'GK', x: 50, y: 87 },
    { index: 1, position: 'DEF', label: 'LB', x: 16, y: 70 },
    { index: 2, position: 'DEF', label: 'CB', x: 38, y: 73 },
    { index: 3, position: 'DEF', label: 'CB', x: 62, y: 73 },
    { index: 4, position: 'DEF', label: 'RB', x: 84, y: 70 },
    { index: 5, position: 'MID', label: 'LDM', x: 35, y: 55 },
    { index: 6, position: 'MID', label: 'RDM', x: 65, y: 55 },
    { index: 7, position: 'MID', label: 'CAM', x: 50, y: 38 },
    { index: 8, position: 'FWD', label: 'LW', x: 18, y: 28 },
    { index: 9, position: 'FWD', label: 'ST', x: 50, y: 16 },
    { index: 10, position: 'FWD', label: 'RW', x: 82, y: 28 },
  ],
  '3-4-2-1': [
    { index: 0, position: 'GK', label: 'GK', x: 50, y: 87 },
    { index: 1, position: 'DEF', label: 'LCB', x: 24, y: 71 },
    { index: 2, position: 'DEF', label: 'CB', x: 50, y: 74 },
    { index: 3, position: 'DEF', label: 'RCB', x: 76, y: 71 },
    { index: 4, position: 'MID', label: 'LWB', x: 13, y: 50 },
    { index: 5, position: 'MID', label: 'LCM', x: 37, y: 53 },
    { index: 6, position: 'MID', label: 'RCM', x: 63, y: 53 },
    { index: 7, position: 'MID', label: 'RWB', x: 87, y: 50 },
    { index: 8, position: 'MID', label: 'LAM', x: 32, y: 33 },
    { index: 9, position: 'FWD', label: 'RAM', x: 68, y: 33 },
    { index: 10, position: 'FWD', label: 'ST', x: 50, y: 16 },
  ],
  '3-4-3': [
    { index: 0, position: 'GK', label: 'GK', x: 50, y: 87 },
    { index: 1, position: 'DEF', label: 'LCB', x: 24, y: 71 },
    { index: 2, position: 'DEF', label: 'CB', x: 50, y: 74 },
    { index: 3, position: 'DEF', label: 'RCB', x: 76, y: 71 },
    { index: 4, position: 'MID', label: 'LWB', x: 13, y: 49 },
    { index: 5, position: 'MID', label: 'LCM', x: 38, y: 52 },
    { index: 6, position: 'MID', label: 'RCM', x: 62, y: 52 },
    { index: 7, position: 'MID', label: 'RWB', x: 87, y: 49 },
    { index: 8, position: 'FWD', label: 'LW', x: 20, y: 23 },
    { index: 9, position: 'FWD', label: 'ST', x: 50, y: 16 },
    { index: 10, position: 'FWD', label: 'RW', x: 80, y: 23 },
  ],
  '3-4-1-2': [
    { index: 0, position: 'GK', label: 'GK', x: 50, y: 87 },
    { index: 1, position: 'DEF', label: 'LCB', x: 24, y: 71 },
    { index: 2, position: 'DEF', label: 'CB', x: 50, y: 74 },
    { index: 3, position: 'DEF', label: 'RCB', x: 76, y: 71 },
    { index: 4, position: 'MID', label: 'LWB', x: 13, y: 51 },
    { index: 5, position: 'MID', label: 'LCM', x: 37, y: 54 },
    { index: 6, position: 'MID', label: 'RCM', x: 63, y: 54 },
    { index: 7, position: 'MID', label: 'RWB', x: 87, y: 51 },
    { index: 8, position: 'MID', label: 'CAM', x: 50, y: 35 },
    { index: 9, position: 'FWD', label: 'LST', x: 35, y: 17 },
    { index: 10, position: 'FWD', label: 'RST', x: 65, y: 17 },
  ],
  '5-4-1': [
    { index: 0, position: 'GK', label: 'GK', x: 50, y: 87 },
    { index: 1, position: 'DEF', label: 'LWB', x: 13, y: 65 },
    { index: 2, position: 'DEF', label: 'LCB', x: 32, y: 72 },
    { index: 3, position: 'DEF', label: 'CB', x: 50, y: 74 },
    { index: 4, position: 'DEF', label: 'RCB', x: 68, y: 72 },
    { index: 5, position: 'DEF', label: 'RWB', x: 87, y: 65 },
    { index: 6, position: 'MID', label: 'LM', x: 20, y: 44 },
    { index: 7, position: 'MID', label: 'LCM', x: 40, y: 49 },
    { index: 8, position: 'MID', label: 'RCM', x: 60, y: 49 },
    { index: 9, position: 'MID', label: 'RM', x: 80, y: 44 },
    { index: 10, position: 'FWD', label: 'ST', x: 50, y: 17 },
  ],
};

export const FORMATION_LIST: FormationId[] = [
  '4-3-3',
  '4-2-3-1',
  '4-4-2',
  '3-4-2-1',
  '3-4-3',
  '3-4-1-2',
  '3-5-2',
  '4-5-1',
  '5-4-1',
];

export function getEffectivePlayerRating(player: Player, slotPos: Position): number {
  if (player.position === slotPos) return player.rating;
  if (player.position === 'GK' || slotPos === 'GK') {
    return Math.max(40, Math.round(player.rating * 0.65));
  }
  const order: Record<Position, number> = { GK: 0, DEF: 1, MID: 2, FWD: 3 };
  const dist = Math.abs(order[player.position] - order[slotPos]);
  if (dist === 1) return Math.max(50, Math.round(player.rating * 0.91));
  return Math.max(45, Math.round(player.rating * 0.8));
}

export function getHarmonyEffectiveRating(player: Player, slotPos: Position): number {
  const posEff = getEffectivePlayerRating(player, slotPos);
  const chemBonus = getPlayerChemistryBonus(getPlayerMonths(player));
  return Math.min(99, posEff + chemBonus);
}

export interface AutoLineupOptions {
  preferRotation?: boolean;
  excludeUnavailable?: boolean;
}

export function isPlayerAvailableForSelection(player: Player): boolean {
  return !player.injury && (player.suspendedMatches ?? 0) <= 0;
}

function getLineupSelectionScore(player: Player, preferRotation: boolean): number {
  const chemBonus = getPlayerChemistryBonus(getPlayerMonths(player));
  const sharpness = player.sharpness ?? 75;
  const morale = player.morale ?? 72;
  const fatigue = player.fatigue ?? 20;
  const formBonus = (player.goals * 0.6 + player.assists * 0.45) * 0.25;
  const fatiguePenalty = preferRotation
    ? Math.max(0, fatigue - 35) * 0.46
    : Math.max(0, fatigue - 58) * 0.28;
  const rotationFreshBoost = preferRotation && fatigue <= 30 ? 1.8 : 0;

  return (
    player.rating +
    chemBonus +
    (sharpness - 75) * 0.08 +
    (morale - 72) * 0.06 +
    formBonus +
    rotationFreshBoost -
    fatiguePenalty
  );
}

function orderTacticalBench(pool: Player[]): Player[] {
  const available = pool.filter(isPlayerAvailableForSelection);
  const unavailable = pool.filter((p) => !isPlayerAvailableForSelection(p));
  const picked: Player[] = [];
  const remaining = [...available];

  const takeBest = (pos?: Position) => {
    const idx = pos ? remaining.findIndex((p) => p.position === pos) : 0;
    if (idx !== -1 && remaining[idx]) {
      picked.push(remaining.splice(idx, 1)[0]);
    }
  };

  // Structured matchday bench: 1 GK, 2 DEF, 2 MID, 2 FWD, then highest-rated depth
  takeBest('GK');
  takeBest('DEF');
  takeBest('MID');
  takeBest('FWD');
  takeBest('DEF');
  takeBest('MID');
  takeBest('FWD');

  return [...picked, ...remaining, ...unavailable];
}

export function autoPickLineup(
  players: Player[],
  formation: FormationId,
  options?: AutoLineupOptions
): Player[] {
  const slots = FORMATIONS[formation];
  const excludeUnavailable = options?.excludeUnavailable ?? true;
  const preferRotation = options?.preferRotation ?? false;

  const sortByScore = (a: Player, b: Player) => {
    const scoreA = getLineupSelectionScore(a, preferRotation);
    const scoreB = getLineupSelectionScore(b, preferRotation);
    if (scoreB !== scoreA) return scoreB - scoreA;
    return b.rating - a.rating;
  };

  const fitPool = excludeUnavailable
    ? players.filter(isPlayerAvailableForSelection).sort(sortByScore)
    : [...players].sort(sortByScore);
  const unavailablePool = excludeUnavailable
    ? players.filter((p) => !isPlayerAvailableForSelection(p)).sort(sortByScore)
    : [];

  const starters: (Player | null)[] = Array(11).fill(null);

  // First pass: exact position match among fit & eligible players
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    const idx = fitPool.findIndex((p) => p.position === slot.position);
    if (idx !== -1) {
      starters[i] = fitPool.splice(idx, 1)[0];
    }
  }

  // Second pass: best effective rating among remaining fit players
  for (let i = 0; i < slots.length; i++) {
    if (!starters[i] && fitPool.length > 0) {
      let bestIdx = 0;
      let bestScore = -1;
      for (let j = 0; j < fitPool.length; j++) {
        const eff =
          getEffectivePlayerRating(fitPool[j], slots[i].position) +
          (getLineupSelectionScore(fitPool[j], preferRotation) - fitPool[j].rating) * 0.5;
        if (eff > bestScore) {
          bestScore = eff;
          bestIdx = j;
        }
      }
      starters[i] = fitPool.splice(bestIdx, 1)[0];
    }
  }

  // Emergency third pass only if fewer than 11 fit players exist
  for (let i = 0; i < slots.length; i++) {
    if (!starters[i] && unavailablePool.length > 0) {
      starters[i] = unavailablePool.shift()!;
    }
  }

  const chosenStarters = starters.filter((p): p is Player => p !== null);
  const orderedBench = orderTacticalBench([...fitPool, ...unavailablePool]);
  return [...chosenStarters, ...orderedBench];
}

export function recommendBestFormationForSquad(
  players: Player[],
  preferredFormation?: FormationId
): { formation: FormationId; avgStarterOvr: number; outOfPositionCount: number } {
  let bestFormation: FormationId = preferredFormation ?? '4-3-3';
  let bestScore = -1;
  let bestOutOfPos = 11;
  let bestAvg = 0;

  for (const formation of FORMATION_LIST) {
    const picked = autoPickLineup(players, formation, { excludeUnavailable: true });
    const slots = FORMATIONS[formation];
    let total = 0;
    let outOfPos = 0;
    for (let i = 0; i < slots.length; i++) {
      const p = picked[i];
      if (!p) continue;
      if (p.position !== slots[i].position) outOfPos++;
      total += getHarmonyEffectiveRating(p, slots[i].position);
    }
    const avg = total / 11;
    const bonus = formation === preferredFormation ? 0.35 : 0;
    const score = avg - outOfPos * 1.4 + bonus;
    if (score > bestScore) {
      bestScore = score;
      bestFormation = formation;
      bestOutOfPos = outOfPos;
      bestAvg = Math.round(avg * 10) / 10;
    }
  }

  return {
    formation: bestFormation,
    avgStarterOvr: bestAvg,
    outOfPositionCount: bestOutOfPos,
  };
}

export function pickBestMatchSubstitute(
  benchPlayers: Player[],
  targetPosition: Position,
  options?: { excludeIds?: Set<string>; attackingNeed?: boolean; defensiveNeed?: boolean }
): Player | null {
  const excluded = options?.excludeIds ?? new Set<string>();
  const eligible = benchPlayers.filter(
    (p) => !excluded.has(p.id) && isPlayerAvailableForSelection(p)
  );
  if (eligible.length === 0) return null;

  const isGkNeed = targetPosition === 'GK';
  const scored = eligible
    .filter((p) => (isGkNeed ? true : p.position !== 'GK' || eligible.every((e) => e.position === 'GK')))
    .map((p) => {
      let score = getEffectivePlayerRating(p, targetPosition);
      if (p.position === targetPosition) score += 6;
      if (options?.attackingNeed && (p.position === 'FWD' || p.position === 'MID')) score += 4;
      if (options?.defensiveNeed && (p.position === 'DEF' || p.position === 'MID')) score += 4;
      score += ((p.sharpness ?? 75) - 70) * 0.08 - Math.max(0, (p.fatigue ?? 20) - 45) * 0.15;
      return { player: p, score };
    })
    .sort((a, b) => b.score - a.score);

  return scored[0]?.player ?? eligible[0] ?? null;
}

type LineRatings = {
  overall: number;
  attack: number;
  midfield: number;
  defense: number;
};

const lineRatingsCache = new WeakMap<Player[], Map<string, LineRatings>>();

export function getTeamLineRatings(club: Club): LineRatings {
  const key = `${club.formation}|${club.mentality}`;
  let squadCache = lineRatingsCache.get(club.squad);
  const hit = squadCache?.get(key);
  if (hit) return hit;

  const slots = FORMATIONS[club.formation];
  let defSum = 0;
  let defCount = 0;
  let midSum = 0;
  let midCount = 0;
  let attSum = 0;
  let attCount = 0;
  let total = 0;

  for (let i = 0; i < 11; i++) {
    const player = club.squad[i];
    const slot = slots[i];
    if (!player || !slot) continue;
    const eff = getHarmonyEffectiveRating(player, slot.position);
    total += eff;
    if (slot.position === 'GK' || slot.position === 'DEF') {
      defSum += eff;
      defCount++;
    } else if (slot.position === 'MID') {
      midSum += eff;
      midCount++;
    } else {
      attSum += eff;
      attCount++;
    }
  }

  const mentalityBonus = getMentalityModifiers(club.mentality);
  const overall = Math.round(total / Math.max(1, Math.min(11, club.squad.length)));
  const attack = Math.round((attCount ? attSum / attCount : overall) + mentalityBonus.attackOvrDelta);
  const midfield = Math.round(midCount ? midSum / midCount : overall);
  const defense = Math.round((defCount ? defSum / defCount : overall) + mentalityBonus.defenseOvrDelta);

  const computed: LineRatings = { overall, attack, midfield, defense };
  if (!squadCache) {
    squadCache = new Map<string, LineRatings>();
    lineRatingsCache.set(club.squad, squadCache);
  }
  squadCache.set(key, computed);
  return computed;
}

export function getMentalityModifiers(mentality: Mentality): {
  attackFactor: number;
  defenseFactor: number;
  possessionBonus: number;
  attackOvrDelta: number;
  defenseOvrDelta: number;
} {
  switch (mentality) {
    case 'defensive':
      return {
        attackFactor: 0.84,
        defenseFactor: 1.15,
        possessionBonus: -4,
        attackOvrDelta: -2,
        defenseOvrDelta: 2,
      };
    case 'attacking':
      return {
        attackFactor: 1.18,
        defenseFactor: 0.86,
        possessionBonus: 4,
        attackOvrDelta: 2,
        defenseOvrDelta: -2,
      };
    case 'balanced':
    default:
      return {
        attackFactor: 1,
        defenseFactor: 1,
        possessionBonus: 0,
        attackOvrDelta: 0,
        defenseOvrDelta: 0,
      };
  }
}

export function swapSquadPlayers(squad: Player[], indexA: number, indexB: number): Player[] {
  if (
    indexA === indexB ||
    indexA < 0 ||
    indexB < 0 ||
    indexA >= squad.length ||
    indexB >= squad.length
  ) {
    return squad;
  }
  const next = [...squad];
  const temp = next[indexA];
  next[indexA] = next[indexB];
  next[indexB] = temp;
  return next;
}
