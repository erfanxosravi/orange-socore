import React, { useState } from 'react';
import { ArrowLeftRight, Sparkles, Users, X } from 'lucide-react';
import {
  autoPickLineup,
  FORMATION_LIST,
  FORMATIONS,
  getEffectivePlayerRating,
  getHarmonyEffectiveRating,
  getTeamLineRatings,
  swapSquadPlayers,
} from '../engine/formations';
import { getClubHarmony, getPlayerChemistryInfo } from '../engine/harmony';
import { formatMoney } from '../engine/season';
import type { Club, FormationId, Mentality, Player } from '../engine/types';

interface TacticsViewProps {
  club: Club;
  onUpdateClub: (nextClub: Club) => void;
}

const MENTALITIES: { id: Mentality; label: string; hint: string }[] = [
  { id: 'defensive', label: 'Defensive', hint: 'Tighter backline, lower counter risk' },
  { id: 'balanced', label: 'Balanced', hint: 'Controlled shape across all thirds' },
  { id: 'attacking', label: 'Attacking', hint: 'Higher press & shot volume' },
];

export const TacticsView: React.FC<TacticsViewProps> = ({ club, onUpdateClub }) => {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const slots = FORMATIONS[club.formation];
  const starters = club.squad.slice(0, 11);
  const bench = club.squad.slice(11);
  const ratings = getTeamLineRatings(club);
  const harmony = getClubHarmony(club);

  const selectedPlayer: Player | null =
    selectedIndex !== null ? club.squad[selectedIndex] ?? null : null;

  const handlePlayerTap = (index: number) => {
    if (selectedIndex === null) {
      setSelectedIndex(index);
      return;
    }
    if (selectedIndex === index) {
      setSelectedIndex(null);
      return;
    }
    const nextSquad = swapSquadPlayers(club.squad, selectedIndex, index);
    onUpdateClub({ ...club, squad: nextSquad });
    setSelectedIndex(null);
  };

  const handleFormationChange = (formation: FormationId) => {
    setSelectedIndex(null);
    onUpdateClub({
      ...club,
      formation,
      squad: autoPickLineup(club.squad, formation),
    });
  };

  const handleMentalityChange = (mentality: Mentality) => {
    onUpdateClub({ ...club, mentality });
  };

  const handleAutoPick = () => {
    setSelectedIndex(null);
    onUpdateClub({
      ...club,
      squad: autoPickLineup(club.squad, club.formation),
    });
  };

  const renderSquadRow = (player: Player, index: number) => {
    const isStarter = index < 11;
    const slot = isStarter ? slots[index] : null;
    const posEff = slot ? getEffectivePlayerRating(player, slot.position) : player.rating;
    const isSelected = selectedIndex === index;
    const outOfPos = slot ? posEff < player.rating : false;
    const chem = getPlayerChemistryInfo(player);

    return (
      <button
        key={player.id}
        type="button"
        onClick={() => handlePlayerTap(index)}
        aria-label={`Select ${player.name} (${isStarter ? slot?.label : 'Bench'}) to swap`}
        className={`w-full min-h-[64px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
          isSelected
            ? 'bg-amber-50 dark:bg-amber-950/45'
            : 'active:bg-slate-100 dark:active:bg-slate-800/70'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`min-w-[52px] py-1.5 px-1.5 rounded-lg text-center font-mono-num text-[11px] font-semibold shrink-0 ${
              isSelected
                ? 'bg-amber-400 text-slate-950'
                : isStarter
                  ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
            }`}
          >
            {isStarter ? slot?.label : `SUB ${index - 10}`}
          </span>
          <div className="min-w-0">
            <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
              <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400 mr-1.5">
                #{player.shirtNumber}
              </span>
              {player.name}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {player.role} · {player.age}y · {formatMoney(player.value)} ·{' '}
              <span
                className={
                  chem.bonus > 0
                    ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                    : 'text-amber-600 dark:text-amber-400 font-medium'
                }
              >
                {chem.shortLabel}
              </span>
              {outOfPos ? ` · Fit ${posEff}` : ''}
            </div>
          </div>
        </div>

        <div className="text-right shrink-0 font-mono-num">
          <div
            className={`text-base font-bold leading-none ${
              outOfPos ? 'text-amber-600 dark:text-amber-400' : ''
            }`}
          >
            {player.rating}
            {chem.bonus > 0 && (
              <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 ml-0.5">
                +{chem.bonus}
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {player.goals}G · {player.assists}A
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-4">
      {/* Tactical Controls Card */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-3.5 space-y-3.5">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Formation</div>
          <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {FORMATION_LIST.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => handleFormationChange(f)}
                className={`min-h-[44px] px-1 text-xs font-semibold font-mono-num rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  club.formation === f
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">Mentality</div>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {MENTALITIES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => handleMentalityChange(m.id)}
                title={m.hint}
                className={`min-h-[44px] px-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  club.mentality === m.id
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-3 text-xs font-mono-num">
            <div>
              <span className="text-slate-500 dark:text-slate-400">OVR</span>{' '}
              <span className="text-sm font-bold">{ratings.overall}</span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">ATT</span>{' '}
              <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                {ratings.attack}
              </span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">MID</span>{' '}
              <span className="text-sm font-bold">{ratings.midfield}</span>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">DEF</span>{' '}
              <span className="text-sm font-bold">{ratings.defense}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAutoPick}
            className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 active:scale-[0.98] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-transform cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>Best XI</span>
          </button>
        </div>

        {/* Team Harmony Status Inside Tactical Controls */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Team Harmony</span>
            </div>
            <span className="font-mono-num text-xs font-bold text-emerald-600 dark:text-emerald-400">
              {harmony.harmonyScore}% · {harmony.tierLabel} (+{harmony.avgBonus.toFixed(1)} OVR)
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${harmony.harmonyScore}%` }}
            />
          </div>
          <div className="grid grid-cols-4 gap-1 text-[11px] font-mono-num text-center pt-0.5">
            {[
              { label: '1m+', bonus: '+1', met: harmony.avgMonths >= 1 },
              { label: '6m+', bonus: '+2', met: harmony.avgMonths >= 6 },
              { label: '1y+', bonus: '+3', met: harmony.avgMonths >= 12 },
              { label: '2y+', bonus: '+4', met: harmony.avgMonths >= 24 },
            ].map((tier) => (
              <div
                key={tier.label}
                className={`py-1 rounded-lg ${
                  tier.met
                    ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 font-semibold'
                    : 'bg-slate-100 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400'
                }`}
              >
                {tier.label} {tier.bonus}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Inline Swap Prompt (non-floating so it never covers GK on pitch) */}
      {selectedPlayer && (
        <div
          role="status"
          className="min-h-[48px] rounded-2xl bg-amber-400 text-slate-950 px-3.5 py-2 shadow-sm flex items-center justify-between gap-2 border border-amber-300"
        >
          <div className="flex items-center gap-2 min-w-0 text-xs">
            <ArrowLeftRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate font-medium">
              Swap: <strong>{selectedPlayer.name}</strong> ({selectedPlayer.rating})
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedIndex(null)}
            aria-label="Cancel swap"
            className="min-h-[44px] px-3 rounded-xl bg-slate-950/15 font-semibold text-xs inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Cancel</span>
          </button>
        </div>
      )}

      {/* Interactive Pitch */}
      <section
        className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-3.5"
        aria-label="Starting XI Tactical Pitch"
      >
        <div className="flex items-center justify-between mb-2.5 px-0.5">
          <h2 className="font-semibold text-sm">Starting XI ({club.formation})</h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {selectedPlayer ? 'Tap target to swap' : 'Tap any player to swap'}
          </span>
        </div>

        <div className="relative w-full aspect-[4/5] rounded-2xl overflow-hidden border border-emerald-800/40 bg-emerald-900 select-none">
          <svg viewBox="0 0 400 500" className="absolute inset-0 w-full h-full" aria-hidden="true">
            {Array.from({ length: 10 }).map((_, idx) => (
              <rect
                key={idx}
                x="0"
                y={idx * 50}
                width="400"
                height="50"
                fill={idx % 2 === 0 ? '#14532D' : '#166534'}
              />
            ))}
            <rect
              x="16"
              y="16"
              width="368"
              height="468"
              fill="none"
              stroke="rgba(255,255,255,0.42)"
              strokeWidth="2"
            />
            <line
              x1="16"
              y1="250"
              x2="384"
              y2="250"
              stroke="rgba(255,255,255,0.42)"
              strokeWidth="2"
            />
            <circle
              cx="200"
              cy="250"
              r="46"
              fill="none"
              stroke="rgba(255,255,255,0.42)"
              strokeWidth="2"
            />
            <circle cx="200" cy="250" r="3" fill="rgba(255,255,255,0.6)" />
            <rect
              x="105"
              y="16"
              width="190"
              height="72"
              fill="none"
              stroke="rgba(255,255,255,0.42)"
              strokeWidth="2"
            />
            <rect
              x="150"
              y="16"
              width="100"
              height="26"
              fill="none"
              stroke="rgba(255,255,255,0.42)"
              strokeWidth="2"
            />
            <rect
              x="105"
              y="412"
              width="190"
              height="72"
              fill="none"
              stroke="rgba(255,255,255,0.42)"
              strokeWidth="2"
            />
            <rect
              x="150"
              y="458"
              width="100"
              height="26"
              fill="none"
              stroke="rgba(255,255,255,0.42)"
              strokeWidth="2"
            />
          </svg>

          {slots.map((slot, idx) => {
            const player = starters[idx];
            if (!player) return null;
            const isSelected = selectedIndex === idx;
            const posEff = getEffectivePlayerRating(player, slot.position);
            const eff = getHarmonyEffectiveRating(player, slot.position);
            const outOfPos = posEff < player.rating;
            const parts = player.name.split(' ');
            const surname =
              parts.length >= 2 &&
              ['de', 'van', 'ter', 'di', 'da', 'el', 'al'].includes(
                parts[parts.length - 2].toLowerCase()
              )
                ? `${parts[parts.length - 2]} ${parts[parts.length - 1]}`
                : parts[parts.length - 1];

            return (
              <button
                key={`${slot.label}-${idx}`}
                type="button"
                onClick={() => handlePlayerTap(idx)}
                aria-label={`Pitch slot ${slot.label}: ${player.name}, rating ${eff}`}
                style={{
                  left: `${slot.x}%`,
                  top: `${slot.y}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`absolute min-w-[48px] min-h-[48px] flex flex-col items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-white rounded-xl ${
                  isSelected ? 'z-20 scale-110' : 'z-10 active:scale-95'
                } transition-transform`}
              >
                <div
                  className={`w-10 h-10 rounded-full flex flex-col items-center justify-center border-2 shadow-md font-mono-num ${
                    isSelected
                      ? 'bg-amber-400 text-slate-950 border-white ring-4 ring-amber-300/60'
                      : outOfPos
                        ? 'bg-amber-950/90 text-amber-200 border-amber-400'
                        : 'bg-slate-950/90 text-white border-white/85'
                  }`}
                >
                  <span className="text-xs font-bold leading-none">{eff}</span>
                  <span className="text-[9px] uppercase opacity-80 leading-none mt-0.5">
                    {slot.label}
                  </span>
                </div>
                <span
                  className={`mt-1 px-1.5 py-0.5 rounded text-[10px] font-semibold leading-tight max-w-[90px] truncate ${
                    isSelected
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-950/85 text-white'
                  }`}
                >
                  #{player.shirtNumber} {surname}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Grouped Starting XI & Bench Lists */}
      <section
        className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden"
        aria-label="Full squad list"
      >
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-800/30 min-h-[48px]">
          <h2 className="font-semibold text-sm">Starting XI (11)</h2>
          {selectedPlayer ? (
            <button
              type="button"
              onClick={() => setSelectedIndex(null)}
              className="min-h-[36px] px-2.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cancel ({selectedPlayer.name.split(' ').pop()})</span>
            </button>
          ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400">Tap to swap</span>
          )}
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {starters.map((player, index) => renderSquadRow(player, index))}
        </div>

        <div className="px-4 py-2.5 border-y border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-800/30 min-h-[48px]">
          <h2 className="font-semibold text-sm">Bench &amp; Reserves ({bench.length})</h2>
          {selectedPlayer ? (
            <button
              type="button"
              onClick={() => setSelectedIndex(null)}
              className="min-h-[36px] px-2.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cancel ({selectedPlayer.name.split(' ').pop()})</span>
            </button>
          ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {club.squad.length} Total
            </span>
          )}
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {bench.map((player, i) => renderSquadRow(player, i + 11))}
        </div>
      </section>
    </div>
  );
};
