import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Briefcase,
  Building,
  Calendar,
  ChevronRight,
  Moon,
  RotateCcw,
  Sun,
  Ticket,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from 'lucide-react';
import { stadiumAudio } from '../engine/audioEngine';
import {
  createInitialClubManagement,
  estimateMatchdayTicketForecast,
  getEventProjectedNet,
  getStadiumCapacity,
  getStadiumTierLabel,
  getStadiumUpgradeCost,
  getTicketOption,
  getWeeklyCommercialBreakdown,
  STADIUM_EVENTS,
  TICKET_OPTIONS,
} from '../engine/clubOps';
import { getClubsForLeague, getLeagueDef } from '../engine/data';
import { getClubHarmony } from '../engine/harmony';
import { computeStandings, formatMoney, getOrdinal } from '../engine/season';
import { createStarterSponsorContract, getSponsorBrand } from '../engine/sponsors';
import type { AudioSettings, CareerState, SponsorId, TicketPriceTier } from '../engine/types';
import { AudioSettingsPanel } from './AudioSettingsPanel';
import { ClubCrest } from './ClubCrest';
import { ClubHallOfFameView } from './ClubHallOfFameView';
import { ClubSponsorsView } from './ClubSponsorsView';
import { FinancesView } from './FinancesView';

type ClubSection =
  | 'hub'
  | 'finances'
  | 'stadium'
  | 'sponsors'
  | 'events'
  | 'hall-of-fame'
  | 'history'
  | 'audio';

interface ClubViewProps {
  career: CareerState;
  theme: 'dark' | 'light';
  audioSettings: AudioSettings;
  onUpdateAudioSettings: (next: AudioSettings) => void;
  onToggleTheme: () => void;
  onResetCareer: () => void;
  onUpgradeStadium: () => string | undefined;
  onSetTicketTier: (tier: TicketPriceTier) => void;
  onHostEvent: (eventId: string) => { netProfit?: number; error?: string };
  onNegotiateSponsor: (
    sponsorId: SponsorId,
    seasons: 1 | 2 | 3
  ) => { netBonus?: number; error?: string };
  onUpgradeCommercial: (kind: 'merch' | 'hospitality') => string | undefined;
  onInductHallOfFame: (
    playerId: string,
    retireAlso?: boolean
  ) => { playerName?: string; reassignedNote?: string; error?: string };
  onRetireShirtNumber: (
    hofEntryId: string
  ) => { retiredNumber?: number; reassignedNote?: string; error?: string };
}

const SECTION_TITLES: Record<Exclude<ClubSection, 'hub'>, string> = {
  finances: 'Finances & Ledger',
  stadium: 'Stadium & Tickets',
  sponsors: 'Sponsorships & Merch',
  events: 'Stadium Events',
  'hall-of-fame': 'Hall of Fame & Shirts',
  history: 'Harmony & History',
  audio: 'Matchday Audio',
};

export const ClubView: React.FC<ClubViewProps> = ({
  career,
  theme,
  audioSettings,
  onUpdateAudioSettings,
  onToggleTheme,
  onResetCareer,
  onUpgradeStadium,
  onSetTicketTier,
  onHostEvent,
  onNegotiateSponsor,
  onUpgradeCommercial,
  onInductHallOfFame,
  onRetireShirtNumber,
}) => {
  const [section, setSection] = useState<ClubSection>('hub');
  const [confirmReset, setConfirmReset] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const userClub = career.clubs[career.userClubId];
  const leagueDef = getLeagueDef(career.leagueId);
  const harmony = getClubHarmony(userClub);
  const mgmt = career.clubManagement ?? createInitialClubManagement(userClub);
  const activeSponsor = mgmt.activeSponsor ?? createStarterSponsorContract(userClub);
  const sponsorBrand = getSponsorBrand(activeSponsor.sponsorId);

  const capacity = getStadiumCapacity(mgmt);
  const stadiumTierLabel = getStadiumTierLabel(mgmt.stadiumLevel);
  const stadiumUpgradeCost = getStadiumUpgradeCost(userClub, mgmt.stadiumLevel);
  const nextCapacity = getStadiumCapacity({
    ...mgmt,
    stadiumLevel: Math.min(5, mgmt.stadiumLevel + 1),
  });

  const leagueClubs = useMemo(
    () => getClubsForLeague(career.clubs, career.leagueId),
    [career.clubs, career.leagueId]
  );
  const standings = useMemo(
    () => computeStandings(leagueClubs, career.fixtures),
    [leagueClubs, career.fixtures]
  );
  const nextHomeFixture = useMemo(
    () =>
      career.fixtures.find(
        (f) => !f.played && f.homeClubId === userClub.id && f.matchday >= career.matchday
      ) ?? null,
    [career.fixtures, userClub.id, career.matchday]
  );
  const nextHomeOpp = nextHomeFixture ? career.clubs[nextHomeFixture.awayClubId] ?? null : null;
  const ticketForecast = useMemo(
    () => estimateMatchdayTicketForecast(userClub, mgmt, standings, nextHomeOpp),
    [userClub, mgmt, standings, nextHomeOpp]
  );
  const commercial = useMemo(
    () => getWeeklyCommercialBreakdown(userClub, mgmt, false),
    [userClub, mgmt]
  );
  const weeklyWages = useMemo(
    () => userClub.squad.reduce((sum, p) => sum + p.wage, 0),
    [userClub.squad]
  );

  const hofLegends = career.hallOfFame?.[userClub.id] ?? [];
  const retiredNumbers = career.retiredNumbers?.[userClub.id] ?? [];
  const eventAvailable = !career.seasonComplete && mgmt.lastEventMatchday < career.matchday;
  const activeTicketOpt = getTicketOption(mgmt.ticketTier);

  const openSection = (next: ClubSection) => {
    setSection(next);
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleStadiumUpgradeClick = () => {
    const err = onUpgradeStadium();
    if (err) {
      setFeedback({ type: 'err', text: err });
    } else {
      setFeedback({
        type: 'ok',
        text: `${userClub.stadium} expanded to Lv.${mgmt.stadiumLevel + 1} (${nextCapacity.toLocaleString()} seats).`,
      });
    }
  };

  const handleTicketSelect = (tier: TicketPriceTier) => {
    onSetTicketTier(tier);
    const opt = TICKET_OPTIONS.find((t) => t.id === tier);
    setFeedback({
      type: 'ok',
      text: `Matchday tickets set to ${opt?.label ?? tier} (€${opt?.price ?? 45}).`,
    });
  };

  const handleEventClick = (eventId: string, title: string) => {
    const res = onHostEvent(eventId);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
    } else {
      setFeedback({
        type: 'ok',
        text: `Hosted ${title}! Net +${formatMoney(res.netProfit ?? 0)} added to budget.`,
      });
    }
  };

  const handleSponsorNegotiate = (sponsorId: SponsorId, seasons: 1 | 2 | 3) => {
    const brand = getSponsorBrand(sponsorId);
    const res = onNegotiateSponsor(sponsorId, seasons);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
    } else {
      const cash = res.netBonus ?? 0;
      setFeedback({
        type: 'ok',
        text: `Signed ${seasons}-season deal with ${brand.name} (${cash >= 0 ? '+' : ''}${formatMoney(cash)} net bonus).`,
      });
    }
  };

  const handleCommercialUpgradeClick = (kind: 'merch' | 'hospitality') => {
    const err = onUpgradeCommercial(kind);
    if (err) {
      setFeedback({ type: 'err', text: err });
    } else {
      const label = kind === 'merch' ? 'Club Megastore & Merch' : 'VIP Hospitality Boxes';
      const nextLv = kind === 'merch' ? mgmt.merchLevel + 1 : mgmt.hospitalityLevel + 1;
      setFeedback({ type: 'ok', text: `${label} upgraded to Level ${nextLv}.` });
    }
  };

  const handleInductPlayer = (playerId: string, retireAlso = false) => {
    const res = onInductHallOfFame(playerId, retireAlso);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
    } else {
      setFeedback({
        type: 'ok',
        text: `${res.playerName ?? 'Player'} inducted into the ${userClub.shortName} Hall of Fame!${
          res.reassignedNote ? ` (${res.reassignedNote})` : ''
        }`,
      });
    }
  };

  const handleRetireNumber = (hofEntryId: string) => {
    const res = onRetireShirtNumber(hofEntryId);
    if (res.error) {
      setFeedback({ type: 'err', text: res.error });
    } else {
      setFeedback({
        type: 'ok',
        text: `Shirt #${res.retiredNumber} permanently retired at ${userClub.name}.${
          res.reassignedNote ? ` ${res.reassignedNote}.` : ''
        }`,
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Focused Sub-view Top Navigation Bar */}
      {section !== 'hub' && (
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => openSection('hub')}
            className="min-h-[44px] px-3 -ml-1 rounded-xl text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Club Hub</span>
          </button>
          <h2 className="font-display text-lg font-bold truncate">{SECTION_TITLES[section]}</h2>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setFeedback(null)}
            className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* CLUB HUB LANDING */}
      {section === 'hub' && (
        <div className="space-y-4">
          {/* Clean Club Identity Card */}
          <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <ClubCrest
                  shortName={userClub.shortName}
                  primaryColor={userClub.primaryColor}
                  secondaryColor={userClub.secondaryColor}
                  size="lg"
                />
                <div className="min-w-0">
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {leagueDef.name} · {userClub.stadium}
                  </div>
                  <h2 className="font-display text-2xl font-bold truncate">{userClub.name}</h2>
                </div>
              </div>
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center font-display font-bold text-xs text-white shrink-0"
                style={{ backgroundColor: sponsorBrand.brandColor }}
                title={`Main Sponsor: ${activeSponsor.brandName}`}
              >
                {sponsorBrand.monogram}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 font-mono-num">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Budget</div>
                <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {formatMoney(userClub.budget)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Net / Week</div>
                <div
                  className={`text-sm font-bold mt-0.5 ${
                    commercial.totalGuaranteed - weeklyWages >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {commercial.totalGuaranteed - weeklyWages >= 0 ? '+' : ''}
                  {formatMoney(commercial.totalGuaranteed - weeklyWages)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Trophies</div>
                <div className="text-sm font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                  {career.trophiesWon ?? 0} Titles
                </div>
              </div>
            </div>

            <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-500 dark:text-slate-400 truncate">
                Board: <strong className="text-slate-800 dark:text-slate-200">{userClub.objective.label}</strong>
              </span>
              <span className="font-mono-num font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                +{formatMoney(userClub.objective.prizeBonus)}
              </span>
            </div>
          </section>

          {/* Group 1: Commercial & Operations */}
          <section className="space-y-1.5">
            <h3 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Commercial &amp; Operations
            </h3>
            <div className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
              <button
                type="button"
                onClick={() => openSection('finances')}
                className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-left active:bg-slate-100 dark:active:bg-slate-800 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Wallet className="w-4.5 h-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm">Finances &amp; Ledger</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {career.finances.length}{' '}
                      {career.finances.length === 1 ? 'record' : 'records'} · Payroll{' '}
                      {formatMoney(weeklyWages)}/wk
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => openSection('stadium')}
                className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-left active:bg-slate-100 dark:active:bg-slate-800 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-sky-600/12 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                    <Building className="w-4.5 h-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm">Stadium &amp; Tickets</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      Lv.{mgmt.stadiumLevel} ({capacity.toLocaleString()} seats) · {activeTicketOpt.label} €{activeTicketOpt.price}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => openSection('sponsors')}
                className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-left active:bg-slate-100 dark:active:bg-slate-800 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-indigo-600/12 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <Briefcase className="w-4.5 h-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm">Sponsorships &amp; Merch</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {activeSponsor.brandName} ({activeSponsor.seasonsRemaining}y left) · Merch Lv.{mgmt.merchLevel}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => openSection('events')}
                className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-left active:bg-slate-100 dark:active:bg-slate-800 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-violet-600/12 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                    <Calendar className="w-4.5 h-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm">Stadium Events</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {career.seasonComplete
                        ? 'Opens in new season'
                        : eventAvailable
                          ? `1 event slot open for MD ${career.matchday}`
                          : `Booked for MD ${career.matchday}`}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </section>

          {/* Group 2: Legacy & Club History */}
          <section className="space-y-1.5">
            <h3 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Legacy &amp; Culture
            </h3>
            <div className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
              <button
                type="button"
                onClick={() => openSection('hall-of-fame')}
                className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-left active:bg-slate-100 dark:active:bg-slate-800 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Award className="w-4.5 h-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm">Hall of Fame &amp; Retired Shirts</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {hofLegends.length} {hofLegends.length === 1 ? 'Legend' : 'Legends'} ·{' '}
                      {retiredNumbers.length}{' '}
                      {retiredNumbers.length === 1 ? 'Retired #' : 'Retired #s'}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => openSection('history')}
                className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-left active:bg-slate-100 dark:active:bg-slate-800 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Users className="w-4.5 h-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm">Team Harmony &amp; History</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {harmony.harmonyScore}% Harmony (+{harmony.avgBonus.toFixed(1)} OVR) ·{' '}
                      {career.history.length} Seasons
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </section>

          {/* Group 3: App Preferences */}
          <section className="space-y-1.5">
            <h3 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Preferences
            </h3>
            <div className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between text-sm font-medium active:bg-slate-100 dark:active:bg-slate-800 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  {theme === 'dark' ? (
                    <Sun className="w-4 h-4 text-amber-500" aria-hidden="true" />
                  ) : (
                    <Moon className="w-4 h-4 text-slate-600" aria-hidden="true" />
                  )}
                  <span>Appearance</span>
                </div>
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => openSection('audio')}
                className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between text-sm font-medium active:bg-slate-100 dark:active:bg-slate-800 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {audioSettings.muted ? (
                    <VolumeX className="w-4 h-4 text-rose-500 shrink-0" aria-hidden="true" />
                  ) : (
                    <Volume2
                      className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span>Matchday Audio</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 font-mono-num">
                    {audioSettings.muted ? 'Muted' : `Crowd ${audioSettings.crowd}%`}
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
                </div>
              </button>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between text-sm font-medium text-rose-600 dark:text-rose-400 active:bg-rose-50 dark:active:bg-rose-950/30 cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>Start New Career</span>
                  </div>
                  <span className="text-xs opacity-80">Reset Save</span>
                </button>
              ) : (
                <div className="p-4 space-y-3 bg-rose-50/60 dark:bg-rose-950/25">
                  <p className="text-xs text-rose-900 dark:text-rose-200 font-medium">
                    Replace your autosaved {userClub.name} career and return to club selection?
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold cursor-pointer"
                    >
                      Keep Playing
                    </button>
                    <button
                      type="button"
                      onClick={onResetCareer}
                      className="min-h-[44px] rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      Confirm Reset
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* SECTION: FINANCES */}
      {section === 'finances' && <FinancesView career={career} />}

      {/* SECTION: STADIUM & TICKET PRICING */}
      {section === 'stadium' && (
        <div className="space-y-4">
          <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-4 space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>Stadium Infrastructure</span>
                </div>
                <h3 className="font-display text-lg font-bold truncate mt-0.5">{userClub.stadium}</h3>
              </div>
              <span className="font-mono-num text-xs font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                Lv.{mgmt.stadiumLevel}/5
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 py-2.5 border-y border-slate-100 dark:border-slate-800">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Seat Capacity</div>
                <div className="font-display text-xl font-bold font-mono-num">
                  {capacity.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Facility Tier</div>
                <div className="text-sm font-semibold mt-1">{stadiumTierLabel}</div>
              </div>
            </div>

            {mgmt.stadiumLevel < 5 ? (
              <div className="space-y-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Expand to <strong className="text-slate-800 dark:text-slate-200">{nextCapacity.toLocaleString()} seats</strong> (+22% capacity &amp; +25% event payouts).
                </p>
                <button
                  type="button"
                  disabled={userClub.budget < stadiumUpgradeCost}
                  onClick={handleStadiumUpgradeClick}
                  className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-transform cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>
                    Upgrade to Lv.{mgmt.stadiumLevel + 1} · {formatMoney(stadiumUpgradeCost)}
                  </span>
                </button>
              </div>
            ) : (
              <div className="py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                World-Class Level 5 Stadium completed.
              </div>
            )}
          </section>

          <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-4 space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Ticket className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>Ticket Pricing &amp; Demand</span>
                </div>
                <h3 className="font-semibold text-sm mt-0.5">
                  {nextHomeFixture && nextHomeOpp
                    ? `Next Home: MD${nextHomeFixture.matchday} vs ${nextHomeOpp.shortName}`
                    : 'Season Home Gate Forecast'}
                </h3>
              </div>
              <span className="font-mono-num text-xs font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                {ticketForecast.demandLabel} ({ticketForecast.demandScore}%)
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {TICKET_OPTIONS.map((opt) => {
                const active = mgmt.ticketTier === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleTicketSelect(opt.id)}
                    className={`min-h-[64px] p-3 rounded-xl border text-left transition-colors active:scale-[0.98] cursor-pointer ${
                      active
                        ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/35'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-xs">{opt.label}</span>
                      <span className="font-mono-num text-sm font-bold text-emerald-600 dark:text-emerald-400">
                        €{opt.price}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-tight">
                      {opt.hint}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Match Factor</span>
                <span className="font-medium truncate max-w-[200px]">{ticketForecast.reason}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Projected Attendance</span>
                <span className="font-mono-num font-semibold">
                  {ticketForecast.projectedAttendance.toLocaleString()} /{' '}
                  {ticketForecast.capacity.toLocaleString()} ({Math.round(ticketForecast.fillRate * 100)}
                  %)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Projected Home Gate</span>
                <span className="font-mono-num font-bold text-emerald-600 dark:text-emerald-400">
                  +{formatMoney(ticketForecast.projectedGateIncome)}
                </span>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* SECTION: SPONSORSHIPS & COMMERCIAL */}
      {section === 'sponsors' && (
        <ClubSponsorsView
          career={career}
          userClub={userClub}
          mgmt={mgmt}
          onNegotiateSponsor={handleSponsorNegotiate}
          onUpgradeCommercial={handleCommercialUpgradeClick}
        />
      )}

      {/* SECTION: STADIUM EVENTS */}
      {section === 'events' && (
        <div className="space-y-3">
          <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>Matchweek Availability</span>
              </div>
              <div className="font-semibold text-sm mt-0.5">
                {career.seasonComplete
                  ? 'Off-season — start next season to host'
                  : eventAvailable
                    ? `1 event slot open for MD ${career.matchday}`
                    : `Booked for MD ${career.matchday} · Next slot MD ${career.matchday + 1}`}
              </div>
            </div>
            <div className="text-right font-mono-num shrink-0">
              <div className="text-lg font-bold">{mgmt.eventsHosted}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Hosted</div>
            </div>
          </section>

          <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            {STADIUM_EVENTS.map((ev) => {
              const { cost, net } = getEventProjectedNet(ev, userClub, mgmt);
              const canAfford = userClub.budget >= cost;
              const disabled = !eventAvailable || !canAfford;

              return (
                <div key={ev.id} className="p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                      {ev.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {ev.subtitle} · {cost === 0 ? 'No cost' : `Cost ${formatMoney(cost)}`}
                    </div>
                    <div className="font-mono-num text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      Net Profit +{formatMoney(net)}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={`Host ${ev.title}`}
                    onClick={() => handleEventClick(ev.id, ev.title)}
                    className="min-h-[44px] min-w-[84px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.97] disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 text-white text-xs font-semibold inline-flex items-center justify-center shrink-0 transition-transform cursor-pointer disabled:cursor-not-allowed"
                  >
                    Host
                  </button>
                </div>
              );
            })}
          </section>
        </div>
      )}

      {/* SECTION: HALL OF FAME & RETIRED SHIRTS */}
      {section === 'hall-of-fame' && (
        <ClubHallOfFameView
          career={career}
          userClub={userClub}
          onInductPlayer={handleInductPlayer}
          onRetireNumber={handleRetireNumber}
        />
      )}

      {/* SECTION: TEAM HARMONY & SEASON HISTORY */}
      {section === 'history' && (
        <div className="space-y-4">
          <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>Team Harmony · {harmony.tierLabel}</span>
              </span>
              <span className="font-mono-num font-bold text-emerald-600 dark:text-emerald-400">
                {harmony.harmonyScore}% (+{harmony.avgBonus.toFixed(1)} OVR)
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${harmony.harmonyScore}%` }}
              />
            </div>
            <div className="grid grid-cols-4 gap-1.5 text-center font-mono-num text-[11px]">
              <div className="py-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                <div className="font-bold">{harmony.counts.newCount}</div>
                <div className="text-slate-500 dark:text-slate-400">New</div>
              </div>
              <div className="py-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                <div className="font-bold">{harmony.counts.oneMonthCount}</div>
                <div className="text-slate-500 dark:text-slate-400">1m+</div>
              </div>
              <div className="py-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                <div className="font-bold">{harmony.counts.sixMonthCount}</div>
                <div className="text-slate-500 dark:text-slate-400">6m+</div>
              </div>
              <div className="py-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                <div className="font-bold">{harmony.counts.oneYearCount}</div>
                <div className="text-slate-500 dark:text-slate-400">1y+</div>
              </div>
            </div>
          </section>

          <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Trophy className="w-4 h-4 text-amber-500" aria-hidden="true" />
                <span>Career Season History</span>
              </div>
              <span className="font-mono-num text-xs font-semibold text-amber-600 dark:text-amber-400">
                {career.trophiesWon ?? 0} Trophies
              </span>
            </div>

            {career.history.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Completed seasons, league finishes, and trophy wins will be recorded here.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {career.history.map((h) => (
                  <div key={h.season} className="px-4 py-3 space-y-1 text-xs">
                    <div className="flex items-center justify-between font-semibold text-sm">
                      <span>
                        Season {h.season} · {h.finalRank}
                        {getOrdinal(h.finalRank)}
                      </span>
                      <span className="font-mono-num">{h.points} pts</span>
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      {h.leagueName} · {h.won}W-{h.drawn}D-{h.lost}L · Verdict: {h.verdict}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
      {/* SECTION: MATCHDAY AUDIO SETTINGS */}
      {section === 'audio' && (
        <AudioSettingsPanel
          settings={audioSettings}
          onChange={onUpdateAudioSettings}
          onTestSound={() => stadiumAudio.playPreviewGoalCelebration(audioSettings)}
        />
      )}
    </div>
  );
};
