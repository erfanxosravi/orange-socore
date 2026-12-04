import React, { useEffect, useMemo } from 'react';
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { translateLeagueName } from '../engine/i18n';
import { ALL_COUNTRY_CODES, getCountryName } from '../engine/nationality';
import type { Club, LeagueDef, LeagueId, TransferAvailabilityStatus } from '../engine/types';
import { useLanguage } from './LanguageContext';
import { StyledSelect } from './playerUi';

export interface SearchFilterState {
  leagueId: 'ALL' | LeagueId;
  clubId: string;
  nationality: string;
  role: string;
  minRating: number;
  maxRating: number;
  minAge: number;
  maxAge: number;
  availability: 'ALL' | TransferAvailabilityStatus;
  loanAvailability: 'ALL' | 'loan-available' | 'not-loanable';
  minValue: number;
  maxValue: number;
  contractStatus: 'ALL' | 'expiring' | 'mid' | 'long' | 'free-abroad';
}

export const DEFAULT_ADVANCED_FILTERS: SearchFilterState = {
  leagueId: 'ALL',
  clubId: 'ALL',
  nationality: 'ALL',
  role: 'ALL',
  minRating: 0,
  maxRating: 99,
  minAge: 15,
  maxAge: 50,
  availability: 'ALL',
  loanAvailability: 'ALL',
  minValue: 0,
  maxValue: 0,
  contractStatus: 'ALL',
};

const PLAYER_ROLES = ['GK', 'CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LM', 'RM', 'LW', 'RW', 'ST'];
const MIN_OVR_OPTIONS = [0, 60, 65, 70, 75, 78, 80, 82, 85, 88, 90];
const MAX_OVR_OPTIONS = [99, 92, 90, 88, 85, 82, 80, 75, 70];
const MIN_AGE_OPTIONS = [15, 17, 19, 21, 23, 25, 28, 30, 33];
const MAX_AGE_OPTIONS = [50, 36, 33, 30, 28, 25, 23, 21, 19];
const VALUE_PRESETS = [
  { value: 0, label: 'Any' },
  { value: 500_000, label: '€500K' },
  { value: 1_000_000, label: '€1M' },
  { value: 3_000_000, label: '€3M' },
  { value: 5_000_000, label: '€5M' },
  { value: 10_000_000, label: '€10M' },
  { value: 25_000_000, label: '€25M' },
  { value: 50_000_000, label: '€50M' },
  { value: 75_000_000, label: '€75M' },
  { value: 100_000_000, label: '€100M' },
  { value: 150_000_000, label: '€150M' },
];

export function countActiveAdvancedFilters(f: SearchFilterState): number {
  let count = 0;
  if (f.leagueId !== 'ALL') count++;
  if (f.clubId !== 'ALL') count++;
  if (f.nationality !== 'ALL') count++;
  if (f.role !== 'ALL') count++;
  if (f.minRating > 0 || f.maxRating < 99) count++;
  if (f.minAge > 15 || f.maxAge < 50) count++;
  if (f.availability !== 'ALL') count++;
  if (f.loanAvailability !== 'ALL') count++;
  if (f.minValue > 0 || f.maxValue > 0) count++;
  if (f.contractStatus !== 'ALL') count++;
  return count;
}

interface TransferFilterSheetProps {
  open: boolean;
  filters: SearchFilterState;
  leagues: LeagueDef[];
  clubs: Club[];
  resultCount: number;
  onUpdate: (patch: Partial<SearchFilterState>) => void;
  onReset: () => void;
  onClose: () => void;
}

export const TransferFilterSheet: React.FC<TransferFilterSheetProps> = ({
  open,
  filters,
  leagues,
  clubs,
  resultCount,
  onUpdate,
  onReset,
  onClose,
}) => {
  const { lang, t } = useLanguage();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const scopedClubs = useMemo(() => {
    const list =
      filters.leagueId === 'ALL'
        ? clubs
        : clubs.filter((c) => c.leagueId === filters.leagueId);
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [clubs, filters.leagueId]);

  const sortedCountries = useMemo(
    () =>
      [...ALL_COUNTRY_CODES].sort((a, b) =>
        getCountryName(a, lang).localeCompare(getCountryName(b, lang))
      ),
    [lang]
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('tr.filtersAria')}
        className="w-full max-w-lg max-h-[86dvh] flex flex-col bg-white dark:bg-neutral-900 rounded-t-3xl border-t border-neutral-200 dark:border-neutral-800 shadow-2xl animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sheet Header */}
        <div className="px-4 pt-2.5 pb-3 border-b border-neutral-200 dark:border-neutral-800 shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-neutral-300 dark:bg-neutral-700 mx-auto mb-2.5" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-neutral-700 dark:text-neutral-200" aria-hidden="true" />
              <h3 className="font-display text-lg font-bold">{t('tr.filtersTitle')}</h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('setup.closePreview')}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable Filter Fields */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {/* League & Club */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-neutral-500 dark:text-neutral-400">
                {t('tr.leagueFilter')}
              </span>
              <StyledSelect
                aria-label={t('tr.leagueFilter')}
                value={filters.leagueId}
                onChange={(e) => {
                  const nextLeague = e.target.value as 'ALL' | LeagueId;
                  const clubValid =
                    nextLeague === 'ALL' ||
                    filters.clubId === 'ALL' ||
                    clubs.some((c) => c.id === filters.clubId && c.leagueId === nextLeague);
                  onUpdate({
                    leagueId: nextLeague,
                    clubId: clubValid ? filters.clubId : 'ALL',
                  });
                }}
              >
                <option value="ALL">{t('tr.allLeagues')}</option>
                {leagues.map((lg) => (
                  <option key={lg.id} value={lg.id}>
                    {translateLeagueName(lg.id, lg.name, lang)}
                  </option>
                ))}
              </StyledSelect>
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-medium text-neutral-500 dark:text-neutral-400">
                {t('tr.filterByClub')}
              </span>
              <StyledSelect
                aria-label={t('tr.filterByClub')}
                value={filters.clubId}
                onChange={(e) => onUpdate({ clubId: e.target.value })}
              >
                <option value="ALL">{t('tr.allClubs')}</option>
                {scopedClubs.map((club) => (
                  <option key={club.id} value={club.id}>
                    {club.name}
                  </option>
                ))}
              </StyledSelect>
            </label>
          </div>

          {/* Nationality & Role */}
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-neutral-500 dark:text-neutral-400">
                {t('tr.filterByNat')}
              </span>
              <StyledSelect
                aria-label={t('tr.filterByNat')}
                value={filters.nationality}
                onChange={(e) => onUpdate({ nationality: e.target.value })}
              >
                <option value="ALL">{t('tr.allNations')}</option>
                {sortedCountries.map((code) => (
                  <option key={code} value={code}>
                    {getCountryName(code, lang)}
                  </option>
                ))}
              </StyledSelect>
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-medium text-neutral-500 dark:text-neutral-400">
                {t('tr.roleFilter')}
              </span>
              <StyledSelect
                aria-label={t('tr.roleFilter')}
                value={filters.role}
                onChange={(e) => onUpdate({ role: e.target.value })}
              >
                <option value="ALL">{t('tr.allRoles')}</option>
                {PLAYER_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </StyledSelect>
            </label>
          </div>

          {/* OVR Range */}
          <div className="space-y-1">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              {t('tr.ovrRange')}
            </span>
            <div className="grid grid-cols-2 gap-3">
              <StyledSelect
                aria-label={t('tr.minOvr')}
                value={filters.minRating}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onUpdate({
                    minRating: val,
                    maxRating: Math.max(val, filters.maxRating),
                  });
                }}
              >
                {MIN_OVR_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v === 0 ? `${t('tr.minOvr')}: ${t('tr.anyOvr')}` : `${t('tr.minOvr')}: ${v}+`}
                  </option>
                ))}
              </StyledSelect>

              <StyledSelect
                aria-label={t('tr.maxOvr')}
                value={filters.maxRating}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onUpdate({
                    maxRating: val,
                    minRating: Math.min(val, filters.minRating),
                  });
                }}
              >
                {MAX_OVR_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v === 99 ? `${t('tr.maxOvr')}: ${t('tr.anyOvr')}` : `${t('tr.maxOvr')}: ≤${v}`}
                  </option>
                ))}
              </StyledSelect>
            </div>
          </div>

          {/* Age Range */}
          <div className="space-y-1">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              {t('tr.ageRange')}
            </span>
            <div className="grid grid-cols-2 gap-3">
              <StyledSelect
                aria-label={t('tr.minAge')}
                value={filters.minAge}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onUpdate({
                    minAge: val,
                    maxAge: Math.max(val, filters.maxAge),
                  });
                }}
              >
                {MIN_AGE_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v <= 15 ? `${t('tr.minAge')}: ${t('tr.anyAge')}` : `${t('tr.minAge')}: ${v}+`}
                  </option>
                ))}
              </StyledSelect>

              <StyledSelect
                aria-label={t('tr.maxAge')}
                value={filters.maxAge}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onUpdate({
                    maxAge: val,
                    minAge: Math.min(val, filters.minAge),
                  });
                }}
              >
                {MAX_AGE_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v >= 50 ? `${t('tr.maxAge')}: ${t('tr.anyAge')}` : `${t('tr.maxAge')}: ≤${v}`}
                  </option>
                ))}
              </StyledSelect>
            </div>
          </div>

          {/* Transfer & Loan Availability */}
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-neutral-500 dark:text-neutral-400">
                {t('tr.transferAvailability')}
              </span>
              <StyledSelect
                aria-label={t('tr.transferAvailability')}
                value={filters.availability}
                onChange={(e) =>
                  onUpdate({
                    availability: e.target.value as 'ALL' | TransferAvailabilityStatus,
                  })
                }
              >
                <option value="ALL">{t('tr.filterAll')}</option>
                <option value="available-transfer">{t('tr.statusAvailableTransfer')}</option>
                <option value="available-loan">{t('tr.statusAvailableLoan')}</option>
                <option value="listed-by-request">{t('tr.statusListedRequest')}</option>
                <option value="wants-to-leave">{t('tr.statusWantsLeave')}</option>
                <option value="unhappy">{t('tr.statusUnhappy')}</option>
                <option value="not-for-sale">{t('tr.statusNotForSale')}</option>
              </StyledSelect>
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-medium text-neutral-500 dark:text-neutral-400">
                {t('tr.loanAvailability')}
              </span>
              <StyledSelect
                aria-label={t('tr.loanAvailability')}
                value={filters.loanAvailability}
                onChange={(e) =>
                  onUpdate({
                    loanAvailability: e.target.value as 'ALL' | 'loan-available' | 'not-loanable',
                  })
                }
              >
                <option value="ALL">{t('tr.filterAll')}</option>
                <option value="loan-available">{t('tr.loanEligibleOnly')}</option>
                <option value="not-loanable">{t('tr.notLoanable')}</option>
              </StyledSelect>
            </label>
          </div>

          {/* Value Range */}
          <div className="space-y-1">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              {t('tr.valueRange')}
            </span>
            <div className="grid grid-cols-2 gap-3">
              <StyledSelect
                aria-label={t('tr.minValue')}
                value={filters.minValue}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onUpdate({
                    minValue: val,
                    maxValue: filters.maxValue > 0 && filters.maxValue < val ? val : filters.maxValue,
                  });
                }}
              >
                {VALUE_PRESETS.map((p) => (
                  <option key={`min-${p.value}`} value={p.value}>
                    {p.value === 0
                      ? `${t('tr.minValue')}: ${t('tr.anyValue')}`
                      : `${t('tr.minValue')}: ${p.label}`}
                  </option>
                ))}
              </StyledSelect>

              <StyledSelect
                aria-label={t('tr.maxValue')}
                value={filters.maxValue}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onUpdate({
                    maxValue: val,
                    minValue: val > 0 && filters.minValue > val ? val : filters.minValue,
                  });
                }}
              >
                {VALUE_PRESETS.map((p) => (
                  <option key={`max-${p.value}`} value={p.value}>
                    {p.value === 0
                      ? `${t('tr.maxValue')}: ${t('tr.anyValue')}`
                      : `${t('tr.maxValue')}: ${p.label}`}
                  </option>
                ))}
              </StyledSelect>
            </div>
          </div>

          {/* Contract Status */}
          <label className="block space-y-1 text-xs">
            <span className="font-medium text-neutral-500 dark:text-neutral-400">
              {t('tr.contractStatus')}
            </span>
            <StyledSelect
              aria-label={t('tr.contractStatus')}
              value={filters.contractStatus}
              onChange={(e) =>
                onUpdate({
                  contractStatus: e.target.value as SearchFilterState['contractStatus'],
                })
              }
            >
              <option value="ALL">{t('tr.contractAll')}</option>
              <option value="expiring">{t('tr.contractExpiring')}</option>
              <option value="mid">{t('tr.contractMid')}</option>
              <option value="long">{t('tr.contractLong')}</option>
              <option value="free-abroad">{t('tr.contractFreeAbroad')}</option>
            </StyledSelect>
          </label>
        </div>

        {/* Sticky Footer Actions */}
        <div className="px-4 py-3 pb-safe border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onReset}
            className="min-h-[44px] px-4 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-300 inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('tr.resetFilters')}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] px-4 rounded-xl bg-orange-500 hover:bg-orange-400 active:scale-[0.98] text-white text-xs font-semibold cursor-pointer transition-transform ltr-nums"
          >
            {t('tr.showPlayersCount', { count: resultCount })}
          </button>
        </div>
      </div>
    </div>
  );
};
