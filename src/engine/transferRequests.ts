import { calculatePlayerValue, calculatePlayerWage, getLeagueDef } from './data';
import { applyFanActionReaction } from './fansAndRivals';
import { autoPickLineup } from './formations';
import { assignAvailableShirtNumber } from './hallOfFame';
import { applyDepartureMoraleImpact, buildDressingRoom, ensurePlayerCondition } from './injuriesAndMorale';
import { getCountryName } from './nationality';
import { checkMlsIncomingSigningCompliance } from './mlsAndCups';
import { recalculateStockMarketPrices } from './stockMarketEngine';
import { buildLoanAgreement } from './transfersEngine';
import type {
  AppLanguage,
  CareerState,
  Club,
  FinanceRecord,
  GameNotification,
  LeagueId,
  LoanDeal,
  NegotiationHistoryEntry,
  Player,
  PlayerTransferRequestItem,
  PlayerTransferRequestReason,
  Position,
  TransferAvailabilityStatus,
  TransferNewsItem,
  TransferOffer,
} from './types';

export type WorldPlayerSortField = 'ovr' | 'value' | 'age' | 'potential' | 'position' | 'name';
export type SortDirection = 'asc' | 'desc';

export interface WorldPlayerSearchFilters {
  query?: string;
  nationality?: string;
  position?: 'ALL' | Position;
  role?: string;
  leagueId?: 'ALL' | LeagueId;
  clubId?: string;
  minRating?: number;
  maxRating?: number;
  minAge?: number;
  maxAge?: number;
  minValue?: number;
  maxValue?: number;
  contractStatus?: 'ALL' | 'expiring' | 'mid' | 'long' | 'free-abroad';
  loanAvailability?: 'ALL' | 'loan-available' | 'not-loanable';
  onlyAvailable?: boolean;
  availability?: 'ALL' | TransferAvailabilityStatus | 'shortlist';
  sortBy?: WorldPlayerSortField;
  sortDir?: SortDirection;
  includeUserClub?: boolean;
}

export interface WorldPlayerSearchResult {
  id: string;
  player: Player;
  clubId?: string;
  clubName: string;
  clubShortName: string;
  leagueId?: LeagueId;
  leagueName: string;
  askingPrice: number;
  loanFee: number;
  buyOptionFee: number;
  availabilityStatus: TransferAvailabilityStatus;
  loanEligible: boolean;
  isShortlisted: boolean;
  isUserClub: boolean;
  isAbroadOrFree?: boolean;
  activeOfferId?: string;
  marketTargetId?: string;
}

const LEAGUE_HOME_NATIONS: Record<LeagueId, string> = {
  'premier-league': 'ENG',
  'la-liga': 'ESP',
  bundesliga: 'GER',
  'ligue-1': 'FRA',
  'liga-portugal': 'POR',
  'super-lig': 'TUR',
  'persian-gulf-pro-league': 'IRN',
  mls: 'USA',
};

const POSITION_SORT_ORDER: Record<Position, number> = {
  GK: 0,
  DEF: 1,
  MID: 2,
  FWD: 3,
};

export function getPlayerAvailabilityStatus(player: Player): TransferAvailabilityStatus {
  if (player.availabilityStatus) return player.availabilityStatus;
  if (player.transferRequested) return 'listed-by-request';
  if ((player.morale ?? 74) < 46) return 'unhappy';
  return 'not-for-sale';
}

export function isPlayerTransferOrLoanAvailable(status: TransferAvailabilityStatus): boolean {
  return status !== 'not-for-sale';
}

export function isPlayerLoanEligible(player: Player, status: TransferAvailabilityStatus, hasLoanTarget = false): boolean {
  if (player.loanInfo) return false;
  if (status === 'available-loan' || hasLoanTarget) return true;
  if (status === 'not-for-sale') return false;
  return player.age <= 25 && player.rating <= 84;
}

export function estimateClubAskingPrice(
  player: Player,
  sellerClub?: Club,
  sellerRep = 74
): number {
  if (player.askingPrice && player.askingPrice > 0) return player.askingPrice;
  const contractYears = player.contractYears ?? 3;
  const contractMult = contractYears <= 1 ? 0.78 : contractYears === 2 ? 0.94 : 1.08;
  const ageMult = player.age <= 22 ? 1.2 : player.age <= 27 ? 1.08 : player.age >= 32 ? 0.68 : 0.96;
  const status = getPlayerAvailabilityStatus(player);
  const statusMult =
    status === 'available-transfer' || status === 'listed-by-request'
      ? 0.88
      : status === 'wants-to-leave' || status === 'unhappy'
        ? 0.85
        : status === 'available-loan'
          ? 0.98
          : 1.16;
  const financeMult = sellerClub && sellerClub.budget < 12_000_000 ? 0.88 : 1.0;
  const repMult = 0.9 + (sellerRep / 100) * 0.22;
  const raw = player.value * contractMult * ageMult * statusMult * financeMult * repMult;
  return Math.max(400_000, Math.round(raw / 100_000) * 100_000);
}

const clubsSortedByBudgetCache = new WeakMap<Record<string, Club>, Club[]>();

function getClubsSortedByBudget(clubs: Record<string, Club>): Club[] {
  const cached = clubsSortedByBudgetCache.get(clubs);
  if (cached) return cached;
  const sorted = Object.values(clubs).sort((a, b) => b.budget - a.budget);
  clubsSortedByBudgetCache.set(clubs, sorted);
  return sorted;
}

function matchesContractFilter(
  player: Player,
  contractStatus: WorldPlayerSearchFilters['contractStatus'],
  isAbroadOrFree: boolean
): boolean {
  if (!contractStatus || contractStatus === 'ALL') return true;
  if (contractStatus === 'free-abroad') return isAbroadOrFree;
  if (isAbroadOrFree) return false;
  const yrs = player.contractYears ?? 3;
  if (contractStatus === 'expiring') return yrs <= 1;
  if (contractStatus === 'mid') return yrs >= 2 && yrs <= 3;
  if (contractStatus === 'long') return yrs >= 4;
  return true;
}

export function searchAllWorldPlayers(
  state: CareerState,
  filters: WorldPlayerSearchFilters = {},
  lang: AppLanguage = 'en'
): WorldPlayerSearchResult[] {
  const shortlist = new Set(state.shortlistPlayerIds ?? []);
  const q = (filters.query ?? '').trim().toLowerCase();
  const pos = filters.position ?? 'ALL';
  const roleFilter = filters.role && filters.role !== 'ALL' ? filters.role.toUpperCase() : null;
  const leagueFilter = filters.leagueId && filters.leagueId !== 'ALL' ? filters.leagueId : null;
  const nat = filters.nationality && filters.nationality !== 'ALL' ? filters.nationality.toUpperCase() : null;
  const clubFilter = filters.clubId && filters.clubId !== 'ALL' ? filters.clubId : null;
  const minR = filters.minRating ?? 0;
  const maxR = filters.maxRating ?? 99;
  const minAge = filters.minAge ?? 15;
  const maxAge = filters.maxAge ?? 50;
  const minValue = filters.minValue ?? 0;
  const maxValue = filters.maxValue ?? Number.MAX_SAFE_INTEGER;
  const contractStatus = filters.contractStatus ?? 'ALL';
  const loanAvailFilter = filters.loanAvailability ?? 'ALL';
  const availFilter = filters.availability ?? 'ALL';
  const onlyAvailable = Boolean(filters.onlyAvailable) && availFilter === 'ALL';

  const activeOfferByPlayerId = new Map<string, string>();
  for (const o of state.transferOffers ?? []) {
    if (o.direction === 'outgoing' && (o.status === 'pending' || o.status === 'countered')) {
      activeOfferByPlayerId.set(o.playerId, o.id);
    }
  }

  // Index scouted transferMarket entries by sellerClubId+name for seamless deduplication
  const marketByClubAndName = new Map<string, typeof state.transferMarket[number]>();
  for (const t of state.transferMarket) {
    if (t.sellerClubId) {
      marketByClubAndName.set(`${t.sellerClubId}::${t.player.name}`, t);
    }
  }

  const results: WorldPlayerSearchResult[] = [];
  const seenPlayerIds = new Set<string>();
  const matchedMarketIds = new Set<string>();
  const clubValues =
    clubFilter && state.clubs[clubFilter]
      ? [state.clubs[clubFilter]]
      : Object.values(state.clubs);

  for (const club of clubValues) {
    if (!filters.includeUserClub && club.id === state.userClubId) continue;
    if (clubFilter && club.id !== clubFilter) continue;
    if (leagueFilter && club.leagueId !== leagueFilter) continue;

    const leagueDef = getLeagueDef(club.leagueId);
    const sellerRep = state.clubReputations?.[club.id]?.overallRep ?? club.baseOvr;
    const clubNameLower = q ? club.name.toLowerCase() : '';
    const clubShortLower = q ? club.shortName.toLowerCase() : '';
    const leagueNameLower = q ? leagueDef.name.toLowerCase() : '';

    for (const p of club.squad) {
      seenPlayerIds.add(p.id);
      const marketMatch = marketByClubAndName.get(`${club.id}::${p.name}`);
      if (marketMatch) {
        matchedMarketIds.add(marketMatch.id);
      }

      if (p.rating < minR || p.rating > maxR) continue;
      if (p.age < minAge || p.age > maxAge) continue;
      if (p.value < minValue || p.value > maxValue) continue;
      if (pos !== 'ALL' && p.position !== pos) continue;
      if (roleFilter && p.role.toUpperCase() !== roleFilter) continue;
      if (
        nat &&
        p.nationality.toUpperCase() !== nat &&
        p.secondaryNationality?.toUpperCase() !== nat
      ) {
        continue;
      }
      if (!matchesContractFilter(p, contractStatus, false)) continue;

      const isShort = shortlist.has(p.id);
      if (availFilter === 'shortlist' && !isShort) continue;

      let status = getPlayerAvailabilityStatus(p);
      if (status === 'not-for-sale' && marketMatch) {
        status = marketMatch.loanAvailable ? 'available-loan' : 'available-transfer';
      }

      const loanEligible = isPlayerLoanEligible(p, status, Boolean(marketMatch?.loanAvailable));

      if (onlyAvailable) {
        if (p.loanInfo) continue;
        if (!isPlayerTransferOrLoanAvailable(status) && !marketMatch && !activeOfferByPlayerId.has(p.id)) {
          continue;
        }
      }

      if (availFilter !== 'ALL' && availFilter !== 'shortlist') {
        if (availFilter === 'available-loan') {
          if (status !== 'available-loan' && !loanEligible) continue;
        } else if (status !== availFilter) {
          continue;
        }
      }

      if (loanAvailFilter === 'loan-available' && !loanEligible) continue;
      if (loanAvailFilter === 'not-loanable' && loanEligible) continue;

      if (q) {
        const directMatch =
          p.name.toLowerCase().includes(q) ||
          clubNameLower.includes(q) ||
          clubShortLower.includes(q) ||
          leagueNameLower.includes(q) ||
          p.role.toLowerCase().includes(q) ||
          p.nationality.toLowerCase().includes(q);
        if (!directMatch && !getCountryName(p.nationality, lang).toLowerCase().includes(q)) {
          continue;
        }
      }

      const ask = marketMatch
        ? marketMatch.askingPrice
        : estimateClubAskingPrice(p, club, sellerRep);

      results.push({
        id: p.id,
        player: p,
        clubId: club.id,
        clubName: club.name,
        clubShortName: club.shortName,
        leagueId: club.leagueId,
        leagueName: leagueDef.name,
        askingPrice: ask,
        loanFee:
          marketMatch?.loanFee ??
          Math.max(300_000, Math.round((ask * 0.14) / 100_000) * 100_000),
        buyOptionFee:
          marketMatch?.buyOptionFee ?? Math.round((ask * 0.95) / 100_000) * 100_000,
        availabilityStatus: status,
        loanEligible,
        isShortlisted: isShort,
        isUserClub: club.id === state.userClubId,
        isAbroadOrFree: false,
        activeOfferId: activeOfferByPlayerId.get(p.id),
        marketTargetId: marketMatch?.id,
      });
    }
  }

  // Include free-agent / external market targets not already matched to club squads
  if (!clubFilter && !leagueFilter) {
    for (const t of state.transferMarket) {
      if (matchedMarketIds.has(t.id) || seenPlayerIds.has(t.player.id)) continue;
      if (t.sellerClubId && state.clubs[t.sellerClubId]) {
        // Club player wasn't matched by name (e.g. already sold/retired), skip orphan
        const stillInClub = state.clubs[t.sellerClubId].squad.some((sq) => sq.name === t.player.name);
        if (stillInClub) continue;
      }
      const p = t.player;
      if (p.rating < minR || p.rating > maxR) continue;
      if (p.age < minAge || p.age > maxAge) continue;
      if (p.value < minValue || p.value > maxValue) continue;
      if (pos !== 'ALL' && p.position !== pos) continue;
      if (roleFilter && p.role.toUpperCase() !== roleFilter) continue;
      if (
        nat &&
        p.nationality.toUpperCase() !== nat &&
        p.secondaryNationality?.toUpperCase() !== nat
      ) {
        continue;
      }
      if (!matchesContractFilter(p, contractStatus, !t.sellerClubId)) continue;

      const isShort = shortlist.has(p.id);
      if (availFilter === 'shortlist' && !isShort) continue;

      const status: TransferAvailabilityStatus = t.loanAvailable
        ? 'available-loan'
        : 'available-transfer';
      const loanEligible = Boolean(t.loanAvailable);

      if (availFilter !== 'ALL' && availFilter !== 'shortlist') {
        if (availFilter === 'available-loan' && !t.loanAvailable) continue;
        if (availFilter !== 'available-loan' && status !== availFilter) continue;
      }
      if (loanAvailFilter === 'loan-available' && !loanEligible) continue;
      if (loanAvailFilter === 'not-loanable' && loanEligible) continue;

      if (q) {
        const directMatch =
          p.name.toLowerCase().includes(q) ||
          t.sellerClubName.toLowerCase().includes(q) ||
          p.role.toLowerCase().includes(q) ||
          p.nationality.toLowerCase().includes(q);
        if (!directMatch && !getCountryName(p.nationality, lang).toLowerCase().includes(q)) {
          continue;
        }
      }

      results.push({
        id: p.id,
        player: p,
        clubId: t.sellerClubId,
        clubName: t.sellerClubName,
        clubShortName: t.sellerClubName.slice(0, 6).toUpperCase(),
        leagueName: 'Global Pool',
        askingPrice: t.askingPrice,
        loanFee: t.loanFee ?? Math.round((t.askingPrice * 0.14) / 100_000) * 100_000,
        buyOptionFee: t.buyOptionFee ?? Math.round((t.askingPrice * 0.95) / 100_000) * 100_000,
        availabilityStatus: status,
        loanEligible,
        isShortlisted: isShort,
        isUserClub: false,
        isAbroadOrFree: !t.sellerClubId,
        activeOfferId: activeOfferByPlayerId.get(p.id),
        marketTargetId: t.id,
      });
    }

    for (const p of state.abroadPlayers ?? []) {
      if (seenPlayerIds.has(p.id)) continue;
      seenPlayerIds.add(p.id);
      if (p.rating < minR || p.rating > maxR) continue;
      if (p.age < minAge || p.age > maxAge) continue;
      if (p.value < minValue || p.value > maxValue) continue;
      if (pos !== 'ALL' && p.position !== pos) continue;
      if (roleFilter && p.role.toUpperCase() !== roleFilter) continue;
      if (
        nat &&
        p.nationality.toUpperCase() !== nat &&
        p.secondaryNationality?.toUpperCase() !== nat
      ) {
        continue;
      }
      if (!matchesContractFilter(p, contractStatus, true)) continue;

      const isShort = shortlist.has(p.id);
      if (availFilter === 'shortlist' && !isShort) continue;
      if (availFilter !== 'ALL' && availFilter !== 'shortlist' && availFilter !== 'available-transfer') {
        continue;
      }
      if (loanAvailFilter === 'loan-available') continue;

      if (q) {
        const directMatch =
          p.name.toLowerCase().includes(q) ||
          p.role.toLowerCase().includes(q) ||
          p.nationality.toLowerCase().includes(q);
        if (!directMatch && !getCountryName(p.nationality, lang).toLowerCase().includes(q)) {
          continue;
        }
      }

      const ask = estimateClubAskingPrice(p, undefined, 75);
      results.push({
        id: p.id,
        player: p,
        clubName: 'Abroad / Free Agent Pool',
        clubShortName: 'FREE',
        leagueName: 'Global Pool',
        askingPrice: ask,
        loanFee: Math.max(300_000, Math.round((ask * 0.14) / 100_000) * 100_000),
        buyOptionFee: Math.round((ask * 0.95) / 100_000) * 100_000,
        availabilityStatus: 'available-transfer',
        loanEligible: false,
        isShortlisted: isShort,
        isUserClub: false,
        isAbroadOrFree: true,
        activeOfferId: activeOfferByPlayerId.get(p.id),
      });
    }
  }

  const sortBy = filters.sortBy ?? 'ovr';
  const sortDir = filters.sortDir ?? (sortBy === 'name' || sortBy === 'position' ? 'asc' : 'desc');
  const dirMult = sortDir === 'asc' ? 1 : -1;

  results.sort((a, b) => {
    // Keep shortlist priority only when using default sort without explicit sort override
    if (!filters.sortBy && a.isShortlisted !== b.isShortlisted) {
      return a.isShortlisted ? -1 : 1;
    }

    let cmp = 0;
    switch (sortBy) {
      case 'value':
        cmp = a.player.value - b.player.value;
        break;
      case 'age':
        cmp = a.player.age - b.player.age;
        break;
      case 'potential': {
        const potA = a.player.potential ?? a.player.rating;
        const potB = b.player.potential ?? b.player.rating;
        cmp = potA - potB;
        break;
      }
      case 'position':
        cmp = POSITION_SORT_ORDER[a.player.position] - POSITION_SORT_ORDER[b.player.position];
        if (cmp === 0) cmp = a.player.role.localeCompare(b.player.role);
        break;
      case 'name':
        cmp = a.player.name.localeCompare(b.player.name);
        break;
      case 'ovr':
      default:
        cmp = a.player.rating - b.player.rating;
        break;
    }

    if (cmp !== 0) return cmp * dirMult;
    if (b.player.rating !== a.player.rating) return b.player.rating - a.player.rating;
    return a.askingPrice - b.askingPrice;
  });

  return results;
}

export function getInterestedClubsForPlayer(
  state: CareerState,
  player: Player
): Club[] {
  const status = getPlayerAvailabilityStatus(player);
  if (status === 'not-for-sale' && !player.transferRequested) return [];
  const ask = estimateClubAskingPrice(player, state.clubs[state.userClubId]);
  const sortedClubs = getClubsSortedByBudget(state.clubs);
  const matches: Club[] = [];
  const minBudget = status === 'available-loan' ? ask * 0.12 : ask * 0.85;

  for (let i = 0; i < sortedClubs.length; i++) {
    const c = sortedClubs[i];
    if (c.budget < minBudget) break; // Sorted descending by budget
    if (c.id === state.userClubId) continue;
    if (c.squad.length >= 27) continue;
    if (player.rating < c.baseOvr - 5 || player.rating > c.baseOvr + 9) continue;
    matches.push(c);
    if (matches.length >= 4) break;
  }
  return matches;
}

export function setUserPlayerAvailability(
  state: CareerState,
  playerId: string,
  status: TransferAvailabilityStatus,
  askingPrice?: number
): { state: CareerState; error?: string } {
  const userClub = state.clubs[state.userClubId];
  if (!userClub) return { state, error: 'Club not found.' };
  const idx = userClub.squad.findIndex((p) => p.id === playerId);
  if (idx === -1) return { state, error: 'Player not found in squad.' };

  const player = userClub.squad[idx];
  const resolvedAsking =
    status === 'not-for-sale'
      ? undefined
      : Math.max(300_000, Math.round((askingPrice ?? estimateClubAskingPrice(player, userClub)) / 100_000) * 100_000);

  const nextSquad = userClub.squad.map((p) =>
    p.id === playerId
      ? {
          ...p,
          availabilityStatus: status,
          askingPrice: resolvedAsking,
        }
      : p
  );

  return {
    state: {
      ...state,
      clubs: {
        ...state.clubs,
        [userClub.id]: {
          ...userClub,
          squad: nextSquad,
        },
      },
    },
  };
}

export function toggleShortlistPlayer(state: CareerState, playerId: string): CareerState {
  const current = state.shortlistPlayerIds ?? [];
  const exists = current.includes(playerId);
  return {
    ...state,
    shortlistPlayerIds: exists
      ? current.filter((id) => id !== playerId)
      : [playerId, ...current],
  };
}

function findPlayerAndClub(
  state: CareerState,
  playerId: string
): { player?: Player; club?: Club; marketTargetId?: string } {
  for (const club of Object.values(state.clubs)) {
    const found = club.squad.find((p) => p.id === playerId);
    if (found) return { player: found, club };
  }
  const mkt = state.transferMarket.find((t) => t.player.id === playerId);
  if (mkt) {
    return {
      player: mkt.player,
      club: mkt.sellerClubId ? state.clubs[mkt.sellerClubId] : undefined,
      marketTargetId: mkt.id,
    };
  }
  const abroad = (state.abroadPlayers ?? []).find((p) => p.id === playerId);
  if (abroad) {
    return { player: abroad };
  }
  return {};
}

function finalizePermanentOrLoanTransfer(
  state: CareerState,
  offer: TransferOffer
): CareerState {
  let nextClubs = { ...state.clubs };
  const userClub = nextClubs[state.userClubId];
  if (!userClub) return state;

  const isUserBuying = offer.toClubId === userClub.id;
  const buyerClub = nextClubs[offer.toClubId];
  const sellerClub = nextClubs[offer.fromClubId];
  const foundSource = findPlayerAndClub(state, offer.playerId);
  const sourcePlayer = foundSource.player;
  if (!sourcePlayer) return state;

  let nextLoans = [...(state.activeLoans ?? [])];
  const nextNotifications = [...(state.notifications ?? [])];
  const financesToAdd: FinanceRecord[] = [];
  let nextMarket = [...state.transferMarket];
  let nextFans = state.fans;

  const retiredNumsBuyer = state.retiredNumbers?.[offer.toClubId] ?? [];

  if (offer.dealType === 'permanent') {
    const netBuyerCash = offer.fee;
    let exchangePlayer: Player | undefined;
    if (offer.exchangePlayerId && buyerClub) {
      exchangePlayer = buyerClub.squad.find((p) => p.id === offer.exchangePlayerId);
    }

    if (buyerClub) {
      const srcNorm = sourcePlayer.name.trim().toLowerCase();
      const filteredBuyerSquad = buyerClub.squad.filter(
        (p) =>
          (!exchangePlayer || p.id !== exchangePlayer.id) &&
          p.id !== sourcePlayer.id &&
          !(p.name.trim().toLowerCase() === srcNorm && p.position === sourcePlayer.position)
      );
      const assignedNo = assignAvailableShirtNumber(
        filteredBuyerSquad.map((p) => p.shirtNumber),
        retiredNumsBuyer,
        sourcePlayer.position
      );
      const arrived: Player = ensurePlayerCondition({
        ...sourcePlayer,
        wage: offer.proposedWage || sourcePlayer.wage,
        contractYears: offer.contractYears || 4,
        monthsAtClub: 0,
        shirtNumber: assignedNo,
        morale: 85,
        fatigue: 15,
        sharpness: 84,
        transferRequested: false,
        availabilityStatus: 'not-for-sale',
        askingPrice: undefined,
      });

      const currentDps = buyerClub.mlsDesignatedPlayerIds ?? [];
      const shouldAddDp =
        buyerClub.leagueId === 'mls' &&
        (Boolean(offer.registerAsMlsDp) || arrived.wage > 75_000) &&
        !currentDps.includes(arrived.id) &&
        currentDps.length < 3;

      const updatedBuyer: Club = {
        ...buyerClub,
        budget: buyerClub.budget - netBuyerCash,
        squad: [...filteredBuyerSquad, arrived],
        mlsDesignatedPlayerIds: shouldAddDp ? [...currentDps, arrived.id] : buyerClub.mlsDesignatedPlayerIds,
      };
      nextClubs[buyerClub.id] = updatedBuyer;
    }

    if (sellerClub) {
      let remainingSellerSquad = sellerClub.squad.filter((p) => p.id !== sourcePlayer.id);
      if (exchangePlayer) {
        const sellerRetired = state.retiredNumbers?.[sellerClub.id] ?? [];
        const exNo = assignAvailableShirtNumber(
          remainingSellerSquad.map((p) => p.shirtNumber),
          sellerRetired,
          exchangePlayer.position
        );
        remainingSellerSquad = [
          ...remainingSellerSquad,
          ensurePlayerCondition({
            ...exchangePlayer,
            monthsAtClub: 0,
            shirtNumber: exNo,
            morale: 78,
            transferRequested: false,
            availabilityStatus: 'not-for-sale',
            askingPrice: undefined,
          }),
        ];
      }
      const needsRepick =
        sellerClub.squad.findIndex((p) => p.id === sourcePlayer.id) < 11;
      const baseSeller: Club = {
        ...sellerClub,
        budget: sellerClub.budget + netBuyerCash,
        squad: needsRepick ? autoPickLineup(remainingSellerSquad, sellerClub.formation) : remainingSellerSquad,
      };
      nextClubs[sellerClub.id] = applyDepartureMoraleImpact(
        baseSeller,
        sourcePlayer.id,
        sellerClub.id === userClub.id ? state.dressingRoom : undefined
      ).club;
    }
  } else {
    // Loan deal
    if (buyerClub) {
      const duration = Math.max(1, Math.min(3, offer.contractYears || 1));
      const md = Math.min(18, state.matchday);
      const built = buildLoanAgreement({
        player: sourcePlayer,
        fromClubId: offer.fromClubId,
        fromClubName: offer.fromClubName,
        toClub: buyerClub,
        userClubId: userClub.id,
        season: state.season,
        matchday: md,
        durationSeasons: duration,
        loanFee: offer.fee,
        buyOptionFee: offer.buyOptionFee,
        weeklyWage: offer.proposedWage || sourcePlayer.wage,
        retiredNumbers: retiredNumsBuyer,
      });

      nextClubs[buyerClub.id] = {
        ...buyerClub,
        budget: buyerClub.budget - offer.fee,
        squad: [...buyerClub.squad.filter((p) => p.id !== sourcePlayer.id), built.loanedPlayer],
      };

      if (sellerClub) {
        const remaining = sellerClub.squad.filter((p) => p.id !== sourcePlayer.id);
        const wasStarter = sellerClub.squad.findIndex((p) => p.id === sourcePlayer.id) < 11;
        nextClubs[sellerClub.id] = {
          ...sellerClub,
          budget: sellerClub.budget + offer.fee,
          squad: wasStarter ? autoPickLineup(remaining, sellerClub.formation) : remaining,
        };
      }

      nextLoans = [built.deal, ...nextLoans];
      if (offer.toClubId === userClub.id || offer.fromClubId === userClub.id) {
        nextNotifications.unshift({
          id: `notif-loan-deal-${built.deal.id}`,
          category: 'loan',
          title: isUserBuying
            ? `Loaned In: ${sourcePlayer.name}`
            : `Loaned Out: ${sourcePlayer.name}`,
          titleFa: isUserBuying
            ? `جذب قرضی: ${sourcePlayer.name}`
            : `ارسال قرضی: ${sourcePlayer.name}`,
          body: isUserBuying
            ? `${sourcePlayer.name} joined ${buyerClub.name} on a ${duration}-season loan from ${offer.fromClubName}.`
            : `${sourcePlayer.name} moved on a ${duration}-season loan to ${buyerClub.name} and will return at the end of Season ${built.deal.endSeason}.`,
          bodyFa: isUserBuying
            ? `${sourcePlayer.name} به صورت قرضی (${duration} فصل) از ${offer.fromClubName} به ${buyerClub.name} پیوست.`
            : `${sourcePlayer.name} به صورت قرضی (${duration} فصل) به ${buyerClub.name} رفت و پایان فصل ${built.deal.endSeason} بازمی‌گردد.`,
          season: state.season,
          matchday: md,
          read: false,
          actionTab: 'transfers',
          relatedId: built.deal.id,
        });
      }
    }
  }

  if (foundSource.marketTargetId) {
    nextMarket = nextMarket.filter((t) => t.id !== foundSource.marketTargetId);
  }

  if (isUserBuying) {
    financesToAdd.push({
      id: `fin-tr-in-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      matchday: Math.min(18, state.matchday),
      season: state.season,
      category: 'Transfer In',
      description:
        offer.dealType === 'loan'
          ? `Loaned in ${offer.playerName} from ${offer.fromClubName}`
          : `Signed ${offer.playerName}${offer.exchangePlayerName ? ` (+ ${offer.exchangePlayerName})` : ''} from ${offer.fromClubName}`,
      amount: -offer.fee,
    });
    if (nextFans && nextFans[userClub.id] && offer.playerRating >= userClub.baseOvr) {
      nextFans = {
        ...nextFans,
        [userClub.id]: applyFanActionReaction(
          nextFans[userClub.id],
          5,
          `Fans thrilled with signing ${offer.playerName}!`,
          `هواداران از خرید ${offer.playerName} بسیار خوشحال شدند!`,
          state.season,
          Math.min(18, state.matchday)
        ),
      };
    }
  } else if (offer.fromClubId === userClub.id) {
    financesToAdd.push({
      id: `fin-tr-out-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      matchday: Math.min(18, state.matchday),
      season: state.season,
      category: 'Transfer Out',
      description:
        offer.dealType === 'loan'
          ? `Loaned out ${offer.playerName} to ${offer.toClubName}`
          : `Sold ${offer.playerName} to ${offer.toClubName}`,
      amount: offer.fee,
    });
  }

  const newsItem: TransferNewsItem = {
    id: `news-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    season: state.season,
    matchday: Math.min(18, state.matchday),
    playerName: offer.playerName,
    rating: offer.playerRating,
    position: offer.playerPosition,
    fromClubName: offer.fromClubName,
    toClubName: offer.toClubName,
    fee: offer.fee,
    type: offer.dealType,
  };

  const updatedUserClub = nextClubs[state.userClubId];
  const resolvedRequests = (state.playerTransferRequests ?? []).map((req) =>
    req.playerId === offer.playerId && req.status === 'pending'
      ? { ...req, status: 'accepted-listed' as const }
      : req
  );

  const nextAbroadPlayers =
    offer.dealType === 'permanent'
      ? (state.abroadPlayers ?? []).filter((p) => p.id !== offer.playerId)
      : state.abroadPlayers;

  let finalizedState: CareerState = {
    ...state,
    clubs: nextClubs,
    transferMarket: nextMarket,
    abroadPlayers: nextAbroadPlayers,
    activeLoans: nextLoans,
    finances: [...financesToAdd, ...state.finances],
    transferNews: [newsItem, ...(state.transferNews ?? [])].slice(0, 24),
    fans: nextFans,
    dressingRoom: updatedUserClub
      ? buildDressingRoom(updatedUserClub, state.dressingRoom)
      : state.dressingRoom,
    playerTransferRequests: resolvedRequests,
    notifications: nextNotifications.slice(0, 50),
  };

  if (offer.dealType === 'permanent' && (offer.fee >= 12_000_000 || offer.playerRating >= 81)) {
    if (buyerClub && finalizedState.stockMarket?.stocks?.[buyerClub.id]) {
      finalizedState = recalculateStockMarketPrices(finalizedState, 'event', {
        focusClubId: buyerClub.id,
        eventBoost: 0.035,
        reasonEn: `Marquee Signing: ${offer.playerName} Joined ${buyerClub.shortName}`,
        reasonFa: `جذب ستاره بزرگ ${offer.playerName} اعتماد سهامداران را افزایش داد`,
      });
    }
    if (sellerClub && finalizedState.stockMarket?.stocks?.[sellerClub.id] && offer.fee >= 22_000_000) {
      finalizedState = recalculateStockMarketPrices(finalizedState, 'event', {
        focusClubId: sellerClub.id,
        eventBoost: 0.025,
        reasonEn: `Major Sale Profit: €${(offer.fee / 1_000_000).toFixed(1)}M for ${offer.playerName}`,
        reasonFa: `درآمدزایی قابل توجه از فروش ${offer.playerName}`,
      });
    }
  }

  return finalizedState;
}

export interface SubmitOutgoingOfferParams {
  playerId: string;
  dealType: 'permanent' | 'loan';
  fee: number;
  proposedWage: number;
  contractYears: number;
  loanDurationSeasons?: number;
  buyOptionFee?: number;
  exchangePlayerId?: string;
  registerAsMlsDp?: boolean;
}

export function submitOutgoingTransferOffer(
  state: CareerState,
  params: SubmitOutgoingOfferParams
): { state: CareerState; offer?: TransferOffer; error?: string } {
  const userClub = state.clubs[state.userClubId];
  if (!userClub) return { state, error: 'Club not found.' };

  const existingOffers = state.transferOffers ?? [];
  const duplicate = existingOffers.find(
    (o) =>
      o.direction === 'outgoing' &&
      o.playerId === params.playerId &&
      (o.status === 'pending' || o.status === 'countered')
  );
  if (duplicate) {
    return {
      state,
      error: 'An active transfer negotiation for this player is already open.',
    };
  }

  const found = findPlayerAndClub(state, params.playerId);
  if (!found.player) return { state, error: 'Target player not found.' };
  if (found.club?.id === userClub.id) {
    return { state, error: 'You cannot bid for your own squad player.' };
  }
  if (
    found.player.loanInfo ||
    (state.activeLoans ?? []).some((l) => (l.playerId ?? l.player.id) === found.player!.id)
  ) {
    return { state, error: 'This player is currently on an active loan and cannot be transferred.' };
  }

  const exchangePlayer = params.exchangePlayerId
    ? userClub.squad.find((p) => p.id === params.exchangePlayerId)
    : undefined;
  if (exchangePlayer && userClub.squad.length <= 16) {
    return { state, error: 'Squad minimum 16 players required before offering player exchange.' };
  }
  if (!exchangePlayer && userClub.squad.length >= 28) {
    return { state, error: 'Squad limit reached (28 players max). Include a player exchange or sell first.' };
  }
  if (params.fee > userClub.budget) {
    return { state, error: 'Insufficient transfer budget for the offered fee.' };
  }

  const mlsCheck = checkMlsIncomingSigningCompliance(
    userClub,
    found.player,
    params.proposedWage,
    exchangePlayer,
    Boolean(params.registerAsMlsDp)
  );
  if (!mlsCheck.ok) {
    return { state, error: mlsCheck.errorEn };
  }

  const sellerClub = found.club;
  const sellerRep = sellerClub
    ? state.clubReputations?.[sellerClub.id]?.overallRep ?? sellerClub.baseOvr
    : 74;
  const askingPrice = estimateClubAskingPrice(found.player, sellerClub, sellerRep);
  const loanAsk = Math.max(300_000, Math.round((askingPrice * 0.14) / 100_000) * 100_000);
  const exchangeValue = exchangePlayer
    ? Math.round(calculatePlayerValue(exchangePlayer.rating, exchangePlayer.age) * 0.9)
    : 0;

  const effectiveOfferValue =
    params.dealType === 'loan' ? params.fee : params.fee + exchangeValue;
  const requiredThreshold =
    params.dealType === 'loan'
      ? loanAsk * 0.95
      : askingPrice * 0.96;

  const sellerName = sellerClub?.name ?? 'International Scout Pool';
  const sellerId = sellerClub?.id ?? 'external-pool';
  const md = Math.min(18, state.matchday);

  const initialRound: NegotiationHistoryEntry = {
    round: 1,
    actor: 'user',
    fee: params.fee,
    weeklyWage: params.proposedWage,
    buyOptionFee: params.buyOptionFee,
    exchangePlayerName: exchangePlayer?.name,
    note:
      params.dealType === 'loan'
        ? `Submitted loan offer (€${(params.fee / 1_000_000).toFixed(1)}M fee)`
        : `Submitted €${(params.fee / 1_000_000).toFixed(1)}M offer${exchangePlayer ? ` + ${exchangePlayer.name}` : ''}`,
    noteFa:
      params.dealType === 'loan'
        ? `ارسال پیشنهاد قرضی (${(params.fee / 1_000_000).toFixed(1)} میلیون یورو)`
        : `ارسال پیشنهاد ${(params.fee / 1_000_000).toFixed(1)} میلیون یورو${exchangePlayer ? ` + ${exchangePlayer.name}` : ''}`,
    matchday: md,
    season: state.season,
  };

  let status: TransferOffer['status'];
  let counterFee: number | undefined;
  let counterBuyOptionFee: number | undefined;
  let summaryNote: string;
  let summaryNoteFa: string;
  const history = [initialRound];

  const userRep = state.clubReputations?.[userClub.id]?.overallRep ?? userClub.baseOvr;
  const playerWantsTopRep = found.player.rating >= userRep + 11 && params.proposedWage < found.player.wage * 1.35;

  if (sellerClub && sellerClub.squad.length <= 16 && !exchangePlayer && params.dealType === 'permanent') {
    status = 'rejected';
    summaryNote = `${sellerName} rejected — squad depth is too thin to sell without a player exchange.`;
    summaryNoteFa = `${sellerName} به دلیل کمبود بازیکن، فروش بدون معاوضه را رد کرد.`;
  } else if (effectiveOfferValue < requiredThreshold * 0.62) {
    status = 'rejected';
    summaryNote = `${sellerName} flatly rejected the offer as far below valuation (€${(askingPrice / 1_000_000).toFixed(1)}M).`;
    summaryNoteFa = `${sellerName} پیشنهاد را به دلیل فاصله زیاد با ارزش بازیکن رد کرد.`;
  } else if (effectiveOfferValue >= requiredThreshold && !playerWantsTopRep) {
    status = 'accepted';
    summaryNote = `${sellerName} accepted! ${found.player.name} joins ${userClub.shortName}.`;
    summaryNoteFa = `${sellerName} موافقت کرد! ${found.player.name} به ${userClub.shortName} پیوست.`;
  } else {
    status = 'countered';
    if (params.dealType === 'loan') {
      counterFee = Math.max(params.fee + 200_000, Math.round((loanAsk * 1.08) / 100_000) * 100_000);
      counterBuyOptionFee = Math.round((askingPrice * 1.02) / 100_000) * 100_000;
      summaryNote = `${sellerName} countered: €${(counterFee / 1_000_000).toFixed(1)}M loan fee + €${(counterBuyOptionFee / 1_000_000).toFixed(1)}M buy clause.`;
      summaryNoteFa = `${sellerName} پیشنهاد متقابل داد: ${(counterFee / 1_000_000).toFixed(1)}M قرضی + ${(counterBuyOptionFee / 1_000_000).toFixed(1)}M بند خرید.`;
    } else {
      const targetNet = Math.max(params.fee + 400_000, Math.round((askingPrice - exchangeValue * 0.92) / 100_000) * 100_000);
      counterFee = Math.max(500_000, targetNet);
      summaryNote = playerWantsTopRep
        ? `${sellerName} & player's agent demand €${(counterFee / 1_000_000).toFixed(1)}M fee and higher wages.`
        : `${sellerName} countered with an asking fee of €${(counterFee / 1_000_000).toFixed(1)}M.`;
      summaryNoteFa = `${sellerName} درخواست متقابل ${(counterFee / 1_000_000).toFixed(1)} میلیون یورو ارائه داد.`;
    }
    history.push({
      round: 2,
      actor: 'ai',
      fee: counterFee,
      weeklyWage: playerWantsTopRep ? Math.round((found.player.wage * 1.35) / 1_000) * 1_000 : params.proposedWage,
      buyOptionFee: counterBuyOptionFee,
      note: summaryNote,
      noteFa: summaryNoteFa,
      matchday: md,
      season: state.season,
    });
  }

  const offer: TransferOffer = {
    id: `tro-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    direction: 'outgoing',
    dealType: params.dealType,
    status,
    playerId: found.player.id,
    playerName: found.player.name,
    playerPosition: found.player.position,
    playerRating: found.player.rating,
    playerAge: found.player.age,
    playerNationality: found.player.nationality,
    fromClubId: sellerId,
    fromClubName: sellerName,
    toClubId: userClub.id,
    toClubName: userClub.name,
    fee: params.fee,
    proposedWage: params.proposedWage,
    contractYears:
      params.dealType === 'loan'
        ? Math.max(1, Math.min(3, (params.loanDurationSeasons ?? params.contractYears) || 1))
        : params.contractYears,
    buyOptionFee: params.buyOptionFee,
    exchangePlayerId: exchangePlayer?.id,
    exchangePlayerName: exchangePlayer?.name,
    exchangePlayerRating: exchangePlayer?.rating,
    registerAsMlsDp: Boolean(params.registerAsMlsDp),
    counterFee,
    counterBuyOptionFee,
    counterWage: playerWantsTopRep ? Math.round((found.player.wage * 1.35) / 1_000) * 1_000 : undefined,
    createdSeason: state.season,
    createdMatchday: md,
    expiresMatchday: md + 3,
    resolvedMatchday: status === 'accepted' || status === 'rejected' ? md : undefined,
    summaryNote,
    summaryNoteFa,
    history,
  };

  let nextState: CareerState = {
    ...state,
    transferOffers: [offer, ...existingOffers].slice(0, 40),
    transferHistoryLog:
      status === 'accepted' || status === 'rejected'
        ? [offer, ...(state.transferHistoryLog ?? [])].slice(0, 50)
        : state.transferHistoryLog ?? [],
  };

  if (status === 'accepted') {
    nextState = finalizePermanentOrLoanTransfer(nextState, offer);
  }

  return { state: nextState, offer };
}

export function respondToOutgoingCounteroffer(
  state: CareerState,
  offerId: string,
  action: 'accept-counter' | 'counter' | 'withdraw',
  newFee?: number,
  newBuyOptionFee?: number
): { state: CareerState; offer?: TransferOffer; error?: string } {
  const offers = state.transferOffers ?? [];
  const existing = offers.find((o) => o.id === offerId && o.direction === 'outgoing');
  if (!existing) return { state, error: 'Offer not found.' };
  const userClub = state.clubs[state.userClubId];
  if (!userClub) return { state, error: 'Club not found.' };

  const md = Math.min(18, state.matchday);

  if (action === 'withdraw') {
    const updated: TransferOffer = {
      ...existing,
      status: 'rejected',
      resolvedMatchday: md,
      summaryNote: 'Negotiations withdrawn by manager.',
      summaryNoteFa: 'مذاکره توسط سرمربی لغو شد.',
    };
    return {
      offer: updated,
      state: {
        ...state,
        transferOffers: offers.map((o) => (o.id === offerId ? updated : o)),
        transferHistoryLog: [updated, ...(state.transferHistoryLog ?? [])].slice(0, 50),
      },
    };
  }

  if (action === 'accept-counter') {
    const finalFee = existing.counterFee ?? existing.fee;
    if (userClub.budget < finalFee) {
      return { state, error: 'Insufficient transfer budget to accept counteroffer.' };
    }
    const foundTarget = findPlayerAndClub(state, existing.playerId);
    if (foundTarget?.player && userClub.leagueId === 'mls') {
      const mlsCheck = checkMlsIncomingSigningCompliance(
        userClub,
        foundTarget.player,
        existing.counterWage ?? existing.proposedWage,
        existing.exchangePlayerId
          ? userClub.squad.find((p) => p.id === existing.exchangePlayerId)
          : undefined,
        Boolean(existing.registerAsMlsDp)
      );
      if (!mlsCheck.ok) {
        return { state, error: mlsCheck.errorEn };
      }
    }
    const finalOffer: TransferOffer = {
      ...existing,
      fee: finalFee,
      proposedWage: existing.counterWage ?? existing.proposedWage,
      buyOptionFee: existing.counterBuyOptionFee ?? existing.buyOptionFee,
      status: 'accepted',
      resolvedMatchday: md,
      summaryNote: `Agreed terms at €${(finalFee / 1_000_000).toFixed(1)}M.`,
      summaryNoteFa: `توافق نهایی با مبلغ ${(finalFee / 1_000_000).toFixed(1)} میلیون یورو انجام شد.`,
      history: [
        ...existing.history,
        {
          round: existing.history.length + 1,
          actor: 'user',
          fee: finalFee,
          buyOptionFee: existing.counterBuyOptionFee ?? existing.buyOptionFee,
          note: `Accepted counteroffer (€${(finalFee / 1_000_000).toFixed(1)}M)`,
          noteFa: `پذیرش پیشنهاد متقابل (${(finalFee / 1_000_000).toFixed(1)}M)`,
          matchday: md,
          season: state.season,
        },
      ],
    };
    const nextState = finalizePermanentOrLoanTransfer(
      {
        ...state,
        transferOffers: offers.map((o) => (o.id === offerId ? finalOffer : o)),
        transferHistoryLog: [finalOffer, ...(state.transferHistoryLog ?? [])].slice(0, 50),
      },
      finalOffer
    );
    return { state: nextState, offer: finalOffer };
  }

  // User counters back
  const proposedFee = Math.max(300_000, newFee ?? existing.fee);
  if (userClub.budget < proposedFee) {
    return { state, error: 'Insufficient transfer budget for this counteroffer.' };
  }
  const targetCounter = existing.counterFee ?? existing.fee;
  const accepted = proposedFee >= targetCounter * 0.92;
  const walkedAway = existing.history.length >= 4 && !accepted;

  const userEntry: NegotiationHistoryEntry = {
    round: existing.history.length + 1,
    actor: 'user',
    fee: proposedFee,
    buyOptionFee: newBuyOptionFee ?? existing.buyOptionFee,
    note: `Countered at €${(proposedFee / 1_000_000).toFixed(1)}M`,
    noteFa: `پیشنهاد جدید ${(proposedFee / 1_000_000).toFixed(1)} میلیون یورو`,
    matchday: md,
    season: state.season,
  };

  if (accepted) {
    const foundTarget = findPlayerAndClub(state, existing.playerId);
    if (foundTarget?.player && userClub.leagueId === 'mls') {
      const mlsCheck = checkMlsIncomingSigningCompliance(
        userClub,
        foundTarget.player,
        existing.proposedWage,
        existing.exchangePlayerId
          ? userClub.squad.find((p) => p.id === existing.exchangePlayerId)
          : undefined,
        Boolean(existing.registerAsMlsDp)
      );
      if (!mlsCheck.ok) {
        return { state, error: mlsCheck.errorEn };
      }
    }
    const finalOffer: TransferOffer = {
      ...existing,
      fee: proposedFee,
      buyOptionFee: newBuyOptionFee ?? existing.buyOptionFee,
      status: 'accepted',
      resolvedMatchday: md,
      summaryNote: `${existing.fromClubName} accepted revised bid of €${(proposedFee / 1_000_000).toFixed(1)}M!`,
      summaryNoteFa: `${existing.fromClubName} با مبلغ جدید ${(proposedFee / 1_000_000).toFixed(1)} میلیون یورو موافقت کرد!`,
      history: [...existing.history, userEntry],
    };
    const nextState = finalizePermanentOrLoanTransfer(
      {
        ...state,
        transferOffers: offers.map((o) => (o.id === offerId ? finalOffer : o)),
        transferHistoryLog: [finalOffer, ...(state.transferHistoryLog ?? [])].slice(0, 50),
      },
      finalOffer
    );
    return { state: nextState, offer: finalOffer };
  }

  if (walkedAway) {
    const failed: TransferOffer = {
      ...existing,
      fee: proposedFee,
      status: 'rejected',
      resolvedMatchday: md,
      summaryNote: `${existing.fromClubName} ended negotiations after failing to agree a fee.`,
      summaryNoteFa: `${existing.fromClubName} مذاکره را به دلیل عدم توافق مالی متوقف کرد.`,
      history: [...existing.history, userEntry],
    };
    return {
      offer: failed,
      state: {
        ...state,
        transferOffers: offers.map((o) => (o.id === offerId ? failed : o)),
        transferHistoryLog: [failed, ...(state.transferHistoryLog ?? [])].slice(0, 50),
      },
    };
  }

  const revisedAsk = Math.round(((targetCounter + proposedFee) / 2 + 200_000) / 100_000) * 100_000;
  const countered: TransferOffer = {
    ...existing,
    fee: proposedFee,
    counterFee: revisedAsk,
    status: 'countered',
    summaryNote: `${existing.fromClubName} lowered their demand to €${(revisedAsk / 1_000_000).toFixed(1)}M.`,
    summaryNoteFa: `${existing.fromClubName} قیمت درخواستی را به ${(revisedAsk / 1_000_000).toFixed(1)} میلیون یورو کاهش داد.`,
    history: [
      ...existing.history,
      userEntry,
      {
        round: existing.history.length + 2,
        actor: 'ai',
        fee: revisedAsk,
        note: `Revised demand: €${(revisedAsk / 1_000_000).toFixed(1)}M`,
        noteFa: `قیمت اصلاح‌شده: ${(revisedAsk / 1_000_000).toFixed(1)} میلیون یورو`,
        matchday: md,
        season: state.season,
      },
    ],
  };
  return {
    offer: countered,
    state: {
      ...state,
      transferOffers: offers.map((o) => (o.id === offerId ? countered : o)),
    },
  };
}

export function respondToIncomingOffer(
  state: CareerState,
  offerId: string,
  action: 'accept' | 'reject' | 'counter',
  counterFee?: number,
  counterBuyOptionFee?: number
): { state: CareerState; offer?: TransferOffer; error?: string } {
  const offers = state.transferOffers ?? [];
  const existing = offers.find((o) => o.id === offerId && o.direction === 'incoming');
  if (!existing) return { state, error: 'Incoming offer not found.' };
  const userClub = state.clubs[state.userClubId];
  if (!userClub) return { state, error: 'Club not found.' };
  if (userClub.squad.length <= 16 && action === 'accept') {
    return { state, error: 'Cannot complete transfer: minimum squad size of 16 players required.' };
  }

  const md = Math.min(18, state.matchday);

  if (action === 'accept') {
    const finalFee = existing.counterFee ?? existing.fee;
    const acceptedOffer: TransferOffer = {
      ...existing,
      fee: finalFee,
      buyOptionFee: existing.counterBuyOptionFee ?? existing.buyOptionFee,
      status: 'accepted',
      resolvedMatchday: md,
      summaryNote: `Accepted ${existing.toClubName}'s ${existing.dealType} offer for ${existing.playerName}.`,
      summaryNoteFa: `پیشنهاد ${existing.toClubName} برای ${existing.playerName} پذیرفته شد.`,
      history: [
        ...existing.history,
        {
          round: existing.history.length + 1,
          actor: 'user',
          fee: finalFee,
          note: `Accepted offer (€${(finalFee / 1_000_000).toFixed(1)}M)`,
          noteFa: `پذیرش پیشنهاد (${(finalFee / 1_000_000).toFixed(1)} میلیون یورو)`,
          matchday: md,
          season: state.season,
        },
      ],
    };
    const nextState = finalizePermanentOrLoanTransfer(
      {
        ...state,
        transferOffers: offers.map((o) => (o.id === offerId ? acceptedOffer : o)),
        transferHistoryLog: [acceptedOffer, ...(state.transferHistoryLog ?? [])].slice(0, 50),
      },
      acceptedOffer
    );
    return { state: nextState, offer: acceptedOffer };
  }

  if (action === 'reject') {
    const rejectedOffer: TransferOffer = {
      ...existing,
      status: 'rejected',
      resolvedMatchday: md,
      summaryNote: `Rejected ${existing.toClubName}'s approach for ${existing.playerName}.`,
      summaryNoteFa: `پیشنهاد ${existing.toClubName} برای ${existing.playerName} رد شد.`,
    };
    // If player requested transfer, rejecting an offer upsets them
    const nextSquad = userClub.squad.map((p) =>
      p.id === existing.playerId && (p.transferRequested || p.availabilityStatus === 'wants-to-leave')
        ? {
            ...p,
            morale: Math.max(25, (p.morale ?? 65) - 10),
            availabilityStatus: 'unhappy' as TransferAvailabilityStatus,
          }
        : p
    );
    return {
      offer: rejectedOffer,
      state: {
        ...state,
        clubs: {
          ...state.clubs,
          [userClub.id]: { ...userClub, squad: nextSquad },
        },
        transferOffers: offers.map((o) => (o.id === offerId ? rejectedOffer : o)),
        transferHistoryLog: [rejectedOffer, ...(state.transferHistoryLog ?? [])].slice(0, 50),
      },
    };
  }

  // User submits counteroffer to AI buyer
  const buyer = state.clubs[existing.toClubId];
  const reqFee = Math.max(300_000, counterFee ?? Math.round((existing.fee * 1.15) / 100_000) * 100_000);
  const userPlayer = userClub.squad.find((p) => p.id === existing.playerId);
  const fairValue = userPlayer ? estimateClubAskingPrice(userPlayer, userClub) : existing.fee;
  const maxAiWilling = Math.min(
    buyer?.budget ?? existing.fee * 1.3,
    existing.dealType === 'loan' ? fairValue * 0.2 : fairValue * 1.25
  );

  const counterRound: NegotiationHistoryEntry = {
    round: existing.history.length + 1,
    actor: 'user',
    fee: reqFee,
    buyOptionFee: counterBuyOptionFee ?? existing.buyOptionFee,
    note: `Counteroffer sent: €${(reqFee / 1_000_000).toFixed(1)}M`,
    noteFa: `پیشنهاد متقابل ارسال شد: ${(reqFee / 1_000_000).toFixed(1)} میلیون یورو`,
    matchday: md,
    season: state.season,
  };

  if (reqFee <= maxAiWilling && (!buyer || buyer.budget >= reqFee)) {
    const agreedOffer: TransferOffer = {
      ...existing,
      fee: reqFee,
      buyOptionFee: counterBuyOptionFee ?? existing.buyOptionFee,
      status: 'accepted',
      resolvedMatchday: md,
      summaryNote: `${existing.toClubName} agreed to your counteroffer of €${(reqFee / 1_000_000).toFixed(1)}M!`,
      summaryNoteFa: `${existing.toClubName} پیشنهاد متقابل ${(reqFee / 1_000_000).toFixed(1)} میلیون یورو را پذیرفت!`,
      history: [...existing.history, counterRound],
    };
    const nextState = finalizePermanentOrLoanTransfer(
      {
        ...state,
        transferOffers: offers.map((o) => (o.id === offerId ? agreedOffer : o)),
        transferHistoryLog: [agreedOffer, ...(state.transferHistoryLog ?? [])].slice(0, 50),
      },
      agreedOffer
    );
    return { state: nextState, offer: agreedOffer };
  }

  if (reqFee > maxAiWilling * 1.24 || existing.history.length >= 4) {
    const walked: TransferOffer = {
      ...existing,
      status: 'rejected',
      resolvedMatchday: md,
      summaryNote: `${existing.toClubName} walked away from talks over your €${(reqFee / 1_000_000).toFixed(1)}M demand.`,
      summaryNoteFa: `${existing.toClubName} به دلیل قیمت ${(reqFee / 1_000_000).toFixed(1)} میلیون یورو از مذاکره کنار کشید.`,
      history: [...existing.history, counterRound],
    };
    return {
      offer: walked,
      state: {
        ...state,
        transferOffers: offers.map((o) => (o.id === offerId ? walked : o)),
        transferHistoryLog: [walked, ...(state.transferHistoryLog ?? [])].slice(0, 50),
      },
    };
  }

  const aiImprovedFee = Math.round(((existing.fee + Math.min(reqFee, maxAiWilling)) / 2) / 100_000) * 100_000;
  const counteredBack: TransferOffer = {
    ...existing,
    fee: aiImprovedFee,
    counterFee: aiImprovedFee,
    status: 'countered',
    summaryNote: `${existing.toClubName} raised their bid to €${(aiImprovedFee / 1_000_000).toFixed(1)}M.`,
    summaryNoteFa: `${existing.toClubName} پیشنهاد خود را به ${(aiImprovedFee / 1_000_000).toFixed(1)} میلیون یورو افزایش داد.`,
    history: [
      ...existing.history,
      counterRound,
      {
        round: existing.history.length + 2,
        actor: 'ai',
        fee: aiImprovedFee,
        note: `Raised offer to €${(aiImprovedFee / 1_000_000).toFixed(1)}M`,
        noteFa: `افزایش پیشنهاد به ${(aiImprovedFee / 1_000_000).toFixed(1)} میلیون یورو`,
        matchday: md,
        season: state.season,
      },
    ],
  };
  return {
    offer: counteredBack,
    state: {
      ...state,
      transferOffers: offers.map((o) => (o.id === offerId ? counteredBack : o)),
    },
  };
}

export function resolvePlayerTransferRequest(
  state: CareerState,
  requestId: string,
  action: 'accept-list' | 'negotiate-role' | 'convince-stay'
): { state: CareerState; success: boolean; messageEn: string; messageFa: string } {
  const requests = state.playerTransferRequests ?? [];
  const req = requests.find((r) => r.id === requestId);
  if (!req) {
    return {
      state,
      success: false,
      messageEn: 'Transfer request not found.',
      messageFa: 'درخواست انتقال یافت نشد.',
    };
  }
  const userClub = state.clubs[state.userClubId];
  if (!userClub) {
    return { state, success: false, messageEn: 'Club not found.', messageFa: 'باشگاه یافت نشد.' };
  }

  if (action === 'accept-list') {
    const nextSquad = userClub.squad.map((p) =>
      p.id === req.playerId
        ? {
            ...p,
            transferRequested: true,
            availabilityStatus: 'listed-by-request' as TransferAvailabilityStatus,
            askingPrice: estimateClubAskingPrice(p, userClub),
          }
        : p
    );
    return {
      success: true,
      messageEn: `${req.playerName} placed on the Transfer List by request.`,
      messageFa: `${req.playerName} بنا به درخواست خود در فهرست فروش قرار گرفت.`,
      state: {
        ...state,
        clubs: { ...state.clubs, [userClub.id]: { ...userClub, squad: nextSquad } },
        playerTransferRequests: requests.map((r) =>
          r.id === requestId ? { ...r, status: 'accepted-listed' } : r
        ),
      },
    };
  }

  if (action === 'negotiate-role') {
    const nextSquad = userClub.squad.map((p) =>
      p.id === req.playerId
        ? {
            ...p,
            wage: Math.round((p.wage * 1.14) / 1_000) * 1_000,
            contractYears: Math.min(5, (p.contractYears ?? 2) + 1),
            morale: Math.min(92, (p.morale ?? 62) + 16),
            transferRequested: false,
            availabilityStatus: 'not-for-sale' as TransferAvailabilityStatus,
            askingPrice: undefined,
            transferRequestReason: undefined,
          }
        : p
    );
    return {
      success: true,
      messageEn: `Agreed new contract terms & squad role with ${req.playerName}. Request withdrawn!`,
      messageFa: `توافق جدید دستمزد و نقش تیمی با ${req.playerName} انجام شد و درخواست انتقال لغو گردید!`,
      state: {
        ...state,
        clubs: { ...state.clubs, [userClub.id]: { ...userClub, squad: nextSquad } },
        playerTransferRequests: requests.map((r) =>
          r.id === requestId ? { ...r, status: 'negotiated' } : r
        ),
      },
    };
  }

  // convince-stay
  const targetPlayer = userClub.squad.find((p) => p.id === req.playerId);
  const managerRep = state.manager?.reputation ?? 64;
  const atmosphere = state.dressingRoom?.atmosphereScore ?? 70;
  const loyaltyBonus = targetPlayer?.personality === 'loyal' ? 18 : targetPlayer?.personality === 'driven' ? -5 : 5;
  const chance = Math.max(0.25, Math.min(0.88, (managerRep * 0.45 + atmosphere * 0.35 + loyaltyBonus) / 100));
  const convinced = ((req.playerName.length + state.matchday) % 10) / 10 < chance;

  if (convinced) {
    const nextSquad = userClub.squad.map((p) =>
      p.id === req.playerId
        ? {
            ...p,
            morale: Math.min(90, (p.morale ?? 60) + 14),
            transferRequested: false,
            availabilityStatus: 'not-for-sale' as TransferAvailabilityStatus,
            transferRequestReason: undefined,
          }
        : p
    );
    return {
      success: true,
      messageEn: `${req.playerName} was convinced by your vision and committed to staying at ${userClub.shortName}!`,
      messageFa: `${req.playerName} با صحبت‌های شما قانع شد و در ${userClub.shortName} می‌ماند!`,
      state: {
        ...state,
        clubs: { ...state.clubs, [userClub.id]: { ...userClub, squad: nextSquad } },
        playerTransferRequests: requests.map((r) =>
          r.id === requestId ? { ...r, status: 'convinced' } : r
        ),
      },
    };
  }

  const nextSquad = userClub.squad.map((p) =>
    p.id === req.playerId
      ? {
          ...p,
          morale: Math.max(25, (p.morale ?? 58) - 8),
          availabilityStatus: 'wants-to-leave' as TransferAvailabilityStatus,
        }
      : p
  );
  return {
    success: false,
    messageEn: `${req.playerName} declined to withdraw the request and still wants a move.`,
    messageFa: `${req.playerName} قانع نشد و همچنان خواهان جدایی از باشگاه است.`,
    state: {
      ...state,
      clubs: { ...state.clubs, [userClub.id]: { ...userClub, squad: nextSquad } },
      playerTransferRequests: requests.map((r) =>
        r.id === requestId ? { ...r, status: 'rejected' } : r
      ),
    },
  };
}

/**
 * Generates incoming AI permanent & loan offers for user squad players, expires stale bids,
 * spawns player transfer requests, and emits shortlist notifications after each matchday.
 */
export function processMatchdayTransferRequestsAndOffers(
  state: CareerState,
  userRank: number,
  rng: () => number = Math.random
): CareerState {
  if (state.seasonComplete) return state;
  const userClub = state.clubs[state.userClubId];
  if (!userClub) return state;
  const md = Math.min(18, state.matchday);

  const newNotifications: GameNotification[] = [];
  const nextHistoryLog = [...(state.transferHistoryLog ?? [])];

  // 1. Expire old unanswered offers cleanly
  let nextOffers: TransferOffer[] = (state.transferOffers ?? []).map((offer) => {
    if ((offer.status === 'pending' || offer.status === 'countered') && md > offer.expiresMatchday) {
      const expired: TransferOffer = {
        ...offer,
        status: 'expired',
        resolvedMatchday: md,
        summaryNote: 'Offer expired without agreement.',
        summaryNoteFa: 'مهلت پیشنهاد بدون توافق به پایان رسید.',
      };
      nextHistoryLog.unshift(expired);
      return expired;
    }
    return offer;
  });

  // 2. Evaluate user's squad for proactive Player Transfer Requests (after MD 3)
  let nextRequests: PlayerTransferRequestItem[] = [...(state.playerTransferRequests ?? [])];
  let updatedUserSquad = [...userClub.squad];
  const leagueHomeNat = LEAGUE_HOME_NATIONS[userClub.leagueId];
  const userWinStreak = state.clubHistories?.[userClub.id]?.records.currentWinStreak ?? 0;

  if (userWinStreak >= 2) {
    // Winning streaks keep the dressing room united: withdraw soft unrest requests once morale recovers
    const withdrawnIds = new Set<string>();
    nextRequests = nextRequests.map((req) => {
      if (req.status !== 'pending') return req;
      const pl = updatedUserSquad.find((sp) => sp.id === req.playerId);
      if (!pl || (pl.morale ?? 72) < 58) return req;
      if (
        req.reason === 'manager-disagreement' ||
        req.reason === 'poor-performance' ||
        req.reason === 'unhappy' ||
        req.reason === 'low-playing-time'
      ) {
        withdrawnIds.add(req.playerId);
        return { ...req, status: 'convinced' as const };
      }
      return req;
    });
    if (withdrawnIds.size > 0) {
      updatedUserSquad = updatedUserSquad.map((pl) =>
        withdrawnIds.has(pl.id) &&
        (pl.availabilityStatus === 'wants-to-leave' || pl.availabilityStatus === 'unhappy')
          ? {
              ...pl,
              transferRequested: false,
              transferRequestReason: undefined,
              availabilityStatus: 'not-for-sale',
            }
          : pl
      );
    }
  } else if (md >= 3 && md <= 17) {
    const activePendingReqPlayerIds = new Set(
      nextRequests.filter((r) => r.status === 'pending').map((r) => r.playerId)
    );

    for (let i = 0; i < updatedUserSquad.length; i++) {
      const p = updatedUserSquad[i];
      if (p.loanInfo) continue;
      if (activePendingReqPlayerIds.has(p.id) || p.retirementStatus === 'retiring_end_of_season') continue;

      let reason: PlayerTransferRequestReason | null = null;
      if (i >= 11 && p.rating >= userClub.baseOvr - 2 && p.appearances <= Math.floor(md * 0.35) && md >= 5) {
        reason = 'low-playing-time';
      } else if ((p.morale ?? 72) < 46) {
        reason = 'unhappy';
      } else if (p.rating >= userClub.baseOvr + 5 && userRank >= 5 && md >= 6 && rng() < 0.22) {
        reason = 'bigger-club';
      } else if (userRank >= 8 && md >= 7 && p.rating >= userClub.baseOvr && rng() < 0.18) {
        reason = 'poor-performance';
      } else if (p.nationality !== leagueHomeNat && p.age >= 25 && (p.morale ?? 72) < 60 && rng() < 0.2) {
        reason = 'homesick';
      } else if (
        state.dressingRoom?.relationships.some(
          (rel) => rel.kind === 'conflict' && (rel.playerAId === p.id || rel.playerBId === p.id)
        ) &&
        rng() < 0.18
      ) {
        reason = 'manager-disagreement';
      }

      if (reason && nextRequests.filter((r) => r.status === 'pending').length < 3) {
        const reasonMeta: Record<PlayerTransferRequestReason, { en: string; fa: string; dEn: string; dFa: string }> = {
          'low-playing-time': {
            en: 'Wants First-Team Minutes',
            fa: 'درخواست زمان بازی بیشتر',
            dEn: `${p.name} feels sidelined (${p.appearances} apps) and wants a transfer for regular football.`,
            dFa: `${p.name} از نیمکت‌نشینی (${p.appearances} بازی) ناراضی است و درخواست جدایی داده است.`,
          },
          'bigger-club': {
            en: 'Ambitions for a Bigger Club',
            fa: 'تمایل به پیوستن به باشگاه بزرگ‌تر',
            dEn: `${p.name} believes he has outgrown the squad and hopes to test himself at an elite club.`,
            dFa: `${p.name} قصد دارد برای قهرمانی‌های بزرگ‌تر به باشگاهی سطح بالاتر منتقل شود.`,
          },
          'poor-performance': {
            en: 'Frustrated by Team Form',
            fa: 'نارضایتی از نتایج ضعیف تیم',
            dEn: `${p.name} is concerned by the club's #${userRank} league position and seeks a fresh start.`,
            dFa: `${p.name} از جایگاه ${userRank} جدول نگران است و خواهان تغییر تیم است.`,
          },
          unhappy: {
            en: 'Unhappy at the Club',
            fa: 'نارضایتی در باشگاه',
            dEn: `${p.name}'s morale has dropped sharply and he has formally requested a move.`,
            dFa: `روحیه ${p.name} افت شدیدی داشته و رسماً درخواست خروج داده است.`,
          },
          homesick: {
            en: 'Wants to Return Home',
            fa: 'دلتنگی و تمایل به بازگشت به کشورش',
            dEn: `${p.name} misses life closer to his home country (${getCountryName(p.nationality, 'en')}) and asked for a transfer.`,
            dFa: `${p.name} دلتنگ کشورش (${getCountryName(p.nationality, 'fa')}) است و درخواست انتقال داده است.`,
          },
          'manager-disagreement': {
            en: 'Managerial Disagreement',
            fa: 'اختلاف نظر با کادر فنی',
            dEn: `Dressing-room tension has pushed ${p.name} to submit a transfer request.`,
            dFa: `تنش رختکن باعث شده ${p.name} درخواست جدایی خود را ثبت کند.`,
          },
        };

        const meta = reasonMeta[reason];
        const reqItem: PlayerTransferRequestItem = {
          id: `preq-${state.season}-${md}-${p.id}`,
          playerId: p.id,
          playerName: p.name,
          playerPosition: p.position,
          playerRating: p.rating,
          playerNationality: p.nationality,
          clubId: userClub.id,
          reason,
          status: 'pending',
          headline: meta.en,
          headlineFa: meta.fa,
          detail: meta.dEn,
          detailFa: meta.dFa,
          createdSeason: state.season,
          createdMatchday: md,
        };
        nextRequests = [reqItem, ...nextRequests].slice(0, 20);
        updatedUserSquad[i] = {
          ...p,
          transferRequested: true,
          transferRequestReason: reason,
          availabilityStatus: reason === 'unhappy' ? 'unhappy' : 'wants-to-leave',
        };
        newNotifications.push({
          id: `notif-preq-${reqItem.id}`,
          category: 'player-request',
          title: `Transfer Request: ${p.name}`,
          titleFa: `درخواست جدایی: ${p.name}`,
          body: meta.dEn,
          bodyFa: meta.dFa,
          season: state.season,
          matchday: md,
          read: false,
          actionTab: 'transfers',
          relatedId: reqItem.id,
        });
        break; // At most 1 new player request per matchday to keep UX clean
      }
    }
  }

  // 3. Generate incoming AI transfer / loan bids for listed or high-interest user players
  const activeIncomingPairs = new Set(
    nextOffers
      .filter((o) => o.direction === 'incoming' && (o.status === 'pending' || o.status === 'countered'))
      .map((o) => `${o.playerId}:${o.toClubId}`)
  );

  const candidates = updatedUserSquad.filter((p) => {
    if (p.loanInfo) return false;
    const status = getPlayerAvailabilityStatus(p);
    if (status === 'available-transfer' || status === 'available-loan' || status === 'listed-by-request' || status === 'wants-to-leave') {
      return true;
    }
    return p.rating >= userClub.baseOvr + 2 && rng() < 0.25;
  });

  if (candidates.length > 0 && updatedUserSquad.length > 16) {
    const targetPlayer = candidates[Math.floor(rng() * candidates.length)];
    const status = getPlayerAvailabilityStatus(targetPlayer);
    const ask = estimateClubAskingPrice(targetPlayer, userClub);
    const isLoanBid =
      status === 'available-loan' ||
      (targetPlayer.age <= 22 && status !== 'available-transfer' && rng() < 0.45);

    const interestedAi = Object.values(state.clubs).filter((c) => {
      if (c.id === userClub.id || c.squad.length >= 27) return false;
      if (activeIncomingPairs.has(`${targetPlayer.id}:${c.id}`)) return false;
      if (targetPlayer.rating < c.baseOvr - 5) return false;
      return isLoanBid ? c.budget >= ask * 0.14 : c.budget >= ask * 0.82;
    });

    if (interestedAi.length > 0 && rng() < (status !== 'not-for-sale' ? 0.78 : 0.35)) {
      const buyer = interestedAi[Math.floor(rng() * interestedAi.length)];
      const feeRatio = status !== 'not-for-sale' ? 0.92 + rng() * 0.16 : 1.02 + rng() * 0.18;
      const bidFee = isLoanBid
        ? Math.max(300_000, Math.round((ask * 0.13 * feeRatio) / 100_000) * 100_000)
        : Math.max(400_000, Math.round((ask * feeRatio) / 100_000) * 100_000);
      const buyOptionFee = isLoanBid
        ? Math.round((ask * 0.96) / 100_000) * 100_000
        : undefined;
      const wageOffer = Math.round((targetPlayer.wage * (1.05 + rng() * 0.18)) / 1_000) * 1_000;

      const incoming: TransferOffer = {
        id: `tri-${state.season}-${md}-${buyer.id}-${targetPlayer.id}`,
        direction: 'incoming',
        dealType: isLoanBid ? 'loan' : 'permanent',
        status: 'pending',
        playerId: targetPlayer.id,
        playerName: targetPlayer.name,
        playerPosition: targetPlayer.position,
        playerRating: targetPlayer.rating,
        playerAge: targetPlayer.age,
        playerNationality: targetPlayer.nationality,
        fromClubId: userClub.id,
        fromClubName: userClub.name,
        toClubId: buyer.id,
        toClubName: buyer.name,
        fee: bidFee,
        proposedWage: wageOffer,
        contractYears: isLoanBid ? 1 : 4,
        buyOptionFee,
        createdSeason: state.season,
        createdMatchday: md,
        expiresMatchday: md + 3,
        summaryNote: isLoanBid
          ? `${buyer.name} offered a 1-season loan (€${(bidFee / 1_000_000).toFixed(1)}M fee${buyOptionFee ? `, €${(buyOptionFee / 1_000_000).toFixed(1)}M buy option` : ''}).`
          : `${buyer.name} submitted a €${(bidFee / 1_000_000).toFixed(1)}M transfer bid for ${targetPlayer.name}.`,
        summaryNoteFa: isLoanBid
          ? `باشگاه ${buyer.name} پیشنهاد قرضی ${(bidFee / 1_000_000).toFixed(1)} میلیون یورو برای ${targetPlayer.name} ارسال کرد.`
          : `باشگاه ${buyer.name} پیشنهاد خرید ${(bidFee / 1_000_000).toFixed(1)} میلیون یورویی برای ${targetPlayer.name} ثبت کرد.`,
        history: [
          {
            round: 1,
            actor: 'ai',
            fee: bidFee,
            weeklyWage: wageOffer,
            buyOptionFee,
            note: isLoanBid
              ? `Initial loan offer from ${buyer.name}`
              : `Initial permanent offer from ${buyer.name}`,
            noteFa: isLoanBid
              ? `پیشنهاد اولیه قرضی از ${buyer.name}`
              : `پیشنهاد اولیه خرید از ${buyer.name}`,
            matchday: md,
            season: state.season,
          },
        ],
      };

      nextOffers = [incoming, ...nextOffers].slice(0, 45);
      newNotifications.push({
        id: `notif-offer-${incoming.id}`,
        category: 'transfer-offer',
        title: `${isLoanBid ? 'Loan Offer' : 'Transfer Offer'}: ${targetPlayer.name}`,
        titleFa: `${isLoanBid ? 'پیشنهاد قرضی' : 'پیشنهاد انتقال'}: ${targetPlayer.name}`,
        body: `${buyer.name} offered €${(bidFee / 1_000_000).toFixed(1)}M for ${targetPlayer.name}.`,
        bodyFa: `باشگاه ${buyer.name} مبلغ ${(bidFee / 1_000_000).toFixed(1)} میلیون یورو برای ${targetPlayer.name} پیشنهاد داد.`,
        season: state.season,
        matchday: md,
        read: false,
        actionTab: 'transfers',
        relatedId: incoming.id,
      });
    }
  }

  // 4. Shortlist availability notifications
  const shortlistIds = state.shortlistPlayerIds ?? [];
  if (shortlistIds.length > 0 && md % 3 === 0) {
    for (const pid of shortlistIds) {
      const found = findPlayerAndClub(state, pid);
      if (found.player && found.club && found.club.id !== userClub.id) {
        const st = getPlayerAvailabilityStatus(found.player);
        if (st !== 'not-for-sale' || (found.player.contractYears ?? 3) <= 1) {
          newNotifications.push({
            id: `notif-short-${state.season}-${md}-${pid}`,
            category: 'shortlist',
            title: `Scout Alert: ${found.player.name}`,
            titleFa: `گزارش استعدادیابی: ${found.player.name}`,
            body: `${found.player.name} (${found.club.shortName}) is ${st !== 'not-for-sale' ? 'open to transfer talks' : 'entering his final contract year'}.`,
            bodyFa: `${found.player.name} (${found.club.shortName}) ${st !== 'not-for-sale' ? 'در دسترس مذاکره است' : 'در سال پایانی قرارداد قرار دارد'}.`,
            season: state.season,
            matchday: md,
            read: false,
            actionTab: 'transfers',
            relatedId: pid,
          });
          break;
        }
      }
    }
  }

  return {
    ...state,
    clubs: {
      ...state.clubs,
      [userClub.id]: {
        ...userClub,
        squad: updatedUserSquad,
      },
    },
    transferOffers: nextOffers,
    transferHistoryLog: nextHistoryLog.slice(0, 50),
    playerTransferRequests: nextRequests,
    notifications: [...newNotifications, ...(state.notifications ?? [])].slice(0, 40),
  };
}
