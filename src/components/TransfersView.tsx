import React, { useDeferredValue, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import {
  AlertCircle,
  ArrowDownWideNarrow,
  ArrowLeftRight,
  ArrowUpNarrowWide,
  Bookmark,
  Briefcase,
  Check,
  ChevronDown,
  ChevronUp,
  Handshake,
  History,
  Lock,
  Newspaper,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  UserMinus,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import { calculatePlayerValue, calculatePlayerWage, getActiveLeagues, getLeagueDef } from '../engine/data';
import { getClubHarmony, getPlayerChemistryInfo } from '../engine/harmony';
import { translateChemShort, translateLeagueName, translatePosFilter } from '../engine/i18n';
import { MLS_WEEKLY_SALARY_CAP, getMlsRosterCompliance } from '../engine/mlsAndCups';
import { getCountryName } from '../engine/nationality';
import { formatCompactMoney, formatMoney } from '../engine/season';
import {
  estimateClubAskingPrice,
  getInterestedClubsForPlayer,
  getPlayerAvailabilityStatus,
  isPlayerLoanEligible,
  searchAllWorldPlayers,
  type SortDirection,
  type SubmitOutgoingOfferParams,
  type WorldPlayerSearchResult,
  type WorldPlayerSortField,
} from '../engine/transferRequests';
import type {
  CareerState,
  Club,
  ContractOffer,
  LoanDeal,
  ManagerJobOffer,
  Player,
  PlayerTransferRequestItem,
  Position,
  TransferAvailabilityStatus,
  TransferOffer,
  TransferOfferStatus,
  TransferTarget,
} from '../engine/types';
import { ClubCrest } from './ClubCrest';
import { useLanguage } from './LanguageContext';
import { NationalityBadge } from './NationalityBadge';
import { PlayerProfileSheet } from './PlayerProfileSheet';
import {
  countActiveAdvancedFilters,
  DEFAULT_ADVANCED_FILTERS,
  TransferFilterSheet,
  type SearchFilterState,
} from './TransferFilterSheet';
import { getOvrBadgeClass, PlayerAvatar, StyledSelect } from './playerUi';

interface TransfersViewProps {
  career: CareerState;
  initialSearchBatchSize?: number;
  searchBatchStep?: number;
  onBuyPlayer: (targetId: string) => string | undefined;
  onSellPlayer: (playerId: string) => string | undefined;
  onNegotiateTransfer?: (
    targetId: string,
    offer: ContractOffer
  ) => { accepted: boolean; reasonEn: string; reasonFa: string; error?: string };
  onLoanOut?: (playerId: string, durationSeasons?: number) => { toClubName?: string; error?: string };
  onRecallLoan?: (loanId: string) => string | undefined;
  onExtendLoan?: (loanId: string, extraSeasons?: number) => string | undefined;
  onExerciseBuyOption?: (loanId: string) => string | undefined;
  onSetAvailability?: (
    playerId: string,
    status: TransferAvailabilityStatus,
    askingPrice?: number
  ) => string | undefined;
  onToggleShortlist?: (playerId: string) => void;
  onSubmitOutgoingOffer?: (params: SubmitOutgoingOfferParams) => {
    offer?: TransferOffer;
    error?: string;
  };
  onRespondOutgoingCounter?: (
    offerId: string,
    action: 'accept-counter' | 'counter' | 'withdraw',
    newFee?: number,
    newBuyOptionFee?: number
  ) => { offer?: TransferOffer; error?: string };
  onRespondIncomingOffer?: (
    offerId: string,
    action: 'accept' | 'reject' | 'counter',
    counterFee?: number,
    counterBuyOptionFee?: number
  ) => { offer?: TransferOffer; error?: string };
  onResolvePlayerRequest?: (
    requestId: string,
    action: 'accept-list' | 'negotiate-role' | 'convince-stay'
  ) => { success: boolean; messageEn: string; messageFa: string };
  onAcceptManagerOffer?: (offerId: string) => { error?: string };
  onNegotiateManagerOffer?: (
    offerId: string,
    desiredSalary: number,
    desiredYears: number
  ) => { accepted: boolean; messageEn: string; messageFa: string };
  onRejectManagerOffer?: (offerId: string) => void;
  onToggleDesignatedPlayer?: (playerId: string) => string | undefined;
}

type MainMarketTab = 'search' | 'deals' | 'lists' | 'more';
type DealsSubTab = 'requests' | 'incoming' | 'outgoing';
type ListsSubTab = 'shortlist' | 'transfer-list';
type MoreSubTab = 'loans' | 'history' | 'jobs';

const POS_FILTERS: ('ALL' | Position)[] = ['ALL', 'GK', 'DEF', 'MID', 'FWD'];

export const TransfersView: React.FC<TransfersViewProps> = React.memo(({
  career,
  initialSearchBatchSize = 24,
  searchBatchStep = 24,
  onBuyPlayer,
  onSellPlayer,
  onNegotiateTransfer,
  onLoanOut,
  onRecallLoan,
  onExtendLoan,
  onExerciseBuyOption,
  onSetAvailability,
  onToggleShortlist,
  onSubmitOutgoingOffer,
  onRespondOutgoingCounter,
  onRespondIncomingOffer,
  onResolvePlayerRequest,
  onAcceptManagerOffer,
  onNegotiateManagerOffer,
  onRejectManagerOffer,
  onToggleDesignatedPlayer,
}) => {
  const { lang, t } = useLanguage();

  // 4-tab navigation + internal segmented sub-tabs
  const [mainTab, setMainTab] = useState<MainMarketTab>('search');
  const [dealsSub, setDealsSub] = useState<DealsSubTab>('incoming');
  const [listsSub, setListsSub] = useState<ListsSubTab>('shortlist');
  const [moreSub, setMoreSub] = useState<MoreSubTab>('loans');

  // Search, Position, Availability, Advanced Bottom-Sheet Filters & Sorting
  const [query, setQuery] = useState('');
  const [posFilter, setPosFilter] = useState<'ALL' | Position>('ALL');
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(true);
  const [advFilters, setAdvFilters] = useState<SearchFilterState>(DEFAULT_ADVANCED_FILTERS);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [sortBy, setSortBy] = useState<WorldPlayerSortField>('ovr');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');

  // Deals filter & feedback
  const [dealTypeFilter, setDealTypeFilter] = useState<'all' | 'permanent' | 'loan'>('all');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Request / Bid Modal state
  const [requestTarget, setRequestTarget] = useState<WorldPlayerSearchResult | null>(null);
  const [bidDealType, setBidDealType] = useState<'permanent' | 'loan'>('permanent');
  const [bidFee, setBidFee] = useState<number>(10_000_000);
  const [bidWage, setBidWage] = useState<number>(40_000);
  const [bidYears, setBidYears] = useState<number>(3);
  const [bidLoanDuration, setBidLoanDuration] = useState<number>(1);
  const [listLoanDuration, setListLoanDuration] = useState<number>(1);
  const [bidBuyClause, setBidBuyClause] = useState<number>(0);
  const [includeBuyClause, setIncludeBuyClause] = useState<boolean>(true);
  const [exchangePlayerId, setExchangePlayerId] = useState<string>('');
  const [registerMlsDp, setRegisterMlsDp] = useState<boolean>(false);

  // Player Profile quick inspect sheet (reactive lookup by playerId with legacy fallback)
  const [inspectedTarget, setInspectedTarget] = useState<{
    playerId: string;
    fallbackPlayer: Player;
    fallbackClubId?: string;
    fallbackClubName: string;
    fallbackLeagueName?: string;
  } | null>(null);

  // Inline counteroffer drafts
  const [counterDraftId, setCounterDraftId] = useState<string | null>(null);
  const [counterFeeDraft, setCounterFeeDraft] = useState<number>(0);
  const [expandedHistoryIds, setExpandedHistoryIds] = useState<Record<string, boolean>>({});

  // Job offer negotiation state
  const [negotiatingJobId, setNegotiatingJobId] = useState<string | null>(null);
  const [jobSalaryDraft, setJobSalaryDraft] = useState<number>(40_000);
  const [jobYearsDraft, setJobYearsDraft] = useState<number>(3);

  // Smart scroll collapse for main header + 4-tab navigation when browsing Search
  const [headerCollapsed, setHeaderCollapsed] = useState(false);
  const lastScrollYRef = useRef<number>(0);
  const scrollRafRef = useRef<number | null>(null);

  const [isPendingTransition, startTransition] = useTransition();
  const deferredQuery = useDeferredValue(query);
  const [visibleSearchLimit, setVisibleSearchLimit] = useState<number>(initialSearchBatchSize);

  useEffect(() => {
    setVisibleSearchLimit(initialSearchBatchSize);
  }, [
    deferredQuery,
    posFilter,
    onlyAvailable,
    advFilters,
    sortBy,
    sortDir,
    initialSearchBatchSize,
  ]);

  useEffect(() => {
    if (mainTab !== 'search') {
      setHeaderCollapsed(false);
    }
  }, [mainTab]);

  useEffect(() => {
    const onScroll = () => {
      if (scrollRafRef.current !== null) return;
      scrollRafRef.current = window.requestAnimationFrame(() => {
        scrollRafRef.current = null;
        const y = window.scrollY;
        const delta = y - lastScrollYRef.current;
        lastScrollYRef.current = y;
        if (mainTab !== 'search') return;
        if (y < 24) {
          setHeaderCollapsed(false);
        } else if (delta > 8 && y > 76) {
          setHeaderCollapsed(true);
        } else if (delta < -10) {
          setHeaderCollapsed(false);
        }
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (scrollRafRef.current !== null) {
        window.cancelAnimationFrame(scrollRafRef.current);
      }
    };
  }, [mainTab]);

  useEffect(() => {
    if (!requestTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setRequestTarget(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [requestTarget]);

  const userClub = career.clubs[career.userClubId];
  const activeLeagues = useMemo(() => getActiveLeagues(career.clubs), [career.clubs]);
  const opponentClubs = useMemo(
    () =>
      Object.values(career.clubs)
        .filter((c) => c.id !== userClub.id)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [career.clubs, userClub.id]
  );

  const mlsCompliance = useMemo(() => getMlsRosterCompliance(userClub), [userClub]);
  const dpIdSet = useMemo(() => new Set(mlsCompliance.dpIds), [mlsCompliance.dpIds]);
  const harmony = useMemo(() => getClubHarmony(userClub), [userClub]);
  const loans = career.activeLoans ?? [];
  const userActiveLoans = useMemo(
    () => loans.filter((d) => d.fromClubId === userClub.id || d.toClubId === userClub.id),
    [loans, userClub.id]
  );
  const loanHistory = career.loanHistory ?? [];
  const news = career.transferNews ?? [];
  const offers = career.transferOffers ?? [];
  const historyLog = career.transferHistoryLog ?? [];
  const playerRequests = career.playerTransferRequests ?? [];
  const managerOffers = career.managerOffers ?? [];
  const shortlistIds = useMemo(
    () => new Set(career.shortlistPlayerIds ?? []),
    [career.shortlistPlayerIds]
  );

  const incomingOffers = useMemo(
    () =>
      offers.filter((o) => {
        if (o.direction !== 'incoming') return false;
        if (dealTypeFilter !== 'all' && o.dealType !== dealTypeFilter) return false;
        return true;
      }),
    [offers, dealTypeFilter]
  );

  const outgoingOffers = useMemo(
    () =>
      offers.filter((o) => {
        if (o.direction !== 'outgoing') return false;
        if (dealTypeFilter !== 'all' && o.dealType !== dealTypeFilter) return false;
        return true;
      }),
    [offers, dealTypeFilter]
  );

  const { pendingIncomingCount, activeOutgoingCount } = useMemo(() => {
    let incoming = 0;
    let outgoing = 0;
    for (const o of offers) {
      if (o.status !== 'pending' && o.status !== 'countered') continue;
      if (o.direction === 'incoming') incoming++;
      else if (o.direction === 'outgoing') outgoing++;
    }
    return { pendingIncomingCount: incoming, activeOutgoingCount: outgoing };
  }, [offers]);

  const pendingRequestsCount = useMemo(
    () => playerRequests.filter((r) => r.status === 'pending').length,
    [playerRequests]
  );
  const totalDealsBadge = pendingRequestsCount + pendingIncomingCount + activeOutgoingCount;

  const activeManagerOffers = useMemo(
    () => managerOffers.filter((o) => o.status === 'pending' || o.status === 'negotiated'),
    [managerOffers]
  );
  const pendingJobsCount = activeManagerOffers.length;

  const activeFilterCount = useMemo(() => countActiveAdvancedFilters(advFilters), [advFilters]);

  const worldResults = useMemo(() => {
    if (mainTab !== 'search') return [];
    return searchAllWorldPlayers(
      career,
      {
        query: deferredQuery,
        position: posFilter,
        role: advFilters.role,
        leagueId: advFilters.leagueId,
        clubId: advFilters.clubId,
        nationality: advFilters.nationality,
        minRating: advFilters.minRating,
        maxRating: advFilters.maxRating,
        minAge: advFilters.minAge,
        maxAge: advFilters.maxAge,
        minValue: advFilters.minValue,
        maxValue: advFilters.maxValue > 0 ? advFilters.maxValue : undefined,
        contractStatus: advFilters.contractStatus,
        loanAvailability: advFilters.loanAvailability,
        availability: advFilters.availability,
        onlyAvailable,
        sortBy,
        sortDir,
      },
      lang
    );
  }, [
    mainTab,
    career,
    deferredQuery,
    posFilter,
    advFilters,
    onlyAvailable,
    sortBy,
    sortDir,
    lang,
  ]);

  const visibleWorldResults = useMemo(
    () => worldResults.slice(0, visibleSearchLimit),
    [worldResults, visibleSearchLimit]
  );

  const marketById = useMemo(() => {
    const map = new Map<string, TransferTarget>();
    for (const target of career.transferMarket) {
      map.set(target.id, target);
    }
    return map;
  }, [career.transferMarket]);

  const shortlistResults = useMemo(() => {
    if (mainTab !== 'lists' || listsSub !== 'shortlist') return [];
    return searchAllWorldPlayers(
      career,
      {
        availability: 'shortlist',
        includeUserClub: false,
      },
      lang
    );
  }, [mainTab, listsSub, career, lang]);

  const squadIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    userClub.squad.forEach((p, idx) => map.set(p.id, idx));
    return map;
  }, [userClub.squad]);

  const filteredSquad = useMemo(() => {
    if (mainTab !== 'lists' || listsSub !== 'transfer-list') return [];
    const q = deferredQuery.trim().toLowerCase();
    return userClub.squad.filter((p) => {
      if (posFilter !== 'ALL' && p.position !== posFilter) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [mainTab, listsSub, userClub.squad, posFilter, deferredQuery]);

  const interestedByPlayerId = useMemo(() => {
    const map = new Map<string, Club[]>();
    if (mainTab !== 'lists' || listsSub !== 'transfer-list') return map;
    for (const player of filteredSquad) {
      if (getPlayerAvailabilityStatus(player) !== 'not-for-sale') {
        map.set(player.id, getInterestedClubsForPlayer(career, player));
      }
    }
    return map;
  }, [mainTab, listsSub, career, filteredSquad]);

  const statusLabel = (status: TransferAvailabilityStatus) => {
    switch (status) {
      case 'available-transfer':
        return t('tr.statusAvailableTransfer');
      case 'available-loan':
        return t('tr.statusAvailableLoan');
      case 'listed-by-request':
        return t('tr.statusListedRequest');
      case 'wants-to-leave':
        return t('tr.statusWantsLeave');
      case 'unhappy':
        return t('tr.statusUnhappy');
      default:
        return t('tr.statusNotForSale');
    }
  };

  const offerStatusMeta = (status: TransferOfferStatus) => {
    switch (status) {
      case 'accepted':
        return {
          label: t('tr.offerAccepted'),
          cls: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20',
        };
      case 'rejected':
        return {
          label: t('tr.offerRejected'),
          cls: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border border-rose-500/20',
        };
      case 'countered':
        return {
          label: t('tr.offerCountered'),
          cls: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/20',
        };
      case 'expired':
        return {
          label: t('tr.offerExpired'),
          cls: 'bg-neutral-500/10 text-neutral-600 dark:text-neutral-400 border border-neutral-500/15',
        };
      default:
        return {
          label: t('tr.offerPending'),
          cls: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border border-sky-500/20',
        };
    }
  };

  const buildFallbackPlayerFromOffer = (offer: TransferOffer): Player => ({
    id: offer.playerId,
    name: offer.playerName,
    position: offer.playerPosition,
    role: offer.playerPosition === 'GK' ? 'GK' : offer.playerPosition === 'DEF' ? 'CB' : offer.playerPosition === 'MID' ? 'CM' : 'ST',
    age: offer.playerAge ?? 24,
    rating: offer.playerRating,
    potential: Math.max(
      offer.playerRating,
      (offer.playerAge ?? 24) <= 23 ? offer.playerRating + 5 : offer.playerRating
    ),
    value: calculatePlayerValue(offer.playerRating, offer.playerAge ?? 24),
    wage: offer.proposedWage || calculatePlayerWage(offer.playerRating),
    contractYears: offer.contractYears || 2,
    goals: 0,
    assists: 0,
    appearances: 0,
    yellowCards: 0,
    nationality: offer.playerNationality || 'ENG',
    monthsAtClub: 6,
    shirtNumber: 9,
  });

  const buildFallbackPlayerFromRequest = (req: PlayerTransferRequestItem): Player => ({
    id: req.playerId,
    name: req.playerName,
    position: req.playerPosition,
    role: req.playerPosition === 'GK' ? 'GK' : req.playerPosition === 'DEF' ? 'CB' : req.playerPosition === 'MID' ? 'CM' : 'ST',
    age: 24,
    rating: req.playerRating,
    potential: req.playerRating,
    value: calculatePlayerValue(req.playerRating, 24),
    wage: calculatePlayerWage(req.playerRating),
    contractYears: 2,
    goals: 0,
    assists: 0,
    appearances: 0,
    yellowCards: 0,
    nationality: req.playerNationality || 'ENG',
    monthsAtClub: 12,
    shirtNumber: 9,
    availabilityStatus: 'listed-by-request',
  });

  const findLivePlayerQuick = (playerId: string): { player?: Player; club?: Club } => {
    for (const club of Object.values(career.clubs)) {
      const found = club.squad.find((p) => p.id === playerId);
      if (found) return { player: found, club };
    }
    const mkt = career.transferMarket.find((m) => m.player.id === playerId);
    if (mkt) {
      return {
        player: mkt.player,
        club: mkt.sellerClubId ? career.clubs[mkt.sellerClubId] : undefined,
      };
    }
    const abroad = (career.abroadPlayers ?? []).find((p) => p.id === playerId);
    if (abroad) return { player: abroad };
    return {};
  };

  const openInspectForWorldItem = (item: WorldPlayerSearchResult) => {
    setInspectedTarget({
      playerId: item.player.id,
      fallbackPlayer: item.player,
      fallbackClubId: item.clubId,
      fallbackClubName: item.clubName,
      fallbackLeagueName: item.leagueId
        ? translateLeagueName(item.leagueId, item.leagueName, lang)
        : t('tr.globalPool'),
    });
  };

  const openInspectForOffer = (offer: TransferOffer) => {
    const settledPermanent = offer.status === 'accepted' && offer.dealType === 'permanent';
    const expectedClubId =
      offer.direction === 'outgoing'
        ? settledPermanent
          ? offer.toClubId
          : offer.fromClubId
        : settledPermanent
          ? offer.toClubId
          : offer.fromClubId;
    const expectedClubName =
      offer.direction === 'outgoing'
        ? settledPermanent
          ? offer.toClubName
          : offer.fromClubName
        : settledPermanent
          ? offer.toClubName
          : offer.fromClubName;
    setInspectedTarget({
      playerId: offer.playerId,
      fallbackPlayer: buildFallbackPlayerFromOffer(offer),
      fallbackClubId: expectedClubId,
      fallbackClubName: expectedClubName,
    });
  };

  const openInspectForRequest = (req: PlayerTransferRequestItem) => {
    const clubObj = career.clubs[req.clubId] ?? userClub;
    setInspectedTarget({
      playerId: req.playerId,
      fallbackPlayer: buildFallbackPlayerFromRequest(req),
      fallbackClubId: clubObj.id,
      fallbackClubName: clubObj.name,
    });
  };

  const openInspectForSquadPlayer = (player: Player) => {
    setInspectedTarget({
      playerId: player.id,
      fallbackPlayer: player,
      fallbackClubId: userClub.id,
      fallbackClubName: userClub.name,
    });
  };

  const openInspectForLoan = (deal: LoanDeal, livePlayer: Player) => {
    setInspectedTarget({
      playerId: livePlayer.id,
      fallbackPlayer: livePlayer,
      fallbackClubId: deal.toClubId,
      fallbackClubName: deal.toClubName,
    });
  };

  const handleCardKeyDown = (e: React.KeyboardEvent, onActivate: () => void) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const targetEl = e.target;
    if (
      targetEl instanceof HTMLElement &&
      targetEl !== e.currentTarget &&
      targetEl.closest('button, select, input, a')
    ) {
      return;
    }
    e.preventDefault();
    onActivate();
  };

  const inspectedDetails = useMemo(() => {
    if (!inspectedTarget) return null;

    let livePlayer: Player | undefined;
    let liveClub: Club | undefined;
    let foundInWorld = false;

    for (const club of Object.values(career.clubs)) {
      const match = club.squad.find((p) => p.id === inspectedTarget.playerId);
      if (match) {
        livePlayer = match;
        liveClub = club;
        foundInWorld = true;
        break;
      }
    }

    let marketMatch = career.transferMarket.find((m) => m.player.id === inspectedTarget.playerId);
    if (!marketMatch && liveClub && livePlayer) {
      marketMatch = career.transferMarket.find(
        (m) => m.sellerClubId === liveClub!.id && m.player.name === livePlayer!.name
      );
    }
    if (!livePlayer && marketMatch) {
      livePlayer = marketMatch.player;
      liveClub = marketMatch.sellerClubId ? career.clubs[marketMatch.sellerClubId] : undefined;
      foundInWorld = true;
    }
    if (!livePlayer) {
      const abroadMatch = (career.abroadPlayers ?? []).find(
        (p) => p.id === inspectedTarget.playerId
      );
      if (abroadMatch) {
        livePlayer = abroadMatch;
        foundInWorld = true;
      }
    }
    if (!livePlayer) {
      const activeLoanMatch = (career.activeLoans ?? []).find(
        (l) => (l.playerId ?? l.player.id) === inspectedTarget.playerId
      );
      if (activeLoanMatch) {
        livePlayer = activeLoanMatch.player;
        liveClub = career.clubs[activeLoanMatch.toClubId];
      }
    }

    const player = livePlayer ?? inspectedTarget.fallbackPlayer;
    const club =
      liveClub ??
      (inspectedTarget.fallbackClubId ? career.clubs[inspectedTarget.fallbackClubId] : undefined);
    const clubName =
      club?.name ?? marketMatch?.sellerClubName ?? inspectedTarget.fallbackClubName;
    const leagueName = club
      ? translateLeagueName(club.leagueId, getLeagueDef(club.leagueId).name, lang)
      : inspectedTarget.fallbackLeagueName ?? (marketMatch ? t('tr.globalPool') : undefined);
    const isOwnClub = club
      ? club.id === userClub.id
      : inspectedTarget.fallbackClubId === userClub.id;

    let availabilityStatus = getPlayerAvailabilityStatus(player);
    if (availabilityStatus === 'not-for-sale' && marketMatch) {
      availabilityStatus = marketMatch.loanAvailable ? 'available-loan' : 'available-transfer';
    }
    if (!foundInWorld && !isOwnClub) {
      availabilityStatus = 'not-for-sale';
    }

    const loanEligible = foundInWorld
      ? isPlayerLoanEligible(player, availabilityStatus, Boolean(marketMatch?.loanAvailable))
      : false;

    const activeOffer = offers.find(
      (o) =>
        o.direction === 'outgoing' &&
        o.playerId === player.id &&
        (o.status === 'pending' || o.status === 'countered')
    );

    let worldResult: WorldPlayerSearchResult | null = null;
    if (!isOwnClub && foundInWorld) {
      const sellerRep = club
        ? career.clubReputations?.[club.id]?.overallRep ?? club.baseOvr
        : 74;
      const ask = marketMatch
        ? marketMatch.askingPrice
        : estimateClubAskingPrice(player, club, sellerRep);
      worldResult = {
        id: player.id,
        player,
        clubId: club?.id ?? marketMatch?.sellerClubId,
        clubName,
        clubShortName: club?.shortName ?? clubName.slice(0, 6).toUpperCase(),
        leagueId: club?.leagueId,
        leagueName: leagueName ?? t('tr.globalPool'),
        askingPrice: ask,
        loanFee:
          marketMatch?.loanFee ??
          Math.max(300_000, Math.round((ask * 0.14) / 100_000) * 100_000),
        buyOptionFee:
          marketMatch?.buyOptionFee ?? Math.round((ask * 0.95) / 100_000) * 100_000,
        availabilityStatus,
        loanEligible,
        isShortlisted: shortlistIds.has(player.id),
        isUserClub: false,
        isAbroadOrFree: !club && !marketMatch?.sellerClubId,
        activeOfferId: activeOffer?.id,
        marketTargetId: marketMatch?.id,
      };
    }

    return {
      player,
      clubName,
      leagueName,
      clubPrimaryColor: club?.primaryColor,
      clubSecondaryColor: club?.secondaryColor,
      isShortlisted: shortlistIds.has(player.id),
      isOwnClub,
      availabilityStatus,
      loanEligible,
      activeOffer,
      worldResult,
    };
  }, [inspectedTarget, career, userClub.id, offers, shortlistIds, lang, t]);

  const openWorldRequestModal = (
    item: WorldPlayerSearchResult,
    initialMode: 'permanent' | 'loan' = 'permanent'
  ) => {
    setRequestTarget(item);
    setBidDealType(initialMode);
    setBidFee(initialMode === 'loan' ? item.loanFee : item.askingPrice);
    setBidWage(Math.max(10_000, Math.round((item.player.wage * 1.1) / 1_000) * 1_000));
    setBidYears(3);
    setBidLoanDuration(1);
    setBidBuyClause(item.buyOptionFee);
    setIncludeBuyClause(true);
    setExchangePlayerId('');
    setRegisterMlsDp(
      mlsCompliance.isMls &&
        initialMode === 'permanent' &&
        mlsCompliance.dpCount < mlsCompliance.maxDps &&
        item.player.wage > 75_000
    );
  };

  const handleUpdateAdvFilters = (patch: Partial<SearchFilterState>) => {
    startTransition(() => {
      setAdvFilters((prev) => {
        const next = { ...prev, ...patch };
        if (patch.availability === 'not-for-sale') {
          setOnlyAvailable(false);
        }
        return next;
      });
    });
  };

  const handleResetFilters = () => {
    startTransition(() => {
      setQuery('');
      setPosFilter('ALL');
      setAdvFilters(DEFAULT_ADVANCED_FILTERS);
      setOnlyAvailable(true);
    });
  };

  const handleSortChange = (nextSort: WorldPlayerSortField) => {
    startTransition(() => {
      setSortBy(nextSort);
      setSortDir(nextSort === 'name' || nextSort === 'position' || nextSort === 'age' ? 'asc' : 'desc');
    });
  };

  const handleSubmitWorldBid = () => {
    if (!requestTarget) return;
    if (onSubmitOutgoingOffer) {
      const res = onSubmitOutgoingOffer({
        playerId: requestTarget.player.id,
        dealType: bidDealType,
        fee: bidFee,
        proposedWage: bidWage,
        contractYears: bidDealType === 'loan' ? bidLoanDuration : bidYears,
        loanDurationSeasons: bidDealType === 'loan' ? bidLoanDuration : undefined,
        buyOptionFee: bidDealType === 'loan' && includeBuyClause ? bidBuyClause : undefined,
        exchangePlayerId: bidDealType === 'permanent' && exchangePlayerId ? exchangePlayerId : undefined,
        registerAsMlsDp: mlsCompliance.isMls && bidDealType === 'permanent' ? registerMlsDp : false,
      });
      if (res.error) {
        setFeedback({ type: 'err', text: res.error });
      } else if (res.offer) {
        const msg =
          (lang === 'fa' ? res.offer.summaryNoteFa : res.offer.summaryNote) ?? t('tr.offerPending');
        setFeedback({
          type: res.offer.status === 'rejected' ? 'err' : 'ok',
          text: msg,
        });
        setRequestTarget(null);
        if (res.offer.status === 'countered' || res.offer.status === 'pending') {
          setMainTab('deals');
          setDealsSub('outgoing');
        }
      }
      return;
    }

    if (requestTarget.marketTargetId && onNegotiateTransfer) {
      const res = onNegotiateTransfer(requestTarget.marketTargetId, {
        transferFee: bidFee,
        weeklyWage: bidWage,
        contractYears: bidDealType === 'loan' ? bidLoanDuration : bidYears,
        signingBonus: Math.round((bidFee * 0.05) / 50_000) * 50_000,
        releaseClause: Math.round((bidFee * 1.6) / 500_000) * 500_000,
        isLoan: bidDealType === 'loan',
        loanDurationSeasons: bidDealType === 'loan' ? bidLoanDuration : undefined,
        buyOptionFee: bidDealType === 'loan' && includeBuyClause ? bidBuyClause : undefined,
      });
      setFeedback({
        type: res.accepted ? 'ok' : 'err',
        text: res.error ? res.error : lang === 'fa' ? res.reasonFa : res.reasonEn,
      });
      if (res.accepted) setRequestTarget(null);
    }
  };

  const handleInstantMarketSign = (target: TransferTarget) => {
    const err = onBuyPlayer(target.id);
    if (err) {
      setFeedback({ type: 'err', text: err });
    } else {
      setFeedback({
        type: 'ok',
        text: t('transfers.signedFeedback', { name: target.player.name, club: userClub.name }),
      });
    }
  };

  const handleSell = (playerId: string, name: string) => {
    const err = onSellPlayer(playerId);
    if (err) setFeedback({ type: 'err', text: err });
    else setFeedback({ type: 'ok', text: t('transfers.soldFeedback', { name }) });
  };

  const handleLoanOut = (playerId: string, name: string) => {
    if (!onLoanOut) return;
    const res = onLoanOut(playerId, listLoanDuration);
    if (res.error) setFeedback({ type: 'err', text: res.error });
    else
      setFeedback({
        type: 'ok',
        text: t('transfers.loanedOutDurationFeedback', {
          name,
          club: res.toClubName ?? '',
          seasons: listLoanDuration,
        }),
      });
  };

  const handleRecall = (loanId: string) => {
    if (!onRecallLoan) return;
    const err = onRecallLoan(loanId);
    if (err) setFeedback({ type: 'err', text: err });
    else setFeedback({ type: 'ok', text: t('transfers.recalledFeedback') });
  };

  const handleExtendLoan = (loanId: string) => {
    if (!onExtendLoan) return;
    const err = onExtendLoan(loanId, 1);
    if (err) setFeedback({ type: 'err', text: err });
    else setFeedback({ type: 'ok', text: t('tr.loanExtendedFeedback') });
  };

  const handleBuyOption = (loanId: string) => {
    if (!onExerciseBuyOption) return;
    const err = onExerciseBuyOption(loanId);
    if (err) setFeedback({ type: 'err', text: err });
    else setFeedback({ type: 'ok', text: t('transfers.buyOptionFeedback') });
  };

  const handleIncomingAction = (
    offer: TransferOffer,
    action: 'accept' | 'reject' | 'counter',
    feeOverride?: number
  ) => {
    if (!onRespondIncomingOffer) return;
    const res = onRespondIncomingOffer(offer.id, action, feeOverride);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
    } else if (res.offer) {
      setFeedback({
        type: res.offer.status === 'rejected' ? 'err' : 'ok',
        text: (lang === 'fa' ? res.offer.summaryNoteFa : res.offer.summaryNote) ?? '',
      });
      setCounterDraftId(null);
    }
  };

  const handleOutgoingAction = (
    offer: TransferOffer,
    action: 'accept-counter' | 'counter' | 'withdraw',
    feeOverride?: number
  ) => {
    if (!onRespondOutgoingCounter) return;
    const res = onRespondOutgoingCounter(offer.id, action, feeOverride);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
    } else if (res.offer) {
      setFeedback({
        type: res.offer.status === 'rejected' ? 'err' : 'ok',
        text: (lang === 'fa' ? res.offer.summaryNoteFa : res.offer.summaryNote) ?? '',
      });
      setCounterDraftId(null);
    }
  };

  const toggleExpandHistory = (offerId: string) => {
    setExpandedHistoryIds((prev) => ({ ...prev, [offerId]: !prev[offerId] }));
  };

  const renderOfferHistory = (offer: TransferOffer) => {
    if (!offer.history || offer.history.length === 0) return null;
    const isExpanded = Boolean(expandedHistoryIds[offer.id]);
    return (
      <div
        onClick={(e) => e.stopPropagation()}
        className="pt-2 border-t border-neutral-100 dark:border-neutral-800 space-y-1.5"
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleExpandHistory(offer.id);
          }}
          className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 inline-flex items-center gap-1 cursor-pointer"
        >
          <History className="w-3 h-3" aria-hidden="true" />
          <span>
            {t('tr.negotiationHistory')} ({offer.history.length})
          </span>
          {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
        {isExpanded && (
          <div className="space-y-1">
            {offer.history.map((h) => (
              <div
                key={`${offer.id}-r${h.round}`}
                className="px-2.5 py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800/60 text-[11px] flex items-center justify-between gap-2"
              >
                <span className="truncate">
                  <strong className="font-mono-num text-neutral-800 dark:text-neutral-200 me-1">
                    {t('tr.roundLabel', { round: h.round })}
                  </strong>
                  {lang === 'fa' ? h.noteFa : h.note}
                </span>
                <span className="font-mono-num font-bold shrink-0 ltr-nums">
                  {formatMoney(h.fee)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const mainTabs: { id: MainMarketTab; label: string; badge?: number }[] = [
    { id: 'search', label: t('tr.navSearch') },
    { id: 'deals', label: t('tr.navDeals'), badge: totalDealsBadge > 0 ? totalDealsBadge : undefined },
    { id: 'lists', label: t('tr.navLists'), badge: shortlistIds.size > 0 ? shortlistIds.size : undefined },
    { id: 'more', label: t('tr.navMore'), badge: pendingJobsCount > 0 ? pendingJobsCount : undefined },
  ];

  const exchangeCandidates = useMemo(
    () => userClub.squad.filter((p) => !p.injury).sort((a, b) => a.rating - b.rating),
    [userClub.squad]
  );

  const harmonyBarColor =
    harmony.harmonyScore >= 72
      ? 'bg-emerald-500'
      : harmony.harmonyScore >= 50
        ? 'bg-amber-500'
        : 'bg-rose-500';

  const marketNextUpdateText = career.seasonComplete
    ? t('tr.marketClosed')
    : t('tr.nextUpdateMd', { md: Math.min(18, career.matchday + 1) });

  const showSearchSkeleton =
    mainTab === 'search' && (isPendingTransition || query !== deferredQuery);

  const renderPlayerMarketCard = (item: WorldPlayerSearchResult) => {
    const clubObj = item.clubId ? career.clubs[item.clubId] : undefined;
    const marketMatch = item.marketTargetId ? marketById.get(item.marketTargetId) : undefined;
    const isOnLoan = Boolean(item.player.loanInfo);
    const isNegotiating = Boolean(item.activeOfferId);
    const isNotForSale = !isOnLoan && !isNegotiating && item.availabilityStatus === 'not-for-sale';
    const isLoanOnly =
      !isOnLoan && !isNegotiating && item.availabilityStatus === 'available-loan';

    const displayLeague = item.leagueId
      ? translateLeagueName(item.leagueId, item.leagueName, lang)
      : t('tr.globalPool');

    return (
      <article
        key={item.id}
        role="button"
        tabIndex={0}
        aria-label={item.player.name}
        onClick={() => openInspectForWorldItem(item)}
        onKeyDown={(e) => handleCardKeyDown(e, () => openInspectForWorldItem(item))}
        className={`px-3.5 py-3 space-y-2.5 perf-list-item transition-colors cursor-pointer ${
          isNotForSale || isOnLoan
            ? 'opacity-75 bg-neutral-50/60 dark:bg-neutral-900/50 hover:bg-neutral-100/70 dark:hover:bg-neutral-800/40'
            : 'bg-white dark:bg-neutral-900 hover:bg-neutral-50/75 dark:hover:bg-neutral-800/35'
        }`}
      >
        <div className="flex items-start gap-2.5">
          {/* Left Side: Avatar + Role Badge + Nationality Flag */}
          <div className="flex flex-col items-center gap-1 shrink-0">
            <PlayerAvatar
              name={item.player.name}
              primaryColor={clubObj?.primaryColor ?? '#525252'}
              secondaryColor={clubObj?.secondaryColor ?? '#f5f5f5'}
              size="md"
            />
            <div className="flex items-center gap-1">
              <span className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 font-mono-num text-[10px] font-bold text-neutral-800 dark:text-neutral-200 leading-none">
                {item.player.role}
              </span>
              <NationalityBadge nationality={item.player.nationality} compact />
            </div>
          </div>

          {/* Center: Prominent Player Name + Club · Age + League/Nation */}
          <div className="min-w-0 flex-1 text-start py-0.5 space-y-0.5">
            <div
              dir="auto"
              className="font-semibold text-[15px] leading-snug text-neutral-950 dark:text-white truncate"
            >
              {item.player.name}
            </div>
            <div className="text-xs text-neutral-600 dark:text-neutral-300 truncate">
              <span>{item.clubName}</span>
              <span aria-hidden="true"> · </span>
              <span className="ltr-nums">{t('setup.ageUnit', { age: item.player.age })}</span>
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
              <span>{displayLeague}</span>
              <span aria-hidden="true"> · </span>
              <span>{getCountryName(item.player.nationality, lang)}</span>
            </div>
          </div>

          {/* Right Side: OVR Badge + Compact Market Value + Bookmark Toggle */}
          <div className="flex items-start gap-1.5 shrink-0">
            <div className="flex flex-col items-center">
              <div
                className={`w-10 h-9 rounded-xl border font-mono-num text-sm font-bold flex items-center justify-center ltr-nums ${getOvrBadgeClass(
                  item.player.rating
                )}`}
              >
                {item.player.rating}
              </div>
              <span className="text-[11px] font-mono-num font-semibold text-neutral-700 dark:text-neutral-300 ltr-nums mt-1">
                {formatCompactMoney(item.player.value)}
              </span>
            </div>

            {onToggleShortlist && (
              <button
                type="button"
                aria-label={
                  item.isShortlisted ? t('player.followingPlayer') : t('player.followPlayer')
                }
                aria-pressed={item.isShortlisted}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleShortlist(item.player.id);
                }}
                className={`min-h-[36px] min-w-[36px] rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                  item.isShortlisted
                    ? 'border-orange-500/60 bg-orange-500/12 text-orange-600 dark:text-orange-400'
                    : 'border-neutral-200 dark:border-neutral-800 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200'
                }`}
              >
                <Bookmark
                  className={`w-4 h-4 ${item.isShortlisted ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>
        </div>

        {/* Bottom Action Area — Strictly Matched to Player Availability */}
        {isOnLoan ? (
          <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
            <span className="inline-flex items-center gap-1.5 truncate">
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="font-medium">{t('tr.statusOnLoan')}</span>
              {item.player.loanInfo && (
                <span className="truncate opacity-85">
                  · {item.player.loanInfo.parentClubName}
                </span>
              )}
            </span>
          </div>
        ) : isNegotiating ? (
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300 truncate">
              {t('tr.statusNegotiating')}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMainTab('deals');
                setDealsSub('outgoing');
              }}
              className="min-h-[34px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-neutral-800 dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-neutral-800 shrink-0 cursor-pointer"
            >
              {t('tr.viewDeal')}
            </button>
          </div>
        ) : isNotForSale ? (
          <div className="flex items-center gap-1.5 pt-0.5 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
            <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t('tr.statusNotForSale')}</span>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span
              className={`text-[11px] font-medium truncate ${
                isLoanOnly
                  ? 'text-sky-700 dark:text-sky-300'
                  : 'text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {statusLabel(item.availabilityStatus)}
            </span>

            <div className="flex items-center gap-1.5 shrink-0">
              {marketMatch && !isLoanOnly && (
                <button
                  type="button"
                  disabled={userClub.budget < marketMatch.askingPrice}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleInstantMarketSign(marketMatch);
                  }}
                  className="min-h-[34px] px-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 disabled:opacity-40 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed ltr-nums"
                >
                  <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{formatCompactMoney(marketMatch.askingPrice)}</span>
                </button>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openWorldRequestModal(item, isLoanOnly ? 'loan' : 'permanent');
                }}
                className="min-h-[34px] px-3.5 rounded-xl bg-orange-500 hover:bg-orange-400 active:scale-[0.98] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-transform"
              >
                <Handshake className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isLoanOnly ? t('tr.requestLoanBtn') : t('tr.requestBtn')}</span>
              </button>
            </div>
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="space-y-3 pb-4">
      {/* Collapsible Compact Header & 4-Tab Main Navigation */}
      <div
        className={`transition-all duration-200 overflow-hidden ${
          headerCollapsed
            ? 'max-h-0 opacity-0 -mt-3 pointer-events-none'
            : 'max-h-40 opacity-100 space-y-2.5'
        }`}
      >
        {/* Compact Status Strip: Budget Wallet Chip + Harmony Bar + Next Update */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-semibold">
              <Wallet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span className="font-mono-num text-neutral-900 dark:text-white ltr-nums">
                {formatCompactMoney(userClub.budget)}
              </span>
            </div>

            <div
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-[11px]"
              title={`${t('transfers.harmonyLabel')}: ${harmony.harmonyScore}%`}
            >
              <span className="text-neutral-500 dark:text-neutral-400 font-medium">
                {t('tr.squadHarmonyShort')}
              </span>
              <div className="w-10 h-1.5 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${harmonyBarColor}`}
                  style={{ width: `${Math.max(4, Math.min(100, harmony.harmonyScore))}%` }}
                />
              </div>
              <span className="font-mono-num font-bold text-neutral-900 dark:text-white ltr-nums">
                {harmony.harmonyScore}%
              </span>
            </div>
          </div>

          <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 whitespace-nowrap ltr-nums">
            {marketNextUpdateText}
          </span>
        </div>

        {/* Simplified 4-Tab Horizontal Navigation */}
        <nav
          aria-label={t('transfers.title')}
          className="flex overflow-x-auto no-scrollbar gap-1 p-1 rounded-2xl bg-neutral-200/75 dark:bg-neutral-800/90"
        >
          {mainTabs.map((item) => {
            const active = mainTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMainTab(item.id);
                  setCounterDraftId(null);
                }}
                className={`min-h-[38px] flex-1 min-w-[74px] px-3 text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-orange-500 text-white shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full font-mono-num text-[10px] font-bold leading-tight ${
                      active
                        ? 'bg-white/25 text-white'
                        : 'bg-neutral-300/80 dark:bg-neutral-700 text-neutral-800 dark:text-neutral-200'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* MLS Roster Compliance Banner (only for MLS clubs) */}
      {mlsCompliance.isMls && (
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3 space-y-1.5">
          <div className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-200">
            {t('mls.rulesTitle')}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num">
            <span
              className={`px-2 py-0.5 rounded-lg font-semibold ltr-nums ${
                mlsCompliance.salaryCapExceeded
                  ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                  : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {t('mls.salaryCap', {
                used: formatMoney(mlsCompliance.nonDpWeeklyWage),
                cap: formatMoney(MLS_WEEKLY_SALARY_CAP),
              })}
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold ltr-nums">
              {t('mls.dpSlots', {
                count: mlsCompliance.dpCount,
                max: mlsCompliance.maxDps,
              })}
            </span>
            <span
              className={`px-2 py-0.5 rounded-lg font-semibold ltr-nums ${
                mlsCompliance.intlExceeded
                  ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
              }`}
            >
              {t('mls.intlSlots', {
                count: mlsCompliance.intlCount,
                max: mlsCompliance.maxIntlSlots,
              })}
            </span>
          </div>
        </div>
      )}

      {/* Dismissible Action Feedback */}
      {feedback && (
        <div
          role="status"
          className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            aria-label={t('transfers.dismiss')}
            onClick={() => setFeedback(null)}
            className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* =========================================================
          TAB 1: SEARCH (Search-First Discovery + Filter Bottom Sheet)
          ========================================================= */}
      {mainTab === 'search' && (
        <div className="space-y-2.5">
          {/* Sticky Compact Search Bar + Position Chips (under 15% mobile height) */}
          <div className="sticky top-13 z-20 -mx-3.5 px-3.5 py-2 bg-neutral-50/95 dark:bg-neutral-950/95 backdrop-blur-md border-b border-neutral-200/70 dark:border-neutral-800/70 space-y-2">
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search
                  className="w-4 h-4 text-neutral-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('transfers.searchPlaceholder')}
                  aria-label={t('transfers.searchAria')}
                  className="w-full h-10 ps-9 pe-9 text-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 focus:outline-none focus:ring-2 focus:ring-orange-500/70 focus:border-orange-500"
                />
                {query && (
                  <button
                    type="button"
                    aria-label={t('transfers.clearSearch')}
                    onClick={() => setQuery('')}
                    className="absolute end-1 top-1/2 -translate-y-1/2 min-h-[32px] min-w-[32px] flex items-center justify-center text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setFilterSheetOpen(true)}
                aria-label={t('tr.filtersTitle')}
                className={`relative min-h-[40px] min-w-[40px] px-2.5 rounded-xl border inline-flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer transition-colors shrink-0 ${
                  activeFilterCount > 0
                    ? 'border-orange-500 bg-orange-500/12 text-orange-600 dark:text-orange-400'
                    : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-200 hover:border-neutral-300 dark:hover:border-neutral-700'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                {activeFilterCount > 0 && (
                  <span className="font-mono-num text-[11px] font-bold ltr-nums">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            {/* Horizontally Scrollable Position Filter Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {POS_FILTERS.map((pos) => {
                const active = posFilter === pos;
                return (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => startTransition(() => setPosFilter(pos))}
                    className={`min-h-[32px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-orange-500 text-white'
                        : 'bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300'
                    }`}
                  >
                    {pos === 'ALL' ? t('tr.allPositions') : translatePosFilter(pos, lang)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact Utility Bar: Only Available Switch + Sort Control + Result Count */}
          <div className="flex items-center justify-between gap-2 flex-wrap px-0.5">
            <button
              type="button"
              role="switch"
              aria-checked={onlyAvailable}
              onClick={() =>
                startTransition(() => {
                  const next = !onlyAvailable;
                  setOnlyAvailable(next);
                  if (next && advFilters.availability === 'not-for-sale') {
                    setAdvFilters((prev) => ({ ...prev, availability: 'ALL' }));
                  }
                })
              }
              className={`min-h-[34px] px-2.5 rounded-xl border text-[11px] font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                onlyAvailable
                  ? 'border-orange-500/45 bg-orange-500/10 text-orange-700 dark:text-orange-300'
                  : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300'
              }`}
            >
              <span
                className={`w-6 h-3.5 rounded-full p-0.5 flex items-center transition-colors ${
                  onlyAvailable ? 'bg-orange-500 justify-end' : 'bg-neutral-300 dark:bg-neutral-700 justify-start'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-white shadow-xs" />
              </span>
              <span>{t('tr.onlyAvailable')}</span>
            </button>

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-mono-num font-medium text-neutral-500 dark:text-neutral-400 ltr-nums">
                {t('tr.resultsCount', { count: worldResults.length })}
              </span>

              <StyledSelect
                aria-label={t('tr.sortBy')}
                value={sortBy}
                onChange={(e) => handleSortChange(e.target.value as WorldPlayerSortField)}
                className="!h-[34px] !text-[11px] !ps-2.5 !pe-7 !bg-white dark:!bg-neutral-900"
              >
                <option value="ovr">{t('tr.sortOvr')}</option>
                <option value="value">{t('tr.sortValue')}</option>
                <option value="age">{t('tr.sortAge')}</option>
                <option value="potential">{t('tr.sortPotential')}</option>
                <option value="position">{t('tr.sortPosition')}</option>
                <option value="name">{t('tr.sortName')}</option>
              </StyledSelect>

              <button
                type="button"
                aria-label={sortDir === 'asc' ? t('tr.sortAsc') : t('tr.sortDesc')}
                onClick={() =>
                  startTransition(() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc')))
                }
                className="min-h-[34px] min-w-[34px] rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex items-center justify-center text-neutral-600 dark:text-neutral-300 cursor-pointer"
              >
                {sortDir === 'asc' ? (
                  <ArrowUpNarrowWide className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ArrowDownWideNarrow className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Search Results List */}
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 divide-y divide-neutral-100 dark:divide-neutral-800/80 overflow-hidden">
            {showSearchSkeleton ? (
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx} className="p-3.5 flex items-center justify-between gap-3 animate-pulse">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="w-11 h-11 rounded-xl bg-neutral-200 dark:bg-neutral-800 shrink-0" />
                      <div className="space-y-1.5 flex-1">
                        <div className="h-3.5 w-36 rounded bg-neutral-200 dark:bg-neutral-800" />
                        <div className="h-3 w-28 rounded bg-neutral-100 dark:bg-neutral-800/70" />
                      </div>
                    </div>
                    <div className="w-10 h-9 rounded-xl bg-neutral-200 dark:bg-neutral-800 shrink-0" />
                  </div>
                ))}
              </div>
            ) : worldResults.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm text-neutral-500 dark:text-neutral-400">
                  {t('tr.emptyTitle')}
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="min-h-[40px] px-4 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-800 dark:text-neutral-200 inline-flex items-center gap-1.5 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('tr.resetFilters')}</span>
                </button>
              </div>
            ) : (
              <>
                {visibleWorldResults.map(renderPlayerMarketCard)}
                {visibleWorldResults.length < worldResults.length && (
                  <div className="p-3 bg-neutral-50/60 dark:bg-neutral-900">
                    <button
                      type="button"
                      onClick={() => setVisibleSearchLimit((n) => n + searchBatchStep)}
                      className="w-full min-h-[44px] px-4 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700 cursor-pointer ltr-nums"
                    >
                      {t('tr.showMore', {
                        count: Math.min(searchBatchStep, worldResults.length - visibleWorldResults.length),
                        shown: visibleWorldResults.length,
                        total: worldResults.length,
                      })}
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}

      {/* =========================================================
          TAB 2: DEALS (Requests · Incoming Offers · Outgoing Offers)
          ========================================================= */}
      {mainTab === 'deals' && (
        <div className="space-y-3">
          {/* Internal Segmented Control */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800">
            {(
              [
                { id: 'requests', label: t('tr.subRequests'), count: pendingRequestsCount },
                { id: 'incoming', label: t('tr.subIncoming'), count: pendingIncomingCount },
                { id: 'outgoing', label: t('tr.subOutgoing'), count: activeOutgoingCount },
              ] as const
            ).map((seg) => {
              const active = dealsSub === seg.id;
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => {
                    setDealsSub(seg.id);
                    setCounterDraftId(null);
                  }}
                  className={`min-h-[38px] px-2 text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    active
                      ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  <span className="truncate">{seg.label}</span>
                  {seg.count > 0 && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full font-mono-num text-[10px] font-bold ${
                        active
                          ? 'bg-orange-500 text-white'
                          : 'bg-neutral-300/80 dark:bg-neutral-700 text-neutral-800 dark:text-neutral-200'
                      }`}
                    >
                      {seg.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {dealsSub === 'requests' && (
            <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
              <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <AlertCircle className="w-4 h-4 text-amber-500" aria-hidden="true" />
                  <span>{t('tr.playerRequestsTitle')}</span>
                </div>
                <span className="font-mono-num text-xs font-bold text-neutral-600 dark:text-neutral-300">
                  {pendingRequestsCount}
                </span>
              </div>
              {playerRequests.length === 0 ? (
                <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
                  {t('tr.noPlayerRequests')}
                </div>
              ) : (
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                  {playerRequests.map((req) => {
                    const reqClub = career.clubs[req.clubId] ?? userClub;
                    return (
                      <div
                        key={req.id}
                        role="button"
                        tabIndex={0}
                        aria-label={req.playerName}
                        onClick={() => openInspectForRequest(req)}
                        onKeyDown={(e) => handleCardKeyDown(e, () => openInspectForRequest(req))}
                        className="p-3.5 space-y-2.5 cursor-pointer hover:bg-neutral-50/75 dark:hover:bg-neutral-800/35 transition-colors"
                      >
                        <div className="flex items-start gap-2.5">
                          <PlayerAvatar
                            name={req.playerName}
                            primaryColor={reqClub.primaryColor}
                            secondaryColor={reqClub.secondaryColor}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-sm flex items-center gap-1.5 flex-wrap">
                              <NationalityBadge nationality={req.playerNationality} compact />
                              <span dir="auto" className="truncate">{req.playerName}</span>
                              <span
                                className={`px-1.5 py-0.5 rounded border font-mono-num text-[11px] font-bold shrink-0 ${getOvrBadgeClass(
                                  req.playerRating
                                )}`}
                              >
                                {req.playerRating} {req.playerPosition}
                              </span>
                            </div>
                            <div className="text-xs font-medium text-amber-700 dark:text-amber-300 mt-0.5">
                              {lang === 'fa' ? req.headlineFa : req.headline}
                            </div>
                            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 leading-snug">
                              {lang === 'fa' ? req.detailFa : req.detail}
                            </p>
                          </div>
                        </div>
                        {req.status === 'pending' && onResolvePlayerRequest ? (
                          <div className="grid grid-cols-3 gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const res = onResolvePlayerRequest(req.id, 'accept-list');
                                setFeedback({
                                  type: res.success ? 'ok' : 'err',
                                  text: lang === 'fa' ? res.messageFa : res.messageEn,
                                });
                              }}
                              className="min-h-[38px] px-2 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-[11px] font-semibold cursor-pointer"
                            >
                              {t('tr.acceptAndList')}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const res = onResolvePlayerRequest(req.id, 'negotiate-role');
                                setFeedback({
                                  type: res.success ? 'ok' : 'err',
                                  text: lang === 'fa' ? res.messageFa : res.messageEn,
                                });
                              }}
                              className="min-h-[38px] px-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 text-[11px] font-semibold cursor-pointer"
                            >
                              {t('tr.negotiateRole')}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const res = onResolvePlayerRequest(req.id, 'convince-stay');
                                setFeedback({
                                  type: res.success ? 'ok' : 'err',
                                  text: lang === 'fa' ? res.messageFa : res.messageEn,
                                });
                              }}
                              className="min-h-[38px] px-2 rounded-xl bg-orange-500 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              {t('tr.convinceStay')}
                            </button>
                          </div>
                        ) : (
                          <div className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 uppercase">
                            {req.status}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {dealsSub === 'incoming' && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800">
                {(
                  [
                    { id: 'all', label: t('tr.filterAll') },
                    { id: 'permanent', label: t('tr.filterPermanent') },
                    { id: 'loan', label: t('tr.filterLoan') },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setDealTypeFilter(f.id)}
                    className={`min-h-[36px] text-xs font-semibold rounded-lg cursor-pointer ${
                      dealTypeFilter === f.id
                        ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                        : 'text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
                <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 font-semibold text-sm">
                  {t('tr.incomingOffersTitle')}
                </div>
                {incomingOffers.length === 0 ? (
                  <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
                    {t('tr.noIncomingOffers')}
                  </div>
                ) : (
                  <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                    {incomingOffers.map((offer) => {
                      const st = offerStatusMeta(offer.status);
                      const active = offer.status === 'pending' || offer.status === 'countered';
                      const isCountering = counterDraftId === offer.id;
                      const clubObj = career.clubs[offer.fromClubId] ?? userClub;
                      return (
                        <div
                          key={offer.id}
                          role="button"
                          tabIndex={0}
                          aria-label={offer.playerName}
                          onClick={() => openInspectForOffer(offer)}
                          onKeyDown={(e) => handleCardKeyDown(e, () => openInspectForOffer(offer))}
                          className="p-3.5 space-y-2.5 perf-list-item cursor-pointer hover:bg-neutral-50/75 dark:hover:bg-neutral-800/35 transition-colors"
                        >
                          <div className="flex items-start gap-2.5">
                            <PlayerAvatar
                              name={offer.playerName}
                              primaryColor={clubObj?.primaryColor}
                              secondaryColor={clubObj?.secondaryColor}
                              size="sm"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <NationalityBadge nationality={offer.playerNationality} compact />
                                <span dir="auto" className="font-semibold text-sm truncate">
                                  {offer.playerName}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded border font-mono-num text-[10px] font-bold shrink-0 ${getOvrBadgeClass(
                                    offer.playerRating
                                  )}`}
                                >
                                  {offer.playerRating} {offer.playerPosition}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-sky-500/12 text-sky-700 dark:text-sky-300 text-[10px] font-bold">
                                  {offer.dealType === 'loan'
                                    ? t('tr.dealTypeLoan')
                                    : t('tr.dealTypePermanent')}
                                </span>
                                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${st.cls}`}>
                                  {st.label}
                                </span>
                              </div>
                              <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                                {offer.toClubName} ·{' '}
                                <strong className="font-mono-num text-neutral-900 dark:text-white ltr-nums">
                                  {formatMoney(offer.counterFee ?? offer.fee)}
                                </strong>
                                {offer.buyOptionFee
                                  ? ` · Buy ${formatMoney(offer.buyOptionFee)}`
                                  : ''}
                              </div>
                              {offer.summaryNote && (
                                <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-1">
                                  {lang === 'fa'
                                    ? offer.summaryNoteFa ?? offer.summaryNote
                                    : offer.summaryNote}
                                </p>
                              )}
                            </div>
                          </div>

                          {active && isCountering && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/70 flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-1.5 font-mono-num text-xs">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setCounterFeeDraft((v) => Math.max(300_000, v - 500_000));
                                  }}
                                  className="min-h-[34px] min-w-[34px] rounded-lg border border-neutral-300 dark:border-neutral-700 font-bold cursor-pointer"
                                >
                                  -
                                </button>
                                <span className="font-bold w-20 text-center ltr-nums">
                                  {formatMoney(counterFeeDraft)}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setCounterFeeDraft((v) => v + 500_000);
                                  }}
                                  className="min-h-[34px] min-w-[34px] rounded-lg border border-neutral-300 dark:border-neutral-700 font-bold cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleIncomingAction(offer, 'counter', counterFeeDraft);
                                }}
                                className="min-h-[34px] px-3 rounded-lg bg-orange-500 text-white text-xs font-semibold cursor-pointer"
                              >
                                {t('tr.sendCounter')}
                              </button>
                            </div>
                          )}

                          {active && onRespondIncomingOffer && (
                            <div className="grid grid-cols-3 gap-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleIncomingAction(offer, 'accept');
                                }}
                                className="min-h-[38px] rounded-xl bg-orange-500 text-white text-xs font-semibold cursor-pointer"
                              >
                                {t('tr.acceptOffer')}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (isCountering) {
                                    setCounterDraftId(null);
                                  } else {
                                    setCounterDraftId(offer.id);
                                    setCounterFeeDraft(
                                      Math.round(((offer.counterFee ?? offer.fee) * 1.15) / 100_000) *
                                        100_000
                                    );
                                  }
                                }}
                                className="min-h-[38px] rounded-xl border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 text-xs font-semibold cursor-pointer"
                              >
                                {t('tr.counterOffer')}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleIncomingAction(offer, 'reject');
                                }}
                                className="min-h-[38px] rounded-xl border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-semibold cursor-pointer"
                              >
                                {t('tr.rejectOffer')}
                              </button>
                            </div>
                          )}

                          {renderOfferHistory(offer)}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}

          {dealsSub === 'outgoing' && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800">
                {(
                  [
                    { id: 'all', label: t('tr.filterAll') },
                    { id: 'permanent', label: t('tr.filterPermanent') },
                    { id: 'loan', label: t('tr.filterLoan') },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setDealTypeFilter(f.id)}
                    className={`min-h-[36px] text-xs font-semibold rounded-lg cursor-pointer ${
                      dealTypeFilter === f.id
                        ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                        : 'text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
                <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 font-semibold text-sm">
                  {t('tr.outgoingOffersTitle')}
                </div>
                {outgoingOffers.length === 0 ? (
                  <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
                    {t('tr.noOutgoingOffers')}
                  </div>
                ) : (
                  <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                    {outgoingOffers.map((offer) => {
                      const st = offerStatusMeta(offer.status);
                      const active = offer.status === 'pending' || offer.status === 'countered';
                      const isCountering = counterDraftId === offer.id;
                      const liveFound = findLivePlayerQuick(offer.playerId);
                      const clubObj = liveFound.club ?? career.clubs[offer.fromClubId];
                      const isOwn = clubObj?.id === userClub.id;
                      const isShort = shortlistIds.has(offer.playerId);
                      return (
                        <div
                          key={offer.id}
                          role="button"
                          tabIndex={0}
                          aria-label={offer.playerName}
                          onClick={() => openInspectForOffer(offer)}
                          onKeyDown={(e) => handleCardKeyDown(e, () => openInspectForOffer(offer))}
                          className="p-3.5 space-y-2.5 perf-list-item cursor-pointer hover:bg-neutral-50/75 dark:hover:bg-neutral-800/35 transition-colors"
                        >
                          <div className="flex items-start gap-2.5">
                            <PlayerAvatar
                              name={offer.playerName}
                              primaryColor={clubObj?.primaryColor ?? '#525252'}
                              secondaryColor={clubObj?.secondaryColor ?? '#f5f5f5'}
                              size="sm"
                            />
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <NationalityBadge nationality={offer.playerNationality} compact />
                                <span dir="auto" className="font-semibold text-sm truncate">
                                  {offer.playerName}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded border font-mono-num text-[10px] font-bold shrink-0 ${getOvrBadgeClass(
                                    offer.playerRating
                                  )}`}
                                >
                                  {offer.playerRating} {offer.playerPosition}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-sky-500/12 text-sky-700 dark:text-sky-300 text-[10px] font-bold">
                                  {offer.dealType === 'loan'
                                    ? t('tr.dealTypeLoan')
                                    : t('tr.dealTypePermanent')}
                                </span>
                                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${st.cls}`}>
                                  {st.label}
                                </span>
                              </div>
                              <div className="text-xs text-neutral-500 dark:text-neutral-400">
                                {clubObj?.name ?? offer.fromClubName} ·{' '}
                                <strong className="font-mono-num text-neutral-900 dark:text-white ltr-nums">
                                  {formatMoney(offer.counterFee ?? offer.fee)}
                                </strong>
                                {offer.exchangePlayerName ? ` + ${offer.exchangePlayerName}` : ''}
                              </div>
                              {offer.summaryNote && (
                                <p className="text-xs text-neutral-600 dark:text-neutral-300">
                                  {lang === 'fa'
                                    ? offer.summaryNoteFa ?? offer.summaryNote
                                    : offer.summaryNote}
                                </p>
                              )}
                            </div>
                            {onToggleShortlist && !isOwn && (
                              <button
                                type="button"
                                aria-label={
                                  isShort ? t('player.followingPlayer') : t('player.followPlayer')
                                }
                                aria-pressed={isShort}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleShortlist(offer.playerId);
                                }}
                                className={`min-h-[34px] min-w-[34px] rounded-xl border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                                  isShort
                                    ? 'border-orange-500/60 bg-orange-500/12 text-orange-600 dark:text-orange-400'
                                    : 'border-neutral-200 dark:border-neutral-800 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200'
                                }`}
                              >
                                <Bookmark
                                  className={`w-4 h-4 ${isShort ? 'fill-current' : ''}`}
                                  aria-hidden="true"
                                />
                              </button>
                            )}
                          </div>

                          {active && isCountering && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/70 flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-1.5 font-mono-num text-xs">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setCounterFeeDraft((v) => Math.max(300_000, v - 500_000));
                                  }}
                                  className="min-h-[34px] min-w-[34px] rounded-lg border border-neutral-300 dark:border-neutral-700 font-bold cursor-pointer"
                                >
                                  -
                                </button>
                                <span className="font-bold w-20 text-center ltr-nums">
                                  {formatMoney(counterFeeDraft)}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setCounterFeeDraft((v) => v + 500_000);
                                  }}
                                  className="min-h-[34px] min-w-[34px] rounded-lg border border-neutral-300 dark:border-neutral-700 font-bold cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOutgoingAction(offer, 'counter', counterFeeDraft);
                                }}
                                className="min-h-[34px] px-3 rounded-lg bg-orange-500 text-white text-xs font-semibold cursor-pointer"
                              >
                                {t('tr.sendCounter')}
                              </button>
                            </div>
                          )}

                          {active && onRespondOutgoingCounter && (
                            <div className="grid grid-cols-3 gap-1.5">
                              <button
                                type="button"
                                disabled={userClub.budget < (offer.counterFee ?? offer.fee)}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOutgoingAction(offer, 'accept-counter');
                                }}
                                className="min-h-[38px] rounded-xl bg-orange-500 disabled:opacity-40 text-white text-[11px] font-semibold cursor-pointer"
                              >
                                {t('tr.acceptCounter')}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (isCountering) setCounterDraftId(null);
                                  else {
                                    setCounterDraftId(offer.id);
                                    setCounterFeeDraft(
                                      Math.round(
                                        ((offer.counterFee ?? offer.fee) + offer.fee) / 2 / 100_000
                                      ) * 100_000
                                    );
                                  }
                                }}
                                className="min-h-[38px] rounded-xl border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 text-[11px] font-semibold cursor-pointer"
                              >
                                {t('tr.counterOffer')}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOutgoingAction(offer, 'withdraw');
                                }}
                                className="min-h-[38px] rounded-xl border border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 text-[11px] font-semibold cursor-pointer"
                              >
                                {t('tr.withdrawOffer')}
                              </button>
                            </div>
                          )}

                          {renderOfferHistory(offer)}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          TAB 3: LISTS (Shortlist · Transfer List)
          ========================================================= */}
      {mainTab === 'lists' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800">
            {(
              [
                { id: 'shortlist', label: t('tr.subShortlist'), count: shortlistIds.size },
                { id: 'transfer-list', label: t('tr.subTransferList'), count: userClub.squad.length },
              ] as const
            ).map((seg) => {
              const active = listsSub === seg.id;
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setListsSub(seg.id)}
                  className={`min-h-[38px] px-2 text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    active
                      ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  <span>{seg.label}</span>
                  <span className="font-mono-num text-[10px] opacity-75">({seg.count})</span>
                </button>
              );
            })}
          </div>

          {listsSub === 'shortlist' && (
            <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
              <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                <span className="font-semibold text-sm">{t('tr.shortlistTitle')}</span>
                <span className="font-mono-num text-xs font-bold text-neutral-600 dark:text-neutral-300">
                  {shortlistResults.length}
                </span>
              </div>
              {shortlistResults.length === 0 ? (
                <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
                  {t('tr.noShortlist')}
                </div>
              ) : (
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                  {shortlistResults.map(renderPlayerMarketCard)}
                </div>
              )}
            </section>
          )}

          {listsSub === 'transfer-list' && (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {POS_FILTERS.map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => setPosFilter(pos)}
                    className={`min-h-[34px] px-3.5 text-xs font-semibold rounded-xl shrink-0 transition-colors cursor-pointer ${
                      posFilter === pos
                        ? 'bg-orange-500 text-white'
                        : 'bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300'
                    }`}
                  >
                    {pos === 'ALL' ? t('tr.allPositions') : translatePosFilter(pos, lang)}
                  </button>
                ))}
              </div>

              <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 divide-y divide-neutral-100 dark:divide-neutral-800/80 overflow-hidden">
                <div className="px-4 py-3 flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm">{t('tr.transferListTitle')}</span>
                  <div className="flex items-center gap-1 text-[11px]">
                    <span className="text-neutral-500 dark:text-neutral-400">{t('tr.loanDuration')}:</span>
                    {[1, 2].map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => setListLoanDuration(yr)}
                        className={`min-h-[28px] px-2 rounded-lg font-mono-num font-bold cursor-pointer ${
                          listLoanDuration === yr
                            ? 'bg-sky-500 text-white'
                            : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
                        }`}
                      >
                        {yr}S
                      </button>
                    ))}
                  </div>
                </div>
                {filteredSquad.map((player) => {
                  const squadIdx = squadIndexMap.get(player.id) ?? -1;
                  const isBench = squadIdx >= 11;
                  const minReached = userClub.squad.length <= 16;
                  const isLoanedIn = Boolean(player.loanInfo);
                  const chem = getPlayerChemistryInfo(player);
                  const avail = getPlayerAvailabilityStatus(player);
                  const askPrice =
                    player.askingPrice ?? Math.round((player.value * 0.95) / 100_000) * 100_000;
                  const interested = interestedByPlayerId.get(player.id) ?? [];

                  return (
                    <div
                      key={player.id}
                      role="button"
                      tabIndex={0}
                      aria-label={player.name}
                      onClick={() => openInspectForSquadPlayer(player)}
                      onKeyDown={(e) => handleCardKeyDown(e, () => openInspectForSquadPlayer(player))}
                      className="p-3.5 space-y-2.5 perf-list-item cursor-pointer hover:bg-neutral-50/75 dark:hover:bg-neutral-800/35 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <PlayerAvatar
                            name={player.name}
                            primaryColor={userClub.primaryColor}
                            secondaryColor={userClub.secondaryColor}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1 space-y-1 text-start">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-mono-num text-[11px] font-bold px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 shrink-0 ltr-nums">
                                #{player.shirtNumber}
                              </span>
                              <NationalityBadge nationality={player.nationality} compact />
                              <span dir="auto" className="font-semibold text-sm truncate">{player.name}</span>
                              {isLoanedIn && (
                                <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 text-[10px] font-bold shrink-0">
                                  {t('player.onLoanBadge')}
                                </span>
                              )}
                              {mlsCompliance.isMls && dpIdSet.has(player.id) && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px] font-bold shrink-0">
                                  {t('mls.dpActive')}
                                </span>
                              )}
                              <span
                                className={`px-1.5 py-0.5 rounded border font-mono-num text-[11px] font-bold shrink-0 ${getOvrBadgeClass(
                                  player.rating
                                )}`}
                              >
                                {player.rating}
                              </span>
                            </div>
                            <div className="text-xs text-neutral-500 dark:text-neutral-400">
                              {player.role} · {t('setup.ageUnit', { age: player.age })} ·{' '}
                              {isLoanedIn && player.loanInfo
                                ? t('player.onLoanDetail', {
                                    club: player.loanInfo.parentClubName,
                                    season: player.loanInfo.endSeason,
                                  })
                                : translateChemShort(player.monthsAtClub, chem.bonus, lang)}
                            </div>
                          </div>
                        </div>
                        {mlsCompliance.isMls && !isLoanedIn && onToggleDesignatedPlayer && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const err = onToggleDesignatedPlayer(player.id);
                              if (err) setFeedback({ type: 'err', text: err });
                            }}
                            className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold border shrink-0 cursor-pointer ${
                              dpIdSet.has(player.id)
                                ? 'bg-amber-500 text-white border-amber-500'
                                : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                            }`}
                          >
                            {t('mls.dpToggle')}
                          </button>
                        )}
                      </div>

                      {!isLoanedIn && (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div onClick={(e) => e.stopPropagation()}>
                            <StyledSelect
                              aria-label={`${player.name} ${t('player.availabilityStatus')}`}
                              value={avail}
                              onChange={(e) => {
                                const nextStatus = e.target.value as TransferAvailabilityStatus;
                                const err = onSetAvailability?.(player.id, nextStatus, askPrice);
                                if (err) setFeedback({ type: 'err', text: err });
                              }}
                              wrapperClassName="min-w-[165px]"
                              className="!h-9 !text-xs !font-semibold"
                            >
                              <option value="not-for-sale">{statusLabel('not-for-sale')}</option>
                              <option value="available-transfer">{statusLabel('available-transfer')}</option>
                              <option value="available-loan">{statusLabel('available-loan')}</option>
                              <option value="listed-by-request">{statusLabel('listed-by-request')}</option>
                              <option value="wants-to-leave">{statusLabel('wants-to-leave')}</option>
                              <option value="unhappy">{statusLabel('unhappy')}</option>
                            </StyledSelect>
                          </div>

                          {avail !== 'not-for-sale' && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="flex items-center gap-1 font-mono-num text-xs"
                            >
                              <span className="text-neutral-500 text-[11px]">{t('tr.askingPrice')}:</span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSetAvailability?.(
                                    player.id,
                                    avail,
                                    Math.max(400_000, askPrice - 500_000)
                                  );
                                }}
                                className="min-h-[30px] min-w-[30px] rounded-lg border border-neutral-200 dark:border-neutral-700 font-bold cursor-pointer"
                              >
                                -
                              </button>
                              <span className="font-bold text-neutral-900 dark:text-white ltr-nums px-1">
                                {formatCompactMoney(askPrice)}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSetAvailability?.(player.id, avail, askPrice + 500_000);
                                }}
                                className="min-h-[30px] min-w-[30px] rounded-lg border border-neutral-200 dark:border-neutral-700 font-bold cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {!isLoanedIn && avail !== 'not-for-sale' && (
                        <div className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center flex-wrap gap-1.5">
                          <span>{t('tr.interestedClubs')}:</span>
                          {interested.length > 0 ? (
                            interested.map((c) => (
                              <span
                                key={c.id}
                                className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 font-semibold"
                              >
                                {c.shortName}
                              </span>
                            ))
                          ) : (
                            <span>{t('tr.noInterestedClubs')}</span>
                          )}
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={minReached || !isBench || isLoanedIn}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLoanOut(player.id, player.name);
                          }}
                          className="min-h-[38px] px-3 rounded-xl border border-sky-300 dark:border-sky-800 text-sky-700 dark:text-sky-300 disabled:opacity-35 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {t('transfers.loanOut')} ({listLoanDuration}S)
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={minReached || isLoanedIn}
                          aria-label={t('transfers.sellAria', { name: player.name })}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSell(player.id, player.name);
                          }}
                          className="min-h-[38px] px-3 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 disabled:opacity-35 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <UserMinus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t('transfers.sell')}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </section>
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          TAB 4: MORE (Loans · History · Job Offers)
          ========================================================= */}
      {mainTab === 'more' && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800">
            {(
              [
                { id: 'loans', label: t('tr.subLoans'), count: userActiveLoans.length },
                { id: 'history', label: t('tr.subHistory'), count: 0 },
                { id: 'jobs', label: t('tr.subJobs'), count: pendingJobsCount },
              ] as const
            ).map((seg) => {
              const active = moreSub === seg.id;
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setMoreSub(seg.id)}
                  className={`min-h-[38px] px-2 text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    active
                      ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  <span className="truncate">{seg.label}</span>
                  {seg.count > 0 && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full font-mono-num text-[10px] font-bold ${
                        active
                          ? 'bg-orange-500 text-white'
                          : 'bg-neutral-300/80 dark:bg-neutral-700 text-neutral-800 dark:text-neutral-200'
                      }`}
                    >
                      {seg.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {moreSub === 'loans' && (
            <div className="space-y-4">
              <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
                <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2 font-semibold text-sm">
                  <span>{t('transfers.activeLoansTitle')}</span>
                  <span className="font-mono-num text-xs font-bold text-neutral-600 dark:text-neutral-300">
                    {userActiveLoans.length}
                  </span>
                </div>
                {userActiveLoans.length === 0 ? (
                  <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
                    {t('transfers.noLoans')}
                  </div>
                ) : (
                  <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                    {userActiveLoans.map((deal) => {
                      const isIncoming = deal.toClubId === userClub.id;
                      const liveClub = career.clubs[deal.toClubId];
                      const livePlayer =
                        liveClub?.squad.find((p) => p.id === (deal.playerId ?? deal.player.id)) ??
                        deal.player;
                      const duration = deal.durationSeasons ?? deal.seasonsRemaining;
                      const endSeason = deal.endSeason ?? deal.startedSeason + duration - 1;
                      const statusText =
                        deal.status === 'extended'
                          ? t('tr.loanStatusExtended')
                          : t('tr.loanStatusActive');

                      return (
                        <div
                          key={deal.id}
                          role="button"
                          tabIndex={0}
                          aria-label={livePlayer.name}
                          onClick={() => openInspectForLoan(deal, livePlayer)}
                          onKeyDown={(e) =>
                            handleCardKeyDown(e, () => openInspectForLoan(deal, livePlayer))
                          }
                          className="p-4 space-y-2.5 cursor-pointer hover:bg-neutral-50/75 dark:hover:bg-neutral-800/35 transition-colors"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5 min-w-0 flex-1">
                              <PlayerAvatar
                                name={livePlayer.name}
                                primaryColor={liveClub?.primaryColor}
                                secondaryColor={liveClub?.secondaryColor}
                                size="sm"
                              />
                              <div className="min-w-0 space-y-0.5 flex-1">
                                <div className="font-semibold text-sm truncate flex items-center gap-1.5 flex-wrap">
                                  <NationalityBadge nationality={livePlayer.nationality} compact />
                                  <span dir="auto" className="truncate">{livePlayer.name}</span>
                                  <span
                                    className={`px-1.5 py-0.5 rounded border font-mono-num text-[10px] font-bold shrink-0 ${getOvrBadgeClass(
                                      livePlayer.rating
                                    )}`}
                                  >
                                    {livePlayer.rating} {livePlayer.position}
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 text-[10px] font-bold">
                                    {statusText}
                                  </span>
                                </div>
                                <div className="text-xs text-neutral-600 dark:text-neutral-300">
                                  {isIncoming
                                    ? t('transfers.loanInFrom', { club: deal.fromClubName })
                                    : t('transfers.loanOutTo', { club: deal.toClubName })}
                                </div>
                              </div>
                            </div>
                            <span className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 shrink-0">
                              {t('tr.loanRemaining', { rem: deal.seasonsRemaining, total: duration })}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-[11px] text-neutral-500 dark:text-neutral-400 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl p-2.5">
                            <div>
                              <div className="font-semibold text-neutral-700 dark:text-neutral-300">
                                {t('tr.loanStartEnd', {
                                  startSeason: deal.startedSeason,
                                  startMd: deal.startMatchday ?? 1,
                                  endSeason,
                                })}
                              </div>
                              <div>
                                {t('tr.loanDuration')}: {t('tr.seasonsUnit', { count: duration })}
                              </div>
                            </div>
                            <div className="text-end font-mono-num">
                              <div className="font-semibold text-neutral-700 dark:text-neutral-300">
                                {t('tr.loanStatsLine', {
                                  apps: livePlayer.appearances,
                                  goals: livePlayer.goals,
                                  assists: livePlayer.assists,
                                })}
                              </div>
                              {deal.loanFee > 0 && (
                                <div className="ltr-nums">{formatMoney(deal.loanFee)}</div>
                              )}
                            </div>
                          </div>

                          {(deal.conditions || deal.conditionsFa) && (
                            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                              <span className="font-semibold text-neutral-700 dark:text-neutral-300">
                                {t('tr.loanConditions')}:
                              </span>{' '}
                              {lang === 'fa' ? deal.conditionsFa ?? deal.conditions : deal.conditions}
                            </div>
                          )}

                          <div className="flex flex-wrap gap-2 pt-0.5">
                            {!isIncoming && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRecall(deal.id);
                                }}
                                className="flex-1 min-h-[38px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
                              >
                                {t('transfers.recall')}
                              </button>
                            )}
                            {onExtendLoan && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleExtendLoan(deal.id);
                                }}
                                className="flex-1 min-h-[38px] px-3 rounded-xl border border-sky-300 dark:border-sky-800 text-sky-700 dark:text-sky-300 text-xs font-semibold cursor-pointer"
                              >
                                {t('tr.loanExtendBtn')}
                              </button>
                            )}
                            {isIncoming && deal.buyOptionFee && (
                              <button
                                type="button"
                                disabled={userClub.budget < deal.buyOptionFee}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleBuyOption(deal.id);
                                }}
                                className="flex-1 min-h-[38px] px-3 rounded-xl bg-orange-500 text-white disabled:opacity-40 text-xs font-semibold cursor-pointer ltr-nums"
                              >
                                {t('transfers.triggerBuy', { fee: formatMoney(deal.buyOptionFee) })}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
                <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2 font-semibold text-sm">
                  <span className="inline-flex items-center gap-1.5">
                    <History className="w-4 h-4 text-neutral-500" aria-hidden="true" />
                    <span>{t('tr.loanHistoryTitle')}</span>
                  </span>
                  <span className="font-mono-num text-xs font-bold text-neutral-500">
                    {loanHistory.length}
                  </span>
                </div>
                {loanHistory.length === 0 ? (
                  <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
                    {t('tr.noLoanHistory')}
                  </div>
                ) : (
                  <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                    {loanHistory.map((deal) => {
                      const statusBadge =
                        deal.status === 'converted-permanent'
                          ? {
                              label: t('tr.loanStatusPermanent'),
                              cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
                            }
                          : deal.status === 'cancelled'
                            ? {
                                label: t('tr.loanStatusCancelled'),
                                cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
                              }
                            : deal.status === 'extended'
                              ? {
                                  label: t('tr.loanStatusExtended'),
                                  cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
                                }
                              : {
                                  label: t('tr.loanStatusCompleted'),
                                  cls: 'bg-neutral-500/15 text-neutral-700 dark:text-neutral-300',
                                };
                      return (
                        <div key={deal.id} className="p-3.5 space-y-1 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <NationalityBadge nationality={deal.player.nationality} compact />
                              <span className="font-semibold truncate">{deal.player.name}</span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${statusBadge.cls}`}
                              >
                                {statusBadge.label}
                              </span>
                            </div>
                            <span className="font-mono-num text-[10px] text-neutral-400 shrink-0">
                              S{deal.startedSeason}→S
                              {deal.resolvedSeason ?? deal.endSeason ?? deal.startedSeason}
                            </span>
                          </div>
                          <div className="text-neutral-500 dark:text-neutral-400 truncate">
                            {deal.fromClubName} → {deal.toClubName}
                          </div>
                          {(deal.resolutionNote || deal.resolutionNoteFa) && (
                            <div className="text-[11px] text-neutral-600 dark:text-neutral-300">
                              {lang === 'fa'
                                ? deal.resolutionNoteFa ?? deal.resolutionNote
                                : deal.resolutionNote}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}

          {moreSub === 'history' && (
            <div className="space-y-4">
              <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
                <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center gap-2 font-semibold text-sm">
                  <History className="w-4 h-4 text-neutral-500" aria-hidden="true" />
                  <span>{t('tr.transferHistoryTitle')}</span>
                </div>
                {historyLog.length === 0 ? (
                  <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
                    {t('tr.noHistoryLog')}
                  </div>
                ) : (
                  <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                    {historyLog.map((entry) => {
                      const st = offerStatusMeta(entry.status);
                      return (
                        <div
                          key={entry.id}
                          role="button"
                          tabIndex={0}
                          aria-label={entry.playerName}
                          onClick={() => openInspectForOffer(entry)}
                          onKeyDown={(e) => handleCardKeyDown(e, () => openInspectForOffer(entry))}
                          className="p-3.5 space-y-1.5 text-xs cursor-pointer hover:bg-neutral-50/75 dark:hover:bg-neutral-800/35 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="font-semibold flex items-center gap-1.5 min-w-0">
                              <NationalityBadge nationality={entry.playerNationality} compact />
                              <span dir="auto" className="truncate">{entry.playerName}</span>
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${st.cls}`}>
                                {st.label}
                              </span>
                            </div>
                            <span className="font-mono-num font-bold ltr-nums shrink-0">
                              {formatMoney(entry.fee)}
                            </span>
                          </div>
                          <div className="text-neutral-500 dark:text-neutral-400 truncate">
                            {entry.fromClubName} → {entry.toClubName}
                          </div>
                          {renderOfferHistory(entry)}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
                <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center gap-2 font-semibold text-sm">
                  <Newspaper className="w-4 h-4 text-neutral-500" aria-hidden="true" />
                  <span>{t('transfers.worldNewsTitle')}</span>
                </div>
                {news.length === 0 ? (
                  <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
                    {t('transfers.noNewsYet')}
                  </div>
                ) : (
                  <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                    {news.map((item) => (
                      <div
                        key={item.id}
                        className="px-4 py-3 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-sm truncate">
                            {item.playerName}{' '}
                            <span className="text-xs font-mono-num text-neutral-500 dark:text-neutral-400">
                              ({item.rating} {item.position})
                            </span>
                          </div>
                          <div className="text-neutral-500 dark:text-neutral-400 truncate">
                            {item.fromClubName} → {item.toClubName} ·{' '}
                            {item.type === 'loan'
                              ? t('transfers.loanTag')
                              : t('transfers.permanentTag')}
                          </div>
                        </div>
                        <div className="text-end font-mono-num shrink-0">
                          <div className="font-bold ltr-nums">{formatCompactMoney(item.fee)}</div>
                          <div className="text-[10px] text-neutral-400">
                            S{item.season} MD{item.matchday}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {moreSub === 'jobs' && (
            <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
              <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <Briefcase className="w-4 h-4 text-neutral-500" aria-hidden="true" />
                  <span>{t('tr.jobOffersTitle')}</span>
                </div>
                <span className="font-mono-num text-xs font-bold text-neutral-600 dark:text-neutral-300">
                  {pendingJobsCount}
                </span>
              </div>
              {activeManagerOffers.length === 0 ? (
                <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  {t('tr.noJobOffers')}
                </div>
              ) : (
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                  {activeManagerOffers.map((offer: ManagerJobOffer) => {
                    const isNeg = negotiatingJobId === offer.id;
                    return (
                      <div key={offer.id} className="p-4 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <ClubCrest
                              shortName={offer.clubShortName}
                              primaryColor={offer.primaryColor}
                              secondaryColor={offer.secondaryColor}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="font-semibold text-sm truncate">{offer.clubName}</div>
                              <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                                {offer.leagueName} · {t('tr.jobRank')} #{offer.leagueRank}
                              </div>
                            </div>
                          </div>
                          <span className="font-mono-num text-xs font-bold text-neutral-900 dark:text-white shrink-0 ltr-nums">
                            {t('tr.jobSalaryYears', {
                              salary: formatMoney(offer.proposedSalary),
                              years: offer.contractYears,
                            })}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-center font-mono-num text-xs">
                          <div className="p-2 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                            <div className="font-bold">{offer.clubReputation}</div>
                            <div className="text-[10px] text-neutral-500">{t('tr.jobRep')}</div>
                          </div>
                          <div className="p-2 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                            <div className="font-bold">{offer.squadOvr}</div>
                            <div className="text-[10px] text-neutral-500">{t('tr.jobSquadOvr')}</div>
                          </div>
                          <div className="p-2 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                            <div className="font-bold truncate">
                              {lang === 'fa' ? offer.financialStatusFa : offer.financialStatus}
                            </div>
                            <div className="text-[10px] text-neutral-500">{t('tr.jobFinances')}</div>
                          </div>
                        </div>

                        <div className="text-xs text-neutral-600 dark:text-neutral-300 space-y-0.5">
                          <div>
                            <span className="text-neutral-500">{t('mgr.boardTarget')}:</span>{' '}
                            <strong>
                              {lang === 'fa' ? offer.boardExpectationFa : offer.boardExpectation}
                            </strong>
                          </div>
                          <p className="text-neutral-500 dark:text-neutral-400 leading-snug">
                            {lang === 'fa' ? offer.reasonFa : offer.reason}
                          </p>
                        </div>

                        {isNeg && (
                          <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/70 space-y-2.5 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span>{t('tr.desiredSalary')}</span>
                              <div className="flex items-center gap-1.5 font-mono-num">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setJobSalaryDraft((v) => Math.max(18_000, v - 3_000))
                                  }
                                  className="min-h-[32px] min-w-[32px] rounded-lg border border-neutral-300 dark:border-neutral-700 font-bold cursor-pointer"
                                >
                                  -
                                </button>
                                <span className="font-bold w-20 text-center ltr-nums">
                                  {formatMoney(jobSalaryDraft)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setJobSalaryDraft((v) => v + 3_000)}
                                  className="min-h-[32px] min-w-[32px] rounded-lg border border-neutral-300 dark:border-neutral-700 font-bold cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span>{t('tr.desiredYears')}</span>
                              <div className="flex items-center gap-1">
                                {[1, 2, 3, 4, 5].map((yr) => (
                                  <button
                                    key={yr}
                                    type="button"
                                    onClick={() => setJobYearsDraft(yr)}
                                    className={`min-h-[30px] min-w-[30px] rounded-lg font-mono-num font-bold cursor-pointer ${
                                      jobYearsDraft === yr
                                        ? 'bg-orange-500 text-white'
                                        : 'bg-neutral-200 dark:bg-neutral-700'
                                    }`}
                                  >
                                    {yr}Y
                                  </button>
                                ))}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                if (!onNegotiateManagerOffer) return;
                                const res = onNegotiateManagerOffer(
                                  offer.id,
                                  jobSalaryDraft,
                                  jobYearsDraft
                                );
                                setFeedback({
                                  type: res.accepted ? 'ok' : 'err',
                                  text: lang === 'fa' ? res.messageFa : res.messageEn,
                                });
                                setNegotiatingJobId(null);
                              }}
                              className="w-full h-9 rounded-lg bg-orange-500 text-white font-semibold cursor-pointer"
                            >
                              {t('tr.sendTerms')}
                            </button>
                          </div>
                        )}

                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              if (!onAcceptManagerOffer) return;
                              const res = onAcceptManagerOffer(offer.id);
                              if (res.error) setFeedback({ type: 'err', text: res.error });
                            }}
                            className="min-h-[38px] px-2 rounded-xl bg-orange-500 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('tr.acceptJob')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (isNeg) setNegotiatingJobId(null);
                              else {
                                setNegotiatingJobId(offer.id);
                                setJobSalaryDraft(
                                  Math.round((offer.proposedSalary * 1.1) / 1_000) * 1_000
                                );
                                setJobYearsDraft(offer.contractYears);
                              }
                            }}
                            className="min-h-[38px] px-2 rounded-xl border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('tr.negotiateJob')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onRejectManagerOffer?.(offer.id)}
                            className="min-h-[38px] px-2 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-[11px] font-semibold cursor-pointer"
                          >
                            {t('tr.rejectJob')}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* =========================================================
          FILTER BOTTOM SHEET
          ========================================================= */}
      <TransferFilterSheet
        open={filterSheetOpen}
        filters={advFilters}
        leagues={activeLeagues}
        clubs={opponentClubs}
        resultCount={worldResults.length}
        onUpdate={handleUpdateAdvFilters}
        onReset={handleResetFilters}
        onClose={() => setFilterSheetOpen(false)}
      />

      {/* =========================================================
          TRANSFER / LOAN BID SLIDE-UP SHEET (preserves scroll position)
          ========================================================= */}
      {requestTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs"
          onClick={() => setRequestTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('tr.requestTransferBtn')}
            className="w-full max-w-lg max-h-[86dvh] overflow-y-auto bg-white dark:bg-neutral-900 rounded-t-3xl border-t border-neutral-200 dark:border-neutral-800 px-4 pt-3 pb-5 pb-safe space-y-4 animate-sheet-up shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 rounded-full bg-neutral-300 dark:bg-neutral-700 mx-auto" />

            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <PlayerAvatar
                  name={requestTarget.player.name}
                  primaryColor={
                    requestTarget.clubId ? career.clubs[requestTarget.clubId]?.primaryColor : undefined
                  }
                  size="md"
                />
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <NationalityBadge nationality={requestTarget.player.nationality} compact />
                    <h3 className="font-display text-lg font-bold truncate">
                      {requestTarget.player.name}
                    </h3>
                    <span
                      className={`px-1.5 py-0.5 rounded border font-mono-num text-[11px] font-bold shrink-0 ${getOvrBadgeClass(
                        requestTarget.player.rating
                      )}`}
                    >
                      {requestTarget.player.rating}
                    </span>
                  </div>
                  <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                    {requestTarget.clubName} · {requestTarget.player.role} ·{' '}
                    {t('setup.ageUnit', { age: requestTarget.player.age })}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRequestTarget(null)}
                aria-label={t('tactics.cancel')}
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800">
              <button
                type="button"
                onClick={() => {
                  setBidDealType('permanent');
                  setBidFee(requestTarget.askingPrice);
                }}
                className={`min-h-[38px] text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                  bidDealType === 'permanent'
                    ? 'bg-orange-500 text-white'
                    : 'text-neutral-600 dark:text-neutral-300'
                }`}
              >
                {t('transfers.permanentDeal')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setBidDealType('loan');
                  setBidFee(requestTarget.loanFee);
                }}
                className={`min-h-[38px] text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                  bidDealType === 'loan'
                    ? 'bg-orange-500 text-white'
                    : 'text-neutral-600 dark:text-neutral-300'
                }`}
              >
                {t('transfers.loanDeal')}
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-neutral-500 dark:text-neutral-400">
                  {bidDealType === 'loan' ? t('transfers.loanFee') : t('transfers.transferFee')}
                </span>
                <div className="flex items-center gap-1.5 font-mono-num">
                  <button
                    type="button"
                    onClick={() =>
                      setBidFee((prev) =>
                        Math.max(200_000, Math.round((prev * 0.9) / 100_000) * 100_000)
                      )
                    }
                    className="min-h-[36px] min-w-[36px] rounded-lg border border-neutral-200 dark:border-neutral-700 font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="font-bold w-24 text-center ltr-nums">
                    {formatMoney(bidFee)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setBidFee((prev) => Math.round((prev * 1.1) / 100_000) * 100_000)
                    }
                    className="min-h-[36px] min-w-[36px] rounded-lg border border-neutral-200 dark:border-neutral-700 font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-neutral-500 dark:text-neutral-400">
                  {t('transfers.weeklyWage')}
                </span>
                <div className="flex items-center gap-1.5 font-mono-num">
                  <button
                    type="button"
                    onClick={() => setBidWage((prev) => Math.max(10_000, prev - 5_000))}
                    className="min-h-[36px] min-w-[36px] rounded-lg border border-neutral-200 dark:border-neutral-700 font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="font-bold w-24 text-center ltr-nums">
                    {formatMoney(bidWage)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setBidWage((prev) => prev + 5_000)}
                    className="min-h-[36px] min-w-[36px] rounded-lg border border-neutral-200 dark:border-neutral-700 font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {bidDealType === 'permanent' ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-neutral-500 dark:text-neutral-400">
                      {t('transfers.contractYears')}
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((yr) => (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => setBidYears(yr)}
                          className={`min-h-[34px] min-w-[34px] rounded-lg font-mono-num font-bold cursor-pointer ${
                            bidYears === yr
                              ? 'bg-orange-500 text-white'
                              : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                          }`}
                        >
                          {yr}Y
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-neutral-500 dark:text-neutral-400">
                      {t('tr.playerExchange')}
                    </label>
                    <StyledSelect
                      value={exchangePlayerId}
                      onChange={(e) => setExchangePlayerId(e.target.value)}
                    >
                      <option value="">{t('tr.noExchange')}</option>
                      {exchangeCandidates.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.role} · {p.rating} {t('setup.ovr')} · {formatCompactMoney(p.value)})
                        </option>
                      ))}
                    </StyledSelect>
                  </div>

                  {mlsCompliance.isMls && (
                    <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700 space-y-1">
                      <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
                        <input
                          type="checkbox"
                          checked={registerMlsDp}
                          disabled={!registerMlsDp && mlsCompliance.dpCount >= mlsCompliance.maxDps}
                          onChange={(e) => setRegisterMlsDp(e.target.checked)}
                          className="accent-orange-500 w-4 h-4"
                        />
                        <span>
                          {t('mls.registerDpCheck')} ({mlsCompliance.dpCount}/{mlsCompliance.maxDps})
                        </span>
                      </label>
                      <p className="text-[10px] text-neutral-500 dark:text-neutral-400">
                        {t('mls.dpRuleHint')}
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-neutral-500 dark:text-neutral-400">
                      {t('tr.loanDuration')}
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 2].map((yr) => (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => setBidLoanDuration(yr)}
                          className={`min-h-[34px] px-3 rounded-lg font-mono-num font-bold cursor-pointer ${
                            bidLoanDuration === yr
                              ? 'bg-orange-500 text-white'
                              : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                          }`}
                        >
                          {t('tr.seasonsUnit', { count: yr })}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeBuyClause}
                        onChange={(e) => setIncludeBuyClause(e.target.checked)}
                        className="accent-orange-500 w-4 h-4"
                      />
                      <span>{t('tr.includeBuyClause')}</span>
                    </label>
                    {includeBuyClause && (
                      <span className="font-mono-num font-bold text-neutral-900 dark:text-white ltr-nums">
                        {formatMoney(bidBuyClause)}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={userClub.budget < bidFee}
              onClick={handleSubmitWorldBid}
              className="w-full h-12 rounded-2xl bg-orange-500 hover:bg-orange-400 active:scale-[0.98] disabled:bg-neutral-200 dark:disabled:bg-neutral-800 disabled:text-neutral-400 text-white text-sm font-semibold cursor-pointer disabled:cursor-not-allowed transition-transform"
            >
              {t('transfers.submitOffer', { total: formatMoney(bidFee) })}
            </button>
          </div>
        </div>
      )}

      {/* Player Profile Bottom Sheet */}
      <PlayerProfileSheet
        player={inspectedDetails?.player ?? null}
        clubName={inspectedDetails?.clubName ?? ''}
        leagueName={inspectedDetails?.leagueName}
        clubPrimaryColor={inspectedDetails?.clubPrimaryColor}
        clubSecondaryColor={inspectedDetails?.clubSecondaryColor}
        isShortlisted={inspectedDetails?.isShortlisted ?? false}
        isOwnClub={inspectedDetails?.isOwnClub ?? false}
        availabilityStatus={inspectedDetails?.availabilityStatus}
        loanEligible={inspectedDetails?.loanEligible ?? false}
        activeOffer={inspectedDetails?.activeOffer}
        onToggleShortlist={onToggleShortlist}
        onMakeOffer={
          inspectedDetails?.worldResult
            ? () => {
                const target = inspectedDetails.worldResult!;
                setInspectedTarget(null);
                openWorldRequestModal(target, 'permanent');
              }
            : undefined
        }
        onRequestLoan={
          inspectedDetails?.worldResult
            ? () => {
                const target = inspectedDetails.worldResult!;
                setInspectedTarget(null);
                openWorldRequestModal(target, 'loan');
              }
            : undefined
        }
        onViewTalks={(offer) => {
          setInspectedTarget(null);
          setMainTab('deals');
          setDealsSub('outgoing');
          setDealTypeFilter('all');
          setExpandedHistoryIds((prev) => ({ ...prev, [offer.id]: true }));
        }}
        onClose={() => setInspectedTarget(null)}
      />
    </div>
  );
});
