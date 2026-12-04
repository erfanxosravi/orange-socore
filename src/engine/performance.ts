export type PerformanceTier = 'high' | 'balanced' | 'battery-saver';

export interface DeviceHardwareProfile {
  hardwareConcurrency: number;
  deviceMemoryGb: number;
  isCoarsePointer: boolean;
  prefersReducedMotion: boolean;
  saveData: boolean;
}

export interface AdaptivePerformanceBudget {
  tier: PerformanceTier;
  useBackdropBlur: boolean;
  simplifyShadows: boolean;
  initialSearchBatchSize: number;
  searchBatchStep: number;
  maxLiveCommentaryRows: number;
  idlePreloadDelayMs: number;
  saveDebounceMs: number;
  enableFrameMonitor: boolean;
}

export interface FrameTimingStats {
  sampleCount: number;
  avgFrameMs: number;
  avgFps: number;
  p95FrameMs: number;
  droppedFrames: number;
}

export function detectHardwareCapabilities(): DeviceHardwareProfile {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      hardwareConcurrency: 8,
      deviceMemoryGb: 8,
      isCoarsePointer: false,
      prefersReducedMotion: false,
      saveData: false,
    };
  }

  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };

  const hardwareConcurrency =
    typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0
      ? nav.hardwareConcurrency
      : 4;
  const deviceMemoryGb =
    typeof nav.deviceMemory === 'number' && nav.deviceMemory > 0 ? nav.deviceMemory : 4;

  let isCoarsePointer = false;
  let prefersReducedMotion = false;
  try {
    isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  } catch {
    // Ignore matchMedia issues in restricted webviews
  }

  const saveData = Boolean(nav.connection?.saveData);

  return {
    hardwareConcurrency,
    deviceMemoryGb,
    isCoarsePointer,
    prefersReducedMotion,
    saveData,
  };
}

export function classifyDevicePerformanceTier(profile: DeviceHardwareProfile): PerformanceTier {
  if (
    profile.saveData ||
    profile.prefersReducedMotion ||
    profile.hardwareConcurrency <= 2 ||
    profile.deviceMemoryGb <= 2
  ) {
    return 'battery-saver';
  }

  if (
    profile.isCoarsePointer ||
    profile.hardwareConcurrency <= 6 ||
    profile.deviceMemoryGb <= 4
  ) {
    return 'balanced';
  }

  return 'high';
}

export function resolveAdaptiveBudget(tier: PerformanceTier): AdaptivePerformanceBudget {
  if (tier === 'battery-saver') {
    return {
      tier,
      useBackdropBlur: false,
      simplifyShadows: true,
      initialSearchBatchSize: 18,
      searchBatchStep: 18,
      maxLiveCommentaryRows: 32,
      idlePreloadDelayMs: 900,
      saveDebounceMs: 650,
      enableFrameMonitor: true,
    };
  }

  if (tier === 'balanced') {
    return {
      tier,
      useBackdropBlur: false,
      simplifyShadows: false,
      initialSearchBatchSize: 24,
      searchBatchStep: 24,
      maxLiveCommentaryRows: 48,
      idlePreloadDelayMs: 450,
      saveDebounceMs: 450,
      enableFrameMonitor: true,
    };
  }

  return {
    tier: 'high',
    useBackdropBlur: true,
    simplifyShadows: false,
    initialSearchBatchSize: 30,
    searchBatchStep: 30,
    maxLiveCommentaryRows: 64,
    idlePreloadDelayMs: 250,
    saveDebounceMs: 320,
    enableFrameMonitor: false,
  };
}

export function computeFrameStats(frameDeltasMs: readonly number[]): FrameTimingStats {
  const valid = frameDeltasMs.filter((d) => Number.isFinite(d) && d > 0 && d < 1000);
  if (valid.length === 0) {
    return {
      sampleCount: 0,
      avgFrameMs: 16.67,
      avgFps: 60,
      p95FrameMs: 16.67,
      droppedFrames: 0,
    };
  }

  const sum = valid.reduce((acc, v) => acc + v, 0);
  const avgFrameMs = Number((sum / valid.length).toFixed(2));
  const avgFps = Math.min(120, Math.max(1, Math.round(1000 / avgFrameMs)));
  const sorted = [...valid].sort((a, b) => a - b);
  const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
  const p95FrameMs = Number(sorted[p95Idx].toFixed(2));
  const droppedFrames = valid.filter((d) => d > 25).length;

  return {
    sampleCount: valid.length,
    avgFrameMs,
    avgFps,
    p95FrameMs,
    droppedFrames,
  };
}

export function applyPerformanceTierToRoot(tier: PerformanceTier): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.perfTier = tier;
}

export function scheduleIdleWork(fn: () => void, timeoutMs = 450): () => void {
  if (typeof window === 'undefined') {
    fn();
    return () => {};
  }

  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };

  if (typeof win.requestIdleCallback === 'function') {
    const id = win.requestIdleCallback(fn, { timeout: timeoutMs });
    return () => win.cancelIdleCallback?.(id);
  }

  const id = window.setTimeout(fn, Math.min(200, timeoutMs));
  return () => window.clearTimeout(id);
}

/**
 * Lightweight adaptive frame-rate monitor.
 * Samples rAF deltas in short bursts only while visible; automatically lowers tier
 * to 'battery-saver' if sustained frame times indicate mobile thermal throttling or GPU load.
 */
export function startAdaptiveFrameMonitor(
  initialTier: PerformanceTier,
  onTierChange: (nextTier: PerformanceTier, stats: FrameTimingStats) => void
): () => void {
  if (typeof window === 'undefined' || typeof requestAnimationFrame !== 'function') {
    return () => {};
  }

  let activeTier: PerformanceTier = initialTier;
  let stopped = false;
  let rafId = 0;
  let burstTimer: number | null = null;
  let lastTs = 0;
  const samples: number[] = [];

  const stopRaf = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const runBurst = () => {
    if (stopped || activeTier === 'battery-saver') return;
    if (typeof document !== 'undefined' && document.hidden) return;
    samples.length = 0;
    lastTs = 0;

    const tick = (ts: number) => {
      if (stopped || (typeof document !== 'undefined' && document.hidden)) {
        stopRaf();
        return;
      }
      if (lastTs > 0) {
        const dt = ts - lastTs;
        if (dt > 0 && dt < 250) {
          samples.push(dt);
        }
      }
      lastTs = ts;

      if (samples.length >= 45) {
        stopRaf();
        const stats = computeFrameStats(samples);
        if (stats.avgFps < 40 || stats.p95FrameMs > 36) {
          activeTier = 'battery-saver';
          applyPerformanceTierToRoot(activeTier);
          onTierChange(activeTier, stats);
          return;
        }
        burstTimer = window.setTimeout(runBurst, 8000);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
  };

  const onVisibility = () => {
    if (typeof document !== 'undefined' && document.hidden) {
      stopRaf();
      if (burstTimer !== null) {
        window.clearTimeout(burstTimer);
        burstTimer = null;
      }
    } else if (!stopped && activeTier !== 'battery-saver') {
      if (burstTimer !== null) window.clearTimeout(burstTimer);
      burstTimer = window.setTimeout(runBurst, 1500);
    }
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibility);
  }
  burstTimer = window.setTimeout(runBurst, 1200);

  return () => {
    stopped = true;
    stopRaf();
    if (burstTimer !== null) {
      window.clearTimeout(burstTimer);
      burstTimer = null;
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibility);
    }
  };
}
