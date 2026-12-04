import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Crown,
  Dumbbell,
  Handshake,
  HeartHandshake,
  History,
  MessageSquare,
  ShieldAlert,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import {
  computePersonalityCompatibility,
  ensurePlayerTraits,
  getOrBuildPairRelationship,
  getRecommendedRelationshipActions,
  getRelationshipLevel,
  MAX_PAIR_ACTIONS_PER_MATCHDAY,
  RELATIONSHIP_STATUS_META,
  SOCIAL_TRAIT_META,
  TEAM_BUILDING_ACTIVITIES,
  type RelationshipActionResult,
} from '../engine/relationshipsEngine';
import { formatMoney } from '../engine/season';
import type {
  Club,
  DressingRoomState,
  Player,
  PlayerRelationship,
  RelationshipStatus,
  TeamBuildingActivityId,
} from '../engine/types';
import { useLanguage } from './LanguageContext';

interface RelationshipsHubProps {
  club: Club;
  season: number;
  matchday: number;
  room: DressingRoomState;
  onSetCaptain?: (playerId: string) => void;
  onTalkToPlayerInPair?: (
    targetId: string,
    partnerId: string,
    tone: 'encourage' | 'advice' | 'firm'
  ) => RelationshipActionResult;
  onArrangePairMeeting?: (
    playerAId: string,
    playerBId: string,
    approach: 'mediate' | 'clear-air' | 'compromise'
  ) => RelationshipActionResult;
  onOrganizeTeamBuilding?: (activityId: TeamBuildingActivityId) => RelationshipActionResult;
  onAssignPairTraining?: (playerAId: string, playerBId: string) => RelationshipActionResult;
  onRequestLeadershipIntervention?: (
    playerAId: string,
    playerBId: string,
    leaderId?: string
  ) => RelationshipActionResult;
  onResolveRelationshipEvent?: (eventId: string, choiceId: string) => RelationshipActionResult;
}

type FilterMode = 'all' | 'conflicts' | 'friendships' | 'neutral';

function getStatusBadgeStyle(status: RelationshipStatus): string {
  switch (status) {
    case 'best-friends':
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
    case 'very-good':
      return 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30';
    case 'friendly':
      return 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30';
    case 'neutral':
      return 'bg-neutral-500/15 text-neutral-600 dark:text-neutral-300 border-neutral-400/30';
    case 'tension':
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
    case 'bad-relationship':
      return 'bg-orange-600/15 text-orange-700 dark:text-orange-300 border-orange-500/35';
    case 'serious-conflict':
      return 'bg-rose-600/15 text-rose-700 dark:text-rose-300 border-rose-500/40';
  }
}

function getLevelBarColor(status: RelationshipStatus): string {
  switch (status) {
    case 'best-friends':
      return 'bg-emerald-500';
    case 'very-good':
      return 'bg-teal-500';
    case 'friendly':
      return 'bg-sky-500';
    case 'neutral':
      return 'bg-neutral-400';
    case 'tension':
      return 'bg-amber-500';
    case 'bad-relationship':
      return 'bg-orange-600';
    case 'serious-conflict':
      return 'bg-rose-600';
  }
}

function getEdgeStrokeColor(status: RelationshipStatus): string {
  switch (status) {
    case 'best-friends':
      return '#10b981';
    case 'very-good':
      return '#14b8a6';
    case 'friendly':
      return '#38bdf8';
    case 'neutral':
      return '#a3a3a3';
    case 'tension':
      return '#f59e0b';
    case 'bad-relationship':
      return '#ea580c';
    case 'serious-conflict':
      return '#e11d48';
  }
}

function shortLastName(name: string): string {
  const parts = name.trim().split(/\s+/);
  const last = parts[parts.length - 1] ?? name;
  return last.length > 9 ? `${last.slice(0, 8)}…` : last;
}

export const RelationshipsHub: React.FC<RelationshipsHubProps> = ({
  club,
  season,
  matchday,
  room,
  onSetCaptain,
  onTalkToPlayerInPair,
  onArrangePairMeeting,
  onOrganizeTeamBuilding,
  onAssignPairTraining,
  onRequestLeadershipIntervention,
  onResolveRelationshipEvent,
}) => {
  const { lang, t } = useLanguage();
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [filterPlayerId, setFilterPlayerId] = useState<string>('all');
  const [selectedPairIds, setSelectedPairIds] = useState<[string, string] | null>(null);
  const [networkFocusId, setNetworkFocusId] = useState<string | null>(null);
  const [showNeutralEdges, setShowNeutralEdges] = useState<boolean>(false);
  const [pickerA, setPickerA] = useState<string>(() => club.squad[0]?.id ?? '');
  const [pickerB, setPickerB] = useState<string>(() => club.squad[1]?.id ?? '');

  // Detail view action states
  const [convTargetId, setConvTargetId] = useState<string>('');
  const [convTone, setConvTone] = useState<'encourage' | 'advice' | 'firm'>('encourage');
  const [meetingApproach, setMeetingApproach] = useState<'mediate' | 'clear-air' | 'compromise'>('mediate');
  const [selectedLeaderId, setSelectedLeaderId] = useState<string>(room.captainId ?? '');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const squadMap = useMemo(() => new Map(club.squad.map((p) => [p.id, p])), [club.squad]);
  const starterSet = useMemo(() => new Set(club.squad.slice(0, 11).map((p) => p.id)), [club.squad]);

  const actionsUsed = room.actionsMatchday === matchday ? room.actionsUsedThisMatchday ?? 0 : 0;
  const actionsRemaining = Math.max(0, MAX_PAIR_ACTIONS_PER_MATCHDAY - actionsUsed);
  const teamBuildingDoneThisWeek = room.lastTeamBuildingMatchday === matchday;

  const conflictCount = useMemo(
    () => room.relationships.filter((r) => getRelationshipLevel(r) <= 42).length,
    [room.relationships]
  );
  const positiveCount = useMemo(
    () => room.relationships.filter((r) => getRelationshipLevel(r) >= 60).length,
    [room.relationships]
  );

  const recommendations = useMemo(
    () => getRecommendedRelationshipActions(club, room),
    [club, room]
  );

  const filteredRelationships = useMemo(() => {
    const sourceList: PlayerRelationship[] =
      filterPlayerId !== 'all'
        ? club.squad
            .filter((p) => p.id !== filterPlayerId)
            .map((p) => getOrBuildPairRelationship(club, room, filterPlayerId, p.id, season, matchday))
            .filter((r): r is PlayerRelationship => Boolean(r))
        : [...room.relationships];

    const list = [...sourceList];
    list.sort((a, b) => {
      const la = getRelationshipLevel(a);
      const lb = getRelationshipLevel(b);
      if (filterMode === 'conflicts') return la - lb;
      if (filterMode === 'friendships') return lb - la;
      // Default: prioritize severe conflicts first, then strong bonds
      const aUrgent = la <= 42 ? 1 : 0;
      const bUrgent = lb <= 42 ? 1 : 0;
      if (aUrgent !== bUrgent) return bUrgent - aUrgent;
      if (aUrgent) return la - lb;
      return lb - la;
    });

    if (filterMode === 'conflicts') return list.filter((r) => getRelationshipLevel(r) <= 42);
    if (filterMode === 'friendships') return list.filter((r) => getRelationshipLevel(r) >= 60);
    if (filterMode === 'neutral') {
      return list.filter((r) => {
        const l = getRelationshipLevel(r);
        return l > 42 && l < 60;
      });
    }
    return list;
  }, [club, room, season, matchday, filterMode, filterPlayerId]);

  // Map ALL squad players as nodes in the visual Relationship Network
  const networkPlayers = useMemo(() => club.squad, [club.squad]);

  // Dual-ring geometry (Starting XI inner ring, Reserves outer ring) so all 18-28 players fit without label overlap
  const networkCoords = useMemo(() => {
    const map = new Map<string, { x: number; y: number; lx: number; ly: number; anchor: 'start' | 'middle' | 'end' }>();
    const cx = 180;
    const cy = 152;
    const innerPlayers = networkPlayers.slice(0, 11);
    const outerPlayers = networkPlayers.slice(11);

    const placeRing = (
      list: Player[],
      rx: number,
      ry: number,
      angleOffset: number,
      labelDist: number
    ) => {
      const n = Math.max(1, list.length);
      list.forEach((p, idx) => {
        const angle = (idx / n) * Math.PI * 2 - Math.PI / 2 + angleOffset;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const x = Math.round(cx + cos * rx);
        const y = Math.round(cy + sin * ry);
        const lx = Math.round(x + cos * labelDist);
        const ly = Math.round(y + sin * labelDist + 3);
        const anchor: 'start' | 'middle' | 'end' =
          Math.abs(cos) < 0.28 ? 'middle' : cos > 0 ? 'start' : 'end';
        map.set(p.id, { x, y, lx, ly, anchor });
      });
    };

    if (outerPlayers.length === 0) {
      placeRing(innerPlayers, 132, 104, 0, 19);
    } else {
      placeRing(innerPlayers, 80, 62, 0, 16);
      placeRing(outerPlayers, 144, 114, Math.PI / Math.max(2, outerPlayers.length), 17);
    }
    return map;
  }, [networkPlayers]);

  const networkEdges = useMemo(() => {
    const nodeIds = new Set(networkPlayers.map((p) => p.id));

    // When a player node is focused, show ALL of their pair edges across the entire squad (including Neutral!)
    if (networkFocusId && nodeIds.has(networkFocusId)) {
      return networkPlayers
        .filter((p) => p.id !== networkFocusId)
        .map((p) => getOrBuildPairRelationship(club, room, networkFocusId, p.id, season, matchday))
        .filter((r): r is PlayerRelationship => Boolean(r));
    }

    // When showNeutralEdges is toggled on, map every squad pair so Neutral links are also drawn
    if (showNeutralEdges) {
      const allEdges: PlayerRelationship[] = [];
      for (let i = 0; i < networkPlayers.length; i++) {
        for (let j = i + 1; j < networkPlayers.length; j++) {
          const rel = getOrBuildPairRelationship(
            club,
            room,
            networkPlayers[i].id,
            networkPlayers[j].id,
            season,
            matchday
          );
          if (rel) allEdges.push(rel);
        }
      }
      return allEdges;
    }

    // Default overview: draw all tracked relationships (Best Friends, Friendly, Neutral, Tension, Conflict)
    return room.relationships.filter(
      (r) => nodeIds.has(r.playerAId) && nodeIds.has(r.playerBId)
    );
  }, [networkPlayers, club, room, season, matchday, networkFocusId, showNeutralEdges]);

  const openPairProfile = (idA: string, idB: string) => {
    if (!idA || !idB || idA === idB) return;
    setSelectedPairIds([idA, idB]);
    setConvTargetId(idA);
    setSelectedLeaderId(room.captainId ?? club.squad.find((p) => p.id !== idA && p.id !== idB)?.id ?? '');
    setFeedback(null);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNetworkNodeClick = (playerId: string) => {
    if (!networkFocusId) {
      setNetworkFocusId(playerId);
      return;
    }
    if (networkFocusId === playerId) {
      setNetworkFocusId(null);
      return;
    }
    openPairProfile(networkFocusId, playerId);
    setNetworkFocusId(null);
  };

  const handleActionResult = (res?: RelationshipActionResult) => {
    if (!res) return;
    const msg = lang === 'fa' ? res.messageFa : res.messageEn;
    setFeedback({ ok: res.success && !res.error, text: msg });
  };

  // Active selected pair data
  const activePairData = useMemo(() => {
    if (!selectedPairIds) return null;
    const [idA, idB] = selectedPairIds;
    const playerA = squadMap.get(idA);
    const playerB = squadMap.get(idB);
    if (!playerA || !playerB || playerA.id === playerB.id) return null;
    const rel = getOrBuildPairRelationship(club, room, idA, idB, season, matchday);
    if (!rel) return null;
    const compat = computePersonalityCompatibility(playerA, playerB);
    const status = rel.status ?? 'neutral';
    const level = getRelationshipLevel(rel);
    const chemistry = rel.chemistry ?? level;
    const isPairedInTraining = (room.activePairTraining ?? []).some(
      (pt) =>
        (pt.playerAId === idA && pt.playerBId === idB) ||
        (pt.playerAId === idB && pt.playerBId === idA)
    );
    const leaders = club.squad
      .filter((p) => p.id !== idA && p.id !== idB)
      .sort((a, b) => {
        const aCap = a.id === room.captainId ? 50 : 0;
        const bCap = b.id === room.captainId ? 50 : 0;
        return bCap + b.rating + b.monthsAtClub * 0.4 - (aCap + a.rating + a.monthsAtClub * 0.4);
      })
      .slice(0, 6);
    return { playerA, playerB, rel, compat, status, level, chemistry, isPairedInTraining, leaders };
  }, [selectedPairIds, squadMap, club, room, season, matchday]);

  // ---------- DETAILED PAIR RELATIONSHIP PROFILE VIEW ----------
  if (activePairData) {
    const { playerA, playerB, rel, compat, status, level, chemistry, isPairedInTraining, leaders } =
      activePairData;
    const statusMeta = RELATIONSHIP_STATUS_META[status];
    const traitsA = ensurePlayerTraits(playerA);
    const traitsB = ensurePlayerTraits(playerB);
    const effectiveConvTarget =
      convTargetId === playerA.id || convTargetId === playerB.id ? convTargetId : playerA.id;
    const effectiveConvPartner = effectiveConvTarget === playerA.id ? playerB.id : playerA.id;
    const pairUsedThisWeek = rel.lastActionMatchday === matchday;
    const refusedThisWeek = (rel.refusedUntilMatchday ?? 0) >= matchday;

    return (
      <div className="space-y-4">
        {/* Top Back Navigation */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedPairIds(null);
              setFeedback(null);
            }}
            className="min-h-[40px] px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
            <span>{t('room.backToHub')}</span>
          </button>

          <span className="font-mono-num text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
            {t('room.actionsRemaining', { count: actionsRemaining, max: MAX_PAIR_ACTIONS_PER_MATCHDAY })}
          </span>
        </div>

        {feedback && (
          <div
            role="status"
            className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
              feedback.ok
                ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/35 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200'
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Pair Identity Header Card */}
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-4">
          <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2.5">
            {[
              { p: playerA, tr: traitsA },
              null,
              { p: playerB, tr: traitsB },
            ].map((item, idx) =>
              item === null ? (
                <div key="mid" className="pt-2 flex flex-col items-center gap-1">
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[10px] font-bold text-center whitespace-nowrap ${getStatusBadgeStyle(status)}`}
                  >
                    {lang === 'fa' ? statusMeta.labelFa : statusMeta.labelEn}
                  </span>
                  <span className="font-mono-num text-xs font-bold text-neutral-700 dark:text-neutral-200 ltr-nums">
                    {level}/100
                  </span>
                </div>
              ) : (
                <div
                  key={item.p.id}
                  className={`space-y-1 ${idx === 2 ? 'text-end' : 'text-start'} min-w-0`}
                >
                  <div className="text-xs font-bold truncate">
                    #{item.p.shirtNumber} {item.p.name}
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {item.p.role} · {item.p.rating} {t('setup.ovr')}
                    {room.captainId === item.p.id ? ` · ${t('room.captain')}` : ''}
                  </div>
                  <div className={`flex flex-wrap gap-1 ${idx === 2 ? 'justify-end' : 'justify-start'}`}>
                    {item.tr.map((tid) => {
                      const tm = SOCIAL_TRAIT_META[tid];
                      return (
                        <span
                          key={tid}
                          className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-[10px] font-medium text-neutral-600 dark:text-neutral-300"
                        >
                          {lang === 'fa' ? tm.labelFa : tm.labelEn}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )
            )}
          </div>

          {/* Relationship Level & Chemistry Meters */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-neutral-100 dark:border-neutral-800">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-neutral-500 dark:text-neutral-400">{t('room.relLevel')}</span>
                <span className="font-mono-num font-bold ltr-nums">{level}%</span>
              </div>
              <div className="h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                <div
                  className={`h-full w-full gpu-bar gpu-bar-dir ${getLevelBarColor(status)}`}
                  style={{ transform: `scaleX(${Math.max(0.05, level / 100)})` }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-neutral-500 dark:text-neutral-400">{t('room.pairChemistry')}</span>
                <span className="font-mono-num font-bold ltr-nums text-orange-600 dark:text-orange-400">
                  {chemistry}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                <div
                  className="h-full w-full gpu-bar gpu-bar-dir bg-orange-500"
                  style={{ transform: `scaleX(${Math.max(0.05, chemistry / 100)})` }}
                />
              </div>
            </div>
          </div>

          {/* Compatibility, Shared Matches, Cause */}
          <div className="rounded-xl bg-neutral-50 dark:bg-neutral-800/50 p-3 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5 flex-wrap">
                <span>{t('room.personalityCompat')}:</span>
                <span className="font-mono-num ltr-nums text-orange-600 dark:text-orange-400">
                  {compat.score}%
                </span>
                <span className="px-1.5 py-0.5 rounded bg-neutral-200/80 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200 text-[10px]">
                  {lang === 'fa' ? compat.labelFa : compat.labelEn}
                </span>
              </span>
              <span className="text-neutral-500 dark:text-neutral-400 font-mono-num ltr-nums">
                {t('room.sharedStats', {
                  matches: rel.sharedMatches ?? 0,
                  drills: rel.pairTrainingSessions ?? 0,
                })}
              </span>
            </div>
            <p className="text-neutral-800 dark:text-neutral-100 leading-relaxed font-medium">
              {lang === 'fa' ? rel.noteFa : rel.note}
            </p>
            <p className="text-[11px] text-neutral-600 dark:text-neutral-300 border-t border-neutral-200/70 dark:border-neutral-700/70 pt-1.5 leading-relaxed">
              {lang === 'fa' ? compat.reasonFa : compat.reasonEn}
            </p>
          </div>

          {(pairUsedThisWeek || refusedThisWeek) && (
            <div className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {refusedThisWeek ? t('room.refusedCooldown') : t('room.pairActionUsed')}
              </span>
            </div>
          )}
        </section>

        {/* MANAGER ACTIONS FOR THIS PAIR */}
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="font-semibold text-sm flex items-center gap-2">
              <Zap className="w-4 h-4 text-orange-500" aria-hidden="true" />
              <span>{t('room.managerActions')}</span>
            </div>
            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {t('room.oneActionPerWeekHint')}
            </span>
          </div>

          {/* 1. Private Conversation */}
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 space-y-2.5">
            <div className="text-xs font-semibold flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-sky-500" aria-hidden="true" />
              <span>{t('room.actionPrivateTalk')}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {[playerA, playerB].map((target) => (
                <button
                  key={target.id}
                  type="button"
                  onClick={() => setConvTargetId(target.id)}
                  className={`min-h-[36px] px-2.5 rounded-lg border text-[11px] font-semibold truncate cursor-pointer ${
                    effectiveConvTarget === target.id
                      ? 'border-sky-500 bg-sky-500/10 text-sky-700 dark:text-sky-300'
                      : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  {target.name}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'encourage', label: t('room.toneEncourage') },
                  { id: 'advice', label: t('room.toneAdvice') },
                  { id: 'firm', label: t('room.toneFirm') },
                ] as const
              ).map((toneOpt) => (
                <button
                  key={toneOpt.id}
                  type="button"
                  onClick={() => setConvTone(toneOpt.id)}
                  className={`min-h-[34px] px-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                    convTone === toneOpt.id
                      ? 'border-orange-500 bg-orange-500/10 text-orange-700 dark:text-orange-300'
                      : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  {toneOpt.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={actionsRemaining <= 0 || pairUsedThisWeek || refusedThisWeek}
              onClick={() =>
                handleActionResult(
                  onTalkToPlayerInPair?.(effectiveConvTarget, effectiveConvPartner, convTone)
                )
              }
              className="w-full min-h-[40px] rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-45 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed transition-colors"
            >
              {t('room.runPrivateTalk')}
            </button>
          </div>

          {/* 2. Arrange a Meeting */}
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 space-y-2.5">
            <div className="text-xs font-semibold flex items-center gap-1.5">
              <Handshake className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
              <span>{t('room.actionArrangeMeeting')}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'mediate', label: t('room.meetMediate') },
                  { id: 'clear-air', label: t('room.meetClearAir') },
                  { id: 'compromise', label: t('room.meetCompromise') },
                ] as const
              ).map((mOpt) => (
                <button
                  key={mOpt.id}
                  type="button"
                  onClick={() => setMeetingApproach(mOpt.id)}
                  className={`min-h-[34px] px-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                    meetingApproach === mOpt.id
                      ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  {mOpt.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={actionsRemaining <= 0 || pairUsedThisWeek || refusedThisWeek}
              onClick={() =>
                handleActionResult(
                  onArrangePairMeeting?.(playerA.id, playerB.id, meetingApproach)
                )
              }
              className="w-full min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed transition-colors"
            >
              {t('room.runMeeting')}
            </button>
          </div>

          {/* 3. Pair Training */}
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold flex items-center gap-1.5">
                <Dumbbell className="w-3.5 h-3.5 text-orange-500" aria-hidden="true" />
                <span>{t('room.actionPairTraining')}</span>
              </div>
              {isPairedInTraining && (
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                  {t('room.activeDuoBadge')}
                </span>
              )}
            </div>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {t('room.pairTrainingDesc')}
            </p>
            <button
              type="button"
              disabled={actionsRemaining <= 0 || pairUsedThisWeek}
              onClick={() =>
                handleActionResult(onAssignPairTraining?.(playerA.id, playerB.id))
              }
              className="w-full min-h-[40px] rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-45 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed transition-colors"
            >
              {isPairedInTraining ? t('room.runPairDrillAgain') : t('room.assignPairTraining')}
            </button>
          </div>

          {/* 4. Leadership Intervention */}
          {leaders.length > 0 && (
            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 space-y-2.5">
              <div className="text-xs font-semibold flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                <span>{t('room.actionLeadership')}</span>
              </div>
              <select
                aria-label={t('room.selectMediator')}
                value={
                  leaders.some((l) => l.id === selectedLeaderId)
                    ? selectedLeaderId
                    : leaders[0]?.id ?? ''
                }
                onChange={(e) => setSelectedLeaderId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-semibold cursor-pointer"
              >
                {leaders.map((ld) => (
                  <option key={ld.id} value={ld.id}>
                    {ld.id === room.captainId ? '★ ' : ''}
                    {ld.name} ({ld.role} · {ld.rating} {t('setup.ovr')})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={actionsRemaining <= 0 || pairUsedThisWeek}
                onClick={() =>
                  handleActionResult(
                    onRequestLeadershipIntervention?.(
                      playerA.id,
                      playerB.id,
                      leaders.some((l) => l.id === selectedLeaderId)
                        ? selectedLeaderId
                        : leaders[0]?.id
                    )
                  )
                }
                className="w-full min-h-[40px] rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-45 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                {t('room.runLeadership')}
              </button>
            </div>
          )}
        </section>

        {/* Relationship History Timeline */}
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center gap-2 font-semibold text-sm">
            <History className="w-4 h-4 text-neutral-500" aria-hidden="true" />
            <span>{t('room.historyTitle')}</span>
          </div>
          {!rel.history || rel.history.length === 0 ? (
            <div className="p-4 text-xs text-neutral-500 dark:text-neutral-400">
              {t('room.noHistoryYet')}
            </div>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
              {rel.history.map((entry) => (
                <div key={entry.id} className="px-4 py-2.5 flex items-start justify-between gap-2 text-xs">
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-neutral-800 dark:text-neutral-200 leading-snug">
                      {lang === 'fa' ? entry.summaryFa : entry.summary}
                    </p>
                    <span className="text-[10px] font-mono-num text-neutral-400">
                      S{entry.season} · MD{entry.matchday}
                    </span>
                  </div>
                  <span
                    className={`font-mono-num text-[11px] font-bold shrink-0 ltr-nums ${
                      entry.delta > 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : entry.delta < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-neutral-500'
                    }`}
                  >
                    {entry.delta > 0 ? `+${entry.delta}` : entry.delta}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  // ---------- MAIN RELATIONSHIPS MANAGEMENT DASHBOARD ----------
  return (
    <div className="space-y-4">
      {feedback && (
        <div
          role="status"
          className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            feedback.ok
              ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/35 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200'
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Atmosphere, Match Impact, Action Quota & Captain */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex items-center gap-2 font-semibold text-sm">
            <Users className="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" aria-hidden="true" />
            <span className="truncate">{t('room.atmosphereTitle')}</span>
          </div>
          <span className="font-mono-num text-xs font-bold text-orange-600 dark:text-orange-400 ltr-nums whitespace-nowrap shrink-0">
            {room.atmosphereScore}/100 ({room.chemistryBoost >= 0 ? '+' : ''}
            {room.chemistryBoost.toFixed(1)} {t('setup.ovr')})
          </span>
        </div>

        <div className="h-2.5 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
          <div
            className={`h-full w-full gpu-bar gpu-bar-dir ${
              room.atmosphereScore >= 70
                ? 'bg-emerald-500'
                : room.atmosphereScore >= 48
                  ? 'bg-amber-500'
                  : 'bg-rose-600'
            }`}
            style={{ transform: `scaleX(${Math.max(0, Math.min(1, room.atmosphereScore / 100))})` }}
          />
        </div>

        {/* Summary Counters Row */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-emerald-500/10 px-2 py-2">
            <div className="font-mono-num text-sm font-bold text-emerald-700 dark:text-emerald-300 ltr-nums">
              {positiveCount}
            </div>
            <div className="text-[10px] font-medium text-neutral-600 dark:text-neutral-400">
              {t('room.positiveBonds')}
            </div>
          </div>
          <div className="rounded-xl bg-rose-500/10 px-2 py-2">
            <div className="font-mono-num text-sm font-bold text-rose-700 dark:text-rose-300 ltr-nums">
              {conflictCount}
            </div>
            <div className="text-[10px] font-medium text-neutral-600 dark:text-neutral-400">
              {t('room.conflictAlerts')}
            </div>
          </div>
          <div className="rounded-xl bg-neutral-100 dark:bg-neutral-800 px-2 py-2">
            <div className="font-mono-num text-sm font-bold text-neutral-900 dark:text-neutral-100 ltr-nums">
              {actionsRemaining}/{MAX_PAIR_ACTIONS_PER_MATCHDAY}
            </div>
            <div className="text-[10px] font-medium text-neutral-600 dark:text-neutral-400">
              {t('room.dailyActionsLabel')}
            </div>
          </div>
        </div>

        {/* Captain Selector */}
        <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 space-y-1.5">
          <label
            htmlFor="captain-select"
            className="text-xs font-semibold flex items-center gap-1.5 text-neutral-700 dark:text-neutral-200"
          >
            <Crown className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
            <span>{t('room.clubCaptain')}</span>
          </label>
          <select
            id="captain-select"
            value={room.captainId ?? club.squad[0]?.id ?? ''}
            onChange={(e) => onSetCaptain?.(e.target.value)}
            className="w-full h-11 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-semibold cursor-pointer"
          >
            {club.squad.map((p) => (
              <option key={p.id} value={p.id}>
                #{p.shirtNumber} {p.name} ({p.role} · {p.rating} {t('setup.ovr')} · {t('setup.ageUnit', { age: p.age })})
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Active Dynamic Relationship Events */}
      {room.activeEvents && room.activeEvents.length > 0 && (
        <section className="border border-amber-300 dark:border-amber-700/70 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="font-semibold text-sm flex items-center gap-2 text-amber-900 dark:text-amber-200">
              <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <span>{t('room.activeEventsTitle')}</span>
            </div>
            <span className="font-mono-num text-xs font-bold text-amber-700 dark:text-amber-300">
              {room.activeEvents.length}
            </span>
          </div>

          <div className="space-y-3">
            {room.activeEvents.map((ev) => (
              <div
                key={ev.id}
                className="rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">
                    {lang === 'fa' ? ev.titleFa : ev.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => openPairProfile(ev.playerAId, ev.playerBId)}
                    className="text-[11px] font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer shrink-0"
                  >
                    {t('room.inspectPair')}
                  </button>
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-snug">
                  {lang === 'fa' ? ev.descriptionFa : ev.description}
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {ev.choices.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => handleActionResult(onResolveRelationshipEvent?.(ev.id, ch.id))}
                      className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/70 hover:border-orange-500 text-start cursor-pointer transition-colors"
                    >
                      <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                        {lang === 'fa' ? ch.labelFa : ch.label}
                      </div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        {lang === 'fa' ? ch.hintFa : ch.hint}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recommended Actions */}
      {recommendations.length > 0 && (
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center gap-2 font-semibold text-sm">
            <Sparkles className="w-4 h-4 text-orange-500" aria-hidden="true" />
            <span>{t('room.recommendedActions')}</span>
          </div>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
            {recommendations.map((rec) => (
              <button
                key={rec.id}
                type="button"
                onClick={() => openPairProfile(rec.playerAId, rec.playerBId)}
                className="w-full px-4 py-3 flex items-center justify-between gap-3 text-start hover:bg-neutral-50 dark:hover:bg-neutral-800/60 transition-colors cursor-pointer"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-xs font-bold flex items-center gap-1.5 truncate">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        rec.priority === 'urgent' ? 'bg-rose-500' : 'bg-emerald-500'
                      }`}
                    />
                    <span className="truncate">{lang === 'fa' ? rec.titleFa : rec.titleEn}</span>
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                    {lang === 'fa' ? rec.actionHintFa : rec.actionHintEn}
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-orange-600 dark:text-orange-400 shrink-0">
                  {t('room.manageBtn')}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Visual Relationship Network + Custom 2-Player Selector */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-semibold text-sm flex items-center gap-2">
            <HeartHandshake className="w-4 h-4 text-orange-500" aria-hidden="true" />
            <span>{t('room.networkTitle')}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowNeutralEdges((v) => !v)}
              className={`px-2 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer transition-colors ${
                showNeutralEdges
                  ? 'border-orange-500 bg-orange-500/10 text-orange-700 dark:text-orange-300'
                  : 'border-neutral-200 dark:border-neutral-700 text-neutral-500 dark:text-neutral-400'
              }`}
            >
              {t('room.showNeutralToggle')}
            </button>
            {networkFocusId && (
              <button
                type="button"
                onClick={() => setNetworkFocusId(null)}
                className="text-[11px] font-semibold text-orange-600 dark:text-orange-400 cursor-pointer"
              >
                {t('room.clearFocus')}
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
          <span>
            {networkFocusId
              ? t('room.networkTapSecond', {
                  name: squadMap.get(networkFocusId)?.name ?? '',
                })
              : t('room.networkHint')}
          </span>
          <span className="font-mono-num shrink-0 text-[10px] ltr-nums">
            {t('room.allSquadNodes', { count: networkPlayers.length })}
          </span>
        </div>

        {/* Interactive SVG Relationship Network */}
        <div className="rounded-xl bg-neutral-50 dark:bg-neutral-950/60 border border-neutral-200/80 dark:border-neutral-800 overflow-hidden">
          <svg
            viewBox="0 0 360 304"
            className="w-full h-auto block select-none"
            role="img"
            aria-label={t('room.networkTitle')}
          >
            {/* Relationship Edges */}
            {networkEdges.map((edge) => {
              const p1 = networkCoords.get(edge.playerAId);
              const p2 = networkCoords.get(edge.playerBId);
              if (!p1 || !p2) return null;
              const status = edge.status ?? 'neutral';
              const lvl = getRelationshipLevel(edge);
              const isNeg = lvl <= 42;
              const isNeutral = status === 'neutral';
              const isBest = status === 'best-friends';
              return (
                <line
                  key={edge.id}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={getEdgeStrokeColor(status)}
                  strokeWidth={isNeg ? 2.2 : isBest ? 2.1 : isNeutral ? 0.85 : 1.5}
                  strokeDasharray={status === 'serious-conflict' ? '4 3' : undefined}
                  strokeOpacity={
                    networkFocusId
                      ? isNeutral
                        ? 0.42
                        : 0.92
                      : isNeutral
                        ? 0.25
                        : 0.7
                  }
                  className="cursor-pointer"
                  onClick={() => openPairProfile(edge.playerAId, edge.playerBId)}
                />
              );
            })}

            {/* Player Nodes (All Squad Members) */}
            {networkPlayers.map((p) => {
              const pos = networkCoords.get(p.id);
              if (!pos) return null;
              const isFocused = networkFocusId === p.id;
              const isStarter = starterSet.has(p.id);
              const hasConflict = room.relationships.some(
                (r) =>
                  (r.playerAId === p.id || r.playerBId === p.id) &&
                  getRelationshipLevel(r) <= 42
              );
              const hasBestFriend = room.relationships.some(
                (r) =>
                  (r.playerAId === p.id || r.playerBId === p.id) &&
                  getRelationshipLevel(r) >= 85
              );
              return (
                <g
                  key={p.id}
                  onClick={() => handleNetworkNodeClick(p.id)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={isFocused ? 12.5 : isStarter ? 10.5 : 9.5}
                    fill={
                      isFocused
                        ? '#f97316'
                        : hasConflict
                          ? '#9f1239'
                          : hasBestFriend
                            ? '#065f46'
                            : isStarter
                              ? '#18181b'
                              : '#52525b'
                    }
                    stroke={
                      isFocused
                        ? '#fed7aa'
                        : hasConflict
                          ? '#fb7185'
                          : hasBestFriend
                            ? '#34d399'
                            : '#e5e7eb'
                    }
                    strokeWidth={isFocused ? 2.1 : 1.15}
                  />
                  <text
                    x={pos.x}
                    y={pos.y}
                    textAnchor="middle"
                    dy="3"
                    fill="#ffffff"
                    fontSize="8"
                    fontWeight="700"
                    className="font-mono-num pointer-events-none"
                  >
                    {p.shirtNumber}
                  </text>
                  <text
                    x={pos.lx}
                    y={pos.ly}
                    textAnchor={pos.anchor}
                    fill="currentColor"
                    fontSize="7.2"
                    fontWeight="600"
                    className="fill-neutral-700 dark:fill-neutral-300 pointer-events-none"
                  >
                    {shortLastName(p.name)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Color-Coded Network Legend (Best Friends, Very Good/Friendly, Neutral, Tension, Conflict) */}
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[10px] text-neutral-600 dark:text-neutral-300">
          <span className="inline-flex items-center gap-1 font-medium">
            <span className="w-3 h-0.5 bg-emerald-500 inline-block" /> {t('room.legendFriend')}
          </span>
          <span className="inline-flex items-center gap-1 font-medium">
            <span className="w-3 h-0.5 bg-teal-400 inline-block" /> {t('room.legendVeryGood')}
          </span>
          <span className="inline-flex items-center gap-1 font-medium">
            <span className="w-3 h-0.5 bg-neutral-400 inline-block" /> {t('room.legendNeutral')}
          </span>
          <span className="inline-flex items-center gap-1 font-medium">
            <span className="w-3 h-0.5 bg-amber-500 inline-block" /> {t('room.legendTension')}
          </span>
          <span className="inline-flex items-center gap-1 font-medium">
            <span className="w-3 h-0.5 bg-rose-600 inline-block" /> {t('room.legendConflict')}
          </span>
        </div>

        {/* Quick Any-2-Player Inspector */}
        <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 space-y-2">
          <div className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-300">
            {t('room.customPairTitle')}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label={t('room.playerA')}
              value={pickerA}
              onChange={(e) => setPickerA(e.target.value)}
              className="h-10 px-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-semibold cursor-pointer"
            >
              {club.squad.map((p) => (
                <option key={p.id} value={p.id}>
                  #{p.shirtNumber} {p.name}
                </option>
              ))}
            </select>
            <select
              aria-label={t('room.playerB')}
              value={pickerB}
              onChange={(e) => setPickerB(e.target.value)}
              className="h-10 px-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-semibold cursor-pointer"
            >
              {club.squad.map((p) => (
                <option key={p.id} value={p.id}>
                  #{p.shirtNumber} {p.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            disabled={!pickerA || !pickerB || pickerA === pickerB}
            onClick={() => openPairProfile(pickerA, pickerB)}
            className="w-full min-h-[38px] rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 disabled:opacity-40 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
          >
            {t('room.openPairProfile')}
          </button>
        </div>
      </section>

      {/* Team-Building Activities & Active Pair Training */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="font-semibold text-sm">{t('room.teamBuildingTitle')}</div>
          {teamBuildingDoneThisWeek && (
            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              {t('room.completedThisWeek')}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2">
          {TEAM_BUILDING_ACTIVITIES.map((act) => {
            const canAfford = club.budget >= act.cost;
            return (
              <div
                key={act.id}
                className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-xs font-bold flex items-center gap-2">
                    <span>{lang === 'fa' ? act.labelFa : act.labelEn}</span>
                    <span className="font-mono-num text-[11px] text-orange-600 dark:text-orange-400 ltr-nums">
                      {formatMoney(act.cost)}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                    {lang === 'fa' ? act.descFa : act.descEn}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={teamBuildingDoneThisWeek || !canAfford}
                  onClick={() => handleActionResult(onOrganizeTeamBuilding?.(act.id))}
                  className="min-h-[36px] px-3 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-40 text-white text-xs font-semibold shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  {t('room.organizeBtn')}
                </button>
              </div>
            );
          })}
        </div>

        {room.activePairTraining && room.activePairTraining.length > 0 && (
          <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 space-y-1.5">
            <div className="text-xs font-semibold text-neutral-700 dark:text-neutral-200 flex items-center gap-1.5">
              <Dumbbell className="w-3.5 h-3.5 text-orange-500" aria-hidden="true" />
              <span>{t('room.activePairTrainingTitle')}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {room.activePairTraining.map((pt) => {
                const a = squadMap.get(pt.playerAId);
                const b = squadMap.get(pt.playerBId);
                if (!a || !b) return null;
                return (
                  <button
                    key={`${pt.playerAId}:${pt.playerBId}`}
                    type="button"
                    onClick={() => openPairProfile(a.id, b.id)}
                    className="px-2.5 py-1.5 rounded-xl bg-orange-500/10 border border-orange-500/25 text-[11px] font-semibold text-orange-800 dark:text-orange-200 cursor-pointer"
                  >
                    {shortLastName(a.name)} &amp; {shortLastName(b.name)} · {pt.sessionsDone}x
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Filterable Pairwise Relationships List */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="font-semibold text-sm">{t('room.relationshipsTitle')}</div>
            <span className="text-xs font-mono-num text-neutral-500 dark:text-neutral-400 ltr-nums">
              {filteredRelationships.length}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800">
            {(
              [
                { id: 'all', label: t('room.filterAll') },
                { id: 'conflicts', label: t('room.filterConflicts') },
                { id: 'friendships', label: t('room.filterFriends') },
                { id: 'neutral', label: t('room.filterNeutral') },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                className={`min-h-[32px] px-1 rounded-lg text-[11px] font-semibold truncate cursor-pointer transition-colors ${
                  filterMode === f.id
                    ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                    : 'text-neutral-500 dark:text-neutral-400'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <select
            aria-label={t('room.filterPlayerAll')}
            value={filterPlayerId}
            onChange={(e) => setFilterPlayerId(e.target.value)}
            className="w-full h-9 px-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-semibold cursor-pointer"
          >
            <option value="all">{t('room.filterPlayerAll')}</option>
            {club.squad.map((p) => (
              <option key={p.id} value={p.id}>
                #{p.shirtNumber} {p.name} ({p.role})
              </option>
            ))}
          </select>
        </div>

        {filteredRelationships.length === 0 ? (
          <div className="p-5 text-center text-xs text-neutral-500 dark:text-neutral-400">
            {t('room.noRelations')}
          </div>
        ) : (
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
            {filteredRelationships.map((rel: PlayerRelationship) => {
              const status = rel.status ?? 'neutral';
              const statusMeta = RELATIONSHIP_STATUS_META[status];
              const level = getRelationshipLevel(rel);
              const chemistry = rel.chemistry ?? level;
              return (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => openPairProfile(rel.playerAId, rel.playerBId)}
                  className="w-full p-3.5 text-start space-y-2 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-semibold text-xs truncate">
                      {rel.playerAName} &amp; {rel.playerBName}
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0 ${getStatusBadgeStyle(status)}`}
                    >
                      {lang === 'fa' ? statusMeta.labelFa : statusMeta.labelEn}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                      <div
                        className={`h-full w-full gpu-bar gpu-bar-dir ${getLevelBarColor(status)}`}
                        style={{ transform: `scaleX(${Math.max(0.05, level / 100)})` }}
                      />
                    </div>
                    <span className="font-mono-num text-[11px] font-semibold text-neutral-600 dark:text-neutral-300 ltr-nums shrink-0">
                      {level}% · {t('room.chemShort', { pct: chemistry })}
                    </span>
                  </div>

                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug line-clamp-2">
                    {lang === 'fa' ? rel.noteFa : rel.note}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent Dressing Room Events Log */}
      {room.recentLogs && room.recentLogs.length > 0 && (
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center gap-2 font-semibold text-sm">
            <History className="w-4 h-4 text-neutral-500" aria-hidden="true" />
            <span>{t('room.recentLogsTitle')}</span>
          </div>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
            {room.recentLogs.slice(0, 8).map((log) => (
              <div key={log.id} className="px-4 py-2.5 space-y-0.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`font-semibold truncate ${
                      log.sentiment === 'positive'
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : log.sentiment === 'negative'
                          ? 'text-rose-700 dark:text-rose-300'
                          : 'text-neutral-800 dark:text-neutral-200'
                    }`}
                  >
                    {lang === 'fa' ? log.titleFa : log.title}
                  </span>
                  <span className="font-mono-num text-[10px] text-neutral-400 shrink-0">
                    S{log.season} · MD{log.matchday}
                  </span>
                </div>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                  {lang === 'fa' ? log.detailFa : log.detail}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
