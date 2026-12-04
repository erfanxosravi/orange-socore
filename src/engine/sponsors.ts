import { getLeagueDef } from './data';
import { recalculateStockMarketPrices } from './stockMarketEngine';
import type {
  ActiveSponsorContract,
  CareerState,
  Club,
  FinanceRecord,
  SponsorId,
  SponsorTier,
} from './types';

export interface RealSponsorBrand {
  id: SponsorId;
  name: string;
  monogram: string;
  brandColor: string;
  industry: string;
  tier: SponsorTier;
  tagline: string;
  minOvr: number;
  weeklyBaseMult: number;
  winBonusMult: number;
  signingBonusMult: number;
  objectiveBoostMult: number;
  /** Target adjustment relative to board target rank (-1 means stricter by 1 place) */
  targetRankOffset: number;
}

export const REAL_SPONSOR_BRANDS: RealSponsorBrand[] = [
  {
    id: 'puma',
    name: 'Puma',
    monogram: 'PU',
    brandColor: '#111827',
    industry: 'Sportswear & Kits',
    tier: 'Domestic',
    tagline: 'Balanced weekly guarantee with accessible targets',
    minOvr: 0,
    weeklyBaseMult: 1.0,
    winBonusMult: 0.28,
    signingBonusMult: 0.85,
    objectiveBoostMult: 0.85,
    targetRankOffset: 1,
  },
  {
    id: 'rakuten',
    name: 'Rakuten',
    monogram: 'RK',
    brandColor: '#BF0000',
    industry: 'E-Commerce & Digital',
    tier: 'Domestic',
    tagline: 'Strong upfront signing cash & reliable base fee',
    minOvr: 0,
    weeklyBaseMult: 0.94,
    winBonusMult: 0.34,
    signingBonusMult: 1.35,
    objectiveBoostMult: 0.95,
    targetRankOffset: 0,
  },
  {
    id: 'red-bull',
    name: 'Red Bull',
    monogram: 'RB',
    brandColor: '#DB0A40',
    industry: 'Energy & Performance',
    tier: 'Domestic',
    tagline: 'Aggressive match-win incentives for attacking sides',
    minOvr: 0,
    weeklyBaseMult: 0.8,
    winBonusMult: 0.85,
    signingBonusMult: 0.95,
    objectiveBoostMult: 1.15,
    targetRankOffset: 0,
  },
  {
    id: 'standard-chartered',
    name: 'Standard Chartered',
    monogram: 'SC',
    brandColor: '#0072AA',
    industry: 'Global Banking',
    tier: 'Domestic',
    tagline: 'Steady institutional partner for rising clubs',
    minOvr: 73,
    weeklyBaseMult: 1.12,
    winBonusMult: 0.36,
    signingBonusMult: 1.1,
    objectiveBoostMult: 1.05,
    targetRankOffset: 0,
  },
  {
    id: 'allianz',
    name: 'Allianz',
    monogram: 'AZ',
    brandColor: '#003781',
    industry: 'Insurance & Finance',
    tier: 'Continental',
    tagline: 'High stability package rewarding top-half consistency',
    minOvr: 76,
    weeklyBaseMult: 1.24,
    winBonusMult: 0.42,
    signingBonusMult: 1.25,
    objectiveBoostMult: 1.2,
    targetRankOffset: 0,
  },
  {
    id: 'spotify',
    name: 'Spotify',
    monogram: 'SP',
    brandColor: '#1DB954',
    industry: 'Audio & Streaming',
    tier: 'Continental',
    tagline: 'Global fan-engagement deal with strong win bonuses',
    minOvr: 77,
    weeklyBaseMult: 1.18,
    winBonusMult: 0.65,
    signingBonusMult: 1.4,
    objectiveBoostMult: 1.25,
    targetRankOffset: 0,
  },
  {
    id: 'telekom',
    name: 'Deutsche Telekom',
    monogram: 'DT',
    brandColor: '#E20074',
    industry: 'Telecommunications',
    tier: 'Continental',
    tagline: 'Premium European partner for regular contenders',
    minOvr: 78,
    weeklyBaseMult: 1.32,
    winBonusMult: 0.48,
    signingBonusMult: 1.45,
    objectiveBoostMult: 1.35,
    targetRankOffset: -1,
  },
  {
    id: 'adidas',
    name: 'Adidas',
    monogram: 'AD',
    brandColor: '#0F172A',
    industry: 'Global Sportswear',
    tier: 'Continental',
    tagline: 'Heritage kit supplier with major end-of-season bonus',
    minOvr: 79,
    weeklyBaseMult: 1.36,
    winBonusMult: 0.52,
    signingBonusMult: 1.55,
    objectiveBoostMult: 1.5,
    targetRankOffset: 0,
  },
  {
    id: 'nike',
    name: 'Nike',
    monogram: 'NK',
    brandColor: '#EA580C',
    industry: 'Global Apparel Titan',
    tier: 'Global Elite',
    tagline: 'Flagship apparel contract & large upfront payout',
    minOvr: 81,
    weeklyBaseMult: 1.48,
    winBonusMult: 0.58,
    signingBonusMult: 1.8,
    objectiveBoostMult: 1.6,
    targetRankOffset: -1,
  },
  {
    id: 'qatar-airways',
    name: 'Qatar Airways',
    monogram: 'QA',
    brandColor: '#5C0632',
    industry: 'International Aviation',
    tier: 'Global Elite',
    tagline: 'High-stakes title contender deal with steep rank goal',
    minOvr: 82,
    weeklyBaseMult: 1.52,
    winBonusMult: 0.72,
    signingBonusMult: 1.9,
    objectiveBoostMult: 1.85,
    targetRankOffset: -1,
  },
  {
    id: 'emirates',
    name: 'Emirates',
    monogram: 'EM',
    brandColor: '#D71920',
    industry: 'Global Aviation',
    tier: 'Global Elite',
    tagline: 'Prestigious Fly Better front-of-shirt elite agreement',
    minOvr: 83,
    weeklyBaseMult: 1.62,
    winBonusMult: 0.68,
    signingBonusMult: 2.0,
    objectiveBoostMult: 1.9,
    targetRankOffset: -1,
  },
  {
    id: 'etihad',
    name: 'Etihad Airways',
    monogram: 'EY',
    brandColor: '#B48828',
    industry: 'Premier Aviation',
    tier: 'Global Elite',
    tagline: 'Richest global commercial package for elite champions',
    minOvr: 84,
    weeklyBaseMult: 1.72,
    winBonusMult: 0.78,
    signingBonusMult: 2.2,
    objectiveBoostMult: 2.1,
    targetRankOffset: -1,
  },
];

export function getSponsorBrand(id: SponsorId): RealSponsorBrand {
  return REAL_SPONSOR_BRANDS.find((b) => b.id === id) ?? REAL_SPONSOR_BRANDS[0];
}

export function isSponsorUnlocked(
  brand: RealSponsorBrand,
  club: Club,
  trophiesWon: number,
  overallReputation?: number
): boolean {
  // Winning a league title gives +2 OVR equivalent prestige unlock discount; high reputation also unlocks tiers
  const repBoost = overallReputation && overallReputation > club.baseOvr ? Math.min(4, Math.floor((overallReputation - club.baseOvr) * 0.5)) : 0;
  const prestigeOvr = club.baseOvr + Math.min(3, trophiesWon * 2) + repBoost;
  return prestigeOvr >= brand.minOvr;
}

export function buildSponsorContractOffer(
  club: Club,
  brandId: SponsorId,
  contractSeasons: 1 | 2 | 3,
  currentSeason: number
): ActiveSponsorContract {
  const brand = getSponsorBrand(brandId);
  const leagueDef = getLeagueDef(club.leagueId);
  const scale =
    Math.max(0.6, leagueDef.tvPerMatch / 1_800_000) * (0.82 + (club.baseOvr - 70) * 0.028);

  const termWeeklyMult = contractSeasons === 1 ? 1.0 : contractSeasons === 2 ? 1.08 : 1.15;
  const termSignMult = contractSeasons === 1 ? 1.0 : contractSeasons === 2 ? 1.65 : 2.4;
  const termObjMult = contractSeasons === 1 ? 1.0 : contractSeasons === 2 ? 1.15 : 1.3;

  const weeklyBase =
    Math.round((880_000 * scale * brand.weeklyBaseMult * termWeeklyMult) / 10_000) * 10_000;
  const winBonus =
    Math.round((850_000 * scale * brand.winBonusMult) / 10_000) * 10_000;
  const signingBonus =
    Math.round((1_600_000 * scale * brand.signingBonusMult * termSignMult) / 50_000) * 50_000;
  const objectiveBonus =
    Math.round((2_400_000 * scale * brand.objectiveBoostMult * termObjMult) / 50_000) * 50_000;

  const targetMaxRank = Math.max(
    1,
    Math.min(8, club.objective.targetMaxRank + brand.targetRankOffset)
  );
  const objectiveLabel =
    targetMaxRank === 1 ? 'Win League Title' : `Finish Top ${targetMaxRank}`;

  return {
    sponsorId: brand.id,
    brandName: brand.name,
    contractSeasons,
    seasonsRemaining: contractSeasons,
    weeklyBase,
    winBonus,
    signingBonus,
    objectiveLabel,
    targetMaxRank,
    objectiveBonus,
    signedSeason: currentSeason,
  };
}

export function createStarterSponsorContract(club: Club): ActiveSponsorContract {
  // Match club's starting stature with an authentic entry partner (0 exit penalty so manager can negotiate freely on Day 1)
  const initialBrand: SponsorId =
    club.baseOvr >= 84
      ? 'emirates'
      : club.baseOvr >= 80
        ? 'adidas'
        : club.baseOvr >= 76
          ? 'allianz'
          : 'puma';

  const offer = buildSponsorContractOffer(club, initialBrand, 1, 1);
  return {
    ...offer,
    signingBonus: 0, // Starter agreement has €0 buyout/termination fee
  };
}

export function getEarlyTerminationFee(contract: ActiveSponsorContract): number {
  if (contract.seasonsRemaining <= 0 || contract.signingBonus <= 0) return 0;
  return Math.round((contract.signingBonus * 0.45) / 50_000) * 50_000;
}

export function negotiateSponsorContract(
  state: CareerState,
  sponsorId: SponsorId,
  contractSeasons: 1 | 2 | 3
): { state: CareerState; netBonus?: number; error?: string } {
  const club = state.clubs[state.userClubId];
  const brand = REAL_SPONSOR_BRANDS.find((b) => b.id === sponsorId);
  if (!brand) return { state, error: 'Sponsor brand not found.' };

  if (
    !isSponsorUnlocked(
      brand,
      club,
      state.trophiesWon ?? 0,
      state.clubReputations?.[club.id]?.overallRep
    )
  ) {
    return {
      state,
      error: `${brand.name} requires ${brand.minOvr}+ OVR club prestige (or ${brand.minOvr - 2}+ OVR with a league trophy).`,
    };
  }

  const current = state.clubManagement.activeSponsor;
  if (
    current &&
    current.sponsorId === sponsorId &&
    current.contractSeasons === contractSeasons &&
    current.seasonsRemaining > 0
  ) {
    return {
      state,
      error: `Already under an active ${contractSeasons}-season deal with ${brand.name}.`,
    };
  }

  const exitFee = current ? getEarlyTerminationFee(current) : 0;
  const offer = buildSponsorContractOffer(club, sponsorId, contractSeasons, state.season);
  const netCashDelta = offer.signingBonus - exitFee;

  if (club.budget + netCashDelta < 0) {
    return {
      state,
      error: 'Insufficient budget to cover early sponsor contract buyout.',
    };
  }

  const rec: FinanceRecord = {
    id: `fin-sp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    matchday: Math.min(18, state.matchday),
    season: state.season,
    category: 'Commercial & Sponsors',
    description:
      exitFee > 0
        ? `Signed ${contractSeasons}yr ${brand.name} deal (+${(offer.signingBonus / 1_000_000).toFixed(1)}M bonus, -${(exitFee / 1_000_000).toFixed(1)}M exit)`
        : `Signed ${contractSeasons}-season front-of-shirt deal with ${brand.name}`,
    amount: netCashDelta,
  };

  const baseState: CareerState = {
    ...state,
    clubs: {
      ...state.clubs,
      [club.id]: {
        ...club,
        budget: club.budget + netCashDelta,
      },
    },
    clubManagement: {
      ...state.clubManagement,
      sponsorId: brand.id,
      activeSponsor: offer,
    },
    finances: [rec, ...state.finances],
  };

  const boost = offer.signingBonus >= 4_000_000 ? 0.045 : 0.025;
  const nextState = recalculateStockMarketPrices(baseState, 'event', {
    focusClubId: club.id,
    eventBoost: boost,
    reasonEn: `New ${brand.name} Sponsorship Boosted Commercial Outlook`,
    reasonFa: `امضای قرارداد اسپانسری با ${brand.name} چشم‌انداز تجاری را تقویت کرد`,
  });

  return {
    netBonus: netCashDelta,
    state: nextState,
  };
}
