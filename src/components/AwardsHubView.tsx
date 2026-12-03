import React, { useMemo, useState } from 'react';
import { Award, ChevronDown, ChevronUp, Crown, Globe, Medal, Newspaper, Sparkles, Trophy } from 'lucide-react';
import {
  computeGlobalRankings,
  evaluateProjectedAwards,
  GLOBAL_AWARDS,
} from '../engine/awardsEngine';
import type {
  AwardNominee,
  CareerState,
  GlobalAwardCategory,
  Player,
  Position,
} from '../engine/types';
import { ClubCrest } from './ClubCrest';
import { useLanguage } from './LanguageContext';

interface AwardsHubViewProps {
  career: CareerState;
  onInspectPlayer?: (player: Player, clubName: string) => void;
}

type HubSubTab = 'awards' | 'rankings' | 'news';
type RankingScope =
  | 'world'
  | 'europe'
  | 'asia'
  | 'africa'
  | 'southAmerica'
  | 'northAmerica'
  | 'young'
  | 'GK'
  | 'DEF'
  | 'MID'
  | 'FWD';

export const AwardsHubView: React.FC<AwardsHubViewProps> = ({ career, onInspectPlayer }) => {
  const { lang, t } = useLanguage();
  const [subTab, setSubTab] = useState<HubSubTab>('awards');
  const [category, setCategory] = useState<'all' | GlobalAwardCategory>('all');
  const [rankingScope, setRankingScope] = useState<RankingScope>('world');
  const [expandedAwardId, setExpandedAwardId] = useState<string | null>(null);

  const ceremonies = career.globalAwards?.ceremonyHistory ?? [];
  const [selectedSeason, setSelectedSeason] = useState<number | 'live'>(
    ceremonies[0]?.season === career.season ? career.season : 'live'
  );

  const activeAwards = useMemo(() => {
    if (selectedSeason !== 'live') {
      const found = ceremonies.find((c) => c.season === selectedSeason);
      if (found) return found.awards;
    }
    return evaluateProjectedAwards(
      career.clubs,
      career.userClubId,
      career.internationalCompetitions,
      undefined,
      Math.min(18, career.matchday)
    );
  }, [selectedSeason, ceremonies, career]);

  const filteredAwards = useMemo(
    () =>
      category === 'all'
        ? activeAwards
        : activeAwards.filter((a) => a.category === category),
    [activeAwards, category]
  );

  const rankings = useMemo(
    () =>
      career.globalAwards?.currentRankings ??
      computeGlobalRankings(
        career.clubs,
        career.userClubId,
        career.season,
        career.internationalCompetitions,
        undefined,
        Math.min(18, career.matchday)
      ),
    [career]
  );

  const activeRankingList: AwardNominee[] = useMemo(() => {
    if (rankingScope === 'GK' || rankingScope === 'DEF' || rankingScope === 'MID' || rankingScope === 'FWD') {
      return rankings.byPosition[rankingScope as Position] ?? [];
    }
    return rankings[rankingScope] ?? [];
  }, [rankings, rankingScope]);

  const newsList = career.globalAwards?.news ?? [];

  const handleOpenNominee = (nom: AwardNominee) => {
    if (!onInspectPlayer) return;
    const club = career.clubs[nom.clubId];
    const player = club?.squad.find((p) => p.id === nom.playerId);
    if (club && player) {
      onInspectPlayer(player, club.name);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top 3 Sub-Tabs: Awards / World Rankings / News */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800">
        {(
          [
            { id: 'awards', label: t('awd.tabCeremony'), icon: Trophy },
            { id: 'rankings', label: t('awd.tabRankings'), icon: Globe },
            { id: 'news', label: t('awd.tabNews'), icon: Newspaper },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSubTab(item.id)}
            className={`min-h-[42px] px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              subTab === item.id
                ? 'bg-orange-500 text-white shadow-xs'
                : 'text-neutral-600 dark:text-neutral-300'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: GLOBAL AWARDS & CEREMONY HISTORY */}
      {subTab === 'awards' && (
        <div className="space-y-3.5">
          {/* Season Selector (Live Race vs Past Ceremonies) */}
          <div className="flex overflow-x-auto no-scrollbar gap-2">
            <button
              type="button"
              onClick={() => setSelectedSeason('live')}
              className={`min-h-[38px] shrink-0 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                selectedSeason === 'live'
                  ? 'border-orange-500 bg-orange-500 text-white'
                  : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300'
              }`}
            >
              {t('awd.liveRaceSeason', { season: career.season })}
            </button>
            {ceremonies.map((c) => (
              <button
                key={`cer-${c.season}`}
                type="button"
                onClick={() => setSelectedSeason(c.season)}
                className={`min-h-[38px] shrink-0 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                  selectedSeason === c.season
                    ? 'border-orange-500 bg-orange-500 text-white'
                    : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300'
                }`}
              >
                {t('awd.ceremonySeason', { season: c.season })}
              </button>
            ))}
          </div>

          {/* Region Filter */}
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800">
            {(
              [
                { id: 'all', label: t('awd.catAll') },
                { id: 'europe', label: t('awd.catEurope') },
                { id: 'asia', label: t('awd.catAsia') },
                { id: 'global', label: t('awd.catGlobal') },
              ] as const
            ).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`min-h-[36px] text-[11px] font-semibold rounded-lg cursor-pointer ${
                  category === c.id
                    ? 'bg-white dark:bg-neutral-900 text-orange-600 dark:text-orange-400 shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* Award Cards */}
          <div className="space-y-3">
            {filteredAwards.map((res) => {
              const def = GLOBAL_AWARDS[res.awardId];
              const w = res.winner;
              const expanded = expandedAwardId === res.awardId;
              const canInspectWinner = Boolean(career.clubs[w.clubId]?.squad.some((p) => p.id === w.playerId));

              return (
                <article
                  key={res.awardId}
                  className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-orange-600 dark:text-orange-400">
                        <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {selectedSeason === 'live'
                            ? t('awd.projectedLeader')
                            : t('awd.officialWinner')}
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-bold leading-snug mt-0.5">
                        {lang === 'fa' ? def.nameFa : def.nameEn}
                      </h3>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        {lang === 'fa' ? def.subtitleFa : def.subtitleEn}
                      </p>
                    </div>
                  </div>

                  {/* Winner Spotlight */}
                  <button
                    type="button"
                    disabled={!canInspectWinner}
                    onClick={() => handleOpenNominee(w)}
                    className={`w-full p-3 rounded-xl border text-start flex items-center justify-between gap-3 transition-colors ${
                      w.isUserClubPlayer
                        ? 'border-orange-500 bg-orange-500/12'
                        : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50'
                    } ${canInspectWinner ? 'cursor-pointer hover:border-orange-500/70' : 'cursor-default'}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ClubCrest
                        shortName={w.shortName}
                        primaryColor={w.primaryColor}
                        secondaryColor="#ffffff"
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <Crown className="w-3.5 h-3.5 text-orange-500 shrink-0" aria-hidden="true" />
                          <span className="font-bold text-sm truncate">{w.playerName}</span>
                        </div>
                        <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                          {w.clubName} · {w.nationality} · {w.position} · {w.rating} OVR
                        </div>
                      </div>
                    </div>
                    <div className="text-end font-mono-num shrink-0">
                      <div className="text-xs font-bold text-orange-600 dark:text-orange-400 ltr-nums">
                        {w.position === 'GK'
                          ? `${w.cleanSheets} CS`
                          : `${w.goals}G · ${w.assists}A`}
                      </div>
                      <div className="text-[10px] text-neutral-500 dark:text-neutral-400 ltr-nums">
                        ★ {w.avgMatchRating.toFixed(2)}
                      </div>
                    </div>
                  </button>

                  {/* Top 3 Finalists */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400">
                      <span>{t('awd.topFinalists')}</span>
                      <button
                        type="button"
                        onClick={() => setExpandedAwardId(expanded ? null : res.awardId)}
                        className="inline-flex items-center gap-1 text-orange-600 dark:text-orange-400 font-semibold cursor-pointer"
                      >
                        <span>
                          {expanded ? t('awd.hideNominees') : t('awd.allNominees')}
                        </span>
                        {expanded ? (
                          <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    <div className="divide-y divide-neutral-100 dark:divide-neutral-800 rounded-xl border border-neutral-100 dark:border-neutral-800 overflow-hidden">
                      {(expanded ? res.nominees : res.finalists).map((nom, idx) => {
                        const inspectable = Boolean(
                          career.clubs[nom.clubId]?.squad.some((p) => p.id === nom.playerId)
                        );
                        return (
                          <button
                            key={`${res.awardId}-${nom.playerId}-${idx}`}
                            type="button"
                            disabled={!inspectable}
                            onClick={() => handleOpenNominee(nom)}
                            className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-xs text-start ${
                              inspectable
                                ? 'cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
                                : 'cursor-default'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`w-5 text-center font-mono-num font-bold ${
                                  idx === 0
                                    ? 'text-orange-500'
                                    : idx === 1
                                      ? 'text-neutral-300'
                                      : idx === 2
                                        ? 'text-amber-500'
                                        : 'text-neutral-500'
                                }`}
                              >
                                {idx + 1}
                              </span>
                              <span className="font-medium truncate">{nom.playerName}</span>
                              <span className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                                ({nom.shortName} · {nom.nationality})
                              </span>
                            </div>
                            <span className="font-mono-num text-[11px] text-neutral-500 dark:text-neutral-400 shrink-0 ltr-nums">
                              {nom.position === 'GK'
                                ? `${nom.cleanSheets} CS`
                                : `${nom.goals}G ${nom.assists}A`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: GLOBAL FOOTBALL RANKINGS */}
      {subTab === 'rankings' && (
        <div className="space-y-3.5">
          {/* Scope Selector */}
          <div className="flex overflow-x-auto no-scrollbar gap-1.5 pb-1">
            {(
              [
                { id: 'world', label: t('rank.world') },
                { id: 'europe', label: t('rank.europe') },
                { id: 'asia', label: t('rank.asia') },
                { id: 'africa', label: t('rank.africa') },
                { id: 'southAmerica', label: t('rank.southAmerica') },
                { id: 'northAmerica', label: t('rank.northAmerica') },
                { id: 'young', label: t('rank.young') },
                { id: 'GK', label: 'GK' },
                { id: 'DEF', label: 'DEF' },
                { id: 'MID', label: 'MID' },
                { id: 'FWD', label: 'FWD' },
              ] as const
            ).map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setRankingScope(sc.id)}
                className={`min-h-[38px] shrink-0 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                  rankingScope === sc.id
                    ? 'border-orange-500 bg-orange-500 text-white'
                    : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>

          <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Medal className="w-4 h-4 text-orange-500" aria-hidden="true" />
                <span>{t('rank.title')}</span>
              </div>
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {t('intl.seasonLabel', { season: rankings.season })}
              </span>
            </div>

            <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {activeRankingList.map((nom, idx) => {
                const inspectable = Boolean(
                  career.clubs[nom.clubId]?.squad.some((p) => p.id === nom.playerId)
                );
                return (
                  <button
                    key={`${rankingScope}-${nom.playerId}-${idx}`}
                    type="button"
                    disabled={!inspectable}
                    onClick={() => handleOpenNominee(nom)}
                    className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-start ${
                      nom.isUserClubPlayer ? 'bg-orange-50/70 dark:bg-orange-950/30' : ''
                    } ${inspectable ? 'cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800/50' : 'cursor-default'}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-6 text-center font-mono-num text-sm font-bold ${
                          idx === 0
                            ? 'text-orange-500'
                            : idx < 3
                              ? 'text-amber-500'
                              : 'text-neutral-500 dark:text-neutral-400'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="font-semibold text-sm truncate">{nom.playerName}</div>
                        <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                          {nom.clubName} · {nom.nationality} · {nom.position} · {nom.age}y
                        </div>
                      </div>
                    </div>
                    <div className="text-end font-mono-num shrink-0">
                      <div className="text-sm font-bold text-orange-600 dark:text-orange-400 ltr-nums">
                        {nom.rating} OVR
                      </div>
                      <div className="text-[10px] text-neutral-500 dark:text-neutral-400 ltr-nums">
                        {nom.position === 'GK'
                          ? `${nom.cleanSheets} CS · ★${nom.avgMatchRating.toFixed(1)}`
                          : `${nom.goals}G ${nom.assists}A · ★${nom.avgMatchRating.toFixed(1)}`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: AWARD NEWS NOTIFICATIONS */}
      {subTab === 'news' && (
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 overflow-hidden">
          {newsList.length === 0 ? (
            <div className="p-6 text-center space-y-2">
              <Sparkles className="w-6 h-6 text-orange-500 mx-auto" aria-hidden="true" />
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                {t('awd.noNewsYet')}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {newsList.map((n) => (
                <div
                  key={n.id}
                  className={`p-4 space-y-1 ${
                    n.isUserClub ? 'bg-orange-50/70 dark:bg-orange-950/25' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-semibold text-orange-600 dark:text-orange-400">
                    <span>{t('intl.seasonLabel', { season: n.season })}</span>
                    {n.isUserClub && <span>★ {t('intl.youTag')}</span>}
                  </div>
                  <div className="font-semibold text-sm">
                    {lang === 'fa' ? n.headlineFa : n.headline}
                  </div>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                    {lang === 'fa' ? n.detailFa : n.detail}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
