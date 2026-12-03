import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  Home,
  Play,
  Shield,
  Trophy,
} from 'lucide-react';
import { CareerSetup } from './components/CareerSetup';
import { ClubCrest } from './components/ClubCrest';
import { ClubView } from './components/ClubView';
import { DashboardView, type LeagueSubTab, type NavTab } from './components/DashboardView';
import { LanguageProvider } from './components/LanguageContext';
import { LanguagePickerModal } from './components/LanguagePickerModal';
import { LeagueHubView } from './components/LeagueHubView';
import { LiveMatchView } from './components/LiveMatchView';
import { SeasonEndView } from './components/SeasonEndView';
import { TacticsView } from './components/TacticsView';
import { TransfersView } from './components/TransfersView';
import { stadiumAudio } from './engine/audioEngine';
import {
  hostStadiumEvent,
  selectClubSponsor,
  setTicketPriceTier,
  upgradeCommercialFacility,
  upgradeStadium,
} from './engine/clubOps';
import { getClubsForLeague, getLeagueDef } from './engine/data';
import { inductPlayerToHallOfFame, retireShirtNumber } from './engine/hallOfFame';
import { translate, translateLeagueName, type TranslationKey } from './engine/i18n';
import {
  advanceToNewSeason,
  buyMarketPlayer,
  commitMatchday,
  computeStandings,
  createNewCareer,
  sellSquadPlayer,
} from './engine/season';
import {
  clearSavedCareer,
  loadAudioSettings,
  loadCareer,
  loadLanguage,
  loadMatchSpeedSettings,
  loadTheme,
  saveAudioSettings,
  saveCareer,
  saveLanguage,
  saveMatchSpeedSettings,
  saveTheme,
} from './engine/storage';
import type {
  AppLanguage,
  AudioSettings,
  CareerState,
  Club,
  LeagueId,
  LiveMatchState,
  MatchSpeedSettings,
  SponsorId,
  TicketPriceTier,
} from './engine/types';

const NAV_ITEMS: { id: NavTab; labelKey: TranslationKey; icon: React.FC<{ className?: string }> }[] = [
  { id: 'dashboard', labelKey: 'nav.home', icon: Home },
  { id: 'tactics', labelKey: 'nav.squad', icon: Shield },
  { id: 'league', labelKey: 'nav.league', icon: Trophy },
  { id: 'transfers', labelKey: 'nav.market', icon: ArrowLeftRight },
  { id: 'club', labelKey: 'nav.club', icon: Building2 },
];

function getInitialLanguageSetup(): { lang: AppLanguage; needsPick: boolean } {
  const params = new URLSearchParams(window.location.search);
  const urlLang = params.get('lang');
  if (urlLang === 'fa' || urlLang === 'en') {
    saveLanguage(urlLang);
    return { lang: urlLang, needsPick: false };
  }
  const stored = loadLanguage();
  if (stored) {
    return { lang: stored, needsPick: false };
  }
  if (params.get('autostart') === '1') {
    return { lang: 'en', needsPick: false };
  }
  return { lang: 'en', needsPick: true };
}

export default function App() {
  const initialLangSetup = useMemo(() => getInitialLanguageSetup(), []);
  const [language, setLanguage] = useState<AppLanguage>(initialLangSetup.lang);
  const [needsLanguagePick, setNeedsLanguagePick] = useState<boolean>(initialLangSetup.needsPick);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => loadTheme());
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => loadAudioSettings());
  const [matchSpeedSettings, setMatchSpeedSettings] = useState<MatchSpeedSettings>(() =>
    loadMatchSpeedSettings()
  );
  const [savedCareer, setSavedCareer] = useState<CareerState | null>(() => loadCareer());
  const [career, setCareer] = useState<CareerState | null>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const existing = loadCareer();
      if (existing) return existing;
      const fresh = createNewCareer('premier-league', 'ars');
      saveCareer(fresh);
      return fresh;
    }
    return null;
  });
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [leagueSubTab, setLeagueSubTab] = useState<LeagueSubTab>('table');
  const [leagueResetTick, setLeagueResetTick] = useState<number>(0);
  const [inLiveMatch, setInLiveMatch] = useState<boolean>(false);
  const [showSeasonEnd, setShowSeasonEnd] = useState<boolean>(false);

  // Sync Tailwind dark class on <html> and browser theme-color meta
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#020617' : '#f8fafc');
    }
    saveTheme(theme);
  }, [theme]);

  // Sync language, RTL direction, document title, and speech engine language
  useEffect(() => {
    const root = document.documentElement;
    root.lang = language;
    root.dir = language === 'fa' ? 'rtl' : 'ltr';
    document.title =
      language === 'fa'
        ? 'تاچ‌لاین ۲۶ — شبیه‌ساز مربیگری فوتبال'
        : 'Touchline 26 — Football Career Manager';
    if (!needsLanguagePick) {
      saveLanguage(language);
    }
  }, [language, needsLanguagePick]);

  // Sync body state attribute
  useEffect(() => {
    if (needsLanguagePick) {
      document.body.dataset.state = 'language';
    } else if (!career) {
      document.body.dataset.state = 'title';
    } else if (inLiveMatch) {
      document.body.dataset.state = 'match';
    } else if (showSeasonEnd) {
      document.body.dataset.state = 'season_end';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [needsLanguagePick, career, inLiveMatch, showSeasonEnd]);

  // Autosave whenever career changes
  useEffect(() => {
    if (career) {
      saveCareer(career);
      setSavedCareer(career);
    }
  }, [career]);

  // Sync AudioSettings with storage and Web Audio engine
  useEffect(() => {
    saveAudioSettings(audioSettings);
    stadiumAudio.updateSettings(audioSettings);
  }, [audioSettings]);

  // Persist MatchSpeedSettings
  useEffect(() => {
    saveMatchSpeedSettings(matchSpeedSettings);
  }, [matchSpeedSettings]);

  const currentStandings = useMemo(() => {
    if (!career) return [];
    return computeStandings(getClubsForLeague(career.clubs, career.leagueId), career.fixtures);
  }, [career]);

  const handleSelectInitialLanguage = (nextLang: AppLanguage) => {
    setLanguage(nextLang);
    setNeedsLanguagePick(false);
    saveLanguage(nextLang);
  };

  const handleChangeLanguage = (nextLang: AppLanguage) => {
    setLanguage(nextLang);
    setNeedsLanguagePick(false);
    saveLanguage(nextLang);
  };

  const handleUpdateAudioSettings = (next: AudioSettings) => {
    setAudioSettings(next);
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleNavigate = (tab: NavTab, sub?: LeagueSubTab) => {
    setShowSeasonEnd(false);
    if (tab === 'league') {
      setLeagueResetTick((t) => t + 1);
    }
    setActiveTab(tab);
    if (sub) setLeagueSubTab(sub);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleStartCareer = (leagueId: LeagueId, clubId: string) => {
    const fresh = createNewCareer(leagueId, clubId);
    setCareer(fresh);
    setActiveTab('dashboard');
    setInLiveMatch(false);
    setShowSeasonEnd(false);
  };

  const handleContinueCareer = () => {
    if (savedCareer) {
      setCareer(savedCareer);
      setActiveTab('dashboard');
      setInLiveMatch(false);
      setShowSeasonEnd(savedCareer.seasonComplete);
    }
  };

  const handleUpdateUserClub = (nextClub: Club) => {
    setCareer((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [nextClub.id]: nextClub,
        },
      };
    });
  };

  const handleFinishMatchday = (result: LiveMatchState) => {
    setCareer((prev) => {
      if (!prev) return prev;
      const updated = commitMatchday(prev, result);
      if (updated.seasonComplete) {
        setShowSeasonEnd(true);
      }
      return updated;
    });
    setInLiveMatch(false);
    setActiveTab('dashboard');
  };

  const handleBuyPlayer = (targetId: string): string | undefined => {
    if (!career) return 'No active career.';
    const res = buyMarketPlayer(career, targetId);
    if (!res.error) {
      setCareer(res.state);
    }
    return res.error;
  };

  const handleSellPlayer = (playerId: string): string | undefined => {
    if (!career) return 'No active career.';
    const res = sellSquadPlayer(career, playerId);
    if (!res.error) {
      setCareer(res.state);
    }
    return res.error;
  };

  const handleStartNewSeason = () => {
    setCareer((prev) => (prev ? advanceToNewSeason(prev) : prev));
    setShowSeasonEnd(false);
    setActiveTab('dashboard');
  };

  const handleResetCareer = () => {
    clearSavedCareer();
    setSavedCareer(null);
    setCareer(null);
    setInLiveMatch(false);
    setShowSeasonEnd(false);
  };

  const handleUpgradeStadium = (): string | undefined => {
    if (!career) return 'No active career.';
    const res = upgradeStadium(career);
    if (!res.error) setCareer(res.state);
    return res.error;
  };

  const handleSetTicketTier = (tier: TicketPriceTier) => {
    setCareer((prev) => (prev ? setTicketPriceTier(prev, tier) : prev));
  };

  const handleHostEvent = (eventId: string): { netProfit?: number; error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = hostStadiumEvent(career, eventId);
    if (!res.error) setCareer(res.state);
    return { netProfit: res.netProfit, error: res.error };
  };

  const handleNegotiateSponsor = (
    sponsorId: SponsorId,
    seasons: 1 | 2 | 3
  ): { netBonus?: number; error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = selectClubSponsor(career, sponsorId, seasons);
    if (!res.error) setCareer(res.state);
    return { netBonus: res.netBonus, error: res.error };
  };

  const handleUpgradeCommercial = (kind: 'merch' | 'hospitality'): string | undefined => {
    if (!career) return 'No active career.';
    const res = upgradeCommercialFacility(career, kind);
    if (!res.error) setCareer(res.state);
    return res.error;
  };

  const handleInductHallOfFame = (
    playerId: string,
    retireAlso = false
  ): { playerName?: string; reassignedNote?: string; error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = inductPlayerToHallOfFame(career, playerId, retireAlso);
    if (!res.error) setCareer(res.state);
    return {
      playerName: res.entry?.playerName,
      reassignedNote: res.reassignedNote,
      error: res.error,
    };
  };

  const handleRetireShirtNumber = (
    hofEntryId: string
  ): { retiredNumber?: number; reassignedNote?: string; error?: string } => {
    if (!career) return { error: 'No active career.' };
    const res = retireShirtNumber(career, hofEntryId);
    if (!res.error) setCareer(res.state);
    return {
      retiredNumber: res.retiredNumber,
      reassignedNote: res.reassignedNote,
      error: res.error,
    };
  };

  if (needsLanguagePick) {
    return (
      <LanguageProvider lang={language} onChangeLang={handleChangeLanguage}>
        <div className="min-h-dvh bg-slate-200 dark:bg-black">
          <LanguagePickerModal onSelectLanguage={handleSelectInitialLanguage} />
        </div>
      </LanguageProvider>
    );
  }

  if (!career) {
    const savedSummary = savedCareer
      ? {
          clubName: savedCareer.clubs[savedCareer.userClubId]?.name ?? 'Saved Club',
          shortName: savedCareer.clubs[savedCareer.userClubId]?.shortName ?? 'SAV',
          leagueName: translateLeagueName(
            savedCareer.leagueId,
            getLeagueDef(savedCareer.leagueId).name,
            language
          ),
          season: savedCareer.season,
          matchday: Math.min(18, savedCareer.matchday),
        }
      : undefined;

    return (
      <LanguageProvider lang={language} onChangeLang={handleChangeLanguage}>
        <div className="min-h-dvh bg-slate-200 dark:bg-black">
          <CareerSetup
            hasSavedCareer={Boolean(savedCareer)}
            savedClubSummary={savedSummary}
            theme={theme}
            onToggleTheme={toggleTheme}
            onContinueCareer={handleContinueCareer}
            onStartCareer={handleStartCareer}
          />
        </div>
      </LanguageProvider>
    );
  }

  const userClub = career.clubs[career.userClubId];
  const nextFixture = career.fixtures.find(
    (f) =>
      !f.played &&
      f.matchday === career.matchday &&
      (f.homeClubId === userClub.id || f.awayClubId === userClub.id)
  );

  return (
    <LanguageProvider lang={language} onChangeLang={handleChangeLanguage}>
      <div className="min-h-dvh bg-slate-200 dark:bg-black">
        <div className="min-h-dvh w-full max-w-lg mx-auto bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 pb-22 flex flex-col">
          {/* Compact Mobile Top App Bar (52px) */}
          <header className="sticky top-0 z-30 pt-safe border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md">
            <div className="px-4 h-13 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <ClubCrest
                  shortName={userClub.shortName}
                  primaryColor={userClub.primaryColor}
                  secondaryColor={userClub.secondaryColor}
                  size="sm"
                />
                <span className="font-display text-lg font-bold tracking-tight truncate whitespace-nowrap">
                  {userClub.name}
                </span>
              </div>

              <div className="shrink-0">
                {inLiveMatch ? (
                  <span className="text-xs font-mono-num font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                    {translate(language, 'topbar.mdLive', { md: career.matchday })}
                  </span>
                ) : career.seasonComplete ? (
                  <button
                    type="button"
                    onClick={() => setShowSeasonEnd(true)}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.97] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-transform"
                  >
                    <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{translate(language, 'topbar.verdict')}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setShowSeasonEnd(false);
                      setInLiveMatch(true);
                    }}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.97] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-transform"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>{translate(language, 'topbar.playMd', { md: career.matchday })}</span>
                  </button>
                )}
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="px-3.5 pt-4 flex-1">
            {inLiveMatch && nextFixture ? (
              <LiveMatchView
                fixture={nextFixture}
                homeClub={career.clubs[nextFixture.homeClubId]}
                awayClub={career.clubs[nextFixture.awayClubId]}
                userClubId={userClub.id}
                standings={currentStandings}
                audioSettings={audioSettings}
                matchSpeedSettings={matchSpeedSettings}
                onUpdateAudioSettings={handleUpdateAudioSettings}
                onUpdateMatchSpeedSettings={setMatchSpeedSettings}
                onFinishMatchday={handleFinishMatchday}
              />
            ) : showSeasonEnd && career.seasonComplete ? (
              <SeasonEndView
                career={career}
                onStartNewSeason={handleStartNewSeason}
                onBackToDashboard={() => handleNavigate('league', 'table')}
              />
            ) : activeTab === 'dashboard' ? (
              <DashboardView
                career={career}
                onNavigate={handleNavigate}
                onPlayNextMatch={() => setInLiveMatch(true)}
                onOpenSeasonEnd={() => setShowSeasonEnd(true)}
              />
            ) : activeTab === 'tactics' ? (
              <TacticsView club={userClub} onUpdateClub={handleUpdateUserClub} />
            ) : activeTab === 'league' ? (
              <LeagueHubView
                career={career}
                subTab={leagueSubTab}
                resetSignal={leagueResetTick}
                onChangeSubTab={setLeagueSubTab}
              />
            ) : activeTab === 'transfers' ? (
              <TransfersView
                career={career}
                onBuyPlayer={handleBuyPlayer}
                onSellPlayer={handleSellPlayer}
              />
            ) : (
              <ClubView
                career={career}
                theme={theme}
                audioSettings={audioSettings}
                onUpdateAudioSettings={handleUpdateAudioSettings}
                onToggleTheme={toggleTheme}
                onResetCareer={handleResetCareer}
                onUpgradeStadium={handleUpgradeStadium}
                onSetTicketTier={handleSetTicketTier}
                onHostEvent={handleHostEvent}
                onNegotiateSponsor={handleNegotiateSponsor}
                onUpgradeCommercial={handleUpgradeCommercial}
                onInductHallOfFame={handleInductHallOfFame}
                onRetireShirtNumber={handleRetireShirtNumber}
              />
            )}
          </main>

          {/* Dedicated 5-Tab Mobile Bottom Bar (<= 15% sticky height with top bar) */}
          {!inLiveMatch && (
            <nav
              aria-label={translate(language, 'nav.mobileAria')}
              className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg z-30 h-[60px] pb-safe bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = !showSeasonEnd && activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-1 text-[11px] cursor-pointer active:scale-95 transition-transform ${
                      isActive
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'text-slate-500 dark:text-slate-400 font-medium'
                    }`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                    <span className="truncate max-w-full">{translate(language, item.labelKey)}</span>
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </div>
    </LanguageProvider>
  );
}
