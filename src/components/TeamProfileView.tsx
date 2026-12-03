import React, { useMemo, useState } from 'react';
import { ArrowLeft, Award, Shield, Trophy, Users } from 'lucide-react';
import { FORMATIONS, getEffectivePlayerRating, getHarmonyEffectiveRating } from '../engine/formations';
import { formatMoney, getOrdinal } from '../engine/season';
import { buildTeamProfileSummary } from '../engine/teamProfiles';
import type { CareerState, Player } from '../engine/types';
import { ClubCrest } from './ClubCrest';

type ProfileTab = 'overview' | 'squad' | 'stats' | 'club';

interface TeamProfileViewProps {
  career: CareerState;
  clubId: string;
  onBack: () => void;
  onSelectOpponentClub?: (clubId: string) => void;
}

const MENTALITY_LABELS = {
  defensive: 'Defensive',
  balanced: 'Balanced',
  attacking: 'Attacking',
} as const;

export const TeamProfileView: React.FC<TeamProfileViewProps> = ({
  career,
  clubId,
  onBack,
  onSelectOpponentClub,
}) => {
  const [tab, setTab] = useState<ProfileTab>('overview');
  const [inspectedStarterIdx, setInspectedStarterIdx] = useState<number | null>(null);

  const profile = useMemo(() => buildTeamProfileSummary(career, clubId), [career, clubId]);

  if (!profile) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3 -ml-1 rounded-xl text-xs font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>League Table</span>
        </button>
        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
          Club profile could not be loaded.
        </div>
      </div>
    );
  }

  const {
    club,
    isUserClub,
    leagueName,
    standingsRow,
    lineRatings,
    harmony,
    stadiumCapacity,
    stadiumTierLabel,
    reputation,
    financialStatus,
    bestPlayers,
    squadStats,
    matchStats,
    clubInfo,
  } = profile;

  const slots = FORMATIONS[squadStats.preferredFormation];
  const inspectedPlayer: Player | null =
    inspectedStarterIdx !== null ? squadStats.starters[inspectedStarterIdx] ?? null : null;

  return (
    <div className="space-y-4">
      {/* Top Back Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3 -ml-1 rounded-xl text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to League</span>
        </button>
        <span className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
          {club.shortName} · Team Profile
        </span>
      </div>

      {/* Team Overview Hero Card */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ClubCrest
              shortName={club.shortName}
              primaryColor={club.primaryColor}
              secondaryColor={club.secondaryColor}
              size="lg"
            />
            <div className="min-w-0">
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {leagueName} · {clubInfo.city}
                {isUserClub ? ' · Your Club' : ''}
              </div>
              <h2 className="font-display text-2xl font-bold truncate">{club.name}</h2>
            </div>
          </div>

          <div className="text-right shrink-0 font-mono-num">
            <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 leading-none">
              {lineRatings.overall}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">OVR</div>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 font-mono-num">
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Table</div>
            <div className="text-sm font-bold mt-0.5">
              {standingsRow.rank}
              {getOrdinal(standingsRow.rank)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {standingsRow.points} pts
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Record</div>
            <div className="text-sm font-bold mt-0.5">
              {standingsRow.won}-{standingsRow.drawn}-{standingsRow.lost}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {standingsRow.played} played
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Goals</div>
            <div className="text-sm font-bold mt-0.5">
              {standingsRow.gf}:{standingsRow.ga}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              GD {standingsRow.gd > 0 ? `+${standingsRow.gd}` : standingsRow.gd}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Rep</div>
            <div className="text-sm font-bold text-amber-600 dark:text-amber-400 mt-0.5">
              {reputation.stars}/5
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {reputation.label.split(' ')[0]}
            </div>
          </div>
        </div>
      </section>

      {/* 4-Tab Profile Navigation */}
      <div
        role="tablist"
        aria-label="Team profile sections"
        className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800"
      >
        {(
          [
            { id: 'overview', label: 'Overview' },
            { id: 'squad', label: 'Squad' },
            { id: 'stats', label: 'Stats' },
            { id: 'club', label: 'Club Info' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`min-h-[44px] px-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
              tab === item.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW & BEST PLAYERS */}
      {tab === 'overview' && (
        <div className="space-y-4">
          {/* Club Snapshot: Stadium, Finances, Reputation & Objective */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs text-slate-500 dark:text-slate-400">Stadium</div>
                <div className="font-semibold text-sm truncate">{club.stadium}</div>
              </div>
              <div className="text-right shrink-0 font-mono-num">
                <div className="text-sm font-bold">{stadiumCapacity.toLocaleString()}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {stadiumTierLabel}
                </div>
              </div>
            </div>

            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs text-slate-500 dark:text-slate-400">Financial Status</div>
                <div className="font-semibold text-sm">
                  {financialStatus.label} · Squad {formatMoney(financialStatus.squadValue)}
                </div>
              </div>
              <div className="text-right shrink-0 font-mono-num">
                <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  {formatMoney(financialStatus.budget)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {formatMoney(financialStatus.weeklyWages)}/wk
                </div>
              </div>
            </div>

            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs text-slate-500 dark:text-slate-400">Club Reputation</div>
                <div className="font-semibold text-sm">{reputation.label}</div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Board: {club.objective.label}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                  Manager: {clubInfo.manager}
                </div>
              </div>
            </div>
          </section>

          {/* Best Player by Line */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-semibold text-sm">Key Positional Leaders</h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">Best by Line</span>
            </div>
            <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 dark:divide-slate-800">
              {[
                { label: 'Best Attacker', player: bestPlayers.bestAttacker },
                { label: 'Best Midfielder', player: bestPlayers.bestMidfielder },
                { label: 'Best Defender', player: bestPlayers.bestDefender },
                { label: 'Best Goalkeeper', player: bestPlayers.bestGoalkeeper },
              ].map((slot) => (
                <div key={slot.label} className="p-3.5 min-w-0 space-y-1">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{slot.label}</div>
                  {slot.player ? (
                    <>
                      <div className="font-semibold text-sm truncate">{slot.player.name}</div>
                      <div className="flex items-center justify-between gap-1 text-xs font-mono-num">
                        <span className="text-slate-500 dark:text-slate-400 truncate">
                          {slot.player.role} · {slot.player.age}y · {slot.player.nationality}
                        </span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                          {slot.player.rating}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="text-xs text-slate-400">—</div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Highest-Rated Players */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-semibold text-sm">Highest-Rated Players</h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">Top 5 OVR</span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {bestPlayers.highestRated.map((p, idx) => (
                <div key={p.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-5 font-mono-num text-xs font-bold text-slate-400 shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate">
                        <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400 mr-1.5">
                          #{p.shirtNumber}
                        </span>
                        {p.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {p.role} · {p.age}y · {p.nationality}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 font-mono-num">
                    <div className="text-base font-bold leading-none">{p.rating}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {p.goals}G · {p.assists}A
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Top Scorers & Assist Leaders */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-semibold text-sm">Goals &amp; Playmaking Leaders</h3>
            </div>
            <div className="grid grid-cols-2 divide-x divide-slate-100 dark:divide-slate-800">
              <div className="p-3.5 space-y-2 min-w-0">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Top Scorers
                </div>
                {bestPlayers.topScorers.map((p) => (
                  <div key={`g-${p.id}`} className="flex items-center justify-between gap-1.5 text-xs">
                    <span className="truncate font-medium">{p.name}</span>
                    <span className="font-mono-num font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                      {p.goals}G
                    </span>
                  </div>
                ))}
              </div>
              <div className="p-3.5 space-y-2 min-w-0">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Most Assists
                </div>
                {bestPlayers.topAssists.map((p) => (
                  <div key={`a-${p.id}`} className="flex items-center justify-between gap-1.5 text-xs">
                    <span className="truncate font-medium">{p.name}</span>
                    <span className="font-mono-num font-bold text-sky-600 dark:text-sky-400 shrink-0">
                      {p.assists}A
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: SQUAD & FORMATION */}
      {tab === 'squad' && (
        <div className="space-y-4">
          {/* Preferred Formation, Tactical Style & Squad Depth */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs text-slate-500 dark:text-slate-400">Tactical Identity</div>
                <div className="font-semibold text-sm truncate">
                  {squadStats.preferredFormation} · {MENTALITY_LABELS[squadStats.mentality]}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {squadStats.tacticalStyleLabel}
                </div>
              </div>
              <div className="text-right font-mono-num shrink-0">
                <div className="text-sm font-bold">{club.squad.length} Players</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {squadStats.bench.length} Subs
                </div>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-center font-mono-num text-xs">
              {(['GK', 'DEF', 'MID', 'FWD'] as const).map((pos) => (
                <div key={pos} className="py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                  <div className="font-bold">{squadStats.depthByPosition[pos]}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{pos}</div>
                </div>
              ))}
            </div>
          </section>

          {/* Visual Football Pitch Formation */}
          <section
            className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-3.5 space-y-2.5"
            aria-label="Club starting XI pitch formation"
          >
            <div className="flex items-center justify-between px-0.5">
              <h3 className="font-semibold text-sm">
                Starting XI ({squadStats.preferredFormation})
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Tap player to inspect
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
                const player = squadStats.starters[idx];
                if (!player) return null;
                const isSelected = inspectedStarterIdx === idx;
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
                    onClick={() =>
                      setInspectedStarterIdx((prev) => (prev === idx ? null : idx))
                    }
                    aria-label={`Inspect ${player.name} (${slot.label}, rating ${eff})`}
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

            {inspectedPlayer && inspectedStarterIdx !== null && (
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold truncate">
                    #{inspectedPlayer.shirtNumber} {inspectedPlayer.name}
                  </div>
                  <div className="text-slate-500 dark:text-slate-400 truncate">
                    {slots[inspectedStarterIdx]?.label} ({inspectedPlayer.role}) ·{' '}
                    {inspectedPlayer.age}y · {inspectedPlayer.nationality} ·{' '}
                    {formatMoney(inspectedPlayer.value)}
                  </div>
                </div>
                <div className="text-right font-mono-num shrink-0">
                  <div className="font-bold text-emerald-600 dark:text-emerald-400">
                    {inspectedPlayer.rating} OVR
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {inspectedPlayer.goals}G · {inspectedPlayer.assists}A
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Complete First-Team Squad & Substitutes */}
          <section
            className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden"
            aria-label="Complete first-team squad"
          >
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 flex items-center justify-between">
              <h3 className="font-semibold text-sm">Starting XI (11)</h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {squadStats.preferredFormation}
              </span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {squadStats.starters.map((p, idx) => {
                const slot = slots[idx];
                return (
                  <SquadReadonlyRow
                    key={p.id}
                    player={p}
                    slotLabel={slot?.label ?? p.role}
                    isStarter
                  />
                );
              })}
            </div>

            <div className="px-4 py-2.5 border-y border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 flex items-center justify-between">
              <h3 className="font-semibold text-sm">
                Substitutes &amp; Depth ({squadStats.bench.length})
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">Reserves</span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {squadStats.bench.map((p, idx) => (
                <SquadReadonlyRow
                  key={p.id}
                  player={p}
                  slotLabel={`SUB ${idx + 1}`}
                  isStarter={false}
                />
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: TEAM STATISTICS */}
      {tab === 'stats' && (
        <div className="space-y-4">
          {/* Squad & Tactical Line Ratings */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-4 space-y-3.5">
            <h3 className="font-semibold text-sm">Squad Strength &amp; Chemistry</h3>
            <div className="grid grid-cols-3 gap-2 font-mono-num">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Avg Rating</div>
                <div className="text-lg font-bold mt-0.5">{squadStats.averageRating}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Avg Age</div>
                <div className="text-lg font-bold mt-0.5">{squadStats.averageAge}y</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Chemistry</div>
                <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {harmony.harmonyScore}%
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              {[
                { label: 'Attack', value: lineRatings.attack },
                { label: 'Midfield', value: lineRatings.midfield },
                { label: 'Defence', value: lineRatings.defense },
              ].map((line) => (
                <div key={line.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 dark:text-slate-300 font-medium">
                      {line.label}
                    </span>
                    <span className="font-mono-num font-bold">{line.value} OVR</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-600"
                      style={{ width: `${Math.max(25, Math.min(100, line.value))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Match Performance Metrics */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">Season Match Statistics</h3>
              <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                {matchStats.played} {matchStats.played === 1 ? 'Match' : 'Matches'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 font-mono-num">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Clean Sheets</div>
                <div className="text-base font-bold mt-0.5">{matchStats.cleanSheets}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Avg Possession</div>
                <div className="text-base font-bold mt-0.5">
                  {matchStats.avgPossession !== null ? `${matchStats.avgPossession}%` : '—'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Goals / Match</div>
                <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {matchStats.goalsPerGame !== null ? matchStats.goalsPerGame.toFixed(2) : '—'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Conceded / Match
                </div>
                <div className="text-base font-bold mt-0.5">
                  {matchStats.concededPerGame !== null
                    ? matchStats.concededPerGame.toFixed(2)
                    : '—'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Shots / Match</div>
                <div className="text-base font-bold mt-0.5">
                  {matchStats.avgShotsPerGame !== null ? matchStats.avgShotsPerGame.toFixed(1) : '—'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Team Harmony Tier
                </div>
                <div className="text-sm font-bold mt-1 truncate">{harmony.tierLabel}</div>
              </div>
            </div>
          </section>

          {/* Recent Form & Last 5 Results */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <h3 className="font-semibold text-sm">Recent Form (Last 5)</h3>
              <div className="flex items-center gap-1">
                {standingsRow.form.length === 0 ? (
                  <span className="text-xs text-slate-400">None yet</span>
                ) : (
                  standingsRow.form.map((res, idx) => (
                    <span
                      key={idx}
                      className={`w-5 h-5 rounded text-[10px] font-bold font-mono-num flex items-center justify-center ${
                        res === 'W'
                          ? 'bg-emerald-600 text-white'
                          : res === 'D'
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-rose-600 text-white'
                      }`}
                    >
                      {res}
                    </span>
                  ))
                )}
              </div>
            </div>

            {matchStats.recentMatches.length === 0 ? (
              <div className="p-5 text-center text-xs text-slate-500 dark:text-slate-400">
                Play Matchday 1 to populate recent match scores and form history.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {matchStats.recentMatches.map((m) => (
                  <div
                    key={`rm-${m.matchday}`}
                    className="px-4 py-3 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="font-mono-num text-slate-400 shrink-0">MD{m.matchday}</span>
                      <span className="font-mono-num font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                        {m.venue}
                      </span>
                      {onSelectOpponentClub ? (
                        <button
                          type="button"
                          onClick={() => onSelectOpponentClub(m.opponentId)}
                          className="font-semibold truncate hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer text-left"
                        >
                          vs {m.opponentName}
                        </button>
                      ) : (
                        <span className="font-semibold truncate">vs {m.opponentName}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0 font-mono-num">
                      <span className="font-bold">
                        {m.goalsFor} - {m.goalsAgainst}
                      </span>
                      <span
                        className={`w-5 h-5 rounded text-[10px] font-bold flex items-center justify-center ${
                          m.outcome === 'W'
                            ? 'bg-emerald-600 text-white'
                            : m.outcome === 'D'
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-rose-600 text-white'
                        }`}
                      >
                        {m.outcome}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: CLUB INFORMATION & HALL OF FAME */}
      {tab === 'club' && (
        <div className="space-y-4">
          {/* History, Manager & Identity */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex items-center gap-2 font-semibold text-sm">
              <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Club Heritage &amp; Leadership</span>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {clubInfo.historySummary}
            </p>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div>
                <div className="text-slate-500 dark:text-slate-400">Current Manager</div>
                <div className="font-semibold mt-0.5">{clubInfo.manager}</div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Founded · City</div>
                <div className="font-semibold mt-0.5">
                  {clubInfo.founded} · {clubInfo.city.split(',')[0]}
                </div>
              </div>
            </div>
          </section>

          {/* Major Trophies & Honours */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Trophy className="w-4 h-4 text-amber-500" aria-hidden="true" />
                <span>Major Trophies &amp; Titles</span>
              </div>
              <span className="font-mono-num text-xs font-bold text-amber-600 dark:text-amber-400">
                {clubInfo.trophies.totalMajor} Total
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center font-mono-num">
              <div className="py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div className="text-lg font-bold">{clubInfo.trophies.leagueTitles}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">League</div>
              </div>
              <div className="py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div className="text-lg font-bold">{clubInfo.trophies.domesticCups}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Domestic Cups</div>
              </div>
              <div className="py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div className="text-lg font-bold">{clubInfo.trophies.continentalTitles}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">European</div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1 text-xs text-slate-600 dark:text-slate-300">
              {clubInfo.achievements.map((ach, i) => (
                <div key={i}>· {ach}</div>
              ))}
              {clubInfo.trophies.careerTrophies > 0 && (
                <div className="font-semibold text-emerald-600 dark:text-emerald-400">
                  · +{clubInfo.trophies.careerTrophies} Career League{' '}
                  {clubInfo.trophies.careerTrophies === 1 ? 'Title' : 'Titles'} won in this save
                </div>
              )}
            </div>
          </section>

          {/* Best-Performing Players */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <h3 className="font-semibold text-sm">Best-Performing Players</h3>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {bestPlayers.bestPerformers.map((p) => (
                <div key={`perf-${p.id}`} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm truncate">
                      #{p.shirtNumber} {p.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {p.role} · {p.appearances} Apps · {p.rating} OVR
                    </div>
                  </div>
                  <div className="font-mono-num text-xs font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                    {p.goals}G · {p.assists}A
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Club Legends & Hall of Fame */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Award className="w-4 h-4 text-amber-500" aria-hidden="true" />
                <span>Club Legends &amp; Hall of Fame</span>
              </div>
              {clubInfo.retiredNumbers.length > 0 && (
                <span className="text-xs font-mono-num text-amber-600 dark:text-amber-400">
                  Retired: {clubInfo.retiredNumbers.map((n) => `#${n}`).join(', ')}
                </span>
              )}
            </div>

            {clubInfo.hallOfFame.length === 0 ? (
              <div className="p-5 text-center text-xs text-slate-500 dark:text-slate-400">
                No Hall of Fame legends recorded yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {clubInfo.hallOfFame.map((legend) => (
                  <div key={legend.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-sm truncate">
                          <span className="font-mono-num text-xs text-amber-600 dark:text-amber-400 mr-1.5">
                            #{legend.shirtNumber}
                          </span>
                          {legend.playerName}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {legend.role} · {legend.nationality} · {legend.era}
                          {legend.retiredNumber ? ' · Shirt Retired' : ''}
                        </div>
                      </div>
                      <span className="font-mono-num text-xs font-bold shrink-0">
                        {legend.ratingPeak} Peak
                      </span>
                    </div>

                    <div className="text-xs font-mono-num text-slate-600 dark:text-slate-300">
                      {legend.appearances} Apps · {legend.goals} Goals ·{' '}
                      {legend.assists} Assists · {legend.trophies} Trophies
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                      {legend.memorableMoment}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

interface SquadReadonlyRowProps {
  player: Player;
  slotLabel: string;
  isStarter: boolean;
}

const SquadReadonlyRow: React.FC<SquadReadonlyRowProps> = ({ player, slotLabel, isStarter }) => {
  return (
    <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <span
          className={`min-w-[50px] py-1 px-1.5 rounded-lg text-center font-mono-num text-[11px] font-semibold shrink-0 ${
            isStarter
              ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
          }`}
        >
          {slotLabel}
        </span>
        <div className="min-w-0">
          <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
            <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400 mr-1.5">
              #{player.shirtNumber}
            </span>
            {player.name}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
            {player.role} · {player.age}y · {player.nationality} · {formatMoney(player.value)}
          </div>
        </div>
      </div>

      <div className="text-right shrink-0 font-mono-num">
        <div className="text-sm font-bold leading-none">{player.rating}</div>
        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
          {player.goals}G · {player.assists}A
        </div>
      </div>
    </div>
  );
};
