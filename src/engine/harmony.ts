import type { Club, Player } from './types';

export type ChemistryTier = 'new' | 'building' | 'teamwork' | 'strong' | 'peak';

export interface PlayerChemistryInfo {
  months: number;
  tier: ChemistryTier;
  label: string;
  shortLabel: string;
  bonus: number;
}

export interface ClubHarmonySummary {
  /** 0..100 overall Starting XI chemistry percentage */
  harmonyScore: number;
  /** Average consecutive months at the club across the Starting XI */
  avgMonths: number;
  /** Average OVR bonus across the Starting XI */
  avgBonus: number;
  tierLabel: string;
  nextMilestoneLabel: string;
  counts: {
    newCount: number;
    oneMonthCount: number;
    sixMonthCount: number;
    oneYearCount: number;
  };
}

export const MATCHDAY_MONTHS_STEP = 0.5;
export const OFFSEASON_MONTHS_STEP = 3;

export function getPlayerMonths(player: Pick<Player, 'monthsAtClub'>): number {
  return typeof player.monthsAtClub === 'number' && Number.isFinite(player.monthsAtClub)
    ? Math.max(0, player.monthsAtClub)
    : 0;
}

export function getPlayerChemistryBonus(monthsAtClub: number): number {
  const m = Math.max(0, monthsAtClub);
  if (m >= 24) return 4;
  if (m >= 12) return 3;
  if (m >= 6) return 2;
  if (m >= 1) return 1;
  return 0;
}

export function formatTenureShort(monthsAtClub: number): string {
  const m = Math.max(0, monthsAtClub);
  if (m < 1) return 'New';
  if (m >= 12) {
    const years = m / 12;
    return Number.isInteger(years) ? `${years}y` : `${years.toFixed(1)}y`;
  }
  return Number.isInteger(m) ? `${m}m` : `${m.toFixed(1)}m`;
}

export function getPlayerChemistryInfo(player: Pick<Player, 'monthsAtClub'>): PlayerChemistryInfo {
  const months = getPlayerMonths(player);
  const bonus = getPlayerChemistryBonus(months);
  const shortTenure = formatTenureShort(months);

  if (months >= 24) {
    return {
      months,
      tier: 'peak',
      label: '2+ Years · Telepathic',
      shortLabel: `${shortTenure} (+${bonus})`,
      bonus,
    };
  }
  if (months >= 12) {
    return {
      months,
      tier: 'strong',
      label: '1 Year+ · Strong Chemistry',
      shortLabel: `${shortTenure} (+${bonus})`,
      bonus,
    };
  }
  if (months >= 6) {
    return {
      months,
      tier: 'teamwork',
      label: '6 Months+ · Teamwork',
      shortLabel: `${shortTenure} (+${bonus})`,
      bonus,
    };
  }
  if (months >= 1) {
    return {
      months,
      tier: 'building',
      label: '1 Month+ · Building',
      shortLabel: `${shortTenure} (+${bonus})`,
      bonus,
    };
  }
  return {
    months,
    tier: 'new',
    label: 'New Signing',
    shortLabel: 'New (+0)',
    bonus: 0,
  };
}

function monthsToHarmonyScore(avgMonths: number): number {
  const m = Math.max(0, avgMonths);
  if (m <= 1) {
    return Math.round(15 + m * 25); // 0m -> 15%, 1m -> 40%
  }
  if (m <= 6) {
    return Math.round(40 + ((m - 1) / 5) * 30); // 1m -> 40%, 6m -> 70%
  }
  if (m <= 12) {
    return Math.round(70 + ((m - 6) / 6) * 20); // 6m -> 70%, 12m -> 90%
  }
  if (m <= 24) {
    return Math.round(90 + ((m - 12) / 12) * 10); // 12m -> 90%, 24m -> 100%
  }
  return 100;
}

export function getClubHarmony(club: Club): ClubHarmonySummary {
  const starters = club.squad.slice(0, 11);
  if (starters.length === 0) {
    return {
      harmonyScore: 15,
      avgMonths: 0,
      avgBonus: 0,
      tierLabel: 'New Squad',
      nextMilestoneLabel: '1 Month Together (+1 OVR)',
      counts: { newCount: 0, oneMonthCount: 0, sixMonthCount: 0, oneYearCount: 0 },
    };
  }

  let totalMonths = 0;
  let totalBonus = 0;
  for (const p of starters) {
    const m = getPlayerMonths(p);
    totalMonths += m;
    totalBonus += getPlayerChemistryBonus(m);
  }

  const avgMonths = Number((totalMonths / starters.length).toFixed(1));
  const avgBonus = Number((totalBonus / starters.length).toFixed(1));
  const harmonyScore = monthsToHarmonyScore(avgMonths);

  let tierLabel = 'Disjointed';
  let nextMilestoneLabel = '1 Month Together (+1 OVR)';
  if (avgMonths >= 24) {
    tierLabel = 'Unbreakable';
    nextMilestoneLabel = 'Peak Team Chemistry (+4 Max)';
  } else if (avgMonths >= 12) {
    tierLabel = 'Strong Chemistry';
    nextMilestoneLabel = '2 Years Together (+4 OVR)';
  } else if (avgMonths >= 6) {
    tierLabel = 'Teamwork';
    nextMilestoneLabel = '1 Year Together (+3 OVR)';
  } else if (avgMonths >= 1) {
    tierLabel = 'Building';
    nextMilestoneLabel = '6 Months Together (+2 OVR)';
  }

  let newCount = 0;
  let oneMonthCount = 0;
  let sixMonthCount = 0;
  let oneYearCount = 0;
  for (const p of club.squad) {
    const m = getPlayerMonths(p);
    if (m < 1) newCount++;
    else if (m < 6) oneMonthCount++;
    else if (m < 12) sixMonthCount++;
    else oneYearCount++;
  }

  return {
    harmonyScore,
    avgMonths,
    avgBonus,
    tierLabel,
    nextMilestoneLabel,
    counts: { newCount, oneMonthCount, sixMonthCount, oneYearCount },
  };
}
