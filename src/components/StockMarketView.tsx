import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Coins,
  Handshake,
  Search,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { getDatabaseSummary, LEAGUES } from '../engine/data';
import { translateLeagueName } from '../engine/i18n';
import { formatMoney } from '../engine/season';
import {
  SHARES_PER_PERCENT,
  ensureStockMarketState,
  getOwnershipTier,
  getPctCost,
  hasClubControllingOwnership,
} from '../engine/stockMarketEngine';
import type { CareerState, ClubStockProfile, LeagueId } from '../engine/types';
import { ClubCrest } from './ClubCrest';
import { useLanguage } from './LanguageContext';
import { StyledSelect } from './playerUi';

interface StockMarketViewProps {
  career: CareerState;
  onBack: () => void;
  onBuyShares: (clubId: string, pct: number) => string | undefined;
  onSellShares: (clubId: string, pct: number) => string | undefined;
  onInitiateTakeover: (clubId: string, targetPct?: number) => { error?: string };
  onSubmitTakeoverOffer: (takeoverId: string, offerAmount: number) => { error?: string };
  onConfirmTakeover: (takeoverId: string) => string | undefined;
  onWithdrawTakeover: (takeoverId: string) => void;
  onOpenOwnerHub: () => void;
}

type MarketFilterTab = 'all' | 'holdings' | 'takeovers' | 'ledger';

export const StockMarketView: React.FC<StockMarketViewProps> = ({
  career,
  onBack,
  onBuyShares,
  onSellShares,
  onInitiateTakeover,
  onSubmitTakeoverOffer,
  onConfirmTakeover,
  onWithdrawTakeover,
  onOpenOwnerHub,
}) => {
  const { lang, isRtl, t } = useLanguage();
  const market = useMemo(() => ensureStockMarketState(career), [career]);
  const dbSummary = useMemo(() => getDatabaseSummary(career.clubs), [career.clubs]);
  const [subTab, setSubTab] = useState<MarketFilterTab>('all');
  const [leagueFilter, setLeagueFilter] = useState<'ALL' | LeagueId>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [tradePct, setTradePct] = useState<number>(2);
  const [takeoverTargetPct, setTakeoverTargetPct] = useState<number>(51);
  const [takeoverOfferDraft, setTakeoverOfferDraft] = useState<number>(0);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const allProfiles = useMemo(
    () =>
      Object.values(market.stocks).sort((a, b) => {
        if (b.userPct !== a.userPct) return b.userPct - a.userPct;
        return b.valuation - a.valuation;
      }),
    [market.stocks]
  );

  const portfolioValue = useMemo(
    () =>
      allProfiles.reduce(
        (sum, prof) => sum + Math.round(prof.userPct * SHARES_PER_PERCENT * prof.sharePrice),
        0
      ),
    [allProfiles]
  );

  const holdingsList = useMemo(
    () => allProfiles.filter((p) => p.userPct > 0),
    [allProfiles]
  );

  const activeTakeovers = useMemo(
    () => market.takeovers.filter((tk) => tk.status !== 'withdrawn'),
    [market.takeovers]
  );

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = subTab === 'holdings' ? holdingsList : allProfiles;
    return list.filter((prof) => {
      if (leagueFilter !== 'ALL' && prof.leagueId !== leagueFilter) return false;
      if (!q) return true;
      const club = career.clubs[prof.clubId];
      if (!club) return false;
      return (
        club.name.toLowerCase().includes(q) ||
        club.shortName.toLowerCase().includes(q) ||
        prof.leagueId.toLowerCase().includes(q)
      );
    });
  }, [allProfiles, holdingsList, subTab, leagueFilter, searchQuery, career.clubs]);

  const selectedProfile: ClubStockProfile | null = selectedClubId
    ? market.stocks[selectedClubId] ?? null
    : null;
  const selectedClub = selectedClubId ? career.clubs[selectedClubId] ?? null : null;
  const selectedTakeover = selectedClubId
    ? market.takeovers.find(
        (tk) =>
          tk.clubId === selectedClubId &&
          (tk.status === 'active' || tk.status === 'countered' || tk.status === 'agreed-pending-confirm')
      ) ?? null
    : null;

  const openDetail = (clubId: string) => {
    setSelectedClubId(clubId);
    setFeedback(null);
    const prof = market.stocks[clubId];
    if (prof) {
      setTradePct(Math.min(2, Math.max(0.5, Number(prof.publicFloatPct.toFixed(1)))));
      const tk = market.takeovers.find(
        (item) =>
          item.clubId === clubId &&
          (item.status === 'active' || item.status === 'countered' || item.status === 'agreed-pending-confirm')
      );
      if (tk) {
        setTakeoverOfferDraft(Math.round(tk.currentDemandAmount * 0.94));
      }
    }
  };

  const tierLabel = (userPct: number): string => {
    const tier = getOwnershipTier(userPct);
    switch (tier) {
      case 'majority':
        return t('stock.tierMajority');
      case 'co-owner':
        return t('stock.tierCoOwner');
      case 'major':
        return t('stock.tierMajor');
      case 'minority':
        return t('stock.tierMinority');
      default:
        return t('stock.tierNone');
    }
  };

  const renderPriceSparkline = (profile: ClubStockProfile) => {
    const pts = profile.priceHistory;
    if (pts.length <= 1) {
      return (
        <div className="h-14 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 flex items-center justify-center text-[11px] text-neutral-400">
          IPO · {formatMoney(profile.sharePrice)}
        </div>
      );
    }
    const vals = pts.map((p) => p.pricePerShare);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = Math.max(1, max - min);
    const width = 280;
    const height = 56;
    const coords = vals
      .map((v, i) => {
        const x = (i / (vals.length - 1)) * (width - 12) + 6;
        const y = height - 8 - ((v - min) / span) * (height - 16);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    const rising = vals[vals.length - 1] >= vals[0];
    return (
      <div className="rounded-xl bg-neutral-50 dark:bg-neutral-800/60 p-2">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-14 overflow-visible" aria-hidden="true">
          <polyline
            fill="none"
            stroke={rising ? '#10b981' : '#f43f5e'}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={coords}
          />
        </svg>
      </div>
    );
  };

  const handleBuy = () => {
    if (!selectedClub) return;
    const err = onBuyShares(selectedClub.id, tradePct);
    if (err) {
      setFeedback({ type: 'err', text: err });
    } else {
      setFeedback({
        type: 'ok',
        text: `+${tradePct.toFixed(1)}% · ${selectedClub.shortName}`,
      });
    }
  };

  const handleSell = () => {
    if (!selectedClub || !selectedProfile) return;
    const sellAmt = Math.min(tradePct, selectedProfile.userPct);
    const err = onSellShares(selectedClub.id, sellAmt);
    if (err) {
      setFeedback({ type: 'err', text: err });
    } else {
      setFeedback({
        type: 'ok',
        text: `-${sellAmt.toFixed(1)}% · ${selectedClub.shortName}`,
      });
    }
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] px-3 -ms-1 rounded-xl text-xs font-semibold text-orange-600 dark:text-orange-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-800/60 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} aria-hidden="true" />
          <span>{t('club.hub')}</span>
        </button>
        <div className="text-end min-w-0">
          <h2 className="font-display text-lg font-bold truncate">{t('stock.title')}</h2>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
            {t('stock.subtitle', { clubs: dbSummary.clubCount })}
          </p>
        </div>
      </div>

      {/* Personal Capital & Equity Portfolio Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3">
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1">
            <Coins className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
            <span>{t('stock.personalCapital')}</span>
          </div>
          <div className="font-display text-base font-bold tabular-nums ltr-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {formatMoney(market.personalBalance)}
          </div>
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3">
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
            {t('stock.portfolioValue')}
          </div>
          <div className="font-display text-base font-bold tabular-nums ltr-nums mt-1">
            {formatMoney(portfolioValue)}
          </div>
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3">
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
            {t('stock.dividendsEarned')}
          </div>
          <div className="font-display text-base font-bold tabular-nums ltr-nums text-sky-600 dark:text-sky-400 mt-1">
            {formatMoney(market.totalDividendsEarned)}
          </div>
        </div>
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3">
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
            {t('stock.realizedPL')}
          </div>
          <div
            className={`font-display text-base font-bold tabular-nums ltr-nums mt-1 ${
              market.realizedTradingProfit >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {market.realizedTradingProfit >= 0 ? '+' : ''}
            {formatMoney(market.realizedTradingProfit)}
          </div>
        </div>
      </section>

      {feedback && (
        <div
          role="status"
          className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/35 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Segmented Navigation */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800">
        {(
          [
            { id: 'all', label: t('stock.filterAll') },
            { id: 'holdings', label: t('stock.filterHoldings', { count: holdingsList.length }) },
            { id: 'takeovers', label: t('stock.filterTakeovers', { count: activeTakeovers.length }) },
            { id: 'ledger', label: t('stock.filterLedger') },
          ] as { id: MarketFilterTab; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSubTab(item.id)}
            className={`min-h-[38px] px-2 text-[11px] font-semibold rounded-lg truncate cursor-pointer ${
              subTab === item.id
                ? 'bg-orange-500 text-white shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Filters for Screener */}
      {(subTab === 'all' || subTab === 'holdings') && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('stock.searchPlaceholder')}
              className="w-full h-10 ps-9 pe-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs focus:outline-none focus:border-orange-500"
            />
          </div>
          <StyledSelect
            value={leagueFilter}
            onChange={(e) => setLeagueFilter(e.target.value as 'ALL' | LeagueId)}
            aria-label={t('stock.filterAll')}
          >
            <option value="ALL">{t('stock.filterAll')}</option>
            {LEAGUES.map((l) => (
              <option key={l.id} value={l.id}>
                {translateLeagueName(l.id, l.name, lang)}
              </option>
            ))}
          </StyledSelect>
        </div>
      )}

      {/* TAKEOVERS TAB */}
      {subTab === 'takeovers' && (
        <section className="space-y-2.5">
          {activeTakeovers.length === 0 ? (
            <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
              {t('stock.noHoldings')}
            </div>
          ) : (
            activeTakeovers.map((tk) => {
              const club = career.clubs[tk.clubId];
              return (
                <button
                  key={tk.id}
                  type="button"
                  onClick={() => openDetail(tk.clubId)}
                  className="w-full rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3.5 text-start flex items-center justify-between gap-3 cursor-pointer hover:border-orange-400"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {club && (
                      <ClubCrest
                        shortName={club.shortName}
                        primaryColor={club.primaryColor}
                        secondaryColor={club.secondaryColor}
                        size="sm"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">{tk.clubName}</div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                        {t('stock.takeoverActiveTitle', { round: tk.round, max: tk.maxRounds })} ·{' '}
                        {tk.status}
                      </div>
                    </div>
                  </div>
                  <div className="text-end shrink-0 font-mono-num">
                    <div className="text-xs font-bold text-orange-600 dark:text-orange-400 ltr-nums">
                      {formatMoney(tk.currentDemandAmount)}
                    </div>
                    <div className="text-[10px] text-neutral-400">+{tk.additionalPctNeeded.toFixed(1)}%</div>
                  </div>
                </button>
              );
            })
          )}
        </section>
      )}

      {/* LEDGER TAB */}
      {subTab === 'ledger' && (
        <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 divide-y divide-neutral-100 dark:divide-neutral-800 overflow-hidden">
          {market.transactions.length === 0 ? (
            <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
              {t('stock.noTransactions')}
            </div>
          ) : (
            market.transactions.map((tx) => (
              <div key={tx.id} className="px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">
                    {lang === 'fa' ? tx.noteFa : tx.note}
                  </div>
                  <div className="text-[10px] text-neutral-400 font-mono-num mt-0.5">
                    S{tx.season} · MD{tx.matchday} · {tx.clubName}
                  </div>
                </div>
                <div
                  className={`font-mono-num text-xs font-bold ltr-nums shrink-0 ${
                    tx.totalAmount >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {tx.totalAmount >= 0 ? '+' : ''}
                  {formatMoney(tx.totalAmount)}
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* SCREENER LIST */}
      {(subTab === 'all' || subTab === 'holdings') && (
        <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 divide-y divide-neutral-100 dark:divide-neutral-800 overflow-hidden">
          {filteredProfiles.length === 0 ? (
            <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
              {t('stock.noHoldings')}
            </div>
          ) : (
            filteredProfiles.map((prof) => {
              const club = career.clubs[prof.clubId];
              if (!club) return null;
              const deltaPct =
                prof.previousSharePrice > 0
                  ? ((prof.sharePrice - prof.previousSharePrice) / prof.previousSharePrice) * 100
                  : 0;
              const isOwned = hasClubControllingOwnership(prof);
              return (
                <button
                  key={prof.clubId}
                  type="button"
                  onClick={() => openDetail(prof.clubId)}
                  className="w-full px-3.5 py-3 flex items-center justify-between gap-3 text-start hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ClubCrest
                      shortName={club.shortName}
                      primaryColor={club.primaryColor}
                      secondaryColor={club.secondaryColor}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-sm font-bold truncate">{club.name}</span>
                        {isOwned && (
                          <ShieldCheck
                            className="w-3.5 h-3.5 text-emerald-500 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                        {translateLeagueName(prof.leagueId, prof.leagueId, lang)} ·{' '}
                        <span className="ltr-nums">
                          {prof.userPct > 0
                            ? t('stock.yourStake', { pct: prof.userPct.toFixed(1) })
                            : t('stock.publicFloat', { pct: prof.publicFloatPct.toFixed(1) })}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-end shrink-0 font-mono-num">
                    <div className="text-sm font-bold ltr-nums">{formatMoney(prof.sharePrice)}</div>
                    <div
                      className={`text-[10px] font-semibold inline-flex items-center gap-0.5 ltr-nums ${
                        deltaPct > 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : deltaPct < 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-neutral-400'
                      }`}
                    >
                      {deltaPct > 0 ? (
                        <TrendingUp className="w-3 h-3" />
                      ) : deltaPct < 0 ? (
                        <TrendingDown className="w-3 h-3" />
                      ) : null}
                      <span>
                        {deltaPct > 0 ? '+' : ''}
                        {deltaPct.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </section>
      )}

      {/* CLUB EQUITY & TAKEOVER MODAL SHEET */}
      {selectedProfile && selectedClub && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelectedClubId(null)}
        >
          <div
            className="w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4 space-y-4 animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Title */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <ClubCrest
                  shortName={selectedClub.shortName}
                  primaryColor={selectedClub.primaryColor}
                  secondaryColor={selectedClub.secondaryColor}
                  size="md"
                />
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-bold truncate">{selectedClub.name}</h3>
                  <div className="text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                    {tierLabel(selectedProfile.userPct)}
                  </div>
                  <div className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate">
                    {selectedProfile.votingStructure === 'one-share-one-vote'
                      ? t('stock.votingOneShare')
                      : t('stock.votingDualClass')}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedClubId(null)}
                className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Key Valuation Metrics */}
            <div className="grid grid-cols-3 gap-2 font-mono-num">
              <div className="rounded-xl bg-neutral-50 dark:bg-neutral-800/70 p-2.5">
                <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                  {t('stock.sharePrice')}
                </div>
                <div className="text-sm font-bold ltr-nums mt-0.5">
                  {formatMoney(selectedProfile.sharePrice)}
                </div>
              </div>
              <div className="rounded-xl bg-neutral-50 dark:bg-neutral-800/70 p-2.5">
                <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                  {t('stock.valuation')}
                </div>
                <div className="text-sm font-bold ltr-nums mt-0.5">
                  {formatMoney(selectedProfile.valuation)}
                </div>
              </div>
              <div className="rounded-xl bg-neutral-50 dark:bg-neutral-800/70 p-2.5">
                <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                  {t('stock.yourShares')}
                </div>
                <div className="text-sm font-bold text-orange-600 dark:text-orange-400 ltr-nums mt-0.5">
                  {selectedProfile.userPct.toFixed(1)}%
                </div>
              </div>
            </div>

            {renderPriceSparkline(selectedProfile)}

            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center justify-between gap-2">
              <span className="truncate">
                {lang === 'fa'
                  ? selectedProfile.lastDriverSummaryFa
                  : selectedProfile.lastDriverSummary}
              </span>
              <span className="shrink-0 font-mono-num ltr-nums">
                {t('stock.debtLabel', { amount: formatMoney(selectedProfile.debt) })}
              </span>
            </div>

            {/* 100% Ownership Structure Stacked Bar */}
            <div className="space-y-2 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-3">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>{t('stock.ownershipSplit')}</span>
                <span className="font-mono-num text-[11px] text-neutral-500">
                  {t('stock.yieldLabel', { pct: (selectedProfile.dividendYieldAnnual * 100).toFixed(1) })}
                </span>
              </div>
              <div className="h-3 rounded-full overflow-hidden flex bg-neutral-200 dark:bg-neutral-800">
                {selectedProfile.userPct > 0 && (
                  <div
                    className="h-full bg-orange-500"
                    style={{ width: `${selectedProfile.userPct}%` }}
                  />
                )}
                <div
                  className="h-full bg-sky-500"
                  style={{ width: `${selectedProfile.publicFloatPct}%` }}
                />
                <div
                  className="h-full bg-violet-500"
                  style={{ width: `${selectedProfile.institutionalInvestorsPct}%` }}
                />
                <div
                  className="h-full bg-neutral-600 dark:bg-neutral-500 flex-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[11px] text-neutral-600 dark:text-neutral-300">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-orange-500" />
                  <span>
                    {t('stock.yourShares')}: <strong className="font-mono-num">{selectedProfile.userPct.toFixed(1)}%</strong>
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-sky-500" />
                  <span>
                    {t('stock.publicShares')}: <strong className="font-mono-num">{selectedProfile.publicFloatPct.toFixed(1)}%</strong>
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-violet-500" />
                  <span>
                    {t('stock.institutional')}: <strong className="font-mono-num">{selectedProfile.institutionalInvestorsPct.toFixed(1)}%</strong>
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-neutral-500" />
                  <span className="truncate">
                    {t('stock.majorityOwner')}: <strong className="font-mono-num">{selectedProfile.majorityOwnerPct.toFixed(1)}%</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Public Float Buy/Sell */}
            <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 p-3.5 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>{t('stock.buyShares')} / {t('stock.sellShares')}</span>
                <span className="font-mono-num ltr-nums text-orange-600 dark:text-orange-400">
                  {tradePct.toFixed(1)}% = {formatMoney(getPctCost(selectedProfile, tradePct))}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {[0.5, 1, 2, 5, 10].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setTradePct(val)}
                    className={`h-9 rounded-xl text-xs font-mono-num font-semibold border cursor-pointer ${
                      Math.abs(tradePct - val) < 0.01
                        ? 'bg-orange-500 border-orange-500 text-white'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200'
                    }`}
                  >
                    {val}%
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleBuy}
                  disabled={selectedProfile.publicFloatPct <= 0}
                  className="min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-semibold cursor-pointer"
                >
                  {t('stock.buyShares')}
                </button>
                <button
                  type="button"
                  onClick={handleSell}
                  disabled={selectedProfile.userPct <= 0}
                  className="min-h-[42px] rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 disabled:opacity-45 text-xs font-semibold cursor-pointer"
                >
                  {t('stock.sellShares')}
                </button>
              </div>
            </div>

            {/* Takeover Negotiations / Majority Owner Access */}
            {hasClubControllingOwnership(selectedProfile) ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedClubId(null);
                  onOpenOwnerHub();
                }}
                className="w-full min-h-[46px] rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Building2 className="w-4 h-4" />
                <span>{t('stock.openOwnerHub')}</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            ) : selectedTakeover ? (
              <div className="rounded-2xl border border-orange-300 dark:border-orange-800 bg-orange-50/50 dark:bg-orange-950/20 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-orange-700 dark:text-orange-300">
                    {t('stock.takeoverActiveTitle', {
                      round: selectedTakeover.round,
                      max: selectedTakeover.maxRounds,
                    })}
                  </span>
                  <span className="text-[11px] font-mono-num text-neutral-500">
                    {t('stock.resistance', { pct: selectedTakeover.shareholderResistance })}
                  </span>
                </div>

                <div className="text-[11px] text-neutral-600 dark:text-neutral-300 space-y-1">
                  <div>
                    {lang === 'fa'
                      ? selectedTakeover.agreementSummaryFa
                      : selectedTakeover.agreementSummaryEn}
                  </div>
                  <div className="flex items-center justify-between font-mono-num">
                    <span>
                      {t('stock.askingPrice')}:{' '}
                      <strong className="ltr-nums">
                        {formatMoney(selectedTakeover.currentDemandAmount)}
                      </strong>
                    </span>
                    <span className="ltr-nums">
                      {t('stock.assumedDebt')}: {formatMoney(selectedTakeover.assumedDebt)}
                    </span>
                  </div>
                  {selectedTakeover.competingBidderPresent && (
                    <div className="text-amber-700 dark:text-amber-300 font-semibold">
                      {t('stock.competingBidder')}
                    </div>
                  )}
                </div>

                {selectedTakeover.status === 'agreed-pending-confirm' ? (
                  <button
                    type="button"
                    onClick={() => {
                      const err = onConfirmTakeover(selectedTakeover.id);
                      if (err) setFeedback({ type: 'err', text: err });
                      else setFeedback({ type: 'ok', text: `${selectedClub.name} ${selectedTakeover.targetTotalUserPct}%` });
                    }}
                    className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                  >
                    {t('stock.confirmTakeover')} ({formatMoney(selectedTakeover.currentDemandAmount)})
                  </button>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono-num">
                      <span>{formatMoney(Math.round(selectedTakeover.baseAskingAmount * 0.65))}</span>
                      <strong className="text-orange-600 dark:text-orange-400">
                        {formatMoney(takeoverOfferDraft || selectedTakeover.currentDemandAmount)}
                      </strong>
                      <span>{formatMoney(Math.round(selectedTakeover.currentDemandAmount * 1.1))}</span>
                    </div>
                    <input
                      type="range"
                      min={Math.round(selectedTakeover.baseAskingAmount * 0.65)}
                      max={Math.round(selectedTakeover.currentDemandAmount * 1.1)}
                      step={250_000}
                      value={takeoverOfferDraft || selectedTakeover.currentDemandAmount}
                      onChange={(e) => setTakeoverOfferDraft(Number(e.target.value))}
                      className="w-full accent-orange-500"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const res = onSubmitTakeoverOffer(
                            selectedTakeover.id,
                            takeoverOfferDraft || selectedTakeover.currentDemandAmount
                          );
                          if (res.error) setFeedback({ type: 'err', text: res.error });
                        }}
                        className="min-h-[40px] rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-semibold cursor-pointer"
                      >
                        {t('stock.submitBid')}
                      </button>
                      <button
                        type="button"
                        onClick={() => onWithdrawTakeover(selectedTakeover.id)}
                        className="min-h-[40px] rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
                      >
                        {t('stock.withdrawBid')}
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-1 pt-2 border-t border-orange-200/70 dark:border-orange-900/50">
                  {selectedTakeover.history.slice(-4).map((h, i) => (
                    <div key={i} className="text-[11px] text-neutral-600 dark:text-neutral-300">
                      <span className="font-mono-num font-semibold me-1">R{h.round}:</span>
                      {lang === 'fa' ? h.noteFa : h.noteEn}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <Handshake className="w-4 h-4 text-orange-500" />
                    <span>{t('stock.takeoverBtn')}</span>
                  </span>
                  <span className="font-mono-num text-orange-600 dark:text-orange-400">
                    {takeoverTargetPct}%
                  </span>
                </div>
                <p className="text-[10px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  {t('stock.votingRuleHint')}
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {[25, 50, 51, 75].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      disabled={selectedProfile.userPct >= pct}
                      onClick={() => setTakeoverTargetPct(pct)}
                      className={`h-9 rounded-xl text-xs font-mono-num font-semibold border cursor-pointer disabled:opacity-40 ${
                        takeoverTargetPct === pct
                          ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 border-neutral-900 dark:border-white'
                          : 'border-neutral-200 dark:border-neutral-700'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const res = onInitiateTakeover(selectedClub.id, takeoverTargetPct);
                    if (res.error) setFeedback({ type: 'err', text: res.error });
                  }}
                  className="w-full min-h-[42px] rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold cursor-pointer"
                >
                  {t('stock.takeoverBtn')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
