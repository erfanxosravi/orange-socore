import { applyFanActionReaction } from './fansAndRivals';
import { autoPickLineup } from './formations';
import { assignAvailableShirtNumber } from './hallOfFame';
import { applyDepartureMoraleImpact, buildDressingRoom, ensurePlayerCondition } from './injuriesAndMorale';
import type {
  CareerState,
  Club,
  ClubHistoryRecord,
  ContractOffer,
  FinanceRecord,
  GameNotification,
  LoanDeal,
  Player,
  PlayerLoanRegistration,
  Position,
  TransferNewsItem,
  TransferOffer,
  TransferTarget,
} from './types';

function foldSeasonStatsIntoCareer(p: Player): Player {
  const clean = p.cleanSheets ?? 0;
  if (p.appearances === 0 && p.goals === 0 && p.assists === 0 && clean === 0) {
    return p;
  }
  return {
    ...p,
    careerAppearances: (p.careerAppearances ?? 0) + p.appearances,
    careerGoals: (p.careerGoals ?? 0) + p.goals,
    careerAssists: (p.careerAssists ?? 0) + p.assists,
    careerCleanSheets: (p.careerCleanSheets ?? 0) + clean,
    appearances: 0,
    goals: 0,
    assists: 0,
    cleanSheets: 0,
    yellowCards: 0,
    redCards: 0,
    suspendedMatches: 0,
    matchRatingSum: 0,
  };
}

export function buildLoanAgreement(params: {
  player: Player;
  fromClubId: string;
  fromClubName: string;
  toClub: Club;
  userClubId: string;
  season: number;
  matchday: number;
  durationSeasons?: number;
  loanFee: number;
  buyOptionFee?: number;
  weeklyWage?: number;
  retiredNumbers: number[];
}): { deal: LoanDeal; loanedPlayer: Player } {
  const duration = Math.max(1, Math.min(3, Math.round(params.durationSeasons ?? 1)));
  const startMd = Math.max(1, Math.min(18, params.matchday || 1));
  const endSeason = params.season + duration - 1;
  const endMatchday = 18;
  const originalContractYears = Math.max(2, params.player.contractYears ?? 3);
  const originalAvailability = params.player.availabilityStatus ?? 'not-for-sale';
  const loanId = `loan-${params.season}-${startMd}-${params.player.id}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;

  const prepped = ensurePlayerCondition(foldSeasonStatsIntoCareer(params.player));
  const shirtNumber = assignAvailableShirtNumber(
    params.toClub.squad.map((p) => p.shirtNumber),
    params.retiredNumbers,
    prepped.position
  );

  const loanInfo: PlayerLoanRegistration = {
    loanId,
    parentClubId: params.fromClubId,
    parentClubName: params.fromClubName,
    loanClubId: params.toClub.id,
    loanClubName: params.toClub.name,
    startSeason: params.season,
    startMatchday: startMd,
    endSeason,
    endMatchday,
    durationSeasons: duration,
    originalContractYears,
  };

  const loanedPlayer: Player = {
    ...prepped,
    wage: params.weeklyWage ?? prepped.wage,
    contractYears: duration,
    monthsAtClub: 0,
    shirtNumber,
    morale: Math.max(76, Math.min(90, prepped.morale ?? 82)),
    fatigue: 15,
    sharpness: 84,
    transferRequested: false,
    availabilityStatus: 'not-for-sale',
    askingPrice: undefined,
    loanInfo,
  };

  const conditions = params.buyOptionFee
    ? `${duration}-season loan · 100% wages covered · €${(params.buyOptionFee / 1_000_000).toFixed(1)}M optional buy clause`
    : `${duration}-season loan · 100% wages covered · Automatic return at S${endSeason} end`;
  const conditionsFa = params.buyOptionFee
    ? `قرارداد قرضی ${duration} فصله · پرداخت کامل دستمزد · بند خرید اختیاری ${(params.buyOptionFee / 1_000_000).toFixed(1)}M یورو`
    : `قرارداد قرضی ${duration} فصله · پرداخت کامل دستمزد · بازگشت خودکار در پایان فصل ${endSeason}`;

  const deal: LoanDeal = {
    id: loanId,
    playerId: loanedPlayer.id,
    player: loanedPlayer,
    fromClubId: params.fromClubId,
    fromClubName: params.fromClubName,
    toClubId: params.toClub.id,
    toClubName: params.toClub.name,
    direction: params.toClub.id === params.userClubId ? 'in' : 'out',
    seasonsRemaining: duration,
    durationSeasons: duration,
    buyOptionFee: params.buyOptionFee,
    loanFee: params.loanFee,
    startedSeason: params.season,
    startMatchday: startMd,
    endSeason,
    endMatchday,
    status: 'active',
    wageCoveredPct: 100,
    originalContractYears,
    originalAvailability,
    conditions,
    conditionsFa,
    preReturnNotified: false,
  };

  return { deal, loanedPlayer };
}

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
  const targetNormName = target.player.name.trim().toLowerCase();
  if (
    userClub.squad.some(
      (p) =>
        p.id === target.player.id ||
        (p.name.trim().toLowerCase() === targetNormName && p.position === target.player.position)
    )
  ) {
    return {
      state,
      evaluation: {
        accepted: false,
        reasonEn: `${target.player.name} is already in your squad.`,
        reasonFa: `${target.player.name} در حال حاضر در ترکیب تیم شما حضور دارد.`,
      },
      error: `${target.player.name} is already in your squad.`,
    };
  }

  const buyerRep = state.clubReputations?.[userClub.id]?.overallRep ?? userClub.baseOvr;
  const evaluation = evaluateContractOffer(target, offer, userClub, buyerRep);
  if (!evaluation.accepted) {
    return { state, evaluation, error: evaluation.reasonEn };
  }

  const retiredNums = state.retiredNumbers?.[userClub.id] ?? [];
  const nextLoans = [...(state.activeLoans ?? [])];
  const nextNotifications = [...(state.notifications ?? [])];

  let arrivedPlayer: Player;
  if (offer.isLoan) {
    const built = buildLoanAgreement({
      player: target.player,
      fromClubId: target.sellerClubId ?? 'free-pool',
      fromClubName: target.sellerClubName,
      toClub: userClub,
      userClubId: state.userClubId,
      season: state.season,
      matchday: Math.min(18, state.matchday),
      durationSeasons: offer.loanDurationSeasons ?? 1,
      loanFee: offer.transferFee,
      buyOptionFee: offer.buyOptionFee ?? target.buyOptionFee,
      weeklyWage: offer.weeklyWage,
      retiredNumbers: retiredNums,
    });
    arrivedPlayer = built.loanedPlayer;
    nextLoans.unshift(built.deal);
    nextNotifications.unshift({
      id: `notif-loan-in-${built.deal.id}`,
      category: 'loan',
      title: `Loan Completed: ${arrivedPlayer.name}`,
      titleFa: `انتقال قرضی تکمیل شد: ${arrivedPlayer.name}`,
      body: `${arrivedPlayer.name} joined ${userClub.name} on a ${built.deal.durationSeasons}-season loan from ${target.sellerClubName} (until End of S${built.deal.endSeason}).`,
      bodyFa: `${arrivedPlayer.name} به صورت قرضی (${built.deal.durationSeasons} فصل) از ${target.sellerClubName} به ${userClub.name} پیوست.`,
      season: state.season,
      matchday: Math.min(18, state.matchday),
      read: false,
      actionTab: 'transfers',
      relatedId: built.deal.id,
    });
  } else {
    const shirtNumber = assignAvailableShirtNumber(
      userClub.squad.map((p) => p.shirtNumber),
      retiredNums,
      target.player.position
    );

    arrivedPlayer = {
      ...foldSeasonStatsIntoCareer(target.player),
      wage: offer.weeklyWage,
      contractYears: offer.contractYears,
      releaseClause: offer.releaseClause,
      monthsAtClub: 0,
      shirtNumber,
      morale: 86,
      fatigue: 15,
      sharpness: 84,
      transferRequested: false,
      availabilityStatus: 'not-for-sale',
      askingPrice: undefined,
      loanInfo: undefined,
    };
  }

  const nextClubs = { ...state.clubs };
  nextClubs[userClub.id] = {
    ...userClub,
    budget: userClub.budget - totalUpfront,
    squad: [...userClub.squad, arrivedPlayer],
  };

  if (target.sellerClubId && nextClubs[target.sellerClubId]) {
    const seller = nextClubs[target.sellerClubId];
    const sellerIdx = seller.squad.findIndex(
      (p) =>
        p.id === target.player.id ||
        (p.name.trim().toLowerCase() === targetNormName && p.position === target.player.position)
    );
    const remainingSeller =
      sellerIdx >= 0 ? seller.squad.filter((_, i) => i !== sellerIdx) : seller.squad;
    const wasStarter = sellerIdx >= 0 && sellerIdx < 11;
    nextClubs[seller.id] = {
      ...seller,
      budget: seller.budget + offer.transferFee,
      squad: wasStarter ? autoPickLineup(remainingSeller, seller.formation) : remainingSeller,
    };
  }

  const finRec: FinanceRecord = {
    id: `fin-buy-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    matchday: Math.min(18, state.matchday),
    season: state.season,
    category: 'Transfer In',
    description: offer.isLoan
      ? `Loaned in ${arrivedPlayer.name} (${arrivedPlayer.rating}, ${offer.loanDurationSeasons ?? 1} season) from ${target.sellerClubName}`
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
      notifications: nextNotifications.slice(0, 50),
    },
  };
}

/**
 * Loans out a user squad player to an AI club (registers them cleanly in destination club's squad).
 */
export function loanOutSquadPlayer(
  state: CareerState,
  playerId: string,
  rng: () => number = Math.random,
  durationSeasons = 1
): { state: CareerState; deal?: LoanDeal; error?: string } {
  const club = state.clubs[state.userClubId];
  if (!club) return { state, error: 'Club not found.' };
  if (club.squad.length <= 16) {
    return { state, error: 'Minimum squad size of 16 required before loaning players out.' };
  }
  const idx = club.squad.findIndex((p) => p.id === playerId);
  if (idx < 0) return { state, error: 'Player not found.' };
  if (idx < 11) {
    return { state, error: 'Move the player to the bench before sending them on loan.' };
  }

  const player = club.squad[idx];
  if (player.loanInfo || (state.activeLoans ?? []).some((l) => l.player.id === player.id)) {
    return { state, error: 'This player is already on an active loan.' };
  }

  const allAiClubs = Object.values(state.clubs).filter((c) => c.id !== club.id);
  const spaceClubs = allAiClubs.filter((c) => c.squad.length < 28);
  const pool =
    spaceClubs.length > 0
      ? spaceClubs
      : [...allAiClubs].sort((a, b) => a.squad.length - b.squad.length);
  const destination = pool[Math.floor(rng() * Math.min(pool.length, 18))];
  if (!destination) {
    return { state, error: 'No destination club available for a loan right now.' };
  }

  const duration = Math.max(1, Math.min(3, Math.round(durationSeasons || 1)));
  const loanFee = Math.max(
    200_000,
    Math.round((player.value * 0.1 * duration) / 50_000) * 50_000
  );
  const md = Math.min(18, state.matchday);

  const { deal, loanedPlayer } = buildLoanAgreement({
    player,
    fromClubId: club.id,
    fromClubName: club.name,
    toClub: destination,
    userClubId: state.userClubId,
    season: state.season,
    matchday: md,
    durationSeasons: duration,
    loanFee,
    retiredNumbers: state.retiredNumbers?.[destination.id] ?? [],
  });

  const nextUserSquad = club.squad.filter((p) => p.id !== playerId);
  const impact = applyDepartureMoraleImpact(
    { ...club, budget: club.budget + loanFee, squad: nextUserSquad },
    playerId,
    state.dressingRoom
  );

  // Register player directly in destination club's active squad so they play, develop, and stay searchable
  const updatedDestClub: Club = {
    ...destination,
    budget: Math.max(0, destination.budget - loanFee),
    squad: [...destination.squad.filter((p) => p.id !== playerId), loanedPlayer],
  };

  const finRec: FinanceRecord = {
    id: `fin-lo-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    matchday: md,
    season: state.season,
    category: 'Transfer Out',
    description: `Loaned out ${player.name} to ${destination.name} (${duration} season${duration > 1 ? 's' : ''})`,
    amount: loanFee,
  };

  const newsItem: TransferNewsItem = {
    id: `news-lo-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    season: state.season,
    matchday: md,
    playerName: player.name,
    rating: player.rating,
    position: player.position,
    fromClubName: club.name,
    toClubName: destination.name,
    fee: loanFee,
    type: 'loan',
  };

  const loanNotif: GameNotification = {
    id: `notif-lo-out-${deal.id}`,
    category: 'loan',
    title: `Loaned Out: ${player.name}`,
    titleFa: `انتقال قرضی خروجی: ${player.name}`,
    body: `${player.name} joined ${destination.name} on a ${duration}-season loan and will return at the end of Season ${deal.endSeason}.`,
    bodyFa: `${player.name} به صورت قرضی (${duration} فصل) به ${destination.name} رفت و در پایان فصل ${deal.endSeason} بازخواهد گشت.`,
    season: state.season,
    matchday: md,
    read: false,
    actionTab: 'transfers',
    relatedId: deal.id,
  };

  return {
    deal,
    state: {
      ...state,
      clubs: {
        ...state.clubs,
        [club.id]: impact.club,
        [destination.id]: updatedDestClub,
      },
      activeLoans: [deal, ...(state.activeLoans ?? [])],
      finances: [finRec, ...state.finances],
      transferNews: [newsItem, ...(state.transferNews ?? [])].slice(0, 24),
      dressingRoom: buildDressingRoom(impact.club, state.dressingRoom),
      notifications: [loanNotif, ...(state.notifications ?? [])].slice(0, 50),
    },
  };
}

function findLiveLoanPlayer(
  clubs: Record<string, Club>,
  deal: LoanDeal
): { player: Player; clubId?: string } {
  const pid = deal.playerId ?? deal.player.id;
  const toClub = clubs[deal.toClubId];
  const inTo = toClub?.squad.find((p) => p.id === pid);
  if (inTo) return { player: inTo, clubId: deal.toClubId };

  for (const [cid, c] of Object.entries(clubs)) {
    if (cid === deal.fromClubId) continue;
    const hit = c.squad.find((p) => p.id === pid);
    if (hit) return { player: hit, clubId: cid };
  }
  return { player: deal.player };
}

function removePlayerFromClubSquad(
  clubs: Record<string, Club>,
  clubId: string,
  playerId: string
): void {
  const club = clubs[clubId];
  if (!club) return;
  const idx = club.squad.findIndex((p) => p.id === playerId);
  if (idx === -1) return;
  const remaining = club.squad.filter((p) => p.id !== playerId);
  clubs[clubId] = {
    ...club,
    squad: idx < 11 ? autoPickLineup(remaining, club.formation) : remaining,
  };
}

export function recallLoanedOutPlayer(
  state: CareerState,
  loanId: string
): { state: CareerState; error?: string } {
  const deals = state.activeLoans ?? [];
  const deal = deals.find(
    (d) =>
      d.id === loanId &&
      (d.fromClubId === state.userClubId || d.direction === 'out')
  );
  if (!deal) return { state, error: 'Loan deal not found.' };

  const parentClub = state.clubs[deal.fromClubId] ?? state.clubs[state.userClubId];
  if (!parentClub) return { state, error: 'Parent club not found.' };

  const pid = deal.playerId ?? deal.player.id;
  const live = findLiveLoanPlayer(state.clubs, deal);
  const nextClubs = { ...state.clubs };

  // Remove live record from loan destination club (and any stray club copy)
  if (live.clubId) {
    removePlayerFromClubSquad(nextClubs, live.clubId, pid);
  }
  if (deal.toClubId && nextClubs[deal.toClubId]) {
    removePlayerFromClubSquad(nextClubs, deal.toClubId, pid);
  }

  const baseParent = nextClubs[parentClub.id] ?? parentClub;
  const cleanParentSquad = baseParent.squad.filter((p) => p.id !== pid);
  const retiredNums = state.retiredNumbers?.[baseParent.id] ?? [];
  const shirtNumber = assignAvailableShirtNumber(
    cleanParentSquad.map((p) => p.shirtNumber),
    retiredNums,
    live.player.position
  );

  const restoredContract = Math.max(
    1,
    deal.originalContractYears ?? live.player.loanInfo?.originalContractYears ?? 3
  );

  const returned: Player = {
    ...live.player,
    shirtNumber,
    contractYears: restoredContract,
    availabilityStatus: deal.originalAvailability ?? 'not-for-sale',
    transferRequested: false,
    loanInfo: undefined,
    morale: Math.min(92, (live.player.morale ?? 76) + 4),
    rating:
      live.player.age <= 23 &&
      live.player.potential &&
      live.player.rating < live.player.potential
        ? live.player.rating + 1
        : live.player.rating,
  };

  const nextParent: Club = {
    ...baseParent,
    squad: [...cleanParentSquad, returned],
  };
  nextClubs[baseParent.id] = nextParent;

  const md = Math.min(18, state.matchday);
  const cancelledDeal: LoanDeal = {
    ...deal,
    player: returned,
    status: 'cancelled',
    seasonsRemaining: 0,
    resolvedSeason: state.season,
    resolvedMatchday: md,
    resolutionNote: `Recalled early to ${baseParent.name} in S${state.season} MD${md}.`,
    resolutionNoteFa: `بازگشت زودهنگام به ${baseParent.name} در فصل ${state.season} هفته ${md}.`,
  };

  const notif: GameNotification = {
    id: `notif-loan-recall-${deal.id}-${Date.now()}`,
    category: 'loan',
    title: `Loan Recalled: ${returned.name}`,
    titleFa: `بازگشت از قرضی: ${returned.name}`,
    body: `${returned.name} has returned from ${deal.toClubName} and is registered in ${baseParent.name}'s squad.`,
    bodyFa: `${returned.name} از ${deal.toClubName} بازگشت و دوباره در فهرست ${baseParent.name} ثبت شد.`,
    season: state.season,
    matchday: md,
    read: false,
    actionTab: 'tactics',
    relatedId: deal.id,
  };

  return {
    state: {
      ...state,
      clubs: nextClubs,
      activeLoans: deals.filter((d) => d.id !== loanId),
      loanHistory: [cancelledDeal, ...(state.loanHistory ?? [])].slice(0, 80),
      dressingRoom:
        baseParent.id === state.userClubId
          ? buildDressingRoom(nextParent, state.dressingRoom)
          : state.dressingRoom,
      notifications: [notif, ...(state.notifications ?? [])].slice(0, 50),
    },
  };
}

export function extendLoanDeal(
  state: CareerState,
  loanId: string,
  extraSeasons = 1
): { state: CareerState; deal?: LoanDeal; error?: string } {
  const deals = state.activeLoans ?? [];
  const deal = deals.find((d) => d.id === loanId);
  if (!deal) return { state, error: 'Active loan deal not found.' };

  const addSeasons = Math.max(1, Math.min(2, Math.round(extraSeasons || 1)));
  const extFee = Math.max(200_000, Math.round((deal.loanFee * 0.85 * addSeasons) / 50_000) * 50_000);
  const toClub = state.clubs[deal.toClubId];
  const fromClub = state.clubs[deal.fromClubId];
  const isUserBorrowing = deal.toClubId === state.userClubId;

  if (isUserBorrowing && toClub && toClub.budget < extFee) {
    return { state, error: 'Insufficient transfer budget to extend this loan.' };
  }

  const md = Math.min(18, state.matchday);
  const newDuration = (deal.durationSeasons ?? deal.seasonsRemaining) + addSeasons;
  const newRemaining = deal.seasonsRemaining + addSeasons;
  const newEndSeason = (deal.endSeason ?? deal.startedSeason + (deal.durationSeasons ?? 1) - 1) + addSeasons;
  const nextClubs = { ...state.clubs };
  const pid = deal.playerId ?? deal.player.id;

  if (toClub) {
    nextClubs[toClub.id] = {
      ...toClub,
      budget: Math.max(0, toClub.budget - extFee),
      squad: toClub.squad.map((p) =>
        p.id === pid
          ? {
              ...p,
              contractYears: newRemaining,
              loanInfo: {
                loanId: deal.id,
                parentClubId: deal.fromClubId,
                parentClubName: deal.fromClubName,
                loanClubId: deal.toClubId,
                loanClubName: deal.toClubName,
                startSeason: deal.startedSeason,
                startMatchday: deal.startMatchday ?? 1,
                endSeason: newEndSeason,
                endMatchday: 18,
                durationSeasons: newDuration,
                originalContractYears:
                  deal.originalContractYears ?? p.loanInfo?.originalContractYears ?? 3,
              },
            }
          : p
      ),
    };
  }
  if (fromClub) {
    nextClubs[fromClub.id] = {
      ...fromClub,
      budget: fromClub.budget + extFee,
    };
  }

  const liveAfter = findLiveLoanPlayer(nextClubs, deal).player;
  const updatedDeal: LoanDeal = {
    ...deal,
    player: liveAfter,
    durationSeasons: newDuration,
    seasonsRemaining: newRemaining,
    endSeason: newEndSeason,
    endMatchday: 18,
    status: 'extended',
    preReturnNotified: false,
    loanFee: deal.loanFee + extFee,
    conditions: `${newDuration}-season extended loan · Automatic return at S${newEndSeason} end`,
    conditionsFa: `قرارداد قرضی تمدیدشده (${newDuration} فصل) · بازگشت در پایان فصل ${newEndSeason}`,
  };

  const finances = [...state.finances];
  if (deal.toClubId === state.userClubId || deal.fromClubId === state.userClubId) {
    finances.unshift({
      id: `fin-lext-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      matchday: md,
      season: state.season,
      category: isUserBorrowing ? 'Transfer In' : 'Transfer Out',
      description: `Extended loan of ${deal.player.name} (${addSeasons} extra season${addSeasons > 1 ? 's' : ''})`,
      amount: isUserBorrowing ? -extFee : extFee,
    });
  }

  const notif: GameNotification = {
    id: `notif-loan-ext-${deal.id}-${newEndSeason}`,
    category: 'loan',
    title: `Loan Extended: ${deal.player.name}`,
    titleFa: `تمدید قرارداد قرضی: ${deal.player.name}`,
    body: `${deal.player.name}'s loan at ${deal.toClubName} was extended until the end of Season ${newEndSeason}.`,
    bodyFa: `قرارداد قرضی ${deal.player.name} در ${deal.toClubName} تا پایان فصل ${newEndSeason} تمدید شد.`,
    season: state.season,
    matchday: md,
    read: false,
    actionTab: 'transfers',
    relatedId: deal.id,
  };

  return {
    deal: updatedDeal,
    state: {
      ...state,
      clubs: nextClubs,
      activeLoans: deals.map((d) => (d.id === loanId ? updatedDeal : d)),
      finances,
      notifications: [notif, ...(state.notifications ?? [])].slice(0, 50),
    },
  };
}

export function exerciseLoanBuyOption(
  state: CareerState,
  loanId: string
): { state: CareerState; error?: string } {
  const deals = state.activeLoans ?? [];
  const deal = deals.find((d) => d.id === loanId);
  if (!deal) return { state, error: 'Active loan deal not found.' };

  const pid = deal.playerId ?? deal.player.id;
  const live = findLiveLoanPlayer(state.clubs, deal);
  const fee =
    deal.buyOptionFee ??
    Math.max(500_000, Math.round((live.player.value * 0.95) / 100_000) * 100_000);

  const toClub = state.clubs[deal.toClubId];
  const fromClub = state.clubs[deal.fromClubId];
  if (!toClub) return { state, error: 'Destination club not found.' };
  if (toClub.budget < fee) {
    return { state, error: 'Insufficient budget to trigger the permanent purchase option.' };
  }

  const nextClubs = { ...state.clubs };
  const retiredTo = state.retiredNumbers?.[toClub.id] ?? [];
  const shirtNumber =
    live.player.shirtNumber > 0
      ? live.player.shirtNumber
      : assignAvailableShirtNumber(
          toClub.squad.map((p) => p.shirtNumber),
          retiredTo,
          live.player.position
        );

  const permanentPlayer: Player = {
    ...live.player,
    shirtNumber,
    contractYears: 4,
    morale: Math.min(100, (live.player.morale ?? 78) + 8),
    availabilityStatus: 'not-for-sale',
    transferRequested: false,
    loanInfo: undefined,
  };

  // Ensure permanentPlayer is cleanly in toClub.squad without duplicates and not in fromClub
  const filteredTo = toClub.squad.filter((p) => p.id !== pid);
  nextClubs[toClub.id] = {
    ...toClub,
    budget: toClub.budget - fee,
    squad: [...filteredTo, permanentPlayer],
  };

  if (fromClub) {
    removePlayerFromClubSquad(nextClubs, fromClub.id, pid);
    nextClubs[fromClub.id] = {
      ...nextClubs[fromClub.id],
      budget: nextClubs[fromClub.id].budget + fee,
    };
  }

  const md = Math.min(18, state.matchday);
  const isUserBuying = toClub.id === state.userClubId;
  const finRec: FinanceRecord = {
    id: `fin-lbo-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    matchday: md,
    season: state.season,
    category: isUserBuying ? 'Transfer In' : 'Transfer Out',
    description: `Loan converted permanently: ${permanentPlayer.name} (${deal.fromClubName} → ${toClub.name})`,
    amount: isUserBuying ? -fee : fee,
  };

  const completedDeal: LoanDeal = {
    ...deal,
    player: permanentPlayer,
    status: 'converted-permanent',
    buyOptionActivated: true,
    seasonsRemaining: 0,
    resolvedSeason: state.season,
    resolvedMatchday: md,
    resolutionNote: `Permanent transfer completed for €${(fee / 1_000_000).toFixed(1)}M.`,
    resolutionNoteFa: `انتقال دائمی با مبلغ ${(fee / 1_000_000).toFixed(1)} میلیون یورو انجام شد.`,
  };

  const newsItem: TransferNewsItem = {
    id: `news-lbo-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    season: state.season,
    matchday: md,
    playerName: permanentPlayer.name,
    rating: permanentPlayer.rating,
    position: permanentPlayer.position,
    fromClubName: deal.fromClubName,
    toClubName: toClub.name,
    fee,
    type: 'permanent',
  };

  const histOffer: TransferOffer = {
    id: `hist-lbo-${deal.id}`,
    direction: isUserBuying ? 'outgoing' : 'incoming',
    dealType: 'permanent',
    status: 'accepted',
    playerId: permanentPlayer.id,
    playerName: permanentPlayer.name,
    playerPosition: permanentPlayer.position,
    playerRating: permanentPlayer.rating,
    playerAge: permanentPlayer.age,
    playerNationality: permanentPlayer.nationality,
    fromClubId: deal.fromClubId,
    fromClubName: deal.fromClubName,
    toClubId: toClub.id,
    toClubName: toClub.name,
    fee,
    proposedWage: permanentPlayer.wage,
    contractYears: 4,
    createdSeason: state.season,
    createdMatchday: md,
    expiresMatchday: md,
    resolvedMatchday: md,
    summaryNote: completedDeal.resolutionNote,
    summaryNoteFa: completedDeal.resolutionNoteFa,
    history: [],
  };

  const notif: GameNotification = {
    id: `notif-loan-perm-${deal.id}`,
    category: 'loan',
    title: `Permanent Transfer: ${permanentPlayer.name}`,
    titleFa: `انتقال دائمی بازیکن قرضی: ${permanentPlayer.name}`,
    body: `${permanentPlayer.name}'s loan to ${toClub.name} was converted into a permanent transfer (€${(fee / 1_000_000).toFixed(1)}M).`,
    bodyFa: `قرارداد قرضی ${permanentPlayer.name} در ${toClub.name} به انتقال دائمی (${(fee / 1_000_000).toFixed(1)}M یورو) تبدیل شد.`,
    season: state.season,
    matchday: md,
    read: false,
    actionTab: 'transfers',
    relatedId: deal.id,
  };

  return {
    state: {
      ...state,
      clubs: nextClubs,
      activeLoans: deals.filter((d) => d.id !== loanId),
      loanHistory: [completedDeal, ...(state.loanHistory ?? [])].slice(0, 80),
      finances:
        toClub.id === state.userClubId || fromClub?.id === state.userClubId
          ? [finRec, ...state.finances]
          : state.finances,
      transferNews: [newsItem, ...(state.transferNews ?? [])].slice(0, 24),
      transferHistoryLog: [histOffer, ...(state.transferHistoryLog ?? [])].slice(0, 50),
      dressingRoom: nextClubs[state.userClubId]
        ? buildDressingRoom(nextClubs[state.userClubId], state.dressingRoom)
        : state.dressingRoom,
      notifications: [notif, ...(state.notifications ?? [])].slice(0, 50),
    },
  };
}

/**
 * Syncs live stats into activeLoans every matchday and emits pre-return reminders
 * near the end of an expiring loan's final season.
 */
export function processMatchdayLoanChecks(state: CareerState): CareerState {
  const deals = state.activeLoans ?? [];
  if (deals.length === 0) return state;

  const md = Math.min(18, state.matchday);
  const newNotifs: GameNotification[] = [];
  let changed = false;

  const updatedDeals = deals.map((deal) => {
    const live = findLiveLoanPlayer(state.clubs, deal).player;
    const isEndingThisSeason = deal.seasonsRemaining <= 1;
    const involvesUser =
      deal.fromClubId === state.userClubId || deal.toClubId === state.userClubId;

    let preReturnNotified = deal.preReturnNotified;
    if (involvesUser && isEndingThisSeason && md >= 15 && !preReturnNotified) {
      preReturnNotified = true;
      changed = true;
      const returningHome = deal.fromClubId === state.userClubId;
      newNotifs.push({
        id: `notif-loan-soon-${deal.id}-s${state.season}`,
        category: 'loan',
        title: returningHome
          ? `Loan Ending Soon: ${live.name}`
          : `Loan Expiring Soon: ${live.name}`,
        titleFa: returningHome
          ? `بازگشت نزدیک بازیکن قرضی: ${live.name}`
          : `پایان نزدیک قرارداد قرضی: ${live.name}`,
        body: returningHome
          ? `${live.name}'s loan at ${deal.toClubName} ends after MD18 — he will automatically return to ${deal.fromClubName}.`
          : `${live.name}'s loan from ${deal.fromClubName} expires at season end unless extended or bought permanently.`,
        bodyFa: returningHome
          ? `قرارداد قرضی ${live.name} در ${deal.toClubName} پایان هفته ۱۸ تمام می‌شود و به ${deal.fromClubName} بازمی‌گردد.`
          : `قرارداد قرضی ${live.name} از ${deal.fromClubName} در پایان فصل تمام می‌شود، مگر آنکه تمدید یا دائمی شود.`,
        season: state.season,
        matchday: md,
        read: false,
        actionTab: 'transfers',
        relatedId: deal.id,
      });
    }

    if (
      live !== deal.player ||
      preReturnNotified !== deal.preReturnNotified
    ) {
      changed = true;
      return {
        ...deal,
        playerId: deal.playerId ?? live.id,
        player: live,
        preReturnNotified,
      };
    }
    return deal;
  });

  if (!changed && newNotifs.length === 0) return state;

  return {
    ...state,
    activeLoans: updatedDeals,
    notifications: [...newNotifs, ...(state.notifications ?? [])].slice(0, 50),
  };
}

/**
 * Resolves all active loans at season end:
 * - Multi-season loans remain registered at their loan club and decrement seasonsRemaining.
 * - Expiring loans pull the LIVE player record from the loan club (preserving appearances,
 *   goals, assists, development, attributes, contract, history), strip loan registration,
 *   remove duplicates across clubs, restore them cleanly to their original parent club,
 *   archive the completed loan record, and emit bilingual notifications.
 * NOTE: Does NOT increment age — advanceToNewSeason applies the single annual +1 aging pass.
 */
export function resolveLoansAtSeasonEnd(state: CareerState): CareerState {
  const deals = state.activeLoans ?? [];
  if (deals.length === 0) return state;

  const nextClubs = { ...state.clubs };
  let nextMarket = [...state.transferMarket];
  const remainingDeals: LoanDeal[] = [];
  const archivedDeals: LoanDeal[] = [];
  const loanNotifs: GameNotification[] = [];

  for (const deal of deals) {
    const pid = deal.playerId ?? deal.player.id;
    const live = findLiveLoanPlayer(nextClubs, deal);
    const livePlayer = live.player;

    // 1. Multi-season ongoing loans remain registered at their loan club until their actual return date
    if (deal.seasonsRemaining > 1) {
      const nextRemaining = deal.seasonsRemaining - 1;
      const toClub = nextClubs[deal.toClubId];
      if (toClub) {
        const refreshedLoanInfo: PlayerLoanRegistration = {
          loanId: deal.id,
          parentClubId: deal.fromClubId,
          parentClubName: deal.fromClubName,
          loanClubId: deal.toClubId,
          loanClubName: deal.toClubName,
          startSeason: deal.startedSeason,
          startMatchday: deal.startMatchday ?? 1,
          endSeason: deal.endSeason ?? deal.startedSeason + (deal.durationSeasons ?? deal.seasonsRemaining) - 1,
          endMatchday: 18,
          durationSeasons: deal.durationSeasons ?? deal.seasonsRemaining,
          originalContractYears:
            deal.originalContractYears ?? livePlayer.loanInfo?.originalContractYears ?? 3,
        };
        const syncedPlayer: Player = {
          ...livePlayer,
          contractYears: nextRemaining + 1, // advanceToNewSeason will decrement -1 to nextRemaining
          loanInfo: refreshedLoanInfo,
        };
        nextClubs[toClub.id] = {
          ...toClub,
          squad: [
            ...toClub.squad.filter((p) => p.id !== pid),
            syncedPlayer,
          ],
        };
      }
      remainingDeals.push({
        ...deal,
        playerId: pid,
        player: livePlayer,
        seasonsRemaining: nextRemaining,
        preReturnNotified: false,
      });
      continue;
    }

    // 2. Expiring loan: Remove from loan destination club (and any stray clubs) to prevent duplicates
    if (live.clubId) {
      removePlayerFromClubSquad(nextClubs, live.clubId, pid);
    }
    if (deal.toClubId && nextClubs[deal.toClubId]) {
      removePlayerFromClubSquad(nextClubs, deal.toClubId, pid);
    }

    // Apply youth development bonus on top of real loan appearances while preserving all stats & identity
    const playedWellOnLoan = livePlayer.appearances >= 5;
    const grownRating =
      livePlayer.age <= 23 &&
      (livePlayer.potential ?? livePlayer.rating) > livePlayer.rating &&
      playedWellOnLoan
        ? Math.min(livePlayer.potential ?? 92, livePlayer.rating + 1)
        : livePlayer.rating;

    // Restore contractYears +1 above minimum so advanceToNewSeason's annual -1 leaves exact contract intact
    const restoredContract = Math.max(
      2,
      (deal.originalContractYears ?? livePlayer.loanInfo?.originalContractYears ?? 3)
    );

    const baseReturned: Player = {
      ...livePlayer,
      rating: grownRating,
      contractYears: restoredContract,
      availabilityStatus: deal.originalAvailability ?? 'not-for-sale',
      transferRequested: false,
      loanInfo: undefined,
      morale: Math.max(76, Math.min(92, (livePlayer.morale ?? 78) + 3)),
    };

    const parentClub = nextClubs[deal.fromClubId];
    let finalReturnedPlayer = baseReturned;

    if (parentClub) {
      const cleanParentSquad = parentClub.squad.filter((p) => p.id !== pid);
      const retiredParent = state.retiredNumbers?.[parentClub.id] ?? [];
      const shirtNumber = assignAvailableShirtNumber(
        cleanParentSquad.map((p) => p.shirtNumber),
        retiredParent,
        baseReturned.position
      );
      finalReturnedPlayer = {
        ...baseReturned,
        shirtNumber,
      };
      nextClubs[parentClub.id] = {
        ...parentClub,
        squad: [...cleanParentSquad, finalReturnedPlayer],
      };
    } else {
      // External/free-pool origin: restore cleanly to transferMarket if missing so the player never vanishes
      const existsInMarket = nextMarket.some((t) => t.player.id === pid);
      if (!existsInMarket) {
        nextMarket = [
          {
            id: `mkt-ret-${pid}-${state.season}`,
            player: baseReturned,
            sellerClubId: deal.fromClubId,
            sellerClubName: deal.fromClubName,
            askingPrice: computeIntelligentTransferPrice(baseReturned),
          },
          ...nextMarket,
        ];
      }
    }

    const completedRecord: LoanDeal = {
      ...deal,
      playerId: pid,
      player: finalReturnedPlayer,
      status: 'completed',
      seasonsRemaining: 0,
      resolvedSeason: state.season,
      resolvedMatchday: 18,
      resolutionNote: `Loan expired; ${finalReturnedPlayer.name} returned to ${deal.fromClubName}.`,
      resolutionNoteFa: `قرارداد قرضی به پایان رسید و ${finalReturnedPlayer.name} به ${deal.fromClubName} بازگشت.`,
    };
    archivedDeals.push(completedRecord);

    if (deal.fromClubId === state.userClubId) {
      loanNotifs.push({
        id: `notif-loan-ret-${deal.id}-s${state.season}`,
        category: 'loan',
        title: `Returned from Loan: ${finalReturnedPlayer.name}`,
        titleFa: `بازگشت بازیکن قرضی: ${finalReturnedPlayer.name}`,
        body: `${finalReturnedPlayer.name} completed his loan at ${deal.toClubName} (${livePlayer.appearances} apps, ${livePlayer.goals}G/${livePlayer.assists}A) and returned to ${deal.fromClubName}.`,
        bodyFa: `${finalReturnedPlayer.name} پس از پایان دوره قرضی در ${deal.toClubName} (${livePlayer.appearances} بازی، ${livePlayer.goals} گل) به ${deal.fromClubName} بازگشت.`,
        season: state.season + 1,
        matchday: 1,
        read: false,
        actionTab: 'tactics',
        relatedId: deal.id,
      });
    } else if (deal.toClubId === state.userClubId) {
      loanNotifs.push({
        id: `notif-loan-exp-${deal.id}-s${state.season}`,
        category: 'loan',
        title: `Loan Expired: ${finalReturnedPlayer.name}`,
        titleFa: `پایان قرارداد قرضی: ${finalReturnedPlayer.name}`,
        body: `${finalReturnedPlayer.name}'s loan spell ended and he returned to ${deal.fromClubName}.`,
        bodyFa: `مدت قرضی ${finalReturnedPlayer.name} به پایان رسید و به ${deal.fromClubName} بازگشت.`,
        season: state.season + 1,
        matchday: 1,
        read: false,
        actionTab: 'transfers',
        relatedId: deal.id,
      });
    }
  }

  return {
    ...state,
    clubs: nextClubs,
    transferMarket: nextMarket,
    activeLoans: remainingDeals,
    loanHistory: [...archivedDeals, ...(state.loanHistory ?? [])].slice(0, 80),
    notifications: [...loanNotifs, ...(state.notifications ?? [])].slice(0, 50),
  };
}

/**
 * Flags unhappy / underplayed squad players with realistic transfer requests & availability.
 */
export function updateSquadTransferRequests(
  clubs: Record<string, Club>,
  matchday: number,
  histories?: Record<string, ClubHistoryRecord>
): Record<string, Club> {
  if (matchday < 4) return clubs;
  const next: Record<string, Club> = {};
  for (const [id, club] of Object.entries(clubs)) {
    const winStreak = histories?.[id]?.records.currentWinStreak ?? 0;
    const onWinStreak = winStreak >= 2;
    next[id] = {
      ...club,
      squad: club.squad.map((p, idx) => {
        if (onWinStreak) {
          // Winning squads stay united: no new unrest flags, and recovered players drop old unrest
          if (
            p.transferRequested &&
            (p.morale ?? 74) >= 58 &&
            (p.availabilityStatus === 'wants-to-leave' || p.availabilityStatus === 'unhappy')
          ) {
            return {
              ...p,
              transferRequested: false,
              transferRequestReason: undefined,
              availabilityStatus: 'not-for-sale',
            };
          }
          return p;
        }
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
 * Simulates active AI-to-AI transfers across all active leagues:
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

  // Pick up to 3 AI clubs across all leagues to conduct transfer business this round
  const activeBuyers: Club[] = [];
  const shuffled = [...allAiClubs].sort(() => rng() - 0.5);
  for (const club of shuffled) {
    if (club.squad.length < 26 && club.budget >= 2_500_000) {
      activeBuyers.push(club);
      if (activeBuyers.length >= 3) break;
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
        !buyer.squad.some(
          (bp) =>
            bp.id === t.player.id ||
            (bp.name.trim().toLowerCase() === t.player.name.trim().toLowerCase() &&
              bp.position === t.player.position)
        ) &&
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
        const tNorm = target.player.name.trim().toLowerCase();
        const sIdx = seller.squad.findIndex(
          (p) =>
            p.id === target.player.id ||
            (p.name.trim().toLowerCase() === tNorm && p.position === target.player.position)
        );
        const remainingSeller = sIdx >= 0 ? seller.squad.filter((_, i) => i !== sIdx) : seller.squad;
        nextClubs[seller.id] = {
          ...seller,
          budget: seller.budget + target.askingPrice,
          squad: sIdx >= 0 && sIdx < 11 ? autoPickLineup(remainingSeller, seller.formation) : remainingSeller,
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
      const loanedIds = new Set((state.activeLoans ?? []).map((l) => l.playerId ?? l.player.id));
      const candidate = seller.squad.find((p, idx) => {
        if (p.loanInfo || loanedIds.has(p.id)) return false;
        if (
          buyer.squad.some(
            (bp) =>
              bp.id === p.id ||
              (bp.name.trim().toLowerCase() === p.name.trim().toLowerCase() && bp.position === p.position)
          )
        ) {
          return false;
        }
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
