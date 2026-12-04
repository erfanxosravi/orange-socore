import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Play, Trophy } from 'lucide-react';
import { getLeagueDef } from '../engine/data';
import { translateLeagueName, translateObjective } from '../engine/i18n';
import { DOMESTIC_CUP_META } from '../engine/mlsAndCups';
import type { CareerState, DomesticCupStage, MlsPlayoffStage, Player } from '../engine/types';
import { ClubCrest } from './ClubCrest';
import type { LeagueSubTab } from './DashboardView';
import { useLanguage } from './LanguageContext';
import { PlayerProfileSheet } from './PlayerProfileSheet';
import { GoalScorerLine } from './playerUi';
import { StandingsView } from './StandingsView';

const AwardsHubView = lazy(() =>
  import('./AwardsHubView').then((m) => ({ default: m.AwardsHubView }))
);
const FixturesView = lazy(() =>
  import('./FixturesView').then((m) => ({ default: m.FixturesView }))
);
const InternationalCompetitionsView = lazy(() =>
  import('./InternationalCompetitionsView').then((m) => ({
    default: m.InternationalCompetitionsView,
  }))
);
const TeamProfileView = lazy(() =>
  import('./TeamProfileView').then((m) => ({ default: m.TeamProfileView }))
);

const SubTabFallback: React.FC = () => (
  <div className="h-40 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 animate-pulse" />
);

interface LeagueHubViewProps {
  career: CareerState;
  subTab: LeagueSubTab;
  resetSignal?: number;
  onChangeSubTab: (tab: LeagueSubTab) => void;
  onPlayIntlMatch?: (matchId: string) => void;
  onSimulateIntlMatch?: (matchId: string) => void;
  onPlayDomesticCupMatch?: (matchId: string) => void;
  onPlayMlsPlayoffMatch?: (matchId: string) => void;
  onPrepareSquad?: () => void;
}

const LeagueHubViewInner: React.FC<LeagueHubViewProps> = ({
  career,
  subTab,
  resetSignal = 0,
  onChangeSubTab,
  onPlayIntlMatch,
  onSimulateIntlMatch,
  onPlayDomesticCupMatch,
  onPlayMlsPlayoffMatch,
  onPrepareSquad,
}) => {
  const { lang, t } = useLanguage();
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [inspectedPlayer, setInspectedPlayer] = useState<{ player: Player; clubName: string } | null>(
    null
  );
  const leagueDef = getLeagueDef(career.leagueId);
  const leagueName = translateLeagueName(leagueDef.id, leagueDef.name, lang);
  const userClub = career.clubs[career.userClubId];
  const cupMeta = DOMESTIC_CUP_META[career.leagueId];
  const cupTitle = lang === 'fa' ? cupMeta.nameFa : cupMeta.nameEn;

  useEffect(() => {
    if (resetSignal > 0) {
      setSelectedClubId(null);
      setInspectedPlayer(null);
    }
  }, [resetSignal]);

  const handleOpenClub = (clubId: string) => {
    if (!career.clubs[clubId]) return;
    setSelectedClubId(clubId);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  if (selectedClubId && career.clubs[selectedClubId]) {
    return (
      <Suspense fallback={<SubTabFallback />}>
        <TeamProfileView
          career={career}
          clubId={selectedClubId}
          onBack={() => {
            setSelectedClubId(null);
            window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
          }}
          onSelectOpponentClub={handleOpenClub}
        />
      </Suspense>
    );
  }

  const tabs: { id: LeagueSubTab; label: string }[] = [
    { id: 'table', label: t('league.tabTable') },
    { id: 'fixtures', label: t('league.tabFixtures') },
    {
      id: 'cup',
      label: career.leagueId === 'mls' ? t('league.tabPlayoffs') : t('league.tabCup'),
    },
    { id: 'scorers', label: t('league.tabScorers') },
    { id: 'international', label: t('league.tabWorldCups') },
    { id: 'awards', label: t('league.tabAwards') },
  ];

  const domesticCup = career.domesticCups?.[career.leagueId];
  const mlsPlayoffs = career.leagueId === 'mls' ? career.mlsPlayoffs : undefined;

  const cupStageLabel = (stage: DomesticCupStage) => {
    if (stage === 'quarter-finals') return t('cup.stageQf');
    if (stage === 'semi-finals') return t('cup.stageSf');
    return t('cup.stageFinal');
  };

  const playoffStageLabel = (stage: MlsPlayoffStage) => {
    if (stage === 'conference-semis') return t('cup.mlsConfSemis');
    if (stage === 'conference-finals') return t('cup.mlsConfFinals');
    return t('cup.mlsCupFinal');
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        <div>
          <h2 className="font-display text-2xl font-bold">
            {subTab === 'international'
              ? t('league.worldCupsHeader')
              : subTab === 'awards'
                ? t('league.awardsHeader')
                : subTab === 'cup'
                  ? t('league.cupHeader', { cup: cupTitle })
                  : leagueName}
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {t('league.seasonObjective', {
              season: career.season,
              objective: translateObjective(userClub.objective.label, lang),
            })}
          </p>
        </div>

        <div
          data-testid="league-subtabs"
          role="tablist"
          aria-label={leagueName}
          className="flex items-center overflow-x-auto no-scrollbar gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800"
        >
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={subTab === item.id}
              onClick={() => onChangeSubTab(item.id)}
              className={`min-h-[44px] flex-1 shrink-0 px-1.5 sm:px-2.5 text-[11px] sm:text-xs font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                subTab === item.id
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <Suspense fallback={<SubTabFallback />}>
        {subTab === 'fixtures' ? (
          <FixturesView career={career} onSelectClub={handleOpenClub} />
        ) : subTab === 'international' ? (
          <InternationalCompetitionsView
            career={career}
            onSelectClub={handleOpenClub}
            onPlayMatch={onPlayIntlMatch}
            onSimulateMatch={onSimulateIntlMatch}
            onPrepareSquad={onPrepareSquad}
          />
        ) : subTab === 'awards' ? (
          <AwardsHubView
            career={career}
            onInspectPlayer={(player, clubName) => setInspectedPlayer({ player, clubName })}
          />
        ) : subTab === 'cup' ? (
          <div className="space-y-4">
            {/* MLS Cup Playoffs Section */}
            {career.leagueId === 'mls' && (
              <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-display text-base font-bold">
                    <Trophy className="w-4 h-4 text-orange-500" aria-hidden="true" />
                    <span>{t('cup.mlsPlayoffsTitle', { season: career.season })}</span>
                  </div>
                  {mlsPlayoffs?.championName && (
                    <span className="px-2 py-0.5 rounded-lg bg-orange-500/15 text-orange-600 dark:text-orange-400 text-[11px] font-bold">
                      {t('cup.champion', { club: mlsPlayoffs.championName })}
                    </span>
                  )}
                </div>

                {mlsPlayoffs?.supportersShieldName && (
                  <div className="px-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 text-xs flex items-center justify-between">
                    <span className="text-neutral-500 dark:text-neutral-400">
                      {t('cup.supportersShield')}
                    </span>
                    <span className="font-semibold">{mlsPlayoffs.supportersShieldName}</span>
                  </div>
                )}

                {!mlsPlayoffs || mlsPlayoffs.matches.length === 0 ? (
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {t('cup.mlsQualNote')}
                  </p>
                ) : (
                  <div className="space-y-3">
                    {(['conference-semis', 'conference-finals', 'mls-cup-final'] as MlsPlayoffStage[]).map(
                      (stage) => {
                        const stageMatches = mlsPlayoffs.matches.filter((m) => m.stage === stage);
                        if (stageMatches.length === 0) return null;
                        return (
                          <div key={stage} className="space-y-1.5">
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                              {playoffStageLabel(stage)}
                            </div>
                            <div className="divide-y divide-neutral-100 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
                              {stageMatches.map((m) => {
                                const h = career.clubs[m.homeClubId];
                                const a = career.clubs[m.awayClubId];
                                const isUser =
                                  m.homeClubId === career.userClubId || m.awayClubId === career.userClubId;
                                const canPlay = isUser && !m.played && onPlayMlsPlayoffMatch;
                                return (
                                  <div
                                    key={m.id}
                                    className={`p-3 space-y-2 ${isUser ? 'bg-orange-500/5' : ''}`}
                                  >
                                    <div className="flex items-center justify-between gap-2 text-xs">
                                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                        {h && (
                                          <ClubCrest
                                            shortName={h.shortName}
                                            primaryColor={h.primaryColor}
                                            secondaryColor={h.secondaryColor}
                                            size="sm"
                                          />
                                        )}
                                        <span className="truncate font-semibold">
                                          {h?.name ?? m.homeClubId}
                                        </span>
                                      </div>
                                      <span className="font-mono-num font-bold px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 shrink-0">
                                        {m.played
                                          ? `${m.homeGoals} - ${m.awayGoals}${
                                              m.penaltiesWinnerId
                                                ? ` (${m.homePenalties ?? 0}-${m.awayPenalties ?? 0}p)`
                                                : ''
                                            }`
                                          : 'vs'}
                                      </span>
                                      <div className="flex items-center justify-end gap-1.5 min-w-0 flex-1">
                                        <span className="truncate font-semibold text-end">
                                          {a?.name ?? m.awayClubId}
                                        </span>
                                        {a && (
                                          <ClubCrest
                                            shortName={a.shortName}
                                            primaryColor={a.primaryColor}
                                            secondaryColor={a.secondaryColor}
                                            size="sm"
                                          />
                                        )}
                                      </div>
                                    </div>
                                    {m.played && m.scorers.length > 0 && (
                                      <div className="pt-1 border-t border-neutral-100 dark:border-neutral-800/80 flex flex-wrap gap-x-2.5 gap-y-1">
                                        {m.scorers.map((s, si) => (
                                          <GoalScorerLine
                                            key={`${m.id}-s-${si}`}
                                            minute={s.minute}
                                            scorerName={s.playerName}
                                            assistName={s.assistName}
                                            lang={lang}
                                          />
                                        ))}
                                      </div>
                                    )}
                                    {canPlay && (
                                      <button
                                        type="button"
                                        onClick={() => onPlayMlsPlayoffMatch(m.id)}
                                        className="w-full h-9 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                      >
                                        <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                                        <span>{t('cup.playPlayoff')}</span>
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      }
                    )}
                  </div>
                )}
              </section>
            )}

            {/* Domestic Cup Bracket Section */}
            <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-display text-base font-bold">
                  <Trophy className="w-4 h-4 text-amber-500" aria-hidden="true" />
                  <span>{t('cup.title', { cup: cupTitle, season: career.season })}</span>
                </div>
                {domesticCup?.championName && (
                  <span className="px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-bold">
                    {t('cup.champion', { club: domesticCup.championName })}
                  </span>
                )}
              </div>

              {!domesticCup || domesticCup.matches.length === 0 ? (
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {t('cup.pendingUnlock')}
                </p>
              ) : (
                <div className="space-y-3">
                  {(['quarter-finals', 'semi-finals', 'final'] as DomesticCupStage[]).map((stage) => {
                    const stageMatches = domesticCup.matches.filter((m) => m.stage === stage);
                    if (stageMatches.length === 0) return null;
                    return (
                      <div key={stage} className="space-y-1.5">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 flex items-center justify-between">
                          <span>{cupStageLabel(stage)}</span>
                          <span>MD {stageMatches[0].scheduledMatchday}</span>
                        </div>
                        <div className="divide-y divide-neutral-100 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
                          {stageMatches.map((m) => {
                            const h = career.clubs[m.homeClubId];
                            const a = career.clubs[m.awayClubId];
                            const isUser =
                              m.homeClubId === career.userClubId || m.awayClubId === career.userClubId;
                            const isPlayableNow =
                              isUser && !m.played && m.scheduledMatchday <= career.matchday;
                            return (
                              <div
                                key={m.id}
                                className={`p-3 space-y-2 ${isUser ? 'bg-orange-500/5' : ''}`}
                              >
                                <div className="flex items-center justify-between gap-2 text-xs">
                                  <button
                                    type="button"
                                    onClick={() => h && handleOpenClub(h.id)}
                                    className="flex items-center gap-1.5 min-w-0 flex-1 text-start cursor-pointer"
                                  >
                                    {h && (
                                      <ClubCrest
                                        shortName={h.shortName}
                                        primaryColor={h.primaryColor}
                                        secondaryColor={h.secondaryColor}
                                        size="sm"
                                      />
                                    )}
                                    <span className="truncate font-semibold">
                                      {h?.name ?? m.homeClubId}
                                    </span>
                                  </button>
                                  <span className="font-mono-num font-bold px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 shrink-0">
                                    {m.played
                                      ? `${m.homeGoals} - ${m.awayGoals}${
                                          m.penaltiesWinnerId
                                            ? ` (${m.homePenalties ?? 0}-${m.awayPenalties ?? 0}p)`
                                            : ''
                                        }`
                                      : `MD ${m.scheduledMatchday}`}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => a && handleOpenClub(a.id)}
                                    className="flex items-center justify-end gap-1.5 min-w-0 flex-1 text-end cursor-pointer"
                                  >
                                    <span className="truncate font-semibold text-end">
                                      {a?.name ?? m.awayClubId}
                                    </span>
                                    {a && (
                                      <ClubCrest
                                        shortName={a.shortName}
                                        primaryColor={a.primaryColor}
                                        secondaryColor={a.secondaryColor}
                                        size="sm"
                                      />
                                    )}
                                  </button>
                                </div>
                                {m.played && m.scorers.length > 0 && (
                                  <div className="pt-1 border-t border-neutral-100 dark:border-neutral-800/80 flex flex-wrap gap-x-2.5 gap-y-1">
                                    {m.scorers.map((s, si) => (
                                      <GoalScorerLine
                                        key={`${m.id}-s-${si}`}
                                        minute={s.minute}
                                        scorerName={s.playerName}
                                        assistName={s.assistName}
                                        lang={lang}
                                      />
                                    ))}
                                  </div>
                                )}
                                {isPlayableNow && onPlayDomesticCupMatch && (
                                  <button
                                    type="button"
                                    onClick={() => onPlayDomesticCupMatch(m.id)}
                                    className="w-full h-9 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                  >
                                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                                    <span>{t('cup.playMatch')}</span>
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        ) : (
          <StandingsView career={career} mode={subTab} onSelectClub={handleOpenClub} />
        )}
      </Suspense>

      <PlayerProfileSheet
        player={inspectedPlayer?.player ?? null}
        clubName={inspectedPlayer?.clubName ?? ''}
        onClose={() => setInspectedPlayer(null)}
      />
    </div>
  );
};

export const LeagueHubView = React.memo(LeagueHubViewInner);
