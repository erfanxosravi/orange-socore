import React, { useMemo, useState } from 'react';
import { Search, UserMinus, UserPlus, X } from 'lucide-react';
import { getClubHarmony, getPlayerChemistryInfo } from '../engine/harmony';
import { formatMoney } from '../engine/season';
import type { CareerState, Position } from '../engine/types';

interface TransfersViewProps {
  career: CareerState;
  onBuyPlayer: (targetId: string) => string | undefined;
  onSellPlayer: (playerId: string) => string | undefined;
}

const POS_FILTERS: ('ALL' | Position)[] = ['ALL', 'GK', 'DEF', 'MID', 'FWD'];

export const TransfersView: React.FC<TransfersViewProps> = ({
  career,
  onBuyPlayer,
  onSellPlayer,
}) => {
  const [tab, setTab] = useState<'buy' | 'sell'>('buy');
  const [posFilter, setPosFilter] = useState<'ALL' | Position>('ALL');
  const [query, setQuery] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const userClub = career.clubs[career.userClubId];
  const harmony = getClubHarmony(userClub);

  const filteredMarket = useMemo(() => {
    const q = query.trim().toLowerCase();
    return career.transferMarket.filter((t) => {
      if (posFilter !== 'ALL' && t.player.position !== posFilter) return false;
      if (
        q &&
        !t.player.name.toLowerCase().includes(q) &&
        !t.sellerClubName.toLowerCase().includes(q)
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

  const handleBuy = (targetId: string, name: string) => {
    const err = onBuyPlayer(targetId);
    if (err) {
      setFeedback({ type: 'err', text: err });
    } else {
      setFeedback({ type: 'ok', text: `Signed ${name} to ${userClub.name}.` });
    }
  };

  const handleSell = (playerId: string, name: string) => {
    const err = onSellPlayer(playerId);
    if (err) {
      setFeedback({ type: 'err', text: err });
    } else {
      setFeedback({ type: 'ok', text: `Sold ${name}. Funds added to budget.` });
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        <div className="flex items-end justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-bold">Transfer Market</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              Budget{' '}
              <strong className="font-mono-num text-emerald-600 dark:text-emerald-400">
                {formatMoney(userClub.budget)}
              </strong>{' '}
              · {userClub.squad.length}/28 · Harmony{' '}
              <strong className="font-mono-num text-emerald-600 dark:text-emerald-400">
                {harmony.harmonyScore}%
              </strong>
            </p>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
            {tab === 'buy'
              ? `${(career.retiredNumbers?.[userClub.id] ?? []).length} #s retired`
              : 'Weekly refresh'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setTab('buy')}
            className={`min-h-[44px] px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              tab === 'buy'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Buy ({career.transferMarket.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('sell')}
            className={`min-h-[44px] px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              tab === 'sell'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Sell ({userClub.squad.length})
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setFeedback(null)}
            className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Search & Position Filters */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search player or club..."
            aria-label="Search transfer market"
            className="w-full h-12 pl-10 pr-10 text-base rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery('')}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800">
          {POS_FILTERS.map((pos) => (
            <button
              key={pos}
              type="button"
              onClick={() => setPosFilter(pos)}
              className={`min-h-[40px] text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                posFilter === pos
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {pos}
            </button>
          ))}
        </div>
      </div>

      {tab === 'buy' ? (
        <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
          {filteredMarket.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No transfer targets match your filter. Play a matchday to refresh scouts.
            </div>
          ) : (
            filteredMarket.map((target) => {
              const canAfford = userClub.budget >= target.askingPrice;
              return (
                <div
                  key={target.id}
                  className="p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono-num text-[11px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0">
                        {target.player.role}
                      </span>
                      <span className="font-semibold text-sm truncate">{target.player.name}</span>
                      <span className="font-mono-num text-xs font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                        {target.player.rating} OVR
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {target.sellerClubName} · {target.player.age}y ·{' '}
                      {formatMoney(target.player.wage)}/wk
                    </div>
                    <div className="font-mono-num text-sm font-bold text-slate-900 dark:text-slate-100">
                      {formatMoney(target.askingPrice)}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canAfford}
                    aria-label={`Sign ${target.player.name}`}
                    onClick={() => handleBuy(target.id, target.player.name)}
                    className="min-h-[44px] min-w-[84px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.97] disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 transition-transform cursor-pointer disabled:cursor-not-allowed"
                  >
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                    <span>Sign</span>
                  </button>
                </div>
              );
            })
          )}
        </section>
      ) : (
        <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
          {filteredSquad.map((player) => {
            const saleFee = Math.round((player.value * 0.92) / 100_000) * 100_000;
            const minReached = userClub.squad.length <= 16;
            const chem = getPlayerChemistryInfo(player);
            return (
              <div key={player.id} className="p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono-num text-[11px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0">
                      #{player.shirtNumber}
                    </span>
                    <span className="font-semibold text-sm truncate">{player.name}</span>
                    <span className="font-mono-num text-xs font-bold shrink-0">
                      {player.rating} OVR
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {player.role} · {player.age}y · {player.goals}G · {player.assists}A · {chem.shortLabel}
                  </div>
                  <div className="font-mono-num text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    {formatMoney(saleFee)}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={minReached}
                  aria-label={`Sell ${player.name}`}
                  onClick={() => handleSell(player.id, player.name)}
                  className="min-h-[44px] min-w-[84px] px-3.5 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 active:scale-[0.97] disabled:opacity-35 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 transition-transform cursor-pointer disabled:cursor-not-allowed"
                >
                  <UserMinus className="w-4 h-4" aria-hidden="true" />
                  <span>Sell</span>
                </button>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
};
