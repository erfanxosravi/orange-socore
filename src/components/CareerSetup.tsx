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
  Wallet,
  X,
} from 'lucide-react';
import { buildAllClubs, getClubsForLeague, LEAGUES } from '../engine/data';
import { translateCountry, translateLeagueName, translateObjective } from '../engine/i18n';
import { formatMoney } from '../engine/season';
import type { Club, LeagueId } from '../engine/types';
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
  onStartCareer: (leagueId: LeagueId, clubId: string) => void;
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

  const inspectedClub: Club | null = useMemo(
    () => (inspectClubId ? leagueClubs.find((c) => c.id === inspectClubId) ?? null : null),
    [inspectClubId, leagueClubs]
  );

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
    <div className="min-h-dvh w-full max-w-lg mx-auto bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 pb-8 flex flex-col">
      {/* Compact Mobile Top Bar */}
      <header className="sticky top-0 z-30 pt-safe border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md">
        <div className="px-4 h-13 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 whitespace-nowrap min-w-0">
            <Trophy className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span className="font-display text-xl font-bold tracking-tight truncate">
              {t('app.name')}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setLang(lang === 'fa' ? 'en' : 'fa')}
              aria-label={t('lang.switchAria')}
              className="min-h-[44px] px-3 flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold active:scale-95 transition-transform cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>{lang === 'fa' ? t('lang.switchToEn') : t('lang.switchToFa')}</span>
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? t('theme.switchLight') : t('theme.switchDark')}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 active:scale-95 transition-transform cursor-pointer"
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
            className="w-full p-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] text-white flex items-center justify-between gap-3 text-start transition-transform cursor-pointer shadow-sm"
          >
            <div className="min-w-0">
              <div className="text-xs text-emerald-100 font-medium">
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
          <p className="text-xs text-slate-500 dark:text-slate-400">{t('setup.intro')}</p>
        </div>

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
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <div className="text-sm font-semibold whitespace-nowrap">
                    {translateLeagueName(league.id, league.name, lang)}
                  </div>
                  <div
                    className={`text-[11px] whitespace-nowrap ${
                      active ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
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
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
            <span>{t('setup.leagueClubs', { league: activeLeagueName })}</span>
            <span>{t('setup.budgetOvr')}</span>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden">
            {leagueClubs.map((club) => {
              const isInspecting = club.id === inspectClubId;
              return (
                <button
                  key={club.id}
                  type="button"
                  onClick={() => setInspectClubId(club.id)}
                  className={`w-full min-h-[70px] px-3.5 py-3 flex items-center justify-between gap-3 text-start transition-colors active:bg-slate-100 dark:active:bg-slate-800/80 cursor-pointer ${
                    isInspecting ? 'bg-emerald-50 dark:bg-emerald-950/35' : ''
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
                      <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                        {club.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        <span className="font-mono-num ltr-nums text-emerald-600 dark:text-emerald-400 font-semibold">
                          {formatMoney(club.budget)}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{translateObjective(club.objective.label, lang)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="w-10 h-10 rounded-xl flex flex-col items-center justify-center font-mono-num ltr-nums bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      <span className="text-sm font-bold leading-none">{club.baseOvr}</span>
                      <span className="text-[9px] text-slate-500 dark:text-slate-400 leading-none mt-0.5">
                        {t('setup.ovr')}
                      </span>
                    </div>
                    <ChevronEnd className="w-4 h-4 text-slate-400" aria-hidden="true" />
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
            className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl border-t border-slate-200 dark:border-slate-800 px-4 pt-3 pb-5 pb-safe space-y-4 animate-sheet-up shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag handle + Close */}
            <div className="relative flex items-center justify-center pt-1">
              <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
              <button
                type="button"
                aria-label={t('setup.closePreview')}
                onClick={() => setInspectClubId(null)}
                className="absolute end-0 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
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
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {activeLeagueName} · {inspectedClub.stadium}
                </div>
                <h2 className="font-display text-2xl font-bold tracking-tight truncate">
                  {inspectedClub.name}
                </h2>
              </div>
            </div>

            {/* Key Numbers */}
            <div className="grid grid-cols-3 gap-2.5 py-3 border-y border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{t('setup.squadOvr')}</div>
                <div className="text-xl font-bold font-mono-num ltr-nums mt-0.5">
                  {inspectedClub.baseOvr}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t('setup.budget')}</span>
                </div>
                <div className="text-xl font-bold font-mono-num ltr-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {formatMoney(inspectedClub.budget)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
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
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t('setup.boardObjective')}
                </div>
                <div className="font-semibold truncate">
                  {translateObjective(inspectedClub.objective.label, lang)}
                </div>
              </div>
              <div className="text-end font-mono-num ltr-nums text-xs text-slate-500 dark:text-slate-400 shrink-0">
                {t('setup.bonus', { amount: formatMoney(inspectedClub.objective.prizeBonus) })}
              </div>
            </div>

            {/* Top 3 Squad Leaders */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t('setup.keyLeaders')}
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                {topStars.map((player) => (
                  <div
                    key={player.id}
                    className="px-3.5 py-2 flex items-center justify-between gap-2 text-sm"
                  >
                    <div className="min-w-0">
                      <span className="font-medium truncate">{player.name}</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 ms-2">
                        {player.role} · {t('setup.ageUnit', { age: player.age })}
                      </span>
                    </div>
                    <span className="font-mono-num ltr-nums font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                      {player.rating}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Thumb-Zone Confirm Button */}
            <button
              type="button"
              onClick={() => onStartCareer(selectedLeague, inspectedClub.id)}
              className="w-full h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-transform cursor-pointer"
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
