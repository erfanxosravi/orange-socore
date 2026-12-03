import React, { useState } from 'react';
import { Award, BookOpen, Crown, Trophy, Users } from 'lucide-react';
import { createInitialClubHistory } from '../engine/clubHistory';
import { getClubHarmony } from '../engine/harmony';
import {
  formatRankOrdinal,
  translateHarmonyTier,
  translateLeagueName,
  translateVerdict,
} from '../engine/i18n';
import type { CareerState } from '../engine/types';
import { useLanguage } from './LanguageContext';

interface ClubHistoryLegacyViewProps {
  career: CareerState;
}

type LeaderTab = 'goals' | 'assists' | 'appearances';

export const ClubHistoryLegacyView: React.FC<ClubHistoryLegacyViewProps> = ({ career }) => {
  const { lang, t } = useLanguage();
  const [leaderTab, setLeaderTab] = useState<LeaderTab>('goals');

  const userClub = career.clubs[career.userClubId];
  const harmony = getClubHarmony(userClub);
  const clubHist =
    career.clubHistories?.[userClub.id] ??
    createInitialClubHistory(userClub, career.hallOfFame?.[userClub.id] ?? []);

  const sortedLeaders = [...clubHist.allTimeStats]
    .sort((a, b) => {
      if (leaderTab === 'goals') return b.goals - a.goals || b.appearances - a.appearances;
      if (leaderTab === 'assists') return b.assists - a.assists || b.appearances - a.appearances;
      return b.appearances - a.appearances || b.goals - a.goals;
    })
    .slice(0, 6);

  return (
    <div className="space-y-4">
      {/* Trophy Cabinet */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Trophy className="w-4 h-4 text-amber-500" aria-hidden="true" />
            <span>{t('hist.trophyCabinet')}</span>
          </div>
          <span className="font-mono-num text-xs font-bold text-amber-600 dark:text-amber-400">
            {t('hist.totalHonours', {
              count: clubHist.domesticTitles + clubHist.internationalTitles,
            })}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center font-mono-num">
          <div className="py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
            <div className="text-lg font-bold">{clubHist.domesticTitles}</div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {t('hist.domesticTitles')}
            </div>
          </div>
          <div className="py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
            <div className="text-lg font-bold">{clubHist.internationalTitles}</div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {t('hist.intlTitles')}
            </div>
          </div>
          <div className="py-2.5 rounded-xl bg-orange-50 dark:bg-orange-950/35">
            <div className="text-lg font-bold text-orange-700 dark:text-orange-300">
              {career.trophiesWon ?? 0}
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {t('hist.yourTitles')}
            </div>
          </div>
        </div>
      </section>

      {/* Club Records Book */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3">
        <div className="flex items-center gap-2 font-semibold text-sm">
          <BookOpen className="w-4 h-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
          <span>{t('hist.recordsBook')}</span>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center font-mono-num">
          <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
            <div className="text-sm font-bold ltr-nums">{clubHist.records.biggestWin.score}</div>
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
              {t('hist.biggestWin')}
            </div>
            <div className="text-[10px] text-neutral-400 truncate">
              {clubHist.records.biggestWin.opponentName}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
            <div className="text-sm font-bold ltr-nums">{clubHist.records.longestWinStreak}</div>
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400 mt-0.5">
              {t('hist.winStreak')}
            </div>
            <div className="text-[10px] text-orange-600 dark:text-orange-400">
              {t('hist.currentStreak', { count: clubHist.records.currentWinStreak })}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
            <div className="text-sm font-bold ltr-nums">{clubHist.records.longestUnbeatenRun}</div>
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400 mt-0.5">
              {t('hist.unbeatenRun')}
            </div>
            <div className="text-[10px] text-orange-600 dark:text-orange-400">
              {t('hist.currentStreak', { count: clubHist.records.currentUnbeatenRun })}
            </div>
          </div>
        </div>
      </section>

      {/* All-Time Club Leaders */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 space-y-2.5">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Award className="w-4 h-4 text-amber-500" aria-hidden="true" />
            <span>{t('hist.allTimeLeaders')}</span>
          </div>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800">
            {(
              [
                { id: 'goals', label: t('hof.goals') },
                { id: 'assists', label: t('hof.assists') },
                { id: 'appearances', label: t('hof.apps') },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLeaderTab(tab.id)}
                className={`min-h-[36px] text-xs font-semibold rounded-lg cursor-pointer ${
                  leaderTab === tab.id
                    ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs'
                    : 'text-neutral-500 dark:text-neutral-400'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
          {sortedLeaders.map((entry, idx) => (
            <div
              key={`${entry.playerName}-${idx}`}
              className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-5 font-mono-num font-bold text-neutral-400 shrink-0">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <div className="font-semibold text-sm truncate">
                    {entry.playerName}
                    {entry.active && (
                      <span className="ms-1.5 text-[10px] font-semibold text-orange-600 dark:text-orange-400">
                        · {t('hist.activeTag')}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {entry.position} · {entry.era}
                  </div>
                </div>
              </div>
              <div className="text-end font-mono-num shrink-0">
                <div className="text-sm font-bold text-orange-600 dark:text-orange-400">
                  {leaderTab === 'goals'
                    ? entry.goals
                    : leaderTab === 'assists'
                      ? entry.assists
                      : entry.appearances}
                </div>
                <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                  {entry.appearances}A · {entry.goals}G · {entry.assists}Ast
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Historical Managers */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center gap-2 font-semibold text-sm">
          <Crown className="w-4 h-4 text-amber-500" aria-hidden="true" />
          <span>{t('hist.historicalManagers')}</span>
        </div>
        <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
          {clubHist.managers.map((mgr, i) => (
            <div key={i} className="px-4 py-3 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <div className="font-semibold text-sm truncate">{mgr.name}</div>
                <div className="text-neutral-500 dark:text-neutral-400 truncate">
                  {mgr.era} · {mgr.highlight}
                </div>
              </div>
              <span className="font-mono-num font-bold text-amber-600 dark:text-amber-400 shrink-0">
                {t('club.titlesCount', { count: mgr.trophies })}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Team Harmony Breakdown */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-neutral-800 dark:text-neutral-200">
            <Users className="w-4 h-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
            <span>
              {t('dash.teamHarmony', { tier: translateHarmonyTier(harmony.tierLabel, lang) })}
            </span>
          </span>
          <span className="font-mono-num font-bold text-orange-600 dark:text-orange-400">
            {harmony.harmonyScore}% (+{harmony.avgBonus.toFixed(1)} {t('setup.ovr')})
          </span>
        </div>
        <div className="h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
          <div
            className="h-full bg-orange-500 transition-all duration-300"
            style={{ width: `${harmony.harmonyScore}%` }}
          />
        </div>
      </section>

      {/* Career Season Archive */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Trophy className="w-4 h-4 text-amber-500" aria-hidden="true" />
            <span>{t('club.seasonHistory')}</span>
          </div>
          <span className="font-mono-num text-xs font-semibold text-amber-600 dark:text-amber-400">
            {t('club.trophiesCount', { count: career.trophiesWon ?? 0 })}
          </span>
        </div>

        {career.history.length === 0 ? (
          <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
            {t('club.noHistory')}
          </div>
        ) : (
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {career.history.map((h) => (
              <div key={h.season} className="px-4 py-3 space-y-1 text-xs">
                <div className="flex items-center justify-between font-semibold text-sm">
                  <span>
                    {t('club.seasonRank', {
                      season: h.season,
                      rank: formatRankOrdinal(h.finalRank, lang),
                    })}
                  </span>
                  <span className="font-mono-num">
                    {t('dash.ptsShort', { pts: h.points })}
                  </span>
                </div>
                <div className="text-neutral-500 dark:text-neutral-400">
                  {t('club.historyDetail', {
                    league: translateLeagueName(career.leagueId, h.leagueName, lang),
                    w: h.won,
                    d: h.drawn,
                    l: h.lost,
                    verdict: translateVerdict(h.verdict, lang),
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
