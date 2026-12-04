import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  Compass,
  Crosshair,
  Flame,
  Pause,
  Play,
  Scale,
  Shield,
  SkipForward,
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { stadiumAudio } from '../engine/audioEngine';
import { buildBroadcastCommentaryLine } from '../engine/commentary';
import {
  DEFAULT_MATCH_SPEED_SETTINGS,
  formatMatchSpeedMultiplier,
  getAdaptiveTickDelayMs,
  getNextMatchSpeedMultiplier,
  normalizeMatchSpeedMultiplier,
} from '../engine/commentarySync';
import { translateAtmosphereLabel } from '../engine/i18n';
import {
  applyManualSubstitution,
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
import { GoalScorerLine } from './playerUi';

interface LiveMatchViewProps {
  fixture: Fixture;
  homeClub: Club;
  awayClub: Club;
  userClubId: string;
  standings?: StandingsRow[];
  rivalry?: RivalryRecord | null;
  homeChemistryBoost?: number;
  awayChemistryBoost?: number;
  homePassingCoordBonus?: number;
  awayPassingCoordBonus?: number;
  homeDisciplineRiskMod?: number;
  awayDisciplineRiskMod?: number;
  autoSubMinorInjuries?: boolean;
  mustHaveWinner?: boolean;
  aggregateHomeBase?: number;
  aggregateAwayBase?: number;
  competitionContext?: LiveMatchState['competitionContext'];
  audioSettings: AudioSettings;
  maxCommentaryRows?: number;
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

const LiveMatchViewInner: React.FC<LiveMatchViewProps> = ({
  fixture,
  homeClub,
  awayClub,
  userClubId,
  standings = [],
  rivalry = null,
  homeChemistryBoost = 0,
  awayChemistryBoost = 0,
  homePassingCoordBonus = 0,
  awayPassingCoordBonus = 0,
  homeDisciplineRiskMod = 0,
  awayDisciplineRiskMod = 0,
  autoSubMinorInjuries = false,
  mustHaveWinner = false,
  aggregateHomeBase,
  aggregateAwayBase,
  competitionContext,
  audioSettings,
  maxCommentaryRows = 64,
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
  const [showPreMatch, setShowPreMatch] = useState<boolean>(() => Boolean(competitionContext));
  const [showSubsDrawer, setShowSubsDrawer] = useState<boolean>(false);
  const [showAlertsModal, setShowAlertsModal] = useState<boolean>(false);
  const [selectedSubOutId, setSelectedSubOutId] = useState<string | null>(null);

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
      homePassingCoordBonus,
      awayPassingCoordBonus,
      homeDisciplineRiskMod,
      awayDisciplineRiskMod,
      autoSubMinorInjuries: autoSubMinor,
      mustHaveWinner,
      aggregateHomeBase,
      aggregateAwayBase,
      competitionContext,
    }),
    [
      userClubId,
      rivalry,
      homeChemistryBoost,
      awayChemistryBoost,
      homePassingCoordBonus,
      awayPassingCoordBonus,
      homeDisciplineRiskMod,
      awayDisciplineRiskMod,
      autoSubMinor,
      mustHaveWinner,
      aggregateHomeBase,
      aggregateAwayBase,
      competitionContext,
    ]
  );

  const [match, setMatch] = useState<LiveMatchState>(() =>
    createLiveMatch(fixture, effectiveHomeClub, effectiveAwayClub, simContext)
  );
  const [playing, setPlaying] = useState<boolean>(() => !competitionContext);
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
        18,
        competitionContext
      ),
    [homeClub, awayClub, userClubId, standings, fixture.matchday, competitionContext]
  );

  const [crowdMood, setCrowdMood] = useState<CrowdMoodState>(() => ({
    statusMoodText:
      atmosphereProfile.userVenue === 'away'
        ? t('match.initialMoodAway', { stadium: homeClub.stadium })
        : t('match.initialMoodHome', { stadium: homeClub.stadium }),
    crowdEnergy: Math.min(1, atmosphereProfile.intensityBase + (rivalry ? 0.12 : 0)),
    crowdReaction: 'steady',
  }));

  const [showAllEvents, setShowAllEvents] = useState<boolean>(false);
  const [goalPulseSide, setGoalPulseSide] = useState<'home' | 'away' | 'both' | null>(null);
  const [goalToast, setGoalToast] = useState<{
    id: string;
    minute: number;
    scorerName: string;
    assistName?: string;
    club: Club;
    scoreHome: number;
    scoreAway: number;
  } | null>(null);

  const feedScrollRef = useRef<HTMLDivElement | null>(null);
  const userScrolledFeedRef = useRef<boolean>(false);
  const prevFeedScrollHeightRef = useRef<number>(0);
  const lastProcessedCountRef = useRef<number>(0);
  const skipTriggeredRef = useRef<boolean>(false);
  const prevScoreRef = useRef<{ home: number; away: number }>({ home: 0, away: 0 });
  const goalToastTimerRef = useRef<number | null>(null);

  // Always start a newly opened match at the very top of the page (never during match updates)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    userScrolledFeedRef.current = false;
    prevFeedScrollHeightRef.current = 0;
    if (feedScrollRef.current) {
      feedScrollRef.current.scrollTop = 0;
    }
  }, [fixture.id]);

  // Subtle GPU-only pulse on score numerals when goals change (zero layout shift)
  useEffect(() => {
    const prev = prevScoreRef.current;
    const homeScored = match.homeGoals > prev.home;
    const awayScored = match.awayGoals > prev.away;
    prevScoreRef.current = { home: match.homeGoals, away: match.awayGoals };

    if (!homeScored && !awayScored) return;
    setGoalPulseSide(homeScored && awayScored ? 'both' : homeScored ? 'home' : 'away');
    const timer = window.setTimeout(() => {
      setGoalPulseSide(null);
    }, 420);
    return () => window.clearTimeout(timer);
  }, [match.homeGoals, match.awayGoals]);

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

        if (ev.type === 'goal' && ev.playerName) {
          const scoringClub = ev.teamId === effectiveHomeClub.id ? effectiveHomeClub : effectiveAwayClub;
          setGoalToast({
            id: `${ev.minute}-${ev.playerName}-${match.events.length}`,
            minute: ev.minute,
            scorerName: ev.playerName,
            assistName: ev.assistName,
            club: scoringClub,
            scoreHome: ev.scoreHome ?? match.homeGoals,
            scoreAway: ev.scoreAway ?? match.awayGoals,
          });
          if (goalToastTimerRef.current !== null) {
            window.clearTimeout(goalToastTimerRef.current);
          }
          goalToastTimerRef.current = window.setTimeout(() => {
            setGoalToast(null);
            goalToastTimerRef.current = null;
          }, 3400);
        }
      }
    }
  }, [match, effectiveHomeClub, effectiveAwayClub, atmosphereProfile, lang]);

  useEffect(() => {
    return () => {
      if (goalToastTimerRef.current !== null) {
        window.clearTimeout(goalToastTimerRef.current);
      }
    };
  }, []);

  // Fade ambient bed smoothly shortly after full-time
  useEffect(() => {
    if (!match.finished) return;
    const timeout = window.setTimeout(() => {
      stadiumAudio.stopMatchBed();
    }, 2400);
    return () => window.clearTimeout(timeout);
  }, [match.finished]);

  const handleFeedScroll = useCallback(() => {
    const el = feedScrollRef.current;
    if (!el) return;
    userScrolledFeedRef.current = el.scrollTop > 6;
  }, []);

  // Keep commentary feed anchored cleanly ONLY inside its own scroll container without shifting page scroll:
  // - If user hasn't scrolled inside the feed, show latest prepended event at scrollTop = 0.
  // - If user manually scrolled down inside the feed, preserve their exact reading offset!
  useLayoutEffect(() => {
    const el = feedScrollRef.current;
    if (!el) return;
    const nextHeight = el.scrollHeight;
    if (!userScrolledFeedRef.current) {
      el.scrollTop = 0;
    } else if (prevFeedScrollHeightRef.current > 0 && nextHeight > prevFeedScrollHeightRef.current) {
      el.scrollTop += nextHeight - prevFeedScrollHeightRef.current;
    }
    prevFeedScrollHeightRef.current = nextHeight;
  }, [match.events.length, showAllEvents]);

  const handleStartFromPreMatch = useCallback(() => {
    setShowPreMatch(false);
    setPlaying(true);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleSkip = useCallback(() => {
    const wasPreMatch = showPreMatch;
    skipTriggeredRef.current = true;
    setShowPreMatch(false);
    setPlaying(false);
    setMatch((prev) =>
      simulateRemainingMatch(prev, effectiveHomeClub, effectiveAwayClub, Math.random, simContext)
    );
    if (wasPreMatch) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [showPreMatch, effectiveHomeClub, effectiveAwayClub, simContext]);

  const handleToggleSpeed = useCallback(() => {
    setSpeedMultiplier((prev) => {
      const next = normalizeMatchSpeedMultiplier(getNextMatchSpeedMultiplier(prev));
      saveMatchSpeedSettings({
        ...DEFAULT_MATCH_SPEED_SETTINGS,
        preset: 'normal',
        multiplier: next,
      });
      return next;
    });
  }, []);

  const handleToggleAutoSubMinor = useCallback(() => {
    setAutoSubMinor((prev) => {
      const next = !prev;
      setMatch((m) => ({ ...m, autoSubMinorInjuries: next }));
      return next;
    });
  }, []);

  const handleSelectLiveTactic = useCallback(
    (nextId: LiveMatchTacticId) => {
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
    },
    [match.finished, aiClub, userIsHome]
  );

  const userSubsUsed = userIsHome ? (match.homeSubsUsed ?? 0) : (match.awaySubsUsed ?? 0);
  const maxSubs = match.maxSubs ?? 5;
  const userActivePlayers = useMemo(() => {
    const activeIds = userIsHome ? match.homeActiveIds : match.awayActiveIds;
    const club = userIsHome ? effectiveHomeClub : effectiveAwayClub;
    if (!activeIds || activeIds.length === 0) return club.squad.slice(0, 11);
    const idSet = new Set(activeIds);
    return club.squad.filter((p) => idSet.has(p.id));
  }, [userIsHome, match.homeActiveIds, match.awayActiveIds, effectiveHomeClub, effectiveAwayClub]);

  const userBenchPlayers = useMemo(() => {
    const benchIds = userIsHome ? match.homeBenchIds : match.awayBenchIds;
    const club = userIsHome ? effectiveHomeClub : effectiveAwayClub;
    const redSet = new Set(match.redCardIds ?? []);
    const injSet = new Set((match.injuredPlayers ?? []).map((i) => i.playerId));
    const base = benchIds ? club.squad.filter((p) => benchIds.includes(p.id)) : club.squad.slice(11);
    return base
      .filter(
        (p) =>
          !redSet.has(p.id) &&
          !injSet.has(p.id) &&
          !p.injury &&
          !(p.suspendedMatches && p.suspendedMatches > 0)
      )
      .sort((a, b) => b.rating - a.rating);
  }, [
    userIsHome,
    match.homeBenchIds,
    match.awayBenchIds,
    match.redCardIds,
    match.injuredPlayers,
    effectiveHomeClub,
    effectiveAwayClub,
  ]);

  const handleConfirmSubstitution = useCallback(
    (inPlayerId: string) => {
      if (!selectedSubOutId || match.finished) return;
      setMatch((prev) =>
        applyManualSubstitution(
          prev,
          effectiveHomeClub,
          effectiveAwayClub,
          userClubId,
          selectedSubOutId,
          inPlayerId
        )
      );
      setSelectedSubOutId(null);
      setShowSubsDrawer(false);
    },
    [selectedSubOutId, match.finished, effectiveHomeClub, effectiveAwayClub, userClubId]
  );

  const allAlertsReversed = useMemo(
    () => [...(match.matchAlerts ?? [])].reverse(),
    [match.matchAlerts]
  );
  const latestAlert = allAlertsReversed[0] ?? null;

  const awayPossession = 100 - match.homePossession;
  const { visibleEvents, hiddenEventsCount } = useMemo(() => {
    const allReversed = [...match.events].reverse();
    if (showAllEvents || allReversed.length <= maxCommentaryRows) {
      return { visibleEvents: allReversed, hiddenEventsCount: 0 };
    }
    return {
      visibleEvents: allReversed.slice(0, maxCommentaryRows),
      hiddenEventsCount: allReversed.length - maxCommentaryRows,
    };
  }, [match.events, showAllEvents, maxCommentaryRows]);

  const allGoalEvents = useMemo(
    () => match.events.filter((e) => e.type === 'goal' && e.playerName),
    [match.events]
  );
  const homeGoalEvents = useMemo(
    () => allGoalEvents.filter((e) => e.teamId === homeClub.id),
    [allGoalEvents, homeClub.id]
  );
  const awayGoalEvents = useMemo(
    () => allGoalEvents.filter((e) => e.teamId === awayClub.id),
    [allGoalEvents, awayClub.id]
  );
  const ActiveTacticIcon = TACTIC_ICONS[liveTacticId];

  const refSummaryLabel = (key: 'excellent' | 'solid' | 'mixed' | 'controversial'): string => {
    if (key === 'excellent') return t('ref.summaryExcellent');
    if (key === 'solid') return t('ref.summarySolid');
    if (key === 'mixed') return t('ref.summaryMixed');
    return t('ref.summaryControversial');
  };

  const hasAgg = aggregateHomeBase !== undefined && aggregateAwayBase !== undefined;
  const aggHomeTotal = (aggregateHomeBase ?? 0) + match.homeGoals;
  const aggAwayTotal = (aggregateAwayBase ?? 0) + match.awayGoals;
  const maxBarMinutes = match.extraTime ? 120 : 90;

  const ftLabel = !match.finished
    ? `${match.minute}'`
    : match.penaltyShootout && match.penaltyShootout.length > 0
      ? t('match.fullTimePen')
      : match.extraTime
        ? t('match.fullTimeAet')
        : t('match.fullTime');

  const finalWinnerName =
    match.finished && competitionContext?.isFinal
      ? match.penaltiesWinnerId
        ? match.penaltiesWinnerId === homeClub.id
          ? homeClub.name
          : awayClub.name
        : match.homeGoals >= match.awayGoals
          ? homeClub.name
          : awayClub.name
      : null;

  const compStageLabel = useMemo(() => {
    if (!competitionContext) return '';
    if (competitionContext.stage === 'final') return t('intl.stageFinal');
    if (competitionContext.stage === 'super-cup') return t('intl.stageSuperCup');
    if (competitionContext.stage === 'semi-finals') {
      return `${t('intl.stageSF')} · L${competitionContext.leg ?? 1}`;
    }
    if (competitionContext.stage === 'quarter-finals') {
      return `${t('intl.stageQF')} · L${competitionContext.leg ?? 1}`;
    }
    return t('intl.tabTable');
  }, [competitionContext, t]);

  const showPreMatchScreen = Boolean(showPreMatch && competitionContext && !match.finished);

  return (
    <div className="space-y-4 pb-24 overflow-anchor-none">
      {/* Floating Goal Notification Popup (zero layout shift) */}
      {goalToast && !showPreMatchScreen && (
        <div
          role="status"
          aria-live="polite"
          data-testid="live-goal-notification"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md pointer-events-none"
        >
          <div className="rounded-2xl border border-orange-500/50 bg-neutral-950/95 text-white shadow-xl backdrop-blur-md px-3.5 py-2.5 flex items-center gap-3">
            <ClubCrest
              shortName={goalToast.club.shortName}
              primaryColor={goalToast.club.primaryColor}
              secondaryColor={goalToast.club.secondaryColor}
              size="sm"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-orange-400">
                  {t('match.goalToastLabel')} · {goalToast.club.shortName}
                </span>
                <span className="font-mono-num ltr-nums text-xs font-bold text-white">
                  {goalToast.scoreHome} - {goalToast.scoreAway}
                </span>
              </div>
              <div className="mt-0.5">
                <GoalScorerLine
                  minute={goalToast.minute}
                  scorerName={goalToast.scorerName}
                  assistName={goalToast.assistName}
                  lang={lang}
                  size="sm"
                  className="[&>span:first-child]:text-white"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {showPreMatchScreen && competitionContext ? (
        /* Continental Pre-Match Presentation Screen (replaces live board cleanly until kick-off) */
        <section
          className="border-2 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-4 shadow-sm"
          style={{ borderColor: competitionContext.accentColor ?? '#f97316' }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: competitionContext.accentColor ?? '#f97316' }}
              >
                <Trophy className="w-4.5 h-4.5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wide text-orange-600 dark:text-orange-400 truncate">
                  {t('match.preMatchTitle')}
                </div>
                <div className="text-sm font-display font-bold truncate">
                  {lang === 'fa'
                    ? competitionContext.competitionNameFa
                    : competitionContext.competitionNameEn}
                </div>
              </div>
            </div>
            <span
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-white shrink-0"
              style={{ backgroundColor: competitionContext.accentColor ?? '#f97316' }}
            >
              {compStageLabel}
            </span>
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-2" dir="ltr">
            <div className="flex flex-col items-center text-center min-w-0">
              <ClubCrest
                shortName={homeClub.shortName}
                primaryColor={homeClub.primaryColor}
                secondaryColor={homeClub.secondaryColor}
                size="lg"
              />
              <span className="font-display text-base font-bold mt-2 truncate max-w-full">
                {homeClub.name}
              </span>
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {homeClub.formation}
              </span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <span className="font-display text-lg font-extrabold text-neutral-400">VS</span>
              {hasAgg && (
                <span className="px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 text-[10px] font-mono-num font-bold text-orange-600 dark:text-orange-400">
                  {t('intl.aggScore', { home: aggregateHomeBase!, away: aggregateAwayBase! })}
                </span>
              )}
            </div>
            <div className="flex flex-col items-center text-center min-w-0">
              <ClubCrest
                shortName={awayClub.shortName}
                primaryColor={awayClub.primaryColor}
                secondaryColor={awayClub.secondaryColor}
                size="lg"
              />
              <span className="font-display text-base font-bold mt-2 truncate max-w-full">
                {awayClub.name}
              </span>
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {awayClub.formation}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-neutral-100 dark:bg-neutral-800/75 px-3 py-2 text-[11px] text-neutral-600 dark:text-neutral-300 flex items-center justify-between gap-2">
            <span className="truncate">{homeClub.stadium}</span>
            <span className="font-semibold text-orange-600 dark:text-orange-400 shrink-0">
              {translateAtmosphereLabel(atmosphereProfile.atmosphereLabel, lang)}
            </span>
          </div>

          {mustHaveWinner && (
            <div className="text-[11px] text-center font-medium text-amber-700 dark:text-amber-300">
              {t('match.mustWinHint')}
            </div>
          )}

          <button
            type="button"
            onClick={handleStartFromPreMatch}
            className="w-full h-12 rounded-xl text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform cursor-pointer"
            style={{ backgroundColor: competitionContext.accentColor ?? '#f97316' }}
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>{t('match.kickOffMatch')}</span>
          </button>
        </section>
      ) : (
        <>
          {/* Live Scorebug — Fixed Vertical Footprint (zero jump on goals, alerts, or FT) */}
          <section className="perf-card border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4">
            {competitionContext && (
              <div
                className="mb-3 -mx-4 -mt-4 px-4 py-2 rounded-t-2xl border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2 text-xs text-white font-semibold"
                style={{ backgroundColor: competitionContext.accentColor ?? '#f97316' }}
              >
                <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                  <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {lang === 'fa'
                      ? competitionContext.competitionNameFa
                      : competitionContext.competitionNameEn}
                  </span>
                </span>
                <span className="font-mono-num text-[11px] px-2 py-0.5 rounded bg-black/25 shrink-0">
                  {compStageLabel}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 mb-3 gap-2 h-5">
              <span className="truncate">
                {t('match.mdVenue', { md: fixture.matchday, stadium: homeClub.stadium })}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                {match.extraTime && !match.finished && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-600 dark:text-amber-300 font-bold text-[10px]">
                    {t('match.extraTimeBadge')}
                  </span>
                )}
                <span className="font-mono-num font-bold text-orange-600 dark:text-orange-400 ltr-nums">
                  {ftLabel}
                </span>
              </div>
            </div>

            {/* Derby & Referee Info Strip (present from minute 0 through FT) */}
            {(rivalry || match.referee) && (
              <div className="mb-3 px-3 h-8 rounded-xl bg-neutral-100/90 dark:bg-neutral-800/75 flex items-center justify-between gap-2 text-[11px]">
                {rivalry ? (
                  <span className="inline-flex items-center gap-1 font-bold text-orange-600 dark:text-orange-400 truncate min-w-0">
                    <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {lang === 'fa' ? rivalry.nameFa : rivalry.name}
                    </span>
                  </span>
                ) : (
                  <span />
                )}
                {match.referee && (
                  <span className="inline-flex items-center gap-1 text-neutral-600 dark:text-neutral-300 shrink-0 whitespace-nowrap">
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
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate max-w-full">
                  {homeClub.id === userClubId ? t('match.youHome') : t('match.home')} ·{' '}
                  {match.homeEffectiveFormation ?? homeClub.formation}
                </span>
              </div>

              {/* Score */}
              <div className="flex flex-col items-center">
                <div className="px-4 py-2 rounded-2xl bg-neutral-100 dark:bg-neutral-800/90 border border-neutral-200 dark:border-neutral-700 font-mono-num text-3xl font-extrabold tracking-tight flex items-center gap-2.5 text-neutral-900 dark:text-white">
                  <span
                    className={`inline-block transition-colors ${
                      goalPulseSide === 'home' || goalPulseSide === 'both'
                        ? 'animate-score-pop text-orange-600 dark:text-orange-400'
                        : ''
                    }`}
                  >
                    {match.homeGoals}
                  </span>
                  <span className="text-neutral-400">-</span>
                  <span
                    className={`inline-block transition-colors ${
                      goalPulseSide === 'away' || goalPulseSide === 'both'
                        ? 'animate-score-pop text-orange-600 dark:text-orange-400'
                        : ''
                    }`}
                  >
                    {match.awayGoals}
                  </span>
                </div>

                {/* Reserved constant-height sub-score slot (Aggregate / Penalty Shootout / Champion tag) */}
                <div className="h-5 mt-1 flex items-center justify-center text-[10px] font-mono-num font-bold whitespace-nowrap">
                  {match.finished && match.penaltyShootout && match.penaltyShootout.length > 0 ? (
                    <span className="text-orange-600 dark:text-orange-400">
                      {t('intl.penShootoutTitle', {
                        home: match.homePenalties ?? 0,
                        away: match.awayPenalties ?? 0,
                      })}
                    </span>
                  ) : hasAgg ? (
                    <span className="text-orange-600 dark:text-orange-400">
                      {t('intl.aggScore', { home: aggHomeTotal, away: aggAwayTotal })}
                    </span>
                  ) : finalWinnerName ? (
                    <span className="text-amber-600 dark:text-amber-400 truncate max-w-[140px]">
                      ★ {finalWinnerName}
                    </span>
                  ) : (
                    <span aria-hidden="true" className="opacity-0">
                      0
                    </span>
                  )}
                </div>

                <div className="w-full h-1.5 bg-neutral-200 dark:bg-neutral-800 rounded-full mt-1 overflow-hidden">
                  <div
                    className="w-full h-full bg-orange-500 transition-transform duration-150 gpu-bar"
                    style={{ transform: `scaleX(${Math.min(1, match.minute / maxBarMinutes)})` }}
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
                <span className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate max-w-full">
                  {awayClub.id === userClubId ? t('match.youAway') : t('match.away')} ·{' '}
                  {match.awayEffectiveFormation ?? awayClub.formation}
                </span>
              </div>
            </div>

            {/* Substitutions & Auto-Sub Bar — Always rendered at constant height */}
            <div className="mt-3 pt-2.5 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-2 text-[11px] min-h-[38px]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex items-center gap-1.5 font-mono-num font-semibold text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                  <ArrowLeftRight className="w-3.5 h-3.5 text-orange-500 shrink-0" aria-hidden="true" />
                  <span>{t('match.subsRemaining', { used: userSubsUsed, max: maxSubs })}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (match.finished) return;
                    setShowSubsDrawer((s) => !s);
                    setSelectedSubOutId(null);
                  }}
                  disabled={match.finished || userSubsUsed >= maxSubs}
                  className={`min-h-[28px] px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap ${
                    showSubsDrawer && !match.finished
                      ? 'border-orange-500 bg-orange-500 text-white'
                      : 'border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200'
                  }`}
                >
                  <Users className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{t('match.subsPanelTitle')}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={handleToggleAutoSubMinor}
                disabled={match.finished}
                aria-pressed={autoSubMinor}
                className={`min-h-[28px] px-2.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap ${
                  autoSubMinor
                    ? 'border-orange-500 bg-orange-500/15 text-orange-700 dark:text-orange-300'
                    : 'border-neutral-200 dark:border-neutral-700 text-neutral-500 dark:text-neutral-400'
                }`}
              >
                {t('match.autoSubMinorToggle')}: {autoSubMinor ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Reserved Fixed-Height Scorers Slot (never expands card when goals occur) */}
            <div
              className="mt-3 pt-2.5 border-t border-neutral-100 dark:border-neutral-800 h-[72px] overflow-y-auto overflow-anchor-none perf-scroll"
              dir="ltr"
              data-testid="live-match-scorers"
            >
              {homeGoalEvents.length === 0 && awayGoalEvents.length === 0 ? (
                <div className="h-full flex items-center justify-center text-[11px] text-neutral-400 dark:text-neutral-500">
                  {t('match.noGoalsYet')}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 text-[11px] text-neutral-600 dark:text-neutral-300">
                  <div className="text-right space-y-1 min-w-0">
                    {homeGoalEvents.map((g, i) => (
                      <div key={i} className="flex justify-end">
                        <GoalScorerLine
                          minute={g.minute}
                          scorerName={g.playerName!}
                          assistName={g.assistName}
                          lang={lang}
                          className="justify-end text-right"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="text-left space-y-1 min-w-0">
                    {awayGoalEvents.map((g, i) => (
                      <div key={i} className="flex justify-start">
                        <GoalScorerLine
                          minute={g.minute}
                          scorerName={g.playerName!}
                          assistName={g.assistName}
                          lang={lang}
                          className="justify-start text-left"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Dynamic Stadium Atmosphere Status (locked 2-line mood box) */}
            <div className="mt-3 pt-2.5 border-t border-neutral-100 dark:border-neutral-800 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold h-4">
                <span className="text-orange-600 dark:text-orange-400 truncate">
                  {translateAtmosphereLabel(atmosphereProfile.atmosphereLabel, lang)}
                </span>
                <span className="font-mono-num text-neutral-500 dark:text-neutral-400 shrink-0">
                  {t('match.noisePct', { pct: Math.round(crowdMood.crowdEnergy * 100) })}
                </span>
              </div>

              <div className="h-10 flex items-center overflow-hidden">
                <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-snug line-clamp-2 w-full">
                  {crowdMood.statusMoodText}
                </p>
              </div>

              <div className="h-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                <div
                  className={`w-full h-full transition-transform duration-300 gpu-bar gpu-bar-dir ${
                    crowdMood.crowdReaction === 'home-boo' ||
                    crowdMood.crowdReaction === 'home-defeat-boo'
                      ? 'bg-amber-500'
                      : crowdMood.crowdReaction === 'quiet-shock'
                        ? 'bg-neutral-400'
                        : 'bg-orange-500'
                  }`}
                  style={{
                    transform: `scaleX(${Math.max(0.12, Math.min(1, crowdMood.crowdEnergy))})`,
                  }}
                />
              </div>
            </div>
          </section>

          {/* Fixed-Height Orange Socor & Substitution Alerts Bar (zero layout jump when alerts arrive) */}
          <section
            className={`perf-card h-[48px] px-3.5 rounded-2xl border flex items-center justify-between gap-2.5 transition-colors ${
              latestAlert
                ? 'border-amber-300/75 dark:border-amber-800/75 bg-amber-50/75 dark:bg-amber-950/30'
                : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900'
            }`}
            aria-label={t('match.matchAlertsTitle')}
          >
            {latestAlert ? (
              <>
                <div className="flex items-center gap-2 min-w-0 flex-1 text-xs">
                  <AlertCircle
                    className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-mono-num font-bold text-orange-600 dark:text-orange-400 shrink-0 ltr-nums">
                    {latestAlert.minute}&apos;
                  </span>
                  <span className="truncate text-neutral-800 dark:text-neutral-200 font-medium">
                    {lang === 'fa' ? latestAlert.textFa : latestAlert.text}
                  </span>
                </div>
                {allAlertsReversed.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setShowAlertsModal(true)}
                    className="px-2 py-1 rounded-lg bg-amber-500/20 text-amber-800 dark:text-amber-200 text-[10px] font-mono-num font-bold shrink-0 cursor-pointer hover:bg-amber-500/30 transition-colors"
                  >
                    {t('match.alertsCountBadge', { count: allAlertsReversed.length })}
                  </button>
                )}
              </>
            ) : (
              <div className="flex items-center gap-2 text-xs text-neutral-400 dark:text-neutral-500 min-w-0">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{t('match.orangeSocorCalm')}</span>
              </div>
            )}
          </section>

          {/* Live Tactical Control Panel — Constant footprint from 0' through FT */}
          <section
            className={`perf-card border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-3.5 space-y-2.5 transition-opacity ${
              match.finished ? 'opacity-70' : ''
            }`}
            aria-label={t('match.tacticsControlTitle')}
          >
            <div className="flex items-center justify-between gap-2 h-5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-semibold text-neutral-900 dark:text-white truncate">
                  {t('match.tacticsControlTitle')}
                </span>
                {match.finished && (
                  <span className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-[10px] font-semibold text-neutral-500 dark:text-neutral-400 shrink-0">
                    {t('match.fullTimeSummaryBadge')}
                  </span>
                )}
              </div>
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
                    disabled={match.finished}
                    onClick={() => handleSelectLiveTactic(item.id)}
                    aria-pressed={active}
                    className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors active:scale-[0.97] whitespace-nowrap cursor-pointer disabled:cursor-not-allowed ${
                      active
                        ? 'border-orange-500 bg-orange-500 text-white shadow-xs'
                        : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/70 text-neutral-700 dark:text-neutral-200 hover:border-orange-500/40'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{lang === 'fa' ? item.labelFa : item.labelEn}</span>
                  </button>
                );
              })}
            </div>

            <div className="h-5 flex items-center text-[11px] text-neutral-500 dark:text-neutral-400">
              <span className="truncate">
                {lang === 'fa' ? activeTacticMeta.shortDescFa : activeTacticMeta.shortDescEn}
              </span>
            </div>

            <div className="h-5 flex items-center pt-1 border-t border-neutral-100 dark:border-neutral-800">
              <p className="text-[11px] text-orange-600 dark:text-orange-400 font-medium truncate w-full">
                {aiReactionNote ?? ''}
              </p>
            </div>
          </section>

          {/* Match Statistics — Constant 4-Row Footprint */}
          <section
            className="perf-card border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3.5"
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

          {/* Minute-by-Minute Events Feed — Scroll-Anchored-None with Internal Offset Preservation */}
          <section
            className="perf-card border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden"
            aria-label={t('match.commentaryAria')}
          >
            <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <h3 className="font-semibold text-sm">{t('match.liveCommentary')}</h3>
              <span className="text-xs font-mono-num text-neutral-500 dark:text-neutral-400">
                {t('match.eventsCount', { count: match.events.length })}
              </span>
            </div>
            <div
              ref={feedScrollRef}
              onScroll={handleFeedScroll}
              className="h-[280px] overflow-y-auto overflow-anchor-none perf-scroll divide-y divide-neutral-100 dark:divide-neutral-800/80"
            >
              {visibleEvents.map((ev, idx) => (
                <CommentaryRow
                  key={`${ev.minute}-${ev.type}-${match.events.length - idx}`}
                  event={ev}
                  homeClub={homeClub}
                  awayClub={awayClub}
                  lang={lang}
                />
              ))}
              {hiddenEventsCount > 0 && (
                <div className="px-4 py-2.5 text-center bg-neutral-50 dark:bg-neutral-800/40">
                  <button
                    type="button"
                    onClick={() => setShowAllEvents(true)}
                    className="text-xs font-semibold text-orange-600 dark:text-orange-400 cursor-pointer"
                  >
                    +{hiddenEventsCount}
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Post-Match Reports (rendered cleanly below live feed so nothing above shifts at FT) */}
          {match.finished && (
            <div className="space-y-4">
              {finalWinnerName && competitionContext && (
                <section className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/45 flex items-center justify-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300">
                  <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {t('intl.championBanner', {
                      club: finalWinnerName,
                      comp:
                        lang === 'fa'
                          ? competitionContext.competitionNameFa
                          : competitionContext.competitionNameEn,
                    })}
                  </span>
                </section>
              )}

              {match.penaltyShootout && match.penaltyShootout.length > 0 && (
                <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-orange-600 dark:text-orange-400">
                      {t('intl.penShootoutTitle', {
                        home: match.homePenalties ?? 0,
                        away: match.awayPenalties ?? 0,
                      })}
                    </span>
                    {match.penaltiesWinnerId && (
                      <span className="text-neutral-700 dark:text-neutral-200">
                        {t('match.penaltiesWon', {
                          club:
                            match.penaltiesWinnerId === homeClub.id
                              ? homeClub.shortName
                              : awayClub.shortName,
                        })}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]" dir="ltr">
                    {[homeClub.id, awayClub.id].map((tid) => {
                      const kicks = match.penaltyShootout!.filter((k) => k.teamId === tid);
                      return (
                        <div key={tid} className="flex items-center gap-1 flex-wrap">
                          {kicks.map((k, idx) => (
                            <span
                              key={idx}
                              title={k.playerName}
                              className={`w-5 h-5 rounded-full inline-flex items-center justify-center font-bold text-[10px] ${
                                k.scored
                                  ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                                  : 'bg-rose-500/20 text-rose-600 dark:text-rose-400'
                              }`}
                            >
                              {k.scored ? '✓' : '✗'}
                            </span>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Post-Match Goals Summary (with scorers & optional assists) */}
              <section
                className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-2.5"
                data-testid="post-match-goal-summary"
              >
                <div className="flex items-center justify-between gap-2 text-xs font-bold">
                  <span>{t('match.goalSummaryTitle')}</span>
                  <span className="font-mono-num ltr-nums text-orange-600 dark:text-orange-400">
                    {homeClub.shortName} {match.homeGoals} - {match.awayGoals} {awayClub.shortName}
                  </span>
                </div>
                {allGoalEvents.length === 0 ? (
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {t('match.noGoalsYet')}
                  </p>
                ) : (
                  <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                    {allGoalEvents.map((g, i) => {
                      const isHomeGoal = g.teamId === homeClub.id;
                      const club = isHomeGoal ? homeClub : awayClub;
                      return (
                        <div
                          key={`${g.minute}-${g.playerName}-${i}`}
                          className="py-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <GoalScorerLine
                              minute={g.minute}
                              scorerName={g.playerName!}
                              assistName={g.assistName}
                              lang={lang}
                              size="sm"
                            />
                          </div>
                          <span className="text-[10px] font-mono-num font-semibold text-neutral-500 dark:text-neutral-400 shrink-0">
                            {club.shortName}
                            {g.scoreHome !== undefined && g.scoreAway !== undefined
                              ? ` · ${g.scoreHome}-${g.scoreAway}`
                              : ''}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {match.refereeReport && (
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
                      <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                        {t('ref.yellows')}
                      </div>
                    </div>
                    <div className="py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/35">
                      <div className="font-bold text-rose-600 dark:text-rose-400">
                        {match.refereeReport.redCards}
                      </div>
                      <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                        {t('ref.reds')}
                      </div>
                    </div>
                    <div className="py-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800/70">
                      <div className="font-bold">{match.refereeReport.penaltiesAwarded}</div>
                      <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                        {t('ref.pens')}
                      </div>
                    </div>
                    <div className="py-1.5 rounded-lg bg-orange-50 dark:bg-orange-950/35">
                      <div className="font-bold text-orange-600 dark:text-orange-400 ltr-nums">
                        {match.refereeReport.varChecks}/{match.refereeReport.varOverturns}
                      </div>
                      <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                        {t('ref.var')}
                      </div>
                    </div>
                  </div>
                </section>
              )}
            </div>
          )}
        </>
      )}

      {/* Manual Substitutions Overlay Sheet (zero page layout shift) */}
      {!match.finished && showSubsDrawer && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => {
            setShowSubsDrawer(false);
            setSelectedSubOutId(null);
          }}
        >
          <div
            className="w-full max-w-lg max-h-[82dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4 space-y-3 animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Users className="w-4 h-4 text-orange-500" aria-hidden="true" />
                <span>{t('match.subsPanelTitle')}</span>
                <span className="font-mono-num text-xs text-neutral-500">
                  ({userSubsUsed}/{maxSubs})
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowSubsDrawer(false);
                  setSelectedSubOutId(null);
                }}
                className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {userSubsUsed >= maxSubs ? (
              <p className="text-xs text-neutral-500 dark:text-neutral-400 py-4 text-center">
                {t('match.subsMaxed', { max: maxSubs })}
              </p>
            ) : !selectedSubOutId ? (
              <>
                <div className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                  {t('match.pickOutPlayer')}
                </div>
                <div className="grid grid-cols-2 gap-1.5 max-h-64 overflow-y-auto">
                  {userActivePlayers.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedSubOutId(p.id)}
                      className="px-2.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/70 hover:border-orange-500/60 text-start text-xs flex items-center justify-between gap-1.5 cursor-pointer"
                    >
                      <span className="truncate font-medium">
                        {p.position} · {p.name}
                      </span>
                      <span className="font-mono-num text-[10px] font-bold text-orange-600 dark:text-orange-400 shrink-0">
                        {p.rating}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-orange-600 dark:text-orange-400 truncate">
                    {t('match.pickInPlayer', {
                      name: userActivePlayers.find((p) => p.id === selectedSubOutId)?.name ?? '',
                    })}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedSubOutId(null)}
                    className="text-neutral-500 hover:underline shrink-0 cursor-pointer"
                  >
                    {t('match.cancelSub')}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5 max-h-64 overflow-y-auto">
                  {userBenchPlayers.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleConfirmSubstitution(p.id)}
                      className="px-2.5 py-2.5 rounded-xl border border-orange-500/35 bg-orange-500/10 hover:bg-orange-500/20 text-start text-xs flex items-center justify-between gap-1.5 cursor-pointer"
                    >
                      <span className="truncate font-semibold text-neutral-900 dark:text-white">
                        {p.position} · {p.name}
                      </span>
                      <span className="font-mono-num text-[10px] font-bold text-orange-600 dark:text-orange-400 shrink-0">
                        {p.rating}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Full Sideline Alerts Modal Sheet */}
      {showAlertsModal && allAlertsReversed.length > 0 && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowAlertsModal(false)}
        >
          <div
            className="w-full max-w-lg max-h-[75dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4 space-y-3 animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-amber-800 dark:text-amber-300">
                {t('match.matchAlertsTitle')}
              </span>
              <button
                type="button"
                onClick={() => setShowAlertsModal(false)}
                className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {allAlertsReversed.map((alert) => (
                <div
                  key={alert.id}
                  className="py-2.5 text-xs text-neutral-800 dark:text-neutral-200 flex items-start gap-2.5"
                >
                  <span className="font-mono-num font-bold text-orange-600 dark:text-orange-400 shrink-0 ltr-nums">
                    {alert.minute}&apos;
                  </span>
                  <span className="leading-snug">{lang === 'fa' ? alert.textFa : alert.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Thumb-Zone Match Control Bar (Pause/Resume + Pace + Skip to FT) */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg z-30 pb-safe bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border-t border-neutral-200 dark:border-neutral-800 px-3.5 py-2.5">
        {!match.finished ? (
          <div className="grid grid-cols-[1fr_auto_1fr] gap-2">
            <button
              type="button"
              onClick={() => {
                if (showPreMatch) {
                  handleStartFromPreMatch();
                } else {
                  setPlaying((p) => !p);
                }
              }}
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
                  <span>{showPreMatch ? t('match.kickOffMatch') : t('match.resume')}</span>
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

export const LiveMatchView = React.memo(LiveMatchViewInner);

interface CommentaryRowProps {
  event: LiveMatchState['events'][number];
  homeClub: Club;
  awayClub: Club;
  lang: 'en' | 'fa';
}

const CommentaryRow = React.memo<CommentaryRowProps>(({ event, homeClub, awayClub, lang }) => {
  const isGoal = event.type === 'goal';
  const isRed = event.type === 'red';
  const isVar = event.type === 'var';
  const isInjury = event.type === 'injury';
  const isPenalty = event.type === 'penalty';
  const isCard = event.type === 'yellow';
  const isSub = event.type === 'substitution';
  const isPeriod = event.type === 'halftime' || event.type === 'fulltime' || event.type === 'kickoff';
  const localizedText = useMemo(
    () => buildBroadcastCommentaryLine(event, homeClub, awayClub, lang),
    [event, homeClub, awayClub, lang]
  );

  return (
    <div
      className={`perf-row-stable px-4 py-3 flex items-start gap-3 text-sm ${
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
        {event.minute}&apos;
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        {isGoal && event.playerName && (
          <div>
            <GoalScorerLine
              minute={event.minute}
              scorerName={event.playerName}
              assistName={event.assistName}
              lang={lang}
              size="sm"
            />
          </div>
        )}
        <p className="text-neutral-800 dark:text-neutral-200 leading-relaxed text-xs">
          {localizedText}
        </p>
      </div>
    </div>
  );
});

interface StatRowProps {
  label: string;
  homeVal: string;
  awayVal: string;
  homePct: number;
}

const StatRow = React.memo<StatRowProps>(({ label, homeVal, awayVal, homePct }) => {
  const ratio = Math.max(0.04, Math.min(0.96, homePct / 100));
  return (
    <div className="space-y-1.5" dir="ltr">
      <div className="flex items-center justify-between text-xs">
        <span className="font-mono-num font-bold text-neutral-900 dark:text-white">{homeVal}</span>
        <span className="text-neutral-500 dark:text-neutral-400">{label}</span>
        <span className="font-mono-num font-bold text-neutral-900 dark:text-white">{awayVal}</span>
      </div>
      <div className="h-2 rounded-full bg-neutral-400 dark:bg-neutral-600 overflow-hidden">
        <div
          className="w-full h-full bg-orange-500 transition-transform duration-200 gpu-bar"
          style={{ transform: `scaleX(${ratio})` }}
        />
      </div>
    </div>
  );
});
