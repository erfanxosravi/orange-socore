import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Ambulance,
  Armchair,
  ArrowLeftRight,
  ChevronDown,
  Dumbbell,
  Flame,
  Heart,
  HeartPulse,
  Info,
  Scale,
  Shield,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import {
  autoPickLineup,
  FORMATIONS,
  getEffectivePlayerRating,
  getTeamLineRatings,
  isPlayerAvailableForSelection,
  isPlayerOutOfPosition,
  recommendBestFormationForSquad,
  swapSquadPlayers,
} from '../engine/formations';
import { getClubHarmony } from '../engine/harmony';
import {
  translateMentality,
  translateMentalityHint,
} from '../engine/i18n';
import { buildDressingRoom, getInjuryMeta } from '../engine/injuriesAndMorale';
import { ensureClubTactics, TACTICAL_STYLE_LIST } from '../engine/tacticsEngine';
import {
  getPairwiseMatchEffects,
  getRelationshipLevel,
  type RelationshipActionResult,
} from '../engine/relationshipsEngine';
import type {
  Club,
  DefensiveLineLevel,
  DressingRoomState,
  FormationId,
  Mentality,
  PassingStyleOption,
  Player,
  PlayerInstruction,
  PressingIntensityLevel,
  RehabPlan,
  TacticalStyle,
  TeamBuildingActivityId,
  TeamWidthOption,
  TrainingIntensity,
} from '../engine/types';
import { useLanguage } from './LanguageContext';
import {
  AutomationSettingsSheet,
  FormationPickerSheet,
  HarmonyDetailsSheet,
  UnavailableSquadSheet,
  type UnavailableEntry,
} from './LineupSheets';
import { PlayerProfileSheet } from './PlayerProfileSheet';
import { RelationshipsHub } from './RelationshipsHub';
import { getOvrCircleClass, StyledSelect } from './playerUi';

type SquadSubTab = 'lineup' | 'tactics' | 'medical' | 'dressing-room';

interface TacticsViewProps {
  club: Club;
  season?: number;
  matchday?: number;
  dressingRoom?: DressingRoomState;
  onUpdateClub: (nextClub: Club) => void;
  onUpdateTacticalSetup?: (
    venue: 'home' | 'away',
    patch: Partial<{
      style: TacticalStyle;
      mentality: Mentality;
      formation: FormationId;
      defensiveLine: DefensiveLineLevel;
      pressingIntensity: PressingIntensityLevel;
      passingStyle: PassingStyleOption;
      teamWidth: TeamWidthOption;
    }>
  ) => void;
  onUpdateSlotInstruction?: (
    venue: 'home' | 'away',
    slotIdx: number,
    instruction: PlayerInstruction
  ) => void;
  onSetTrainingIntensity?: (intensity: TrainingIntensity) => void;
  onRunTacticalTraining?: () => { gain?: number; error?: string };
  onSetRehabPlan?: (playerId: string, plan: RehabPlan) => string | undefined;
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
  onSupportInjuredPlayer?: (playerId: string) => RelationshipActionResult;
  autoLineupEnabled?: boolean;
  squadRotationEnabled?: boolean;
  autoSubMinorInjuries?: boolean;
  onUpdateAutomationPrefs?: (patch: {
    autoLineupEnabled?: boolean;
    squadRotationEnabled?: boolean;
    autoSubMinorInjuries?: boolean;
  }) => void;
}

const MENTALITIES: Mentality[] = ['defensive', 'balanced', 'attacking'];
const DEFENSIVE_LINES: DefensiveLineLevel[] = ['low', 'medium', 'high'];
const PRESSING_LEVELS: PressingIntensityLevel[] = ['low', 'medium', 'high'];
const PASSING_STYLES: PassingStyleOption[] = ['short', 'mixed', 'direct'];
const TEAM_WIDTHS: TeamWidthOption[] = ['narrow', 'balanced', 'wide'];
const INSTRUCTIONS: PlayerInstruction[] = ['balanced', 'attack', 'support', 'defend', 'roam'];
const INTENSITIES: TrainingIntensity[] = ['light', 'normal', 'intense'];

export const TacticsView: React.FC<TacticsViewProps> = React.memo(({
  club,
  season = 1,
  matchday = 1,
  dressingRoom,
  onUpdateClub,
  onUpdateTacticalSetup,
  onUpdateSlotInstruction,
  onSetTrainingIntensity,
  onRunTacticalTraining,
  onSetRehabPlan,
  onSetCaptain,
  onTalkToPlayerInPair,
  onArrangePairMeeting,
  onOrganizeTeamBuilding,
  onAssignPairTraining,
  onRequestLeadershipIntervention,
  onResolveRelationshipEvent,
  onSupportInjuredPlayer,
  autoLineupEnabled = false,
  squadRotationEnabled = false,
  autoSubMinorInjuries = true,
  onUpdateAutomationPrefs,
}) => {
  const { lang, t } = useLanguage();
  const [subTab, setSubTab] = useState<SquadSubTab>('lineup');
  const [venueMode, setVenueMode] = useState<'home' | 'away'>('home');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [profilePlayer, setProfilePlayer] = useState<Player | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [activeSheet, setActiveSheet] = useState<
    'formation' | 'harmony' | 'automation' | 'unavailable' | null
  >(null);

  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handlePlayerPointerDown = (player: Player) => {
    clearLongPress();
    longPressTriggeredRef.current = false;
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      setProfilePlayer(player);
    }, 450);
  };

  const handlePlayerPointerEnd = () => {
    clearLongPress();
  };

  const slots = FORMATIONS[club.formation];
  const starters = useMemo(() => club.squad.slice(0, 11), [club.squad]);
  const matchdayBench = useMemo(() => club.squad.slice(11, 18), [club.squad]);
  const ratings = useMemo(() => getTeamLineRatings(club), [club]);
  const harmony = useMemo(() => getClubHarmony(club), [club]);
  const tactics = useMemo(() => ensureClubTactics(club), [club]);
  const venueSetup = tactics[venueMode];
  const room = useMemo(
    () => dressingRoom ?? buildDressingRoom(club, undefined, season, matchday),
    [dressingRoom, club, season, matchday]
  );
  const relAlertsCount = useMemo(() => {
    const eventsCount = room.activeEvents?.length ?? 0;
    const conflictsCount = room.relationships.filter((r) => getRelationshipLevel(r) <= 29).length;
    return eventsCount + conflictsCount;
  }, [room]);

  const xiEffects = useMemo(() => getPairwiseMatchEffects(club, room), [club, room]);

  const injuredPlayers = useMemo(() => club.squad.filter((p) => Boolean(p.injury)), [club.squad]);
  const unavailableBreakdown = useMemo(() => {
    const injured: UnavailableEntry[] = [];
    const suspended: UnavailableEntry[] = [];
    const reserves: UnavailableEntry[] = [];
    club.squad.forEach((player, squadIndex) => {
      if (player.injury) {
        injured.push({ player, squadIndex });
      } else if ((player.suspendedMatches ?? 0) > 0) {
        suspended.push({ player, squadIndex });
      } else if (squadIndex >= 18) {
        reserves.push({ player, squadIndex });
      }
    });
    return {
      injured,
      suspended,
      reserves,
      medicalCount: injured.length + suspended.length,
      totalCount: injured.length + suspended.length + reserves.length,
    };
  }, [club.squad]);

  const sortedByFatigue = useMemo(
    () => [...club.squad].sort((a, b) => (b.fatigue ?? 20) - (a.fatigue ?? 20)),
    [club.squad]
  );
  const allInjuryHistory = useMemo(
    () =>
      club.squad
        .flatMap((p) => (p.injuryHistory ?? []).map((h) => ({ playerName: p.name, ...h })))
        .slice(0, 8),
    [club.squad]
  );

  const selectedPlayer: Player | null =
    selectedIndex !== null ? club.squad[selectedIndex] ?? null : null;

  const handlePlayerTap = (index: number) => {
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }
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
      squad: autoPickLineup(club.squad, club.formation, {
        preferRotation: squadRotationEnabled,
      }),
    });
  };

  const recommended = useMemo(
    () => recommendBestFormationForSquad(club.squad, club.formation),
    [club.squad, club.formation]
  );
  const unavailableStarterCount = useMemo(
    () => starters.filter((p) => !isPlayerAvailableForSelection(p)).length,
    [starters]
  );

  const handleRunTraining = () => {
    if (!onRunTacticalTraining) return;
    const res = onRunTacticalTraining();
    if (res.error) {
      setNotice({ type: 'err', text: res.error });
    } else {
      setNotice({
        type: 'ok',
        text: t('tac.trainingDoneFeedback', { gain: res.gain ?? 0 }),
      });
    }
  };

  const handleRehabClick = (playerId: string, plan: RehabPlan) => {
    if (!onSetRehabPlan) return;
    const err = onSetRehabPlan(playerId, plan);
    if (err) {
      setNotice({ type: 'err', text: err });
    } else {
      setNotice({
        type: 'ok',
        text: t('med.rehabUpdated'),
      });
    }
  };

  const instructionLabel = (inst: PlayerInstruction) => {
    switch (inst) {
      case 'balanced':
        return t('tac.instBalanced');
      case 'attack':
        return t('tac.instAttack');
      case 'support':
        return t('tac.instSupport');
      case 'defend':
        return t('tac.instDefend');
      case 'roam':
        return t('tac.instRoam');
    }
  };

  const intensityLabel = (int: TrainingIntensity) => {
    switch (int) {
      case 'light':
        return t('tac.intLight');
      case 'normal':
        return t('tac.intNormal');
      case 'intense':
        return t('tac.intIntense');
    }
  };

  const getShortSurname = (fullName: string) => {
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (parts.length <= 1) return fullName;
    if (
      parts.length >= 2 &&
      ['de', 'van', 'ter', 'di', 'da', 'el', 'al'].includes(parts[parts.length - 2].toLowerCase())
    ) {
      return `${parts[parts.length - 2]} ${parts[parts.length - 1]}`;
    }
    return parts[parts.length - 1];
  };

  const mentalityShortLabel = (m: Mentality) =>
    m === 'defensive'
      ? t('tactics.mentalityDefShort')
      : m === 'attacking'
        ? t('tactics.mentalityAttShort')
        : t('tactics.mentalityBalShort');

  const mentalityIcon = (m: Mentality) =>
    m === 'defensive' ? (
      <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
    ) : m === 'attacking' ? (
      <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
    ) : (
      <Scale className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
    );

  return (
    <div className="space-y-3">
      {/* 4-Tab Squad Sub-navigation */}
      <div
        role="tablist"
        aria-label={t('nav.squad')}
        className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800"
      >
        {(
          [
            { id: 'lineup', label: t('squad.tabLineup') },
            { id: 'tactics', label: t('squad.tabTactics') },
            {
              id: 'medical',
              label:
                injuredPlayers.length > 0
                  ? `${t('squad.tabMedical')} (${injuredPlayers.length})`
                  : t('squad.tabMedical'),
            },
            {
              id: 'dressing-room',
              label:
                relAlertsCount > 0
                  ? `${t('squad.tabRoom')} (${relAlertsCount})`
                  : t('squad.tabRoom'),
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={subTab === tab.id}
            onClick={() => {
              setSubTab(tab.id);
              setNotice(null);
            }}
            className={`min-h-[44px] px-1 text-[11px] font-semibold rounded-lg whitespace-nowrap truncate transition-colors cursor-pointer ${
              subTab === tab.id
                ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {notice && (
        <div
          role="status"
          className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 ${
            notice.type === 'ok'
              ? 'bg-orange-50 dark:bg-orange-950/40 border-orange-300 dark:border-orange-700 text-orange-900 dark:text-orange-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label={t('transfers.dismiss')}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* TAB 1: COMPACT HERO LINEUP & PITCH */}
      {subTab === 'lineup' && (
        <div className="space-y-2.5">
          {/* Compact Single-Row Control Bar (~56px) */}
          <section
            data-testid="lineup-control-bar"
            aria-label={t('squad.tabLineup')}
            className="min-h-[56px] px-1.5 sm:px-2.5 py-1.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex items-center justify-between gap-1 sm:gap-2"
          >
            {/* 1. Formation Dropdown Button (orange active state) */}
            <button
              type="button"
              data-testid="formation-dropdown-btn"
              onClick={() => setActiveSheet('formation')}
              aria-label={t('tactics.formationBtnAria', { formation: club.formation })}
              dir="ltr"
              className="min-h-[44px] px-1.5 sm:px-3 rounded-xl border border-orange-500/60 bg-orange-500/10 text-orange-600 dark:text-orange-400 font-mono-num text-[11px] sm:text-xs font-bold inline-flex items-center gap-0.5 sm:gap-1 whitespace-nowrap shrink-0 cursor-pointer hover:bg-orange-500/15 transition-colors"
            >
              <span>{club.formation}</span>
              <ChevronDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
            </button>

            {/* 2. Mentality Compact 3-Option Segmented Control (orange active segment) */}
            <div
              data-testid="mentality-segmented"
              role="group"
              aria-label={t('tactics.mentality')}
              className="p-0.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 flex items-center gap-0.5 shrink-0"
            >
              {MENTALITIES.map((m) => {
                const active = club.mentality === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleMentalityChange(m)}
                    aria-label={translateMentality(m, lang)}
                    aria-pressed={active}
                    title={translateMentalityHint(m, lang)}
                    className={`min-h-[44px] min-w-[30px] sm:min-w-[44px] px-1 sm:px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-orange-500 text-white shadow-xs'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
                    }`}
                  >
                    {mentalityIcon(m)}
                    <span className="hidden sm:inline">{mentalityShortLabel(m)}</span>
                  </button>
                );
              })}
            </div>

            {/* 3. Team OVR + Harmony Chip */}
            <button
              type="button"
              data-testid="harmony-chip-btn"
              onClick={() => setActiveSheet('harmony')}
              aria-label={t('tactics.harmonyChipAria', {
                ovr: ratings.overall,
                score: harmony.harmonyScore,
              })}
              className="min-h-[44px] px-1.5 sm:px-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/70 inline-flex items-center gap-1 sm:gap-1.5 font-mono-num text-[11px] sm:text-xs whitespace-nowrap shrink-0 cursor-pointer hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors"
            >
              <span className="font-bold text-neutral-900 dark:text-white ltr-nums">
                {ratings.overall}
              </span>
              <span className="text-neutral-300 dark:text-neutral-600 hidden xs:inline sm:inline" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-0.5 text-neutral-600 dark:text-neutral-300 ltr-nums">
                <Heart className="w-3 h-3 text-rose-500 fill-rose-500/25 shrink-0" aria-hidden="true" />
                <span className="font-semibold">{harmony.harmonyScore}%</span>
              </span>
            </button>

            {/* 4. Best XI + Automation Icon Buttons */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                data-testid="best-xi-icon-btn"
                onClick={handleAutoPick}
                aria-label={t('tactics.bestXI')}
                title={t('tactics.bestXI')}
                className="relative min-h-[44px] min-w-[44px] rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/70 text-neutral-700 dark:text-neutral-200 hover:text-neutral-950 dark:hover:text-white inline-flex items-center justify-center active:scale-95 transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                {unavailableStarterCount > 0 && (
                  <span
                    className="absolute top-1.5 end-1.5 w-2 h-2 rounded-full bg-rose-500"
                    aria-hidden="true"
                  />
                )}
              </button>

              {onUpdateAutomationPrefs && (
                <button
                  type="button"
                  data-testid="automation-settings-btn"
                  onClick={() => setActiveSheet('automation')}
                  aria-label={t('tactics.automationBtnAria')}
                  title={t('tactics.automationTitle')}
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/70 text-neutral-700 dark:text-neutral-200 hover:text-neutral-950 dark:hover:text-white inline-flex items-center justify-center active:scale-95 transition-all cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </section>

          {/* Hero Pitch + Vertical Bench Beside the Pitch */}
          <div
            data-testid="lineup-hero-grid"
            className="grid grid-cols-[1fr_72px] sm:grid-cols-[1fr_86px] gap-2 sm:gap-2.5 items-stretch"
          >
            {/* Interactive Tactical Pitch (Hero) */}
            <section
              data-testid="lineup-pitch"
              aria-label={t('tactics.pitchAria')}
              dir="ltr"
              className="relative w-full h-[460px] sm:h-[520px] rounded-2xl overflow-hidden border border-neutral-800 bg-neutral-950 select-none"
            >
              <svg
                viewBox="0 0 400 500"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full"
                aria-hidden="true"
              >
                {Array.from({ length: 10 }).map((_, idx) => (
                  <rect
                    key={idx}
                    x="0"
                    y={idx * 50}
                    width="400"
                    height="50"
                    fill={idx % 2 === 0 ? '#111d16' : '#15241b'}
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
                <circle cx="200" cy="250" r="3" fill="rgba(255,255,255,0.55)" />
                <rect
                  x="105"
                  y="16"
                  width="190"
                  height="72"
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="2"
                />
                <rect
                  x="150"
                  y="16"
                  width="100"
                  height="26"
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="2"
                />
                <rect
                  x="105"
                  y="412"
                  width="190"
                  height="72"
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="2"
                />
                <rect
                  x="150"
                  y="458"
                  width="100"
                  height="26"
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="2"
                />
              </svg>

              {slots.map((slot, idx) => {
                const player = starters[idx];
                if (!player) return null;
                const isSelected = selectedIndex === idx;
                const outOfPos = isPlayerOutOfPosition(player, slot);
                const eff = getEffectivePlayerRating(player, slot.position, slot.label);
                const isInjuredOrSusp =
                  Boolean(player.injury) || (player.suspendedMatches ?? 0) > 0;
                const isFatigued = !player.injury && (player.fatigue ?? 20) >= 55;
                const isCaptain = room.captainId === player.id;
                const isValidTarget = selectedIndex !== null && !isSelected;
                const isNaturalSwapTarget =
                  isValidTarget && selectedPlayer !== null && !isPlayerOutOfPosition(selectedPlayer, slot);
                const shortName = getShortSurname(player.name);

                return (
                  <button
                    key={`${slot.label}-${idx}`}
                    type="button"
                    data-testid={`pitch-slot-${idx}`}
                    data-player-id={player.id}
                    data-out-of-pos={outOfPos ? 'true' : 'false'}
                    onClick={() => handlePlayerTap(idx)}
                    onPointerDown={() => handlePlayerPointerDown(player)}
                    onPointerUp={handlePlayerPointerEnd}
                    onPointerLeave={handlePlayerPointerEnd}
                    onPointerCancel={handlePlayerPointerEnd}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      clearLongPress();
                      setProfilePlayer(player);
                    }}
                    aria-label={t('tactics.pitchSlotAria', {
                      slot: slot.label,
                      name: player.name,
                      eff,
                    })}
                    title={
                      outOfPos
                        ? t('tactics.outOfPosTip', { role: player.role, slot: slot.label })
                        : `${player.name} (${player.role} · ${player.rating})`
                    }
                    style={{
                      left: `${slot.x}%`,
                      top: `${slot.y}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                    className={`absolute min-w-[48px] min-h-[48px] flex flex-col items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-white rounded-xl transition-transform ${
                      isSelected ? 'z-20 scale-110' : 'z-10 active:scale-95'
                    }`}
                  >
                    <div className="relative">
                      <div
                        className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full flex flex-col items-center justify-center border-2 shadow-md font-mono-num transition-shadow ${getOvrCircleClass(
                          player.rating
                        )} ${
                          isSelected
                            ? 'ring-3 ring-orange-500 ring-offset-2 ring-offset-neutral-950'
                            : isNaturalSwapTarget
                              ? 'ring-2 ring-emerald-400 ring-offset-1 ring-offset-neutral-950'
                              : isValidTarget
                                ? 'ring-2 ring-white/45'
                                : ''
                        }`}
                      >
                        <span className="text-xs sm:text-[13px] font-extrabold leading-none ltr-nums">
                          {outOfPos ? eff : player.rating}
                        </span>
                        <span className="text-[8px] font-bold uppercase leading-none mt-0.5 opacity-90">
                          {slot.label}
                        </span>
                      </div>

                      {/* Out-of-position warning icon (top-left) */}
                      {outOfPos && (
                        <span
                          data-testid={`oop-warning-${idx}`}
                          title={t('tactics.outOfPosTip', { role: player.role, slot: slot.label })}
                          className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-amber-400 text-neutral-950 ring-2 ring-neutral-950 flex items-center justify-center"
                        >
                          <AlertTriangle className="w-2.5 h-2.5 stroke-[2.6]" aria-hidden="true" />
                        </span>
                      )}

                      {/* Injury / Suspension red status dot (top-right) */}
                      {isInjuredOrSusp && (
                        <span
                          data-testid={`injury-dot-${idx}`}
                          className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-rose-500 ring-2 ring-neutral-950"
                          aria-hidden="true"
                        />
                      )}

                      {/* Fatigue / Low fitness yellow status dot (bottom-right) */}
                      {isFatigued && (
                        <span
                          data-testid={`fatigue-dot-${idx}`}
                          className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-neutral-950"
                          aria-hidden="true"
                        />
                      )}

                      {/* Subtle captain marker */}
                      {isCaptain && (
                        <span className="absolute -bottom-1 -left-1 w-3.5 h-3.5 rounded-full bg-neutral-900 text-amber-300 border border-amber-400/70 font-mono-num text-[8px] font-bold flex items-center justify-center">
                          C
                        </span>
                      )}
                    </div>

                    <span
                      className={`mt-1 px-1 sm:px-1.5 py-0.5 rounded text-[9.5px] sm:text-[10.5px] font-semibold leading-tight max-w-[60px] sm:max-w-[92px] truncate ${
                        isSelected
                          ? 'bg-orange-500 text-white'
                          : 'bg-neutral-950/90 text-white border border-white/10'
                      }`}
                    >
                      {shortName}
                    </span>
                  </button>
                );
              })}
            </section>

            {/* Compact Vertical Bench Strip + Ambulance Button Beside Pitch */}
            <aside
              data-testid="lineup-bench-strip"
              aria-label={t('tactics.bench')}
              className="h-[460px] sm:h-[520px] rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex flex-col overflow-hidden"
            >
              {/* Bench Icon Header */}
              <div className="h-9 px-2 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-center gap-1 text-neutral-500 dark:text-neutral-400 shrink-0">
                <Armchair className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="font-mono-num text-[11px] font-semibold ltr-nums">
                  {matchdayBench.length}
                </span>
              </div>

              {/* Compact Round Bench Avatars (OVR + Position only) */}
              <div className="flex-1 overflow-y-auto no-scrollbar py-1.5 flex flex-col items-center gap-1.5">
                {matchdayBench.map((player, i) => {
                  const squadIdx = i + 11;
                  const isSelected = selectedIndex === squadIdx;
                  const isInjuredOrSusp =
                    Boolean(player.injury) || (player.suspendedMatches ?? 0) > 0;
                  const isFatigued = !player.injury && (player.fatigue ?? 20) >= 55;
                  const isValidTarget = selectedIndex !== null && !isSelected;

                  return (
                    <button
                      key={player.id}
                      type="button"
                      data-testid={`bench-slot-${i}`}
                      data-player-id={player.id}
                      onClick={() => handlePlayerTap(squadIdx)}
                      onPointerDown={() => handlePlayerPointerDown(player)}
                      onPointerUp={handlePlayerPointerEnd}
                      onPointerLeave={handlePlayerPointerEnd}
                      onPointerCancel={handlePlayerPointerEnd}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        clearLongPress();
                        setProfilePlayer(player);
                      }}
                      aria-label={t('tactics.selectSwapAria', {
                        name: player.name,
                        slot: `${player.role} ${player.rating}`,
                      })}
                      title={`${player.name} (${player.role} · ${player.rating})`}
                      className="min-h-[46px] min-w-[46px] flex items-center justify-center rounded-full cursor-pointer active:scale-95 transition-transform shrink-0"
                    >
                      <div className="relative">
                        <div
                          className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full border-2 flex flex-col items-center justify-center font-mono-num shadow-xs ${getOvrCircleClass(
                            player.rating
                          )} ${
                            isSelected
                              ? 'ring-3 ring-orange-500 ring-offset-2 ring-offset-white dark:ring-offset-neutral-900 scale-105'
                              : isValidTarget
                                ? 'ring-2 ring-neutral-400/70 dark:ring-neutral-500/70'
                                : ''
                          }`}
                        >
                          <span className="text-xs font-extrabold leading-none ltr-nums">
                            {player.rating}
                          </span>
                          <span className="text-[8px] font-bold uppercase leading-none mt-0.5 opacity-90">
                            {player.role}
                          </span>
                        </div>

                        {isInjuredOrSusp && (
                          <span
                            className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white dark:ring-neutral-900"
                            aria-hidden="true"
                          />
                        )}
                        {isFatigued && (
                          <span
                            className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-white dark:ring-neutral-900"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Pinned Ambulance / Unavailable & Reserves Trigger */}
              <button
                type="button"
                data-testid="unavailable-panel-btn"
                onClick={() => setActiveSheet('unavailable')}
                aria-label={t('tactics.unavailableBtnAria', {
                  count: unavailableBreakdown.totalCount,
                })}
                title={t('tactics.unavailableTitle')}
                className="min-h-[52px] w-full border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/40 hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center relative cursor-pointer transition-colors shrink-0"
              >
                <div className="relative flex items-center justify-center">
                  <Ambulance
                    className={`w-5 h-5 ${
                      unavailableBreakdown.medicalCount > 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-neutral-600 dark:text-neutral-300'
                    }`}
                    aria-hidden="true"
                  />
                  <span
                    data-testid="unavailable-count-badge"
                    className={`absolute -top-2 -end-2.5 min-w-[18px] h-[18px] px-1 rounded-full font-mono-num text-[10px] font-bold flex items-center justify-center ltr-nums ${
                      unavailableBreakdown.medicalCount > 0
                        ? 'bg-rose-600 text-white'
                        : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-800 dark:text-neutral-100'
                    }`}
                  >
                    {unavailableBreakdown.totalCount}
                  </span>
                </div>
              </button>
            </aside>
          </div>

          {/* Compact Selection / Swap & Player Details Bar OR Subtle Gesture Hint */}
          {selectedPlayer ? (
            <div
              role="status"
              data-testid="lineup-swap-bar"
              className="min-h-[48px] px-3 py-1.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2 min-w-0 text-xs">
                <ArrowLeftRight className="w-4 h-4 text-orange-500 shrink-0" aria-hidden="true" />
                <span className="truncate font-semibold text-neutral-900 dark:text-white">
                  {selectedPlayer.name}
                </span>
                <span className="text-neutral-500 dark:text-neutral-400 font-mono-num shrink-0 ltr-nums">
                  {selectedPlayer.role} · {selectedPlayer.rating}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  data-testid="selected-player-details-btn"
                  onClick={() => setProfilePlayer(selectedPlayer)}
                  className="min-h-[44px] px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Info className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('tactics.playerDetailsBtn')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIndex(null)}
                  aria-label={t('tactics.cancelSwap')}
                  className="min-h-[44px] min-w-[44px] rounded-xl text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 text-center py-0.5">
              {t('tactics.longPressHint')}
            </p>
          )}
        </div>
      )}

      {/* TAB 2: ADVANCED TACTICS (SYSTEM 7) */}
      {subTab === 'tactics' && (
        <div className="space-y-4">
          {/* Home vs Away Tactical Plan */}
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Sliders className="w-4 h-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
                <span>{t('tac.planTitle')}</span>
              </div>
              <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-neutral-100 dark:bg-neutral-800">
                {(['home', 'away'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setVenueMode(v)}
                    className={`min-h-[34px] px-3 text-xs font-semibold rounded-md cursor-pointer ${
                      venueMode === v
                        ? 'bg-orange-500 text-white'
                        : 'text-neutral-600 dark:text-neutral-300'
                    }`}
                  >
                    {v === 'home' ? t('match.home') : t('match.away')}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {TACTICAL_STYLE_LIST.map((meta) => {
                const active = venueSetup.style === meta.id;
                return (
                  <button
                    key={meta.id}
                    type="button"
                    onClick={() => onUpdateTacticalSetup?.(venueMode, { style: meta.id })}
                    className={`p-3 rounded-xl border text-start transition-colors cursor-pointer space-y-1 ${
                      active
                        ? 'border-orange-600 bg-orange-50/75 dark:bg-orange-950/40'
                        : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-800/40'
                    }`}
                  >
                    <div className="text-xs font-bold">
                      {lang === 'fa' ? meta.labelFa : meta.labelEn}
                    </div>
                    <div className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                      {lang === 'fa' ? meta.descFa : meta.descEn}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Mentality + 4 Advanced Tactical Customizations for active Home/Away Plan */}
            <div className="space-y-3 pt-2 border-t border-neutral-100 dark:border-neutral-800">
              {/* 1. Attacking Mentality */}
              <div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400 mb-1.5">
                  {t('tac.attackingMentality')} ({venueMode === 'home' ? t('match.home') : t('match.away')})
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800">
                  {MENTALITIES.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onUpdateTacticalSetup?.(venueMode, { mentality: m })}
                      className={`min-h-[40px] px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                        venueSetup.mentality === m
                          ? 'bg-orange-500 text-white shadow-xs'
                          : 'text-neutral-700 dark:text-neutral-300'
                      }`}
                    >
                      {translateMentality(m, lang)}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Defensive Line */}
              <div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400 mb-1.5">
                  {t('tac.defensiveLine')}
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800">
                  {DEFENSIVE_LINES.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => onUpdateTacticalSetup?.(venueMode, { defensiveLine: lvl })}
                      className={`min-h-[40px] px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                        (venueSetup.defensiveLine ?? 'medium') === lvl
                          ? 'bg-orange-500 text-white shadow-xs'
                          : 'text-neutral-700 dark:text-neutral-300'
                      }`}
                    >
                      {lvl === 'low' ? t('tac.levelLow') : lvl === 'high' ? t('tac.levelHigh') : t('tac.levelMedium')}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Pressing Intensity */}
              <div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400 mb-1.5">
                  {t('tac.pressingIntensity')}
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800">
                  {PRESSING_LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => onUpdateTacticalSetup?.(venueMode, { pressingIntensity: lvl })}
                      className={`min-h-[40px] px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                        (venueSetup.pressingIntensity ?? 'medium') === lvl
                          ? 'bg-orange-500 text-white shadow-xs'
                          : 'text-neutral-700 dark:text-neutral-300'
                      }`}
                    >
                      {lvl === 'low' ? t('tac.levelLow') : lvl === 'high' ? t('tac.levelHigh') : t('tac.levelMedium')}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. Passing Style */}
              <div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400 mb-1.5">
                  {t('tac.passingStyle')}
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800">
                  {PASSING_STYLES.map((ps) => (
                    <button
                      key={ps}
                      type="button"
                      onClick={() => onUpdateTacticalSetup?.(venueMode, { passingStyle: ps })}
                      className={`min-h-[40px] px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                        (venueSetup.passingStyle ?? 'mixed') === ps
                          ? 'bg-orange-500 text-white shadow-xs'
                          : 'text-neutral-700 dark:text-neutral-300'
                      }`}
                    >
                      {ps === 'short' ? t('tac.passShort') : ps === 'direct' ? t('tac.passDirect') : t('tac.passMixed')}
                    </button>
                  ))}
                </div>
              </div>

              {/* 5. Team Width */}
              <div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400 mb-1.5">
                  {t('tac.teamWidth')}
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800">
                  {TEAM_WIDTHS.map((tw) => (
                    <button
                      key={tw}
                      type="button"
                      onClick={() => onUpdateTacticalSetup?.(venueMode, { teamWidth: tw })}
                      className={`min-h-[40px] px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                        (venueSetup.teamWidth ?? 'balanced') === tw
                          ? 'bg-orange-500 text-white shadow-xs'
                          : 'text-neutral-700 dark:text-neutral-300'
                      }`}
                    >
                      {tw === 'narrow' ? t('tac.widthNarrow') : tw === 'wide' ? t('tac.widthWide') : t('tac.widthBalanced')}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Tactical Familiarity & Training Intensity */}
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Dumbbell className="w-4 h-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
                <span>{t('tac.familiarityTitle')}</span>
              </div>
              <span className="font-mono-num text-sm font-bold text-orange-600 dark:text-orange-400 ltr-nums">
                {tactics.familiarity}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
              <div
                className="h-full w-full bg-orange-500 gpu-bar gpu-bar-dir"
                style={{ transform: `scaleX(${Math.max(0, Math.min(1, tactics.familiarity / 100))})` }}
              />
            </div>

            <div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400 mb-1.5">
                {t('tac.trainingIntensity')}
              </div>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800">
                {INTENSITIES.map((int) => (
                  <button
                    key={int}
                    type="button"
                    onClick={() => onSetTrainingIntensity?.(int)}
                    className={`min-h-[40px] text-xs font-semibold rounded-lg cursor-pointer ${
                      tactics.trainingIntensity === int
                        ? 'bg-orange-500 text-white'
                        : 'text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    {intensityLabel(int)}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1.5">
                {t('tac.intensityHint')}
              </p>
              <p className="text-[11px] font-medium text-orange-600 dark:text-orange-400 mt-1 ltr-nums">
                {t('room.xiPassingBonus', {
                  pct: `${xiEffects.passingCoordBonus >= 0 ? '+' : ''}${(xiEffects.passingCoordBonus * 100).toFixed(1)}`,
                })}
              </p>
            </div>

            <button
              type="button"
              disabled={tactics.lastTacticalTrainingMatchday >= matchday || tactics.familiarity >= 100}
              onClick={handleRunTraining}
              className="w-full h-11 rounded-xl bg-orange-500 hover:bg-orange-400 active:scale-[0.98] disabled:bg-neutral-200 dark:disabled:bg-neutral-800 disabled:text-neutral-400 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>
                {tactics.lastTacticalTrainingMatchday >= matchday
                  ? t('tac.sessionCompleted')
                  : t('tac.runSession')}
              </span>
            </button>
          </section>

          {/* Individual Player Instructions (Starting XI) */}
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Shield className="w-4 h-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
                <span>{t('tac.playerInstructions')}</span>
              </div>
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                {venueMode === 'home' ? t('match.home') : t('match.away')}
              </span>
            </div>
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
              {starters.map((p, idx) => {
                const slot = slots[idx];
                const curInst = venueSetup.instructions?.[idx] ?? 'balanced';
                return (
                  <div key={p.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">
                        <span className="font-mono-num text-orange-600 dark:text-orange-400 me-1.5">
                          {slot?.label}
                        </span>
                        {p.name}
                      </div>
                    </div>
                    <StyledSelect
                      aria-label={`${p.name} instruction`}
                      value={curInst}
                      onChange={(e) =>
                        onUpdateSlotInstruction?.(venueMode, idx, e.target.value as PlayerInstruction)
                      }
                      wrapperClassName="shrink-0 min-w-[130px]"
                      className="!h-[38px] !font-semibold"
                    >
                      {INSTRUCTIONS.map((inst) => (
                        <option key={inst} value={inst}>
                          {instructionLabel(inst)}
                        </option>
                      ))}
                    </StyledSelect>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: MEDICAL & FITNESS (SYSTEM 9) */}
      {subTab === 'medical' && (
        <div className="space-y-4">
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <HeartPulse className="w-4 h-4 text-rose-500" aria-hidden="true" />
                <span>{t('med.activeInjuries')}</span>
              </div>
              <span className="text-xs font-mono-num font-bold text-rose-600 dark:text-rose-400">
                {injuredPlayers.length}
              </span>
            </div>

            {injuredPlayers.length === 0 ? (
              <div className="p-6 text-center text-xs text-orange-600 dark:text-orange-400 font-medium">
                {t('med.cleanBill')}
              </div>
            ) : (
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                {injuredPlayers.map((p) => {
                  const inj = p.injury!;
                  const meta = getInjuryMeta(inj.type);
                  return (
                    <div key={p.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-sm truncate">{p.name}</div>
                          <div className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                            {lang === 'fa' ? meta.labelFa : meta.labelEn} ·{' '}
                            {t('med.matchesOut', { count: inj.matchesRemaining })}
                          </div>
                        </div>
                        <span className="text-[11px] font-mono-num text-amber-600 dark:text-amber-400 font-semibold shrink-0">
                          {t('med.reinjuryRisk', { pct: Math.round(inj.reinjuryRisk * 100) })}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'standard', label: t('med.rehabStandard') },
                            { id: 'physio-rehab', label: t('med.rehabPhysio') },
                            { id: 'rush-back', label: t('med.rehabRush') },
                          ] as const
                        ).map((plan) => (
                          <button
                            key={plan.id}
                            type="button"
                            onClick={() => handleRehabClick(p.id, plan.id)}
                            className={`min-h-[40px] px-2 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                              inj.rehabPlan === plan.id
                                ? 'border-orange-600 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300'
                                : 'border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/60'
                            }`}
                          >
                            {plan.label}
                          </button>
                        ))}
                      </div>

                      {onSupportInjuredPlayer && (
                        <button
                          type="button"
                          disabled={room.lastSupportedInjuredMatchday?.[p.id] === matchday}
                          onClick={() => {
                            const res = onSupportInjuredPlayer(p.id);
                            setNotice({
                              type: res.success && !res.error ? 'ok' : 'err',
                              text: lang === 'fa' ? res.messageFa : res.messageEn,
                            });
                          }}
                          className="w-full min-h-[38px] px-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 disabled:opacity-45 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
                        >
                          {room.lastSupportedInjuredMatchday?.[p.id] === matchday
                            ? t('room.supportSentThisWeek')
                            : t('room.sendTeammateSupport')}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Fatigue & Match Sharpness Monitor */}
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Activity className="w-4 h-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
                <span>{t('med.fitnessMonitor')}</span>
              </div>
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                {t('med.fatigueSharp')}
              </span>
            </div>
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
              {sortedByFatigue.slice(0, 12).map((p) => {
                const fatigue = Math.round(p.fatigue ?? 20);
                const sharpness = Math.round(p.sharpness ?? 80);
                return (
                  <div key={p.id} className="px-4 py-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold truncate">
                        {p.name}{' '}
                        <span className="text-neutral-400 font-normal">({p.role})</span>
                      </span>
                      <span className="font-mono-num text-[11px] shrink-0 ltr-nums">
                        <span
                          className={
                            fatigue >= 65
                              ? 'text-rose-600 dark:text-rose-400 font-bold'
                              : fatigue >= 45
                                ? 'text-amber-600 dark:text-amber-400 font-semibold'
                                : 'text-orange-600 dark:text-orange-400 font-semibold'
                          }
                        >
                          {t('med.fatigueVal', { pct: fatigue })}
                        </span>{' '}
                        · {t('med.sharpVal', { pct: sharpness })}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                      <div
                        className={`h-full w-full gpu-bar gpu-bar-dir ${
                          fatigue >= 65
                            ? 'bg-rose-500'
                            : fatigue >= 45
                              ? 'bg-amber-500'
                              : 'bg-orange-500'
                        }`}
                        style={{ transform: `scaleX(${Math.max(0.08, (100 - fatigue) / 100)})` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {allInjuryHistory.length > 0 && (
            <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
              <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 font-semibold text-sm">
                {t('med.injuryLog')}
              </div>
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80 text-xs">
                {allInjuryHistory.map((item, i) => (
                  <div key={i} className="px-4 py-2.5 flex items-center justify-between gap-2">
                    <span className="font-medium truncate">
                      {item.playerName} ·{' '}
                      {lang === 'fa'
                        ? getInjuryMeta(item.type).labelFa
                        : getInjuryMeta(item.type).labelEn}
                    </span>
                    <span className="font-mono-num text-neutral-500 dark:text-neutral-400 shrink-0">
                      S{item.season} MD{item.matchday} ({item.matchesMissed}M)
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 4: DRESSING ROOM & INTERACTIVE RELATIONSHIPS (SYSTEM 10) */}
      {subTab === 'dressing-room' && (
        <RelationshipsHub
          club={club}
          season={season}
          matchday={matchday}
          room={room}
          onSetCaptain={onSetCaptain}
          onTalkToPlayerInPair={onTalkToPlayerInPair}
          onArrangePairMeeting={onArrangePairMeeting}
          onOrganizeTeamBuilding={onOrganizeTeamBuilding}
          onAssignPairTraining={onAssignPairTraining}
          onRequestLeadershipIntervention={onRequestLeadershipIntervention}
          onResolveRelationshipEvent={onResolveRelationshipEvent}
        />
      )}

      <FormationPickerSheet
        open={activeSheet === 'formation'}
        currentFormation={club.formation}
        recommendedFormation={recommended.formation}
        onSelect={handleFormationChange}
        onClose={() => setActiveSheet(null)}
      />

      <HarmonyDetailsSheet
        open={activeSheet === 'harmony'}
        ratings={ratings}
        harmony={harmony}
        xiEffects={xiEffects}
        onOpenRelationships={() => setSubTab('dressing-room')}
        onClose={() => setActiveSheet(null)}
      />

      <AutomationSettingsSheet
        open={activeSheet === 'automation'}
        autoLineupEnabled={autoLineupEnabled}
        squadRotationEnabled={squadRotationEnabled}
        autoSubMinorInjuries={autoSubMinorInjuries}
        onUpdateAutomationPrefs={onUpdateAutomationPrefs}
        onClose={() => setActiveSheet(null)}
      />

      <UnavailableSquadSheet
        open={activeSheet === 'unavailable'}
        injured={unavailableBreakdown.injured}
        suspended={unavailableBreakdown.suspended}
        reserves={unavailableBreakdown.reserves}
        selectedIndex={selectedIndex}
        onSelectForSwap={handlePlayerTap}
        onOpenPlayerProfile={(player) => setProfilePlayer(player)}
        onClose={() => setActiveSheet(null)}
      />

      <PlayerProfileSheet
        player={profilePlayer}
        clubName={club.name}
        clubPrimaryColor={club.primaryColor}
        clubSecondaryColor={club.secondaryColor}
        isOwnClub
        onClose={() => setProfilePlayer(null)}
      />
    </div>
  );
});
