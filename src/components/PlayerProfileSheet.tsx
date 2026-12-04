import React, { useEffect } from 'react';
import {
  Award,
  Bookmark,
  Crown,
  Flag,
  Globe,
  Handshake,
  History,
  Lock,
  Medal,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import { ensurePlayerAchievements } from '../engine/awardsEngine';
import { ensurePlayerNationalityProfile, getCountryName } from '../engine/nationality';
import { ensurePlayerTraits, SOCIAL_TRAIT_META } from '../engine/relationshipsEngine';
import { formatCompactMoney, formatMoney } from '../engine/season';
import { getPlayerAvailabilityStatus } from '../engine/transferRequests';
import type {
  Player,
  TransferAvailabilityStatus,
  TransferOffer,
  TransferOfferStatus,
} from '../engine/types';
import { useLanguage } from './LanguageContext';
import { NationalityBadge } from './NationalityBadge';
import { getOvrBadgeClass, PlayerAvatar } from './playerUi';

interface PlayerProfileSheetProps {
  player: Player | null;
  clubName: string;
  leagueName?: string;
  clubPrimaryColor?: string;
  clubSecondaryColor?: string;
  isShortlisted?: boolean;
  isOwnClub?: boolean;
  availabilityStatus?: TransferAvailabilityStatus;
  loanEligible?: boolean;
  activeOffer?: TransferOffer;
  onToggleShortlist?: (playerId: string) => void;
  onMakeOffer?: () => void;
  onRequestLoan?: () => void;
  onViewTalks?: (offer: TransferOffer) => void;
  onClose: () => void;
}

export const PlayerProfileSheet: React.FC<PlayerProfileSheetProps> = ({
  player,
  clubName,
  leagueName,
  clubPrimaryColor,
  clubSecondaryColor,
  isShortlisted = false,
  isOwnClub = false,
  availabilityStatus,
  loanEligible = false,
  activeOffer,
  onToggleShortlist,
  onMakeOffer,
  onRequestLoan,
  onViewTalks,
  onClose,
}) => {
  const { lang, t } = useLanguage();

  useEffect(() => {
    if (!player) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [player, onClose]);

  if (!player) return null;

  const enriched = ensurePlayerNationalityProfile(player);
  const ach = ensurePlayerAchievements(enriched);
  const careerApps = (enriched.careerAppearances ?? 0) + enriched.appearances;
  const careerGoals = (enriched.careerGoals ?? 0) + enriched.goals;
  const careerAssists = (enriched.careerAssists ?? 0) + enriched.assists;
  const avgRating =
    enriched.matchRatingSum && enriched.appearances > 0
      ? (enriched.matchRatingSum / enriched.appearances).toFixed(2)
      : null;
  const potential = Math.max(enriched.rating, enriched.potential ?? enriched.peakRating ?? enriched.rating);
  const avail = availabilityStatus ?? getPlayerAvailabilityStatus(enriched);
  const availLabel =
    avail === 'available-transfer'
      ? t('tr.statusAvailableTransfer')
      : avail === 'available-loan'
        ? t('tr.statusAvailableLoan')
        : avail === 'listed-by-request'
          ? t('tr.statusListedRequest')
          : avail === 'wants-to-leave'
            ? t('tr.statusWantsLeave')
            : avail === 'unhappy'
              ? t('tr.statusUnhappy')
              : t('tr.statusNotForSale');

  const offerChipMeta = (status: TransferOfferStatus) => {
    switch (status) {
      case 'accepted':
        return {
          label: t('tr.offerAccepted'),
          cls: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20',
        };
      case 'rejected':
        return {
          label: t('tr.offerRejected'),
          cls: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border border-rose-500/20',
        };
      case 'countered':
        return {
          label: t('tr.offerCountered'),
          cls: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/20',
        };
      case 'expired':
        return {
          label: t('tr.offerExpired'),
          cls: 'bg-neutral-500/10 text-neutral-600 dark:text-neutral-400 border border-neutral-500/15',
        };
      default:
        return {
          label: t('tr.offerPending'),
          cls: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border border-sky-500/20',
        };
    }
  };

  const hasActiveNegotiation =
    Boolean(activeOffer) &&
    (activeOffer!.status === 'pending' || activeOffer!.status === 'countered');
  const isOnLoan = Boolean(enriched.loanInfo);
  const isLoanOnly = !isOnLoan && !hasActiveNegotiation && avail === 'available-loan';
  const isNotForSale = !isOnLoan && !hasActiveNegotiation && avail === 'not-for-sale';
  const showTransferActions =
    !isOwnClub &&
    (hasActiveNegotiation || isOnLoan || Boolean(onMakeOffer) || Boolean(onRequestLoan));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={enriched.name}
        className="w-full max-w-lg max-h-[88dvh] overflow-y-auto bg-white dark:bg-neutral-900 rounded-t-3xl border-t border-neutral-200 dark:border-neutral-800 px-4 pt-3 pb-6 pb-safe space-y-4 animate-sheet-up shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Avatar, Identity, Follow Bookmark & Close */}
        <div className="flex items-start justify-between gap-2 pt-1">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <PlayerAvatar
              name={enriched.name}
              primaryColor={clubPrimaryColor}
              secondaryColor={clubSecondaryColor}
              size="lg"
            />
            <div className="min-w-0 space-y-1 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <h2 dir="auto" className="font-display text-xl font-bold leading-tight truncate">
                  #{enriched.shirtNumber} {enriched.name}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
                <span className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 font-mono-num text-[10px] font-bold text-neutral-800 dark:text-neutral-200">
                  {enriched.role}
                </span>
                <span>·</span>
                <span className="truncate font-medium text-neutral-700 dark:text-neutral-200">
                  {clubName}
                </span>
                {leagueName && (
                  <>
                    <span>·</span>
                    <span className="truncate">{leagueName}</span>
                  </>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
                <NationalityBadge
                  nationality={enriched.nationality}
                  secondaryNationality={enriched.secondaryNationality}
                  representedNation={enriched.representedNation}
                  showName
                  showDual
                />
                <span>·</span>
                <span className="ltr-nums">{t('setup.ageUnit', { age: enriched.age })}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {onToggleShortlist && !isOwnClub && (
              <button
                type="button"
                onClick={() => onToggleShortlist(enriched.id)}
                aria-label={isShortlisted ? t('player.followingPlayer') : t('player.followPlayer')}
                aria-pressed={isShortlisted}
                className={`min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border cursor-pointer transition-colors ${
                  isShortlisted
                    ? 'border-orange-500 bg-orange-500 text-white'
                    : 'border-neutral-200 dark:border-neutral-800 text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                <Bookmark
                  className={`w-4 h-4 ${isShortlisted ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t('setup.closePreview')}
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Key Ratings, Value & Contract Metrics */}
        <div className="grid grid-cols-3 gap-2 font-mono-num">
          <div className="p-2.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/40 flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                {t('setup.ovr')} / {t('player.potentialShort')}
              </div>
              <div className="text-sm font-bold ltr-nums mt-0.5">
                {enriched.rating} <span className="text-neutral-400 font-normal">/</span> {potential}
              </div>
            </div>
            <span
              className={`w-8 h-8 rounded-xl border text-xs font-bold flex items-center justify-center shrink-0 ${getOvrBadgeClass(
                enriched.rating
              )}`}
            >
              {enriched.rating}
            </span>
          </div>

          <div className="p-2.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/40">
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
              {t('tr.sortValue')}
            </div>
            <div className="text-sm font-bold text-neutral-900 dark:text-white ltr-nums mt-0.5 truncate">
              {formatMoney(enriched.value)}
            </div>
          </div>

          <div className="p-2.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/40">
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
              {t('player.contractLabel')}
            </div>
            <div className="text-xs font-bold text-neutral-900 dark:text-white ltr-nums mt-0.5 truncate">
              {t('player.yearsUnit', { years: enriched.contractYears ?? 3 })} ·{' '}
              {t('player.wageWeekly', { wage: formatCompactMoney(enriched.wage) })}
            </div>
          </div>
        </div>

        {/* Availability Status & Traits */}
        <div className="flex flex-wrap items-center gap-1.5">
          {enriched.loanInfo ? (
            <span className="px-2.5 py-1 rounded-lg bg-sky-500/12 text-sky-700 dark:text-sky-300 text-[11px] font-semibold">
              {t('player.onLoanDetail', {
                club: enriched.loanInfo.parentClubName,
                season: enriched.loanInfo.endSeason,
              })}
            </span>
          ) : (
            <span
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                avail === 'available-loan'
                  ? 'bg-sky-500/12 text-sky-700 dark:text-sky-300'
                  : avail === 'not-for-sale'
                    ? 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                    : 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {availLabel}
            </span>
          )}
          {ensurePlayerTraits(enriched).map((traitId) => {
            const tm = SOCIAL_TRAIT_META[traitId];
            return (
              <span
                key={traitId}
                className="px-2 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-[11px] font-medium text-neutral-700 dark:text-neutral-300"
              >
                {lang === 'fa' ? tm.labelFa : tm.labelEn}
              </span>
            );
          })}
        </div>

        {/* Transfer Actions / Active Negotiation Box */}
        {showTransferActions && (
          <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/35 p-3 space-y-2.5">
            {hasActiveNegotiation && activeOffer ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${offerChipMeta(activeOffer.status).cls}`}>
                      {offerChipMeta(activeOffer.status).label}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-sky-500/12 text-sky-700 dark:text-sky-300 text-[10px] font-bold">
                      {activeOffer.dealType === 'loan' ? t('tr.dealTypeLoan') : t('tr.dealTypePermanent')}
                    </span>
                    <span className="text-xs font-mono-num font-bold text-neutral-900 dark:text-white ltr-nums truncate">
                      {formatMoney(activeOffer.counterFee ?? activeOffer.fee)}
                    </span>
                  </div>
                </div>

                {(activeOffer.history?.length ?? 0) > 0 && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 inline-flex items-center gap-1">
                      <History className="w-3 h-3" aria-hidden="true" />
                      <span>{t('tr.negotiationHistory')}</span>
                    </div>
                    <div className="space-y-1 max-h-28 overflow-y-auto">
                      {(activeOffer.history ?? []).map((h) => (
                        <div
                          key={`${activeOffer.id}-sheet-r${h.round}`}
                          className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-neutral-900 text-[11px] flex items-center justify-between gap-2"
                        >
                          <span className="truncate text-neutral-700 dark:text-neutral-300">
                            <strong className="font-mono-num text-neutral-900 dark:text-white me-1">
                              {t('tr.roundLabel', { round: h.round })}
                            </strong>
                            {lang === 'fa' ? h.noteFa : h.note}
                          </span>
                          <span className="font-mono-num font-bold shrink-0 ltr-nums">
                            {formatMoney(h.fee)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {onViewTalks && (
                  <button
                    type="button"
                    onClick={() => onViewTalks(activeOffer)}
                    className="w-full min-h-[42px] rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Handshake className="w-4 h-4" aria-hidden="true" />
                    <span>{t('tr.viewTalksBtn')}</span>
                  </button>
                )}
              </>
            ) : isOnLoan ? (
              <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400 py-1">
                <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t('player.onLoanLocked')}</span>
              </div>
            ) : isNotForSale ? (
              <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400 py-1">
                <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t('tr.statusNotForSale')}</span>
              </div>
            ) : isLoanOnly ? (
              onRequestLoan && (
                <button
                  type="button"
                  onClick={onRequestLoan}
                  className="w-full min-h-[42px] rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Handshake className="w-4 h-4" aria-hidden="true" />
                  <span>{t('tr.requestLoanBtn')}</span>
                </button>
              )
            ) : (
              <div className="flex items-center gap-2">
                {onMakeOffer && (
                  <button
                    type="button"
                    onClick={onMakeOffer}
                    className="flex-1 min-h-[42px] rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Handshake className="w-4 h-4" aria-hidden="true" />
                    <span>{t('tr.makeOfferBtn')}</span>
                  </button>
                )}
                {loanEligible && onRequestLoan && (
                  <button
                    type="button"
                    onClick={onRequestLoan}
                    className="min-h-[42px] px-3.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 text-xs font-semibold inline-flex items-center justify-center cursor-pointer"
                  >
                    {t('tr.requestLoanBtn')}
                  </button>
                )}
              </div>
            )}
          </section>
        )}

        {/* Fitness & Condition */}
        <section className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
            <span>{t('player.fitnessLabel')}</span>
            {enriched.injury && (
              <span className="text-rose-600 dark:text-rose-400 font-semibold">
                {t('tactics.weeksOut', { count: enriched.injury.matchesRemaining })}
              </span>
            )}
            {!enriched.injury && (enriched.suspendedMatches ?? 0) > 0 && (
              <span className="text-rose-600 dark:text-rose-400 font-semibold">
                {t('med.suspendedTag', { count: enriched.suspendedMatches ?? 1 })}
              </span>
            )}
          </div>
          {(() => {
            const fitnessPct = Math.max(5, Math.min(100, Math.round(100 - (enriched.fatigue ?? 20))));
            const sharpnessPct = Math.max(0, Math.min(100, Math.round(enriched.sharpness ?? 80)));
            const moralePct = Math.max(0, Math.min(100, Math.round(enriched.morale ?? 76)));
            return (
              <div className="grid grid-cols-3 gap-2 p-2.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/40 font-mono-num text-center">
                <div>
                  <div
                    className={`text-sm font-bold ltr-nums ${
                      fitnessPct < 45
                        ? 'text-rose-600 dark:text-rose-400'
                        : fitnessPct < 65
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {fitnessPct}%
                  </div>
                  <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                    {t('player.fitnessLabel')}
                  </div>
                </div>
                <div>
                  <div className="text-sm font-bold ltr-nums">{sharpnessPct}%</div>
                  <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                    {t('player.sharpnessLabel')}
                  </div>
                </div>
                <div>
                  <div className="text-sm font-bold ltr-nums">{moralePct}%</div>
                  <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                    {t('player.moraleLabel')}
                  </div>
                </div>
              </div>
            );
          })()}
        </section>

        {/* Current Season Stats (hide empty 0 G · 0 A grid before any matches are played) */}
        <section className="space-y-1.5">
          <div className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
            {t('player.seasonStatsTitle')}
          </div>
          {enriched.appearances === 0 && enriched.goals === 0 && enriched.assists === 0 ? (
            <div className="px-3 py-2.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500 dark:text-neutral-400">
              {t('player.noMatchesYet')}
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2 p-2.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 text-center font-mono-num">
              <div>
                <div className="text-base font-bold">{enriched.appearances}</div>
                <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                  {t('plAch.careerApps')}
                </div>
              </div>
              <div>
                <div className="text-base font-bold">{enriched.goals}</div>
                <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                  {t('plAch.careerGoals')}
                </div>
              </div>
              <div>
                <div className="text-base font-bold">{enriched.assists}</div>
                <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                  {t('plAch.careerAssists')}
                </div>
              </div>
              <div>
                <div className="text-base font-bold">{avgRating ?? '—'}</div>
                <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                  {t('plAch.avgRating')}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Nationality & International Career Card */}
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-neutral-50/70 dark:bg-neutral-800/40 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-orange-500" aria-hidden="true" />
              <span>{t('player.representedNation')}</span>
            </span>
            {enriched.internationalCallUp && (
              <span className="px-2 py-0.5 rounded bg-orange-500/15 text-orange-600 dark:text-orange-400 text-[10px] font-bold inline-flex items-center gap-1">
                <Flag className="w-3 h-3" aria-hidden="true" />
                {t('player.intlCalledUp')}
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2 text-center font-mono-num text-xs">
            <div className="p-2 rounded-xl bg-white dark:bg-neutral-900">
              <div className="font-bold text-sm">{enriched.nationalTeamCaps ?? 0}</div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                {t('player.intlCaps')}
              </div>
            </div>
            <div className="p-2 rounded-xl bg-white dark:bg-neutral-900">
              <div className="font-bold text-sm text-neutral-900 dark:text-white">
                {enriched.nationalTeamGoals ?? 0}
              </div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                {t('player.intlGoals')}
              </div>
            </div>
            <div className="p-2 rounded-xl bg-white dark:bg-neutral-900">
              <div className="font-bold text-xs truncate">
                {getCountryName(enriched.countryOfBirth ?? enriched.nationality, lang)}
              </div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                {t('player.birthCountry')}
              </div>
            </div>
          </div>
          {(enriched.nationalTeamHonors?.length ?? 0) > 0 && (
            <div className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold">
              {t('player.intlHonors')}: {enriched.nationalTeamHonors!.join(' · ')}
            </div>
          )}
        </section>

        {/* Career Totals */}
        <div className="grid grid-cols-4 gap-2 py-3 border-y border-neutral-200 dark:border-neutral-800 text-center font-mono-num">
          <div>
            <div className="text-lg font-bold">{careerApps}</div>
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
              {t('plAch.careerApps')}
            </div>
          </div>
          <div>
            <div className="text-lg font-bold text-neutral-900 dark:text-white">
              {careerGoals}
            </div>
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
              {t('plAch.careerGoals')}
            </div>
          </div>
          <div>
            <div className="text-lg font-bold">{careerAssists}</div>
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
              {t('plAch.careerAssists')}
            </div>
          </div>
          <div>
            <div className="text-lg font-bold text-neutral-900 dark:text-white">
              {avgRating ?? `${player.peakRating ?? player.rating}`}
            </div>
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
              {avgRating ? t('plAch.avgRating') : t('plAch.peakOvr')}
            </div>
          </div>
        </div>

        {/* Career Trophies & Honours Summary */}
        <section className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900 dark:text-white">
            <Trophy className="w-4 h-4 text-orange-500" aria-hidden="true" />
            <span>{t('plAch.honoursTitle')}</span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center font-mono-num">
            <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
              <div className="text-base font-bold">{ach.leagueTitles}</div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                {t('plAch.leagueTitles')}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
              <div className="text-base font-bold text-neutral-900 dark:text-white">
                {ach.championsLeagueTitles}
              </div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                {t('plAch.uclTitles')}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
              <div className="text-base font-bold">{ach.internationalTrophies}</div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                {t('plAch.intlTrophies')}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
              <div className="text-base font-bold text-amber-500">{ach.bestPlayerAwards}</div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                {t('plAch.bestPlayer')}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
              <div className="text-base font-bold text-neutral-900 dark:text-white">{ach.goldenBoots}</div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                {t('plAch.goldenBoots')}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
              <div className="text-base font-bold">{ach.individualAwards.length}</div>
              <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                {t('plAch.totalAwards')}
              </div>
            </div>
          </div>
        </section>

        {/* Individual Awards by Season */}
        <section className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <Crown className="w-4 h-4 text-orange-500" aria-hidden="true" />
            <span>{t('plAch.awardsHistory')}</span>
          </div>
          {ach.individualAwards.length === 0 ? (
            <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 text-xs text-neutral-500 dark:text-neutral-400">
              {t('plAch.noAwardsYet')}
            </div>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
              {ach.individualAwards.map((aw, idx) => (
                <div
                  key={`${aw.awardId}-${aw.season}-${idx}`}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Medal className="w-3.5 h-3.5 text-orange-500 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="font-semibold truncate">
                        {lang === 'fa' ? aw.awardNameFa : aw.awardName}
                      </div>
                      <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                        {aw.clubName}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-num text-[11px] font-semibold text-neutral-600 dark:text-neutral-300 shrink-0">
                    {t('intl.seasonLabel', { season: aw.season })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Personal Records */}
        {(lang === 'fa' ? ach.personalRecordsFa : ach.personalRecords).length > 0 && (
          <section className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <Star className="w-4 h-4 text-amber-500" aria-hidden="true" />
              <span>{t('plAch.personalRecords')}</span>
            </div>
            <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 space-y-1 text-xs text-neutral-700 dark:text-neutral-300">
              {(lang === 'fa' ? ach.personalRecordsFa : ach.personalRecords).map((rec, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <Award className="w-3 h-3 text-orange-500 shrink-0" aria-hidden="true" />
                  <span>{rec}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
