import { getClubsForLeague } from './data';
import { autoPickLineup } from './formations';
import { simulateFullFixture } from './matchSim';
import type {
  CareerState,
  Club,
  DomesticCupEdition,
  DomesticCupMatch,
  DomesticCupStage,
  FinanceRecord,
  Fixture,
  LeagueId,
  LiveMatchState,
  MlsPlayoffMatch,
  MlsPlayoffsState,
  Player,
  StandingsRow,
} from './types';

// ─── MLS Conference & Roster Compliance Rules ─────────────────────────────────

export const MLS_WEEKLY_SALARY_CAP = 1_750_000; // EUR/wk excluding Designated Players
export const MLS_MAX_DESIGNATED_PLAYERS = 3;
export const MLS_MAX_ROSTER_SIZE = 28;

export const MLS_CONFERENCE_CLUBS: Record<'east' | 'west', string[]> = {
  east: ['mia', 'clb', 'cin', 'nycfc', 'atl'],
  west: ['lafc', 'lag', 'sea', 'rsl', 'por'],
};

const MLS_DEFAULT_INTL_SLOTS: Record<string, number> = {
  mia: 14,
  lafc: 12,
  lag: 12,
  por: 12,
  cin: 11,
  atl: 11,
  rsl: 11,
  clb: 10,
  nycfc: 10,
  sea: 10,
};

export function getClubConference(club: Club): 'east' | 'west' | undefined {
  if (club.leagueId !== 'mls') return undefined;
  if (club.conference) return club.conference;
  if (MLS_CONFERENCE_CLUBS.east.includes(club.id)) return 'east';
  if (MLS_CONFERENCE_CLUBS.west.includes(club.id)) return 'west';
  return 'east';
}

export function isMlsDomesticPlayer(player: Player): boolean {
  const nat = (player.nationality || '').toUpperCase();
  const rep = (player.representedNation || '').toUpperCase();
  return nat === 'USA' || nat === 'CAN' || rep === 'USA' || rep === 'CAN';
}

export function getClubDesignatedPlayerIds(club: Club): string[] {
  if (club.leagueId !== 'mls') return [];
  const squadIds = new Set(club.squad.map((p) => p.id));
  const stored = (club.mlsDesignatedPlayerIds ?? []).filter((id) => squadIds.has(id));
  if (stored.length > 0) return stored.slice(0, MLS_MAX_DESIGNATED_PLAYERS);
  return [...club.squad]
    .sort((a, b) => b.rating - a.rating)
    .slice(0, MLS_MAX_DESIGNATED_PLAYERS)
    .map((p) => p.id);
}

export interface MlsComplianceSummary {
  isMls: boolean;
  salaryCap: number;
  nonDpWeeklyWage: number;
  capSpaceRemaining: number;
  salaryCapExceeded: boolean;
  dpIds: string[];
  dpCount: number;
  maxDps: number;
  intlCount: number;
  maxIntlSlots: number;
  intlExceeded: boolean;
  rosterCount: number;
  maxRoster: number;
  rosterExceeded: boolean;
}

export function getMlsRosterCompliance(club: Club): MlsComplianceSummary {
  if (club.leagueId !== 'mls') {
    return {
      isMls: false,
      salaryCap: 0,
      nonDpWeeklyWage: 0,
      capSpaceRemaining: 999_999_999,
      salaryCapExceeded: false,
      dpIds: [],
      dpCount: 0,
      maxDps: 0,
      intlCount: 0,
      maxIntlSlots: 99,
      intlExceeded: false,
      rosterCount: club.squad.length,
      maxRoster: 28,
      rosterExceeded: false,
    };
  }

  const dpIds = getClubDesignatedPlayerIds(club);
  const dpSet = new Set(dpIds);
  const nonDpWeeklyWage = club.squad
    .filter((p) => !dpSet.has(p.id))
    .reduce((sum, p) => sum + (p.wage || 0), 0);

  const intlCount = club.squad.filter((p) => !isMlsDomesticPlayer(p)).length;
  const maxIntlSlots = Math.max(8, MLS_DEFAULT_INTL_SLOTS[club.id] ?? 10);

  return {
    isMls: true,
    salaryCap: MLS_WEEKLY_SALARY_CAP,
    nonDpWeeklyWage,
    capSpaceRemaining: Math.max(0, MLS_WEEKLY_SALARY_CAP - nonDpWeeklyWage),
    salaryCapExceeded: nonDpWeeklyWage > MLS_WEEKLY_SALARY_CAP,
    dpIds,
    dpCount: dpIds.length,
    maxDps: MLS_MAX_DESIGNATED_PLAYERS,
    intlCount,
    maxIntlSlots,
    intlExceeded: intlCount > maxIntlSlots,
    rosterCount: club.squad.length,
    maxRoster: MLS_MAX_ROSTER_SIZE,
    rosterExceeded: club.squad.length > MLS_MAX_ROSTER_SIZE,
  };
}

export function checkMlsIncomingSigningCompliance(
  club: Club,
  incomingPlayer: Player,
  proposedWeeklyWage: number,
  outgoingExchangePlayer?: Player,
  registerAsDp = false
): { ok: boolean; errorEn?: string; errorFa?: string } {
  if (club.leagueId !== 'mls') return { ok: true };

  const comp = getMlsRosterCompliance(club);
  const simulatedSquad = club.squad.filter((p) => p.id !== outgoingExchangePlayer?.id);

  if (simulatedSquad.length + 1 > MLS_MAX_ROSTER_SIZE) {
    return {
      ok: false,
      errorEn: `MLS roster limit reached (${MLS_MAX_ROSTER_SIZE} max players). Release or exchange a player first.`,
      errorFa: `سقف لیست بازیکنان MLS (${MLS_MAX_ROSTER_SIZE} بازیکن) پر شده است. ابتدا یک بازیکن را بفروشید یا معاوضه کنید.`,
    };
  }

  const currentIntl = simulatedSquad.filter((p) => !isMlsDomesticPlayer(p)).length;
  const incomingIsIntl = !isMlsDomesticPlayer(incomingPlayer);
  if (incomingIsIntl && currentIntl + 1 > comp.maxIntlSlots) {
    return {
      ok: false,
      errorEn: `MLS international roster slots full (${currentIntl}/${comp.maxIntlSlots}). Sell an international player or sign a USA/CAN player.`,
      errorFa: `سهمیه بازیکنان خارجی در MLS تکمیل است (${currentIntl}/${comp.maxIntlSlots}). بازیکن خارجی بفروشید یا بازیکن آمریکایی/کانادایی جذب کنید.`,
    };
  }

  const activeDps = comp.dpIds.filter((id) => id !== outgoingExchangePlayer?.id);
  const canUseDp = registerAsDp && activeDps.length < MLS_MAX_DESIGNATED_PLAYERS;
  if (!canUseDp) {
    const dpSet = new Set(activeDps);
    const simulatedWage =
      simulatedSquad
        .filter((p) => !dpSet.has(p.id))
        .reduce((s, p) => s + (p.wage || 0), 0) + (proposedWeeklyWage || incomingPlayer.wage);

    if (simulatedWage > MLS_WEEKLY_SALARY_CAP) {
      const capM = (MLS_WEEKLY_SALARY_CAP / 1_000_000).toFixed(2);
      const curM = (simulatedWage / 1_000_000).toFixed(2);
      return {
        ok: false,
        errorEn: `MLS Salary Cap exceeded (€${curM}M/wk vs €${capM}M/wk cap). Designate a DP slot or reduce wages.`,
        errorFa: `سقف دستمزد MLS رد شد (${curM}M از سقف ${capM}M یورو). از سهمیه بازیکن ویژه (DP) استفاده کنید یا دستمزد را کاهش دهید.`,
      };
    }
  }

  return { ok: true };
}

export function toggleClubDesignatedPlayer(
  state: CareerState,
  playerId: string
): { state: CareerState; error?: string } {
  const club = state.clubs[state.userClubId];
  if (!club) return { state, error: 'Club not found.' };
  if (club.leagueId !== 'mls') return { state, error: 'Designated Player rules apply to MLS clubs only.' };
  if (!club.squad.some((p) => p.id === playerId)) return { state, error: 'Player not found in squad.' };

  const currentDps = getClubDesignatedPlayerIds(club);
  let nextDps: string[];
  if (currentDps.includes(playerId)) {
    nextDps = currentDps.filter((id) => id !== playerId);
  } else {
    if (currentDps.length >= MLS_MAX_DESIGNATED_PLAYERS) {
      return {
        state,
        error: `MLS clubs can designate a maximum of ${MLS_MAX_DESIGNATED_PLAYERS} Designated Players. Remove one first.`,
      };
    }
    nextDps = [...currentDps, playerId];
  }

  return {
    state: {
      ...state,
      clubs: {
        ...state.clubs,
        [club.id]: {
          ...club,
          mlsDesignatedPlayerIds: nextDps,
        },
      },
    },
  };
}

export function computeMlsConferenceTables(
  clubs: Record<string, Club>,
  fixtures: Fixture[],
  overallStandings: StandingsRow[]
): {
  east: StandingsRow[];
  west: StandingsRow[];
  supportersShield: StandingsRow[];
} {
  const rowMap = new Map(overallStandings.map((r) => [r.clubId, r]));
  const mlsClubs = getClubsForLeague(clubs, 'mls');

  const sortRows = (rows: StandingsRow[]): StandingsRow[] =>
    rows
      .map((r) => ({ ...r }))
      .sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        if (b.won !== a.won) return b.won - a.won;
        if (b.gd !== a.gd) return b.gd - a.gd;
        return b.gf - a.gf;
      })
      .map((r, idx) => ({ ...r, rank: idx + 1 }));

  const eastRows: StandingsRow[] = [];
  const westRows: StandingsRow[] = [];
  for (const club of mlsClubs) {
    const base = rowMap.get(club.id) ?? {
      rank: 1,
      clubId: club.id,
      clubName: club.name,
      shortName: club.shortName,
      primaryColor: club.primaryColor,
      secondaryColor: club.secondaryColor,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      gd: 0,
      points: 0,
      form: [],
    };
    if (getClubConference(club) === 'west') westRows.push(base);
    else eastRows.push(base);
  }

  const east = sortRows(eastRows);
  const west = sortRows(westRows);
  const supportersShield = sortRows([...eastRows, ...westRows]);
  void fixtures;
  return { east, west, supportersShield };
}

// ─── MLS Cup Playoffs Engine ───────────────────────────────────────────────────

function buildPlayoffFixtureForSim(match: MlsPlayoffMatch): Fixture {
  return {
    id: match.id,
    matchday: 19,
    homeClubId: match.homeClubId,
    awayClubId: match.awayClubId,
    played: false,
    homeGoals: 0,
    awayGoals: 0,
    homeShots: 0,
    awayShots: 0,
    homeOnTarget: 0,
    awayOnTarget: 0,
    homePossession: 50,
    events: [],
  };
}

function resolveKnockoutWinnerId(
  homeId: string,
  awayId: string,
  live: LiveMatchState
): string {
  if (live.homeGoals > live.awayGoals) return homeId;
  if (live.awayGoals > live.homeGoals) return awayId;
  if (live.penaltiesWinnerId) return live.penaltiesWinnerId;
  return (live.homePenalties ?? 0) >= (live.awayPenalties ?? 0) ? homeId : awayId;
}

export function createMlsPlayoffsBracket(
  state: CareerState,
  overallStandings: StandingsRow[],
  rng: () => number = Math.random
): MlsPlayoffsState {
  const { east, west, supportersShield } = computeMlsConferenceTables(
    state.clubs,
    state.fixtures,
    overallStandings
  );

  const eastSeeds = east.slice(0, 4).map((r, i) => ({ clubId: r.clubId, seed: i + 1, points: r.points }));
  const westSeeds = west.slice(0, 4).map((r, i) => ({ clubId: r.clubId, seed: i + 1, points: r.points }));

  const matches: MlsPlayoffMatch[] = [];
  if (eastSeeds.length >= 4 && westSeeds.length >= 4) {
    matches.push(
      {
        id: `mls-po-s${state.season}-e-sf1`,
        season: state.season,
        conference: 'east',
        stage: 'conference-semis',
        homeClubId: eastSeeds[0].clubId,
        awayClubId: eastSeeds[3].clubId,
        homeSeed: 1,
        awaySeed: 4,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        scorers: [],
      },
      {
        id: `mls-po-s${state.season}-e-sf2`,
        season: state.season,
        conference: 'east',
        stage: 'conference-semis',
        homeClubId: eastSeeds[1].clubId,
        awayClubId: eastSeeds[2].clubId,
        homeSeed: 2,
        awaySeed: 3,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        scorers: [],
      },
      {
        id: `mls-po-s${state.season}-w-sf1`,
        season: state.season,
        conference: 'west',
        stage: 'conference-semis',
        homeClubId: westSeeds[0].clubId,
        awayClubId: westSeeds[3].clubId,
        homeSeed: 1,
        awaySeed: 4,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        scorers: [],
      },
      {
        id: `mls-po-s${state.season}-w-sf2`,
        season: state.season,
        conference: 'west',
        stage: 'conference-semis',
        homeClubId: westSeeds[1].clubId,
        awayClubId: westSeeds[2].clubId,
        homeSeed: 2,
        awaySeed: 3,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        scorers: [],
      }
    );
  }

  const shieldRow = supportersShield[0];
  let playoffs: MlsPlayoffsState = {
    season: state.season,
    phase: 'conference-semis',
    eastSeeds,
    westSeeds,
    matches,
    supportersShieldClubId: shieldRow?.clubId,
    supportersShieldName: shieldRow?.clubName,
    userEliminated:
      !eastSeeds.some((s) => s.clubId === state.userClubId) &&
      !westSeeds.some((s) => s.clubId === state.userClubId),
  };

  playoffs = simulatePendingAiMlsPlayoffMatches(playoffs, state.clubs, state.userClubId, rng);
  return playoffs;
}

function simulateSingleMlsPlayoffMatch(
  match: MlsPlayoffMatch,
  clubs: Record<string, Club>,
  rng: () => number
): MlsPlayoffMatch {
  const home = clubs[match.homeClubId];
  const away = clubs[match.awayClubId];
  if (!home || !away) {
    return {
      ...match,
      played: true,
      homeGoals: 1,
      awayGoals: 0,
      winnerClubId: match.homeClubId,
    };
  }
  const fx = buildPlayoffFixtureForSim(match);
  const live = simulateFullFixture(fx, home, away, rng, { mustHaveWinner: true });
  const winnerClubId = resolveKnockoutWinnerId(home.id, away.id, live);
  return {
    ...match,
    played: true,
    homeGoals: live.homeGoals,
    awayGoals: live.awayGoals,
    homePenalties: live.homePenalties,
    awayPenalties: live.awayPenalties,
    penaltiesWinnerId: live.penaltiesWinnerId,
    winnerClubId,
    scorers: live.events
      .filter((e) => e.type === 'goal' && e.playerName && e.teamId)
      .map((e) => ({
        clubId: e.teamId!,
        playerId: e.playerId,
        playerName: e.playerName!,
        assistPlayerId: e.assistPlayerId ?? null,
        assistName: e.assistName,
        minute: e.minute,
      })),
  };
}

function applyCupMatchGoalAndAssistStats(
  clubs: Record<string, Club>,
  live: LiveMatchState
): Record<string, Club> {
  const nextClubs = { ...clubs };
  const updateClub = (clubId: string, isHome: boolean) => {
    const club = nextClubs[clubId];
    if (!club) return;
    const starterIds = new Set(club.squad.slice(0, 11).map((p) => p.id));
    const subInIds = new Set((isHome ? live.homeSubInIds : live.awaySubInIds) ?? []);
    const playedIds = new Set<string>([...starterIds, ...subInIds]);
    const goalsMap = new Map<string, number>();
    const assistsMap = new Map<string, number>();

    for (const g of live.goalScorerIds) {
      if (g.teamId !== clubId) continue;
      goalsMap.set(g.playerId, (goalsMap.get(g.playerId) ?? 0) + 1);
      const assistPid = g.assistPlayerId ?? g.assistId;
      if (assistPid) {
        assistsMap.set(assistPid, (assistsMap.get(assistPid) ?? 0) + 1);
      }
    }

    nextClubs[clubId] = {
      ...club,
      squad: club.squad.map((p) => {
        const played = playedIds.has(p.id);
        const g = goalsMap.get(p.id) ?? 0;
        const a = assistsMap.get(p.id) ?? 0;
        if (!played && g === 0 && a === 0) return p;
        return {
          ...p,
          appearances: played ? p.appearances + 1 : p.appearances,
          goals: p.goals + g,
          assists: p.assists + a,
        };
      }),
    };
  };
  updateClub(live.homeClubId, true);
  updateClub(live.awayClubId, false);
  return nextClubs;
}

export function simulatePendingAiMlsPlayoffMatches(
  playoffs: MlsPlayoffsState,
  clubs: Record<string, Club>,
  userClubId: string,
  rng: () => number = Math.random
): MlsPlayoffsState {
  let next = { ...playoffs, matches: [...playoffs.matches] };

  const advanceRoundIfComplete = () => {
    if (next.phase === 'conference-semis') {
      const semis = next.matches.filter((m) => m.stage === 'conference-semis');
      if (semis.length === 4 && semis.every((m) => m.played)) {
        const eastWinners = semis.filter((m) => m.conference === 'east');
        const westWinners = semis.filter((m) => m.conference === 'west');
        const e1 = eastWinners[0].winnerClubId!;
        const e2 = eastWinners[1].winnerClubId!;
        const w1 = westWinners[0].winnerClubId!;
        const w2 = westWinners[1].winnerClubId!;
        const eSeed1 = eastWinners[0].homeClubId === e1 ? eastWinners[0].homeSeed : eastWinners[0].awaySeed;
        const eSeed2 = eastWinners[1].homeClubId === e2 ? eastWinners[1].homeSeed : eastWinners[1].awaySeed;
        const wSeed1 = westWinners[0].homeClubId === w1 ? westWinners[0].homeSeed : westWinners[0].awaySeed;
        const wSeed2 = westWinners[1].homeClubId === w2 ? westWinners[1].homeSeed : westWinners[1].awaySeed;

        const eastHomeFirst = eSeed1 <= eSeed2;
        const westHomeFirst = wSeed1 <= wSeed2;

        next.phase = 'conference-finals';
        next.matches.push(
          {
            id: `mls-po-s${next.season}-e-cf`,
            season: next.season,
            conference: 'east',
            stage: 'conference-finals',
            homeClubId: eastHomeFirst ? e1 : e2,
            awayClubId: eastHomeFirst ? e2 : e1,
            homeSeed: eastHomeFirst ? eSeed1 : eSeed2,
            awaySeed: eastHomeFirst ? eSeed2 : eSeed1,
            played: false,
            homeGoals: 0,
            awayGoals: 0,
            scorers: [],
          },
          {
            id: `mls-po-s${next.season}-w-cf`,
            season: next.season,
            conference: 'west',
            stage: 'conference-finals',
            homeClubId: westHomeFirst ? w1 : w2,
            awayClubId: westHomeFirst ? w2 : w1,
            homeSeed: westHomeFirst ? wSeed1 : wSeed2,
            awaySeed: westHomeFirst ? wSeed2 : wSeed1,
            played: false,
            homeGoals: 0,
            awayGoals: 0,
            scorers: [],
          }
        );
      }
    }

    if (next.phase === 'conference-finals') {
      const finals = next.matches.filter((m) => m.stage === 'conference-finals');
      if (finals.length === 2 && finals.every((m) => m.played)) {
        const eastChamp = finals.find((m) => m.conference === 'east')!.winnerClubId!;
        const westChamp = finals.find((m) => m.conference === 'west')!.winnerClubId!;
        next.phase = 'mls-cup-final';
        next.matches.push({
          id: `mls-po-s${next.season}-cup-final`,
          season: next.season,
          conference: 'final',
          stage: 'mls-cup-final',
          homeClubId: eastChamp,
          awayClubId: westChamp,
          homeSeed: 1,
          awaySeed: 1,
          played: false,
          homeGoals: 0,
          awayGoals: 0,
          scorers: [],
        });
      }
    }

    if (next.phase === 'mls-cup-final') {
      const cupFinal = next.matches.find((m) => m.stage === 'mls-cup-final');
      if (cupFinal && cupFinal.played && cupFinal.winnerClubId) {
        next.phase = 'completed';
        next.championClubId = cupFinal.winnerClubId;
        next.championName = clubs[cupFinal.winnerClubId]?.name ?? cupFinal.winnerClubId;
        const runnerId =
          cupFinal.winnerClubId === cupFinal.homeClubId ? cupFinal.awayClubId : cupFinal.homeClubId;
        next.runnerUpName = clubs[runnerId]?.name ?? runnerId;
      }
    }
  };

  for (let guard = 0; guard < 4; guard++) {
    let changed = false;
    next.matches = next.matches.map((m) => {
      if (m.played) return m;
      const involvesUser = m.homeClubId === userClubId || m.awayClubId === userClubId;
      if (involvesUser && !next.userEliminated) return m;
      changed = true;
      return simulateSingleMlsPlayoffMatch(m, clubs, rng);
    });
    const prevPhase = next.phase;
    advanceRoundIfComplete();
    if (!changed && next.phase === prevPhase) break;
  }

  // Track if user was eliminated in a played match
  const userPlayedMatches = next.matches.filter(
    (m) => m.played && (m.homeClubId === userClubId || m.awayClubId === userClubId)
  );
  if (userPlayedMatches.some((m) => m.winnerClubId && m.winnerClubId !== userClubId)) {
    next.userEliminated = true;
    // Complete remaining bracket if user was knocked out
    if (next.phase !== 'completed') {
      next = simulatePendingAiMlsPlayoffMatches(next, clubs, '__none__', rng);
    }
  }

  return next;
}

export function getNextPlayableMlsPlayoffMatch(
  state: CareerState
): MlsPlayoffMatch | null {
  if (state.leagueId !== 'mls' || !state.mlsPlayoffs) return null;
  if (state.mlsPlayoffs.phase === 'completed' || state.mlsPlayoffs.userEliminated) return null;
  return (
    state.mlsPlayoffs.matches.find(
      (m) => !m.played && (m.homeClubId === state.userClubId || m.awayClubId === state.userClubId)
    ) ?? null
  );
}

export function applyUserMlsPlayoffMatchResult(
  state: CareerState,
  matchId: string,
  live: LiveMatchState,
  rng: () => number = Math.random
): CareerState {
  if (!state.mlsPlayoffs) return state;
  const target = state.mlsPlayoffs.matches.find((m) => m.id === matchId);
  if (!target || target.played) return state;

  const winnerClubId = resolveKnockoutWinnerId(target.homeClubId, target.awayClubId, live);
  const updatedMatch: MlsPlayoffMatch = {
    ...target,
    played: true,
    homeGoals: live.homeGoals,
    awayGoals: live.awayGoals,
    homePenalties: live.homePenalties,
    awayPenalties: live.awayPenalties,
    penaltiesWinnerId: live.penaltiesWinnerId,
    winnerClubId,
    scorers: live.events
      .filter((e) => e.type === 'goal' && e.playerName && e.teamId)
      .map((e) => ({
        clubId: e.teamId!,
        playerId: e.playerId,
        playerName: e.playerName!,
        assistPlayerId: e.assistPlayerId ?? null,
        assistName: e.assistName,
        minute: e.minute,
      })),
  };

  let nextPlayoffs: MlsPlayoffsState = {
    ...state.mlsPlayoffs,
    matches: state.mlsPlayoffs.matches.map((m) => (m.id === matchId ? updatedMatch : m)),
  };
  let nextClubs = applyCupMatchGoalAndAssistStats(state.clubs, live);
  nextPlayoffs = simulatePendingAiMlsPlayoffMatches(nextPlayoffs, nextClubs, state.userClubId, rng);

  const userWonCup = nextPlayoffs.phase === 'completed' && nextPlayoffs.championClubId === state.userClubId;
  const nextFinances = [...state.finances];
  let trophiesWon = state.trophiesWon;

  if (userWonCup) {
    trophiesWon += 1;
    const prize = 6_500_000;
    const userClub = nextClubs[state.userClubId];
    if (userClub) {
      nextClubs = {
        ...nextClubs,
        [userClub.id]: { ...userClub, budget: userClub.budget + prize },
      };
      nextFinances.unshift({
        id: `fin-mlscup-${Date.now()}`,
        matchday: 18,
        season: state.season,
        category: 'Prize Money',
        description: `MLS Cup Champion Prize`,
        amount: prize,
      });
    }
  }

  return {
    ...state,
    clubs: nextClubs,
    finances: nextFinances,
    trophiesWon,
    mlsPlayoffs: nextPlayoffs,
  };
}

// ─── Playable Domestic Knockout Cups (Hazfi Cup, U.S. Open Cup, FA Cup, etc.) ─

export const DOMESTIC_CUP_META: Record<LeagueId, { nameEn: string; nameFa: string }> = {
  'premier-league': { nameEn: 'FA Cup', nameFa: 'جام حذفی انگلیس' },
  'la-liga': { nameEn: 'Copa del Rey', nameFa: 'کوپا دل ری' },
  bundesliga: { nameEn: 'DFB-Pokal', nameFa: 'جام حذفی آلمان' },
  'ligue-1': { nameEn: 'Coupe de France', nameFa: 'جام حذفی فرانسه' },
  'liga-portugal': { nameEn: 'Taça de Portugal', nameFa: 'جام حذفی پرتغال' },
  'super-lig': { nameEn: 'Turkish Cup', nameFa: 'جام حذفی ترکیه' },
  'persian-gulf-pro-league': { nameEn: 'Hazfi Cup', nameFa: 'جام حذفی ایران' },
  mls: { nameEn: 'U.S. Open Cup', nameFa: 'جام حذفی آمریکا (US Open Cup)' },
};

export function createDomesticCupForLeague(
  leagueId: LeagueId,
  clubs: Record<string, Club>,
  season: number,
  userClubId?: string,
  rng: () => number = Math.random
): DomesticCupEdition {
  const meta = DOMESTIC_CUP_META[leagueId];
  const leagueClubs = getClubsForLeague(clubs, leagueId);
  // Pick 8 clubs (guaranteeing userClubId is included if in this league)
  let pool = [...leagueClubs];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const selected: Club[] = [];
  if (userClubId && clubs[userClubId]?.leagueId === leagueId) {
    selected.push(clubs[userClubId]);
  }
  for (const c of pool) {
    if (selected.length >= 8) break;
    if (!selected.some((s) => s.id === c.id)) selected.push(c);
  }

  const qfMatches: DomesticCupMatch[] = [];
  for (let i = 0; i < 4 && i * 2 + 1 < selected.length; i++) {
    const home = selected[i * 2];
    const away = selected[i * 2 + 1];
    qfMatches.push({
      id: `cup-${leagueId}-s${season}-qf${i + 1}`,
      leagueId,
      cupNameEn: meta.nameEn,
      cupNameFa: meta.nameFa,
      season,
      stage: 'quarter-finals',
      scheduledMatchday: 6,
      homeClubId: home.id,
      awayClubId: away.id,
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      scorers: [],
    });
  }

  return {
    leagueId,
    cupNameEn: meta.nameEn,
    cupNameFa: meta.nameFa,
    season,
    phase: 'quarter-finals',
    matches: qfMatches,
  };
}

export function createInitialDomesticCups(
  clubs: Record<string, Club>,
  season: number,
  userClubId: string,
  rng: () => number = Math.random
): Partial<Record<LeagueId, DomesticCupEdition>> {
  const out: Partial<Record<LeagueId, DomesticCupEdition>> = {};
  (Object.keys(DOMESTIC_CUP_META) as LeagueId[]).forEach((lid) => {
    out[lid] = createDomesticCupForLeague(lid, clubs, season, userClubId, rng);
  });
  return out;
}

function simulateSingleCupMatch(
  match: DomesticCupMatch,
  clubs: Record<string, Club>,
  rng: () => number
): DomesticCupMatch {
  const home = clubs[match.homeClubId];
  const away = clubs[match.awayClubId];
  if (!home || !away) {
    return { ...match, played: true, homeGoals: 1, awayGoals: 0, winnerClubId: match.homeClubId };
  }
  const fx: Fixture = {
    id: match.id,
    matchday: match.scheduledMatchday,
    homeClubId: home.id,
    awayClubId: away.id,
    played: false,
    homeGoals: 0,
    awayGoals: 0,
    homeShots: 0,
    awayShots: 0,
    homeOnTarget: 0,
    awayOnTarget: 0,
    homePossession: 50,
    events: [],
  };
  const live = simulateFullFixture(fx, home, away, rng, { mustHaveWinner: true });
  const winnerClubId = resolveKnockoutWinnerId(home.id, away.id, live);
  return {
    ...match,
    played: true,
    homeGoals: live.homeGoals,
    awayGoals: live.awayGoals,
    homePenalties: live.homePenalties,
    awayPenalties: live.awayPenalties,
    penaltiesWinnerId: live.penaltiesWinnerId,
    winnerClubId,
    scorers: live.events
      .filter((e) => e.type === 'goal' && e.playerName && e.teamId)
      .map((e) => ({
        clubId: e.teamId!,
        playerId: e.playerId,
        playerName: e.playerName!,
        assistPlayerId: e.assistPlayerId ?? null,
        assistName: e.assistName,
        minute: e.minute,
      })),
  };
}

function advanceCupEditionStageIfReady(
  edition: DomesticCupEdition,
  clubs: Record<string, Club>
): DomesticCupEdition {
  let next = { ...edition, matches: [...edition.matches] };
  const stageDone = (st: DomesticCupStage) => {
    const list = next.matches.filter((m) => m.stage === st);
    return list.length > 0 && list.every((m) => m.played && m.winnerClubId);
  };

  if (next.phase === 'quarter-finals' && stageDone('quarter-finals')) {
    const qfs = next.matches.filter((m) => m.stage === 'quarter-finals');
    next.phase = 'semi-finals';
    next.matches.push(
      {
        id: `cup-${next.leagueId}-s${next.season}-sf1`,
        leagueId: next.leagueId,
        cupNameEn: next.cupNameEn,
        cupNameFa: next.cupNameFa,
        season: next.season,
        stage: 'semi-finals',
        scheduledMatchday: 12,
        homeClubId: qfs[0].winnerClubId!,
        awayClubId: qfs[1].winnerClubId!,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        scorers: [],
      },
      {
        id: `cup-${next.leagueId}-s${next.season}-sf2`,
        leagueId: next.leagueId,
        cupNameEn: next.cupNameEn,
        cupNameFa: next.cupNameFa,
        season: next.season,
        stage: 'semi-finals',
        scheduledMatchday: 12,
        homeClubId: qfs[2].winnerClubId!,
        awayClubId: qfs[3].winnerClubId!,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        scorers: [],
      }
    );
  }

  if (next.phase === 'semi-finals' && stageDone('semi-finals')) {
    const sfs = next.matches.filter((m) => m.stage === 'semi-finals');
    next.phase = 'final';
    next.matches.push({
      id: `cup-${next.leagueId}-s${next.season}-final`,
      leagueId: next.leagueId,
      cupNameEn: next.cupNameEn,
      cupNameFa: next.cupNameFa,
      season: next.season,
      stage: 'final',
      scheduledMatchday: 17,
      homeClubId: sfs[0].winnerClubId!,
      awayClubId: sfs[1].winnerClubId!,
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      scorers: [],
    });
  }

  if (next.phase === 'final' && stageDone('final')) {
    const fin = next.matches.find((m) => m.stage === 'final')!;
    const champId = fin.winnerClubId!;
    const runnerId = champId === fin.homeClubId ? fin.awayClubId : fin.homeClubId;
    next.phase = 'completed';
    next.championClubId = champId;
    next.championName = clubs[champId]?.name ?? champId;
    next.runnerUpName = clubs[runnerId]?.name ?? runnerId;
    next.finalScore = `${fin.homeGoals}-${fin.awayGoals}${fin.penaltiesWinnerId ? ` (${fin.homePenalties ?? 0}-${fin.awayPenalties ?? 0} pen)` : ''}`;
  }

  return next;
}

export function advanceDomesticCupsForMatchday(
  cups: Partial<Record<LeagueId, DomesticCupEdition>> | undefined,
  clubs: Record<string, Club>,
  userLeagueId: LeagueId,
  userClubId: string,
  completedMatchday: number,
  season: number,
  rng: () => number = Math.random
): Partial<Record<LeagueId, DomesticCupEdition>> {
  const baseCups: Partial<Record<LeagueId, DomesticCupEdition>> =
    cups && Object.keys(cups).length >= 8 ? { ...cups } : createInitialDomesticCups(clubs, season, userClubId, rng);

  for (const lid of Object.keys(DOMESTIC_CUP_META) as LeagueId[]) {
    let ed = baseCups[lid] ?? createDomesticCupForLeague(lid, clubs, season, userClubId, rng);
    if (ed.season !== season) {
      ed = createDomesticCupForLeague(lid, clubs, season, userClubId, rng);
    }

    ed = {
      ...ed,
      matches: ed.matches.map((m) => {
        if (m.played || m.scheduledMatchday > completedMatchday) return m;
        // User's domestic cup matches remain playable by the user unless matchday 18 just concluded and user skipped them
        const isUserMatch = lid === userLeagueId && (m.homeClubId === userClubId || m.awayClubId === userClubId);
        if (isUserMatch && completedMatchday < 18) return m;
        return simulateSingleCupMatch(m, clubs, rng);
      }),
    };
    ed = advanceCupEditionStageIfReady(ed, clubs);

    // On matchday 18, resolve any trailing non-user rounds so every AI league cup completes cleanly
    if (completedMatchday >= 18 && ed.phase !== 'completed') {
      for (let g = 0; g < 3; g++) {
        ed = {
          ...ed,
          matches: ed.matches.map((m) => {
            if (m.played) return m;
            const isUserMatch = lid === userLeagueId && (m.homeClubId === userClubId || m.awayClubId === userClubId);
            if (isUserMatch && completedMatchday < 18) return m;
            return simulateSingleCupMatch(m, clubs, rng);
          }),
        };
        ed = advanceCupEditionStageIfReady(ed, clubs);
      }
    }

    baseCups[lid] = ed;
  }

  return baseCups;
}

export function getNextPlayableUserDomesticCupMatch(
  state: CareerState
): DomesticCupMatch | null {
  const ed = state.domesticCups?.[state.leagueId];
  if (!ed || ed.phase === 'completed') return null;
  return (
    ed.matches.find(
      (m) =>
        !m.played &&
        m.scheduledMatchday <= state.matchday &&
        (m.homeClubId === state.userClubId || m.awayClubId === state.userClubId)
    ) ?? null
  );
}

export function applyUserDomesticCupMatchResult(
  state: CareerState,
  matchId: string,
  live: LiveMatchState,
  rng: () => number = Math.random
): CareerState {
  const ed = state.domesticCups?.[state.leagueId];
  if (!ed) return state;
  const target = ed.matches.find((m) => m.id === matchId);
  if (!target || target.played) return state;

  const winnerClubId = resolveKnockoutWinnerId(target.homeClubId, target.awayClubId, live);
  const updatedMatch: DomesticCupMatch = {
    ...target,
    played: true,
    homeGoals: live.homeGoals,
    awayGoals: live.awayGoals,
    homePenalties: live.homePenalties,
    awayPenalties: live.awayPenalties,
    penaltiesWinnerId: live.penaltiesWinnerId,
    winnerClubId,
    scorers: live.events
      .filter((e) => e.type === 'goal' && e.playerName && e.teamId)
      .map((e) => ({
        clubId: e.teamId!,
        playerId: e.playerId,
        playerName: e.playerName!,
        assistPlayerId: e.assistPlayerId ?? null,
        assistName: e.assistName,
        minute: e.minute,
      })),
  };

  let nextClubs = applyCupMatchGoalAndAssistStats(state.clubs, live);
  let nextEd: DomesticCupEdition = {
    ...ed,
    matches: ed.matches.map((m) => (m.id === matchId ? updatedMatch : m)),
  };
  nextEd = advanceCupEditionStageIfReady(nextEd, nextClubs);
  // Also simulate any AI matches already scheduled on/before current matchday for next stage if ready
  nextEd = {
    ...nextEd,
    matches: nextEd.matches.map((m) => {
      if (m.played || m.scheduledMatchday > state.matchday) return m;
      if (m.homeClubId === state.userClubId || m.awayClubId === state.userClubId) return m;
      return simulateSingleCupMatch(m, nextClubs, rng);
    }),
  };
  nextEd = advanceCupEditionStageIfReady(nextEd, nextClubs);

  const nextFinances: FinanceRecord[] = [...state.finances];
  let trophiesWon = state.trophiesWon;

  const userWonFinal = nextEd.phase === 'completed' && nextEd.championClubId === state.userClubId;
  if (userWonFinal) {
    trophiesWon += 1;
    const prize = state.leagueId === 'persian-gulf-pro-league' ? 3_500_000 : 5_500_000;
    const userClub = nextClubs[state.userClubId];
    if (userClub) {
      nextClubs = {
        ...nextClubs,
        [userClub.id]: { ...userClub, budget: userClub.budget + prize },
      };
      nextFinances.unshift({
        id: `fin-cup-${Date.now()}`,
        matchday: Math.min(18, state.matchday),
        season: state.season,
        category: 'Prize Money',
        description: `${nextEd.cupNameEn} Champion Prize`,
        amount: prize,
      });
    }
  }

  return {
    ...state,
    clubs: nextClubs,
    finances: nextFinances,
    trophiesWon,
    domesticCups: {
      ...(state.domesticCups ?? {}),
      [state.leagueId]: nextEd,
    },
  };
}

export function ensureAbroadPlayersPresent(players?: Player[]): Player[] {
  return (players ?? []).map((p) => ({
    ...p,
    nationality: p.nationality || 'IRN',
    representedNation: p.representedNation ?? p.nationality ?? 'IRN',
  }));
}

export function ensureAllMlsClubsHaveConferencesAndDps(clubs: Record<string, Club>): Record<string, Club> {
  const out = { ...clubs };
  for (const club of Object.values(out)) {
    if (club.leagueId !== 'mls') continue;
    const conference = getClubConference(club);
    const dps = getClubDesignatedPlayerIds(club);
    if (club.conference !== conference || !club.mlsDesignatedPlayerIds) {
      out[club.id] = {
        ...club,
        conference,
        mlsDesignatedPlayerIds: dps,
        squad: autoPickLineup(club.squad, club.formation),
      };
    }
  }
  return out;
}
