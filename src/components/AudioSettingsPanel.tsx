import React from 'react';
import {
  Bell,
  Megaphone,
  Mic,
  Music,
  Play,
  RotateCcw,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { TranslationKey } from '../engine/i18n';
import { DEFAULT_AUDIO_SETTINGS } from '../engine/stadiumAudioLogic';
import type { AudioSettings } from '../engine/types';
import { useLanguage } from './LanguageContext';

interface AudioSettingsPanelProps {
  settings: AudioSettings;
  onChange: (next: AudioSettings) => void;
  onTestSound?: () => void;
  compact?: boolean;
}

type AudioChannelKey = keyof Omit<AudioSettings, 'muted'>;

interface ChannelMeta {
  key: AudioChannelKey;
  labelKey: TranslationKey;
  hintKey: TranslationKey;
  icon: React.FC<{ className?: string }>;
}

const CHANNELS: ChannelMeta[] = [
  {
    key: 'crowd',
    labelKey: 'audio.chCrowd',
    hintKey: 'audio.chCrowdHint',
    icon: Users,
  },
  {
    key: 'commentary',
    labelKey: 'audio.chCommentary',
    hintKey: 'audio.chCommentaryHint',
    icon: Mic,
  },
  {
    key: 'announcer',
    labelKey: 'audio.chAnnouncer',
    hintKey: 'audio.chAnnouncerHint',
    icon: Megaphone,
  },
  {
    key: 'referee',
    labelKey: 'audio.chReferee',
    hintKey: 'audio.chRefereeHint',
    icon: Bell,
  },
  {
    key: 'sfx',
    labelKey: 'audio.chSfx',
    hintKey: 'audio.chSfxHint',
    icon: Zap,
  },
  {
    key: 'music',
    labelKey: 'audio.chMusic',
    hintKey: 'audio.chMusicHint',
    icon: Music,
  },
];

export const AudioSettingsPanel: React.FC<AudioSettingsPanelProps> = ({
  settings,
  onChange,
  onTestSound,
  compact = false,
}) => {
  const { t } = useLanguage();

  const handleChannelChange = (key: AudioChannelKey, value: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(value)));
    onChange({
      ...settings,
      [key]: clamped,
    });
  };

  const handleToggleMute = () => {
    onChange({
      ...settings,
      muted: !settings.muted,
    });
  };

  const handleReset = () => {
    onChange({ ...DEFAULT_AUDIO_SETTINGS });
  };

  return (
    <div className="space-y-3">
      {/* Master Control Row */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                settings.muted
                  ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                  : 'bg-emerald-600/12 text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {settings.muted ? (
                <VolumeX className="w-4.5 h-4.5" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4.5 h-4.5" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-sm truncate">{t('audio.masterTitle')}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {settings.muted
                  ? t('audio.allMuted')
                  : t('audio.activeSummary', { crowd: settings.crowd, sfx: settings.sfx })}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleMute}
            aria-pressed={settings.muted}
            className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold shrink-0 transition-colors active:scale-[0.97] cursor-pointer ${
              settings.muted
                ? 'bg-rose-600 text-white'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
          >
            {settings.muted ? t('audio.muted') : t('audio.soundOn')}
          </button>
        </div>

        <div className="flex items-center gap-2">
          {onTestSound && (
            <button
              type="button"
              onClick={onTestSound}
              className="flex-1 min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700/70 active:scale-[0.98] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-transform cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>{t('audio.preview')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            aria-label={t('audio.resetAria')}
            className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700/70 active:scale-[0.98] text-xs font-semibold inline-flex items-center justify-center gap-1.5 text-slate-600 dark:text-slate-300 transition-transform cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('audio.reset')}</span>
          </button>
        </div>
      </div>

      {/* 6 Independent Audio Channel Sliders */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
        {CHANNELS.map((ch) => {
          const Icon = ch.icon;
          const val = settings[ch.key];
          const label = t(ch.labelKey);
          const hint = t(ch.hintKey);
          const inputId = `audio-slider-${compact ? 'live-' : ''}${ch.key}`;
          return (
            <div key={ch.key} className="px-4 py-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={inputId}
                  className="flex items-center gap-2.5 min-w-0 cursor-pointer"
                >
                  <Icon
                    className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {label}
                    </div>
                    {!compact && (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {hint}
                      </div>
                    )}
                  </div>
                </label>
                <span className="font-mono-num text-xs font-bold text-emerald-600 dark:text-emerald-400 shrink-0 ltr-nums">
                  {settings.muted ? '0%' : `${val}%`}
                </span>
              </div>

              <div className="min-h-[32px] flex items-center" dir="ltr">
                <input
                  id={inputId}
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={val}
                  aria-label={label}
                  onChange={(e) => handleChannelChange(ch.key, Number(e.target.value))}
                  className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-emerald-600 bg-slate-200 dark:bg-slate-800"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
