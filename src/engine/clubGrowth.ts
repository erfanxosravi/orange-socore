import { getStadiumCapacity } from './clubOps';
import { recalculateStockMarketPrices } from './stockMarketEngine';
import { getClubHistoricalMeta } from './teamProfiles';
import type {
  AppLanguage,
  CareerState,
  Club,
  ClubHistoryRecord,
  ClubManagementState,
  ClubReputationState,
  FinanceRecord,
  StandingsRow,
} from './types';

export function calculateClubValuation(
  club: Club,
  rep: Pick<ClubReputationState, 'overallRep' | 'trainingLevel'>,
  mgmt?: ClubManagementState,
  academyLevel = 1
): number {
  const squadValue = club.squad.reduce((sum, p) => sum + p.value, 0);
  const stadiumCap = mgmt ? getStadiumCapacity(mgmt) : 28_000 + Math.max(0, club.baseOvr - 70) * 2_600;
  const stadiumAsset = stadiumCap * 2_400 + ((mgmt?.stadiumLevel ?? 1) - 1) * 24_000_000;
  const facilitiesAsset = rep.trainingLevel * 12_000_000 + academyLevel * 10_000_000;
  const brandGoodwill = Math.round(Math.pow(rep.overallRep / 10, 2.35) * 1_650_000);
  const netCash = Math.max(0, club.budget);
  const raw = squadValue + stadiumAsset + facilitiesAsset + brandGoodwill + netCash;
  return Math.round(raw / 1_000_000) * 1_000_000;
}

export function calculateFinancialStability(club: Club): number {
  const weeklyWages = club.squad.reduce((sum, p) => sum + p.wage, 0);
  const seasonWages = Math.max(1, weeklyWages * 18);
  const runwayRatio = club.budget / seasonWages;
  if (runwayRatio >= 3.5) return 96;
  if (runwayRatio >= 2.0) return 86;
  if (runwayRatio >= 1.1) return 75;
  if (runwayRatio >= 0.5) return 60;
  if (runwayRatio >= 0.15) return 44;
  return 28;
}

export function createInitialClubReputation(
  club: Club,
  history?: ClubHistoryRecord,
  mgmt?: ClubManagementState,
  academyLevel = 1
): ClubReputationState {
  const meta = getClubHistoricalMeta(club);
  const domesticTitles = history?.domesticTitles ?? meta.leagueTitles + meta.domesticCups;
  const internationalTitles = history?.internationalTitles ?? meta.continentalTitles;

  const domesticRep = Math.max(
    42,
    Math.min(98, Math.round(club.baseOvr * 0.85 + Math.min(24, domesticTitles * 0.48)))
  );
  const internationalRep = Math.max(
    32,
    Math.min(99, Math.round(club.baseOvr * 0.72 + Math.min(34, internationalTitles * 2.6 + domesticTitles * 0.15)))
  );
  const overallRep = Math.round(domesticRep * 0.55 + internationalRep * 0.45);
  const trainingLevel = club.baseOvr >= 84 ? 3 : club.baseOvr >= 78 ? 2 : 1;

  return {
    domesticRep,
    internationalRep,
    overallRep,
    clubValuation: calculateClubValuation(club, { overallRep, trainingLevel }, mgmt, academyLevel),
    financialStability: calculateFinancialStability(club),
    trainingLevel,
  };
}

export function buildInitialClubReputations(
  clubs: Record<string, Club>,
  histories: Record<string, ClubHistoryRecord>,
  userClubId: string,
  userMgmt: ClubManagementState,
  userAcademyLevel = 1
): Record<string, ClubReputationState> {
  const out: Record<string, ClubReputationState> = {};
  for (const club of Object.values(clubs)) {
    const isUser = club.id === userClubId;
    out[club.id] = createInitialClubReputation(
      club,
      histories[club.id],
      isUser ? userMgmt : undefined,
      isUser ? userAcademyLevel : 1
    );
  }
  return out;
}

export function updateReputationAfterMatch(
  rep: ClubReputationState,
  club: Club,
  outcome: 'W' | 'D' | 'L',
  isDerby: boolean,
  opponentRep: number,
  mgmt?: ClubManagementState,
  academyLevel = 1
): ClubReputationState {
  let domDelta = 0;
  let intlDelta = 0;

  const upsetWin = outcome === 'W' && opponentRep >= rep.overallRep + 5;
  if (outcome === 'W') {
    domDelta = isDerby ? 1.4 : upsetWin ? 1.2 : 0.45;
    intlDelta = isDerby || upsetWin ? 0.7 : 0.2;
  } else if (outcome === 'L') {
    domDelta = isDerby ? -1.1 : -0.45;
    intlDelta = isDerby ? -0.5 : -0.15;
  }

  const domesticRep = Math.max(30, Math.min(99, Math.round((rep.domesticRep + domDelta) * 10) / 10));
  const internationalRep = Math.max(25, Math.min(99, Math.round((rep.internationalRep + intlDelta) * 10) / 10));
  const overallRep = Math.round(domesticRep * 0.55 + internationalRep * 0.45);

  return {
    ...rep,
    domesticRep: Math.round(domesticRep),
    internationalRep: Math.round(internationalRep),
    overallRep,
    clubValuation: calculateClubValuation(club, { overallRep, trainingLevel: rep.trainingLevel }, mgmt, academyLevel),
    financialStability: calculateFinancialStability(club),
  };
}

export function updateReputationsAtSeasonEnd(
  reps: Record<string, ClubReputationState>,
  clubs: Record<string, Club>,
  standings: StandingsRow[],
  userClubId: string,
  userMgmt: ClubManagementState,
  userAcademyLevel = 1
): Record<string, ClubReputationState> {
  const next: Record<string, ClubReputationState> = { ...reps };
  for (const row of standings) {
    const club = clubs[row.clubId];
    if (!club) continue;
    const prev = next[club.id] ?? createInitialClubReputation(club);
    const domDelta = row.rank === 1 ? 5 : row.rank <= 3 ? 2 : row.rank >= 9 ? -2 : 0;
    const intlDelta = row.rank === 1 ? 4 : row.rank <= 3 ? 2 : row.rank >= 9 ? -1 : 0;
    const domesticRep = Math.max(30, Math.min(99, prev.domesticRep + domDelta));
    const internationalRep = Math.max(25, Math.min(99, prev.internationalRep + intlDelta));
    const overallRep = Math.round(domesticRep * 0.55 + internationalRep * 0.45);
    const isUser = club.id === userClubId;

    next[club.id] = {
      ...prev,
      domesticRep,
      internationalRep,
      overallRep,
      clubValuation: calculateClubValuation(
        club,
        { overallRep, trainingLevel: prev.trainingLevel },
        isUser ? userMgmt : undefined,
        isUser ? userAcademyLevel : 1
      ),
      financialStability: calculateFinancialStability(club),
    };
  }
  return next;
}

export function getTrainingUpgradeCost(club: Club, currentLevel: number): number {
  const tierScale = Math.max(0.6, (club.baseOvr - 64) / 20);
  const raw = 4_200_000 * Math.pow(1.55, currentLevel - 1) * tierScale;
  return Math.round(raw / 100_000) * 100_000;
}

export function upgradeTrainingFacility(state: CareerState): { state: CareerState; error?: string } {
  const club = state.clubs[state.userClubId];
  const reps = state.clubReputations ?? {};
  const rep = reps[club.id] ?? createInitialClubReputation(club, state.clubHistories?.[club.id], state.clubManagement, state.youthAcademy?.facilityLevel ?? 1);

  if (rep.trainingLevel >= 5) {
    return { state, error: 'Training complex is already at maximum Level 5.' };
  }
  const cost = getTrainingUpgradeCost(club, rep.trainingLevel);
  if (club.budget < cost) {
    return { state, error: 'Insufficient budget to upgrade training facilities.' };
  }

  const nextLevel = rep.trainingLevel + 1;
  const nextClub: Club = { ...club, budget: club.budget - cost };
  const nextOverall = Math.min(99, rep.overallRep + 1);
  const nextRep: ClubReputationState = {
    ...rep,
    domesticRep: Math.min(99, rep.domesticRep + 1),
    internationalRep: Math.min(99, rep.internationalRep + 1),
    overallRep: nextOverall,
    trainingLevel: nextLevel,
    clubValuation: calculateClubValuation(
      nextClub,
      { overallRep: nextOverall, trainingLevel: nextLevel },
      state.clubManagement,
      state.youthAcademy?.facilityLevel ?? 1
    ),
    financialStability: calculateFinancialStability(nextClub),
  };

  const rec: FinanceRecord = {
    id: `fin-trn-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    matchday: Math.min(18, state.matchday),
    season: state.season,
    category: 'Club Upgrade',
    description: `Upgraded Training Complex to Lv.${nextLevel}`,
    amount: -cost,
  };

  let nextState: CareerState = {
    ...state,
    clubs: { ...state.clubs, [club.id]: nextClub },
    clubReputations: { ...reps, [club.id]: nextRep },
    finances: [rec, ...state.finances],
  };

  if (nextState.stockMarket?.ownerControls?.[club.id]) {
    nextState = {
      ...nextState,
      stockMarket: {
        ...nextState.stockMarket,
        ownerControls: {
          ...nextState.stockMarket.ownerControls,
          [club.id]: {
            ...nextState.stockMarket.ownerControls[club.id],
            trainingLevel: nextLevel,
          },
        },
      },
    };
  }

  nextState = recalculateStockMarketPrices(nextState, 'event', {
    focusClubId: club.id,
    eventBoost: 0.032,
    reasonEn: `Training Complex Upgraded to Lv.${nextLevel}`,
    reasonFa: `کمپ تمرینی به سطح ${nextLevel} ارتقا یافت`,
  });

  return { state: nextState };
}

export function getReputationTierLabel(overallRep: number, lang: AppLanguage): string {
  if (overallRep >= 88) return lang === 'fa' ? 'غول جهانی' : 'Global Icon';
  if (overallRep >= 80) return lang === 'fa' ? 'قدرت قاره‌ای' : 'Continental Power';
  if (overallRep >= 70) return lang === 'fa' ? 'مدعی اروپایی' : 'European Contender';
  if (overallRep >= 58) return lang === 'fa' ? 'باشگاه مطرح ملی' : 'Established Top-Flight';
  return lang === 'fa' ? 'باشگاه در حال رشد' : 'Rising Challenger';
}
