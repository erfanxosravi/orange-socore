import React from 'react';
import { AlertTriangle, Flame, Heart, ShieldAlert, Swords, Users } from 'lucide-react';
import { createInitialFanState, getClubRivalries } from '../engine/fansAndRivals';
import type { CareerState, FanMood } from '../engine/types';
import { ClubCrest } from './ClubCrest';
import { useLanguage } from './LanguageContext';

interface FansRivalriesViewProps {
  career: CareerState;
}

export const FansRivalriesView: React.FC<FansRivalriesViewProps> = ({ career }) => {
  const { lang, t } = useLanguage();
  const userClub = career.clubs[career.userClubId];
  const fanState = career.fans?.[userClub.id] ?? createInitialFanState(userClub);
  const rivalries = getClubRivalries(career.rivalries ?? [], userClub.id);

  const moodLabel = (mood: FanMood) => {
    switch (mood) {
      case 'ecstatic':
        return t('fans.moodEcstatic');
      case 'happy':
        return t('fans.moodHappy');
      case 'content':
        return t('fans.moodContent');
      case 'restless':
        return t('fans.moodRestless');
      case 'protesting':
        return t('fans.moodProtesting');
    }
  };

  const expectationLabel = (tier: typeof fanState.expectationTier) => {
    switch (tier) {
      case 'title':
        return t('fans.expTitle');
      case 'europe':
        return t('fans.expEurope');
      case 'midtable':
        return t('fans.expMidtable');
      case 'survival':
        return t('fans.expSurvival');
    }
  };

  const moodAccent =
    fanState.mood === 'ecstatic' || fanState.mood === 'happy'
      ? 'text-orange-600 dark:text-orange-400'
      : fanState.mood === 'content'
        ? 'text-sky-600 dark:text-sky-400'
        : fanState.mood === 'restless'
          ? 'text-amber-600 dark:text-amber-400'
          : 'text-rose-600 dark:text-rose-400';

  const barAccent =
    fanState.satisfaction >= 70
      ? 'bg-orange-500'
      : fanState.satisfaction >= 45
        ? 'bg-amber-500'
        : 'bg-rose-600';

  return (
    <div className="space-y-4">
      {/* Protest Alert Banner */}
      {fanState.protestActive && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-3.5 flex items-start gap-2.5 text-xs text-rose-900 dark:text-rose-200"
        >
          <ShieldAlert className="w-4.5 h-4.5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5">
            <div className="font-bold">{t('fans.protestTitle')}</div>
            <p className="leading-snug opacity-90">{t('fans.protestDesc')}</p>
          </div>
        </div>
      )}

      {/* Supporter Satisfaction & Culture */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Heart className="w-4 h-4 text-rose-500" aria-hidden="true" />
            <span>{t('fans.cultureTitle')}</span>
          </div>
          <span className={`text-xs font-bold ${moodAccent}`}>{moodLabel(fanState.mood)}</span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-neutral-500 dark:text-neutral-400">{t('fans.satisfaction')}</span>
            <span className="font-mono-num font-bold ltr-nums">{fanState.satisfaction}/100</span>
          </div>
          <div className="h-2.5 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${barAccent}`}
              style={{ width: `${fanState.satisfaction}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800 font-mono-num">
          <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">{t('fans.loyalty')}</div>
            <div className="text-sm font-bold mt-0.5 ltr-nums">{fanState.loyalty}%</div>
          </div>
          <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">{t('fans.supporters')}</div>
            <div className="text-sm font-bold mt-0.5 ltr-nums">
              {fanState.supporterBase >= 1_000_000
                ? `${(fanState.supporterBase / 1_000_000).toFixed(1)}M`
                : `${Math.round(fanState.supporterBase / 1_000)}K`}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60">
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400">{t('fans.expectations')}</div>
            <div className="text-xs font-sans font-bold mt-1 truncate">
              {expectationLabel(fanState.expectationTier)}
            </div>
          </div>
        </div>
      </section>

      {/* Recent Fan Reactions */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Users className="w-4 h-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
            <span>{t('fans.recentReactions')}</span>
          </div>
          <span className="text-xs font-mono-num text-neutral-500 dark:text-neutral-400">
            {fanState.recentReactions.length}
          </span>
        </div>

        {fanState.recentReactions.length === 0 ? (
          <div className="p-5 text-center text-xs text-neutral-500 dark:text-neutral-400">
            {t('fans.noReactionsYet')}
          </div>
        ) : (
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
            {fanState.recentReactions.slice(0, 6).map((entry) => (
              <div key={entry.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-medium text-neutral-800 dark:text-neutral-200">
                    {lang === 'fa' ? entry.reasonFa : entry.reason}
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono-num">
                    {t('dash.mdShort', { md: entry.matchday })}
                  </div>
                </div>
                <span
                  className={`font-mono-num font-bold shrink-0 ltr-nums ${
                    entry.delta >= 0
                      ? 'text-orange-600 dark:text-orange-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {entry.delta >= 0 ? `+${entry.delta}` : entry.delta}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Historical & Emergent Rivalries */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Swords className="w-4 h-4 text-amber-500" aria-hidden="true" />
            <span>{t('rivals.title')}</span>
          </div>
          <span className="text-xs font-mono-num text-neutral-500 dark:text-neutral-400">
            {rivalries.length}
          </span>
        </div>

        {rivalries.length === 0 ? (
          <div className="p-5 text-center text-xs text-neutral-500 dark:text-neutral-400 space-y-1">
            <AlertTriangle className="w-4 h-4 mx-auto text-neutral-400" aria-hidden="true" />
            <p>{t('rivals.noneYet')}</p>
          </div>
        ) : (
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
            {rivalries.map((riv) => {
              const isClubA = riv.clubAId === userClub.id;
              const oppId = isClubA ? riv.clubBId : riv.clubAId;
              const opp = career.clubs[oppId];
              if (!opp) return null;

              const ourWins = isClubA ? riv.clubAWins : riv.clubBWins;
              const theirWins = isClubA ? riv.clubBWins : riv.clubAWins;
              const ourGoals = isClubA ? riv.clubAGoals : riv.clubBGoals;
              const theirGoals = isClubA ? riv.clubBGoals : riv.clubAGoals;

              return (
                <div key={riv.id} className="p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ClubCrest
                        shortName={opp.shortName}
                        primaryColor={opp.primaryColor}
                        secondaryColor={opp.secondaryColor}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-sm truncate">
                          {lang === 'fa' ? riv.nameFa : riv.name}
                        </div>
                        <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                          {t('dash.vs')} {opp.name} ·{' '}
                          {riv.isHistorical ? t('rivals.historical') : t('rivals.emergent')}
                        </div>
                      </div>
                    </div>
                    <div className="text-end shrink-0 font-mono-num">
                      <div className="text-xs font-bold text-amber-600 dark:text-amber-400 inline-flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                        <span className="ltr-nums">{riv.intensity}%</span>
                      </div>
                      <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                        {t('rivals.intensity')}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 text-center font-mono-num text-xs">
                    <div className="py-1.5 rounded-lg bg-orange-50 dark:bg-orange-950/35">
                      <div className="font-bold text-orange-700 dark:text-orange-300">{ourWins}</div>
                      <div className="text-[10px] text-neutral-500 dark:text-neutral-400">{t('rivals.wins')}</div>
                    </div>
                    <div className="py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800/60">
                      <div className="font-bold">{riv.draws}</div>
                      <div className="text-[10px] text-neutral-500 dark:text-neutral-400">{t('rivals.draws')}</div>
                    </div>
                    <div className="py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/35">
                      <div className="font-bold text-rose-600 dark:text-rose-400">{theirWins}</div>
                      <div className="text-[10px] text-neutral-500 dark:text-neutral-400">{t('rivals.losses')}</div>
                    </div>
                    <div className="py-1.5 rounded-lg bg-neutral-50 dark:bg-neutral-800/60">
                      <div className="font-bold ltr-nums">
                        {ourGoals}:{theirGoals}
                      </div>
                      <div className="text-[10px] text-neutral-500 dark:text-neutral-400">{t('rivals.goals')}</div>
                    </div>
                  </div>

                  {riv.recentMeetings.length > 0 && (
                    <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 space-y-1">
                      <div className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                        {t('rivals.recentMeetings')}
                      </div>
                      {riv.recentMeetings.slice(0, 3).map((m, idx) => {
                        const hName = career.clubs[m.homeClubId]?.shortName ?? m.homeClubId;
                        const aName = career.clubs[m.awayClubId]?.shortName ?? m.awayClubId;
                        return (
                          <div
                            key={idx}
                            className="flex items-center justify-between text-xs font-mono-num"
                          >
                            <span className="text-neutral-500 dark:text-neutral-400">
                              S{m.season} · MD{m.matchday}
                            </span>
                            <span className="font-semibold ltr-nums">
                              {hName} {m.homeGoals} - {m.awayGoals} {aName}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
