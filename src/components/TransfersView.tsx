import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  Flame,
  Handshake,
  Newspaper,
  Search,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import { getClubHarmony, getPlayerChemistryInfo } from '../engine/harmony';
import { translateChemShort, translatePosFilter } from '../engine/i18n';
import { formatMoney } from '../engine/season';
import type { CareerState, ContractOffer, Position, TransferTarget } from '../engine/types';
import { useLanguage } from './LanguageContext';

interface TransfersViewProps {
  career: CareerState;
  onBuyPlayer: (targetId: string) => string | undefined;
  onSellPlayer: (playerId: string) => string | undefined;
  onNegotiateTransfer?: (
    targetId: string,
    offer: ContractOffer
  ) => { accepted: boolean; reasonEn: string; reasonFa: string; error?: string };
  onLoanOut?: (playerId: string) => { toClubName?: string; error?: string };
  onRecallLoan?: (loanId: string) => string | undefined;
  onExerciseBuyOption?: (loanId: string) => string | undefined;
}

type MarketTab = 'buy' | 'sell' | 'loans' | 'news';

const POS_FILTERS: ('ALL' | Position)[] = ['ALL', 'GK', 'DEF', 'MID', 'FWD'];

export const TransfersView: React.FC<TransfersViewProps> = ({
  career,
  onBuyPlayer,
  onSellPlayer,
  onNegotiateTransfer,
  onLoanOut,
  onRecallLoan,
  onExerciseBuyOption,
}) => {
  const { lang, t } = useLanguage();
  const [tab, setTab] = useState<MarketTab>('buy');
  const [posFilter, setPosFilter] = useState<'ALL' | Position>('ALL');
  const [query, setQuery] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [negotiatingTarget, setNegotiatingTarget] = useState<TransferTarget | null>(null);
  const [offerDraft, setOfferDraft] = useState<ContractOffer | null>(null);

  const userClub = career.clubs[career.userClubId];
  const harmony = getClubHarmony(userClub);
  const loans = career.activeLoans ?? [];
  const news = career.transferNews ?? [];

  const filteredMarket = useMemo(() => {
    const q = query.trim().toLowerCase();
    return career.transferMarket.filter((tItem) => {
      if (posFilter !== 'ALL' && tItem.player.position !== posFilter) return false;
      if (
        q &&
        !tItem.player.name.toLowerCase().includes(q) &&
        !tItem.sellerClubName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [career.transferMarket, posFilter, query]);

  const filteredSquad = useMemo(() => {
    const q = query.trim().toLowerCase();
    return userClub.squad.filter((p) => {
      if (posFilter !== 'ALL' && p.position !== posFilter) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [userClub.squad, posFilter, query]);

  const openNegotiation = (target: TransferTarget) => {
    setNegotiatingTarget(target);
    setOfferDraft({
      transferFee: target.askingPrice,
      weeklyWage: Math.round((target.player.wage * 1.1) / 1_000) * 1_000,
      contractYears: 3,
      signingBonus: Math.round((target.askingPrice * 0.05) / 50_000) * 50_000,
      releaseClause: Math.round((target.askingPrice * 1.65) / 500_000) * 500_000,
      isLoan: false,
      buyOptionFee: target.buyOptionFee ?? Math.round((target.askingPrice * 0.95) / 100_000) * 100_000,
    });
  };

  const handleSubmitOffer = () => {
    if (!negotiatingTarget || !offerDraft || !onNegotiateTransfer) return;
    const res = onNegotiateTransfer(negotiatingTarget.id, offerDraft);
    const msg = lang === 'fa' ? res.reasonFa : res.reasonEn;
    if (res.accepted) {
      setFeedback({ type: 'ok', text: msg });
      setNegotiatingTarget(null);
      setOfferDraft(null);
    } else {
      setFeedback({ type: 'err', text: res.error ? res.error : msg });
    }
  };

  const handleBuy = (targetId: string, name: string) => {
    const err = onBuyPlayer(targetId);
    if (err) {
      setFeedback({ type: 'err', text: err });
    } else {
      setFeedback({
        type: 'ok',
        text: t('transfers.signedFeedback', { name, club: userClub.name }),
      });
    }
  };

  const handleSell = (playerId: string, name: string) => {
    const err = onSellPlayer(playerId);
    if (err) {
      setFeedback({ type: 'err', text: err });
    } else {
      setFeedback({
        type: 'ok',
        text: t('transfers.soldFeedback', { name }),
      });
    }
  };

  const handleLoanOut = (playerId: string, name: string) => {
    if (!onLoanOut) return;
    const res = onLoanOut(playerId);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
    } else {
      setFeedback({
        type: 'ok',
        text: t('transfers.loanedOutFeedback', { name, club: res.toClubName ?? '' }),
      });
    }
  };

  const handleRecall = (loanId: string) => {
    if (!onRecallLoan) return;
    const err = onRecallLoan(loanId);
    if (err) setFeedback({ type: 'err', text: err });
    else setFeedback({ type: 'ok', text: t('transfers.recalledFeedback') });
  };

  const handleBuyOption = (loanId: string) => {
    if (!onExerciseBuyOption) return;
    const err = onExerciseBuyOption(loanId);
    if (err) setFeedback({ type: 'err', text: err });
    else setFeedback({ type: 'ok', text: t('transfers.buyOptionFeedback') });
  };

  return (
    <div className="space-y-4">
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

        {/* 4-Tab Market Switcher */}
        <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800">
          {(
            [
              { id: 'buy', label: t('transfers.buyTab', { count: career.transferMarket.length }) },
              { id: 'sell', label: t('transfers.sellTab', { count: userClub.squad.length }) },
              { id: 'loans', label: t('transfers.loansTab', { count: loans.length }) },
              { id: 'news', label: t('transfers.newsTab') },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                if (item.id !== 'buy') {
                  setNegotiatingTarget(null);
                  setOfferDraft(null);
                }
              }}
              className={`min-h-[42px] px-1 text-[11px] font-semibold rounded-lg truncate transition-colors cursor-pointer ${
                tab === item.id
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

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

      {/* Contract & Loan Negotiation Panel */}
      {tab === 'buy' && negotiatingTarget && offerDraft && (
        <section className="border-2 border-orange-500/60 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-orange-600 dark:text-orange-400 flex items-center gap-1.5">
                <Handshake className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('transfers.negotiationTitle')}</span>
              </div>
              <h3 className="font-display text-lg font-bold truncate">
                {negotiatingTarget.player.name}{' '}
                <span className="text-xs font-mono-num font-semibold text-neutral-500">
                  ({negotiatingTarget.player.role} · {negotiatingTarget.player.rating} {t('setup.ovr')})
                </span>
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setNegotiatingTarget(null);
                setOfferDraft(null);
              }}
              aria-label={t('tactics.cancel')}
              className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-neutral-400 hover:text-neutral-600 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Permanent vs Loan Toggle */}
          {negotiatingTarget.loanAvailable && (
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800">
              <button
                type="button"
                onClick={() =>
                  setOfferDraft({
                    ...offerDraft,
                    isLoan: false,
                    transferFee: negotiatingTarget.askingPrice,
                  })
                }
                className={`min-h-[38px] text-xs font-semibold rounded-lg cursor-pointer ${
                  !offerDraft.isLoan
                    ? 'bg-orange-500 text-white'
                    : 'text-neutral-600 dark:text-neutral-300'
                }`}
              >
                {t('transfers.permanentDeal')}
              </button>
              <button
                type="button"
                onClick={() =>
                  setOfferDraft({
                    ...offerDraft,
                    isLoan: true,
                    transferFee:
                      negotiatingTarget.loanFee ??
                      Math.round((negotiatingTarget.askingPrice * 0.14) / 50_000) * 50_000,
                    contractYears: 1,
                    signingBonus: 0,
                  })
                }
                className={`min-h-[38px] text-xs font-semibold rounded-lg cursor-pointer ${
                  offerDraft.isLoan
                    ? 'bg-orange-500 text-white'
                    : 'text-neutral-600 dark:text-neutral-300'
                }`}
              >
                {t('transfers.loanDeal')}
              </button>
            </div>
          )}

          <div className="space-y-3 text-xs">
            {/* Transfer / Loan Fee */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-neutral-500 dark:text-neutral-400">
                {offerDraft.isLoan ? t('transfers.loanFee') : t('transfers.transferFee')}
              </span>
              <div className="flex items-center gap-1.5 font-mono-num">
                <button
                  type="button"
                  onClick={() =>
                    setOfferDraft({
                      ...offerDraft,
                      transferFee: Math.max(
                        100_000,
                        Math.round((offerDraft.transferFee * 0.92) / 100_000) * 100_000
                      ),
                    })
                  }
                  className="min-h-[36px] min-w-[36px] rounded-lg border border-neutral-200 dark:border-neutral-700 font-bold cursor-pointer"
                >
                  -
                </button>
                <span className="font-bold w-20 text-center ltr-nums">
                  {formatMoney(offerDraft.transferFee)}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setOfferDraft({
                      ...offerDraft,
                      transferFee:
                        Math.round((offerDraft.transferFee * 1.08) / 100_000) * 100_000,
                    })
                  }
                  className="min-h-[36px] min-w-[36px] rounded-lg border border-neutral-200 dark:border-neutral-700 font-bold cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            {/* Weekly Wage */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-neutral-500 dark:text-neutral-400">{t('transfers.weeklyWage')}</span>
              <div className="flex items-center gap-1.5 font-mono-num">
                <button
                  type="button"
                  onClick={() =>
                    setOfferDraft({
                      ...offerDraft,
                      weeklyWage: Math.max(10_000, offerDraft.weeklyWage - 10_000),
                    })
                  }
                  className="min-h-[36px] min-w-[36px] rounded-lg border border-neutral-200 dark:border-neutral-700 font-bold cursor-pointer"
                >
                  -
                </button>
                <span className="font-bold w-20 text-center ltr-nums">
                  {formatMoney(offerDraft.weeklyWage)}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setOfferDraft({
                      ...offerDraft,
                      weeklyWage: offerDraft.weeklyWage + 10_000,
                    })
                  }
                  className="min-h-[36px] min-w-[36px] rounded-lg border border-neutral-200 dark:border-neutral-700 font-bold cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            {/* Contract Years & Signing Bonus */}
            {!offerDraft.isLoan && (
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
                        onClick={() => setOfferDraft({ ...offerDraft, contractYears: yr })}
                        className={`min-h-[34px] min-w-[34px] rounded-lg font-mono-num font-bold cursor-pointer ${
                          offerDraft.contractYears === yr
                            ? 'bg-orange-500 text-white'
                            : 'bg-neutral-100 dark:bg-neutral-800'
                        }`}
                      >
                        {yr}Y
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-neutral-500 dark:text-neutral-400">
                    {t('transfers.signingBonus')}
                  </span>
                  <span className="font-mono-num font-bold ltr-nums">
                    {formatMoney(offerDraft.signingBonus)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-neutral-500 dark:text-neutral-400">
                    {t('transfers.releaseClause')}
                  </span>
                  <span className="font-mono-num font-semibold text-neutral-600 dark:text-neutral-300 ltr-nums">
                    {formatMoney(offerDraft.releaseClause)}
                  </span>
                </div>
              </>
            )}

            {offerDraft.isLoan && offerDraft.buyOptionFee && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-neutral-500 dark:text-neutral-400">
                  {t('transfers.buyOption')}
                </span>
                <span className="font-mono-num font-bold text-orange-600 dark:text-orange-400 ltr-nums">
                  {formatMoney(offerDraft.buyOptionFee)}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleSubmitOffer}
            disabled={userClub.budget < offerDraft.transferFee + offerDraft.signingBonus}
            className="w-full h-11 rounded-xl bg-orange-500 hover:bg-orange-400 active:scale-[0.98] disabled:bg-neutral-200 dark:disabled:bg-neutral-800 disabled:text-neutral-400 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
          >
            {t('transfers.submitOffer', {
              total: formatMoney(offerDraft.transferFee + offerDraft.signingBonus),
            })}
          </button>
        </section>
      )}

      {/* Search & Position Filters (Buy & Sell tabs) */}
      {(tab === 'buy' || tab === 'sell') && (
        <div className="space-y-2.5">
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
              className="w-full h-12 ps-10 pe-10 text-base rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
            {query && (
              <button
                type="button"
                aria-label={t('transfers.clearSearch')}
                onClick={() => setQuery('')}
                className="absolute end-1.5 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-neutral-400 hover:text-neutral-600 cursor-pointer"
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
                className={`min-h-[40px] text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  posFilter === pos
                    ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                {translatePosFilter(pos, lang)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* TAB 1: MARKET (BUY / NEGOTIATE) */}
      {tab === 'buy' && (
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 divide-y divide-neutral-100 dark:divide-neutral-800/80 overflow-hidden">
          {filteredMarket.length === 0 ? (
            <div className="p-8 text-center text-sm text-neutral-500 dark:text-neutral-400">
              {t('transfers.noTargets')}
            </div>
          ) : (
            filteredMarket.map((target) => {
              const canAfford = userClub.budget >= target.askingPrice;
              return (
                <div key={target.id} className="p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono-num text-[11px] font-bold px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 shrink-0">
                          {target.player.role}
                        </span>
                        <span className="font-semibold text-sm truncate">{target.player.name}</span>
                        <span className="font-mono-num text-xs font-bold text-orange-600 dark:text-orange-400 shrink-0">
                          {target.player.rating} {t('setup.ovr')}
                        </span>
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                        {target.sellerClubName} · {t('setup.ageUnit', { age: target.player.age })} ·{' '}
                        {t('transfers.perWeek', { amount: formatMoney(target.player.wage) })}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-num text-sm font-bold text-neutral-900 dark:text-neutral-100 ltr-nums">
                          {formatMoney(target.askingPrice)}
                        </span>
                        {target.demandLevel === 'hot' && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[10px] font-bold inline-flex items-center gap-0.5">
                            <Flame className="w-3 h-3" aria-hidden="true" />
                            {t('transfers.demandHot')}
                          </span>
                        )}
                        {target.demandLevel === 'rising' && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                            {t('transfers.demandRising')}
                          </span>
                        )}
                        {target.competingClubs && target.competingClubs.length > 0 && (
                          <span className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                            {t('transfers.rivalsInterested', {
                              clubs: target.competingClubs.slice(0, 2).join(', '),
                            })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => openNegotiation(target)}
                      className="min-h-[42px] px-3 rounded-xl border border-orange-600/40 text-orange-700 dark:text-orange-300 bg-orange-50/50 dark:bg-orange-950/25 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Handshake className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('transfers.negotiate')}</span>
                    </button>
                    <button
                      type="button"
                      disabled={!canAfford}
                      aria-label={t('transfers.signAria', { name: target.player.name })}
                      onClick={() => handleBuy(target.id, target.player.name)}
                      className="min-h-[42px] px-3 rounded-xl bg-orange-500 hover:bg-orange-400 active:scale-[0.97] disabled:bg-neutral-200 dark:disabled:bg-neutral-800 disabled:text-neutral-400 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('transfers.sign')}</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </section>
      )}

      {/* TAB 2: SELL & LOAN OUT */}
      {tab === 'sell' && (
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 divide-y divide-neutral-100 dark:divide-neutral-800/80 overflow-hidden">
          {filteredSquad.map((player) => {
            const squadIdx = userClub.squad.findIndex((p) => p.id === player.id);
            const isBench = squadIdx >= 11;
            const saleFee = Math.round((player.value * 0.92) / 100_000) * 100_000;
            const minReached = userClub.squad.length <= 16;
            const chem = getPlayerChemistryInfo(player);
            return (
              <div key={player.id} className="p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono-num text-[11px] font-bold px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 shrink-0 ltr-nums">
                        #{player.shirtNumber}
                      </span>
                      <span className="font-semibold text-sm truncate">{player.name}</span>
                      <span className="font-mono-num text-xs font-bold shrink-0">
                        {player.rating} {t('setup.ovr')}
                      </span>
                    </div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      {player.role} · {t('setup.ageUnit', { age: player.age })} ·{' '}
                      {translateChemShort(player.monthsAtClub, chem.bonus, lang)}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-sm font-bold text-orange-600 dark:text-orange-400 ltr-nums">
                        {formatMoney(saleFee)}
                      </span>
                      {player.transferRequested && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                          <AlertCircle className="w-3 h-3" aria-hidden="true" />
                          {t('transfers.transferRequested')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={minReached || !isBench}
                    onClick={() => handleLoanOut(player.id, player.name)}
                    className="min-h-[40px] px-3 rounded-xl border border-sky-300 dark:border-sky-800 text-sky-700 dark:text-sky-300 disabled:opacity-35 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('transfers.loanOut')}</span>
                  </button>
                  <button
                    type="button"
                    disabled={minReached}
                    aria-label={t('transfers.sellAria', { name: player.name })}
                    onClick={() => handleSell(player.id, player.name)}
                    className="min-h-[40px] px-3 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 disabled:opacity-35 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <UserMinus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('transfers.sell')}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* TAB 3: ACTIVE LOANS */}
      {tab === 'loans' && (
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 font-semibold text-sm">
            {t('transfers.activeLoansTitle')}
          </div>
          {loans.length === 0 ? (
            <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
              {t('transfers.noLoans')}
            </div>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
              {loans.map((deal) => (
                <div key={deal.id} className="p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-semibold text-sm truncate">
                      {deal.player.name}{' '}
                      <span className="text-xs font-mono-num text-orange-600 dark:text-orange-400">
                        {deal.player.rating} {t('setup.ovr')}
                      </span>
                    </div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {deal.direction === 'in'
                        ? t('transfers.loanInFrom', { club: deal.fromClubName })
                        : t('transfers.loanOutTo', { club: deal.toClubName })}
                    </div>
                  </div>
                  {deal.direction === 'out' ? (
                    <button
                      type="button"
                      onClick={() => handleRecall(deal.id)}
                      className="min-h-[40px] px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      {t('transfers.recall')}
                    </button>
                  ) : deal.buyOptionFee ? (
                    <button
                      type="button"
                      disabled={userClub.budget < deal.buyOptionFee}
                      onClick={() => handleBuyOption(deal.id)}
                      className="min-h-[40px] px-3 rounded-xl bg-orange-500 text-white disabled:opacity-40 text-xs font-semibold shrink-0 cursor-pointer ltr-nums"
                    >
                      {t('transfers.triggerBuy', { fee: formatMoney(deal.buyOptionFee) })}
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: TRANSFER NEWS FEED */}
      {tab === 'news' && (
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
      )}
    </div>
  );
};
