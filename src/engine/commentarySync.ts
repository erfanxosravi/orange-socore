import type {
  AppLanguage,
  MatchEventType,
  MatchSpeedMultiplier,
  MatchSpeedPreset,
  MatchSpeedSettings,
} from './types';

export interface MatchSpeedConfig {
  preset: MatchSpeedPreset;
  baseMsPerMinute: number;
  /** Minimum event priority spoken at this speed (0 = all, 1 = standard, 2 = key highlights) */
  minSpeechPriority: number;
  /** Maximum extra sync hold after a critical event so commentator finishes naturally */
  maxSyncHoldMs: number;
}

export const BASE_1X_MS_PER_MINUTE = 680;
export const BASE_1X_MAX_SYNC_HOLD_MS = 2400;
export const MATCH_SPEED_MULTIPLIERS: readonly MatchSpeedMultiplier[] = [
  1,
  1.25,
  1.5,
  1.75,
  2,
  4,
];
export const DEFAULT_MATCH_SPEED_MULTIPLIER: MatchSpeedMultiplier = 1.5;

export interface MatchSpeedOptionMeta {
  value: MatchSpeedMultiplier;
  shortLabel: string;
  labelEn: string;
  labelFa: string;
}

export const MATCH_SPEED_OPTIONS: readonly MatchSpeedOptionMeta[] = [
  { value: 1, shortLabel: '1.00x', labelEn: 'Normal Speed', labelFa: 'سرعت عادی' },
  { value: 1.25, shortLabel: '1.25x', labelEn: 'Slightly Faster', labelFa: 'کمی سریع‌تر' },
  { value: 1.5, shortLabel: '1.50x', labelEn: 'Fast', labelFa: 'سریع' },
  { value: 1.75, shortLabel: '1.75x', labelEn: 'Very Fast', labelFa: 'بسیار سریع' },
  { value: 2, shortLabel: '2.00x', labelEn: 'Double Speed', labelFa: 'سرعت دوبرابر' },
  { value: 4, shortLabel: '4.00x', labelEn: 'Ultra Fast', labelFa: 'فوق‌سریع' },
];

export const MIN_CUSTOM_SPEED_MS = 140;
export const MAX_CUSTOM_SPEED_MS = 1600;
export const INTER_SENTENCE_PAUSE_MS = 380;

export function normalizeMatchSpeedMultiplier(value?: number | null): MatchSpeedMultiplier {
  if (typeof value === 'number') {
    const exact = MATCH_SPEED_MULTIPLIERS.find((m) => Math.abs(m - value) < 0.001);
    if (exact !== undefined) return exact;
  }
  return DEFAULT_MATCH_SPEED_MULTIPLIER;
}

export function getNextMatchSpeedMultiplier(
  current: MatchSpeedMultiplier
): MatchSpeedMultiplier {
  const normalized = normalizeMatchSpeedMultiplier(current);
  const idx = MATCH_SPEED_MULTIPLIERS.indexOf(normalized);
  return MATCH_SPEED_MULTIPLIERS[(idx + 1) % MATCH_SPEED_MULTIPLIERS.length];
}

export function formatMatchSpeedMultiplier(value?: number | null): string {
  return `${normalizeMatchSpeedMultiplier(value).toFixed(2)}x`;
}

export const DEFAULT_MATCH_SPEED_SETTINGS: MatchSpeedSettings = {
  preset: 'normal',
  customMsPerMinute: Math.round(BASE_1X_MS_PER_MINUTE / DEFAULT_MATCH_SPEED_MULTIPLIER),
  multiplier: DEFAULT_MATCH_SPEED_MULTIPLIER,
};

export const MATCH_SPEED_CONFIGS: Record<Exclude<MatchSpeedPreset, 'custom'>, MatchSpeedConfig> = {
  slow: {
    preset: 'slow',
    baseMsPerMinute: 1150,
    minSpeechPriority: 0,
    maxSyncHoldMs: 3400,
  },
  normal: {
    preset: 'normal',
    baseMsPerMinute: Math.round(BASE_1X_MS_PER_MINUTE / DEFAULT_MATCH_SPEED_MULTIPLIER),
    minSpeechPriority: 1,
    maxSyncHoldMs: Math.round(BASE_1X_MAX_SYNC_HOLD_MS / DEFAULT_MATCH_SPEED_MULTIPLIER),
  },
  fast: {
    preset: 'fast',
    baseMsPerMinute: 320,
    minSpeechPriority: 2,
    maxSyncHoldMs: 950,
  },
};

export function clampCustomSpeedMs(ms: number): number {
  if (!Number.isFinite(ms)) return DEFAULT_MATCH_SPEED_SETTINGS.customMsPerMinute;
  return Math.max(MIN_CUSTOM_SPEED_MS, Math.min(MAX_CUSTOM_SPEED_MS, Math.round(ms)));
}

export function normalizeMatchSpeedSettings(
  partial?: Partial<MatchSpeedSettings> | null
): MatchSpeedSettings {
  const preset: MatchSpeedPreset =
    partial?.preset === 'slow' ||
    partial?.preset === 'normal' ||
    partial?.preset === 'fast' ||
    partial?.preset === 'custom'
      ? partial.preset
      : DEFAULT_MATCH_SPEED_SETTINGS.preset;

  return {
    preset,
    customMsPerMinute: clampCustomSpeedMs(
      partial?.customMsPerMinute ?? DEFAULT_MATCH_SPEED_SETTINGS.customMsPerMinute
    ),
    multiplier: normalizeMatchSpeedMultiplier(partial?.multiplier),
  };
}

export function resolveMatchSpeedConfig(settings: MatchSpeedSettings): MatchSpeedConfig {
  if (settings.preset === 'normal') {
    const multiplier = normalizeMatchSpeedMultiplier(settings.multiplier);
    const minSpeechPriority = multiplier >= 4 ? 3 : multiplier >= 2 ? 2 : 1;
    return {
      preset: 'normal',
      baseMsPerMinute: Math.round(BASE_1X_MS_PER_MINUTE / multiplier),
      minSpeechPriority,
      maxSyncHoldMs: Math.round(BASE_1X_MAX_SYNC_HOLD_MS / multiplier),
    };
  }
  if (settings.preset !== 'custom') {
    return MATCH_SPEED_CONFIGS[settings.preset];
  }
  const ms = clampCustomSpeedMs(settings.customMsPerMinute);
  const minSpeechPriority = ms >= 950 ? 0 : ms >= 460 ? 1 : 2;
  const maxSyncHoldMs = ms >= 950 ? 3200 : ms >= 460 ? 2200 : 1000;
  return {
    preset: 'custom',
    baseMsPerMinute: ms,
    minSpeechPriority,
    maxSyncHoldMs,
  };
}

/**
 * Returns commentary priority tier:
 * 3 = Critical (goal, penalty, fulltime)
 * 2 = High (woodwork, save, kickoff, halftime, yellow)
 * 1 = Medium (freekick, corner, substitution, miss)
 * 0 = Low (tackle, pass)
 */
export function getEventCommentaryPriority(type: MatchEventType): number {
  switch (type) {
    case 'goal':
    case 'penalty':
    case 'red':
    case 'var':
    case 'fulltime':
      return 3;
    case 'woodwork':
    case 'save':
    case 'kickoff':
    case 'halftime':
    case 'yellow':
    case 'injury':
      return 2;
    case 'freekick':
    case 'corner':
    case 'substitution':
    case 'miss':
    case 'offside':
    case 'handball':
      return 1;
    case 'tackle':
    case 'pass':
    default:
      return 0;
  }
}

export function shouldSpeakEventAtSpeed(
  eventType: MatchEventType,
  settings: MatchSpeedSettings
): boolean {
  const cfg = resolveMatchSpeedConfig(settings);
  return getEventCommentaryPriority(eventType) >= cfg.minSpeechPriority;
}

/**
 * Estimates spoken duration in milliseconds, including natural sentence pauses
 * around punctuation so the simulation can give the commentator time to finish.
 */
export function estimateSpeechDurationMs(
  text: string,
  rate = 1.0,
  lang: AppLanguage = 'en'
): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const safeRate = Math.max(0.75, Math.min(1.3, rate));
  const words = trimmed.split(/\s+/).filter(Boolean).length;
  const msPerWord = lang === 'fa' ? 410 : 370;
  const punctuationMatches = trimmed.match(/[.!?،؛—–]/g);
  const pauseBonus = (punctuationMatches ? punctuationMatches.length : 0) * 190;
  const raw = (words * msPerWord) / safeRate + pauseBonus + 240;
  return Math.max(900, Math.min(5400, Math.round(raw)));
}

export interface QueuedCommentaryItem {
  id: string;
  text: string;
  channel: 'announcer' | 'commentary';
  rate: number;
  pitch: number;
  priority: number;
  energyGain: number;
  minute: number;
  estimatedDurationMs: number;
}

export type EnqueueDecision =
  | { action: 'play_now'; item: QueuedCommentaryItem }
  | { action: 'interrupt'; item: QueuedCommentaryItem }
  | { action: 'queued'; item: QueuedCommentaryItem; queueDepth: number }
  | { action: 'dropped'; reason: 'low_priority' | 'queue_full' | 'stale' };

/**
 * Pure, deterministic smart commentary queue manager.
 * - Prevents multiple commentary lines from overlapping.
 * - Prioritizes critical events (goals, penalties, fulltime) over lower-priority chatter.
 * - Drops stale queued lines so commentary never falls behind live match time.
 */
export class CommentaryQueueManager {
  private queue: QueuedCommentaryItem[] = [];
  private activeItem: QueuedCommentaryItem | null = null;
  private readonly maxQueueSize = 2;

  public getActive(): QueuedCommentaryItem | null {
    return this.activeItem;
  }

  public getQueueLength(): number {
    return this.queue.length;
  }

  public getQueuedItems(): readonly QueuedCommentaryItem[] {
    return this.queue;
  }

  public clear(): void {
    this.queue = [];
    this.activeItem = null;
  }

  public markFinished(): void {
    this.activeItem = null;
  }

  public pruneStale(currentMinute: number): number {
    const before = this.queue.length;
    this.queue = this.queue.filter((item) => {
      const maxLag = item.priority >= 3 ? 5 : item.priority >= 2 ? 3 : 2;
      return currentMinute - item.minute <= maxLag;
    });
    return before - this.queue.length;
  }

  public enqueue(item: QueuedCommentaryItem, currentMinute: number): EnqueueDecision {
    this.pruneStale(currentMinute);

    // If nothing is currently speaking, play immediately
    if (!this.activeItem) {
      this.activeItem = item;
      return { action: 'play_now', item };
    }

    // Critical/high event interrupts lower-priority chatter immediately (e.g. Goal interrupts pass/miss/save)
    if (item.priority >= 3 && item.priority > this.activeItem.priority) {
      // Keep only critical items in queue, drop minor backlog
      this.queue = this.queue.filter((q) => q.priority >= 3);
      this.activeItem = item;
      return { action: 'interrupt', item };
    }

    // Don't queue low-priority chatter while commentator is already speaking
    if (item.priority <= 1 && this.activeItem.priority >= 2) {
      return { action: 'dropped', reason: 'low_priority' };
    }

    // Insert into bounded priority queue (highest priority first, then most recent)
    if (this.queue.length < this.maxQueueSize) {
      this.queue.push(item);
      this.sortQueue();
      return { action: 'queued', item, queueDepth: this.queue.length };
    }

    // Queue full: replace lowest-priority item if incoming is strictly more important (or equal & critical)
    const lowestIdx = this.queue.length - 1;
    const lowest = this.queue[lowestIdx];
    if (item.priority > lowest.priority || (item.priority >= 3 && lowest.priority <= 3)) {
      this.queue[lowestIdx] = item;
      this.sortQueue();
      return { action: 'queued', item, queueDepth: this.queue.length };
    }

    return { action: 'dropped', reason: 'queue_full' };
  }

  public popNext(currentMinute: number): QueuedCommentaryItem | null {
    this.pruneStale(currentMinute);
    if (this.queue.length === 0) {
      this.activeItem = null;
      return null;
    }
    const next = this.queue.shift() ?? null;
    this.activeItem = next;
    return next;
  }

  private sortQueue(): void {
    this.queue.sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      return b.minute - a.minute;
    });
  }
}

export interface AdaptiveTickInput {
  speedSettings: MatchSpeedSettings;
  latestEventType?: MatchEventType;
  isCommentaryActive: boolean;
  estimatedRemainingSpeechMs: number;
  queuedCommentaryCount: number;
  audioMutedOrSilent: boolean;
}

/**
 * Calculates how long LiveMatchView should wait before stepping to the next match minute.
 * Gives the commentator enough breathing room to describe goals, penalties, saves, and woodwork
 * naturally without letting commentary fall behind gameplay.
 */
export function getAdaptiveTickDelayMs(input: AdaptiveTickInput): number {
  const cfg = resolveMatchSpeedConfig(input.speedSettings);
  const base = cfg.baseMsPerMinute;
  const eventPriority = input.latestEventType
    ? getEventCommentaryPriority(input.latestEventType)
    : 0;

  // Muted / silent commentary still gets a crisp visual reading beat on major events, scaled cleanly by speed
  const speedMultiplier =
    input.speedSettings.preset === 'normal'
      ? normalizeMatchSpeedMultiplier(input.speedSettings.multiplier)
      : 1;
  const speedScale = speedMultiplier >= 1.5 ? 1.5 / speedMultiplier : 1;

  if (input.audioMutedOrSilent) {
    if (eventPriority >= 3) {
      return Math.round(base + Math.min(cfg.maxSyncHoldMs * 0.45, 950) * speedScale);
    }
    if (eventPriority === 2) {
      return Math.round(base + Math.min(cfg.maxSyncHoldMs * 0.2, 420) * speedScale);
    }
    return base;
  }

  let syncWait = 0;

  // Give critical and high-priority events natural finish room without bottlenecking 2x / 4x speeds
  if (eventPriority >= 3) {
    syncWait =
      Math.max(
        input.estimatedRemainingSpeechMs + INTER_SENTENCE_PAUSE_MS,
        cfg.preset === 'fast' ? 650 : 1550
      ) * speedScale;
  } else if (eventPriority === 2) {
    syncWait =
      Math.max(
        input.estimatedRemainingSpeechMs * 0.8 + 260,
        cfg.preset === 'fast' ? 280 : 820
      ) * speedScale;
  } else if (input.isCommentaryActive && input.estimatedRemainingSpeechMs > 300) {
    syncWait = Math.min(input.estimatedRemainingSpeechMs * 0.65, cfg.maxSyncHoldMs * 0.6) * speedScale;
  }

  if (input.queuedCommentaryCount > 0) {
    syncWait += Math.min(600, input.queuedCommentaryCount * 320) * speedScale;
  }

  const clampedHold = Math.min(cfg.maxSyncHoldMs, Math.max(0, Math.round(syncWait)));
  return Math.max(base, clampedHold > 0 ? Math.round(base * 0.65 + clampedHold) : base);
}
