import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  Award,
  Crown,
  Dumbbell,
  HeartPulse,
  Shield,
  Sliders,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  autoPickLineup,
  FORMATION_LIST,
  FORMATIONS,
  getEffectivePlayerRating,
  getHarmonyEffectiveRating,
  getTeamLineRatings,
  isPlayerAvailableForSelection,
  recommendBestFormationForSquad,
  swapSquadPlayers,
} from '../engine/formations';
import { getClubHarmony, getPlayerChemistryInfo } from '../engine/harmony';
import {
  translateChemShort,
  translateHarmonyTier,
  translateMentality,
  translateMentalityHint,
} from '../engine/i18n';
import { buildDressingRoom, getInjuryMeta } from '../engine/injuriesAndMorale';
import { formatMoney } from '../engine/season';
import { ensureClubTactics, TACTICAL_STYLE_LIST } from '../engine/tacticsEngine';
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
  TeamWidthOption,
  TrainingIntensity,
} from '../engine/types';
import { useLanguage } from './LanguageContext';
import { NationalityBadge } from './NationalityBadge';
import { PlayerProfileSheet } from './PlayerProfileSheet';

type SquadSubTab = 'lineup' | 'tactics' | 'medical' | 'dressing-room';

interface TacticsViewProps {
  club: Club;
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
  matchday = 1,
  dressingRoom,
  onUpdateClub,
  onUpdateTacticalSetup,
  onUpdateSlotInstruction,
  onSetTrainingIntensity,
  onRunTacticalTraining,
  onSetRehabPlan,
  onSetCaptain,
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

  const slots = FORMATIONS[club.formation];
  const starters = useMemo(() => club.squad.slice(0, 11), [club.squad]);
  const bench = useMemo(() => club.squad.slice(11), [club.squad]);
  const ratings = useMemo(() => getTeamLineRatings(club), [club]);
  const harmony = useMemo(() => getClubHarmony(club), [club]);
  const tactics = useMemo(() => ensureClubTactics(club), [club]);
  const venueSetup = tactics[venueMode];
  const room = useMemo(() => dressingRoom ?? buildDressingRoom(club), [dressingRoom, club]);

  const injuredPlayers = useMemo(() => club.squad.filter((p) => Boolean(p.injury)), [club.squad]);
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

  const renderSquadRow = (player: Player, index: number) => {
    const isStarter = index < 11;
    const slot = isStarter ? slots[index] : null;
    const posEff = slot ? getEffectivePlayerRating(player, slot.position) : player.rating;
    const isSelected = selectedIndex === index;
    const outOfPos = slot ? posEff < player.rating : false;
    const chem = getPlayerChemistryInfo(player);
    const chemShort = translateChemShort(chem.months, chem.bonus, lang);
    const isCaptain = room.captainId === player.id;
    const fatigue = Math.round(player.fatigue ?? 20);

    return (
      <button
        key={player.id}
        type="button"
        onClick={() => handlePlayerTap(index)}
        aria-label={t('tactics.selectSwapAria', {
          name: player.name,
          slot: isStarter ? slot?.label ?? '' : t('tactics.bench'),
        })}
        className={`w-full min-h-[64px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-start transition-colors cursor-pointer perf-list-item ${
          isSelected
            ? 'bg-amber-50 dark:bg-amber-950/45'
            : 'active:bg-neutral-100 dark:active:bg-neutral-800/70'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`min-w-[52px] py-1.5 px-1.5 rounded-lg text-center font-mono-num text-[11px] font-semibold shrink-0 ${
              isSelected
                ? 'bg-amber-400 text-neutral-950'
                : isStarter
                  ? 'bg-orange-600/15 text-orange-700 dark:text-orange-300'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400'
            }`}
          >
            {isStarter ? slot?.label : t('tactics.subSlot', { num: index - 10 })}
          </span>
          <div className="min-w-0">
            <div className="font-semibold text-sm text-neutral-900 dark:text-neutral-100 truncate flex items-center gap-1.5">
              <span className="font-mono-num ltr-nums text-xs text-neutral-500 dark:text-neutral-400">
                #{player.shirtNumber}
              </span>
              <span className="truncate">{player.name}</span>
              {isCaptain && (
                <span
                  title={t('room.captain')}
                  className="px-1 py-0.2 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 font-mono-num text-[10px] font-bold shrink-0"
                >
                  C
                </span>
              )}
              {player.isAcademyGraduate && (
                <span className="px-1 py-0.2 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 text-[10px] font-semibold shrink-0">
                  YA
                </span>
              )}
            </div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5 flex items-center gap-1.5">
              <NationalityBadge nationality={player.nationality} compact />
              <span className="truncate">
                {player.role} · {t('setup.ageUnit', { age: player.age })} ·{' '}
                <span className="ltr-nums">{formatMoney(player.value)}</span> ·{' '}
                <span
                  className={
                    chem.bonus > 0
                      ? 'text-orange-600 dark:text-orange-400 font-medium'
                      : 'text-amber-600 dark:text-amber-400 font-medium'
                  }
                >
                  {chemShort}
                </span>
                {outOfPos ? ` · ${t('tactics.fit', { eff: posEff })}` : ''}
              </span>
            </div>
            {(player.injury || (player.suspendedMatches ?? 0) > 0 || fatigue >= 65) && (
              <div className="text-[11px] font-semibold mt-0.5 flex flex-wrap items-center gap-2">
                {player.injury && (
                  <span className="text-rose-600 dark:text-rose-400">
                    {lang === 'fa'
                      ? getInjuryMeta(player.injury.type).labelFa
                      : getInjuryMeta(player.injury.type).labelEn}{' '}
                    ({player.injury.matchesRemaining}M)
                  </span>
                )}
                {(player.suspendedMatches ?? 0) > 0 && (
                  <span className="text-rose-600 dark:text-rose-400">
                    {t('med.suspendedTag', { count: player.suspendedMatches ?? 1 })}
                  </span>
                )}
                {!player.injury && fatigue >= 65 && (
                  <span className="text-amber-600 dark:text-amber-400">
                    {t('med.tiredTag', { pct: fatigue })}
                  </span>
                )}
              </div>
            )}
            {player.retirementStatus && player.retirementStatus !== 'active' && (
              <div
                className={`text-[11px] font-semibold mt-0.5 truncate ${
                  player.retirementStatus === 'retiring_end_of_season'
                    ? 'text-rose-600 dark:text-rose-400'
                    : player.retirementStatus === 'one_more_season'
                      ? 'text-orange-600 dark:text-orange-400'
                      : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {player.retirementStatus === 'retiring_end_of_season'
                  ? t('retire.tagRetiring')
                  : player.retirementStatus === 'one_more_season'
                    ? t('retire.tagOneMore')
                    : t('retire.tagConsidering')}
              </div>
            )}
          </div>
        </div>

        <div className="text-end shrink-0 font-mono-num">
          <div
            className={`text-base font-bold leading-none ltr-nums ${
              outOfPos ? 'text-amber-600 dark:text-amber-400' : ''
            }`}
          >
            {player.rating}
            {chem.bonus > 0 && (
              <span className="text-[11px] font-semibold text-orange-600 dark:text-orange-400 ms-0.5">
                +{chem.bonus}
              </span>
            )}
          </div>
          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
            {t('dash.goalsShort', { g: player.goals })} · {t('dash.assistsShort', { a: player.assists })}
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-4">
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
            { id: 'dressing-room', label: t('squad.tabRoom') },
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
            className={`min-h-[40px] px-1 text-[11px] font-semibold rounded-lg whitespace-nowrap truncate transition-colors cursor-pointer ${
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
            className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* TAB 1: LINEUP & PITCH */}
      {subTab === 'lineup' && (
        <div className="space-y-4">
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3.5 space-y-3.5">
            <div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400 mb-1.5">
                {t('tactics.formation')}
              </div>
              <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800" dir="ltr">
                {FORMATION_LIST.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => handleFormationChange(f)}
                    className={`min-h-[44px] px-1 text-xs font-semibold font-mono-num rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      club.formation === f
                        ? 'bg-orange-500 text-white shadow-xs'
                        : 'text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400 mb-1.5">
                {t('tactics.mentality')}
              </div>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800">
                {MENTALITIES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleMentalityChange(m)}
                    title={translateMentalityHint(m, lang)}
                    className={`min-h-[44px] px-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      club.mentality === m
                        ? 'bg-orange-500 text-white shadow-xs'
                        : 'text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    {translateMentality(m, lang)}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-3 text-xs font-mono-num">
                <div>
                  <span className="text-neutral-500 dark:text-neutral-400">{t('tactics.ovr')}</span>{' '}
                  <span className="text-sm font-bold">{ratings.overall}</span>
                </div>
                <div>
                  <span className="text-neutral-500 dark:text-neutral-400">{t('tactics.att')}</span>{' '}
                  <span className="text-sm font-bold text-orange-600 dark:text-orange-400">
                    {ratings.attack}
                  </span>
                </div>
                <div>
                  <span className="text-neutral-500 dark:text-neutral-400">{t('tactics.mid')}</span>{' '}
                  <span className="text-sm font-bold">{ratings.midfield}</span>
                </div>
                <div>
                  <span className="text-neutral-500 dark:text-neutral-400">{t('tactics.def')}</span>{' '}
                  <span className="text-sm font-bold">{ratings.defense}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAutoPick}
                className="min-h-[44px] px-3.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 active:scale-[0.98] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-transform cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" aria-hidden="true" />
                <span>{t('tactics.bestXI')}</span>
              </button>
            </div>

            <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <Users className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" aria-hidden="true" />
                  <span>{t('tactics.teamHarmony')}</span>
                </div>
                <span className="font-mono-num text-xs font-bold text-orange-600 dark:text-orange-400">
                  {t('tactics.harmonyScore', {
                    score: harmony.harmonyScore,
                    tier: translateHarmonyTier(harmony.tierLabel, lang),
                    bonus: harmony.avgBonus.toFixed(1),
                  })}
                </span>
              </div>
              <div className="h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                <div
                  className="h-full w-full bg-orange-500 gpu-bar gpu-bar-dir"
                  style={{ transform: `scaleX(${Math.max(0, Math.min(1, harmony.harmonyScore / 100))})` }}
                />
              </div>
            </div>

            {unavailableStarterCount > 0 && (
              <div className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800 flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-rose-700 dark:text-rose-300 inline-flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t('tactics.unavailableAlert', { count: unavailableStarterCount })}</span>
                </span>
                <button
                  type="button"
                  onClick={handleAutoPick}
                  className="min-h-[32px] px-2.5 rounded-lg bg-rose-600 text-white text-[11px] font-semibold shrink-0 cursor-pointer"
                >
                  {t('tactics.bestXI')}
                </button>
              </div>
            )}

            {recommended.formation !== club.formation && (
              <div className="px-3 py-2 rounded-xl bg-orange-50 dark:bg-orange-950/35 border border-orange-200 dark:border-orange-800 flex items-center justify-between gap-2 text-xs">
                <span className="text-orange-900 dark:text-orange-200 font-medium leading-snug">
                  {t('tactics.recommendedFormation', {
                    best: recommended.formation,
                    current: club.formation,
                  })}
                </span>
                <button
                  type="button"
                  onClick={() => handleFormationChange(recommended.formation)}
                  className="min-h-[34px] px-2.5 rounded-lg bg-orange-500 text-white text-[11px] font-semibold shrink-0 cursor-pointer"
                >
                  {t('tactics.switchFormationBtn', { formation: recommended.formation })}
                </button>
              </div>
            )}

            {onUpdateAutomationPrefs && (
              <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 space-y-2">
                <div className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                  {t('tactics.automationTitle')}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      {
                        key: 'autoLineupEnabled' as const,
                        label: t('tactics.autoLineupToggle'),
                        active: autoLineupEnabled,
                      },
                      {
                        key: 'squadRotationEnabled' as const,
                        label: t('tactics.rotationToggle'),
                        active: squadRotationEnabled,
                      },
                      {
                        key: 'autoSubMinorInjuries' as const,
                        label: t('tactics.autoSubMinorToggle'),
                        active: autoSubMinorInjuries,
                      },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => onUpdateAutomationPrefs({ [item.key]: !item.active })}
                      className={`min-h-[40px] px-2 py-1.5 rounded-xl border text-[11px] font-semibold leading-tight transition-colors cursor-pointer ${
                        item.active
                          ? 'border-orange-500 bg-orange-500 text-white'
                          : 'border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {selectedPlayer && (
            <div
              role="status"
              className="min-h-[48px] rounded-2xl bg-amber-400 text-neutral-950 px-3.5 py-2 shadow-sm flex items-center justify-between gap-2 border border-amber-300"
            >
              <div className="flex items-center gap-2 min-w-0 text-xs">
                <ArrowLeftRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate font-medium">
                  {t('tactics.swapLabel')} <strong>{selectedPlayer.name}</strong> ({selectedPlayer.rating})
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setProfilePlayer(selectedPlayer)}
                  className="min-h-[40px] px-2.5 rounded-xl bg-neutral-950 text-white font-semibold text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <Award className="w-3.5 h-3.5 text-orange-400" aria-hidden="true" />
                  <span>{t('plAch.profileBtn')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIndex(null)}
                  aria-label={t('tactics.cancelSwap')}
                  className="min-h-[40px] px-2.5 rounded-xl bg-neutral-950/15 font-semibold text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('tactics.cancel')}</span>
                </button>
              </div>
            </div>
          )}

          {/* Interactive Pitch */}
          <section
            className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3.5"
            aria-label={t('tactics.pitchAria')}
          >
            <div className="flex items-center justify-between mb-2.5 px-0.5">
              <h2 className="font-semibold text-sm">
                {t('tactics.startingXITitle', { formation: club.formation })}
              </h2>
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                {selectedPlayer ? t('tactics.tapTarget') : t('tactics.tapAny')}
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
                <rect x="16" y="16" width="368" height="468" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
                <line x1="16" y1="250" x2="384" y2="250" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
                <circle cx="200" cy="250" r="46" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
                <circle cx="200" cy="250" r="3.5" fill="#f97316" />
                <rect x="105" y="16" width="190" height="72" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
                <rect x="150" y="16" width="100" height="26" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
                <rect x="105" y="412" width="190" height="72" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
                <rect x="150" y="458" width="100" height="26" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
              </svg>

              {slots.map((slot, idx) => {
                const player = starters[idx];
                if (!player) return null;
                const isSelected = selectedIndex === idx;
                const posEff = getEffectivePlayerRating(player, slot.position);
                const eff = getHarmonyEffectiveRating(player, slot.position);
                const outOfPos = posEff < player.rating;
                const isUnavailable = Boolean(player.injury) || (player.suspendedMatches ?? 0) > 0;
                const parts = player.name.split(' ');
                const surname =
                  parts.length >= 2 &&
                  ['de', 'van', 'ter', 'di', 'da', 'el', 'al'].includes(parts[parts.length - 2].toLowerCase())
                    ? `${parts[parts.length - 2]} ${parts[parts.length - 1]}`
                    : parts[parts.length - 1];

                return (
                  <button
                    key={`${slot.label}-${idx}`}
                    type="button"
                    onClick={() => handlePlayerTap(idx)}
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
                          ? 'bg-orange-500 text-white border-white ring-4 ring-orange-500/45'
                          : isUnavailable
                            ? 'bg-rose-950/90 text-rose-200 border-rose-400'
                            : outOfPos
                              ? 'bg-amber-950/90 text-amber-200 border-amber-400'
                              : 'bg-neutral-900/95 text-white border-white/80'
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
                          ? 'bg-orange-500 text-white'
                          : 'bg-neutral-950/90 text-white border border-neutral-800'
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
            className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden"
            aria-label={t('tactics.startingXICount')}
          >
            <div className="px-4 py-2.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2 bg-neutral-50/70 dark:bg-neutral-800/30 min-h-[48px]">
              <h2 className="font-semibold text-sm">{t('tactics.startingXICount')}</h2>
              {selectedPlayer ? (
                <button
                  type="button"
                  onClick={() => setSelectedIndex(null)}
                  className="min-h-[36px] px-2.5 rounded-lg bg-orange-500 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('tactics.cancelPlayer', { name: selectedPlayer.name.split(' ').pop() ?? '' })}</span>
                </button>
              ) : (
                <span className="text-xs text-neutral-500 dark:text-neutral-400">{t('tactics.tapToSwap')}</span>
              )}
            </div>
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
              {starters.map((player, index) => renderSquadRow(player, index))}
            </div>

            <div className="px-4 py-2.5 border-y border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2 bg-neutral-50/70 dark:bg-neutral-800/30 min-h-[48px]">
              <h2 className="font-semibold text-sm">
                {t('tactics.benchCount', { count: bench.length })}
              </h2>
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                {t('tactics.totalCount', { count: club.squad.length })}
              </span>
            </div>
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
              {bench.map((player, i) => renderSquadRow(player, i + 11))}
            </div>
          </section>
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
                    <select
                      aria-label={`${p.name} instruction`}
                      value={curInst}
                      onChange={(e) =>
                        onUpdateSlotInstruction?.(venueMode, idx, e.target.value as PlayerInstruction)
                      }
                      className="min-h-[38px] px-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-semibold cursor-pointer shrink-0"
                    >
                      {INSTRUCTIONS.map((inst) => (
                        <option key={inst} value={inst}>
                          {instructionLabel(inst)}
                        </option>
                      ))}
                    </select>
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

      {/* TAB 4: DRESSING ROOM & RELATIONSHIPS (SYSTEM 10) */}
      {subTab === 'dressing-room' && (
        <div className="space-y-4">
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
                    ? 'bg-orange-500'
                    : room.atmosphereScore >= 48
                      ? 'bg-amber-500'
                      : 'bg-rose-600'
                }`}
                style={{ transform: `scaleX(${Math.max(0, Math.min(1, room.atmosphereScore / 100))})` }}
              />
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

          {/* Squad Relationships (Mentorships, Friendships, Conflicts) */}
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <div className="font-semibold text-sm">{t('room.relationshipsTitle')}</div>
              <span className="text-xs font-mono-num text-neutral-500 dark:text-neutral-400">
                {room.relationships.length}
              </span>
            </div>

            {room.relationships.length === 0 ? (
              <div className="p-5 text-center text-xs text-neutral-500 dark:text-neutral-400">
                {t('room.noRelations')}
              </div>
            ) : (
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                {room.relationships.map((rel) => {
                  const badgeClass =
                    rel.kind === 'mentorship'
                      ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                      : rel.kind === 'friendship'
                        ? 'bg-orange-500/15 text-orange-700 dark:text-orange-300'
                        : 'bg-rose-500/15 text-rose-700 dark:text-rose-300';
                  const kindLabel =
                    rel.kind === 'mentorship'
                      ? t('room.kindMentorship')
                      : rel.kind === 'friendship'
                        ? t('room.kindFriendship')
                        : t('room.kindConflict');

                  return (
                    <div key={rel.id} className="p-3.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-semibold text-xs truncate">
                          {rel.playerAName} &amp; {rel.playerBName}
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 inline-flex items-center gap-1 ${badgeClass}`}
                        >
                          {rel.kind === 'conflict' && (
                            <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                          )}
                          {kindLabel}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-snug">
                        {lang === 'fa' ? rel.noteFa : rel.note}
                      </p>
                    </div>
                  );
                })}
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
});
