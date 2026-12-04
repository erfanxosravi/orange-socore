import React, { useEffect } from 'react';
import {
  Ambulance,
  ArrowLeftRight,
  Check,
  Heart,
  Info,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import { FORMATION_LIST } from '../engine/formations';
import { translateHarmonyTier } from '../engine/i18n';
import { getInjuryMeta } from '../engine/injuriesAndMorale';
import type { FormationId, Player } from '../engine/types';
import { useLanguage } from './LanguageContext';
import { getOvrCircleClass } from './playerUi';

interface BottomSheetFrameProps {
  open: boolean;
  title: string;
  onClose: () => void;
  testId?: string;
  children: React.ReactNode;
}

const BottomSheetFrame: React.FC<BottomSheetFrameProps> = ({
  open,
  title,
  onClose,
  testId,
  children,
}) => {
  const { t } = useLanguage();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-testid={testId}
        className="w-full max-w-lg max-h-[82dvh] overflow-y-auto bg-white dark:bg-neutral-900 rounded-t-3xl border-t border-neutral-200 dark:border-neutral-800 px-4 pt-2.5 pb-6 pb-safe space-y-4 animate-sheet-up shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-neutral-300 dark:bg-neutral-700 mx-auto" aria-hidden="true" />
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-neutral-900 dark:text-white truncate">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('setup.closePreview')}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

interface FormationPickerSheetProps {
  open: boolean;
  currentFormation: FormationId;
  recommendedFormation: FormationId;
  onSelect: (formation: FormationId) => void;
  onClose: () => void;
}

export const FormationPickerSheet: React.FC<FormationPickerSheetProps> = ({
  open,
  currentFormation,
  recommendedFormation,
  onSelect,
  onClose,
}) => {
  const { t } = useLanguage();

  return (
    <BottomSheetFrame
      open={open}
      title={t('tactics.formation')}
      onClose={onClose}
      testId="formation-picker-sheet"
    >
      <div className="grid grid-cols-3 gap-2" dir="ltr">
        {FORMATION_LIST.map((f) => {
          const isActive = f === currentFormation;
          const isRecommended = f === recommendedFormation && f !== currentFormation;
          return (
            <button
              key={f}
              type="button"
              onClick={() => {
                onSelect(f);
                onClose();
              }}
              aria-pressed={isActive}
              className={`min-h-[54px] px-2 py-2 rounded-xl border font-mono-num flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                isActive
                  ? 'border-orange-500 bg-orange-500 text-white shadow-xs'
                  : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 text-neutral-900 dark:text-neutral-100 hover:border-neutral-400 dark:hover:border-neutral-600'
              }`}
            >
              <span className="text-sm font-bold leading-none flex items-center gap-1">
                {f}
                {isActive && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
              </span>
              {isRecommended && (
                <span className="text-[10px] font-sans font-medium text-neutral-500 dark:text-neutral-400">
                  {t('tactics.bestFitTag')}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </BottomSheetFrame>
  );
};

interface HarmonyDetailsSheetProps {
  open: boolean;
  ratings: { overall: number; attack: number; midfield: number; defense: number };
  harmony: { harmonyScore: number; tierLabel: string; avgBonus: number };
  xiEffects: {
    positivePairsOnPitch: number;
    conflictPairsOnPitch: number;
    chemistryMod: number;
    passingCoordBonus: number;
  };
  onOpenRelationships: () => void;
  onClose: () => void;
}

export const HarmonyDetailsSheet: React.FC<HarmonyDetailsSheetProps> = ({
  open,
  ratings,
  harmony,
  xiEffects,
  onOpenRelationships,
  onClose,
}) => {
  const { lang, t } = useLanguage();

  return (
    <BottomSheetFrame
      open={open}
      title={t('tactics.teamHarmony')}
      onClose={onClose}
      testId="harmony-details-sheet"
    >
      {/* Line Ratings */}
      <div className="grid grid-cols-4 gap-2 text-center font-mono-num">
        {[
          { label: t('tactics.ovr'), value: ratings.overall },
          { label: t('tactics.att'), value: ratings.attack },
          { label: t('tactics.mid'), value: ratings.midfield },
          { label: t('tactics.def'), value: ratings.defense },
        ].map((metric) => (
          <div
            key={metric.label}
            className="p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50"
          >
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">{metric.label}</div>
            <div className="text-base font-bold text-neutral-900 dark:text-white ltr-nums mt-0.5">
              {metric.value}
            </div>
          </div>
        ))}
      </div>

      {/* Harmony Meter */}
      <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/40 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900 dark:text-white">
            <Heart className="w-4 h-4 text-neutral-500 dark:text-neutral-400" aria-hidden="true" />
            <span>{t('tactics.teamHarmony')}</span>
          </div>
          <span className="font-mono-num text-xs font-semibold text-neutral-700 dark:text-neutral-200 ltr-nums">
            {t('tactics.harmonyScore', {
              score: harmony.harmonyScore,
              tier: translateHarmonyTier(harmony.tierLabel, lang),
              bonus: harmony.avgBonus.toFixed(1),
            })}
          </span>
        </div>
        <div className="h-2 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
          <div
            className="h-full w-full bg-neutral-900 dark:bg-white gpu-bar gpu-bar-dir"
            style={{ transform: `scaleX(${Math.max(0, Math.min(1, harmony.harmonyScore / 100))})` }}
          />
        </div>
      </div>

      {/* XI Pair Links */}
      <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900 dark:text-white">
          <Users className="w-4 h-4 text-neutral-500 dark:text-neutral-400" aria-hidden="true" />
          <span>{t('squad.tabRoom')}</span>
        </div>
        <div className="text-xs text-neutral-600 dark:text-neutral-300 ltr-nums">
          {t('room.xiEffectsSummary', {
            pos: xiEffects.positivePairsOnPitch,
            con: xiEffects.conflictPairsOnPitch,
            mod: `${xiEffects.chemistryMod >= 0 ? '+' : ''}${xiEffects.chemistryMod.toFixed(1)}`,
          })}
        </div>
        <div className="text-xs text-neutral-500 dark:text-neutral-400 ltr-nums">
          {t('room.xiPassingBonus', {
            pct: `${xiEffects.passingCoordBonus >= 0 ? '+' : ''}${(xiEffects.passingCoordBonus * 100).toFixed(1)}`,
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          onClose();
          onOpenRelationships();
        }}
        className="w-full min-h-[46px] rounded-xl bg-orange-500 hover:bg-orange-400 active:scale-[0.99] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
      >
        <Users className="w-4 h-4" aria-hidden="true" />
        <span>{t('room.xiManageLink')}</span>
      </button>
    </BottomSheetFrame>
  );
};

interface AutomationSettingsSheetProps {
  open: boolean;
  autoLineupEnabled: boolean;
  squadRotationEnabled: boolean;
  autoSubMinorInjuries: boolean;
  onUpdateAutomationPrefs?: (patch: {
    autoLineupEnabled?: boolean;
    squadRotationEnabled?: boolean;
    autoSubMinorInjuries?: boolean;
  }) => void;
  onClose: () => void;
}

export const AutomationSettingsSheet: React.FC<AutomationSettingsSheetProps> = ({
  open,
  autoLineupEnabled,
  squadRotationEnabled,
  autoSubMinorInjuries,
  onUpdateAutomationPrefs,
  onClose,
}) => {
  const { t } = useLanguage();

  const items = [
    {
      key: 'autoLineupEnabled' as const,
      label: t('tactics.autoLineupToggle'),
      desc: t('tactics.autoLineupDesc'),
      checked: autoLineupEnabled,
    },
    {
      key: 'squadRotationEnabled' as const,
      label: t('tactics.rotationToggle'),
      desc: t('tactics.rotationDesc'),
      checked: squadRotationEnabled,
    },
    {
      key: 'autoSubMinorInjuries' as const,
      label: t('tactics.autoSubMinorToggle'),
      desc: t('tactics.autoSubMinorDesc'),
      checked: autoSubMinorInjuries,
    },
  ];

  return (
    <BottomSheetFrame
      open={open}
      title={t('tactics.automationTitle')}
      onClose={onClose}
      testId="automation-settings-sheet"
    >
      <div className="divide-y divide-neutral-100 dark:divide-neutral-800 rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
        {items.map((item) => (
          <div
            key={item.key}
            className="px-3.5 py-3 flex items-center justify-between gap-3 bg-white dark:bg-neutral-900"
          >
            <div className="min-w-0">
              <div className="text-sm font-semibold text-neutral-900 dark:text-white flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-neutral-400 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 leading-snug">
                {item.desc}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span
                className={`text-[11px] font-mono-num font-semibold w-7 text-end ${
                  item.checked
                    ? 'text-neutral-900 dark:text-white'
                    : 'text-neutral-400 dark:text-neutral-500'
                }`}
              >
                {item.checked ? t('tactics.stateOn') : t('tactics.stateOff')}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={item.checked}
                aria-label={item.label}
                disabled={!onUpdateAutomationPrefs}
                onClick={() => onUpdateAutomationPrefs?.({ [item.key]: !item.checked })}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-50 ${
                  item.checked
                    ? 'bg-emerald-500 border-emerald-500'
                    : 'bg-neutral-200 dark:bg-neutral-700 border-neutral-300 dark:border-neutral-600'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                    item.checked ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-0.5 rtl:-translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          </div>
        ))}
      </div>
    </BottomSheetFrame>
  );
};

export interface UnavailableEntry {
  player: Player;
  squadIndex: number;
}

interface UnavailableSquadSheetProps {
  open: boolean;
  injured: UnavailableEntry[];
  suspended: UnavailableEntry[];
  reserves: UnavailableEntry[];
  selectedIndex: number | null;
  onSelectForSwap: (squadIndex: number) => void;
  onOpenPlayerProfile: (player: Player) => void;
  onClose: () => void;
}

export const UnavailableSquadSheet: React.FC<UnavailableSquadSheetProps> = ({
  open,
  injured,
  suspended,
  reserves,
  selectedIndex,
  onSelectForSwap,
  onOpenPlayerProfile,
  onClose,
}) => {
  const { lang, t } = useLanguage();
  const isEmpty = injured.length === 0 && suspended.length === 0 && reserves.length === 0;

  const renderRow = (
    entry: UnavailableEntry,
    statusLabel: string,
    statusTone: 'danger' | 'neutral',
    allowSwap: boolean
  ) => {
    const { player, squadIndex } = entry;
    const isSelected = selectedIndex === squadIndex;

    return (
      <div
        key={player.id}
        className={`px-3 py-2.5 flex items-center justify-between gap-2.5 ${
          isSelected ? 'bg-orange-500/10' : 'bg-white dark:bg-neutral-900'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div
            className={`w-10 h-10 rounded-full border-2 flex flex-col items-center justify-center font-mono-num shrink-0 ${getOvrCircleClass(
              player.rating
            )}`}
          >
            <span className="text-xs font-bold leading-none ltr-nums">{player.rating}</span>
            <span className="text-[8px] font-semibold leading-none mt-0.5 opacity-90">
              {player.role}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-neutral-900 dark:text-white truncate">
              {player.name}
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                  statusTone === 'danger'
                    ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
                }`}
              >
                {statusLabel}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {allowSwap && (
            <button
              type="button"
              onClick={() => {
                onSelectForSwap(squadIndex);
                onClose();
              }}
              aria-label={t('tactics.selectSwapAria', {
                name: player.name,
                slot: t('tactics.reserveChip'),
              })}
              className="min-h-[44px] px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-semibold text-neutral-800 dark:text-neutral-100 inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('tactics.swapWithReserve')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenPlayerProfile(player)}
            aria-label={`${player.name} ${t('tactics.playerDetailsBtn')}`}
            className="min-h-[44px] min-w-[44px] rounded-xl border border-neutral-200 dark:border-neutral-700 flex items-center justify-center text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
          >
            <Info className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <BottomSheetFrame
      open={open}
      title={t('tactics.unavailableTitle')}
      onClose={onClose}
      testId="unavailable-squad-sheet"
    >
      {isEmpty ? (
        <div className="py-8 text-center space-y-2">
          <Ambulance className="w-7 h-7 mx-auto text-neutral-400" aria-hidden="true" />
          <p className="text-xs text-neutral-500 dark:text-neutral-400">{t('tactics.allFitEmpty')}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {injured.length > 0 && (
            <section className="space-y-1.5">
              <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 px-0.5">
                {t('tactics.injuredSection')} ({injured.length})
              </div>
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800 rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
                {injured.map((entry) => {
                  const inj = entry.player.injury!;
                  const meta = getInjuryMeta(inj.type);
                  const injLabel = `${lang === 'fa' ? meta.labelFa : meta.labelEn} · ${t(
                    'tactics.weeksOut',
                    { count: inj.matchesRemaining }
                  )}`;
                  return renderRow(entry, injLabel, 'danger', false);
                })}
              </div>
            </section>
          )}

          {suspended.length > 0 && (
            <section className="space-y-1.5">
              <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 px-0.5">
                {t('tactics.suspendedSection')} ({suspended.length})
              </div>
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800 rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
                {suspended.map((entry) =>
                  renderRow(
                    entry,
                    t('med.suspendedTag', { count: entry.player.suspendedMatches ?? 1 }),
                    'danger',
                    false
                  )
                )}
              </div>
            </section>
          )}

          {reserves.length > 0 && (
            <section className="space-y-1.5">
              <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 px-0.5">
                {t('tactics.reservesSection')} ({reserves.length})
              </div>
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800 rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
                {reserves.map((entry) => renderRow(entry, t('tactics.reserveChip'), 'neutral', true))}
              </div>
            </section>
          )}
        </div>
      )}
    </BottomSheetFrame>
  );
};
