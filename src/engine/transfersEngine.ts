import { applyFanActionReaction } from './fansAndRivals';
import { assignAvailableShirtNumber } from './hallOfFame';
import { applyDepartureMoraleImpact, buildDressingRoom } from './injuriesAndMorale';
import type {
  CareerState,
  Club,
  ContractOffer,
  FinanceRecord,
  LoanDeal,
  Player,
  Position,
  TransferNewsItem,
  TransferTarget,
} from './types';

/**
 * Intelligent transfer valuation factoring in age curve, rating, potential ceiling,
 * remaining contract length, seller reputation, and market demand.
 */
export function computeIntelligentTransferPrice(
  player: Player,
  sellerRep = 72,
  demandLevel: 'normal' | 'rising' | 'hot' = 'normal'
): number {
  const ageFactor =
    player.age <= 21
      ? 1.24
      : player.age <= 26
        ? 1.12
        : player.age <= 29
          ? 1.0
          : player.age <= 32
            ? 0.78
            : 0.52;

  const potentialBonus =
    player.potential && player.potential > player.rating
      ? 1 + Math.min(0.32, (player.potential - player.rating) * 0.03)
      : 1;

  const contractYears = player.contractYears ?? 3;
  const contractFactor = contractYears <= 1 ? 0.76 : contractYears === 2 ? 0.92 : 1.05;
  const repFactor = 0.88 + (sellerRep / 100) * 0.28;
  const demandFactor = demandLevel === 'hot' ? 1.22 : demandLevel === 'rising' ? 1.1 : 1.0;

  const raw = player.value * ageFactor * potentialBonus * contractFactor * repFactor * demandFactor;
  return Math.max(500_000, Math.round(raw / 100_000) * 100_000);
}

export function enrichTransferTarget(
  target: TransferTarget,
  allClubs: Record<string, Club>,
  sellerRep = 72,
  rng: () => number = Math.random
): TransferTarget {
  const p = target.player;
  const isWonderkid = p.age <= 22 && (p.potential ?? p.rating) >= 82;
  const demandLevel: 'normal' | 'rising' | 'hot' =
    isWonderkid || p.rating >= 84
      ? 'hot'
      : p.rating >= 79 || p.age <= 24
        ? 'rising'
        : 'normal';

  const askingPrice = computeIntelligentTransferPrice(p, sellerRep, demandLevel);
  const potentialClubs = Object.values(allClubs)
    .filter((c) => c.id !== target.sellerClubId && c.baseOvr >= p.rating - 5)
    .map((c) => c.shortName);
  const competingCount = demandLevel === 'hot' ? 2 : demandLevel === 'rising' ? 1 : 0;
  const competingClubs: string[] = [];
  for (let i = 0; i < competingCount && potentialClubs.length > 0; i++) {
    const pick = potentialClubs[Math.floor(rng() * potentialClubs.length)];
    if (!competingClubs.includes(pick)) competingClubs.push(pick);
  }

  const loanAvailable = p.age <= 27 && p.rating <= 84;
  const loanFee = loanAvailable ? Math.max(300_000, Math.round((askingPrice * 0.14) / 100_000) * 100_000) : undefined;
  const buyOptionFee = loanAvailable ? Math.round((askingPrice * 0.95) / 100_000) * 100_000 : undefined;

  return {
    ...target,
    askingPrice,
    demandLevel,
    competingClubs,
    loanAvailable,
    loanFee,
    buyOptionFee,
  };
}

export interface NegotiationEvaluation {
  accepted: boolean;
  reasonEn: string;
  reasonFa: string;
  counterWage?: number;
  counterFee?: number;
}

/**
 * Evaluates a club & player contract offer realistically based on transfer fee,
 * wage expectation, club reputation, guaranteed playing time, ambition, and competition.
 */
export function evaluateContractOffer(
  target: TransferTarget,
  offer: ContractOffer,
  buyerClub: Club,
  buyerRep: number
): NegotiationEvaluation {
  const p = target.player;

  // 1. Club-to-club fee check
  const minClubFee = offer.isLoan
    ? target.loanFee ?? Math.round(target.askingPrice * 0.14)
    : Math.round(target.askingPrice * (target.demandLevel === 'hot' ? 0.96 : 0.9));

  if (offer.transferFee < minClubFee) {
    return {
      accepted: false,
      counterFee: target.askingPrice,
      reasonEn: `${target.sellerClubName} rejected the bid — they want at least €${(minClubFee / 1_000_000).toFixed(1)}M.`,
      reasonFa: `باشگاه ${target.sellerClubName} پیشنهاد را رد کرد؛ حداقل مبلغ مورد نظر ${(minClubFee / 1_000_000).toFixed(1)} میلیون یورو است.`,
    };
  }

  // 2. Club reputation vs player ambition check
  const minRepRequired = Math.max(45, p.rating - 14 + (p.ambition && p.ambition >= 82 ? 4 : 0));
  if (buyerRep < minRepRequired && offer.weeklyWage < p.wage * 1.45) {
    return {
      accepted: false,
      counterWage: Math.round((p.wage * 1.5) / 5_000) * 5_000,
      reasonEn: `${p.name} doubts ${buyerClub.shortName}'s stature — needs a much higher wage to join.`,
      reasonFa: `${p.name} نسبت به اعتبار ${buyerClub.shortName} تردید دارد و دستمزد بالاتری می‌خواهد.`,
    };
  }

  // 3. Playing time check (would he start or sit behind much stronger players?)
  const samePosStarters = buyerClub.squad
    .slice(0, 11)
    .filter((s) => s.position === p.position);
  const bestInPos = samePosStarters.reduce((m, s) => Math.max(m, s.rating), 0);
  const playingTimeConcern = bestInPos >= p.rating + 5 && p.age >= 23;

  // 4. Wage & signing bonus evaluation
  const demandWageMult =
    target.demandLevel === 'hot' ? 1.18 : target.demandLevel === 'rising' ? 1.08 : 1.0;
  const desiredWage = Math.round(
    (p.wage * demandWageMult * (playingTimeConcern ? 1.15 : 1.0)) / 1_000
  ) * 1_000;
  const effectiveWeekly = offer.weeklyWage + Math.round(offer.signingBonus / (offer.contractYears * 36));

  if (effectiveWeekly < desiredWage * 0.92) {
    return {
      accepted: false,
      counterWage: desiredWage,
      reasonEn: `${p.name}'s agent rejected the salary package — seeking ~€${Math.round(desiredWage / 1_000)}k/wk.`,
      reasonFa: `ایجنت ${p.name} دستمزد پیشنهادی را رد کرد؛ حدود ${Math.round(desiredWage / 1_000)} هزار یورو در هفته می‌خواهد.`,
    };
  }

  // 5. Release clause sanity (young high-ambition players dislike absurdly low or missing clauses only if salary is tight)
  if (offer.contractYears < 1 || offer.contractYears > 5) {
    return {
      accepted: false,
      reasonEn: 'Contract duration must be between 1 and 5 seasons.',
      reasonFa: 'مدت قرارداد باید بین ۱ تا ۵ فصل باشد.',
    };
  }

  return {
    accepted: true,
    reasonEn: offer.isLoan
      ? `${p.name} agreed to join ${buyerClub.shortName} on loan!`
      : `${p.name} signed a ${offer.contractYears}-year contract with ${buyerClub.shortName}!`,
    reasonFa: offer.isLoan
      ? `${p.name} با انتقال قرضی به ${buyerClub.shortName} موافقت کرد!`
      : `${p.name} قراردادی ${offer.contractYears} ساله با ${buyerClub.shortName} امضا کرد!`,
  };
}

/**
 * Negotiates a permanent signing OR loan-in from the transfer market.
 */
export function negotiateMarketTransfer(
  state: CareerState,
  targetId: string,
  offer: ContractOffer
): { state: CareerState; evaluation: NegotiationEvaluation; error?: string } {
  const target = state.transferMarket.find((t) => t.id === targetId);
  if (!target) {
    return {
      state,
      evaluation: {
        accepted: false,
        reasonEn: 'Player is no longer available.',
        reasonFa: 'این بازیکن دیگر در بازار موجود نیست.',
      },
      error: 'Player is no longer available.',
    };
  }

  const userClub = state.clubs[state.userClubId];
  const totalUpfront = offer.transferFee + offer.signingBonus;
  if (userClub.budget < totalUpfront) {
    return {
      state,
      evaluation: {
        accepted: false,
        reasonEn: 'Insufficient transfer budget for fee + signing bonus.',
        reasonFa: 'بودجه نقل‌وانتقالات برای مبلغ انتقال و پاداش امضا کافی نیست.',
      },
      error: 'Insufficient transfer budget.',
    };
  }
  if (userClub.squad.length >= 28) {
    return {
      state,
      evaluation: {
        accepted: false,
        reasonEn: 'Squad is at maximum 28 players.',
        reasonFa: 'فهرست تیم به سقف ۲۸ بازیکن رسیده است.',
      },
      error: 'Squad is full.',
    };
  }

  const buyerRep = state.clubReputations?.[userClub.id]?.overallRep ?? userClub.baseOvr;
  const evaluation = evaluateContractOffer(target, offer, userClub, buyerRep);
  if (!evaluation.accepted) {
    return { state, evaluation, error: evaluation.reasonEn };
  }

  const retiredNums = state.retiredNumbers?.[userClub.id] ?? [];
  const shirtNumber = assignAvailableShirtNumber(
    userClub.squad.map((p) => p.shirtNumber),
    retiredNums,
    target.player.position
  );

  const arrivedPlayer: Player = {
    ...target.player,
    wage: offer.weeklyWage,
    contractYears: offer.isLoan ? 1 : offer.contractYears,
    releaseClause: offer.releaseClause,
    goals: 0,
    assists: 0,
    appearances: 0,
    yellowCards: 0,
    redCards: 0,
    suspendedMatches: 0,
    monthsAtClub: 0,
    shirtNumber,
    morale: 86,
    fatigue: 15,
    sharpness: 84,
    transferRequested: false,
  };

  let nextClubs = { ...state.clubs };
  nextClubs[userClub.id] = {
    ...userClub,
    budget: userClub.budget - totalUpfront,
    squad: [...userClub.squad, arrivedPlayer],
  };

  if (target.sellerClubId && nextClubs[target.sellerClubId]) {
    const seller = nextClubs[target.sellerClubId];
    nextClubs[seller.id] = {
      ...seller,
      budget: seller.budget + offer.transferFee,
      squad: seller.squad.filter((p) => p.id !== target.player.id),
    };
  }

  const nextLoans = [...(state.activeLoans ?? [])];
  if (offer.isLoan) {
    nextLoans.unshift({
      id: `loan-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      player: arrivedPlayer,
      fromClubId: target.sellerClubId ?? 'free-pool',
      fromClubName: target.sellerClubName,
      toClubId: userClub.id,
      toClubName: userClub.name,
      direction: 'in',
      seasonsRemaining: 1,
      buyOptionFee: offer.buyOptionFee ?? target.buyOptionFee,
      loanFee: offer.transferFee,
      startedSeason: state.season,
    });
  }

  const finRec: FinanceRecord = {
    id: `fin-buy-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    matchday: Math.min(18, state.matchday),
    season: state.season,
    category: 'Transfer In',
    description: offer.isLoan
      ? `Loaned in ${arrivedPlayer.name} (${arrivedPlayer.rating}) from ${target.sellerClubName}`
      : `Signed ${arrivedPlayer.name} (${arrivedPlayer.rating}, ${offer.contractYears}yr) from ${target.sellerClubName}`,
    amount: -totalUpfront,
  };

  const newsItem: TransferNewsItem = {
    id: `news-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    season: state.season,
    matchday: Math.min(18, state.matchday),
    playerName: arrivedPlayer.name,
    rating: arrivedPlayer.rating,
    position: arrivedPlayer.position,
    fromClubName: target.sellerClubName,
    toClubName: userClub.name,
    fee: offer.transferFee,
    type: offer.isLoan ? 'loan' : 'permanent',
  };

  // Fans react positively to marquee signings
  let nextFans = state.fans;
  if (nextFans && nextFans[userClub.id] && arrivedPlayer.rating >= userClub.baseOvr - 1) {
    nextFans = {
      ...nextFans,
      [userClub.id]: applyFanActionReaction(
        nextFans[userClub.id],
        arrivedPlayer.rating >= userClub.baseOvr + 2 ? 7 : 4,
        `Supporters celebrate the marquee signing of ${arrivedPlayer.name}!`,
        `هواداران از جذب ستاره جدید ${arrivedPlayer.name} به وجد آمدند!`,
        state.season,
        Math.min(18, state.matchday)
      ),
    };
  }

  const nextDressingRoom = buildDressingRoom(nextClubs[userClub.id], state.dressingRoom);

  return {
    evaluation,
    state: {
      ...state,
      clubs: nextClubs,
      transferMarket: state.transferMarket.filter((t) => t.id !== targetId),
      finances: [finRec, ...state.finances],
      activeLoans: nextLoans,
      transferNews: [newsItem, ...(state.transferNews ?? [])].slice(0, 20),
      fans: nextFans,
      dressingRoom: nextDressingRoom,
    },
  };
}

/**
 * Loans out a user squad player to an AI club for 1 season (saves wages + earns loan fee + develops youth).
 */
export function loanOutSquadPlayer(
  state: CareerState,
  playerId: string,
  rng: () => number = Math.random
): { state: CareerState; deal?: LoanDeal; error?: string } {
  const club = state.clubs[state.userClubId];
  if (club.squad.length <= 16) {
    return { state, error: 'Minimum squad size of 16 required before loaning players out.' };
  }
  const idx = club.squad.findIndex((p) => p.id === playerId);
  if (idx < 0) return { state, error: 'Player not found.' };
  if (idx < 11) {
    return { state, error: 'Move the player to the bench before sending them on loan.' };
  }

  const player = club.squad[idx];
  const aiCandidates = Object.values(state.clubs).filter((c) => c.id !== club.id);
  const destination = aiCandidates[Math.floor(rng() * aiCandidates.length)];
  const loanFee = Math.max(200_000, Math.round((player.value * 0.1) / 50_000) * 50_000);

  const deal: LoanDeal = {
    id: `loan-out-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    player,
    fromClubId: club.id,
    fromClubName: club.name,
    toClubId: destination?.id ?? 'european-club',
    toClubName: destination?.name ?? 'European Partner Club',
    direction: 'out',
    seasonsRemaining: 1,
    loanFee,
    startedSeason: state.season,
  };

  const nextSquad = club.squad.filter((p) => p.id !== playerId);
  const impact = applyDepartureMoraleImpact(
    { ...club, budget: club.budget + loanFee, squad: nextSquad },
    playerId,
    state.dressingRoom
  );

  const finRec: FinanceRecord = {
    id: `fin-lo-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    matchday: Math.min(18, state.matchday),
    season: state.season,
    category: 'Transfer Out',
    description: `Loaned out ${player.name} to ${deal.toClubName} (1 season)`,
    amount: loanFee,
  };

  return {
    deal,
    state: {
      ...state,
      clubs: { ...state.clubs, [club.id]: impact.club },
      activeLoans: [deal, ...(state.activeLoans ?? [])],
      finances: [finRec, ...state.finances],
      dressingRoom: buildDressingRoom(impact.club, state.dressingRoom),
    },
  };
}

export function recallLoanedOutPlayer(
  state: CareerState,
  loanId: string
): { state: CareerState; error?: string } {
  const deals = state.activeLoans ?? [];
  const deal = deals.find((d) => d.id === loanId && d.direction === 'out');
  if (!deal) return { state, error: 'Loan deal not found.' };
  const club = state.clubs[state.userClubId];
  if (club.squad.length >= 28) return { state, error: 'Squad is full (28 players).' };

  const retiredNums = state.retiredNumbers?.[club.id] ?? [];
  const shirtNumber = assignAvailableShirtNumber(
    club.squad.map((p) => p.shirtNumber),
    retiredNums,
    deal.player.position
  );
  const returned: Player = {
    ...deal.player,
    shirtNumber,
    morale: Math.min(92, (deal.player.morale ?? 74) + 4),
    rating:
      deal.player.age <= 23 && deal.player.potential && deal.player.rating < deal.player.potential
        ? deal.player.rating + 1
        : deal.player.rating,
  };

  const nextClub: Club = { ...club, squad: [...club.squad, returned] };
  return {
    state: {
      ...state,
      clubs: { ...state.clubs, [club.id]: nextClub },
      activeLoans: deals.filter((d) => d.id !== loanId),
      dressingRoom: buildDressingRoom(nextClub, state.dressingRoom),
    },
  };
}

export function exerciseLoanBuyOption(
  state: CareerState,
  loanId: string
): { state: CareerState; error?: string } {
  const deals = state.activeLoans ?? [];
  const deal = deals.find((d) => d.id === loanId && d.direction === 'in');
  if (!deal || !deal.buyOptionFee) {
    return { state, error: 'No buy option available on this loan.' };
  }
  const club = state.clubs[state.userClubId];
  if (club.budget < deal.buyOptionFee) {
    return { state, error: 'Insufficient budget to trigger the buy option.' };
  }

  const nextClub: Club = {
    ...club,
    budget: club.budget - deal.buyOptionFee,
    squad: club.squad.map((p) =>
      p.id === deal.player.id ? { ...p, contractYears: 4, morale: Math.min(100, (p.morale ?? 78) + 8) } : p
    ),
  };

  const finRec: FinanceRecord = {
    id: `fin-lbo-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    matchday: Math.min(18, state.matchday),
    season: state.season,
    category: 'Transfer In',
    description: `Triggered permanent buy option for ${deal.player.name}`,
    amount: -deal.buyOptionFee,
  };

  return {
    state: {
      ...state,
      clubs: { ...state.clubs, [club.id]: nextClub },
      activeLoans: deals.filter((d) => d.id !== loanId),
      finances: [finRec, ...state.finances],
    },
  };
}

/**
 * Resolves expiring loans at season end: loaned-out players return (with youth growth),
 * loaned-in players return to their parent club unless bought permanently.
 */
export function resolveLoansAtSeasonEnd(state: CareerState): CareerState {
  const deals = state.activeLoans ?? [];
  if (deals.length === 0) return state;

  let userClub = state.clubs[state.userClubId];
  const retiredNums = state.retiredNumbers?.[userClub.id] ?? [];
  const remainingDeals: LoanDeal[] = [];

  for (const deal of deals) {
    if (deal.seasonsRemaining > 1) {
      remainingDeals.push({ ...deal, seasonsRemaining: deal.seasonsRemaining - 1 });
      continue;
    }

    if (deal.direction === 'in') {
      userClub = {
        ...userClub,
        squad: userClub.squad.filter((p) => p.id !== deal.player.id),
      };
    } else if (deal.direction === 'out') {
      const grownRating =
        deal.player.age <= 23 && (deal.player.potential ?? deal.player.rating) > deal.player.rating
          ? Math.min(deal.player.potential ?? 90, deal.player.rating + 2)
          : deal.player.rating;
      const shirtNumber = assignAvailableShirtNumber(
        userClub.squad.map((p) => p.shirtNumber),
        retiredNums,
        deal.player.position
      );
      userClub = {
        ...userClub,
        squad: [
          ...userClub.squad,
          {
            ...deal.player,
            age: deal.player.age + 1,
            rating: grownRating,
            shirtNumber,
            morale: 80,
          },
        ],
      };
    }
  }

  return {
    ...state,
    clubs: { ...state.clubs, [userClub.id]: userClub },
    activeLoans: remainingDeals,
  };
}

/**
 * Flags unhappy / underplayed squad players with realistic transfer requests & availability.
 */
export function updateSquadTransferRequests(clubs: Record<string, Club>, matchday: number): Record<string, Club> {
  if (matchday < 4) return clubs;
  const next: Record<string, Club> = {};
  for (const [id, club] of Object.entries(clubs)) {
    next[id] = {
      ...club,
      squad: club.squad.map((p, idx) => {
        const isBenchStar = idx >= 11 && p.rating >= club.baseOvr - 2 && p.appearances <= Math.floor(matchday * 0.25);
        const veryUnhappy = (p.morale ?? 74) < 42;
        if ((isBenchStar && matchday >= 6) || veryUnhappy) {
          return {
            ...p,
            transferRequested: true,
            availabilityStatus: p.availabilityStatus && p.availabilityStatus !== 'not-for-sale'
              ? p.availabilityStatus
              : veryUnhappy
                ? 'unhappy'
                : 'wants-to-leave',
          };
        }
        if (idx < 11 && (p.morale ?? 74) >= 62 && p.transferRequested) {
          return {
            ...p,
            transferRequested: false,
            availabilityStatus:
              p.availabilityStatus === 'wants-to-leave' || p.availabilityStatus === 'unhappy'
                ? 'not-for-sale'
                : p.availabilityStatus,
          };
        }
        return p;
      }),
    };
  }
  return next;
}

/**
 * Simulates active AI-to-AI transfers across ALL 6 leagues:
 * - Diagnoses weakest positional units, injured stars, and retiring/aging veterans
 * - Differentiates elite clubs (marquee stars) from developing clubs (high-potential U23 / value deals)
 * - Offloads surplus or unhappy AI squad players responsibly within club budgets
 * - Logs every completed deal into transferNews and transferHistoryLog
 */
export function simulateAiTransferActivity(
  state: CareerState,
  rng: () => number = Math.random
): CareerState {
  if (state.matchday % 2 !== 0) return state;

  const nextClubs = { ...state.clubs };
  let nextMarket = [...state.transferMarket];
  const addedNews: TransferNewsItem[] = [];
  const addedHistory: CareerState['transferHistoryLog'] = [];

  const allAiClubs = Object.values(nextClubs).filter((c) => c.id !== state.userClubId);
  if (allAiClubs.length === 0) return state;

  // Pick up to 2 AI clubs across all leagues to conduct transfer business this round
  const activeBuyers: Club[] = [];
  const shuffled = [...allAiClubs].sort(() => rng() - 0.5);
  for (const club of shuffled) {
    if (club.squad.length < 26 && club.budget >= 3_500_000) {
      activeBuyers.push(club);
      if (activeBuyers.length >= 2) break;
    }
  }

  for (const buyerRef of activeBuyers) {
    const buyer = nextClubs[buyerRef.id];
    if (!buyer || buyer.squad.length >= 26) continue;

    // 1. Diagnose urgent positional needs (thin counts, injuries, aging >= 33 / retiring)
    const positions: Position[] = ['GK', 'DEF', 'MID', 'FWD'];
    const targetCounts: Record<Position, number> = { GK: 2, DEF: 6, MID: 6, FWD: 4 };

    const positionDiagnoses = positions.map((pos) => {
      const group = buyer.squad.filter((p) => p.position === pos);
      const healthy = group.filter((p) => !p.injury && p.retirementStatus !== 'retiring_end_of_season');
      const best = healthy.reduce((m, p) => Math.max(m, p.rating), 52);
      const agingOrHurt = group.filter(
        (p) => p.injury || p.age >= 32 || p.retirementStatus === 'retiring_end_of_season'
      ).length;
      const deficit = Math.max(0, targetCounts[pos] - healthy.length);
      const urgency = (100 - best) + deficit * 8 + agingOrHurt * 4;
      return { pos, best, urgency, healthyCount: healthy.length };
    });

    positionDiagnoses.sort((a, b) => b.urgency - a.urgency);
    const neededPos = positionDiagnoses[0]?.pos ?? 'MID';
    const isBigClub = buyer.baseOvr >= 82 && buyer.budget >= 28_000_000;
    const maxSpend = Math.round(buyer.budget * (isBigClub ? 0.68 : 0.55));

    // 2. Search global market first, then unhappy / surplus AI players from other clubs
    let chosenMarketIdx = nextMarket.findIndex(
      (t) =>
        t.sellerClubId !== buyer.id &&
        t.sellerClubId !== state.userClubId &&
        t.askingPrice <= maxSpend &&
        (t.player.position === neededPos || t.demandLevel === 'hot') &&
        (isBigClub
          ? t.player.rating >= Math.max(78, buyer.baseOvr - 2)
          : t.player.rating >= buyer.baseOvr - 6 && (t.player.age <= 25 || t.askingPrice <= maxSpend * 0.75))
    );

    if (chosenMarketIdx >= 0) {
      const target = nextMarket[chosenMarketIdx];
      const retiredNums = state.retiredNumbers?.[buyer.id] ?? [];
      const shirtNumber = assignAvailableShirtNumber(
        buyer.squad.map((p) => p.shirtNumber),
        retiredNums,
        target.player.position
      );
      const arrived: Player = {
        ...target.player,
        shirtNumber,
        monthsAtClub: 0,
        morale: 83,
        transferRequested: false,
        availabilityStatus: 'not-for-sale',
        askingPrice: undefined,
      };

      nextClubs[buyer.id] = {
        ...buyer,
        budget: buyer.budget - target.askingPrice,
        squad: [...buyer.squad, arrived],
      };

      if (target.sellerClubId && nextClubs[target.sellerClubId]) {
        const seller = nextClubs[target.sellerClubId];
        nextClubs[seller.id] = {
          ...seller,
          budget: seller.budget + target.askingPrice,
          squad: seller.squad.filter((p) => p.id !== target.player.id),
        };
      }

      nextMarket.splice(chosenMarketIdx, 1);

      const newsItem: TransferNewsItem = {
        id: `ai-news-${state.season}-${state.matchday}-${buyer.id}-${Math.random().toString(36).slice(2, 5)}`,
        season: state.season,
        matchday: state.matchday,
        playerName: arrived.name,
        rating: arrived.rating,
        position: arrived.position,
        fromClubName: target.sellerClubName,
        toClubName: buyer.name,
        fee: target.askingPrice,
        type: 'permanent',
      };
      addedNews.push(newsItem);
      addedHistory.push({
        id: `ai-hist-${newsItem.id}`,
        direction: 'outgoing',
        dealType: 'permanent',
        status: 'accepted',
        playerId: arrived.id,
        playerName: arrived.name,
        playerPosition: arrived.position,
        playerRating: arrived.rating,
        playerAge: arrived.age,
        playerNationality: arrived.nationality,
        fromClubId: target.sellerClubId ?? 'external-pool',
        fromClubName: target.sellerClubName,
        toClubId: buyer.id,
        toClubName: buyer.name,
        fee: target.askingPrice,
        proposedWage: arrived.wage,
        contractYears: 4,
        createdSeason: state.season,
        createdMatchday: state.matchday,
        expiresMatchday: state.matchday,
        resolvedMatchday: state.matchday,
        summaryNote: `${buyer.name} signed ${arrived.name} from ${target.sellerClubName}.`,
        summaryNoteFa: `${buyer.name} بازیکن ${arrived.name} را از ${target.sellerClubName} به خدمت گرفت.`,
        history: [],
      });
      continue;
    }

    // 3. Otherwise look for a surplus / transfer-requested AI player at another AI club
    let foundSeller: Club | null = null;
    let foundCandidate: Player | null = null;
    for (const seller of shuffled) {
      if (seller.id === buyer.id || seller.id === state.userClubId) continue;
      if (seller.squad.length <= 18) continue;
      const candidate = seller.squad.find((p, idx) => {
        if (p.position !== neededPos) return false;
        if (p.retirementStatus === 'retiring_end_of_season' || p.injury) return false;
        const surplusOrUnhappy = idx >= 13 || p.transferRequested || (p.morale ?? 72) < 55;
        if (!surplusOrUnhappy) return false;
        const estFee = Math.round((p.value * (p.transferRequested ? 0.9 : 1.05)) / 100_000) * 100_000;
        if (estFee > maxSpend) return false;
        return isBigClub
          ? p.rating >= Math.max(77, buyer.baseOvr - 3)
          : p.rating >= buyer.baseOvr - 6 && (p.age <= 24 || p.value <= maxSpend);
      });
      if (candidate) {
        foundSeller = nextClubs[seller.id];
        foundCandidate = candidate;
        break;
      }
    }

    if (foundSeller && foundCandidate) {
      const fee = Math.max(
        500_000,
        Math.round((foundCandidate.value * (foundCandidate.transferRequested ? 0.92 : 1.05)) / 100_000) * 100_000
      );
      if (buyer.budget < fee) continue;
      const retiredNums = state.retiredNumbers?.[buyer.id] ?? [];
      const shirtNumber = assignAvailableShirtNumber(
        buyer.squad.map((p) => p.shirtNumber),
        retiredNums,
        foundCandidate.position
      );
      const arrived: Player = {
        ...foundCandidate,
        shirtNumber,
        monthsAtClub: 0,
        morale: 81,
        transferRequested: false,
        availabilityStatus: 'not-for-sale',
        askingPrice: undefined,
      };
      nextClubs[buyer.id] = {
        ...buyer,
        budget: buyer.budget - fee,
        squad: [...buyer.squad, arrived],
      };
      nextClubs[foundSeller.id] = {
        ...foundSeller,
        budget: foundSeller.budget + fee,
        squad: foundSeller.squad.filter((p) => p.id !== foundCandidate!.id),
      };

      const newsItem: TransferNewsItem = {
        id: `ai-c2c-${state.season}-${state.matchday}-${buyer.id}-${Math.random().toString(36).slice(2, 5)}`,
        season: state.season,
        matchday: state.matchday,
        playerName: arrived.name,
        rating: arrived.rating,
        position: arrived.position,
        fromClubName: foundSeller.name,
        toClubName: buyer.name,
        fee,
        type: 'permanent',
      };
      addedNews.push(newsItem);
      addedHistory.push({
        id: `ai-hist-${newsItem.id}`,
        direction: 'outgoing',
        dealType: 'permanent',
        status: 'accepted',
        playerId: arrived.id,
        playerName: arrived.name,
        playerPosition: arrived.position,
        playerRating: arrived.rating,
        playerAge: arrived.age,
        playerNationality: arrived.nationality,
        fromClubId: foundSeller.id,
        fromClubName: foundSeller.name,
        toClubId: buyer.id,
        toClubName: buyer.name,
        fee,
        proposedWage: arrived.wage,
        contractYears: 4,
        createdSeason: state.season,
        createdMatchday: state.matchday,
        expiresMatchday: state.matchday,
        resolvedMatchday: state.matchday,
        summaryNote: `${buyer.name} completed the signing of ${arrived.name} from ${foundSeller.name}.`,
        summaryNoteFa: `${buyer.name} بازیکن ${arrived.name} را از ${foundSeller.name} جذب کرد.`,
        history: [],
      });
    }
  }

  if (addedNews.length === 0) return state;

  return {
    ...state,
    clubs: nextClubs,
    transferMarket: nextMarket,
    transferNews: [...addedNews, ...(state.transferNews ?? [])].slice(0, 24),
    transferHistoryLog: [...addedHistory, ...(state.transferHistoryLog ?? [])].slice(0, 50),
  };
}
