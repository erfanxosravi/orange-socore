import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { CareerState } from '../engine/types';
import { ClubCrest } from './ClubCrest';
import { useLanguage } from './LanguageContext';
import { GoalScorerLine, StyledSelect } from './playerUi';

interface FixturesViewProps {
  career: CareerState;
  onSelectClub?: (clubId: string) => void;
}

export const FixturesView: React.FC<FixturesViewProps> = React.memo(({ career, onSelectClub }) => {
  const { lang, isRtl, t } = useLanguage();
  const defaultMd = Math.min(18, Math.max(1, career.matchday));
  const [selectedMd, setSelectedMd] = useState<number>(defaultMd);
  const [myClubOnly, setMyClubOnly] = useState<boolean>(false);

  const visibleFixtures = useMemo(
    () =>
      myClubOnly
        ? career.fixtures.filter(
            (f) => f.homeClubId === career.userClubId || f.awayClubId === career.userClubId
          )
        : career.fixtures.filter((f) => f.matchday === selectedMd),
    [career.fixtures, career.userClubId, myClubOnly, selectedMd]
  );

  const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;

  return (
    <div className="space-y-3.5">
      {/* Matchday Stepper + Club Filter */}
      <div className="space-y-2.5">
        {!myClubOnly && (
          <div className="flex items-center justify-between gap-1 border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-1">
            <button
              type="button"
              aria-label={t('fixtures.prevMd')}
              disabled={selectedMd <= 1}
              onClick={() => setSelectedMd((m) => Math.max(1, m - 1))}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-35 cursor-pointer"
            >
              <PrevIcon className="w-5 h-5" aria-hidden="true" />
            </button>
            <StyledSelect
              aria-label={t('fixtures.selectMd')}
              value={selectedMd}
              onChange={(e) => setSelectedMd(Number(e.target.value))}
              wrapperClassName="flex-1"
              className="!bg-transparent !border-0 !text-center !text-base !font-mono-num !font-semibold !focus:ring-0"
            >
              {Array.from({ length: 18 }, (_, i) => i + 1).map((md) => (
                <option key={md} value={md} className="dark:bg-neutral-900">
                  {t('fixtures.mdOf18', { md })}
                </option>
              ))}
            </StyledSelect>
            <button
              type="button"
              aria-label={t('fixtures.nextMd')}
              disabled={selectedMd >= 18}
              onClick={() => setSelectedMd((m) => Math.min(18, m + 1))}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-35 cursor-pointer"
            >
              <NextIcon className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setMyClubOnly((v) => !v)}
          className={`w-full min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
            myClubOnly
              ? 'bg-orange-500 text-white border-orange-600'
              : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300'
          }`}
        >
          {myClubOnly ? t('fixtures.showingMyClub') : t('fixtures.filterMyClub')}
        </button>
      </div>

      {/* Match Cards */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 divide-y divide-neutral-100 dark:divide-neutral-800 overflow-hidden">
        {visibleFixtures.map((fx) => {
          const home = career.clubs[fx.homeClubId];
          const away = career.clubs[fx.awayClubId];
          const involvesUser =
            fx.homeClubId === career.userClubId || fx.awayClubId === career.userClubId;
          const goals = fx.events.filter((e) => e.type === 'goal');

          return (
            <div
              key={fx.id}
              className={`p-3.5 space-y-2 perf-list-item ${
                involvesUser ? 'bg-orange-50/50 dark:bg-orange-950/25' : ''
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono-num text-neutral-500 dark:text-neutral-400">
                <span>{t('fixtures.matchday', { md: fx.matchday })}</span>
                <span>{fx.played ? t('fixtures.fullTime') : t('fixtures.upcoming')}</span>
              </div>

              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 min-w-0" dir="ltr">
                <button
                  type="button"
                  onClick={() => onSelectClub?.(home.id)}
                  className="min-h-[44px] flex items-center justify-end gap-2 min-w-0 cursor-pointer hover:text-orange-600 dark:hover:text-orange-400"
                >
                  <span className="text-xs font-semibold truncate text-right">{home.name}</span>
                  <div className="shrink-0">
                    <ClubCrest
                      shortName={home.shortName}
                      primaryColor={home.primaryColor}
                      secondaryColor={home.secondaryColor}
                      size="sm"
                    />
                  </div>
                </button>

                <div className="min-w-[54px] text-center shrink-0">
                  {fx.played ? (
                    <span className="font-mono-num ltr-nums font-bold text-xs px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 whitespace-nowrap">
                      {fx.homeGoals} - {fx.awayGoals}
                    </span>
                  ) : (
                    <span className="text-xs font-mono-num text-neutral-400">{t('dash.vs')}</span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onSelectClub?.(away.id)}
                  className="min-h-[44px] flex items-center gap-2 min-w-0 cursor-pointer hover:text-orange-600 dark:hover:text-orange-400"
                >
                  <div className="shrink-0">
                    <ClubCrest
                      shortName={away.shortName}
                      primaryColor={away.primaryColor}
                      secondaryColor={away.secondaryColor}
                      size="sm"
                    />
                  </div>
                  <span className="text-xs font-semibold truncate text-left">{away.name}</span>
                </button>
              </div>

              {fx.played && (
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400 space-y-0.5 pt-0.5">
                  <div>
                    {t('fixtures.statsLine', {
                      hs: fx.homeShots,
                      as: fx.awayShots,
                      hot: fx.homeOnTarget,
                      aot: fx.awayOnTarget,
                      hp: fx.homePossession,
                      ap: 100 - fx.homePossession,
                    })}
                  </div>
                  {goals.length > 0 && (
                    <div className="pt-1 flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-neutral-600 dark:text-neutral-300">
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-neutral-400 dark:text-neutral-500">
                        {t('fixtures.scorers')}
                      </span>
                      {goals.map((g, gi) => (
                        <GoalScorerLine
                          key={`${fx.id}-g-${gi}`}
                          minute={g.minute}
                          scorerName={g.playerName!}
                          assistName={g.assistName}
                          lang={lang}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
});
