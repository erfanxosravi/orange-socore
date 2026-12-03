import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Globe,
  Moon,
  Play,
  Shield,
  Sun,
  Trophy,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { buildAllClubs, getClubsForLeague, LEAGUES } from '../engine/data';
import { translateCountry, translateLeagueName, translateObjective } from '../engine/i18n';
import {
  MANAGER_AVATARS,
  MANAGER_NATIONALITIES,
  type ManagerProfileInput,
} from '../engine/managerEngine';
import { formatMoney } from '../engine/season';
import type { Club, LeagueId, ManagerAvatarId } from '../engine/types';
import { ClubCrest } from './ClubCrest';
import { useLanguage } from './LanguageContext';

interface CareerSetupProps {
  hasSavedCareer: boolean;
  savedClubSummary?: {
    clubName: string;
    shortName?: string;
    leagueName: string;
    season: number;
    matchday: number;
  };
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onContinueCareer: () => void;
  onStartCareer: (leagueId: LeagueId, clubId: string, managerInput?: ManagerProfileInput) => void;
}

export const CareerSetup: React.FC<CareerSetupProps> = ({
  hasSavedCareer,
  savedClubSummary,
  theme,
  onToggleTheme,
  onContinueCareer,
  onStartCareer,
}) => {
  const { lang, isRtl, setLang, t } = useLanguage();
  const allClubs = useMemo(() => buildAllClubs(), []);
  const [selectedLeague, setSelectedLeague] = useState<LeagueId>('premier-league');
  const leagueClubs = useMemo(
    () => getClubsForLeague(allClubs, selectedLeague),
    [allClubs, selectedLeague]
  );
  const [inspectClubId, setInspectClubId] = useState<string | null>(null);

  // Manager Identity creation form
  const [firstName, setFirstName] = useState<string>(lang === 'fa' ? 'آرش' : 'Alex');
  const [lastName, setLastName] = useState<string>(lang === 'fa' ? 'راد' : 'Mercer');
  const [nationality, setNationality] = useState<string>(lang === 'fa' ? 'IRN' : 'ENG');
  const [dateOfBirth, setDateOfBirth] = useState<string>('');
  const [avatarId, setAvatarId] = useState<ManagerAvatarId>('tactician');
  const [nameError, setNameError] = useState<string | null>(null);

  const inspectedClub: Club | null = useMemo(
    () => (inspectClubId ? leagueClubs.find((c) => c.id === inspectClubId) ?? null : null),
    [inspectClubId, leagueClubs]
  );

  const handleConfirmStartCareer = (leagueId: LeagueId, clubId: string) => {
    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();
    if (!cleanFirst || !cleanLast) {
      setNameError(t('mgr.nameRequired'));
      setInspectClubId(null);
      return;
    }
    setNameError(null);
    onStartCareer(leagueId, clubId, {
      firstName: cleanFirst,
      lastName: cleanLast,
      nationality,
      dateOfBirth: dateOfBirth.trim() || undefined,
      avatarId,
    });
  };

  useEffect(() => {
    if (!inspectClubId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInspectClubId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspectClubId]);

  const handleSelectLeague = (leagueId: LeagueId) => {
    setSelectedLeague(leagueId);
    setInspectClubId(null);
  };

  const topStars = useMemo(() => {
    if (!inspectedClub) return [];
    return [...inspectedClub.squad].sort((a, b) => b.rating - a.rating).slice(0, 3);
  }, [inspectedClub]);

  const activeLeagueDef = LEAGUES.find((l) => l.id === selectedLeague);
  const activeLeagueName = activeLeagueDef
    ? translateLeagueName(activeLeagueDef.id, activeLeagueDef.name, lang)
    : '';
  const ChevronEnd = isRtl ? ChevronLeft : ChevronRight;
  const ArrowEnd = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div className="min-h-dvh w-full max-w-lg mx-auto bg-neutral-50 text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100 pb-8 flex flex-col">
      {/* Compact Mobile Top Bar */}
      <header className="sticky top-0 z-30 pt-safe border-b border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md">
        <div className="px-4 h-13 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 whitespace-nowrap min-w-0">
            <Trophy className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0" aria-hidden="true" />
            <span className="font-display text-xl font-bold tracking-tight truncate">
              {t('app.name')}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setLang(lang === 'fa' ? 'en' : 'fa')}
              aria-label={t('lang.switchAria')}
              className="min-h-[44px] px-3 flex items-center justify-center gap-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 text-xs font-semibold active:scale-95 transition-transform cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" aria-hidden="true" />
              <span>{lang === 'fa' ? t('lang.switchToEn') : t('lang.switchToFa')}</span>
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? t('theme.switchLight') : t('theme.switchDark')}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 active:scale-95 transition-transform cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="px-4 pt-4 space-y-4 flex-1">
        {/* Saved Career Resume Card */}
        {hasSavedCareer && savedClubSummary && (
          <button
            type="button"
            onClick={onContinueCareer}
            className="w-full p-4 rounded-2xl bg-orange-500 hover:bg-orange-400 active:scale-[0.99] text-white flex items-center justify-between gap-3 text-start transition-transform cursor-pointer shadow-sm"
          >
            <div className="min-w-0">
              <div className="text-xs text-orange-100 font-medium">
                {t('setup.resumeCareer', {
                  season: savedClubSummary.season,
                  md: savedClubSummary.matchday,
                })}
              </div>
              <div className="font-display text-xl font-bold truncate mt-0.5">
                {savedClubSummary.clubName}
              </div>
            </div>
            <span className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Play className="w-5 h-5 fill-current" aria-hidden="true" />
            </span>
          </button>
        )}

        {/* Concise Welcome Intro */}
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-balance">
            {t('setup.pickClub')}
          </h1>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">{t('setup.intro')}</p>
        </div>

        {/* Manager Identity Creation Card */}
        <section
          aria-label={t('setup.managerIdentityTitle')}
          className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-sm">
              <User className="w-4 h-4 text-orange-500 shrink-0" aria-hidden="true" />
              <span>{t('setup.managerIdentityTitle')}</span>
            </div>
            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {t('setup.managerIdentitySub')}
            </span>
          </div>

          {nameError && (
            <div
              role="alert"
              className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200 text-xs font-medium"
            >
              {nameError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1 text-xs">
              <span className="text-neutral-500 dark:text-neutral-400 font-medium">
                {t('mgr.firstName')}
              </span>
              <input
                type="text"
                value={firstName}
                onChange={(e) => {
                  setFirstName(e.target.value);
                  if (nameError) setNameError(null);
                }}
                maxLength={28}
                placeholder={t('mgr.firstNamePlaceholder')}
                className="w-full h-10 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-orange-500"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-500 dark:text-neutral-400 font-medium">
                {t('mgr.lastName')}
              </span>
              <input
                type="text"
                value={lastName}
                onChange={(e) => {
                  setLastName(e.target.value);
                  if (nameError) setNameError(null);
                }}
                maxLength={28}
                placeholder={t('mgr.lastNamePlaceholder')}
                className="w-full h-10 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-sm text-neutral-900 dark:text-white focus:outline-none focus:border-orange-500"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1 text-xs">
              <span className="text-neutral-500 dark:text-neutral-400 font-medium">
                {t('mgr.nationality')}
              </span>
              <select
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                className="w-full h-10 px-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-medium text-neutral-900 dark:text-white focus:outline-none focus:border-orange-500"
              >
                {MANAGER_NATIONALITIES.map((nat) => (
                  <option key={nat.code} value={nat.code}>
                    {lang === 'fa' ? nat.labelFa : nat.labelEn}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-neutral-500 dark:text-neutral-400 font-medium">
                {t('mgr.dobOptional')}
              </span>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full h-10 px-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs text-neutral-900 dark:text-white focus:outline-none focus:border-orange-500"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
              {t('mgr.appearance')}
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {MANAGER_AVATARS.map((av) => {
                const selected = av.id === avatarId;
                return (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setAvatarId(av.id)}
                    className={`min-h-[38px] px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                      selected
                        ? 'border-orange-500 bg-orange-500/15 text-orange-600 dark:text-orange-400'
                        : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50 text-neutral-600 dark:text-neutral-300'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: av.accent }}
                    />
                    <span className="truncate">{lang === 'fa' ? av.labelFa : av.labelEn}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Swipeable League Selector */}
        <section aria-label={t('setup.leagueAria')}>
          <div className="flex overflow-x-auto snap-x no-scrollbar gap-2 pb-1">
            {LEAGUES.map((league) => {
              const active = league.id === selectedLeague;
              return (
                <button
                  key={league.id}
                  type="button"
                  onClick={() => handleSelectLeague(league.id)}
                  className={`min-h-[48px] shrink-0 snap-start px-3.5 py-2 rounded-xl border text-start transition-colors active:scale-[0.98] cursor-pointer ${
                    active
                      ? 'bg-orange-500 text-white border-orange-600'
                      : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-200'
                  }`}
                >
                  <div className="text-sm font-semibold whitespace-nowrap">
                    {translateLeagueName(league.id, league.name, lang)}
                  </div>
                  <div
                    className={`text-[11px] whitespace-nowrap ${
                      active ? 'text-orange-100' : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    {translateCountry(league.country, lang)}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Club Selection List */}
        <section aria-label={t('setup.clubAria')} className="space-y-2">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 px-1">
            <span>{t('setup.leagueClubs', { league: activeLeagueName })}</span>
            <span>{t('setup.budgetOvr')}</span>
          </div>

          <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
            {leagueClubs.map((club) => {
              const isInspecting = club.id === inspectClubId;
              return (
                <button
                  key={club.id}
                  type="button"
                  onClick={() => setInspectClubId(club.id)}
                  className={`w-full min-h-[70px] px-3.5 py-3 flex items-center justify-between gap-3 text-start transition-colors active:bg-neutral-100 dark:active:bg-neutral-800/80 cursor-pointer ${
                    isInspecting ? 'bg-orange-50 dark:bg-orange-950/35' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ClubCrest
                      shortName={club.shortName}
                      primaryColor={club.primaryColor}
                      secondaryColor={club.secondaryColor}
                      size="md"
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-neutral-900 dark:text-neutral-100 truncate">
                        {club.name}
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                        <span className="font-mono-num ltr-nums text-orange-600 dark:text-orange-400 font-semibold">
                          {formatMoney(club.budget)}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{translateObjective(club.objective.label, lang)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="w-10 h-10 rounded-xl flex flex-col items-center justify-center font-mono-num ltr-nums bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
                      <span className="text-sm font-bold leading-none">{club.baseOvr}</span>
                      <span className="text-[9px] text-neutral-500 dark:text-neutral-400 leading-none mt-0.5">
                        {t('setup.ovr')}
                      </span>
                    </div>
                    <ChevronEnd className="w-4 h-4 text-neutral-400" aria-hidden="true" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      {/* Slide-Up Bottom Sheet when a Club is Tapped */}
      {inspectedClub && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs"
          onClick={() => setInspectClubId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('setup.clubPreviewAria', { club: inspectedClub.name })}
            className="w-full max-w-lg bg-white dark:bg-neutral-900 rounded-t-3xl border-t border-neutral-200 dark:border-neutral-800 px-4 pt-3 pb-5 pb-safe space-y-4 animate-sheet-up shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag handle + Close */}
            <div className="relative flex items-center justify-center pt-1">
              <div className="w-10 h-1.5 rounded-full bg-neutral-300 dark:bg-neutral-700" />
              <button
                type="button"
                aria-label={t('setup.closePreview')}
                onClick={() => setInspectClubId(null)}
                className="absolute end-0 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Club Identity */}
            <div className="flex items-center gap-3.5 pe-10">
              <ClubCrest
                shortName={inspectedClub.shortName}
                primaryColor={inspectedClub.primaryColor}
                secondaryColor={inspectedClub.secondaryColor}
                size="xl"
              />
              <div className="min-w-0">
                <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                  {activeLeagueName} · {inspectedClub.stadium}
                </div>
                <h2 className="font-display text-2xl font-bold tracking-tight truncate">
                  {inspectedClub.name}
                </h2>
              </div>
            </div>

            {/* Key Numbers */}
            <div className="grid grid-cols-3 gap-2.5 py-3 border-y border-neutral-200 dark:border-neutral-800">
              <div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400">{t('setup.squadOvr')}</div>
                <div className="text-xl font-bold font-mono-num ltr-nums mt-0.5">
                  {inspectedClub.baseOvr}
                </div>
              </div>
              <div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-1">
                  <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('setup.budget')}</span>
                </div>
                <div className="text-xl font-bold font-mono-num ltr-nums text-orange-600 dark:text-orange-400 mt-0.5">
                  {formatMoney(inspectedClub.budget)}
                </div>
              </div>
              <div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('setup.squad')}</span>
                </div>
                <div className="text-xl font-bold font-mono-num ltr-nums mt-0.5">
                  {inspectedClub.squad.length}
                </div>
              </div>
            </div>

            {/* Board Objective */}
            <div className="flex items-center justify-between gap-2 text-sm">
              <div className="min-w-0">
                <div className="text-xs text-neutral-500 dark:text-neutral-400">
                  {t('setup.boardObjective')}
                </div>
                <div className="font-semibold truncate">
                  {translateObjective(inspectedClub.objective.label, lang)}
                </div>
              </div>
              <div className="text-end font-mono-num ltr-nums text-xs text-neutral-500 dark:text-neutral-400 shrink-0">
                {t('setup.bonus', { amount: formatMoney(inspectedClub.objective.prizeBonus) })}
              </div>
            </div>

            {/* Top 3 Squad Leaders */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                {t('setup.keyLeaders')}
              </div>
              <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-xl">
                {topStars.map((player) => (
                  <div
                    key={player.id}
                    className="px-3.5 py-2 flex items-center justify-between gap-2 text-sm"
                  >
                    <div className="min-w-0">
                      <span className="font-medium truncate">{player.name}</span>
                      <span className="text-xs text-neutral-500 dark:text-neutral-400 ms-2">
                        {player.role} · {t('setup.ageUnit', { age: player.age })}
                      </span>
                    </div>
                    <span className="font-mono-num ltr-nums font-bold text-orange-600 dark:text-orange-400 shrink-0">
                      {player.rating}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Thumb-Zone Confirm Button */}
            <button
              type="button"
              onClick={() => handleConfirmStartCareer(selectedLeague, inspectedClub.id)}
              className="w-full h-12 rounded-2xl bg-orange-500 hover:bg-orange-400 active:scale-[0.98] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-transform cursor-pointer"
            >
              <span>{t('setup.startCareer', { club: inspectedClub.name })}</span>
              <ArrowEnd className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
