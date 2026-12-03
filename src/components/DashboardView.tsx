import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Play,
  Shield,
  TrendingUp,
  Trophy,
  Users,
  Wallet,
} from 'lucide-react';
import { getClubsForLeague, getLeagueDef } from '../engine/data';
import { getTeamLineRatings } from '../engine/formations';
import { getClubHarmony } from '../engine/harmony';
import {
  formatFormLetter,
  formatRankOrdinal,
  translateHarmonyNext,
  translateHarmonyTier,
  translateLeagueName,
  translateMentality,
  translateObjective,
} from '../engine/i18n';
import { computeStandings, computeTopScorers, formatMoney } from '../engine/season';
import type { CareerState } from '../engine/types';
import { ClubCrest } from './ClubCrest';
import { useLanguage } from './LanguageContext';

export type NavTab = 'dashboard' | 'tactics' | 'league' | 'transfers' | 'club';
export type LeagueSubTab = 'table' | 'fixtures' | 'scorers';

interface DashboardViewProps {
  career: CareerState;
  onNavigate: (tab: NavTab, leagueSub?: LeagueSubTab) => void;
  onPlayNextMatch: () => void;
  onOpenSeasonEnd: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  career,
  onNavigate,
  onPlayNextMatch,
  onOpenSeasonEnd,
}) => {
  const { lang, isRtl, t } = useLanguage();
  const userClub = career.clubs[career.userClubId];
  const leagueDef = getLeagueDef(career.leagueId);
  const leagueName = translateLeagueName(leagueDef.id, leagueDef.name, lang);
  const leagueClubs = getClubsForLeague(career.clubs, career.leagueId);
  const standings = computeStandings(leagueClubs, career.fixtures);
  const userRow = standings.find((r) => r.clubId === userClub.id) ?? standings[0];
  const lineRatings = getTeamLineRatings(userClub);
  const harmony = getClubHarmony(userClub);
  const scorers = computeTopScorers([userClub], 3);
  const ArrowEnd = isRtl ? ArrowLeft : ArrowRight;

  const nextFixture = career.fixtures.find(
    (f) =>
      !f.played &&
      f.matchday === career.matchday &&
      (f.homeClubId === userClub.id || f.awayClubId === userClub.id)
  );
  const homeClub = nextFixture ? career.clubs[nextFixture.homeClubId] : null;
  const awayClub = nextFixture ? career.clubs[nextFixture.awayClubId] : null;

  const lastMatches = career.fixtures
    .filter((f) => f.played && (f.homeClubId === userClub.id || f.awayClubId === userClub.id))
    .slice(-3)
    .reverse();

  const retirementAlerts = [...(career.retirementNotifications ?? [])]
    .sort((a, b) => {
      const aUser = a.clubId === userClub.id ? 1 : 0;
      const bUser = b.clubId === userClub.id ? 1 : 0;
      if (bUser !== aUser) return bUser - aUser;
      return b.matchday - a.matchday;
    })
    .slice(0, 4);

  return (
    <div className="space-y-4">
      {/* Primary Matchday Hero Card */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-4 space-y-4">
        {career.seasonComplete ? (
          <div className="space-y-3">
            <div className="space-y-1">
              <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {t('dash.seasonComplete', { season: career.season, league: leagueName })}
              </div>
              <h2 className="font-display text-2xl font-bold">
                {t('dash.finished', {
                  rank: formatRankOrdinal(userRow.rank, lang),
                  pts: userRow.points,
                })}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {t('dash.reviewVerdict', { nextSeason: career.season + 1 })}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSeasonEnd}
              className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-transform cursor-pointer"
            >
              <Trophy className="w-4 h-4" aria-hidden="true" />
              <span>{t('dash.viewVerdict')}</span>
            </button>
          </div>
        ) : nextFixture && homeClub && awayClub ? (
          <>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                {t('dash.seasonMd', { season: career.season, md: career.matchday })}
              </span>
              <span className="truncate">{homeClub.stadium}</span>
            </div>

            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 py-1">
              <div className="flex flex-col items-center text-center min-w-0 gap-2">
                <ClubCrest
                  shortName={homeClub.shortName}
                  primaryColor={homeClub.primaryColor}
                  secondaryColor={homeClub.secondaryColor}
                  size="lg"
                />
                <div className="min-w-0 w-full">
                  <div className="font-display text-base font-bold leading-tight truncate">
                    {homeClub.name}
                  </div>
                  <div className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                    {t('dash.homeOvr', { ovr: getTeamLineRatings(homeClub).overall })}
                  </div>
                </div>
              </div>

              <span className="font-display text-base font-bold text-slate-400 px-1">
                {t('dash.vs')}
              </span>

              <div className="flex flex-col items-center text-center min-w-0 gap-2">
                <ClubCrest
                  shortName={awayClub.shortName}
                  primaryColor={awayClub.primaryColor}
                  secondaryColor={awayClub.secondaryColor}
                  size="lg"
                />
                <div className="min-w-0 w-full">
                  <div className="font-display text-base font-bold leading-tight truncate">
                    {awayClub.name}
                  </div>
                  <div className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                    {t('dash.awayOvr', { ovr: getTeamLineRatings(awayClub).overall })}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={onPlayNextMatch}
                className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-transform cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>{t('dash.kickOff', { md: career.matchday })}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tactics')}
                className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 active:scale-[0.99] text-xs font-semibold text-slate-800 dark:text-slate-200 transition-transform cursor-pointer"
              >
                {t('dash.editLineup', {
                  formation: userClub.formation,
                  mentality: translateMentality(userClub.mentality, lang),
                })}
              </button>
            </div>
          </>
        ) : null}
      </section>

      {/* 2x2 Quick Shortcut Metric Tiles */}
      <section className="grid grid-cols-2 gap-3" aria-label={t('dash.shortcutsAria')}>
        <button
          type="button"
          onClick={() => onNavigate('league', 'table')}
          className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-3.5 text-start active:scale-[0.98] transition-transform cursor-pointer"
        >
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>{t('dash.leaguePosition')}</span>
            <Trophy className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          </div>
          <div className="font-display text-2xl font-bold font-mono-num mt-1">
            {formatRankOrdinal(userRow.rank, lang)}
            <span className="text-xs font-sans font-normal text-slate-500 dark:text-slate-400 ms-1.5">
              {t('dash.ptsShort', { pts: userRow.points })}
            </span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
            {t('dash.target', { objective: translateObjective(userClub.objective.label, lang) })}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('transfers')}
          className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-3.5 text-start active:scale-[0.98] transition-transform cursor-pointer"
        >
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>{t('dash.transferBudget')}</span>
            <Wallet className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          </div>
          <div className="font-display text-2xl font-bold font-mono-num ltr-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {formatMoney(userClub.budget)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
            {t('dash.tapMarket')}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tactics')}
          className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-3.5 text-start active:scale-[0.98] transition-transform cursor-pointer"
        >
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>{t('dash.startingXI')}</span>
            <Shield className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          </div>
          <div className="font-display text-2xl font-bold font-mono-num ltr-nums mt-1">
            {lineRatings.overall} {t('setup.ovr')}
          </div>
          <div className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400 mt-1 truncate">
            {t('dash.lineBreakdown', {
              att: lineRatings.attack,
              mid: lineRatings.midfield,
              def: lineRatings.defense,
            })}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('league', 'fixtures')}
          className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-3.5 text-start active:scale-[0.98] transition-transform cursor-pointer"
        >
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>{t('dash.recentForm')}</span>
            <TrendingUp className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          </div>
          <div className="flex items-center gap-1 mt-2 min-h-[24px]">
            {userRow.form.length === 0 ? (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {t('dash.noMatchesYet')}
              </span>
            ) : (
              userRow.form.slice(-4).map((res, i) => (
                <span
                  key={i}
                  className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold font-mono-num ${
                    res === 'W'
                      ? 'bg-emerald-600 text-white'
                      : res === 'D'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-rose-600 text-white'
                  }`}
                >
                  {formatFormLetter(res, lang)}
                </span>
              ))
            )}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 truncate">
            {t('dash.viewFixtures')}
          </div>
        </button>
      </section>

      {/* Team Harmony Summary Card */}
      <button
        type="button"
        onClick={() => onNavigate('tactics')}
        className="w-full border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 p-4 text-start space-y-2.5 active:scale-[0.99] transition-transform cursor-pointer"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold min-w-0">
            <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {t('dash.teamHarmony', { tier: translateHarmonyTier(harmony.tierLabel, lang) })}
            </span>
          </div>
          <span className="font-mono-num ltr-nums text-sm font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
            {harmony.harmonyScore}% (+{harmony.avgBonus.toFixed(1)})
          </span>
        </div>
        <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-emerald-600 transition-all duration-300"
            style={{ width: `${harmony.harmonyScore}%` }}
          />
        </div>
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="truncate">
            {t('dash.harmonyNext', {
              months: harmony.avgMonths,
              next: translateHarmonyNext(harmony.nextMilestoneLabel, lang),
            })}
          </span>
          <ArrowEnd className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </div>
      </button>

      {/* Player Retirement Notifications */}
      {retirementAlerts.length > 0 && (
        <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Clock className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
              <span>{t('retire.sectionTitle')}</span>
            </div>
            <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
              {retirementAlerts.length}
            </span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {retirementAlerts.map((note) => {
              const message =
                note.status === 'retiring_end_of_season'
                  ? t('retire.announced')
                  : note.status === 'one_more_season'
                    ? t('retire.oneMore')
                    : t('retire.considering');
              const accent =
                note.status === 'retiring_end_of_season'
                  ? 'text-rose-600 dark:text-rose-400'
                  : note.status === 'one_more_season'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400';

              return (
                <div key={note.id} className="px-4 py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-semibold text-sm truncate">
                      {note.playerName}
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ms-1.5">
                        ({note.clubName})
                      </span>
                    </div>
                    <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400 shrink-0">
                      {t('setup.ageUnit', { age: note.age })} · {note.rating} {t('setup.ovr')}
                    </span>
                  </div>
                  <p className={`text-xs font-medium leading-snug ${accent}`}>{message}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Standings Snapshot (Top 5) */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-semibold text-sm">{t('dash.snapshot', { league: leagueName })}</h3>
          <button
            type="button"
            onClick={() => onNavigate('league', 'table')}
            className="min-h-[36px] px-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1 cursor-pointer"
          >
            <span>{t('dash.fullTable')}</span>
            <ArrowEnd className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <th className="py-2 ps-4 pe-2 text-start font-medium w-8">#</th>
              <th className="py-2 px-2 text-start font-medium">{t('dash.colClub')}</th>
              <th className="py-2 px-2 text-end font-medium">{t('dash.colP')}</th>
              <th className="py-2 px-2 text-end font-medium">{t('dash.colGD')}</th>
              <th className="py-2 ps-2 pe-4 text-end font-medium">{t('dash.colPts')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {standings.slice(0, 5).map((row) => {
              const isUser = row.clubId === userClub.id;
              return (
                <tr
                  key={row.clubId}
                  className={isUser ? 'bg-emerald-50/70 dark:bg-emerald-950/35 font-semibold' : ''}
                >
                  <td className="py-2.5 ps-4 pe-2 font-mono-num text-xs text-slate-500 dark:text-slate-400">
                    {row.rank}
                  </td>
                  <td className="py-2.5 px-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <ClubCrest
                        shortName={row.shortName}
                        primaryColor={row.primaryColor}
                        secondaryColor={row.secondaryColor}
                        size="sm"
                      />
                      <span className="truncate max-w-[160px]">{row.clubName}</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-end font-mono-num text-xs">{row.played}</td>
                  <td className="py-2.5 px-2 text-end font-mono-num ltr-nums text-xs">
                    {row.gd > 0 ? `+${row.gd}` : row.gd}
                  </td>
                  <td className="py-2.5 ps-2 pe-4 text-end font-mono-num font-bold">
                    {row.points}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Club Top Scorers & Recent Results */}
      <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-semibold text-sm">{t('dash.clubTopScorers')}</h3>
          <button
            type="button"
            onClick={() => onNavigate('league', 'scorers')}
            className="min-h-[36px] px-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 cursor-pointer"
          >
            {t('dash.leagueLeaders')}
          </button>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {scorers.map((entry) => (
            <div
              key={entry.player.id}
              className="px-4 py-2.5 flex items-center justify-between text-sm gap-2"
            >
              <div className="min-w-0">
                <div className="font-medium truncate">
                  <span className="font-mono-num ltr-nums text-xs text-slate-500 dark:text-slate-400 me-1.5">
                    #{entry.player.shirtNumber}
                  </span>
                  {entry.player.name}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {entry.player.role} · {t('setup.ovr')} {entry.player.rating}
                </div>
              </div>
              <div className="text-end font-mono-num shrink-0">
                <span className="font-bold">{t('dash.goalsShort', { g: entry.player.goals })}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400 ms-2">
                  {t('dash.assistsShort', { a: entry.player.assists })}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {lastMatches.length > 0 && (
        <section className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-semibold text-sm">{t('dash.recentResults')}</h3>
            <button
              type="button"
              onClick={() => onNavigate('league', 'fixtures')}
              className="min-h-[36px] px-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 cursor-pointer"
            >
              {t('dash.allFixtures')}
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {lastMatches.map((fx) => {
              const h = career.clubs[fx.homeClubId];
              const a = career.clubs[fx.awayClubId];
              return (
                <div
                  key={fx.id}
                  className="px-4 py-2.5 flex items-center justify-between text-sm"
                >
                  <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400 w-10 shrink-0">
                    {t('dash.mdShort', { md: fx.matchday })}
                  </span>
                  <div className="flex-1 flex items-center justify-center gap-2 min-w-0" dir="ltr">
                    <span className="flex-1 truncate font-medium text-right">{h.shortName}</span>
                    <span className="font-mono-num ltr-nums font-bold px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0">
                      {fx.homeGoals} - {fx.awayGoals}
                    </span>
                    <span className="flex-1 truncate font-medium text-left">{a.shortName}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
