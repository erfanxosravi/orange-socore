import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  Bookmark,
  Briefcase,
  Check,
  ChevronDown,
  ChevronUp,
  Handshake,
  History,
  Newspaper,
  Search,
  Sparkles,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import { getClubHarmony, getPlayerChemistryInfo } from '../engine/harmony';
import { translateChemShort, translatePosFilter } from '../engine/i18n';
import { MLS_WEEKLY_SALARY_CAP, getMlsRosterCompliance } from '../engine/mlsAndCups';
import { ALL_COUNTRY_CODES, getCountryName } from '../engine/nationality';
import { formatMoney } from '../engine/season';
import {
  getInterestedClubsForPlayer,
  getPlayerAvailabilityStatus,
  searchAllWorldPlayers,
  type SubmitOutgoingOfferParams,
  type WorldPlayerSearchResult,
} from '../engine/transferRequests';
import type {
  CareerState,
  Club,
  ContractOffer,
  ManagerJobOffer,
  Position,
  TransferAvailabilityStatus,
  TransferOffer,
  TransferOfferStatus,
  TransferTarget,
} from '../engine/types';
import { ClubCrest } from './ClubCrest';
import { useLanguage } from './LanguageContext';
import { NationalityBadge } from './NationalityBadge';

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

type MarketTab =
  | 'requests'
  | 'incoming'
  | 'outgoing'
  | 'list'
  | 'loans'
  | 'search'
  | 'shortlist'
  | 'history'
  | 'jobs';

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
  const [tab, setTab] = useState<MarketTab>('search');
  const [posFilter, setPosFilter] = useState<'ALL' | Position>('ALL');
  const [natFilter, setNatFilter] = useState<string>('ALL');
  const [clubFilter, setClubFilter] = useState<string>('ALL');
  const [minOvrFilter, setMinOvrFilter] = useState<number>(0);
  const [availFilter, setAvailFilter] = useState<'ALL' | 'available-transfer' | 'available-loan'>('ALL');
  const [query, setQuery] = useState('');
  const [dealTypeFilter, setDealTypeFilter] = useState<'all' | 'permanent' | 'loan'>('all');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Request / Bid Modal state for any player in the world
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

  // Inline counteroffer drafts per offerId
  const [counterDraftId, setCounterDraftId] = useState<string | null>(null);
  const [counterFeeDraft, setCounterFeeDraft] = useState<number>(0);
  const [expandedHistoryIds, setExpandedHistoryIds] = useState<Record<string, boolean>>({});

  // Job offer negotiation state
  const [negotiatingJobId, setNegotiatingJobId] = useState<string | null>(null);
  const [jobSalaryDraft, setJobSalaryDraft] = useState<number>(40_000);
  const [jobYearsDraft, setJobYearsDraft] = useState<number>(3);

  const deferredQuery = useDeferredValue(query);
  const [visibleSearchLimit, setVisibleSearchLimit] = useState<number>(initialSearchBatchSize);

  useEffect(() => {
    setVisibleSearchLimit(initialSearchBatchSize);
  }, [deferredQuery, natFilter, posFilter, clubFilter, minOvrFilter, availFilter, initialSearchBatchSize]);

  const userClub = career.clubs[career.userClubId];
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
  const shortlistIds = useMemo(() => new Set(career.shortlistPlayerIds ?? []), [career.shortlistPlayerIds]);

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
  const activeManagerOffers = useMemo(
    () => managerOffers.filter((o) => o.status === 'pending' || o.status === 'negotiated'),
    [managerOffers]
  );
  const pendingJobsCount = activeManagerOffers.length;

  const worldResults = useMemo(() => {
    if (tab !== 'search') return [];
    return searchAllWorldPlayers(
      career,
      {
        query: deferredQuery,
        nationality: natFilter,
        position: posFilter,
        clubId: clubFilter,
        minRating: minOvrFilter,
        availability: availFilter,
      },
      lang
    );
  }, [tab, career, deferredQuery, natFilter, posFilter, clubFilter, minOvrFilter, availFilter, lang]);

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
    if (tab !== 'shortlist') return [];
    return searchAllWorldPlayers(
      career,
      {
        availability: 'shortlist',
        includeUserClub: false,
      },
      lang
    );
  }, [tab, career, lang]);

  const squadIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    userClub.squad.forEach((p, idx) => map.set(p.id, idx));
    return map;
  }, [userClub.squad]);

  const filteredSquad = useMemo(() => {
    if (tab !== 'list') return [];
    const q = deferredQuery.trim().toLowerCase();
    return userClub.squad.filter((p) => {
      if (posFilter !== 'ALL' && p.position !== posFilter) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [tab, userClub.squad, posFilter, deferredQuery]);

  const interestedByPlayerId = useMemo(() => {
    const map = new Map<string, Club[]>();
    if (tab !== 'list') return map;
    for (const player of filteredSquad) {
      if (getPlayerAvailabilityStatus(player) !== 'not-for-sale') {
        map.set(player.id, getInterestedClubsForPlayer(career, player));
      }
    }
    return map;
  }, [tab, career, filteredSquad]);

  const allClubsSorted = useMemo(
    () =>
      Object.values(career.clubs)
        .filter((c) => c.id !== userClub.id)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [career.clubs, userClub.id]
  );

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
          cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
        };
      case 'rejected':
        return {
          label: t('tr.offerRejected'),
          cls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
        };
      case 'countered':
        return {
          label: t('tr.offerCountered'),
          cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
        };
      case 'expired':
        return {
          label: t('tr.offerExpired'),
          cls: 'bg-neutral-500/15 text-neutral-600 dark:text-neutral-400',
        };
      default:
        return {
          label: t('tr.offerPending'),
          cls: 'bg-orange-500/15 text-orange-700 dark:text-orange-300',
        };
    }
  };

  const openWorldRequestModal = (item: WorldPlayerSearchResult) => {
    setRequestTarget(item);
    setBidDealType('permanent');
    setBidFee(item.askingPrice);
    setBidWage(Math.max(10_000, Math.round((item.player.wage * 1.1) / 1_000) * 1_000));
    setBidYears(3);
    setBidLoanDuration(1);
    setBidBuyClause(item.buyOptionFee);
    setIncludeBuyClause(true);
    setExchangePlayerId('');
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
      });
      if (res.error) {
        setFeedback({ type: 'err', text: res.error });
      } else if (res.offer) {
        const msg = (lang === 'fa' ? res.offer.summaryNoteFa : res.offer.summaryNote) ?? t('tr.offerPending');
        setFeedback({
          type: res.offer.status === 'rejected' ? 'err' : 'ok',
          text: msg,
        });
        setRequestTarget(null);
        if (res.offer.status === 'countered' || res.offer.status === 'pending') {
          setTab('outgoing');
        }
      }
      return;
    }

    // Fallback to legacy market negotiation if outgoing callback not supplied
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
      <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 space-y-1.5">
        <button
          type="button"
          onClick={() => toggleExpandHistory(offer.id)}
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
                  <strong className="font-mono-num text-orange-600 dark:text-orange-400 me-1">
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

  const tabItems: { id: MarketTab; label: string; badge?: number }[] = [
    { id: 'search', label: t('tr.tabSearch') },
    { id: 'requests', label: t('tr.tabRequests'), badge: pendingRequestsCount },
    { id: 'incoming', label: t('tr.tabIncoming'), badge: pendingIncomingCount },
    { id: 'outgoing', label: t('tr.tabOutgoing'), badge: activeOutgoingCount },
    { id: 'list', label: t('tr.tabList') },
    { id: 'loans', label: t('tr.tabLoans'), badge: userActiveLoans.length },
    { id: 'shortlist', label: t('tr.tabShortlist'), badge: shortlistIds.size },
    { id: 'history', label: t('tr.tabHistory') },
    { id: 'jobs', label: t('tr.tabJobs'), badge: pendingJobsCount },
  ];

  const exchangeCandidates = useMemo(
    () => userClub.squad.filter((p) => !p.injury).sort((a, b) => a.rating - b.rating),
    [userClub.squad]
  );

  return (
    <div className="space-y-4">
      {/* Header & Budget Bar */}
      <div className="space-y-2.5">
        <div className="flex items-end justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-bold">{t('transfers.title')}</h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
              {t('transfers.budgetLabel')}{' '}
              <strong className="font-mono-num text-orange-600 dark:text-orange-400 ltr-nums">
                {formatMoney(userClub.budget)}
              </strong>{' '}
              · <span className="ltr-nums">{userClub.squad.length}/28</span> ·{' '}
              {t('transfers.harmonyLabel')}{' '}
              <strong className="font-mono-num text-orange-600 dark:text-orange-400">
                {harmony.harmonyScore}%
              </strong>
            </p>
          </div>
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400 whitespace-nowrap shrink-0">
            {t('transfers.weeklyRefresh')}
          </span>
        </div>

        {/* Organized 9-Section Transfer & Career Navigation */}
        <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-neutral-200/80 dark:bg-neutral-800">
          {tabItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setCounterDraftId(null);
                }}
                className={`min-h-[38px] px-2.5 text-[11px] font-semibold rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                <span>{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full font-mono-num text-[10px] font-bold ${
                      active
                        ? 'bg-orange-500 text-white'
                        : 'bg-orange-500/20 text-orange-700 dark:text-orange-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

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

      {feedback && (
        <div
          role="status"
          className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 ${
            feedback.type === 'ok'
              ? 'bg-orange-50 dark:bg-orange-950/40 border-orange-300 dark:border-orange-700 text-orange-900 dark:text-orange-200'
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

      {/* REQUEST ANY PLAYER BID MODAL */}
      {requestTarget && (
        <section className="border-2 border-orange-500/70 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 space-y-0.5">
              <div className="text-xs font-semibold text-orange-600 dark:text-orange-400 flex items-center gap-1.5">
                <Handshake className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('tr.requestTransferBtn')}</span>
              </div>
              <h3 className="font-display text-lg font-bold truncate flex items-center gap-2">
                <NationalityBadge nationality={requestTarget.player.nationality} compact />
                <span className="truncate">{requestTarget.player.name}</span>
                <span className="text-xs font-mono-num text-orange-600 dark:text-orange-400 shrink-0">
                  {requestTarget.player.rating} {t('setup.ovr')}
                </span>
              </h3>
              <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                {requestTarget.clubName} · {requestTarget.player.role} ·{' '}
                {t('setup.ageUnit', { age: requestTarget.player.age })}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setRequestTarget(null)}
              aria-label={t('tactics.cancel')}
              className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-neutral-400 hover:text-neutral-600 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800">
            <button
              type="button"
              onClick={() => {
                setBidDealType('permanent');
                setBidFee(requestTarget.askingPrice);
              }}
              className={`min-h-[38px] text-xs font-semibold rounded-lg cursor-pointer ${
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
              className={`min-h-[38px] text-xs font-semibold rounded-lg cursor-pointer ${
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
                <span className="font-bold w-24 text-center ltr-nums">{formatMoney(bidFee)}</span>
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
              <span className="text-neutral-500 dark:text-neutral-400">{t('transfers.weeklyWage')}</span>
              <div className="flex items-center gap-1.5 font-mono-num">
                <button
                  type="button"
                  onClick={() => setBidWage((prev) => Math.max(10_000, prev - 5_000))}
                  className="min-h-[36px] min-w-[36px] rounded-lg border border-neutral-200 dark:border-neutral-700 font-bold cursor-pointer"
                >
                  -
                </button>
                <span className="font-bold w-24 text-center ltr-nums">{formatMoney(bidWage)}</span>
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
                            : 'bg-neutral-100 dark:bg-neutral-800'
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
                  <select
                    value={exchangePlayerId}
                    onChange={(e) => setExchangePlayerId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-medium"
                  >
                    <option value="">{t('tr.noExchange')}</option>
                    {exchangeCandidates.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.role} · {p.rating} {t('setup.ovr')} · {formatMoney(p.value)})
                      </option>
                    ))}
                  </select>
                </div>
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
                            : 'bg-neutral-100 dark:bg-neutral-800'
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
                    <span className="font-mono-num font-bold text-orange-600 dark:text-orange-400 ltr-nums">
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
            className="w-full h-11 rounded-xl bg-orange-500 hover:bg-orange-400 active:scale-[0.98] disabled:bg-neutral-200 dark:disabled:bg-neutral-800 disabled:text-neutral-400 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
          >
            {t('transfers.submitOffer', { total: formatMoney(bidFee) })}
          </button>
        </section>
      )}

      {/* TAB: PLAYER TRANSFER REQUESTS */}
      {tab === 'requests' && (
        <div className="space-y-4">
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <AlertCircle className="w-4 h-4 text-amber-500" aria-hidden="true" />
                <span>{t('tr.playerRequestsTitle')}</span>
              </div>
              <span className="font-mono-num text-xs font-bold text-orange-600 dark:text-orange-400">
                {pendingRequestsCount}
              </span>
            </div>
            {playerRequests.length === 0 ? (
              <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
                {t('tr.noPlayerRequests')}
              </div>
            ) : (
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                {playerRequests.map((req) => (
                  <div key={req.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-sm flex items-center gap-1.5">
                          <NationalityBadge nationality={req.playerNationality} compact />
                          <span className="truncate">{req.playerName}</span>
                          <span className="font-mono-num text-xs text-orange-600 dark:text-orange-400">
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
                          onClick={() => {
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
                          onClick={() => {
                            const res = onResolvePlayerRequest(req.id, 'negotiate-role');
                            setFeedback({
                              type: res.success ? 'ok' : 'err',
                              text: lang === 'fa' ? res.messageFa : res.messageEn,
                            });
                          }}
                          className="min-h-[38px] px-2 rounded-xl border border-orange-300 dark:border-orange-800 text-orange-700 dark:text-orange-300 text-[11px] font-semibold cursor-pointer"
                        >
                          {t('tr.negotiateRole')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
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
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB: INCOMING OFFERS */}
      {tab === 'incoming' && (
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
                className={`min-h-[38px] text-xs font-semibold rounded-lg cursor-pointer ${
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
                  return (
                    <div key={offer.id} className="p-4 space-y-2.5 perf-list-item">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <NationalityBadge nationality={offer.playerNationality} compact />
                            <span className="font-semibold text-sm truncate">{offer.playerName}</span>
                            <span className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 font-mono-num text-[10px] font-bold">
                              {offer.playerRating} {offer.playerPosition}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 text-[10px] font-bold">
                              {offer.dealType === 'loan' ? t('tr.dealTypeLoan') : t('tr.dealTypePermanent')}
                            </span>
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${st.cls}`}>
                              {st.label}
                            </span>
                          </div>
                          <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                            {offer.toClubName} ·{' '}
                            <strong className="font-mono-num text-orange-600 dark:text-orange-400 ltr-nums">
                              {formatMoney(offer.counterFee ?? offer.fee)}
                            </strong>
                            {offer.buyOptionFee ? ` · Buy ${formatMoney(offer.buyOptionFee)}` : ''}
                          </div>
                          {offer.summaryNote && (
                            <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-1">
                              {lang === 'fa' ? offer.summaryNoteFa ?? offer.summaryNote : offer.summaryNote}
                            </p>
                          )}
                        </div>
                      </div>

                      {active && isCountering && (
                        <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/70 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 font-mono-num text-xs">
                            <button
                              type="button"
                              onClick={() =>
                                setCounterFeeDraft((v) => Math.max(300_000, v - 500_000))
                              }
                              className="min-h-[34px] min-w-[34px] rounded-lg border border-neutral-300 dark:border-neutral-700 font-bold cursor-pointer"
                            >
                              -
                            </button>
                            <span className="font-bold w-20 text-center ltr-nums">
                              {formatMoney(counterFeeDraft)}
                            </span>
                            <button
                              type="button"
                              onClick={() => setCounterFeeDraft((v) => v + 500_000)}
                              className="min-h-[34px] min-w-[34px] rounded-lg border border-neutral-300 dark:border-neutral-700 font-bold cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleIncomingAction(offer, 'counter', counterFeeDraft)}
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
                            onClick={() => handleIncomingAction(offer, 'accept')}
                            className="min-h-[38px] rounded-xl bg-orange-500 text-white text-xs font-semibold cursor-pointer"
                          >
                            {t('tr.acceptOffer')}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (isCountering) {
                                setCounterDraftId(null);
                              } else {
                                setCounterDraftId(offer.id);
                                setCounterFeeDraft(
                                  Math.round(((offer.counterFee ?? offer.fee) * 1.15) / 100_000) * 100_000
                                );
                              }
                            }}
                            className="min-h-[38px] rounded-xl border border-orange-300 dark:border-orange-800 text-orange-700 dark:text-orange-300 text-xs font-semibold cursor-pointer"
                          >
                            {t('tr.counterOffer')}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleIncomingAction(offer, 'reject')}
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

      {/* TAB: OUTGOING OFFERS */}
      {tab === 'outgoing' && (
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
                className={`min-h-[38px] text-xs font-semibold rounded-lg cursor-pointer ${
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
                  return (
                    <div key={offer.id} className="p-4 space-y-2.5 perf-list-item">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <NationalityBadge nationality={offer.playerNationality} compact />
                          <span className="font-semibold text-sm truncate">{offer.playerName}</span>
                          <span className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 font-mono-num text-[10px] font-bold">
                            {offer.playerRating} {offer.playerPosition}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 text-[10px] font-bold">
                            {offer.dealType === 'loan' ? t('tr.dealTypeLoan') : t('tr.dealTypePermanent')}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${st.cls}`}>
                            {st.label}
                          </span>
                        </div>
                        <div className="text-xs text-neutral-500 dark:text-neutral-400">
                          {offer.fromClubName} ·{' '}
                          <strong className="font-mono-num text-orange-600 dark:text-orange-400 ltr-nums">
                            {formatMoney(offer.counterFee ?? offer.fee)}
                          </strong>
                          {offer.exchangePlayerName ? ` + ${offer.exchangePlayerName}` : ''}
                        </div>
                        {offer.summaryNote && (
                          <p className="text-xs text-neutral-600 dark:text-neutral-300">
                            {lang === 'fa' ? offer.summaryNoteFa ?? offer.summaryNote : offer.summaryNote}
                          </p>
                        )}
                      </div>

                      {active && isCountering && (
                        <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/70 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 font-mono-num text-xs">
                            <button
                              type="button"
                              onClick={() =>
                                setCounterFeeDraft((v) => Math.max(300_000, v - 500_000))
                              }
                              className="min-h-[34px] min-w-[34px] rounded-lg border border-neutral-300 dark:border-neutral-700 font-bold cursor-pointer"
                            >
                              -
                            </button>
                            <span className="font-bold w-20 text-center ltr-nums">
                              {formatMoney(counterFeeDraft)}
                            </span>
                            <button
                              type="button"
                              onClick={() => setCounterFeeDraft((v) => v + 500_000)}
                              className="min-h-[34px] min-w-[34px] rounded-lg border border-neutral-300 dark:border-neutral-700 font-bold cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleOutgoingAction(offer, 'counter', counterFeeDraft)}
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
                            onClick={() => handleOutgoingAction(offer, 'accept-counter')}
                            className="min-h-[38px] rounded-xl bg-orange-500 disabled:opacity-40 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            {t('tr.acceptCounter')}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (isCountering) setCounterDraftId(null);
                              else {
                                setCounterDraftId(offer.id);
                                setCounterFeeDraft(
                                  Math.round((((offer.counterFee ?? offer.fee) + offer.fee) / 2) / 100_000) *
                                    100_000
                                );
                              }
                            }}
                            className="min-h-[38px] rounded-xl border border-orange-300 dark:border-orange-800 text-orange-700 dark:text-orange-300 text-[11px] font-semibold cursor-pointer"
                          >
                            {t('tr.counterOffer')}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOutgoingAction(offer, 'withdraw')}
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

      {/* TAB: TRANSFER LIST & PLAYER AVAILABILITY */}
      {tab === 'list' && (
        <div className="space-y-3">
          <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800">
            {POS_FILTERS.map((pos) => (
              <button
                key={pos}
                type="button"
                onClick={() => setPosFilter(pos)}
                className={`min-h-[38px] text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  posFilter === pos
                    ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                {translatePosFilter(pos, lang)}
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
                <div key={player.id} className="p-3.5 space-y-2.5 perf-list-item">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono-num text-[11px] font-bold px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 shrink-0 ltr-nums">
                          #{player.shirtNumber}
                        </span>
                        <NationalityBadge nationality={player.nationality} compact />
                        <span className="font-semibold text-sm truncate">{player.name}</span>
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
                        <span className="font-mono-num text-xs font-bold text-orange-600 dark:text-orange-400 shrink-0">
                          {player.rating} {t('setup.ovr')}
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
                    {mlsCompliance.isMls && !isLoanedIn && onToggleDesignatedPlayer && (
                      <button
                        type="button"
                        onClick={() => {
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

                  {/* Availability Selector & Asking Price */}
                  {!isLoanedIn && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <select
                        aria-label={`${player.name} ${t('player.availabilityStatus')}`}
                        value={avail}
                        onChange={(e) => {
                          const nextStatus = e.target.value as TransferAvailabilityStatus;
                          const err = onSetAvailability?.(player.id, nextStatus, askPrice);
                          if (err) setFeedback({ type: 'err', text: err });
                        }}
                        className="min-h-[36px] px-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-semibold cursor-pointer"
                      >
                        <option value="not-for-sale">{statusLabel('not-for-sale')}</option>
                        <option value="available-transfer">{statusLabel('available-transfer')}</option>
                        <option value="available-loan">{statusLabel('available-loan')}</option>
                        <option value="listed-by-request">{statusLabel('listed-by-request')}</option>
                        <option value="wants-to-leave">{statusLabel('wants-to-leave')}</option>
                        <option value="unhappy">{statusLabel('unhappy')}</option>
                      </select>

                      {avail !== 'not-for-sale' && (
                        <div className="flex items-center gap-1 font-mono-num text-xs">
                          <span className="text-neutral-500 text-[11px]">{t('tr.askingPrice')}:</span>
                          <button
                            type="button"
                            onClick={() =>
                              onSetAvailability?.(
                                player.id,
                                avail,
                                Math.max(400_000, askPrice - 500_000)
                              )
                            }
                            className="min-h-[30px] min-w-[30px] rounded-lg border border-neutral-200 dark:border-neutral-700 font-bold cursor-pointer"
                          >
                            -
                          </button>
                          <span className="font-bold text-orange-600 dark:text-orange-400 ltr-nums px-1">
                            {formatMoney(askPrice)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onSetAvailability?.(player.id, avail, askPrice + 500_000)}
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
                            className="px-1.5 py-0.5 rounded bg-orange-500/10 text-orange-700 dark:text-orange-300 font-semibold"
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
                      onClick={() => handleLoanOut(player.id, player.name)}
                      className="min-h-[38px] px-3 rounded-xl border border-sky-300 dark:border-sky-800 text-sky-700 dark:text-sky-300 disabled:opacity-35 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('transfers.loanOut')} ({listLoanDuration}S)</span>
                    </button>
                    <button
                      type="button"
                      disabled={minReached || isLoanedIn}
                      aria-label={t('transfers.sellAria', { name: player.name })}
                      onClick={() => handleSell(player.id, player.name)}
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

      {/* TAB: LOAN CENTRE (ACTIVE LOANS + LOAN HISTORY) */}
      {tab === 'loans' && (
        <div className="space-y-4">
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2 font-semibold text-sm">
              <span>{t('transfers.activeLoansTitle')}</span>
              <span className="font-mono-num text-xs font-bold text-orange-600 dark:text-orange-400">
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
                    deal.status === 'extended' ? t('tr.loanStatusExtended') : t('tr.loanStatusActive');

                  return (
                    <div key={deal.id} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 space-y-0.5">
                          <div className="font-semibold text-sm truncate flex items-center gap-1.5 flex-wrap">
                            <NationalityBadge nationality={livePlayer.nationality} compact />
                            <span className="truncate">{livePlayer.name}</span>
                            <span className="text-xs font-mono-num text-orange-600 dark:text-orange-400 shrink-0">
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
                            onClick={() => handleRecall(deal.id)}
                            className="flex-1 min-h-[38px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
                          >
                            {t('transfers.recall')}
                          </button>
                        )}
                        {onExtendLoan && (
                          <button
                            type="button"
                            onClick={() => handleExtendLoan(deal.id)}
                            className="flex-1 min-h-[38px] px-3 rounded-xl border border-sky-300 dark:border-sky-800 text-sky-700 dark:text-sky-300 text-xs font-semibold cursor-pointer"
                          >
                            {t('tr.loanExtendBtn')}
                          </button>
                        )}
                        {isIncoming && deal.buyOptionFee && (
                          <button
                            type="button"
                            disabled={userClub.budget < deal.buyOptionFee}
                            onClick={() => handleBuyOption(deal.id)}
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
                <History className="w-4 h-4 text-orange-500" aria-hidden="true" />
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
                      ? { label: t('tr.loanStatusPermanent'), cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' }
                      : deal.status === 'cancelled'
                        ? { label: t('tr.loanStatusCancelled'), cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' }
                        : deal.status === 'extended'
                          ? { label: t('tr.loanStatusExtended'), cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300' }
                          : { label: t('tr.loanStatusCompleted'), cls: 'bg-neutral-500/15 text-neutral-700 dark:text-neutral-300' };
                  return (
                    <div key={deal.id} className="p-3.5 space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <NationalityBadge nationality={deal.player.nationality} compact />
                          <span className="font-semibold truncate">{deal.player.name}</span>
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${statusBadge.cls}`}>
                            {statusBadge.label}
                          </span>
                        </div>
                        <span className="font-mono-num text-[10px] text-neutral-400 shrink-0">
                          S{deal.startedSeason}→S{deal.resolvedSeason ?? deal.endSeason ?? deal.startedSeason}
                        </span>
                      </div>
                      <div className="text-neutral-500 dark:text-neutral-400 truncate">
                        {deal.fromClubName} → {deal.toClubName}
                      </div>
                      {(deal.resolutionNote || deal.resolutionNoteFa) && (
                        <div className="text-[11px] text-neutral-600 dark:text-neutral-300">
                          {lang === 'fa' ? deal.resolutionNoteFa ?? deal.resolutionNote : deal.resolutionNote}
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

      {/* TAB: GLOBAL SEARCH (ALL 60 CLUBS + REQUEST ANY PLAYER) */}
      {tab === 'search' && (
        <div className="space-y-3">
          <div className="space-y-2">
            <div className="relative">
              <Search
                className="w-4 h-4 text-neutral-400 absolute start-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('transfers.searchPlaceholder')}
                aria-label={t('transfers.searchAria')}
                className="w-full h-11 ps-10 pe-10 text-sm rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              {query && (
                <button
                  type="button"
                  aria-label={t('transfers.clearSearch')}
                  onClick={() => setQuery('')}
                  className="absolute end-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-neutral-400 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800">
              {POS_FILTERS.map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setPosFilter(pos)}
                  className={`min-h-[36px] text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    posFilter === pos
                      ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  {translatePosFilter(pos, lang)}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <select
                aria-label={t('tr.filterByNat')}
                value={natFilter}
                onChange={(e) => setNatFilter(e.target.value)}
                className="w-full min-w-0 h-10 px-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-medium"
              >
                <option value="ALL">{t('tr.allNations')}</option>
                {ALL_COUNTRY_CODES.map((code) => (
                  <option key={code} value={code}>
                    {getCountryName(code, lang)}
                  </option>
                ))}
              </select>

              <select
                aria-label={t('tr.filterByClub')}
                value={clubFilter}
                onChange={(e) => setClubFilter(e.target.value)}
                className="w-full min-w-0 h-10 px-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-medium"
              >
                <option value="ALL">{t('tr.allClubs')}</option>
                {allClubsSorted.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                aria-label={t('tr.minOvr')}
                value={minOvrFilter}
                onChange={(e) => setMinOvrFilter(Number(e.target.value))}
                className="w-full min-w-0 h-10 px-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-medium"
              >
                <option value={0}>{t('tr.minOvr')}: 0+</option>
                <option value={75}>75+ OVR</option>
                <option value={80}>80+ OVR</option>
                <option value={84}>84+ OVR</option>
                <option value={87}>87+ OVR</option>
              </select>
            </div>

            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800">
              {(
                [
                  { id: 'ALL', label: t('tr.filterAll') },
                  { id: 'available-transfer', label: t('tr.statusAvailableTransfer') },
                  { id: 'available-loan', label: t('tr.statusAvailableLoan') },
                ] as const
              ).map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setAvailFilter(a.id)}
                  className={`min-h-[36px] px-1.5 py-1 text-[10px] leading-tight font-semibold rounded-lg text-center cursor-pointer flex items-center justify-center ${
                    availFilter === a.id
                      ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>

          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 divide-y divide-neutral-100 dark:divide-neutral-800/80 overflow-hidden">
            <div className="px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-neutral-500 dark:text-neutral-400">
              <span>{t('tr.globalSearchTitle')}</span>
              <span className="font-mono-num">{worldResults.length}</span>
            </div>
            {worldResults.length === 0 ? (
              <div className="p-8 text-center text-sm text-neutral-500 dark:text-neutral-400">
                {t('transfers.noTargets')}
              </div>
            ) : (
              <>
                {visibleWorldResults.map((item) => {
                  const marketMatch = item.marketTargetId
                    ? marketById.get(item.marketTargetId)
                    : undefined;
                  return (
                    <div key={item.id} className="p-3.5 space-y-2.5 perf-list-item">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-mono-num text-[11px] font-bold px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 shrink-0">
                              {item.player.role}
                            </span>
                            <NationalityBadge nationality={item.player.nationality} compact />
                            <span dir="auto" className="font-semibold text-sm truncate">
                              {item.player.name}
                            </span>
                            {item.player.loanInfo && (
                              <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 text-[10px] font-bold shrink-0">
                                {t('player.onLoanBadge')}
                              </span>
                            )}
                            <span className="font-mono-num text-xs font-bold text-orange-600 dark:text-orange-400 shrink-0">
                              {item.player.rating} {t('setup.ovr')}
                            </span>
                          </div>
                          <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                            {item.clubName} · {t('setup.ageUnit', { age: item.player.age })} ·{' '}
                            <span className="ltr-nums font-semibold text-neutral-800 dark:text-neutral-200">
                              {formatMoney(item.askingPrice)}
                            </span>
                          </div>
                          <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                            {item.player.loanInfo
                              ? t('player.onLoanDetail', {
                                  club: item.player.loanInfo.parentClubName,
                                  season: item.player.loanInfo.endSeason,
                                })
                              : statusLabel(item.availabilityStatus)}
                          </div>
                        </div>

                        {onToggleShortlist && (
                          <button
                            type="button"
                            aria-label={
                              item.isShortlisted ? t('player.followingPlayer') : t('player.followPlayer')
                            }
                            onClick={() => onToggleShortlist(item.player.id)}
                            className={`min-h-[36px] px-2.5 rounded-xl border text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer ${
                              item.isShortlisted
                                ? 'border-orange-500 bg-orange-500/10 text-orange-600 dark:text-orange-400'
                                : 'border-neutral-200 dark:border-neutral-700 text-neutral-500'
                            }`}
                          >
                            <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {item.isShortlisted ? t('player.followingPlayer') : t('player.followPlayer')}
                            </span>
                          </button>
                        )}
                      </div>

                      {item.player.loanInfo ? (
                        <div className="px-3 py-2 rounded-xl bg-sky-500/10 text-sky-700 dark:text-sky-300 text-[11px] font-medium text-center">
                          {t('player.onLoanLocked')}
                        </div>
                      ) : (
                        <div className={`grid gap-2 ${marketMatch ? 'grid-cols-2' : 'grid-cols-1'}`}>
                          <button
                            type="button"
                            onClick={() => openWorldRequestModal(item)}
                            className="min-h-[40px] px-3 rounded-xl border border-orange-600/40 text-orange-700 dark:text-orange-300 bg-orange-50/50 dark:bg-orange-950/25 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Handshake className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t('tr.requestTransferBtn')}</span>
                          </button>

                          {marketMatch && (
                            <button
                              type="button"
                              disabled={userClub.budget < marketMatch.askingPrice}
                              onClick={() => handleInstantMarketSign(marketMatch)}
                              className="min-h-[40px] px-3 rounded-xl bg-orange-500 hover:bg-orange-400 disabled:bg-neutral-200 dark:disabled:bg-neutral-800 disabled:text-neutral-400 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{t('transfers.sign')}</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
                {visibleWorldResults.length < worldResults.length && (
                  <div className="p-3 bg-neutral-50/60 dark:bg-neutral-900">
                    <button
                      type="button"
                      onClick={() => setVisibleSearchLimit((n) => n + searchBatchStep)}
                      className="w-full min-h-[44px] px-4 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-semibold text-orange-600 dark:text-orange-400 hover:bg-neutral-50 dark:hover:bg-neutral-700 cursor-pointer"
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

      {/* TAB: SHORTLIST / FOLLOWED PLAYERS */}
      {tab === 'shortlist' && (
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
            <span className="font-semibold text-sm">{t('tr.shortlistTitle')}</span>
            <span className="font-mono-num text-xs font-bold text-orange-600 dark:text-orange-400">
              {shortlistResults.length}
            </span>
          </div>
          {shortlistResults.length === 0 ? (
            <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
              {t('tr.noShortlist')}
            </div>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
              {shortlistResults.map((item) => (
                <div key={item.id} className="p-3.5 space-y-2 perf-list-item">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm flex items-center gap-1.5">
                        <NationalityBadge nationality={item.player.nationality} compact />
                        <span className="truncate">{item.player.name}</span>
                        <span className="font-mono-num text-xs text-orange-600 dark:text-orange-400">
                          {item.player.rating} {item.player.role}
                        </span>
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400">
                        {item.clubName} · {statusLabel(item.availabilityStatus)} ·{' '}
                        <span className="ltr-nums font-semibold">{formatMoney(item.askingPrice)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => openWorldRequestModal(item)}
                      className="min-h-[38px] rounded-xl bg-orange-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      {t('tr.requestTransferBtn')}
                    </button>
                    {onToggleShortlist && (
                      <button
                        type="button"
                        onClick={() => onToggleShortlist(item.player.id)}
                        className="min-h-[38px] rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
                      >
                        {t('tr.removeFromList')}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB: NEGOTIATION HISTORY & WORLD MARKET NEWS */}
      {tab === 'history' && (
        <div className="space-y-4">
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center gap-2 font-semibold text-sm">
              <History className="w-4 h-4 text-orange-500" aria-hidden="true" />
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
                    <div key={entry.id} className="p-3.5 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-semibold flex items-center gap-1.5 min-w-0">
                          <NationalityBadge nationality={entry.playerNationality} compact />
                          <span className="truncate">{entry.playerName}</span>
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
              <Newspaper className="w-4 h-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
              <span>{t('transfers.worldNewsTitle')}</span>
            </div>
            {news.length === 0 ? (
              <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
                {t('transfers.noNewsYet')}
              </div>
            ) : (
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                {news.map((item) => (
                  <div key={item.id} className="px-4 py-3 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate">
                        {item.playerName}{' '}
                        <span className="text-xs font-mono-num text-orange-600 dark:text-orange-400">
                          ({item.rating} {item.position})
                        </span>
                      </div>
                      <div className="text-neutral-500 dark:text-neutral-400 truncate">
                        {item.fromClubName} → {item.toClubName} ·{' '}
                        {item.type === 'loan' ? t('transfers.loanTag') : t('transfers.permanentTag')}
                      </div>
                    </div>
                    <div className="text-end font-mono-num shrink-0">
                      <div className="font-bold ltr-nums">{formatMoney(item.fee)}</div>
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

      {/* TAB: MANAGER JOB OFFERS */}
      {tab === 'jobs' && (
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-sm">
              <Briefcase className="w-4 h-4 text-orange-500" aria-hidden="true" />
              <span>{t('tr.jobOffersTitle')}</span>
            </div>
            <span className="font-mono-num text-xs font-bold text-orange-600 dark:text-orange-400">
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
                        <span className="font-mono-num text-xs font-bold text-orange-600 dark:text-orange-400 shrink-0 ltr-nums">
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
                          <strong>{lang === 'fa' ? offer.boardExpectationFa : offer.boardExpectation}</strong>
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
                                onClick={() => setJobSalaryDraft((v) => Math.max(18_000, v - 3_000))}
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
                          className="min-h-[38px] px-2 rounded-xl border border-orange-300 dark:border-orange-800 text-orange-700 dark:text-orange-300 text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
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
  );
});
