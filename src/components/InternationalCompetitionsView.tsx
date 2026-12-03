import React, { useMemo, useState } from 'react';
import { Award, Calendar, Crown, Globe, History, Trophy } from 'lucide-react';
import {
  createInitialInternationalCompetitions,
  INTERNATIONAL_COMPETITIONS,
  INTERNATIONAL_COMPETITION_LIST,
} from '../engine/internationalCompetitions';
import { formatMoney } from '../engine/season';
import type {
  CareerState,
  CompetitionMatch,
  InternationalCompetitionId,
} from '../engine/types';
import { ClubCrest } from './ClubCrest';
import { useLanguage } from './LanguageContext';

interface InternationalCompetitionsViewProps {
  career: CareerState;
  onSelectClub?: (clubId: string) => void;
}

type RegionTab = 'europe' | 'asia' | 'americas-africa';
type DetailTab = 'standings' | 'fixtures' | 'scorers' | 'history';

export const InternationalCompetitionsView: React.FC<InternationalCompetitionsViewProps> = ({
  career,
  onSelectClub,
}) => {
  const { lang, t } = useLanguage();
  const intl = useMemo(
    () =>
      career.internationalCompetitions ??
      createInitialInternationalCompetitions(
        career.clubs,
        career.leagueId,
        career.userClubId,
        career.season
      ),
    [career]
  );

  // Default to the European competition the user is playing in (or UCL)
  const defaultCompId = useMemo<InternationalCompetitionId>(() => {
    const order: InternationalCompetitionId[] = ['ucl', 'uel', 'uecl', 'usc'];
    return order.find((id) => intl.editions[id]?.userParticipating) ?? 'ucl';
  }, [intl]);

  const [region, setRegion] = useState<RegionTab>('europe');
  const [selectedCompId, setSelectedCompId] = useState<InternationalCompetitionId>(defaultCompId);
  const [detailTab, setDetailTab] = useState<DetailTab>('standings');

  const regionComps = useMemo(
    () => INTERNATIONAL_COMPETITION_LIST.filter((c) => c.regionGroup === region),
    [region]
  );

  const activeCompId = regionComps.some((c) => c.id === selectedCompId)
    ? selectedCompId
    : regionComps[0]?.id ?? 'ucl';

  const def = INTERNATIONAL_COMPETITIONS[activeCompId];
  const edition = intl.editions[activeCompId];
  const compHistory = useMemo(
    () => intl.history.filter((h) => h.competitionId === activeCompId),
    [intl.history, activeCompId]
  );

  const handleSelectRegion = (next: RegionTab) => {
    setRegion(next);
    const first = INTERNATIONAL_COMPETITION_LIST.find((c) => c.regionGroup === next);
    if (first) {
      setSelectedCompId(first.id);
      setDetailTab(first.isSuperCup ? 'fixtures' : 'standings');
    }
  };

  const handleSelectComp = (id: InternationalCompetitionId) => {
    setSelectedCompId(id);
    if (INTERNATIONAL_COMPETITIONS[id].isSuperCup && detailTab === 'standings') {
      setDetailTab('fixtures');
    }
  };

  const knockoutMatches = useMemo(
    () => edition.matches.filter((m) => m.stage !== 'league-phase'),
    [edition.matches]
  );
  const leagueMatches = useMemo(
    () => edition.matches.filter((m) => m.stage === 'league-phase'),
    [edition.matches]
  );

  const renderMatchRow = (m: CompetitionMatch) => {
    const isUser = m.homeClubId === career.userClubId || m.awayClubId === career.userClubId;
    const stageBadge =
      m.stage === 'final'
        ? t('intl.stageFinal')
        : m.stage === 'super-cup'
          ? t('intl.stageSuperCup')
          : m.stage === 'semi-finals'
            ? `${t('intl.stageSF')} · L${m.leg ?? 1}`
            : m.stage === 'quarter-finals'
              ? `${t('intl.stageQF')} · L${m.leg ?? 1}`
              : `R${m.roundNumber} · MD ${m.scheduledMatchday}`;

    return (
      <div
        key={m.id}
        className={`px-3.5 py-2.5 space-y-1 ${
          isUser ? 'bg-orange-50/70 dark:bg-orange-950/25' : ''
        }`}
      >
        <div className="flex items-center justify-between text-[10px] text-neutral-500 dark:text-neutral-400">
          <span className="font-semibold uppercase tracking-wide">{stageBadge}</span>
          {m.penaltiesWinnerId && (
            <span className="text-orange-600 dark:text-orange-400 font-semibold">
              {t('intl.penalties')}
            </span>
          )}
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-xs">
          <button
            type="button"
            disabled={!career.clubs[m.homeClubId] || !onSelectClub}
            onClick={() => career.clubs[m.homeClubId] && onSelectClub?.(m.homeClubId)}
            className={`text-end truncate font-medium ${
              m.homeClubId === career.userClubId
                ? 'text-orange-600 dark:text-orange-400 font-bold'
                : 'text-neutral-900 dark:text-neutral-100'
            } ${career.clubs[m.homeClubId] && onSelectClub ? 'cursor-pointer hover:underline' : 'cursor-default'}`}
          >
            {m.homeClubName}
          </button>
          <span className="px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 font-mono-num font-bold text-xs ltr-nums min-w-[52px] text-center">
            {m.played ? `${m.homeGoals} - ${m.awayGoals}` : 'vs'}
          </span>
          <button
            type="button"
            disabled={!career.clubs[m.awayClubId] || !onSelectClub}
            onClick={() => career.clubs[m.awayClubId] && onSelectClub?.(m.awayClubId)}
            className={`text-start truncate font-medium ${
              m.awayClubId === career.userClubId
                ? 'text-orange-600 dark:text-orange-400 font-bold'
                : 'text-neutral-900 dark:text-neutral-100'
            } ${career.clubs[m.awayClubId] && onSelectClub ? 'cursor-pointer hover:underline' : 'cursor-default'}`}
          >
            {m.awayClubName}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Region Switcher */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800">
        {(
          [
            { id: 'europe', label: t('intl.regionEurope') },
            { id: 'asia', label: t('intl.regionAsia') },
            { id: 'americas-africa', label: t('intl.regionGlobal') },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelectRegion(item.id)}
            className={`min-h-[40px] px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              region === item.id
                ? 'bg-orange-500 text-white shadow-xs'
                : 'text-neutral-600 dark:text-neutral-300'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Competition Selector Cards */}
      <div className="flex overflow-x-auto no-scrollbar gap-2 pb-1">
        {regionComps.map((comp) => {
          const ed = intl.editions[comp.id];
          const active = comp.id === activeCompId;
          return (
            <button
              key={comp.id}
              type="button"
              onClick={() => handleSelectComp(comp.id)}
              className={`min-h-[56px] shrink-0 px-3.5 py-2 rounded-xl border text-start transition-colors cursor-pointer ${
                active
                  ? 'border-orange-500 bg-orange-500 text-white'
                  : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 hover:border-orange-500/40'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/20">
                  {comp.shortCode}
                </span>
                {ed?.userParticipating && (
                  <span
                    className={`text-[10px] font-bold ${
                      active ? 'text-white' : 'text-orange-600 dark:text-orange-400'
                    }`}
                  >
                    ★ {t('intl.youTag')}
                  </span>
                )}
              </div>
              <div className="text-xs font-semibold whitespace-nowrap mt-1">
                {lang === 'fa' ? comp.nameFa : comp.nameEn}
              </div>
            </button>
          );
        })}
      </div>

      {/* Competition Identity & Prize Hero Card */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-orange-500/15 border border-orange-500/30 text-orange-500 flex flex-col items-center justify-center shrink-0">
              <Trophy className="w-5 h-5" aria-hidden="true" />
              <span className="font-mono-num text-[9px] font-bold mt-0.5">{def.shortCode}</span>
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                {def.confederation} · {t('intl.seasonLabel', { season: edition.season })}
              </div>
              <h3 className="font-display text-xl font-bold leading-tight truncate">
                {lang === 'fa' ? def.nameFa : def.nameEn}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 leading-snug">
                {lang === 'fa' ? def.qualificationFa : def.qualificationEn}
              </p>
            </div>
          </div>
        </div>

        {/* Champion Banner if completed */}
        {edition.phase === 'completed' && edition.championName && (
          <div className="p-3 rounded-xl bg-orange-500/15 border border-orange-500/40 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Crown className="w-4.5 h-4.5 text-orange-500 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-orange-600 dark:text-orange-400">
                  {t('intl.seasonChampion', { season: edition.season })}
                </div>
                <div className="text-sm font-bold truncate">
                  {edition.championName}
                </div>
              </div>
            </div>
            <span className="font-mono-num text-xs font-bold text-orange-600 dark:text-orange-400 shrink-0 ltr-nums">
              {edition.finalScore}
            </span>
          </div>
        )}

        {/* Key Numbers: Winner Prize, User Status, Record Holder */}
        <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-neutral-100 dark:border-neutral-800 text-xs">
          <div>
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
              {t('intl.winnerPrize')}
            </div>
            <div className="font-mono-num font-bold text-orange-600 dark:text-orange-400 mt-0.5 ltr-nums">
              {formatMoney(def.winnerPrize)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
              {t('intl.yourStatus')}
            </div>
            <div className="font-semibold mt-0.5 truncate">
              {lang === 'fa' ? edition.userStatusFa : edition.userStatus}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
              {t('intl.prizeEarned')}
            </div>
            <div className="font-mono-num font-bold mt-0.5 ltr-nums">
              {formatMoney(edition.userPrizeEarned)}
            </div>
          </div>
        </div>

        <div className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5 pt-2 border-t border-neutral-100 dark:border-neutral-800">
          <Globe className="w-3.5 h-3.5 text-orange-500 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {t('intl.recordHolder')}:{' '}
            <strong className="text-neutral-800 dark:text-neutral-200">
              {lang === 'fa' ? def.recordHolderFa : def.recordHolderEn}
            </strong>
          </span>
        </div>
      </section>

      {/* Competition Detail Tabs */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800">
        {(
          [
            { id: 'standings', label: t('intl.tabTable'), icon: Trophy },
            { id: 'fixtures', label: t('intl.tabMatches'), icon: Calendar },
            { id: 'scorers', label: t('intl.tabScorers'), icon: Award },
            { id: 'history', label: t('intl.tabHistory'), icon: History },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setDetailTab(tab.id)}
            className={`min-h-[40px] px-1.5 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer ${
              detailTab === tab.id
                ? 'bg-white dark:bg-neutral-900 text-orange-600 dark:text-orange-400 shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: League Phase Standings */}
      {detailTab === 'standings' && (
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
          {def.isSuperCup ? (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {edition.matches.map(renderMatchRow)}
            </div>
          ) : (
            <>
              <div className="px-3.5 py-2.5 border-b border-neutral-200 dark:border-neutral-800 grid grid-cols-[24px_1fr_28px_32px_36px] gap-1.5 text-[10px] font-semibold uppercase text-neutral-500 dark:text-neutral-400">
                <span>#</span>
                <span>{t('standings.club')}</span>
                <span className="text-center">{t('standings.p')}</span>
                <span className="text-center">{t('standings.gd')}</span>
                <span className="text-end">{t('standings.pts')}</span>
              </div>
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {edition.standings.map((row) => {
                  const isUser = row.clubId === career.userClubId;
                  const canOpen = Boolean(career.clubs[row.clubId] && onSelectClub);
                  return (
                    <div
                      key={row.clubId}
                      className={`px-3.5 py-2.5 grid grid-cols-[24px_1fr_28px_32px_36px] items-center gap-1.5 text-xs ${
                        isUser ? 'bg-orange-50/80 dark:bg-orange-950/35 font-semibold' : ''
                      }`}
                    >
                      <span
                        className={`font-mono-num font-bold ${
                          row.rank <= 4
                            ? 'text-orange-600 dark:text-orange-400'
                            : 'text-neutral-500 dark:text-neutral-400'
                        }`}
                      >
                        {row.rank}
                      </span>
                      <button
                        type="button"
                        disabled={!canOpen}
                        onClick={() => canOpen && onSelectClub?.(row.clubId)}
                        className={`flex items-center gap-2 min-w-0 text-start ${
                          canOpen ? 'cursor-pointer hover:underline' : 'cursor-default'
                        }`}
                      >
                        <ClubCrest
                          shortName={row.shortName}
                          primaryColor={row.primaryColor}
                          secondaryColor={row.secondaryColor}
                          size="xs"
                        />
                        <div className="min-w-0">
                          <div className="truncate font-semibold">{row.clubName}</div>
                          <div className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate">
                            {row.country}
                          </div>
                        </div>
                      </button>
                      <span className="text-center font-mono-num text-neutral-500 dark:text-neutral-400">
                        {row.played}
                      </span>
                      <span className="text-center font-mono-num ltr-nums">
                        {row.gd > 0 ? `+${row.gd}` : row.gd}
                      </span>
                      <span className="text-end font-mono-num font-bold text-neutral-900 dark:text-white">
                        {row.points}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="px-3.5 py-2 bg-neutral-50 dark:bg-neutral-800/40 text-[11px] text-neutral-500 dark:text-neutral-400">
                {t('intl.qfSeedNote')}
              </div>
            </>
          )}
        </section>
      )}

      {/* Tab 2: Knockouts & League Matches */}
      {detailTab === 'fixtures' && (
        <div className="space-y-3">
          {knockoutMatches.length > 0 && (
            <section className="border border-orange-500/35 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-neutral-200 dark:border-neutral-800 bg-orange-500/10 text-xs font-bold text-orange-600 dark:text-orange-400">
                {def.isSuperCup ? t('intl.stageSuperCup') : t('intl.knockoutBracket')}
              </div>
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {knockoutMatches.map(renderMatchRow)}
              </div>
            </section>
          )}

          {leagueMatches.length > 0 && (
            <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-neutral-200 dark:border-neutral-800 text-xs font-semibold">
                {t('intl.leaguePhaseFixtures')}
              </div>
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {leagueMatches.slice(0, 16).map(renderMatchRow)}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Tab 3: Competition Top Scorers */}
      {detailTab === 'scorers' && (
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
          {edition.topScorers.length === 0 ? (
            <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
              {t('intl.noScorersYet')}
            </div>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {edition.topScorers.map((sc, idx) => (
                <div
                  key={`${sc.playerId}-${idx}`}
                  className="px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-6 text-center font-mono-num text-xs font-bold ${
                        idx === 0
                          ? 'text-orange-500'
                          : 'text-neutral-500 dark:text-neutral-400'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{sc.playerName}</div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                        {sc.clubName} · {sc.nationality}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-num text-sm font-bold text-orange-600 dark:text-orange-400 shrink-0">
                    {sc.goals} {t('intl.goalsUnit')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Tab 4: Competition History & Past Champions */}
      {detailTab === 'history' && (
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
          {compHistory.length === 0 ? (
            <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
              {t('intl.noHistoryYet')}
            </div>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {compHistory.map((h, idx) => (
                <div key={`${h.competitionId}-${h.season}-${idx}`} className="p-3.5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-orange-600 dark:text-orange-400">
                      {h.season === 0
                        ? t('intl.priorTitleHolder')
                        : t('intl.seasonLabel', { season: h.season })}
                    </span>
                    <span className="font-mono-num text-xs font-bold ltr-nums">{h.finalScore}</span>
                  </div>
                  <div className="text-sm font-semibold">
                    {h.championName}{' '}
                    <span className="text-xs font-normal text-neutral-500 dark:text-neutral-400">
                      ({h.championCountry})
                    </span>
                  </div>
                  <div className="text-xs text-neutral-500 dark:text-neutral-400">
                    {t('intl.runnerUp')}: {h.runnerUpName} · {t('intl.topScorer')}:{' '}
                    {h.topScorerName} ({h.topScorerGoals})
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
