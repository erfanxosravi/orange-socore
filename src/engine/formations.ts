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

export const FORMATION_LIST: FormationId[] = ['4-3-3', '4-4-2', '3-5-2', '4-5-1', '5-4-1'];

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

export function autoPickLineup(players: Player[], formation: FormationId): Player[] {
  const slots = FORMATIONS[formation];
  const remaining = [...players].sort((a, b) => {
    const scoreA = a.rating + getPlayerChemistryBonus(getPlayerMonths(a));
    const scoreB = b.rating + getPlayerChemistryBonus(getPlayerMonths(b));
    if (scoreB !== scoreA) return scoreB - scoreA;
    return b.rating - a.rating;
  });
  const starters: (Player | null)[] = Array(11).fill(null);

  // First pass: exact position match
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    const idx = remaining.findIndex((p) => p.position === slot.position);
    if (idx !== -1) {
      starters[i] = remaining.splice(idx, 1)[0];
    }
  }

  // Second pass: best effective rating for any unfilled slot
  for (let i = 0; i < slots.length; i++) {
    if (!starters[i] && remaining.length > 0) {
      let bestIdx = 0;
      let bestScore = -1;
      for (let j = 0; j < remaining.length; j++) {
        const eff = getEffectivePlayerRating(remaining[j], slots[i].position);
        if (eff > bestScore) {
          bestScore = eff;
          bestIdx = j;
        }
      }
      starters[i] = remaining.splice(bestIdx, 1)[0];
    }
  }

  const chosenStarters = starters.filter((p): p is Player => p !== null);
  return [...chosenStarters, ...remaining];
}

export function getTeamLineRatings(club: Club): {
  overall: number;
  attack: number;
  midfield: number;
  defense: number;
} {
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

  return { overall, attack, midfield, defense };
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
