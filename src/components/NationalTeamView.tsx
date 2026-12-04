import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Flag,
  Flame,
  Play,
  Search,
  Shield,
  Sliders,
  Trophy,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import { FORMATION_LIST, getTeamLineRatings } from '../engine/formations';
import { translateMentality } from '../engine/i18n';
import {
  NATIONAL_TEAMS,
  buildNationalTeamClubWrapper,
  getEligiblePlayersForNation,
  getNationalTeamDef,
  getNextPlayableNationalTeamMatch,
} from '../engine/nationalTeamEngine';
import { formatMoney } from '../engine/season';
import type {
  CareerState,
  FormationId,
  Mentality,
  Player,
  TacticalStyle,
} from '../engine/types';
import { ClubCrest } from './ClubCrest';
import { useLanguage } from './LanguageContext';
import { GoalScorerLine, StyledSelect } from './playerUi';

interface NationalTeamViewProps {
  career: CareerState;
  onBack: () => void;
  onAcceptOffer: (offerId: string) => { error?: string };
  onNegotiateOffer: (offerId: string, salary: number, contractYears?: number) => { error?: string };
  onRejectOffer: (offerId: string) => void;
  onResign: () => void;
  onCallUpPlayer: (playerId: string) => { error?: string };
  onRemovePlayer: (playerId: string) => { error?: string };
  onSwapPlayers: (indexA: number, indexB: number) => void;
  onUpdateTactics: (formation: FormationId, mentality: Mentality, style: TacticalStyle) => void;
  onRunCamp: () => { error?: string };
  onScheduleFriendly: (opponentCode: string) => { error?: string };
  onPlayNationalMatch: (matchId: string) => void;
}

type NtTab = 'matches' | 'squad' | 'tactics' | 'history';

const TACTICAL_STYLES: TacticalStyle[] = [
  'possession',
  'counter',
  'gegenpressing',
  'high-press',
  'defensive-block',
  'direct-play',
];

export const NationalTeamView: React.FC<NationalTeamViewProps> = ({
  career,
  onBack,
  onAcceptOffer,
  onNegotiateOffer,
  onRejectOffer,
  onResign,
  onCallUpPlayer,
  onRemovePlayer,
  onSwapPlayers,
  onUpdateTactics,
  onRunCamp,
  onScheduleFriendly,
  onPlayNationalMatch,
}) => {
  const { lang, isRtl, t } = useLanguage();
  const nt = career.nationalTeam;
  const [tab, setTab] = useState<NtTab>('matches');
  const [swapIndex, setSwapIndex] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [friendlyOpponent, setFriendlyOpponent] = useState<string>('JPN');
  const [negotiatingOfferId, setNegotiatingOfferId] = useState<string | null>(null);
  const [offerSalaryDraft, setOfferSalaryDraft] = useState<number>(40_000);
  const [offerYearsDraft, setOfferYearsDraft] = useState<number>(2);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const pendingOffers = useMemo(
    () => (nt?.jobOffers ?? []).filter((o) => o.status === 'pending' || o.status === 'negotiated'),
    [nt?.jobOffers]
  );

  const activeDef = nt?.activeNationCode ? getNationalTeamDef(nt.activeNationCode) : null;
  const activeClubWrapper = useMemo(
    () => (nt?.activeNationCode ? buildNationalTeamClubWrapper(career, nt.activeNationCode) : null),
    [career, nt?.activeNationCode]
  );
  const ntRatings = activeClubWrapper ? getTeamLineRatings(activeClubWrapper) : null;
  const nextPlayableMatch = useMemo(() => getNextPlayableNationalTeamMatch(career), [career]);

  const eligibleList = useMemo(
    () => (nt?.activeNationCode ? getEligiblePlayersForNation(career, nt.activeNationCode) : []),
    [career, nt?.activeNationCode]
  );
  const eligibleMap = useMemo(
    () => new Map(eligibleList.map((e) => [e.player.id, e])),
    [eligibleList]
  );

  const currentSquadPlayers = useMemo(() => {
    if (!nt?.activeNationCode) return [];
    const list: { player: Player; clubName: string }[] = [];
    for (const id of nt.squadPlayerIds) {
      const found = eligibleMap.get(id);
      if (found) list.push({ player: found.player, clubName: found.clubName });
    }
    return list;
  }, [nt?.activeNationCode, nt?.squadPlayerIds, eligibleMap]);

  const uncalledEligible = useMemo(() => {
    const calledSet = new Set(nt?.squadPlayerIds ?? []);
    const q = searchQuery.trim().toLowerCase();
    return eligibleList.filter((e) => {
      if (calledSet.has(e.player.id)) return false;
      if (!q) return true;
      return (
        e.player.name.toLowerCase().includes(q) ||
        e.clubName.toLowerCase().includes(q) ||
        e.player.position.toLowerCase().includes(q)
      );
    });
  }, [eligibleList, nt?.squadPlayerIds, searchQuery]);

  const friendlyOpponents = useMemo(
    () => NATIONAL_TEAMS.filter((team) => team.code !== nt?.activeNationCode),
    [nt?.activeNationCode]
  );

  return (
    <div className="space-y-4 pb-6">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] px-3 -ms-1 rounded-xl text-xs font-semibold text-orange-600 dark:text-orange-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-800/60 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} aria-hidden="true" />
          <span>{t('club.hub')}</span>
        </button>
        <div className="text-end min-w-0">
          <h2 className="font-display text-lg font-bold truncate">{t('nt.title')}</h2>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
            {t('nt.subtitle')}
          </p>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/35 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Active National Team Banner */}
      {nt?.activeNationCode && activeDef && ntRatings && (
        <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <ClubCrest
                shortName={activeDef.code}
                primaryColor={activeDef.primaryColor}
                secondaryColor={activeDef.secondaryColor}
                size="lg"
              />
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  {t('nt.dualRoleBadge')}
                </div>
                <h3 className="font-display text-xl font-bold truncate">
                  {lang === 'fa' ? activeDef.nameFa : activeDef.nameEn}
                </h3>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                  {activeDef.confederation} · FIFA #{activeDef.worldRanking} · OVR {ntRatings.overall} ·{' '}
                  {formatMoney(nt.contractWeeklySalary)}/wk
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onResign}
              className="px-3 h-9 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-[11px] font-semibold shrink-0 cursor-pointer"
            >
              {t('nt.resignBtn')}
            </button>
          </div>

          <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center justify-between pt-2 border-t border-neutral-100 dark:border-neutral-800">
            <span>{lang === 'fa' ? activeDef.expectationFa : activeDef.expectationEn}</span>
            <span className="font-mono-num font-semibold text-neutral-800 dark:text-neutral-200">
              {t('nt.recordSummary', {
                w: nt.stats.wins,
                d: nt.stats.draws,
                l: nt.stats.losses,
                trophies: nt.stats.trophies,
              })}
            </span>
          </div>
        </section>
      )}

      {/* Next Playable National Team Match */}
      {nt?.activeNationCode && nextPlayableMatch && (
        <section className="rounded-2xl border border-orange-300 dark:border-orange-800 bg-gradient-to-br from-orange-500/10 via-white to-white dark:via-neutral-900 dark:to-neutral-950 p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-orange-600 dark:text-orange-400 inline-flex items-center gap-1.5">
              <Flag className="w-3.5 h-3.5" />
              <span>
                {lang === 'fa' ? nextPlayableMatch.competitionNameFa : nextPlayableMatch.competitionNameEn}
              </span>
            </span>
            <span className="font-mono-num text-neutral-500">
              MD {nextPlayableMatch.scheduledMatchday}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <div className="font-display font-bold text-base">
              {lang === 'fa'
                ? getNationalTeamDef(nextPlayableMatch.homeCode).nameFa
                : getNationalTeamDef(nextPlayableMatch.homeCode).nameEn}
            </div>
            <span className="text-xs text-neutral-400 font-semibold">VS</span>
            <div className="font-display font-bold text-base text-end">
              {lang === 'fa'
                ? getNationalTeamDef(nextPlayableMatch.awayCode).nameFa
                : getNationalTeamDef(nextPlayableMatch.awayCode).nameEn}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onPlayNationalMatch(nextPlayableMatch.id)}
            className="w-full min-h-[44px] rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{t('dash.kickOffShort')}</span>
          </button>
        </section>
      )}

      {/* Active National Team Tabs OR Federation Job Offers */}
      {nt?.activeNationCode ? (
        <>
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800">
            {(
              [
                { id: 'matches', label: t('nt.tabMatches') },
                { id: 'squad', label: t('nt.tabSquad') },
                { id: 'tactics', label: t('nt.tabTactics') },
                { id: 'history', label: t('nt.tabHistory') },
              ] as { id: NtTab; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[38px] px-1.5 text-[11px] font-semibold rounded-lg truncate cursor-pointer ${
                  tab === item.id
                    ? 'bg-orange-500 text-white shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* TOURNAMENTS & FRIENDLIES TAB */}
          {tab === 'matches' && (
            <div className="space-y-4">
              {/* Friendly Scheduler */}
              <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3.5 space-y-2.5">
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-sky-500" />
                  <span>{t('nt.scheduleFriendly')}</span>
                </div>
                <div className="flex gap-2">
                  <StyledSelect
                    wrapperClassName="flex-1"
                    value={friendlyOpponent}
                    onChange={(e) => setFriendlyOpponent(e.target.value)}
                    aria-label={t('nt.scheduleFriendly')}
                  >
                    {friendlyOpponents.map((opp) => (
                      <option key={opp.code} value={opp.code}>
                        {lang === 'fa' ? opp.nameFa : opp.nameEn} (#{opp.worldRanking} · OVR {opp.baseStrength})
                      </option>
                    ))}
                  </StyledSelect>
                  <button
                    type="button"
                    onClick={() => {
                      const res = onScheduleFriendly(friendlyOpponent);
                      if (res.error) setFeedback({ type: 'err', text: res.error });
                      else setFeedback({ type: 'ok', text: t('nt.scheduleFriendly') });
                    }}
                    className="px-4 h-10 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    {t('nt.bookFriendly')}
                  </button>
                </div>
              </section>

              {/* Active Tournaments */}
              {nt.activeTournaments.map((ed) => (
                <section
                  key={ed.id}
                  className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-base font-bold truncate">
                      {lang === 'fa' ? ed.nameFa : ed.nameEn}
                    </h4>
                    <span className="text-[11px] font-mono-num text-orange-600 dark:text-orange-400 shrink-0">
                      S{ed.season} · {ed.phase}
                    </span>
                  </div>

                  {ed.championCode && (
                    <div className="px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs font-bold text-amber-700 dark:text-amber-300 flex items-center gap-2">
                      <Trophy className="w-4 h-4 shrink-0" />
                      <span>
                        {t('cup.champion', {
                          club:
                            lang === 'fa'
                              ? getNationalTeamDef(ed.championCode).nameFa
                              : getNationalTeamDef(ed.championCode).nameEn,
                        })}
                      </span>
                    </div>
                  )}

                  {/* Group Tables */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {ed.groups.map((grp) => (
                      <div
                        key={grp.groupId}
                        className="rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden"
                      >
                        <div className="px-3 py-1.5 bg-neutral-50 dark:bg-neutral-800/70 text-[11px] font-bold">
                          {t('nt.groupLabel', { group: grp.groupId })}
                        </div>
                        <div className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                          {grp.standings.map((row) => (
                            <div
                              key={row.code}
                              className={`px-3 py-1.5 flex items-center justify-between gap-2 ${
                                row.code === nt.activeNationCode
                                  ? 'bg-orange-50/80 dark:bg-orange-950/30 font-bold'
                                  : ''
                              }`}
                            >
                              <span className="truncate">
                                {row.rank}. {lang === 'fa' ? row.nameFa : row.nameEn}
                              </span>
                              <span className="font-mono-num shrink-0 ltr-nums">
                                {row.played}P · {row.points}pts
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* User Matches */}
                  <div className="space-y-1.5">
                    {ed.matches
                      .filter(
                        (m) =>
                          m.homeCode === nt.activeNationCode ||
                          m.awayCode === nt.activeNationCode ||
                          m.stage !== 'group-stage'
                      )
                      .map((m) => (
                        <div
                          key={m.id}
                          className="px-3 py-2 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 space-y-1.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-medium">
                              {lang === 'fa'
                                ? getNationalTeamDef(m.homeCode).nameFa
                                : getNationalTeamDef(m.homeCode).nameEn}{' '}
                              {m.played ? `${m.homeGoals}-${m.awayGoals}` : 'vs'}{' '}
                              {lang === 'fa'
                                ? getNationalTeamDef(m.awayCode).nameFa
                                : getNationalTeamDef(m.awayCode).nameEn}
                            </span>
                            <span className="font-mono-num text-[11px] text-neutral-500 shrink-0">
                              {m.played ? 'FT' : `MD ${m.scheduledMatchday}`}
                            </span>
                          </div>
                          {m.played && m.scorers.length > 0 && (
                            <div className="pt-1 border-t border-neutral-200/70 dark:border-neutral-700/70 flex flex-wrap gap-x-2.5 gap-y-1">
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
                        </div>
                      ))}
                  </div>
                </section>
              ))}
            </div>
          )}

          {/* 23-MAN SQUAD & CALL-UPS TAB */}
          {tab === 'squad' && (
            <div className="space-y-4">
              <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden">
                <div className="px-4 py-2.5 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-xs font-bold">
                  <span>
                    {t('nt.tabSquad')} ({currentSquadPlayers.length}/23)
                  </span>
                  {swapIndex !== null && (
                    <button
                      type="button"
                      onClick={() => setSwapIndex(null)}
                      className="text-orange-600 dark:text-orange-400 cursor-pointer"
                    >
                      {t('tactics.cancel')}
                    </button>
                  )}
                </div>
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {currentSquadPlayers.map(({ player, clubName }, idx) => {
                    const isStarter = idx < 11;
                    const isSelected = swapIndex === idx;
                    return (
                      <div
                        key={player.id}
                        className={`px-3.5 py-2.5 flex items-center justify-between gap-2 ${
                          isSelected ? 'bg-orange-50 dark:bg-orange-950/30' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (swapIndex === null) setSwapIndex(idx);
                            else {
                              onSwapPlayers(swapIndex, idx);
                              setSwapIndex(null);
                            }
                          }}
                          className="flex-1 min-w-0 flex items-center gap-2.5 text-start cursor-pointer"
                        >
                          <span
                            className={`w-7 h-7 rounded-lg text-[10px] font-mono-num font-bold flex items-center justify-center shrink-0 ${
                              isStarter
                                ? 'bg-orange-500 text-white'
                                : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300'
                            }`}
                          >
                            {isStarter ? 'XI' : 'SUB'}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-xs font-bold truncate">{player.name}</span>
                              {player.injury && (
                                <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[9px] font-bold shrink-0">
                                  {t('nt.injuredTag')} ({player.injury.matchesRemaining})
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-neutral-500 dark:text-neutral-400 truncate">
                              {player.role} · {clubName} · {player.nationalTeamCaps ?? 0} caps /{' '}
                              {player.nationalTeamGoals ?? 0} G / {player.nationalTeamAssists ?? 0} A
                            </div>
                            <div className="text-[10px] text-neutral-400 font-mono-num truncate">
                              {t('nt.fitBadge', { val: Math.round(player.fitness ?? 82) })} ·{' '}
                              {t('nt.moraleBadge', { val: Math.round(player.morale ?? 76) })}
                            </div>
                          </div>
                        </button>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono-num text-xs font-bold">{player.rating}</span>
                          <button
                            type="button"
                            onClick={() => {
                              const res = onRemovePlayer(player.id);
                              if (res.error) setFeedback({ type: 'err', text: res.error });
                            }}
                            aria-label={t('nt.dropPlayerBtn')}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <UserMinus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Eligible Player Call-Up Pool */}
              <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3.5 space-y-3">
                <div className="text-xs font-bold">{t('nt.callUpPool')}</div>
                <div className="relative">
                  <Search className="w-4 h-4 text-neutral-400 absolute start-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('nt.searchEligible')}
                    className="w-full h-10 ps-9 pe-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs"
                  />
                </div>
                <div className="divide-y divide-neutral-100 dark:divide-neutral-800 max-h-80 overflow-y-auto">
                  {uncalledEligible.slice(0, 30).map((item) => (
                    <div
                      key={item.player.id}
                      className="py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs font-bold truncate">{item.player.name}</span>
                          {item.player.injury && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[9px] font-bold shrink-0">
                              {t('nt.injuredTag')} ({item.player.injury.matchesRemaining})
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-neutral-500 truncate">
                          {item.player.role} · {item.clubName} · OVR {item.player.rating} ·{' '}
                          {t('nt.fitBadge', { val: Math.round(item.player.fitness ?? 82) })}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const res = onCallUpPlayer(item.player.id);
                          if (res.error) setFeedback({ type: 'err', text: res.error });
                          else setFeedback({ type: 'ok', text: `${item.player.name}` });
                        }}
                        className="px-3 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>{t('nt.callUpBtn')}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* TACTICS & NATIONAL CAMP TAB */}
          {tab === 'tactics' && (
            <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-4">
              <div className="space-y-2">
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-orange-500" />
                  <span>{t('tactics.formation')}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {FORMATION_LIST.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => onUpdateTactics(f, nt.mentality, nt.tacticalStyle)}
                      className={`h-9 rounded-xl border text-xs font-mono-num font-bold cursor-pointer ${
                        nt.formation === f
                          ? 'bg-orange-500 border-orange-500 text-white'
                          : 'border-neutral-200 dark:border-neutral-700'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-sky-500" />
                  <span>{t('tactics.mentality')}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['defensive', 'balanced', 'attacking'] as Mentality[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onUpdateTactics(nt.formation, m, nt.tacticalStyle)}
                      className={`h-9 rounded-xl border text-xs font-semibold cursor-pointer ${
                        nt.mentality === m
                          ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 border-neutral-900 dark:border-white'
                          : 'border-neutral-200 dark:border-neutral-700'
                      }`}
                    >
                      {translateMentality(m, lang)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold">{t('nt.styleLabel')}</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {TACTICAL_STYLES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onUpdateTactics(nt.formation, nt.mentality, st)}
                      className={`h-9 rounded-xl border text-xs font-semibold capitalize cursor-pointer ${
                        nt.tacticalStyle === st
                          ? 'border-orange-500 bg-orange-500/10 text-orange-700 dark:text-orange-300'
                          : 'border-neutral-200 dark:border-neutral-700'
                      }`}
                    >
                      {st.replace('-', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => {
                    const res = onRunCamp();
                    if (res.error) setFeedback({ type: 'err', text: res.error });
                    else setFeedback({ type: 'ok', text: t('nt.campBoostBtn') });
                  }}
                  disabled={nt.lastCampMatchday === Math.min(18, career.matchday)}
                  className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Flame className="w-4 h-4" />
                  <span>
                    {nt.lastCampMatchday === Math.min(18, career.matchday)
                      ? t('nt.campDone', { md: Math.min(18, career.matchday) })
                      : t('nt.campBoostBtn')}
                  </span>
                </button>
              </div>
            </section>
          )}

          {/* NT CAREER HISTORY TAB */}
          {tab === 'history' && (
            <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 divide-y divide-neutral-100 dark:divide-neutral-800 overflow-hidden">
              {nt.history.length === 0 ? (
                <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
                  {t('nt.noHistory')}
                </div>
              ) : (
                nt.history.map((h, i) => (
                  <div key={i} className="px-4 py-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">
                        S{h.season} · {lang === 'fa' ? h.competitionNameFa : h.competitionNameEn} (
                        {lang === 'fa' ? h.nationNameFa : h.nationNameEn})
                      </div>
                      <div className="text-[11px] text-neutral-500 truncate">
                        {lang === 'fa' ? h.resultLabelFa : h.resultLabelEn} · {h.wins}W-{h.draws}D-
                        {h.losses}L
                      </div>
                    </div>
                    {h.trophyWon && <Trophy className="w-4 h-4 text-amber-500 shrink-0" />}
                  </div>
                ))
              )}
            </section>
          )}
        </>
      ) : null}

      {/* Federation Job Offers Section (always visible if pending offers exist, primary when no NT active) */}
      <section className="space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 px-1">
          {t('nt.offersTitle', { count: pendingOffers.length })}
        </h3>
        {pendingOffers.length === 0 ? (
          !nt?.activeNationCode && (
            <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 text-center text-xs text-neutral-500 dark:text-neutral-400">
              {t('nt.noOffers')}
            </div>
          )
        ) : (
          pendingOffers.map((offer) => {
            const teamDef = getNationalTeamDef(offer.nationCode);
            return (
              <div
                key={offer.id}
                className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <ClubCrest
                      shortName={offer.nationCode}
                      primaryColor={teamDef.primaryColor}
                      secondaryColor={teamDef.secondaryColor}
                      size="md"
                    />
                    <div className="min-w-0">
                      <div className="font-display text-base font-bold truncate">
                        {lang === 'fa' ? offer.nationNameFa : offer.nationNameEn}
                      </div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                        {offer.confederation} · FIFA #{offer.worldRanking} · OVR {offer.teamStrength}
                      </div>
                    </div>
                  </div>
                  <div className="text-end shrink-0 font-mono-num">
                    <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 ltr-nums">
                      {formatMoney(offer.proposedWeeklySalary)}/wk
                    </div>
                    <div className="text-[10px] text-neutral-400">{offer.contractYears}y</div>
                  </div>
                </div>

                <p className="text-xs text-neutral-600 dark:text-neutral-300">
                  {lang === 'fa' ? offer.reasonFa : offer.reasonEn}
                </p>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const res = onAcceptOffer(offer.id);
                      if (res.error) setFeedback({ type: 'err', text: res.error });
                      else setFeedback({ type: 'ok', text: lang === 'fa' ? offer.nationNameFa : offer.nationNameEn });
                    }}
                    className="min-h-[38px] rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-semibold cursor-pointer"
                  >
                    {t('nt.acceptOffer')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (negotiatingOfferId === offer.id) {
                        setNegotiatingOfferId(null);
                      } else {
                        setNegotiatingOfferId(offer.id);
                        setOfferSalaryDraft(Math.round(offer.proposedWeeklySalary * 1.15));
                        setOfferYearsDraft(offer.contractYears);
                      }
                    }}
                    className="min-h-[38px] rounded-xl border border-neutral-300 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
                  >
                    {t('nt.negotiateSalary')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRejectOffer(offer.id)}
                    className="min-h-[38px] rounded-xl border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-semibold cursor-pointer"
                  >
                    {t('nt.rejectOffer')}
                  </button>
                </div>

                {negotiatingOfferId === offer.id && (
                  <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-mono-num">
                      <span className="text-neutral-500">{formatMoney(offer.proposedWeeklySalary)}/wk</span>
                      <strong className="text-orange-600 dark:text-orange-400 ltr-nums">
                        {formatMoney(offerSalaryDraft)}/wk
                      </strong>
                      <span className="text-neutral-500">
                        {formatMoney(Math.round(offer.proposedWeeklySalary * 1.28))}/wk
                      </span>
                    </div>
                    <input
                      type="range"
                      min={offer.proposedWeeklySalary}
                      max={Math.round(offer.proposedWeeklySalary * 1.28)}
                      step={1_000}
                      value={offerSalaryDraft}
                      onChange={(e) => setOfferSalaryDraft(Number(e.target.value))}
                      className="w-full accent-orange-500"
                    />
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-neutral-500 dark:text-neutral-400">
                        {t('nt.contractYearsLabel')}
                      </span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4].map((yr) => (
                          <button
                            key={yr}
                            type="button"
                            onClick={() => setOfferYearsDraft(yr)}
                            className={`min-h-[34px] min-w-[34px] rounded-lg font-mono-num font-bold cursor-pointer ${
                              offerYearsDraft === yr
                                ? 'bg-orange-500 text-white'
                                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
                            }`}
                          >
                            {yr}y
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const res = onNegotiateOffer(offer.id, offerSalaryDraft, offerYearsDraft);
                        if (res.error) setFeedback({ type: 'err', text: res.error });
                        else {
                          setFeedback({ type: 'ok', text: `${formatMoney(offerSalaryDraft)}/wk · ${offerYearsDraft}y` });
                          setNegotiatingOfferId(null);
                        }
                      }}
                      className="w-full min-h-[40px] rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold cursor-pointer"
                    >
                      {t('nt.submitTerms')}
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>
    </div>
  );
};
