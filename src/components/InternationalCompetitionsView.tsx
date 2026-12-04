import React, { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  Crown,
  FastForward,
  Globe,
  History,
  Play,
  Scale,
  Shield,
  Trophy,
  X,
} from 'lucide-react';
import { buildBroadcastCommentaryLine } from '../engine/commentary';
import {
  createInitialInternationalCompetitions,
  INTERNATIONAL_COMPETITIONS,
  INTERNATIONAL_COMPETITION_LIST,
  resolvePlayableInternationalClub,
} from '../engine/internationalCompetitions';
import { formatMoney } from '../engine/season';
import type {
  CareerState,
  CompetitionFormat,
  CompetitionGroup,
  CompetitionMatch,
  CompetitionStandingsRow,
  InternationalClubSummary,
  InternationalCompetitionId,
} from '../engine/types';
import { ClubCrest } from './ClubCrest';
import { useLanguage } from './LanguageContext';
import { GoalScorerLine } from './playerUi';

interface InternationalCompetitionsViewProps {
  career: CareerState;
  onSelectClub?: (clubId: string) => void;
  onPlayMatch?: (matchId: string) => void;
  onSimulateMatch?: (matchId: string) => void;
  onPrepareSquad?: () => void;
}

type RegionTab = 'europe' | 'asia' | 'americas-africa';
type DetailTab = 'standings' | 'fixtures' | 'stats' | 'history';
type StatsSubTab = 'scorers' | 'assists' | 'players';
type FixtureFilter = 'all' | 'upcoming' | 'played';

export const InternationalCompetitionsView: React.FC<InternationalCompetitionsViewProps> = ({
  career,
  onSelectClub,
  onPlayMatch,
  onSimulateMatch,
  onPrepareSquad,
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

  // Default to the continental competition the user is playing in (priority: playable now > UCL > UEL > UECL > USC)
  const defaultCompId = useMemo<InternationalCompetitionId>(() => {
    const order: InternationalCompetitionId[] = ['ucl', 'uel', 'uecl', 'usc'];
    const readyComp = INTERNATIONAL_COMPETITION_LIST.find((def) => {
      const ed = intl.editions[def.id];
      return ed?.matches.some(
        (m) =>
          !m.played &&
          m.scheduledMatchday <= career.matchday &&
          (m.homeClubId === career.userClubId || m.awayClubId === career.userClubId)
      );
    });
    if (readyComp) return readyComp.id;
    return order.find((id) => intl.editions[id]?.userParticipating) ?? 'ucl';
  }, [intl, career.matchday, career.userClubId]);

  const [region, setRegion] = useState<RegionTab>(() => {
    const def = INTERNATIONAL_COMPETITIONS[defaultCompId];
    return def?.regionGroup ?? 'europe';
  });
  const [selectedCompId, setSelectedCompId] = useState<InternationalCompetitionId>(defaultCompId);
  const [detailTab, setDetailTab] = useState<DetailTab>('standings');
  const [statsSubTab, setStatsSubTab] = useState<StatsSubTab>('scorers');
  const [fixtureFilter, setFixtureFilter] = useState<FixtureFilter>('all');
  const [inspectedMatchId, setInspectedMatchId] = useState<string | null>(null);

  const regionComps = useMemo(
    () => INTERNATIONAL_COMPETITION_LIST.filter((c) => c.regionGroup === region),
    [region]
  );

  const activeCompId = regionComps.some((c) => c.id === selectedCompId)
    ? selectedCompId
    : regionComps[0]?.id ?? 'ucl';

  const def = INTERNATIONAL_COMPETITIONS[activeCompId];
  const edition = intl.editions[activeCompId];
  const format: CompetitionFormat = edition.format ?? def.format;
  const compHistory = useMemo(
    () => intl.history.filter((h) => h.competitionId === activeCompId),
    [intl.history, activeCompId]
  );

  const participantMap = useMemo(() => {
    const map = new Map<string, InternationalClubSummary>();
    for (const p of edition.participants) map.set(p.id, p);
    return map;
  }, [edition.participants]);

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
    const nextDef = INTERNATIONAL_COMPETITIONS[id];
    if (nextDef.isSuperCup && detailTab === 'standings') {
      setDetailTab('fixtures');
    }
  };

  const isMatchPlayableNow = (m: CompetitionMatch): boolean => {
    if (m.played) return false;
    if (m.homeClubId !== career.userClubId && m.awayClubId !== career.userClubId) return false;
    if (m.leg === 2 && m.tieId) {
      const leg1 = edition.matches.find((x) => x.tieId === m.tieId && x.leg === 1);
      if (leg1 && !leg1.played) return false;
    }
    return Boolean(career.seasonComplete || m.scheduledMatchday <= career.matchday);
  };

  const nextUserCompMatch = useMemo(() => {
    const candidates = edition.matches
      .filter((m) => {
        if (m.played) return false;
        if (m.homeClubId !== career.userClubId && m.awayClubId !== career.userClubId) return false;
        if (m.leg === 2 && m.tieId) {
          const leg1 = edition.matches.find((x) => x.tieId === m.tieId && x.leg === 1);
          if (leg1 && !leg1.played) return false;
        }
        return true;
      })
      .sort((a, b) => a.scheduledMatchday - b.scheduledMatchday || (a.leg ?? 1) - (b.leg ?? 1));
    return candidates[0] ?? null;
  }, [edition.matches, career.userClubId]);

  const knockoutMatches = useMemo(
    () =>
      edition.matches.filter(
        (m) => m.stage === 'quarter-finals' || m.stage === 'semi-finals' || m.stage === 'final' || m.stage === 'super-cup'
      ),
    [edition.matches]
  );

  const stageMatches = useMemo(
    () => edition.matches.filter((m) => m.stage === 'league-phase'),
    [edition.matches]
  );

  const filteredMatches = useMemo(() => {
    return edition.matches.filter((m) => {
      if (fixtureFilter === 'upcoming') return !m.played;
      if (fixtureFilter === 'played') return m.played;
      return true;
    });
  }, [edition.matches, fixtureFilter]);

  // Build Knockout Bracket ties (QF, SF, Final)
  const bracketTies = useMemo(() => {
    const qfTies: { tieId: string; leg1?: CompetitionMatch; leg2?: CompetitionMatch }[] = [];
    const sfTies: { tieId: string; leg1?: CompetitionMatch; leg2?: CompetitionMatch }[] = [];
    const finals = edition.matches.filter((m) => m.stage === 'final' || m.stage === 'super-cup');

    const seenQf = new Set<string>();
    const seenSf = new Set<string>();
    for (const m of edition.matches) {
      if (m.stage === 'quarter-finals' && m.tieId && !seenQf.has(m.tieId)) {
        seenQf.add(m.tieId);
        const leg1 = edition.matches.find((x) => x.tieId === m.tieId && x.leg === 1);
        const leg2 = edition.matches.find((x) => x.tieId === m.tieId && x.leg === 2);
        qfTies.push({ tieId: m.tieId, leg1, leg2 });
      }
      if (m.stage === 'semi-finals' && m.tieId && !seenSf.has(m.tieId)) {
        seenSf.add(m.tieId);
        const leg1 = edition.matches.find((x) => x.tieId === m.tieId && x.leg === 1);
        const leg2 = edition.matches.find((x) => x.tieId === m.tieId && x.leg === 2);
        sfTies.push({ tieId: m.tieId, leg1, leg2 });
      }
    }
    return { qfTies, sfTies, finals };
  }, [edition.matches]);

  const inspectedMatch = useMemo(
    () => (inspectedMatchId ? edition.matches.find((m) => m.id === inspectedMatchId) ?? null : null),
    [edition.matches, inspectedMatchId]
  );

  const formatLabel =
    format === 'league-phase'
      ? t('intl.formatLeaguePhase')
      : format === 'group-stage'
        ? t('intl.formatGroupStage')
        : format === 'knockout-bracket'
          ? t('intl.formatKnockout')
          : t('intl.formatSuperCup');

  const getStageLabel = (m: CompetitionMatch) => {
    if (m.stage === 'final') return t('intl.stageFinal');
    if (m.stage === 'super-cup') return t('intl.stageSuperCup');
    if (m.stage === 'semi-finals') return `${t('intl.stageSF')} · L${m.leg ?? 1}`;
    if (m.stage === 'quarter-finals') return `${t('intl.stageQF')} · L${m.leg ?? 1}`;
    if (m.groupId) return `${t('intl.groupLabel', { group: m.groupId })} · MD ${m.scheduledMatchday}`;
    return `R${m.roundNumber} · MD ${m.scheduledMatchday}`;
  };

  const renderMatchRow = (m: CompetitionMatch) => {
    const isUser = m.homeClubId === career.userClubId || m.awayClubId === career.userClubId;
    const playable = isMatchPlayableNow(m);
    const stageBadge = getStageLabel(m);
    const scoreTag = !m.played
      ? 'vs'
      : `${m.homeGoals} - ${m.awayGoals}${
          m.penaltiesWinnerId
            ? ` (${m.homePenalties ?? 0}-${m.awayPenalties ?? 0}P)`
            : m.extraTime
              ? ` ${t('intl.aetTag')}`
              : ''
        }`;

    return (
      <div
        key={m.id}
        onClick={() => setInspectedMatchId(m.id)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setInspectedMatchId(m.id);
          }
        }}
        className={`px-3.5 py-2.5 space-y-1.5 cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors ${
          isUser ? 'bg-orange-50/75 dark:bg-orange-950/25' : ''
        }`}
      >
        <div className="flex items-center justify-between text-[10px] text-neutral-500 dark:text-neutral-400">
          <span className="font-semibold uppercase tracking-wide">{stageBadge}</span>
          <div className="flex items-center gap-1.5">
            {playable && (
              <span className="px-1.5 py-0.5 rounded bg-orange-500 text-white font-bold">
                {t('intl.playableNow')}
              </span>
            )}
            {m.penaltiesWinnerId && (
              <span className="text-orange-600 dark:text-orange-400 font-semibold">
                {t('intl.penalties')}
              </span>
            )}
          </div>
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-xs">
          <span
            className={`text-end truncate font-medium ${
              m.homeClubId === career.userClubId
                ? 'text-orange-600 dark:text-orange-400 font-bold'
                : 'text-neutral-900 dark:text-neutral-100'
            }`}
          >
            {m.homeClubName}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 font-mono-num font-bold text-xs ltr-nums min-w-[54px] text-center">
            {scoreTag}
          </span>
          <span
            className={`text-start truncate font-medium ${
              m.awayClubId === career.userClubId
                ? 'text-orange-600 dark:text-orange-400 font-bold'
                : 'text-neutral-900 dark:text-neutral-100'
            }`}
          >
            {m.awayClubName}
          </span>
        </div>
      </div>
    );
  };

  const renderStandingsTable = (
    rows: CompetitionStandingsRow[],
    qualifyTop: number,
    title?: string
  ) => (
    <section
      key={title ?? 'main-table'}
      className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden"
    >
      {title && (
        <div className="px-3.5 py-2 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50 text-xs font-bold text-orange-600 dark:text-orange-400">
          {title}
        </div>
      )}
      <div className="px-3.5 py-2 border-b border-neutral-200 dark:border-neutral-800 grid grid-cols-[24px_1fr_28px_32px_36px] gap-1.5 text-[10px] font-semibold uppercase text-neutral-500 dark:text-neutral-400">
        <span>#</span>
        <span>{t('standings.club')}</span>
        <span className="text-center">{t('standings.p')}</span>
        <span className="text-center">{t('standings.gd')}</span>
        <span className="text-end">{t('standings.pts')}</span>
      </div>
      <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
        {rows.map((row) => {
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
                  row.rank <= qualifyTop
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
    </section>
  );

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
          const hasPlayableUserMatch = ed?.matches.some(
            (m) =>
              !m.played &&
              (career.seasonComplete || m.scheduledMatchday <= career.matchday) &&
              (m.homeClubId === career.userClubId || m.awayClubId === career.userClubId)
          );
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
                {hasPlayableUserMatch && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-white/80" />
                )}
              </div>
              <div className="text-xs font-semibold whitespace-nowrap mt-1">
                {lang === 'fa' ? comp.nameFa : comp.nameEn}
              </div>
            </button>
          );
        })}
      </div>

      {/* User's Next Continental Match Action Spotlight */}
      {nextUserCompMatch && (
        <section
          className="border-2 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3"
          style={{ borderColor: def.accentColor }}
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-orange-600 dark:text-orange-400">
              {t('intl.nextMatchTitle')}
            </span>
            <span
              className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                isMatchPlayableNow(nextUserCompMatch)
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400'
              }`}
            >
              {isMatchPlayableNow(nextUserCompMatch)
                ? t('intl.playableNow')
                : t('intl.upcomingMd', { md: nextUserCompMatch.scheduledMatchday })}
            </span>
          </div>

          <div
            onClick={() => setInspectedMatchId(nextUserCompMatch.id)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setInspectedMatchId(nextUserCompMatch.id);
              }
            }}
            className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 py-1 cursor-pointer"
            dir="ltr"
          >
            <div className="flex flex-col items-center text-center min-w-0">
              <ClubCrest
                shortName={nextUserCompMatch.homeShortName}
                primaryColor={nextUserCompMatch.homeColor}
                secondaryColor="#ffffff"
                size="md"
              />
              <span className="text-xs font-bold mt-1.5 truncate max-w-full">
                {nextUserCompMatch.homeClubName}
              </span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <span className="text-[10px] font-semibold text-neutral-500 dark:text-neutral-400 uppercase">
                {getStageLabel(nextUserCompMatch)}
              </span>
              <span className="font-display text-sm font-extrabold text-neutral-400">VS</span>
            </div>
            <div className="flex flex-col items-center text-center min-w-0">
              <ClubCrest
                shortName={nextUserCompMatch.awayShortName}
                primaryColor={nextUserCompMatch.awayColor}
                secondaryColor="#ffffff"
                size="md"
              />
              <span className="text-xs font-bold mt-1.5 truncate max-w-full">
                {nextUserCompMatch.awayClubName}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {onPrepareSquad && (
              <button
                type="button"
                onClick={onPrepareSquad}
                className="min-h-[40px] px-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/70 text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{t('intl.prepSquad')}</span>
              </button>
            )}
            {onPlayMatch && (
              <button
                type="button"
                disabled={!isMatchPlayableNow(nextUserCompMatch)}
                onClick={() => onPlayMatch(nextUserCompMatch.id)}
                className="min-h-[40px] px-2 rounded-xl text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                style={{ backgroundColor: def.accentColor }}
              >
                <Play className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                <span className="truncate">{t('intl.playMatch')}</span>
              </button>
            )}
            {onSimulateMatch && (
              <button
                type="button"
                disabled={!isMatchPlayableNow(nextUserCompMatch)}
                onClick={() => onSimulateMatch(nextUserCompMatch.id)}
                className="min-h-[40px] px-2 rounded-xl border border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-300 text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <FastForward className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{t('intl.simulateMatch')}</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* Competition Identity & Prize Hero Card */}
      <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-12 h-12 rounded-2xl text-white flex flex-col items-center justify-center shrink-0 shadow-xs"
              style={{ backgroundColor: def.accentColor }}
            >
              <Trophy className="w-5 h-5" aria-hidden="true" />
              <span className="font-mono-num text-[9px] font-bold mt-0.5">{def.shortCode}</span>
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                {def.confederation} · {t('intl.seasonLabel', { season: edition.season })} · {formatLabel}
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
                <div className="text-sm font-bold truncate">{edition.championName}</div>
              </div>
            </div>
            <span className="font-mono-num text-xs font-bold text-orange-600 dark:text-orange-400 shrink-0 ltr-nums">
              {edition.finalScore}
            </span>
          </div>
        )}

        {/* Key Numbers */}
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

        {/* Stage Prize Breakdown */}
        {!def.isSuperCup && (
          <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-neutral-100 dark:border-neutral-800 text-[10px] text-center">
            <div className="rounded-lg bg-neutral-50 dark:bg-neutral-800/50 py-1.5 px-1">
              <div className="text-neutral-500 dark:text-neutral-400">{t('intl.prizeWinLabel')}</div>
              <div className="font-mono-num font-bold ltr-nums">{formatMoney(def.winPrize)}</div>
            </div>
            <div className="rounded-lg bg-neutral-50 dark:bg-neutral-800/50 py-1.5 px-1">
              <div className="text-neutral-500 dark:text-neutral-400">{t('intl.prizeQfLabel')}</div>
              <div className="font-mono-num font-bold ltr-nums">{formatMoney(def.qfPrize)}</div>
            </div>
            <div className="rounded-lg bg-neutral-50 dark:bg-neutral-800/50 py-1.5 px-1">
              <div className="text-neutral-500 dark:text-neutral-400">{t('intl.prizeSfLabel')}</div>
              <div className="font-mono-num font-bold ltr-nums">{formatMoney(def.sfPrize)}</div>
            </div>
            <div className="rounded-lg bg-neutral-50 dark:bg-neutral-800/50 py-1.5 px-1">
              <div className="text-neutral-500 dark:text-neutral-400">{t('intl.prizeRuLabel')}</div>
              <div className="font-mono-num font-bold ltr-nums">{formatMoney(def.runnerUpPrize)}</div>
            </div>
          </div>
        )}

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
            { id: 'stats', label: t('intl.tabStats'), icon: Award },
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

      {/* Tab 1: Standings / Group Tables / Knockout Overview */}
      {detailTab === 'standings' && (
        <div className="space-y-3">
          {format === 'super-cup' ? (
            <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden divide-y divide-neutral-100 dark:divide-neutral-800">
              {edition.matches.map(renderMatchRow)}
            </section>
          ) : format === 'group-stage' && edition.groups && edition.groups.length > 0 ? (
            <>
              {(edition.groups as CompetitionGroup[]).map((g) =>
                renderStandingsTable(
                  g.standings,
                  2,
                  t('intl.groupLabel', { group: g.groupId })
                )
              )}
              <div className="px-3.5 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-900 text-[11px] text-neutral-500 dark:text-neutral-400">
                {t('intl.groupQualNote')}
              </div>
            </>
          ) : format === 'knockout-bracket' ? (
            <div className="space-y-3">
              <div className="px-3.5 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-900 text-xs text-neutral-600 dark:text-neutral-300">
                {t('intl.knockoutDirectNote')}
              </div>
              <section className="border border-orange-500/35 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden divide-y divide-neutral-100 dark:divide-neutral-800">
                {knockoutMatches.map(renderMatchRow)}
              </section>
            </div>
          ) : (
            <>
              {renderStandingsTable(edition.standings, 8)}
              <div className="px-3.5 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-900 text-[11px] text-neutral-500 dark:text-neutral-400">
                {t('intl.qfSeedNote')}
              </div>
            </>
          )}
        </div>
      )}

      {/* Tab 2: Interactive Knockout Bracket & All Fixtures */}
      {detailTab === 'fixtures' && (
        <div className="space-y-3">
          {/* Knockout Bracket Visual */}
          {(bracketTies.qfTies.length > 0 ||
            bracketTies.sfTies.length > 0 ||
            bracketTies.finals.length > 0) && (
            <section className="border border-orange-500/35 rounded-2xl bg-white dark:bg-neutral-900 p-3.5 space-y-3">
              <div className="text-xs font-bold text-orange-600 dark:text-orange-400 flex items-center justify-between">
                <span>{t('intl.bracketTitle')}</span>
                <span className="text-[10px] font-normal text-neutral-500 dark:text-neutral-400">
                  {t('intl.tapMatchHint')}
                </span>
              </div>

              {bracketTies.qfTies.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase text-neutral-500 dark:text-neutral-400">
                    {t('intl.stageQF')}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {bracketTies.qfTies.map((tie) => {
                      const base = tie.leg1 ?? tie.leg2;
                      if (!base) return null;
                      const clubA = base.homeShortName;
                      const clubB = base.awayShortName;
                      const scoreA =
                        (tie.leg1?.played ? tie.leg1.homeGoals : 0) +
                        (tie.leg2?.played ? tie.leg2.awayGoals : 0);
                      const scoreB =
                        (tie.leg1?.played ? tie.leg1.awayGoals : 0) +
                        (tie.leg2?.played ? tie.leg2.homeGoals : 0);
                      const anyPlayed = Boolean(tie.leg1?.played || tie.leg2?.played);
                      const targetId = !tie.leg1?.played
                        ? tie.leg1?.id
                        : tie.leg2 && !tie.leg2.played
                          ? tie.leg2.id
                          : (tie.leg2 ?? tie.leg1)!.id;
                      const isUserTie =
                        base.homeClubId === career.userClubId ||
                        base.awayClubId === career.userClubId;

                      return (
                        <button
                          key={tie.tieId}
                          type="button"
                          onClick={() => {
                            if (targetId) setInspectedMatchId(targetId);
                          }}
                          className={`p-2.5 rounded-xl border text-start text-xs space-y-1 cursor-pointer transition-colors ${
                            isUserTie
                              ? 'border-orange-500/60 bg-orange-50/70 dark:bg-orange-950/25'
                              : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40'
                          }`}
                        >
                          <div className="flex items-center justify-between font-semibold">
                            <span>{clubA}</span>
                            <span className="font-mono-num">
                              {anyPlayed ? scoreA : '–'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between font-semibold">
                            <span>{clubB}</span>
                            <span className="font-mono-num">
                              {anyPlayed ? scoreB : '–'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {bracketTies.sfTies.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase text-neutral-500 dark:text-neutral-400">
                    {t('intl.stageSF')}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {bracketTies.sfTies.map((tie) => {
                      const base = tie.leg1 ?? tie.leg2;
                      if (!base) return null;
                      const clubA = base.homeShortName;
                      const clubB = base.awayShortName;
                      const scoreA =
                        (tie.leg1?.played ? tie.leg1.homeGoals : 0) +
                        (tie.leg2?.played ? tie.leg2.awayGoals : 0);
                      const scoreB =
                        (tie.leg1?.played ? tie.leg1.awayGoals : 0) +
                        (tie.leg2?.played ? tie.leg2.homeGoals : 0);
                      const anyPlayed = Boolean(tie.leg1?.played || tie.leg2?.played);
                      const targetId = !tie.leg1?.played
                        ? tie.leg1?.id
                        : tie.leg2 && !tie.leg2.played
                          ? tie.leg2.id
                          : (tie.leg2 ?? tie.leg1)!.id;
                      const isUserTie =
                        base.homeClubId === career.userClubId ||
                        base.awayClubId === career.userClubId;

                      return (
                        <button
                          key={tie.tieId}
                          type="button"
                          onClick={() => {
                            if (targetId) setInspectedMatchId(targetId);
                          }}
                          className={`p-2.5 rounded-xl border text-start text-xs space-y-1 cursor-pointer transition-colors ${
                            isUserTie
                              ? 'border-orange-500/60 bg-orange-50/70 dark:bg-orange-950/25'
                              : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40'
                          }`}
                        >
                          <div className="flex items-center justify-between font-semibold">
                            <span>{clubA}</span>
                            <span className="font-mono-num">{anyPlayed ? scoreA : '–'}</span>
                          </div>
                          <div className="flex items-center justify-between font-semibold">
                            <span>{clubB}</span>
                            <span className="font-mono-num">{anyPlayed ? scoreB : '–'}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {bracketTies.finals.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase text-orange-600 dark:text-orange-400">
                    {def.isSuperCup ? t('intl.stageSuperCup') : t('intl.stageFinal')}
                  </div>
                  <div className="divide-y divide-neutral-100 dark:divide-neutral-800 rounded-xl border border-orange-500/40 overflow-hidden">
                    {bracketTies.finals.map(renderMatchRow)}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Filter Pills + Full Schedule */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800">
            {(
              [
                { id: 'all', label: t('intl.filterAllStages') },
                { id: 'upcoming', label: t('intl.filterUpcoming') },
                { id: 'played', label: t('intl.filterPlayed') },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFixtureFilter(item.id)}
                className={`min-h-[34px] text-[11px] font-semibold rounded-lg transition-colors cursor-pointer ${
                  fixtureFilter === item.id
                    ? 'bg-white dark:bg-neutral-900 text-orange-600 dark:text-orange-400 shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-neutral-200 dark:border-neutral-800 text-xs font-semibold flex items-center justify-between">
              <span>
                {format === 'group-stage'
                  ? t('intl.allGroupMatches')
                  : def.isSuperCup
                    ? t('intl.stageSuperCup')
                    : t('intl.leaguePhaseFixtures')}
              </span>
              <span className="font-mono-num text-[11px] text-neutral-500">
                {filteredMatches.length}
              </span>
            </div>
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {filteredMatches.map(renderMatchRow)}
            </div>
          </section>
        </div>
      )}

      {/* Tab 3: Scorers, Assists & Full Player Stats */}
      {detailTab === 'stats' && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800">
            {(
              [
                { id: 'scorers', label: t('intl.subScorers') },
                { id: 'assists', label: t('intl.subAssists') },
                { id: 'players', label: t('intl.subPlayerStats') },
              ] as const
            ).map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setStatsSubTab(sub.id)}
                className={`min-h-[36px] text-[11px] font-semibold rounded-lg transition-colors cursor-pointer ${
                  statsSubTab === sub.id
                    ? 'bg-white dark:bg-neutral-900 text-orange-600 dark:text-orange-400 shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>

          {statsSubTab === 'scorers' && (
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
                            idx === 0 ? 'text-orange-500' : 'text-neutral-500 dark:text-neutral-400'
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

          {statsSubTab === 'assists' && (
            <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
              {(edition.topAssisters ?? []).length === 0 ? (
                <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
                  {t('intl.noAssistsYet')}
                </div>
              ) : (
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {(edition.topAssisters ?? []).map((as, idx) => (
                    <div
                      key={`${as.playerId}-${idx}`}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-6 text-center font-mono-num text-xs font-bold ${
                            idx === 0 ? 'text-orange-500' : 'text-neutral-500 dark:text-neutral-400'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">{as.playerName}</div>
                          <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                            {as.clubName} · {as.nationality}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono-num text-sm font-bold text-orange-600 dark:text-orange-400 shrink-0">
                        {as.assists ?? 0} {t('intl.assistsUnit')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {statsSubTab === 'players' && (
            <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
              {(edition.playerStats ?? []).length === 0 ? (
                <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
                  {t('intl.noPlayerStatsYet')}
                </div>
              ) : (
                <>
                  <div className="px-3.5 py-2 border-b border-neutral-200 dark:border-neutral-800 grid grid-cols-[1fr_32px_28px_28px_40px] gap-1.5 text-[10px] font-semibold uppercase text-neutral-500 dark:text-neutral-400">
                    <span>Player</span>
                    <span className="text-center">{t('intl.colApps')}</span>
                    <span className="text-center">{t('intl.goalsUnit')}</span>
                    <span className="text-center">{t('intl.assistsUnit')}</span>
                    <span className="text-end">{t('intl.colRating')}</span>
                  </div>
                  <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                    {(edition.playerStats ?? []).map((ps, idx) => (
                      <div
                        key={`${ps.playerId}-${idx}`}
                        className="px-3.5 py-2.5 grid grid-cols-[1fr_32px_28px_28px_40px] items-center gap-1.5 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{ps.playerName}</div>
                          <div className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate">
                            {ps.clubName}
                          </div>
                        </div>
                        <span className="text-center font-mono-num text-neutral-500 dark:text-neutral-400">
                          {ps.appearances ?? 0}
                        </span>
                        <span className="text-center font-mono-num font-bold">{ps.goals}</span>
                        <span className="text-center font-mono-num">{ps.assists ?? 0}</span>
                        <span className="text-end font-mono-num font-bold text-orange-600 dark:text-orange-400">
                          {(ps.avgRating ?? 6.8).toFixed(1)}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
          )}
        </div>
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

      {/* Match Detail / Match Centre Modal */}
      {inspectedMatch && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setInspectedMatchId(null)}
        >
          <div
            className="w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="px-2 py-0.5 rounded text-[10px] font-bold text-white shrink-0"
                  style={{ backgroundColor: def.accentColor }}
                >
                  {def.shortCode}
                </span>
                <span className="font-display text-base font-bold truncate">
                  {t('intl.matchDetailTitle')} · {getStageLabel(inspectedMatch)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setInspectedMatchId(null)}
                className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-2" dir="ltr">
              <div className="flex flex-col items-center text-center min-w-0">
                <ClubCrest
                  shortName={inspectedMatch.homeShortName}
                  primaryColor={inspectedMatch.homeColor}
                  secondaryColor={participantMap.get(inspectedMatch.homeClubId)?.secondaryColor ?? '#ffffff'}
                  size="lg"
                />
                <span className="text-sm font-bold mt-2 truncate max-w-full">
                  {inspectedMatch.homeClubName}
                </span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <div className="px-4 py-2 rounded-2xl bg-neutral-100 dark:bg-neutral-800 font-mono-num text-2xl font-extrabold">
                  {inspectedMatch.played
                    ? `${inspectedMatch.homeGoals} - ${inspectedMatch.awayGoals}`
                    : 'VS'}
                </div>
                {inspectedMatch.extraTime && (
                  <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                    {t('intl.aetTag')}
                  </span>
                )}
              </div>
              <div className="flex flex-col items-center text-center min-w-0">
                <ClubCrest
                  shortName={inspectedMatch.awayShortName}
                  primaryColor={inspectedMatch.awayColor}
                  secondaryColor={participantMap.get(inspectedMatch.awayClubId)?.secondaryColor ?? '#ffffff'}
                  size="lg"
                />
                <span className="text-sm font-bold mt-2 truncate max-w-full">
                  {inspectedMatch.awayClubName}
                </span>
              </div>
            </div>

            {/* Play / Sim / Prep Actions if upcoming user match */}
            {!inspectedMatch.played &&
              (inspectedMatch.homeClubId === career.userClubId ||
                inspectedMatch.awayClubId === career.userClubId) && (
                <div className="grid grid-cols-3 gap-2">
                  {onPrepareSquad && (
                    <button
                      type="button"
                      onClick={() => {
                        setInspectedMatchId(null);
                        onPrepareSquad();
                      }}
                      className="min-h-[40px] px-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('intl.prepSquad')}</span>
                    </button>
                  )}
                  {onPlayMatch && (
                    <button
                      type="button"
                      disabled={!isMatchPlayableNow(inspectedMatch)}
                      onClick={() => {
                        setInspectedMatchId(null);
                        onPlayMatch(inspectedMatch.id);
                      }}
                      className="min-h-[40px] px-2 rounded-xl text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-45"
                      style={{ backgroundColor: def.accentColor }}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>{t('intl.playMatch')}</span>
                    </button>
                  )}
                  {onSimulateMatch && (
                    <button
                      type="button"
                      disabled={!isMatchPlayableNow(inspectedMatch)}
                      onClick={() => {
                        setInspectedMatchId(null);
                        onSimulateMatch(inspectedMatch.id);
                      }}
                      className="min-h-[40px] px-2 rounded-xl border border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-300 text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-45"
                    >
                      <FastForward className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('intl.simulateMatch')}</span>
                    </button>
                  )}
                </div>
              )}

            {/* Goalscorers + Assisters */}
            {inspectedMatch.scorers.length > 0 && (
              <div className="border-t border-neutral-100 dark:border-neutral-800 pt-3 grid grid-cols-2 gap-3 text-xs" dir="ltr">
                <div className="space-y-1.5 text-right">
                  {inspectedMatch.scorers
                    .filter((s) => s.clubId === inspectedMatch.homeClubId)
                    .map((s, i) => (
                      <div key={i} className="flex justify-end">
                        <GoalScorerLine
                          minute={s.minute}
                          scorerName={s.playerName}
                          assistName={s.assistName}
                          lang={lang}
                          className="justify-end text-right"
                        />
                      </div>
                    ))}
                </div>
                <div className="space-y-1.5 text-left">
                  {inspectedMatch.scorers
                    .filter((s) => s.clubId === inspectedMatch.awayClubId)
                    .map((s, i) => (
                      <div key={i} className="flex justify-start">
                        <GoalScorerLine
                          minute={s.minute}
                          scorerName={s.playerName}
                          assistName={s.assistName}
                          lang={lang}
                          className="justify-start text-left"
                        />
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Penalty Shootout Breakdown */}
            {inspectedMatch.penaltyShootout && inspectedMatch.penaltyShootout.length > 0 && (
              <div className="border-t border-neutral-100 dark:border-neutral-800 pt-3 space-y-1.5 text-xs">
                <div className="font-bold text-orange-600 dark:text-orange-400">
                  {t('intl.penShootoutTitle', {
                    home: inspectedMatch.homePenalties ?? 0,
                    away: inspectedMatch.awayPenalties ?? 0,
                  })}
                </div>
                {inspectedMatch.penaltiesWinnerId && (
                  <div className="text-[11px] font-medium">
                    {t('intl.penWinner', {
                      club:
                        inspectedMatch.penaltiesWinnerId === inspectedMatch.homeClubId
                          ? inspectedMatch.homeClubName
                          : inspectedMatch.awayClubName,
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Full Match Report Stats */}
            {inspectedMatch.matchReport && (
              <div className="border-t border-neutral-100 dark:border-neutral-800 pt-3 space-y-2.5 text-xs">
                <div className="font-bold">{t('intl.matchReport')}</div>
                <div className="space-y-1.5" dir="ltr">
                  {[
                    {
                      label: t('match.possession'),
                      h: `${inspectedMatch.matchReport.homePossession}%`,
                      a: `${inspectedMatch.matchReport.awayPossession}%`,
                    },
                    {
                      label: t('match.totalShots'),
                      h: String(inspectedMatch.matchReport.homeShots),
                      a: String(inspectedMatch.matchReport.awayShots),
                    },
                    {
                      label: t('match.shotsOnTarget'),
                      h: String(inspectedMatch.matchReport.homeOnTarget),
                      a: String(inspectedMatch.matchReport.awayOnTarget),
                    },
                    {
                      label: t('match.expectedGoals'),
                      h: inspectedMatch.matchReport.homeXG.toFixed(2),
                      a: inspectedMatch.matchReport.awayXG.toFixed(2),
                    },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center justify-between">
                      <span className="font-mono-num font-bold">{row.h}</span>
                      <span className="text-neutral-500">{row.label}</span>
                      <span className="font-mono-num font-bold">{row.a}</span>
                    </div>
                  ))}
                </div>
                {inspectedMatch.matchReport.refereeName && (
                  <div className="flex items-center justify-between text-[11px] text-neutral-500 pt-1">
                    <span className="inline-flex items-center gap-1">
                      <Scale className="w-3 h-3" aria-hidden="true" />
                      {inspectedMatch.matchReport.refereeName}
                    </span>
                    <span className="font-mono-num">
                      {inspectedMatch.matchReport.refereeRating?.toFixed(1)}/10 · YC{' '}
                      {inspectedMatch.matchReport.yellowCards} · RC{' '}
                      {inspectedMatch.matchReport.redCards}
                    </span>
                  </div>
                )}
                {(inspectedMatch.matchReport.events?.length ?? 0) > 0 && (
                  <div className="space-y-1 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                    <div className="font-semibold text-[11px] text-neutral-500">
                      {t('intl.matchEvents')}
                    </div>
                    <div className="max-h-40 overflow-y-auto divide-y divide-neutral-100 dark:divide-neutral-800">
                      {(inspectedMatch.matchReport.events ?? []).slice(-12).map((ev, i) => {
                        const hClub = resolvePlayableInternationalClub(
                          inspectedMatch.homeClubId,
                          career.clubs,
                          edition.participants
                        );
                        const aClub = resolvePlayableInternationalClub(
                          inspectedMatch.awayClubId,
                          career.clubs,
                          edition.participants
                        );
                        const text =
                          hClub && aClub
                            ? buildBroadcastCommentaryLine(ev, hClub, aClub, lang)
                            : ev.text;
                        return (
                          <div key={i} className="py-1.5 flex items-start gap-2 text-[11px]">
                            <span className="font-mono-num font-bold text-orange-600 dark:text-orange-400 w-7 shrink-0">
                              {ev.minute}&apos;
                            </span>
                            <div className="min-w-0 flex-1 space-y-0.5">
                              {ev.type === 'goal' && ev.playerName && (
                                <div>
                                  <GoalScorerLine
                                    minute={ev.minute}
                                    scorerName={ev.playerName}
                                    assistName={ev.assistName}
                                    lang={lang}
                                  />
                                </div>
                              )}
                              <span>{text}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
