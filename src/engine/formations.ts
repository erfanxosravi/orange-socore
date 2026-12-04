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

export type SlotRoleFit = 'natural' | 'secondary' | 'out-of-position';

function normalizeSlotRole(slotLabel?: string, fallbackPos?: Position): string {
  const raw = (slotLabel ?? '').trim().toUpperCase();
  if (!raw) {
    if (fallbackPos === 'GK') return 'GK';
    if (fallbackPos === 'DEF') return 'CB';
    if (fallbackPos === 'MID') return 'CM';
    if (fallbackPos === 'FWD') return 'ST';
    return 'CM';
  }
  if (raw === 'LCB' || raw === 'RCB' || raw === 'CB') return 'CB';
  if (raw === 'LDM' || raw === 'RDM' || raw === 'CDM' || raw === 'DM') return 'CDM';
  if (raw === 'LCM' || raw === 'RCM' || raw === 'CM') return 'CM';
  if (raw === 'LST' || raw === 'RST' || raw === 'ST' || raw === 'CF') return 'ST';
  return raw;
}

function normalizePlayerRole(player: Player): string {
  const raw = (player.role ?? '').trim().toUpperCase();
  if (!raw) {
    if (player.position === 'GK') return 'GK';
    if (player.position === 'DEF') return 'CB';
    if (player.position === 'MID') return 'CM';
    return 'ST';
  }
  if (raw === 'LCB' || raw === 'RCB' || raw === 'CB') return 'CB';
  if (raw === 'LDM' || raw === 'RDM' || raw === 'CDM' || raw === 'DM') return 'CDM';
  if (raw === 'LCM' || raw === 'RCM' || raw === 'CM') return 'CM';
  if (raw === 'LST' || raw === 'RST' || raw === 'ST' || raw === 'CF') return 'ST';
  if (raw === 'LAM' || raw === 'RAM' || raw === 'AM' || raw === 'CAM') return 'CAM';
  return raw;
}

function getNaturalAndSecondaryRolesForSlot(slotRole: string): {
  exact: string[];
  natural: string[];
  secondary: string[];
} {
  switch (slotRole) {
    case 'GK':
      return { exact: ['GK'], natural: ['GK'], secondary: [] };
    case 'CB':
      return { exact: ['CB'], natural: ['CB'], secondary: [] };
    case 'LB':
      return { exact: ['LB'], natural: ['LB', 'LWB'], secondary: [] };
    case 'RB':
      return { exact: ['RB'], natural: ['RB', 'RWB'], secondary: [] };
    case 'LWB':
      return { exact: ['LWB'], natural: ['LWB', 'LB'], secondary: ['LM', 'LW'] };
    case 'RWB':
      return { exact: ['RWB'], natural: ['RWB', 'RB'], secondary: ['RM', 'RW'] };
    case 'CDM':
      return { exact: ['CDM'], natural: ['CDM'], secondary: ['CM'] };
    case 'CM':
      return { exact: ['CM'], natural: ['CM'], secondary: ['CDM', 'CAM'] };
    case 'CAM':
      return { exact: ['CAM'], natural: ['CAM'], secondary: ['CM', 'LW', 'RW', 'LM', 'RM', 'ST'] };
    case 'LAM':
      return { exact: ['CAM', 'LW'], natural: ['CAM', 'LW', 'LM'], secondary: ['CM', 'RW', 'RM', 'ST'] };
    case 'RAM':
      return { exact: ['CAM', 'RW'], natural: ['CAM', 'RW', 'RM'], secondary: ['CM', 'LW', 'LM', 'ST'] };
    case 'LM':
      return { exact: ['LM', 'LW'], natural: ['LM', 'LW'], secondary: ['LWB', 'LB', 'CAM', 'CM', 'RM', 'RW'] };
    case 'RM':
      return { exact: ['RM', 'RW'], natural: ['RM', 'RW'], secondary: ['RWB', 'RB', 'CAM', 'CM', 'LM', 'LW'] };
    case 'LW':
      return { exact: ['LW'], natural: ['LW', 'LM'], secondary: ['RW', 'RM', 'CAM', 'ST'] };
    case 'RW':
      return { exact: ['RW'], natural: ['RW', 'RM'], secondary: ['LW', 'LM', 'CAM', 'ST'] };
    case 'ST':
      return { exact: ['ST'], natural: ['ST'], secondary: ['LW', 'RW', 'CAM'] };
    default:
      return { exact: [slotRole], natural: [slotRole], secondary: [] };
  }
}

export function getSlotRoleFit(
  player: Player,
  slot: { position: Position; label?: string }
): SlotRoleFit {
  const playerRole = normalizePlayerRole(player);
  const slotRole = normalizeSlotRole(slot.label, slot.position);

  if (slotRole === 'GK' || slot.position === 'GK' || playerRole === 'GK' || player.position === 'GK') {
    return (slotRole === 'GK' || slot.position === 'GK') && (playerRole === 'GK' || player.position === 'GK')
      ? 'natural'
      : 'out-of-position';
  }

  if (!slot.label) {
    return player.position === slot.position ? 'natural' : 'out-of-position';
  }

  const rules = getNaturalAndSecondaryRolesForSlot(slotRole);
  if (rules.natural.includes(playerRole)) return 'natural';
  if (rules.secondary.includes(playerRole)) return 'secondary';
  return 'out-of-position';
}

export function isPlayerOutOfPosition(
  player: Player,
  slot: { position: Position; label?: string }
): boolean {
  return getSlotRoleFit(player, slot) === 'out-of-position';
}

export function getEffectivePlayerRating(
  player: Player,
  slotPos: Position,
  slotLabel?: string
): number {
  if (player.position === 'GK' || slotPos === 'GK') {
    if (player.position === 'GK' && slotPos === 'GK') return player.rating;
    return Math.max(40, Math.round(player.rating * 0.65));
  }

  if (slotLabel) {
    const fit = getSlotRoleFit(player, { position: slotPos, label: slotLabel });
    if (fit === 'natural') return player.rating;
    if (fit === 'secondary') {
      return player.position === slotPos
        ? player.rating
        : Math.max(50, Math.round(player.rating * 0.96));
    }
    if (player.position === slotPos) {
      return Math.max(48, Math.round(player.rating * 0.93));
    }
    const order: Record<Position, number> = { GK: 0, DEF: 1, MID: 2, FWD: 3 };
    const dist = Math.abs(order[player.position] - order[slotPos]);
    if (dist === 1) return Math.max(50, Math.round(player.rating * 0.89));
    return Math.max(45, Math.round(player.rating * 0.78));
  }

  if (player.position === slotPos) return player.rating;
  const order: Record<Position, number> = { GK: 0, DEF: 1, MID: 2, FWD: 3 };
  const dist = Math.abs(order[player.position] - order[slotPos]);
  if (dist === 1) return Math.max(50, Math.round(player.rating * 0.91));
  return Math.max(45, Math.round(player.rating * 0.8));
}

export function getHarmonyEffectiveRating(
  player: Player,
  slotPos: Position,
  slotLabel?: string
): number {
  const posEff = getEffectivePlayerRating(player, slotPos, slotLabel);
  const chemBonus = getPlayerChemistryBonus(getPlayerMonths(player));
  return Math.min(99, posEff + chemBonus);
}

/**
 * Deduplicates a squad by player ID and canonical identity (normalized name + position + nationality),
 * keeping the richer copy (higher season/career involvement or rating, preferring earlier starter index).
 */
export function deduplicateSquadPlayers(players: Player[]): Player[] {
  const byId = new Map<string, number>();
  const byIdentity = new Map<string, number>();
  const result: Player[] = [];

  const playerQuality = (p: Player): number =>
    (p.appearances ?? 0) * 10 +
    (p.goals ?? 0) * 4 +
    (p.assists ?? 0) * 3 +
    (p.monthsAtClub ?? 0) * 0.5 +
    p.rating * 0.25;

  const identityKey = (p: Player): string =>
    `${p.name.trim().toLowerCase()}|${p.position}|${(p.nationality ?? '').trim().toUpperCase()}`;

  for (const p of players) {
    if (!p || !p.id) continue;
    const existingIdIdx = byId.get(p.id);
    if (existingIdIdx !== undefined) {
      if (playerQuality(p) > playerQuality(result[existingIdIdx])) {
        result[existingIdIdx] = p;
      }
      continue;
    }

    const idKey = identityKey(p);
    const existingIdentityIdx = byIdentity.get(idKey);
    if (existingIdentityIdx !== undefined) {
      const existing = result[existingIdentityIdx];
      // Same name, position & nationality (e.g. duplicated transfer-market Pedri): keep richer copy
      if (playerQuality(p) > playerQuality(existing)) {
        byId.delete(existing.id);
        result[existingIdentityIdx] = p;
        byId.set(p.id, existingIdentityIdx);
      }
      continue;
    }

    const nextIdx = result.length;
    result.push(p);
    byId.set(p.id, nextIdx);
    byIdentity.set(idKey, nextIdx);
  }

  return result;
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

function getSlotAssignmentScore(
  player: Player,
  slot: FormationSlot,
  preferRotation: boolean
): number {
  const base = getLineupSelectionScore(player, preferRotation);
  const playerRole = normalizePlayerRole(player);
  const slotRole = normalizeSlotRole(slot.label, slot.position);

  if (slot.position === 'GK' || player.position === 'GK') {
    return slot.position === 'GK' && player.position === 'GK' ? base + 34 : base - 120;
  }

  const rules = getNaturalAndSecondaryRolesForSlot(slotRole);
  if (rules.exact.includes(playerRole)) {
    return base + 28;
  }
  if (rules.natural.includes(playerRole)) {
    return base + 24;
  }
  if (rules.secondary.includes(playerRole)) {
    return base + (player.position === slot.position ? 16 : 13);
  }
  if (player.position === slot.position) {
    // Same coarse line (e.g. CB at LB or LB at CB): penalize heavily vs natural fit
    return base - 6;
  }
  const order: Record<Position, number> = { GK: 0, DEF: 1, MID: 2, FWD: 3 };
  const dist = Math.abs(order[player.position] - order[slot.position]);
  return base - (dist === 1 ? 22 : 38);
}

/**
 * Solves maximum-weight bipartite assignment for R rows (<= C cols) using the
 * Hungarian (Kuhn-Munkres) algorithm in O(R^2 * C). Deterministic and fast for 11 slots.
 */
function solveMaxWeightAssignment(weights: number[][]): number[] {
  const numRows = weights.length;
  if (numRows === 0) return [];
  const numCols = weights[0]?.length ?? 0;
  if (numCols === 0) return Array(numRows).fill(-1);

  const n = Math.max(numRows, numCols);
  let maxVal = -Infinity;
  for (let i = 0; i < numRows; i++) {
    for (let j = 0; j < numCols; j++) {
      if (weights[i][j] > maxVal) maxVal = weights[i][j];
    }
  }
  if (!Number.isFinite(maxVal)) maxVal = 0;

  // Convert maximization to non-negative minimization cost matrix (1-indexed for Hungarian)
  const cost: number[][] = Array.from({ length: n + 1 }, () => Array(n + 1).fill(0));
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= n; j++) {
      if (i <= numRows && j <= numCols) {
        cost[i][j] = maxVal - weights[i - 1][j - 1];
      } else {
        cost[i][j] = 0;
      }
    }
  }

  const u = new Array<number>(n + 1).fill(0);
  const v = new Array<number>(n + 1).fill(0);
  const p = new Array<number>(n + 1).fill(0);
  const way = new Array<number>(n + 1).fill(0);

  for (let i = 1; i <= n; i++) {
    p[0] = i;
    let j0 = 0;
    const minv = new Array<number>(n + 1).fill(Infinity);
    const used = new Array<boolean>(n + 1).fill(false);

    do {
      used[j0] = true;
      const i0 = p[j0];
      let delta = Infinity;
      let j1 = 0;
      for (let j = 1; j <= n; j++) {
        if (!used[j]) {
          const cur = cost[i0][j] - u[i0] - v[j];
          if (cur < minv[j]) {
            minv[j] = cur;
            way[j] = j0;
          }
          if (minv[j] < delta) {
            delta = minv[j];
            j1 = j;
          }
        }
      }
      for (let j = 0; j <= n; j++) {
        if (used[j]) {
          u[p[j]] += delta;
          v[j] -= delta;
        } else {
          minv[j] -= delta;
        }
      }
      j0 = j1;
    } while (p[j0] !== 0);

    do {
      const j1 = way[j0];
      p[j0] = p[j1];
      j0 = j1;
    } while (j0 !== 0);
  }

  const rowToCol = new Array<number>(numRows).fill(-1);
  for (let j = 1; j <= numCols; j++) {
    const r = p[j];
    if (r >= 1 && r <= numRows) {
      rowToCol[r - 1] = j - 1;
    }
  }
  return rowToCol;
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
  const uniquePlayers = deduplicateSquadPlayers(players);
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
    ? uniquePlayers.filter(isPlayerAvailableForSelection).sort(sortByScore)
    : [...uniquePlayers].sort(sortByScore);
  const unavailablePool = excludeUnavailable
    ? uniquePlayers.filter((p) => !isPlayerAvailableForSelection(p)).sort(sortByScore)
    : [];

  const starters: (Player | null)[] = Array(slots.length).fill(null);
  const usedIds = new Set<string>();

  if (fitPool.length >= slots.length) {
    // Globally optimal natural-position 1-to-1 assignment across all 11 slots
    const weights = slots.map((slot) =>
      fitPool.map((p) => getSlotAssignmentScore(p, slot, preferRotation))
    );
    const assignment = solveMaxWeightAssignment(weights);
    for (let i = 0; i < slots.length; i++) {
      const col = assignment[i];
      if (col >= 0 && fitPool[col] && !usedIds.has(fitPool[col].id)) {
        starters[i] = fitPool[col];
        usedIds.add(fitPool[col].id);
      }
    }
  } else {
    // Fewer than 11 fit players: assign fit players optimally first, then unavailable emergency fill
    const combined = [...fitPool, ...unavailablePool];
    if (combined.length > 0) {
      const weights = slots.map((slot) =>
        combined.map((p) => {
          const base = getSlotAssignmentScore(p, slot, preferRotation);
          return isPlayerAvailableForSelection(p) ? base + 500 : base;
        })
      );
      const assignment = solveMaxWeightAssignment(weights);
      for (let i = 0; i < slots.length; i++) {
        const col = assignment[i];
        if (col >= 0 && combined[col] && !usedIds.has(combined[col].id)) {
          starters[i] = combined[col];
          usedIds.add(combined[col].id);
        }
      }
    }
  }

  const remainingFit = fitPool.filter((p) => !usedIds.has(p.id));
  const remainingUnavailable = unavailablePool.filter((p) => !usedIds.has(p.id));
  const chosenStarters = starters.filter((p): p is Player => p !== null);
  const orderedBench = orderTacticalBench([...remainingFit, ...remainingUnavailable]);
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
      if (isPlayerOutOfPosition(p, slots[i])) outOfPos++;
      total += getHarmonyEffectiveRating(p, slots[i].position, slots[i].label);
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
    const eff = getHarmonyEffectiveRating(player, slot.position, slot.label);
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
