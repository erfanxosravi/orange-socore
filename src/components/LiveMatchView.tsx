import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  FastForward,
  Pause,
  Play,
  SkipForward,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { stadiumAudio } from '../engine/audioEngine';
import { buildBroadcastCommentaryLine } from '../engine/commentary';
import { translateAtmosphereLabel } from '../engine/i18n';
import { createLiveMatch, simulateRemainingMatch, stepLiveMatchMinute } from '../engine/matchSim';
import {
  deriveAudioCuesForEvent,
  getMatchAtmosphereProfile,
  type CrowdReactionType,
} from '../engine/stadiumAudioLogic';
import type { AudioSettings, Club, Fixture, LiveMatchState, StandingsRow } from '../engine/types';
import { AudioSettingsPanel } from './AudioSettingsPanel';
import { ClubCrest } from './ClubCrest';
import { useLanguage } from './LanguageContext';

interface LiveMatchViewProps {
  fixture: Fixture;
  homeClub: Club;
  awayClub: Club;
  userClubId: string;
  standings?: StandingsRow[];
  audioSettings: AudioSettings;
  onUpdateAudioSettings: (next: AudioSettings) => void;
  onFinishMatchday: (result: LiveMatchState) => void;
}

interface CrowdMoodState {
  statusMoodText: string;
  crowdEnergy: number;
  crowdReaction: CrowdReactionType;
}

export const LiveMatchView: React.FC<LiveMatchViewProps> = ({
  fixture,
  homeClub,
  awayClub,
  userClubId,
  standings = [],
  audioSettings,
  onUpdateAudioSettings,
  onFinishMatchday,
}) => {
  const { lang, t } = useLanguage();
  const [match, setMatch] = useState<LiveMatchState>(() =>
    createLiveMatch(fixture, homeClub, awayClub)
  );
  const [playing, setPlaying] = useState<boolean>(true);
  const [speedMs, setSpeedMs] = useState<number>(280);
  const [showAudioMixer, setShowAudioMixer] = useState<boolean>(false);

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
    crowdEnergy: atmosphereProfile.intensityBase,
    crowdReaction: 'steady',
  }));

  const feedTopRef = useRef<HTMLDivElement | null>(null);
  const lastProcessedCountRef = useRef<number>(0);
  const skipTriggeredRef = useRef<boolean>(false);

  // Start continuous stadium crowd bed + chant rhythm during live match
  useEffect(() => {
    stadiumAudio.startMatchBed(
      atmosphereProfile.chantStyle,
      atmosphereProfile.intensityBase,
      audioSettings
    );
    return () => {
      stadiumAudio.stopMatchBed();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fixture.id, atmosphereProfile.chantStyle, atmosphereProfile.intensityBase]);

  // Keep continuous gains synchronized with live slider adjustments
  useEffect(() => {
    stadiumAudio.updateSettings(audioSettings);
  }, [audioSettings]);

  // Step match minute-by-minute
  useEffect(() => {
    if (!playing || match.finished) return;
    const timer = window.setInterval(() => {
      setMatch((prev) => {
        if (prev.finished) return prev;
        return stepLiveMatchMinute(prev, homeClub, awayClub);
      });
    }, speedMs);

    return () => window.clearInterval(timer);
  }, [playing, speedMs, match.finished, homeClub, awayClub]);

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
          homeClub,
          awayClub,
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
          homeClub,
          awayClub,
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
  }, [match, homeClub, awayClub, atmosphereProfile, lang]);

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
    setMatch((prev) => simulateRemainingMatch(prev, homeClub, awayClub));
  };

  const handleToggleQuickMute = () => {
    onUpdateAudioSettings({
      ...audioSettings,
      muted: !audioSettings.muted,
    });
  };

  const awayPossession = 100 - match.homePossession;
  const displayedEvents = [...match.events].reverse();
  const homeGoalEvents = match.events.filter(
    (e) => e.type === 'goal' && e.teamId === homeClub.id
  );
  const awayGoalEvents = match.events.filter(
    (e) => e.type === 'goal' && e.teamId === awayClub.id
  );

  return (
    <div className="space-y-4 pb-20">
      {/* Broadcast Scorebug */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-3">
          <span className="truncate">
            {t('match.header', { md: match.matchday, stadium: homeClub.stadium })}
          </span>
          <span className="font-mono-num font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
            {match.finished ? (
              t('match.fullTime90')
            ) : (
              <span className="ltr-nums">{match.minute}&apos;</span>
            )}
          </span>
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2" dir="ltr">
          <div className="flex flex-col items-center text-center gap-2 min-w-0">
            <ClubCrest
              shortName={homeClub.shortName}
              primaryColor={homeClub.primaryColor}
              secondaryColor={homeClub.secondaryColor}
              size="lg"
            />
            <div className="min-w-0 w-full">
              <div className="font-display text-sm font-bold truncate">{homeClub.name}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {homeClub.id === userClubId ? t('match.youHome') : t('match.home')} ·{' '}
                <span className="ltr-nums">{homeClub.formation}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center shrink-0">
            <div className="font-display font-mono-num ltr-nums text-3xl font-extrabold tracking-tight px-3.5 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 whitespace-nowrap">
              {match.homeGoals} - {match.awayGoals}
            </div>
            <div className="w-full max-w-[100px] h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden mt-2.5">
              <div
                className="h-full bg-emerald-600 transition-all duration-150"
                style={{ width: `${Math.round((match.minute / 90) * 100)}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col items-center text-center gap-2 min-w-0">
            <ClubCrest
              shortName={awayClub.shortName}
              primaryColor={awayClub.primaryColor}
              secondaryColor={awayClub.secondaryColor}
              size="lg"
            />
            <div className="min-w-0 w-full">
              <div className="font-display text-sm font-bold truncate">{awayClub.name}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {awayClub.id === userClubId ? t('match.youAway') : t('match.away')} ·{' '}
                <span className="ltr-nums">{awayClub.formation}</span>
              </div>
            </div>
          </div>
        </div>

        {(homeGoalEvents.length > 0 || awayGoalEvents.length > 0) && (
          <div
            className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-300"
            dir="ltr"
          >
            <div className="text-right space-y-0.5 min-w-0">
              {homeGoalEvents.map((g, i) => (
                <div key={i} className="truncate">
                  {g.playerName}{' '}
                  <span className="font-mono-num text-emerald-600 dark:text-emerald-400">
                    {g.minute}&apos;
                  </span>
                </div>
              ))}
            </div>
            <div className="text-left space-y-0.5 min-w-0">
              {awayGoalEvents.map((g, i) => (
                <div key={i} className="truncate">
                  {g.playerName}{' '}
                  <span className="font-mono-num text-emerald-600 dark:text-emerald-400">
                    {g.minute}&apos;
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Dynamic Stadium Atmosphere & Quick Audio Strip */}
        <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex items-center gap-2 text-[11px] font-semibold">
              <span className="text-emerald-600 dark:text-emerald-400 truncate">
                {translateAtmosphereLabel(atmosphereProfile.atmosphereLabel, lang)}
              </span>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                ·
              </span>
              <span className="font-mono-num text-slate-500 dark:text-slate-400 shrink-0">
                {t('match.noisePct', { pct: Math.round(crowdMood.crowdEnergy * 100) })}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleToggleQuickMute}
                aria-label={audioSettings.muted ? t('match.unmuteAria') : t('match.muteAria')}
                aria-pressed={audioSettings.muted}
                className={`min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                  audioSettings.muted
                    ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                {audioSettings.muted ? (
                  <VolumeX className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowAudioMixer((v) => !v)}
                aria-expanded={showAudioMixer}
                aria-label={t('match.openMixerAria')}
                className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  showAudioMixer
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('match.audio')}</span>
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
            {crowdMood.statusMoodText}
          </p>

          <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                crowdMood.crowdReaction === 'home-boo' ||
                crowdMood.crowdReaction === 'home-defeat-boo'
                  ? 'bg-amber-500'
                  : crowdMood.crowdReaction === 'quiet-shock'
                    ? 'bg-slate-400'
                    : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.max(12, Math.round(crowdMood.crowdEnergy * 100))}%` }}
            />
          </div>
        </div>
      </section>

      {/* Inline Matchday Audio Mixer */}
      {showAudioMixer && (
        <section aria-label={t('match.audioMixerAria')}>
          <AudioSettingsPanel
            settings={audioSettings}
            onChange={onUpdateAudioSettings}
            onTestSound={() => stadiumAudio.playPreviewGoalCelebration(audioSettings)}
            compact
          />
        </section>
      )}

      {/* Match Statistics */}
      <section
        className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-4 space-y-3.5"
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

      {/* Minute-by-Minute Commentary */}
      <section
        className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden"
        aria-label={t('match.commentaryAria')}
      >
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-semibold text-sm">{t('match.liveCommentary')}</h3>
          <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
            {t('match.eventsCount', { count: match.events.length })}
          </span>
        </div>
        <div className="max-h-[280px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
          <div ref={feedTopRef} />
          {displayedEvents.map((ev, idx) => {
            const isGoal = ev.type === 'goal';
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
                    ? 'bg-emerald-50/80 dark:bg-emerald-950/35'
                    : isPenalty
                      ? 'bg-amber-50/80 dark:bg-amber-950/35'
                      : isPeriod
                        ? 'bg-slate-50 dark:bg-slate-800/40 font-medium'
                        : ''
                }`}
              >
                <span
                  className={`font-mono-num ltr-nums text-xs font-bold w-8 shrink-0 pt-0.5 ${
                    isGoal
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : isPenalty || isCard
                        ? 'text-amber-600 dark:text-amber-400'
                        : isSub
                          ? 'text-sky-600 dark:text-sky-400'
                          : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {ev.minute}&apos;
                </span>
                <p className="text-slate-800 dark:text-slate-200 leading-relaxed text-xs">
                  {localizedText}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Thumb-Zone Match Control Bar */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg z-30 pb-safe bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-3.5 py-2.5">
        {!match.finished ? (
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 active:scale-[0.98] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-transform cursor-pointer"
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
              onClick={() => setSpeedMs((s) => (s === 280 ? 85 : 280))}
              className="h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 active:scale-[0.98] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-transform cursor-pointer"
            >
              <FastForward className="w-4 h-4" aria-hidden="true" />
              <span>{speedMs === 280 ? t('match.speed1x') : t('match.speed3x')}</span>
            </button>

            <button
              type="button"
              onClick={handleSkip}
              aria-label={t('match.skipAria')}
              className="h-11 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 active:scale-[0.98] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-transform cursor-pointer"
            >
              <SkipForward className="w-4 h-4" aria-hidden="true" />
              <span>{t('match.skip')}</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onFinishMatchday(match)}
            className="w-full h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-transform cursor-pointer"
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
        <span className="font-mono-num font-bold">{homeVal}</span>
        <span className="text-slate-500 dark:text-slate-400">{label}</span>
        <span className="font-mono-num font-bold">{awayVal}</span>
      </div>
      <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
        <div
          className="bg-emerald-600 transition-all duration-200"
          style={{ width: `${Math.max(4, Math.min(96, homePct))}%` }}
        />
        <div className="flex-1 bg-slate-400 dark:bg-slate-600" />
      </div>
    </div>
  );
};
