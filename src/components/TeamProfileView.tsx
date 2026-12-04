import React, { useMemo, useState } from 'react';
import { ArrowLeft, Award, Shield, Trophy, Users } from 'lucide-react';
import { FORMATIONS, getEffectivePlayerRating, getHarmonyEffectiveRating } from '../engine/formations';
import {
  formatFormLetter,
  formatRankOrdinal,
  translateFinancialLabel,
  translateHarmonyTier,
  translateLeagueName,
  translateManagerLabel,
  translateMentality,
  translateObjective,
  translatePosFilter,
  translateReputationLabel,
  translateStadiumTier,
  translateVenue,
} from '../engine/i18n';
import { formatMoney } from '../engine/season';
import { buildTeamProfileSummary } from '../engine/teamProfiles';
import type { CareerState, Player } from '../engine/types';
import { ClubCrest } from './ClubCrest';
import { useLanguage } from './LanguageContext';
import { NationalityBadge } from './NationalityBadge';
import { PlayerProfileSheet } from './PlayerProfileSheet';
import { getOvrBadgeClass } from './playerUi';

type ProfileTab = 'overview' | 'squad' | 'stats' | 'club';

interface TeamProfileViewProps {
  career: CareerState;
  clubId: string;
  onBack: () => void;
  onSelectOpponentClub?: (clubId: string) => void;
}

export const TeamProfileView: React.FC<TeamProfileViewProps> = ({
  career,
  clubId,
  onBack,
  onSelectOpponentClub,
}) => {
  const { lang, isRtl, t } = useLanguage();
  const [tab, setTab] = useState<ProfileTab>('overview');
  const [inspectedStarterIdx, setInspectedStarterIdx] = useState<number | null>(null);
  const [profilePlayer, setProfilePlayer] = useState<Player | null>(null);

  const profile = useMemo(() => buildTeamProfileSummary(career, clubId), [career, clubId]);

  if (!profile) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3 -ms-1 rounded-xl text-xs font-semibold text-orange-600 dark:text-orange-400 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} aria-hidden="true" />
          <span>{t('prof.leagueTable')}</span>
        </button>
        <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-6 text-center text-sm text-neutral-500 dark:text-neutral-400">
          {t('prof.notFound')}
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

  const localizedLeague = translateLeagueName(club.leagueId, leagueName, lang);
  const localizedManager = translateManagerLabel(clubInfo.manager, isUserClub, lang);
  const localizedRep = translateReputationLabel(reputation.label, lang);
  const localizedFinance = translateFinancialLabel(financialStatus.label, lang);
  const localizedStadiumTier = translateStadiumTier(
    isUserClub ? (career.clubManagement?.stadiumLevel ?? 1) : Math.max(1, Math.min(5, Math.round(stadiumCapacity / 18000))),
    stadiumTierLabel,
    lang
  );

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
          className="min-h-[44px] px-3 -ms-1 rounded-xl text-xs font-semibold text-orange-600 dark:text-orange-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-800/60 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} aria-hidden="true" />
          <span>{t('prof.backToLeague')}</span>
        </button>
        <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium truncate">
          {t('prof.teamProfile', { short: club.shortName })}
        </span>
      </div>

      {/* Team Overview Hero Card */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ClubCrest
              shortName={club.shortName}
              primaryColor={club.primaryColor}
              secondaryColor={club.secondaryColor}
              size="lg"
            />
            <div className="min-w-0">
              <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                {localizedLeague} · {clubInfo.city}
                {isUserClub ? ` · ${t('prof.yourClub')}` : ''}
              </div>
              <h2 className="font-display text-2xl font-bold truncate">{club.name}</h2>
            </div>
          </div>

          <div className="text-end shrink-0 font-mono-num">
            <div className="text-2xl font-extrabold text-orange-600 dark:text-orange-400 leading-none">
              {lineRatings.overall}
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
              {t('setup.ovr')}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 pt-3 border-t border-neutral-100 dark:border-neutral-800 font-mono-num">
          <div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">{t('prof.table')}</div>
            <div className="text-sm font-bold mt-0.5">
              {formatRankOrdinal(standingsRow.rank, lang)}
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {t('dash.ptsShort', { pts: standingsRow.points })}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">{t('prof.record')}</div>
            <div className="text-sm font-bold mt-0.5 ltr-nums">
              {standingsRow.won}-{standingsRow.drawn}-{standingsRow.lost}
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {t('prof.played', { count: standingsRow.played })}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">{t('prof.goals')}</div>
            <div className="text-sm font-bold mt-0.5 ltr-nums">
              {standingsRow.gf}:{standingsRow.ga}
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 ltr-nums">
              {t('dash.colGD')} {standingsRow.gd > 0 ? `+${standingsRow.gd}` : standingsRow.gd}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">{t('prof.rep')}</div>
            <div className="text-sm font-bold text-amber-600 dark:text-amber-400 mt-0.5 ltr-nums">
              {reputation.stars}/5
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
              {localizedRep.split(' ')[0]}
            </div>
          </div>
        </div>
      </section>

      {/* 4-Tab Profile Navigation */}
      <div
        role="tablist"
        aria-label={t('prof.teamProfile', { short: club.shortName })}
        className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800"
      >
        {(
          [
            { id: 'overview', label: t('prof.tabOverview') },
            { id: 'squad', label: t('prof.tabSquad') },
            { id: 'stats', label: t('prof.tabStats') },
            { id: 'club', label: t('prof.tabClub') },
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
                ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400'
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
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 divide-y divide-neutral-100 dark:divide-neutral-800 overflow-hidden">
            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs text-neutral-500 dark:text-neutral-400">{t('prof.stadium')}</div>
                <div className="font-semibold text-sm truncate">{club.stadium}</div>
              </div>
              <div className="text-end shrink-0 font-mono-num">
                <div className="text-sm font-bold">{stadiumCapacity.toLocaleString()}</div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {localizedStadiumTier}
                </div>
              </div>
            </div>

            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs text-neutral-500 dark:text-neutral-400">
                  {t('prof.financialStatus')}
                </div>
                <div className="font-semibold text-sm">
                  {localizedFinance} ·{' '}
                  {t('prof.squadVal', { amount: formatMoney(financialStatus.squadValue) })}
                </div>
              </div>
              <div className="text-end shrink-0 font-mono-num">
                <div className="text-sm font-bold text-orange-600 dark:text-orange-400 ltr-nums">
                  {formatMoney(financialStatus.budget)}
                </div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {t('transfers.perWeek', { amount: formatMoney(financialStatus.weeklyWages) })}
                </div>
              </div>
            </div>

            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs text-neutral-500 dark:text-neutral-400">
                  {t('prof.reputation')}
                </div>
                <div className="font-semibold text-sm">{localizedRep}</div>
              </div>
              <div className="text-end shrink-0">
                <div className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  {t('club.board')} {translateObjective(club.objective.label, lang)}
                </div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono-num">
                  {t('prof.manager', { name: localizedManager })}
                </div>
              </div>
            </div>
          </section>

          {/* Best Player by Line */}
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <h3 className="font-semibold text-sm">{t('prof.keyPosLeaders')}</h3>
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                {t('prof.bestByLine')}
              </span>
            </div>
            <div className="grid grid-cols-2 divide-x divide-y divide-neutral-100 dark:divide-neutral-800">
              {[
                { label: t('prof.bestAtt'), player: bestPlayers.bestAttacker },
                { label: t('prof.bestMid'), player: bestPlayers.bestMidfielder },
                { label: t('prof.bestDef'), player: bestPlayers.bestDefender },
                { label: t('prof.bestGk'), player: bestPlayers.bestGoalkeeper },
              ].map((slot) => (
                <div key={slot.label} className="p-3.5 min-w-0 space-y-1">
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">{slot.label}</div>
                  {slot.player ? (
                    <>
                      <div className="font-semibold text-sm truncate">{slot.player.name}</div>
                      <div className="flex items-center justify-between gap-1 text-xs font-mono-num">
                        <span className="text-neutral-500 dark:text-neutral-400 truncate inline-flex items-center gap-1">
                          <span>{slot.player.role} · {t('setup.ageUnit', { age: slot.player.age })} ·</span>
                          <NationalityBadge nationality={slot.player.nationality} compact />
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded border font-bold shrink-0 ${getOvrBadgeClass(
                            slot.player.rating
                          )}`}
                        >
                          {slot.player.rating}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="text-xs text-neutral-400">—</div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Highest-Rated Players */}
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <h3 className="font-semibold text-sm">{t('prof.highestRated')}</h3>
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                {t('prof.top5Ovr')}
              </span>
            </div>
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
              {bestPlayers.highestRated.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setProfilePlayer(p)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 text-start hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-5 font-mono-num text-xs font-bold text-neutral-400 shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate">
                        <span className="font-mono-num text-xs text-neutral-500 dark:text-neutral-400 me-1.5 ltr-nums">
                          #{p.shirtNumber}
                        </span>
                        {p.name}
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate flex items-center gap-1.5 mt-0.5">
                        <NationalityBadge nationality={p.nationality} compact />
                        <span className="truncate">
                          {p.role} · {t('setup.ageUnit', { age: p.age })}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-end shrink-0 font-mono-num">
                    <div className="text-base font-bold leading-none">{p.rating}</div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
                      {t('dash.goalsShort', { g: p.goals })} · {t('dash.assistsShort', { a: p.assists })}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Top Scorers & Assist Leaders */}
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800">
              <h3 className="font-semibold text-sm">{t('prof.goalsPlaymaking')}</h3>
            </div>
            <div className="grid grid-cols-2 divide-x divide-neutral-100 dark:divide-neutral-800">
              <div className="p-3.5 space-y-2 min-w-0">
                <div className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                  {t('prof.topScorers')}
                </div>
                {bestPlayers.topScorers.map((p) => (
                  <div key={`g-${p.id}`} className="flex items-center justify-between gap-1.5 text-xs">
                    <span className="truncate font-medium">{p.name}</span>
                    <span className="font-mono-num font-bold text-neutral-900 dark:text-white shrink-0">
                      {t('dash.goalsShort', { g: p.goals })}
                    </span>
                  </div>
                ))}
              </div>
              <div className="p-3.5 space-y-2 min-w-0">
                <div className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                  {t('prof.mostAssists')}
                </div>
                {bestPlayers.topAssists.map((p) => (
                  <div key={`a-${p.id}`} className="flex items-center justify-between gap-1.5 text-xs">
                    <span className="truncate font-medium">{p.name}</span>
                    <span className="font-mono-num font-bold text-sky-600 dark:text-sky-400 shrink-0">
                      {t('dash.assistsShort', { a: p.assists })}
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
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs text-neutral-500 dark:text-neutral-400">
                  {t('prof.tacticalIdentity')}
                </div>
                <div className="font-semibold text-sm truncate">
                  <span className="ltr-nums">{squadStats.preferredFormation}</span> ·{' '}
                  {translateMentality(squadStats.mentality, lang)}
                </div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                  {squadStats.tacticalStyleLabel}
                </div>
              </div>
              <div className="text-end font-mono-num shrink-0">
                <div className="text-sm font-bold">
                  {t('prof.playersCount', { count: club.squad.length })}
                </div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {t('prof.subsCount', { count: squadStats.bench.length })}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-neutral-100 dark:border-neutral-800 text-center font-mono-num text-xs">
              {(['GK', 'DEF', 'MID', 'FWD'] as const).map((pos) => (
                <div key={pos} className="py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800/60">
                  <div className="font-bold">{squadStats.depthByPosition[pos]}</div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {translatePosFilter(pos, lang)}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Visual Football Pitch Formation */}
          <section
            className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3.5 space-y-2.5"
            aria-label={t('tactics.pitchAria')}
          >
            <div className="flex items-center justify-between px-0.5">
              <h3 className="font-semibold text-sm">
                {t('tactics.startingXITitle', { formation: squadStats.preferredFormation })}
              </h3>
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                {t('prof.tapInspect')}
              </span>
            </div>

            <div
              dir="ltr"
              className="relative w-full aspect-[4/5] rounded-2xl overflow-hidden border border-neutral-800 bg-neutral-950 select-none"
            >
              <svg viewBox="0 0 400 500" className="absolute inset-0 w-full h-full" aria-hidden="true">
                {Array.from({ length: 10 }).map((_, idx) => (
                  <rect
                    key={idx}
                    x="0"
                    y={idx * 50}
                    width="400"
                    height="50"
                    fill={idx % 2 === 0 ? '#111111' : '#171717'}
                  />
                ))}
                <rect
                  x="16"
                  y="16"
                  width="368"
                  height="468"
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="2"
                />
                <line
                  x1="16"
                  y1="250"
                  x2="384"
                  y2="250"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="2"
                />
                <circle
                  cx="200"
                  cy="250"
                  r="46"
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="2"
                />
                <circle cx="200" cy="250" r="3.5" fill="#f97316" />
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
                    aria-label={t('tactics.pitchSlotAria', {
                      slot: slot.label,
                      name: player.name,
                      eff,
                    })}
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
                          ? 'bg-amber-400 text-neutral-950 border-white ring-4 ring-amber-300/60'
                          : outOfPos
                            ? 'bg-amber-950/90 text-amber-200 border-amber-400'
                            : 'bg-neutral-950/90 text-white border-white/85'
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
                          ? 'bg-amber-400 text-neutral-950'
                          : 'bg-neutral-950/85 text-white'
                      }`}
                    >
                      #{player.shirtNumber} {surname}
                    </span>
                  </button>
                );
              })}
            </div>

            {inspectedPlayer && inspectedStarterIdx !== null && (
              <div className="rounded-xl bg-neutral-50 dark:bg-neutral-800/70 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold truncate">
                    <span className="ltr-nums">#{inspectedPlayer.shirtNumber}</span>{' '}
                    {inspectedPlayer.name}
                  </div>
                  <div className="text-neutral-500 dark:text-neutral-400 truncate flex items-center gap-1.5 mt-0.5">
                    <NationalityBadge nationality={inspectedPlayer.nationality} compact />
                    <span className="truncate">
                      {slots[inspectedStarterIdx]?.label} ({inspectedPlayer.role}) ·{' '}
                      {t('setup.ageUnit', { age: inspectedPlayer.age })} ·{' '}
                      <span className="ltr-nums">{formatMoney(inspectedPlayer.value)}</span>
                    </span>
                  </div>
                </div>
                <div className="text-end font-mono-num shrink-0">
                  <div className="font-bold text-orange-600 dark:text-orange-400">
                    {inspectedPlayer.rating} {t('setup.ovr')}
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {t('dash.goalsShort', { g: inspectedPlayer.goals })} ·{' '}
                    {t('dash.assistsShort', { a: inspectedPlayer.assists })}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Complete First-Team Squad & Substitutes */}
          <section
            className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden"
            aria-label={t('prof.tabSquad')}
          >
            <div className="px-4 py-2.5 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/30 flex items-center justify-between">
              <h3 className="font-semibold text-sm">{t('tactics.startingXICount')}</h3>
              <span className="text-xs text-neutral-500 dark:text-neutral-400 ltr-nums">
                {squadStats.preferredFormation}
              </span>
            </div>
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
              {squadStats.starters.map((p, idx) => {
                const slot = slots[idx];
                return (
                  <SquadReadonlyRow
                    key={p.id}
                    player={p}
                    slotLabel={slot?.label ?? p.role}
                    isStarter
                    onInspect={() => setProfilePlayer(p)}
                  />
                );
              })}
            </div>

            <div className="px-4 py-2.5 border-y border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/30 flex items-center justify-between">
              <h3 className="font-semibold text-sm">
                {t('prof.subsDepth', { count: squadStats.bench.length })}
              </h3>
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                {t('prof.reserves')}
              </span>
            </div>
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
              {squadStats.bench.map((p, idx) => (
                <SquadReadonlyRow
                  key={p.id}
                  player={p}
                  slotLabel={t('tactics.subSlot', { num: idx + 1 })}
                  isStarter={false}
                  onInspect={() => setProfilePlayer(p)}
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
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3.5">
            <h3 className="font-semibold text-sm">{t('prof.squadStrength')}</h3>
            <div className="grid grid-cols-3 gap-2 font-mono-num">
              <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {t('prof.avgRating')}
                </div>
                <div className="text-lg font-bold mt-0.5">{squadStats.averageRating}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {t('prof.avgAge')}
                </div>
                <div className="text-lg font-bold mt-0.5">
                  {t('setup.ageUnit', { age: squadStats.averageAge })}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {t('prof.chemistry')}
                </div>
                <div className="text-lg font-bold text-orange-600 dark:text-orange-400 mt-0.5">
                  {harmony.harmonyScore}%
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              {[
                { label: t('prof.attack'), value: lineRatings.attack },
                { label: t('prof.midfield'), value: lineRatings.midfield },
                { label: t('prof.defence'), value: lineRatings.defense },
              ].map((line) => (
                <div key={line.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-neutral-600 dark:text-neutral-300 font-medium">
                      {line.label}
                    </span>
                    <span className="font-mono-num font-bold">
                      {line.value} {t('setup.ovr')}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                    <div
                      className="h-full bg-orange-500"
                      style={{ width: `${Math.max(25, Math.min(100, line.value))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Match Performance Metrics */}
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">{t('prof.seasonMatchStats')}</h3>
              <span className="text-xs font-mono-num text-neutral-500 dark:text-neutral-400">
                {t('prof.matchesCount', { count: matchStats.played })}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 font-mono-num">
              <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {t('prof.cleanSheets')}
                </div>
                <div className="text-base font-bold mt-0.5">{matchStats.cleanSheets}</div>
              </div>
              <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {t('prof.avgPoss')}
                </div>
                <div className="text-base font-bold mt-0.5">
                  {matchStats.avgPossession !== null ? `${matchStats.avgPossession}%` : '—'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {t('prof.goalsPerMatch')}
                </div>
                <div className="text-base font-bold text-orange-600 dark:text-orange-400 mt-0.5">
                  {matchStats.goalsPerGame !== null ? matchStats.goalsPerGame.toFixed(2) : '—'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {t('prof.concededPerMatch')}
                </div>
                <div className="text-base font-bold mt-0.5">
                  {matchStats.concededPerGame !== null
                    ? matchStats.concededPerGame.toFixed(2)
                    : '—'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {t('prof.shotsPerMatch')}
                </div>
                <div className="text-base font-bold mt-0.5">
                  {matchStats.avgShotsPerGame !== null ? matchStats.avgShotsPerGame.toFixed(1) : '—'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {t('prof.harmonyTier')}
                </div>
                <div className="text-sm font-bold mt-1 truncate">
                  {translateHarmonyTier(harmony.tierLabel, lang)}
                </div>
              </div>
            </div>
          </section>

          {/* Recent Form & Last 5 Results */}
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2">
              <h3 className="font-semibold text-sm">{t('prof.recentForm5')}</h3>
              <div className="flex items-center gap-1">
                {standingsRow.form.length === 0 ? (
                  <span className="text-xs text-neutral-400">{t('prof.noneYet')}</span>
                ) : (
                  standingsRow.form.map((res, idx) => (
                    <span
                      key={idx}
                      className={`w-5 h-5 rounded text-[10px] font-bold font-mono-num flex items-center justify-center ${
                        res === 'W'
                          ? 'bg-orange-500 text-white'
                          : res === 'D'
                            ? 'bg-amber-500 text-neutral-950'
                            : 'bg-rose-600 text-white'
                      }`}
                    >
                      {formatFormLetter(res, lang)}
                    </span>
                  ))
                )}
              </div>
            </div>

            {matchStats.recentMatches.length === 0 ? (
              <div className="p-5 text-center text-xs text-neutral-500 dark:text-neutral-400">
                {t('prof.playMd1')}
              </div>
            ) : (
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                {matchStats.recentMatches.map((m) => (
                  <div
                    key={`rm-${m.matchday}`}
                    className="px-4 py-3 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="font-mono-num text-neutral-400 shrink-0">
                        {t('dash.mdShort', { md: m.matchday })}
                      </span>
                      <span className="font-mono-num font-semibold text-neutral-500 dark:text-neutral-400 shrink-0">
                        {translateVenue(m.venue, lang)}
                      </span>
                      {onSelectOpponentClub ? (
                        <button
                          type="button"
                          onClick={() => onSelectOpponentClub(m.opponentId)}
                          className="font-semibold truncate hover:text-orange-600 dark:hover:text-orange-400 cursor-pointer text-start"
                        >
                          {t('dash.vs')} {m.opponentName}
                        </button>
                      ) : (
                        <span className="font-semibold truncate">
                          {t('dash.vs')} {m.opponentName}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0 font-mono-num">
                      <span className="font-bold ltr-nums">
                        {m.goalsFor} - {m.goalsAgainst}
                      </span>
                      <span
                        className={`w-5 h-5 rounded text-[10px] font-bold flex items-center justify-center ${
                          m.outcome === 'W'
                            ? 'bg-orange-500 text-white'
                            : m.outcome === 'D'
                              ? 'bg-amber-500 text-neutral-950'
                              : 'bg-rose-600 text-white'
                        }`}
                      >
                        {formatFormLetter(m.outcome, lang)}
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
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3">
            <div className="flex items-center gap-2 font-semibold text-sm">
              <Shield className="w-4 h-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
              <span>{t('prof.heritage')}</span>
            </div>

            <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {clubInfo.historySummary}
            </p>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-neutral-100 dark:border-neutral-800 text-xs">
              <div>
                <div className="text-neutral-500 dark:text-neutral-400">{t('prof.currentManager')}</div>
                <div className="font-semibold mt-0.5">{localizedManager}</div>
              </div>
              <div>
                <div className="text-neutral-500 dark:text-neutral-400">{t('prof.foundedCity')}</div>
                <div className="font-semibold mt-0.5">
                  {clubInfo.founded} · {clubInfo.city.split(',')[0]}
                </div>
              </div>
            </div>
          </section>

          {/* Major Trophies & Honours */}
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Trophy className="w-4 h-4 text-amber-500" aria-hidden="true" />
                <span>{t('prof.majorTrophies')}</span>
              </div>
              <span className="font-mono-num text-xs font-bold text-amber-600 dark:text-amber-400">
                {t('prof.totalMajor', { count: clubInfo.trophies.totalMajor })}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center font-mono-num">
              <div className="py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                <div className="text-lg font-bold">{clubInfo.trophies.leagueTitles}</div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {t('prof.league')}
                </div>
              </div>
              <div className="py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                <div className="text-lg font-bold">{clubInfo.trophies.domesticCups}</div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {t('prof.domesticCups')}
                </div>
              </div>
              <div className="py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                <div className="text-lg font-bold">{clubInfo.trophies.continentalTitles}</div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  {t('prof.european')}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 space-y-1 text-xs text-neutral-600 dark:text-neutral-300">
              {clubInfo.achievements.map((ach, i) => (
                <div key={i}>· {ach}</div>
              ))}
              {clubInfo.trophies.careerTrophies > 0 && (
                <div className="font-semibold text-orange-600 dark:text-orange-400">
                  · {t('prof.careerTitlesWon', { count: clubInfo.trophies.careerTrophies })}
                </div>
              )}
            </div>
          </section>

          {/* Club Valuation, Reputation & Records */}
          {(career.clubReputations?.[club.id] || career.clubHistories?.[club.id]) && (
            <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3">
              <h3 className="font-semibold text-sm">{t('hist.clubRecordsValuation')}</h3>
              <div className="grid grid-cols-3 gap-2 text-center font-mono-num">
                {career.clubReputations?.[club.id] && (
                  <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                    <div className="text-xs font-bold text-orange-600 dark:text-orange-400 ltr-nums">
                      {formatMoney(career.clubReputations[club.id].clubValuation)}
                    </div>
                    <div className="text-[10px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                      {t('growth.valuation')}
                    </div>
                  </div>
                )}
                {career.clubHistories?.[club.id] && (
                  <>
                    <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                      <div className="text-xs font-bold ltr-nums">
                        {career.clubHistories[club.id].records.biggestWin.score}
                      </div>
                      <div className="text-[10px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                        {t('hist.biggestWin')}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
                      <div className="text-xs font-bold ltr-nums">
                        {career.clubHistories[club.id].records.longestUnbeatenRun}
                      </div>
                      <div className="text-[10px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                        {t('hist.unbeatenRun')}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </section>
          )}

          {/* Best-Performing Players */}
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center gap-2">
              <Users className="w-4 h-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
              <h3 className="font-semibold text-sm">{t('prof.bestPerformers')}</h3>
            </div>
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
              {bestPlayers.bestPerformers.map((p) => (
                <div key={`perf-${p.id}`} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm truncate">
                      <span className="ltr-nums">#{p.shirtNumber}</span> {p.name}
                    </div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {p.role} · {t('prof.played', { count: p.appearances })} · {p.rating}{' '}
                      {t('setup.ovr')}
                    </div>
                  </div>
                  <div className="font-mono-num text-xs font-bold text-orange-600 dark:text-orange-400 shrink-0">
                    {t('dash.goalsShort', { g: p.goals })} · {t('dash.assistsShort', { a: p.assists })}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Club Legends & Hall of Fame */}
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Award className="w-4 h-4 text-amber-500" aria-hidden="true" />
                <span>{t('prof.legendsHof')}</span>
              </div>
              {clubInfo.retiredNumbers.length > 0 && (
                <span className="text-xs font-mono-num text-amber-600 dark:text-amber-400">
                  {t('prof.retiredLabel')}{' '}
                  <span className="ltr-nums">
                    {clubInfo.retiredNumbers.map((n) => `#${n}`).join(', ')}
                  </span>
                </span>
              )}
            </div>

            {clubInfo.hallOfFame.length === 0 ? (
              <div className="p-5 text-center text-xs text-neutral-500 dark:text-neutral-400">
                {t('prof.noLegends')}
              </div>
            ) : (
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                {clubInfo.hallOfFame.map((legend) => (
                  <div key={legend.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-sm truncate">
                          <span className="font-mono-num text-xs text-amber-600 dark:text-amber-400 me-1.5 ltr-nums">
                            #{legend.shirtNumber}
                          </span>
                          {legend.playerName}
                        </div>
                        <div className="text-xs text-neutral-500 dark:text-neutral-400">
                          {legend.role} · {legend.nationality} · {legend.era}
                          {legend.retiredNumber ? ` · ${t('prof.shirtRetired')}` : ''}
                        </div>
                      </div>
                      <span className="font-mono-num text-xs font-bold shrink-0">
                        {t('hof.peak', { ovr: legend.ratingPeak })}
                      </span>
                    </div>

                    <div className="text-xs font-mono-num text-neutral-600 dark:text-neutral-300">
                      {t('prof.legendStats', {
                        apps: legend.appearances,
                        goals: legend.goals,
                        assists: legend.assists,
                        trophies: legend.trophies,
                      })}
                    </div>

                    <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-snug">
                      {legend.memorableMoment}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      <PlayerProfileSheet
        player={profilePlayer}
        clubName={club.name}
        onClose={() => setProfilePlayer(null)}
      />
    </div>
  );
};

interface SquadReadonlyRowProps {
  player: Player;
  slotLabel: string;
  isStarter: boolean;
  onInspect: () => void;
}

const SquadReadonlyRow: React.FC<SquadReadonlyRowProps> = ({
  player,
  slotLabel,
  isStarter,
  onInspect,
}) => {
  const { t } = useLanguage();
  return (
    <button
      type="button"
      onClick={onInspect}
      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-start hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer"
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          className={`min-w-[50px] py-1 px-1.5 rounded-lg text-center font-mono-num text-[11px] font-semibold shrink-0 ${
            isStarter
              ? 'bg-orange-600/15 text-orange-700 dark:text-orange-300'
              : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400'
          }`}
        >
          {slotLabel}
        </span>
        <div className="min-w-0">
          <div className="font-semibold text-sm text-neutral-900 dark:text-neutral-100 truncate">
            <span className="font-mono-num text-xs text-neutral-500 dark:text-neutral-400 me-1.5 ltr-nums">
              #{player.shirtNumber}
            </span>
            {player.name}
          </div>
          <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5 flex items-center gap-1.5">
            <NationalityBadge nationality={player.nationality} compact />
            <span className="truncate">
              {player.role} · {t('setup.ageUnit', { age: player.age })} ·{' '}
              <span className="ltr-nums">{formatMoney(player.value)}</span>
            </span>
          </div>
        </div>
      </div>

      <div className="text-end shrink-0 font-mono-num">
        <div className="text-sm font-bold leading-none">{player.rating}</div>
        <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
          {t('dash.goalsShort', { g: player.goals })} · {t('dash.assistsShort', { a: player.assists })}
        </div>
      </div>
    </button>
  );
};
