import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Compass,
  Crosshair,
  Flame,
  Gauge,
  Pause,
  Play,
  Scale,
  Shield,
  SkipForward,
  Zap,
} from 'lucide-react';
import { stadiumAudio } from '../engine/audioEngine';
import { buildBroadcastCommentaryLine } from '../engine/commentary';
import {
  DEFAULT_MATCH_SPEED_SETTINGS,
  formatMatchSpeedMultiplier,
  getAdaptiveTickDelayMs,
  getNextMatchSpeedMultiplier,
  MATCH_SPEED_OPTIONS,
  normalizeMatchSpeedMultiplier,
} from '../engine/commentarySync';
import { translateAtmosphereLabel } from '../engine/i18n';
import {
  createLiveMatch,
  simulateRemainingMatch,
  stepLiveMatchMinute,
  type MatchSimContext,
} from '../engine/matchSim';
import { loadMatchSpeedSettings, saveMatchSpeedSettings } from '../engine/storage';
import { getRefereeStyleMeta } from '../engine/referees';
import {
  deriveAudioCuesForEvent,
  getMatchAtmosphereProfile,
  type CrowdReactionType,
} from '../engine/stadiumAudioLogic';
import {
  applyLiveTacticToClub,
  deriveInitialLiveTactic,
  getLiveTacticMeta,
  LIVE_MATCH_TACTICS,
  selectAiAdaptedStyle,
} from '../engine/tacticsEngine';
import type {
  AudioSettings,
  Club,
  Fixture,
  LiveMatchState,
  LiveMatchTacticId,
  MatchSpeedMultiplier,
  RivalryRecord,
  StandingsRow,
} from '../engine/types';
import { ClubCrest } from './ClubCrest';
import { useLanguage } from './LanguageContext';

interface LiveMatchViewProps {
  fixture: Fixture;
  homeClub: Club;
  awayClub: Club;
  userClubId: string;
  standings?: StandingsRow[];
  rivalry?: RivalryRecord | null;
  homeChemistryBoost?: number;
  awayChemistryBoost?: number;
  autoSubMinorInjuries?: boolean;
  audioSettings: AudioSettings;
  onFinishMatchday: (result: LiveMatchState) => void;
}

interface CrowdMoodState {
  statusMoodText: string;
  crowdEnergy: number;
  crowdReaction: CrowdReactionType;
}

const TACTIC_ICONS: Record<LiveMatchTacticId, React.FC<{ className?: string }>> = {
  attacking: Flame,
  defensive: Shield,
  balanced: Scale,
  counter: Zap,
  'high-press': Crosshair,
  possession: Compass,
};

export const LiveMatchView: React.FC<LiveMatchViewProps> = ({
  fixture,
  homeClub,
  awayClub,
  userClubId,
  standings = [],
  rivalry = null,
  homeChemistryBoost = 0,
  awayChemistryBoost = 0,
  autoSubMinorInjuries = false,
  audioSettings,
  onFinishMatchday,
}) => {
  const { lang, t } = useLanguage();
  const userIsHome = homeClub.id === userClubId;
  const userInitialClub = userIsHome ? homeClub : awayClub;
  const aiClub = userIsHome ? awayClub : homeClub;

  const [liveTacticId, setLiveTacticId] = useState<LiveMatchTacticId>(() =>
    deriveInitialLiveTactic(userInitialClub, userIsHome)
  );
  const [aiReactionNote, setAiReactionNote] = useState<string | null>(null);
  const [autoSubMinor, setAutoSubMinor] = useState<boolean>(autoSubMinorInjuries);

  const activeTacticMeta = useMemo(() => getLiveTacticMeta(liveTacticId), [liveTacticId]);

  const effectiveHomeClub = useMemo(
    () => (userIsHome ? applyLiveTacticToClub(homeClub, true, liveTacticId) : homeClub),
    [homeClub, userIsHome, liveTacticId]
  );
  const effectiveAwayClub = useMemo(
    () => (!userIsHome ? applyLiveTacticToClub(awayClub, false, liveTacticId) : awayClub),
    [awayClub, userIsHome, liveTacticId]
  );

  const simContext: MatchSimContext = useMemo(
    () => ({
      userClubId,
      rivalry,
      homeChemistryBoost,
      awayChemistryBoost,
      autoSubMinorInjuries: autoSubMinor,
    }),
    [userClubId, rivalry, homeChemistryBoost, awayChemistryBoost, autoSubMinor]
  );

  const [match, setMatch] = useState<LiveMatchState>(() =>
    createLiveMatch(fixture, effectiveHomeClub, effectiveAwayClub, simContext)
  );
  const [playing, setPlaying] = useState<boolean>(true);
  const [speedMultiplier, setSpeedMultiplier] = useState<MatchSpeedMultiplier>(() =>
    normalizeMatchSpeedMultiplier(loadMatchSpeedSettings().multiplier)
  );

  const atmosphereProfile = useMemo(
    () =>
      getMatchAtmosphereProfile(
        homeClub,
        awayClub,
        userClubId,
        standings,
        fixture.matchday,
        18
      ),
    [homeClub, awayClub, userClubId, standings, fixture.matchday]
  );

  const [crowdMood, setCrowdMood] = useState<CrowdMoodState>(() => ({
    statusMoodText:
      atmosphereProfile.userVenue === 'away'
        ? t('match.initialMoodAway', { stadium: homeClub.stadium })
        : t('match.initialMoodHome', { stadium: homeClub.stadium }),
    crowdEnergy: Math.min(1, atmosphereProfile.intensityBase + (rivalry ? 0.12 : 0)),
    crowdReaction: 'steady',
  }));

  const feedTopRef = useRef<HTMLDivElement | null>(null);
  const lastProcessedCountRef = useRef<number>(0);
  const skipTriggeredRef = useRef<boolean>(false);

  // Start continuous stadium crowd bed + non-repetitive terrace chants during live match
  useEffect(() => {
    stadiumAudio.startMatchBed(atmosphereProfile, audioSettings);
    return () => {
      stadiumAudio.stopMatchBed();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    fixture.id,
    atmosphereProfile.chantStyle,
    atmosphereProfile.intensityBase,
    atmosphereProfile.isDerby,
    atmosphereProfile.isDecider,
    atmosphereProfile.userVenue,
  ]);

  useEffect(() => {
    stadiumAudio.updateSettings(audioSettings);
  }, [audioSettings]);

  // Minute-by-minute simulation paced naturally for match action and stadium reactions
  useEffect(() => {
    if (!playing || match.finished) return;

    const latestEvent = match.events[match.events.length - 1];
    const latestEventOnCurrentMin =
      latestEvent && latestEvent.minute === Math.max(1, match.minute) ? latestEvent : undefined;

    const delayMs = getAdaptiveTickDelayMs({
      speedSettings: {
        ...DEFAULT_MATCH_SPEED_SETTINGS,
        preset: 'normal',
        multiplier: speedMultiplier,
      },
      latestEventType: latestEventOnCurrentMin?.type,
      isCommentaryActive: false,
      estimatedRemainingSpeechMs: 0,
      queuedCommentaryCount: 0,
      audioMutedOrSilent: true,
    });

    const timer = window.setTimeout(() => {
      setMatch((prev) => {
        if (prev.finished) return prev;
        return stepLiveMatchMinute(prev, effectiveHomeClub, effectiveAwayClub, Math.random, simContext);
      });
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [
    playing,
    speedMultiplier,
    match.minute,
    match.events.length,
    match.finished,
    effectiveHomeClub,
    effectiveAwayClub,
    simContext,
  ]);

  // Process newly emitted match events for crowd mood & realistic stadium audio cues
  useEffect(() => {
    const prevCount = lastProcessedCountRef.current;
    if (match.events.length <= prevCount) return;

    const newEvents = match.events.slice(prevCount);
    lastProcessedCountRef.current = match.events.length;

    if (skipTriggeredRef.current) {
      skipTriggeredRef.current = false;
      const ftEvent = newEvents[newEvents.length - 1];
      if (ftEvent) {
        const plan = deriveAudioCuesForEvent(
          ftEvent,
          match,
          effectiveHomeClub,
          effectiveAwayClub,
          atmosphereProfile,
          lang
        );
        setCrowdMood({
          statusMoodText: plan.statusMoodText,
          crowdEnergy: plan.crowdEnergy,
          crowdReaction: plan.crowdReaction,
        });
        stadiumAudio.playEventPlan(plan);
      }
    } else {
      for (const ev of newEvents) {
        const plan = deriveAudioCuesForEvent(
          ev,
          match,
          effectiveHomeClub,
          effectiveAwayClub,
          atmosphereProfile,
          lang
        );
        setCrowdMood({
          statusMoodText: plan.statusMoodText,
          crowdEnergy: plan.crowdEnergy,
          crowdReaction: plan.crowdReaction,
        });
        stadiumAudio.playEventPlan(plan);
      }
    }
  }, [match, effectiveHomeClub, effectiveAwayClub, atmosphereProfile, lang]);

  // Fade ambient bed smoothly shortly after full-time
  useEffect(() => {
    if (!match.finished) return;
    const timeout = window.setTimeout(() => {
      stadiumAudio.stopMatchBed();
    }, 2400);
    return () => window.clearTimeout(timeout);
  }, [match.finished]);

  useEffect(() => {
    feedTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [match.events.length]);

  const handleSkip = () => {
    skipTriggeredRef.current = true;
    setPlaying(false);
    setMatch((prev) =>
      simulateRemainingMatch(prev, effectiveHomeClub, effectiveAwayClub, Math.random, simContext)
    );
  };

  const handleSelectSpeed = (next: MatchSpeedMultiplier) => {
    const normalized = normalizeMatchSpeedMultiplier(next);
    setSpeedMultiplier(normalized);
    saveMatchSpeedSettings({
      ...DEFAULT_MATCH_SPEED_SETTINGS,
      preset: 'normal',
      multiplier: normalized,
    });
  };

  const handleToggleSpeed = () => {
    handleSelectSpeed(getNextMatchSpeedMultiplier(speedMultiplier));
  };

  const handleToggleAutoSubMinor = () => {
    setAutoSubMinor((prev) => {
      const next = !prev;
      setMatch((m) => ({ ...m, autoSubMinorInjuries: next }));
      return next;
    });
  };

  const handleSelectLiveTactic = (nextId: LiveMatchTacticId) => {
    if (match.finished) return;
    setLiveTacticId(nextId);
    const meta = getLiveTacticMeta(nextId);
    const aiAdapt = selectAiAdaptedStyle(aiClub, meta.mappedStyle, !userIsHome);
    setAiReactionNote(aiAdapt.adapted ? aiAdapt.note : null);
    setMatch((prev) => ({
      ...prev,
      homeTacticalStyle: userIsHome ? meta.mappedStyle : aiAdapt.style,
      awayTacticalStyle: !userIsHome ? meta.mappedStyle : aiAdapt.style,
      aiAdaptationNote: aiAdapt.adapted ? aiAdapt.note : prev.aiAdaptationNote,
    }));
  };

  const activeSpeedMeta =
    MATCH_SPEED_OPTIONS.find((opt) => opt.value === speedMultiplier) ?? MATCH_SPEED_OPTIONS[2];
  const userSubsUsed = userIsHome ? (match.homeSubsUsed ?? 0) : (match.awaySubsUsed ?? 0);
  const maxSubs = match.maxSubs ?? 5;
  const recentAlerts = (match.matchAlerts ?? []).slice(-3).reverse();

  const awayPossession = 100 - match.homePossession;
  const displayedEvents = [...match.events].reverse();
  const homeGoalEvents = match.events.filter(
    (e) => e.type === 'goal' && e.teamId === homeClub.id && e.playerName
  );
  const awayGoalEvents = match.events.filter(
    (e) => e.type === 'goal' && e.teamId === awayClub.id && e.playerName
  );
  const ActiveTacticIcon = TACTIC_ICONS[liveTacticId];

  const refSummaryLabel = (key: 'excellent' | 'solid' | 'mixed' | 'controversial'): string => {
    if (key === 'excellent') return t('ref.summaryExcellent');
    if (key === 'solid') return t('ref.summarySolid');
    if (key === 'mixed') return t('ref.summaryMixed');
    return t('ref.summaryControversial');
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Live Scorebug */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4">
        <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 mb-3 gap-2">
          <span className="truncate">
            {t('match.mdVenue', { md: fixture.matchday, stadium: homeClub.stadium })}
          </span>
          <span className="font-mono-num font-bold text-orange-600 dark:text-orange-400 shrink-0 ltr-nums">
            {match.finished ? t('match.fullTime') : `${match.minute}'`}
          </span>
        </div>

        {/* Derby & Referee Info Strip */}
        {(rivalry || match.referee) && (
          <div className="mb-3 px-3 py-1.5 rounded-xl bg-neutral-100/90 dark:bg-neutral-800/75 flex items-center justify-between gap-2 text-[11px]">
            {rivalry ? (
              <span className="inline-flex items-center gap-1 font-bold text-orange-600 dark:text-orange-400 truncate">
                <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{lang === 'fa' ? rivalry.nameFa : rivalry.name}</span>
              </span>
            ) : (
              <span />
            )}
            {match.referee && (
              <span className="inline-flex items-center gap-1 text-neutral-600 dark:text-neutral-300 shrink-0">
                <Scale className="w-3 h-3 text-neutral-400" aria-hidden="true" />
                <span className="font-medium">{match.referee.name}</span>
                <span className="text-neutral-400">·</span>
                <span className="font-semibold text-orange-600 dark:text-orange-400">
                  {lang === 'fa'
                    ? getRefereeStyleMeta(match.referee.style).labelFa
                    : getRefereeStyleMeta(match.referee.style).labelEn}
                </span>
              </span>
            )}
          </div>
        )}

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3" dir="ltr">
          {/* Home */}
          <div className="flex flex-col items-center text-center min-w-0">
            <ClubCrest
              shortName={homeClub.shortName}
              primaryColor={homeClub.primaryColor}
              secondaryColor={homeClub.secondaryColor}
              size="md"
            />
            <span className="font-display text-base font-bold mt-1.5 truncate max-w-full">
              {homeClub.name}
            </span>
            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {homeClub.id === userClubId ? t('match.youHome') : t('match.home')} ·{' '}
              {match.homeEffectiveFormation ?? homeClub.formation}
            </span>
          </div>

          {/* Score */}
          <div className="flex flex-col items-center">
            <div className="px-4 py-2 rounded-2xl bg-neutral-100 dark:bg-neutral-800/90 border border-neutral-200 dark:border-neutral-700 font-mono-num text-3xl font-extrabold tracking-tight flex items-center gap-2.5 text-neutral-900 dark:text-white">
              <span>{match.homeGoals}</span>
              <span className="text-neutral-400">-</span>
              <span>{match.awayGoals}</span>
            </div>
            <div className="w-full h-1.5 bg-neutral-200 dark:bg-neutral-800 rounded-full mt-2 overflow-hidden">
              <div
                className="h-full bg-orange-500 transition-all duration-150"
                style={{ width: `${Math.min(100, (match.minute / 90) * 100)}%` }}
              />
            </div>
          </div>

          {/* Away */}
          <div className="flex flex-col items-center text-center min-w-0">
            <ClubCrest
              shortName={awayClub.shortName}
              primaryColor={awayClub.primaryColor}
              secondaryColor={awayClub.secondaryColor}
              size="md"
            />
            <span className="font-display text-base font-bold mt-1.5 truncate max-w-full">
              {awayClub.name}
            </span>
            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {awayClub.id === userClubId ? t('match.youAway') : t('match.away')} ·{' '}
              {match.awayEffectiveFormation ?? awayClub.formation}
            </span>
          </div>
        </div>

        {/* Substitutions & Active Speed Summary Bar */}
        <div className="mt-3 pt-2.5 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-mono-num font-semibold text-neutral-600 dark:text-neutral-300">
            <ArrowLeftRight className="w-3.5 h-3.5 text-orange-500" aria-hidden="true" />
            <span>{t('match.subsRemaining', { used: userSubsUsed, max: maxSubs })}</span>
          </span>
          <span className="font-mono-num font-bold text-orange-600 dark:text-orange-400 ltr-nums">
            {t('match.speedPresetLabel', {
              speed: activeSpeedMeta.shortLabel,
              label: lang === 'fa' ? activeSpeedMeta.labelFa : activeSpeedMeta.labelEn,
            })}
          </span>
        </div>

        {/* Scorers strip */}
        {(homeGoalEvents.length > 0 || awayGoalEvents.length > 0) && (
          <div
            className="grid grid-cols-2 gap-3 mt-3 pt-3 border-t border-neutral-100 dark:border-neutral-800 text-[11px] text-neutral-600 dark:text-neutral-300"
            dir="ltr"
          >
            <div className="text-right space-y-0.5 min-w-0">
              {homeGoalEvents.map((g, i) => (
                <div key={i} className="truncate">
                  {g.playerName}{' '}
                  <span className="font-mono-num text-orange-600 dark:text-orange-400">
                    {g.minute}&apos;
                  </span>
                </div>
              ))}
            </div>
            <div className="text-left space-y-0.5 min-w-0">
              {awayGoalEvents.map((g, i) => (
                <div key={i} className="truncate">
                  {g.playerName}{' '}
                  <span className="font-mono-num text-orange-600 dark:text-orange-400">
                    {g.minute}&apos;
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Dynamic Stadium Atmosphere Status (clean — audio controls live in Club Settings) */}
        <div className="mt-3.5 pt-3 border-t border-neutral-100 dark:border-neutral-800 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
            <span className="text-orange-600 dark:text-orange-400 truncate">
              {translateAtmosphereLabel(atmosphereProfile.atmosphereLabel, lang)}
            </span>
            <span className="font-mono-num text-neutral-500 dark:text-neutral-400 shrink-0">
              {t('match.noisePct', { pct: Math.round(crowdMood.crowdEnergy * 100) })}
            </span>
          </div>

          <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-snug">
            {crowdMood.statusMoodText}
          </p>

          <div className="h-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                crowdMood.crowdReaction === 'home-boo' ||
                crowdMood.crowdReaction === 'home-defeat-boo'
                  ? 'bg-amber-500'
                  : crowdMood.crowdReaction === 'quiet-shock'
                    ? 'bg-neutral-400'
                    : 'bg-orange-500'
              }`}
              style={{ width: `${Math.max(12, Math.round(crowdMood.crowdEnergy * 100))}%` }}
            />
          </div>
        </div>
      </section>

      {/* Match Speed Selector & Sideline Controls */}
      {!match.finished && (
        <section
          className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3.5 space-y-2.5"
          aria-label={t('match.speedLabel')}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900 dark:text-white">
              <Gauge className="w-4 h-4 text-orange-500" aria-hidden="true" />
              <span>{t('match.speedLabel')}</span>
            </div>
            <button
              type="button"
              onClick={handleToggleAutoSubMinor}
              aria-pressed={autoSubMinor}
              className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                autoSubMinor
                  ? 'border-orange-500 bg-orange-500/15 text-orange-700 dark:text-orange-300'
                  : 'border-neutral-200 dark:border-neutral-700 text-neutral-500 dark:text-neutral-400'
              }`}
            >
              {t('match.autoSubMinorToggle')}: {autoSubMinor ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5" dir="ltr">
            {MATCH_SPEED_OPTIONS.map((opt) => {
              const active = speedMultiplier === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleSelectSpeed(opt.value)}
                  aria-pressed={active}
                  title={lang === 'fa' ? opt.labelFa : opt.labelEn}
                  className={`min-h-[42px] px-1.5 py-1 rounded-xl border font-mono-num text-xs font-bold flex flex-col items-center justify-center transition-all active:scale-[0.97] cursor-pointer ${
                    active
                      ? 'border-orange-500 bg-orange-500 text-white shadow-xs'
                      : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/70 text-neutral-700 dark:text-neutral-200 hover:border-orange-500/40'
                  }`}
                >
                  <span>{opt.shortLabel}</span>
                  <span className="text-[9px] font-sans font-medium opacity-85 truncate max-w-full">
                    {lang === 'fa' ? opt.labelFa : opt.labelEn}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Sideline Substitution & Injury Alerts */}
      {recentAlerts.length > 0 && (
        <section
          className="border border-amber-300/70 dark:border-amber-800/70 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 p-3 space-y-1.5"
          aria-label={t('match.matchAlertsTitle')}
        >
          <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
            {t('match.matchAlertsTitle')}
          </div>
          {recentAlerts.map((alert) => (
            <div
              key={alert.id}
              className="text-xs text-neutral-800 dark:text-neutral-200 flex items-start gap-2"
            >
              <span className="font-mono-num font-bold text-orange-600 dark:text-orange-400 shrink-0 ltr-nums">
                {alert.minute}&apos;
              </span>
              <span className="leading-snug">{lang === 'fa' ? alert.textFa : alert.text}</span>
            </div>
          ))}
        </section>
      )}

      {/* Live Tactical Control Panel */}
      {!match.finished && (
        <section
          className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3.5 space-y-3"
          aria-label={t('match.tacticsControlTitle')}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-semibold text-neutral-900 dark:text-white truncate">
                {t('match.tacticsControlTitle')}
              </span>
            </div>
            {/* Compact Active Tactical Indicator */}
            <div
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-orange-600 dark:text-orange-400 shrink-0 whitespace-nowrap"
              data-testid="active-live-tactic"
            >
              <ActiveTacticIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {lang === 'fa' ? activeTacticMeta.labelFa : activeTacticMeta.labelEn}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {LIVE_MATCH_TACTICS.map((item) => {
              const Icon = TACTIC_ICONS[item.id];
              const active = liveTacticId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectLiveTactic(item.id)}
                  aria-pressed={active}
                  className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.97] whitespace-nowrap cursor-pointer ${
                    active
                      ? 'border-orange-500 bg-orange-500 text-white shadow-xs'
                      : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/70 text-neutral-700 dark:text-neutral-200 hover:border-orange-500/40'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {lang === 'fa' ? item.labelFa : item.labelEn}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
            <span className="truncate">
              {lang === 'fa' ? activeTacticMeta.shortDescFa : activeTacticMeta.shortDescEn}
            </span>
          </div>

          {aiReactionNote && (
            <p className="text-[11px] text-orange-600 dark:text-orange-400 font-medium leading-snug pt-1 border-t border-neutral-100 dark:border-neutral-800">
              {aiReactionNote}
            </p>
          )}
        </section>
      )}

      {/* Post-Match Referee Evaluation Card */}
      {match.finished && match.refereeReport && (
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-sm">
              <Scale className="w-4 h-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
              <span>{t('ref.reportTitle')}</span>
            </div>
            <span className="font-mono-num text-sm font-extrabold text-orange-600 dark:text-orange-400 ltr-nums">
              {match.refereeReport.rating.toFixed(1)}/10
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-300">
            <span>
              {match.refereeReport.refereeName} ·{' '}
              {lang === 'fa'
                ? getRefereeStyleMeta(match.refereeReport.refereeStyle).labelFa
                : getRefereeStyleMeta(match.refereeReport.refereeStyle).labelEn}
            </span>
            <span className="font-semibold">
              {refSummaryLabel(match.refereeReport.summaryKey)}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5 text-center font-mono-num text-xs">
            <div className="py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/35">
              <div className="font-bold text-amber-600 dark:text-amber-400">
                {match.refereeReport.yellowCards}
              </div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400">{t('ref.yellows')}</div>
            </div>
            <div className="py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/35">
              <div className="font-bold text-rose-600 dark:text-rose-400">
                {match.refereeReport.redCards}
              </div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400">{t('ref.reds')}</div>
            </div>
            <div className="py-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800/70">
              <div className="font-bold">{match.refereeReport.penaltiesAwarded}</div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400">{t('ref.pens')}</div>
            </div>
            <div className="py-1.5 rounded-lg bg-orange-50 dark:bg-orange-950/35">
              <div className="font-bold text-orange-600 dark:text-orange-400 ltr-nums">
                {match.refereeReport.varChecks}/{match.refereeReport.varOverturns}
              </div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400">{t('ref.var')}</div>
            </div>
          </div>
        </section>
      )}

      {/* Match Statistics */}
      <section
        className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3.5"
        aria-label={t('match.statsAria')}
      >
        <h3 className="font-semibold text-sm">{t('match.statsTitle')}</h3>
        <StatRow
          label={t('match.possession')}
          homeVal={`${match.homePossession}%`}
          awayVal={`${awayPossession}%`}
          homePct={match.homePossession}
        />
        <StatRow
          label={t('match.totalShots')}
          homeVal={String(match.homeShots)}
          awayVal={String(match.awayShots)}
          homePct={
            match.homeShots + match.awayShots === 0
              ? 50
              : Math.round((match.homeShots / (match.homeShots + match.awayShots)) * 100)
          }
        />
        <StatRow
          label={t('match.shotsOnTarget')}
          homeVal={String(match.homeOnTarget)}
          awayVal={String(match.awayOnTarget)}
          homePct={
            match.homeOnTarget + match.awayOnTarget === 0
              ? 50
              : Math.round((match.homeOnTarget / (match.homeOnTarget + match.awayOnTarget)) * 100)
          }
        />
        <StatRow
          label={t('match.expectedGoals')}
          homeVal={match.homeXG.toFixed(2)}
          awayVal={match.awayXG.toFixed(2)}
          homePct={
            match.homeXG + match.awayXG === 0
              ? 50
              : Math.round((match.homeXG / (match.homeXG + match.awayXG)) * 100)
          }
        />
      </section>

      {/* Minute-by-Minute Events Feed */}
      <section
        className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden"
        aria-label={t('match.commentaryAria')}
      >
        <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <h3 className="font-semibold text-sm">{t('match.liveCommentary')}</h3>
          <span className="text-xs font-mono-num text-neutral-500 dark:text-neutral-400">
            {t('match.eventsCount', { count: match.events.length })}
          </span>
        </div>
        <div className="max-h-[280px] overflow-y-auto divide-y divide-neutral-100 dark:divide-neutral-800/80">
          <div ref={feedTopRef} />
          {displayedEvents.map((ev, idx) => {
            const isGoal = ev.type === 'goal';
            const isRed = ev.type === 'red';
            const isVar = ev.type === 'var';
            const isInjury = ev.type === 'injury';
            const isPenalty = ev.type === 'penalty';
            const isCard = ev.type === 'yellow';
            const isSub = ev.type === 'substitution';
            const isPeriod =
              ev.type === 'halftime' || ev.type === 'fulltime' || ev.type === 'kickoff';
            const localizedText = buildBroadcastCommentaryLine(ev, homeClub, awayClub, lang);

            return (
              <div
                key={`${ev.minute}-${ev.type}-${idx}`}
                className={`px-4 py-3 flex items-start gap-3 text-sm ${
                  isGoal
                    ? 'bg-orange-50/85 dark:bg-orange-950/35'
                    : isRed || isInjury
                      ? 'bg-rose-50/80 dark:bg-rose-950/35'
                      : isVar
                        ? 'bg-amber-50/75 dark:bg-amber-950/30'
                        : isPenalty
                          ? 'bg-amber-50/80 dark:bg-amber-950/35'
                          : isPeriod
                            ? 'bg-neutral-50 dark:bg-neutral-800/50 font-medium'
                            : ''
                }`}
              >
                <span
                  className={`font-mono-num ltr-nums text-xs font-bold w-8 shrink-0 pt-0.5 ${
                    isGoal
                      ? 'text-orange-600 dark:text-orange-400'
                      : isRed || isInjury
                        ? 'text-rose-600 dark:text-rose-400'
                        : isVar || isPenalty || isCard
                          ? 'text-amber-600 dark:text-amber-400'
                          : isSub
                            ? 'text-sky-600 dark:text-sky-400'
                            : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  {ev.minute}&apos;
                </span>
                <p className="text-neutral-800 dark:text-neutral-200 leading-relaxed text-xs">
                  {localizedText}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Thumb-Zone Match Control Bar (Pause/Resume + 1.25x/1.50x Pace + Skip to FT) */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg z-30 pb-safe bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border-t border-neutral-200 dark:border-neutral-800 px-3.5 py-2.5">
        {!match.finished ? (
          <div className="grid grid-cols-[1fr_auto_1fr] gap-2">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="h-11 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 active:scale-[0.98] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-transform cursor-pointer"
            >
              {playing ? (
                <>
                  <Pause className="w-4 h-4" aria-hidden="true" />
                  <span>{t('match.pause')}</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" aria-hidden="true" />
                  <span>{t('match.resume')}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleSpeed}
              aria-label={t('match.speedToggleAria', {
                speed: speedMultiplier.toFixed(2),
                next: getNextMatchSpeedMultiplier(speedMultiplier).toFixed(2),
              })}
              data-testid="match-speed-toggle"
              className="h-11 min-w-[78px] px-3 rounded-xl border border-orange-500/40 bg-orange-500/10 hover:bg-orange-500/15 text-orange-600 dark:text-orange-400 active:scale-[0.98] font-mono-num ltr-nums text-xs font-bold inline-flex items-center justify-center transition-all cursor-pointer"
            >
              {formatMatchSpeedMultiplier(speedMultiplier)}
            </button>

            <button
              type="button"
              onClick={handleSkip}
              aria-label={t('match.skipAria')}
              className="h-11 rounded-xl bg-orange-500 hover:bg-orange-400 text-white active:scale-[0.98] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-transform cursor-pointer"
            >
              <SkipForward className="w-4 h-4" aria-hidden="true" />
              <span>{t('match.skip')}</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onFinishMatchday(match)}
            className="w-full h-12 rounded-2xl bg-orange-500 hover:bg-orange-400 active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-transform cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            <span>{t('match.commitContinue')}</span>
          </button>
        )}
      </div>
    </div>
  );
};

interface StatRowProps {
  label: string;
  homeVal: string;
  awayVal: string;
  homePct: number;
}

const StatRow: React.FC<StatRowProps> = ({ label, homeVal, awayVal, homePct }) => {
  return (
    <div className="space-y-1.5" dir="ltr">
      <div className="flex items-center justify-between text-xs">
        <span className="font-mono-num font-bold text-neutral-900 dark:text-white">{homeVal}</span>
        <span className="text-neutral-500 dark:text-neutral-400">{label}</span>
        <span className="font-mono-num font-bold text-neutral-900 dark:text-white">{awayVal}</span>
      </div>
      <div className="h-2 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden flex">
        <div
          className="bg-orange-500 transition-all duration-200"
          style={{ width: `${Math.max(4, Math.min(96, homePct))}%` }}
        />
        <div className="flex-1 bg-neutral-400 dark:bg-neutral-600" />
      </div>
    </div>
  );
};
