import {
  createInitialClubManagement,
  estimateMatchdayTicketForecast,
  getWeeklyCommercialBreakdown,
} from './clubOps';
import { buildAllClubs, calculatePlayerValue, calculatePlayerWage, getClubsForLeague, getLeagueDef } from './data';
import { autoPickLineup } from './formations';
import { assignAvailableShirtNumber, buildInitialHallOfFameAndRetired } from './hallOfFame';
import { getPlayerMonths, MATCHDAY_MONTHS_STEP, OFFSEASON_MONTHS_STEP } from './harmony';
import { simulateFullFixture } from './matchSim';
import {
  ensurePlayerCareerProfile,
  processEndOfSeasonRetirements,
  processMidSeasonRetirementCheck,
} from './retirement';
import { generateDoubleRoundRobin } from './schedule';
import { createStarterSponsorContract } from './sponsors';
import type {
  CareerState,
  Club,
  FinanceRecord,
  Fixture,
  LeagueId,
  LiveMatchState,
  Player,
  SeasonHistoryEntry,
  StandingsRow,
  TransferTarget,
} from './types';

const FREE_AGENT_NAMES: {
  name: string;
  nat: string;
  pos: 'GK' | 'DEF' | 'MID' | 'FWD';
  role: string;
  age: number;
  baseOvr: number;
}[] = [
  { name: 'Thiago Mendes', nat: 'BRA', pos: 'MID', role: 'CDM', age: 32, baseOvr: 75 },
  { name: 'Kepa Arrizabalaga', nat: 'ESP', pos: 'GK', role: 'GK', age: 30, baseOvr: 79 },
  { name: 'Memphis Depay', nat: 'NED', pos: 'FWD', role: 'ST', age: 31, baseOvr: 80 },
  { name: 'Takehiro Tomiyasu', nat: 'JPN', pos: 'DEF', role: 'CB', age: 26, baseOvr: 80 },
  { name: 'Ivan Toney', nat: 'ENG', pos: 'FWD', role: 'ST', age: 28, baseOvr: 81 },
  { name: 'Wilfried Zaha', nat: 'CIV', pos: 'FWD', role: 'LW', age: 32, baseOvr: 78 },
  { name: 'Sergej Milinković-Savić', nat: 'SRB', pos: 'MID', role: 'CM', age: 30, baseOvr: 83 },
  { name: 'Rúben Neves', nat: 'POR', pos: 'MID', role: 'CDM', age: 27, baseOvr: 82 },
  { name: 'Aymeric Laporte', nat: 'ESP', pos: 'DEF', role: 'CB', age: 30, baseOvr: 83 },
  { name: 'Moussa Diaby', nat: 'FRA', pos: 'FWD', role: 'RW', age: 25, baseOvr: 82 },
  { name: 'Theo Hernández', nat: 'FRA', pos: 'DEF', role: 'LB', age: 27, baseOvr: 86 },
  { name: 'Rafael Leão', nat: 'POR', pos: 'FWD', role: 'LW', age: 25, baseOvr: 86 },
  { name: 'Lautaro Martínez', nat: 'ARG', pos: 'FWD', role: 'ST', age: 27, baseOvr: 88 },
  { name: 'Nicolò Barella', nat: 'ITA', pos: 'MID', role: 'CM', age: 28, baseOvr: 86 },
  { name: 'Mike Maignan', nat: 'FRA', pos: 'GK', role: 'GK', age: 29, baseOvr: 86 },
  { name: 'Alessandro Bastoni', nat: 'ITA', pos: 'DEF', role: 'CB', age: 25, baseOvr: 86 },
  { name: 'Kieran Tierney', nat: 'SCO', pos: 'DEF', role: 'LB', age: 27, baseOvr: 77 },
  { name: 'Sander Berge', nat: 'NOR', pos: 'MID', role: 'CDM', age: 27, baseOvr: 78 },
  { name: 'Yunus Musah', nat: 'USA', pos: 'MID', role: 'CM', age: 22, baseOvr: 77 },
  { name: 'Matteo Guendouzi', nat: 'FRA', pos: 'MID', role: 'CM', age: 25, baseOvr: 80 },
  { name: 'Diogo Leite', nat: 'POR', pos: 'DEF', role: 'CB', age: 26, baseOvr: 78 },
  { name: 'Denzel Dumfries', nat: 'NED', pos: 'DEF', role: 'RB', age: 28, baseOvr: 82 },
  { name: 'Teun Koopmeiners', nat: 'NED', pos: 'MID', role: 'CAM', age: 27, baseOvr: 82 },
  { name: 'Kenan Yıldız', nat: 'TUR', pos: 'FWD', role: 'LW', age: 19, baseOvr: 80 },
  { name: 'Samuele Ricci', nat: 'ITA', pos: 'MID', role: 'CDM', age: 23, baseOvr: 79 },
  { name: 'Jonathan David', nat: 'CAN', pos: 'FWD', role: 'ST', age: 25, baseOvr: 83 },
  { name: 'Tiago Santos', nat: 'POR', pos: 'DEF', role: 'RB', age: 22, baseOvr: 77 },
  { name: 'Quinten Timber', nat: 'NED', pos: 'MID', role: 'CM', age: 23, baseOvr: 79 },
  { name: 'Cristiano Ronaldo', nat: 'POR', pos: 'FWD', role: 'ST', age: 40, baseOvr: 86 },
  { name: 'Lionel Messi', nat: 'ARG', pos: 'FWD', role: 'RW', age: 38, baseOvr: 88 },
];

export function generateWeeklyMarket(
  clubs: Record<string, Club>,
  userClubId: string,
  week: number,
  season: number,
  rng: () => number = Math.random,
  retiredPlayerNames: Set<string> = new Set()
): TransferTarget[] {
  const userClub = clubs[userClubId];
  const userOvr = userClub ? userClub.baseOvr : 78;
  const userBudget = userClub ? userClub.budget : 30_000_000;
  const otherClubs = Object.values(clubs).filter((c) => c.id !== userClubId);
  const ownedNames = new Set(userClub ? userClub.squad.map((p) => p.name) : []);

  const targets: TransferTarget[] = [];
  const usedNames = new Set<string>();

  for (let i = 0; i < 20; i++) {
    const useExternal = i % 3 === 0;
    if (useExternal) {
      const template = FREE_AGENT_NAMES[Math.floor(rng() * FREE_AGENT_NAMES.length)];
      if (
        ownedNames.has(template.name) ||
        usedNames.has(template.name) ||
        retiredPlayerNames.has(template.name)
      ) {
        continue;
      }
      if (template.baseOvr > userOvr + 6) continue;
      usedNames.add(template.name);

      const rating = Math.max(69, Math.min(90, template.baseOvr + Math.floor(rng() * 3) - 1));
      const value = calculatePlayerValue(rating, template.age);
      const askingPrice = Math.round((value * (0.95 + rng() * 0.2)) / 100_000) * 100_000;
      const sellerLabel =
        template.name === 'Cristiano Ronaldo'
          ? 'Al-Nassr'
          : template.name === 'Lionel Messi'
            ? 'Inter Miami'
            : 'International Scout Pool';

      targets.push({
        id: `mkt-s${season}-w${week}-${i}`,
        sellerClubName: sellerLabel,
        askingPrice,
        player: ensurePlayerCareerProfile({
          id: `tr-s${season}-w${week}-${i}`,
          name: template.name,
          position: template.pos,
          role: template.role,
          age: template.age,
          rating,
          value,
          wage: calculatePlayerWage(rating),
          goals: 0,
          assists: 0,
          appearances: 0,
          yellowCards: 0,
          nationality: template.nat,
          monthsAtClub: 0,
          shirtNumber: 0,
        }),
      });
    } else {
      const affordableClubs = otherClubs.filter((c) => c.baseOvr <= userOvr + 4);
      const pool = i % 2 === 0 && affordableClubs.length > 0 ? affordableClubs : otherClubs;
      const seller = pool[Math.floor(rng() * pool.length)];
      if (!seller || seller.squad.length <= 16) continue;
      const candidate = seller.squad[Math.floor(rng() * seller.squad.length)];
      if (
        !candidate ||
        ownedNames.has(candidate.name) ||
        usedNames.has(candidate.name) ||
        retiredPlayerNames.has(candidate.name) ||
        candidate.retirementStatus === 'retiring_end_of_season'
      ) {
        continue;
      }
      if (targets.length < 6 && candidate.value > userBudget * 1.15) continue;
      usedNames.add(candidate.name);

      const askingPrice =
        Math.round((candidate.value * (1.0 + rng() * 0.22)) / 100_000) * 100_000;
      targets.push({
        id: `mkt-s${season}-w${week}-${i}`,
        sellerClubName: seller.name,
        askingPrice,
        player: ensurePlayerCareerProfile({
          ...candidate,
          id: `tr-s${season}-w${week}-${i}`,
          goals: 0,
          assists: 0,
          appearances: 0,
          yellowCards: 0,
          monthsAtClub: 0,
        }),
      });
    }
  }

  return targets.sort((a, b) => b.player.rating - a.player.rating);
}

export function createNewCareer(
  leagueId: LeagueId,
  userClubId: string,
  rng: () => number = Math.random
): CareerState {
  const rawClubs = buildAllClubs();
  const clubs: Record<string, Club> = {};
  for (const [id, club] of Object.entries(rawClubs)) {
    clubs[id] = {
      ...club,
      squad: club.squad.map((p) => ensurePlayerCareerProfile(p)),
    };
  }
  const leagueClubs = getClubsForLeague(clubs, leagueId);
  const fixtures = generateDoubleRoundRobin(leagueClubs);
  const transferMarket = generateWeeklyMarket(clubs, userClubId, 1, 1, rng);
  const { hallOfFame, retiredNumbers } = buildInitialHallOfFameAndRetired(clubs);

  return {
    version: 1,
    season: 1,
    matchday: 1,
    leagueId,
    userClubId,
    clubs,
    fixtures,
    transferMarket,
    finances: [],
    history: [],
    seasonComplete: false,
    lastMatchdayResults: [],
    clubManagement: createInitialClubManagement(clubs[userClubId]),
    hallOfFame,
    retiredNumbers,
    trophiesWon: 0,
    retirementNotifications: [],
    retiredPlayers: [],
  };
}

export function computeStandings(clubs: Club[], fixtures: Fixture[]): StandingsRow[] {
  const map = new Map<string, StandingsRow>();
  for (const club of clubs) {
    map.set(club.id, {
      rank: 0,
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
    });
  }

  const playedFixtures = [...fixtures]
    .filter((f) => f.played)
    .sort((a, b) => a.matchday - b.matchday);

  for (const fx of playedFixtures) {
    const home = map.get(fx.homeClubId);
    const away = map.get(fx.awayClubId);
    if (!home || !away) continue;

    home.played++;
    away.played++;
    home.gf += fx.homeGoals;
    home.ga += fx.awayGoals;
    away.gf += fx.awayGoals;
    away.ga += fx.homeGoals;

    if (fx.homeGoals > fx.awayGoals) {
      home.won++;
      home.points += 3;
      home.form.push('W');
      away.lost++;
      away.form.push('L');
    } else if (fx.homeGoals < fx.awayGoals) {
      away.won++;
      away.points += 3;
      away.form.push('W');
      home.lost++;
      home.form.push('L');
    } else {
      home.drawn++;
      away.drawn++;
      home.points += 1;
      away.points += 1;
      home.form.push('D');
      away.form.push('D');
    }
  }

  const rows = Array.from(map.values()).map((r) => ({
    ...r,
    gd: r.gf - r.ga,
    form: r.form.slice(-5),
  }));

  rows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.gd !== a.gd) return b.gd - a.gd;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return a.clubName.localeCompare(b.clubName);
  });

  rows.forEach((r, idx) => {
    r.rank = idx + 1;
  });

  return rows;
}

export interface TopScorerEntry {
  player: Player;
  clubId: string;
  clubName: string;
  shortName: string;
  primaryColor: string;
}

export function computeTopScorers(clubs: Club[], limit = 15): TopScorerEntry[] {
  const entries: TopScorerEntry[] = [];
  for (const club of clubs) {
    for (const player of club.squad) {
      entries.push({
        player,
        clubId: club.id,
        clubName: club.name,
        shortName: club.shortName,
        primaryColor: club.primaryColor,
      });
    }
  }
  entries.sort((a, b) => {
    if (b.player.goals !== a.player.goals) return b.player.goals - a.player.goals;
    if (b.player.assists !== a.player.assists) return b.player.assists - a.player.assists;
    return b.player.rating - a.player.rating;
  });
  return entries.slice(0, limit);
}

function applyMatchResultToClubs(
  clubs: Record<string, Club>,
  result: LiveMatchState
): Record<string, Club> {
  const nextClubs = { ...clubs };
  const updateClubStats = (clubId: string) => {
    const club = nextClubs[clubId];
    if (!club) return;
    const starterIds = new Set(club.squad.slice(0, 11).map((p) => p.id));
    const goalsMap = new Map<string, number>();
    const assistsMap = new Map<string, number>();
    const cardsMap = new Map<string, number>();

    for (const g of result.goalScorerIds) {
      if (g.teamId === clubId) {
        goalsMap.set(g.playerId, (goalsMap.get(g.playerId) ?? 0) + 1);
        if (g.assistId) {
          assistsMap.set(g.assistId, (assistsMap.get(g.assistId) ?? 0) + 1);
        }
      }
    }
    for (const pid of result.yellowCardIds) {
      cardsMap.set(pid, (cardsMap.get(pid) ?? 0) + 1);
    }

    nextClubs[clubId] = {
      ...club,
      squad: club.squad.map((p) => ({
        ...p,
        appearances: starterIds.has(p.id) ? p.appearances + 1 : p.appearances,
        goals: p.goals + (goalsMap.get(p.id) ?? 0),
        assists: p.assists + (assistsMap.get(p.id) ?? 0),
        yellowCards: p.yellowCards + (cardsMap.get(p.id) ?? 0),
        monthsAtClub: Number((getPlayerMonths(p) + MATCHDAY_MONTHS_STEP).toFixed(1)),
      })),
    };
  };

  updateClubStats(result.homeClubId);
  updateClubStats(result.awayClubId);
  return nextClubs;
}

export function commitMatchday(
  state: CareerState,
  userLiveResult: LiveMatchState,
  rng: () => number = Math.random
): CareerState {
  const md = state.matchday;
  let nextClubs = { ...state.clubs };
  const completedIds: string[] = [];

  const nextFixtures = state.fixtures.map((fx) => {
    if (fx.matchday !== md) return fx;
    completedIds.push(fx.id);

    if (fx.id === userLiveResult.fixtureId) {
      nextClubs = applyMatchResultToClubs(nextClubs, userLiveResult);
      return {
        ...fx,
        played: true,
        homeGoals: userLiveResult.homeGoals,
        awayGoals: userLiveResult.awayGoals,
        homeShots: userLiveResult.homeShots,
        awayShots: userLiveResult.awayShots,
        homeOnTarget: userLiveResult.homeOnTarget,
        awayOnTarget: userLiveResult.awayOnTarget,
        homePossession: userLiveResult.homePossession,
        events: userLiveResult.events,
      };
    }

    const homeClub = nextClubs[fx.homeClubId];
    const awayClub = nextClubs[fx.awayClubId];
    const simResult = simulateFullFixture(fx, homeClub, awayClub, rng);
    nextClubs = applyMatchResultToClubs(nextClubs, simResult);
    return {
      ...fx,
      played: true,
      homeGoals: simResult.homeGoals,
      awayGoals: simResult.awayGoals,
      homeShots: simResult.homeShots,
      awayShots: simResult.awayShots,
      homeOnTarget: simResult.homeOnTarget,
      awayOnTarget: simResult.awayOnTarget,
      homePossession: simResult.homePossession,
      events: simResult.events,
    };
  });

  // Process weekly finances for user club
  const userClub = nextClubs[state.userClubId];
  const leagueDef = getLeagueDef(state.leagueId);
  const leagueClubs = getClubsForLeague(nextClubs, state.leagueId);
  const preRoundStandings = computeStandings(leagueClubs, state.fixtures);
  const wasHome = userLiveResult.homeClubId === state.userClubId;
  const oppClub = nextClubs[wasHome ? userLiveResult.awayClubId : userLiveResult.homeClubId] ?? null;
  const userGoals = wasHome ? userLiveResult.homeGoals : userLiveResult.awayGoals;
  const oppGoals = wasHome ? userLiveResult.awayGoals : userLiveResult.homeGoals;
  const won = userGoals > oppGoals;
  const drew = userGoals === oppGoals;

  const mgmt = state.clubManagement ?? createInitialClubManagement(userClub);
  const gateForecast = wasHome
    ? estimateMatchdayTicketForecast(userClub, mgmt, preRoundStandings, oppClub)
    : null;
  const gateIncome = gateForecast ? gateForecast.projectedGateIncome : 0;

  const tvAndResultBonus = Math.round(
    leagueDef.tvPerMatch * (won ? 1.35 : drew ? 1.05 : 0.85)
  );
  const totalMatchRevenue = gateIncome + tvAndResultBonus;

  const commercial = getWeeklyCommercialBreakdown(userClub, mgmt, won);
  const commercialRevenue = commercial.totalWithWin;
  const weeklyWages = userClub.squad.reduce((sum, p) => sum + p.wage, 0);

  const newBalance = userClub.budget + totalMatchRevenue + commercialRevenue - weeklyWages;
  nextClubs[state.userClubId] = {
    ...userClub,
    budget: newBalance,
  };

  const financeEntries: FinanceRecord[] = [
    {
      id: `fin-s${state.season}-md${md}-rev`,
      matchday: md,
      season: state.season,
      category: 'Matchday Revenue',
      description: wasHome && gateForecast
        ? `MD${md} gate (${gateForecast.projectedAttendance.toLocaleString()} fans) & TV (${
            won ? 'Win' : drew ? 'Draw' : 'Loss'
          })`
        : `MD${md} away broadcast share (${won ? 'Win' : drew ? 'Draw' : 'Loss'})`,
      amount: totalMatchRevenue,
    },
    {
      id: `fin-s${state.season}-md${md}-com`,
      matchday: md,
      season: state.season,
      category: 'Commercial & Sponsors',
      description: `MD${md} sponsor, merch & hospitality${won ? ' (incl. win bonus)' : ''}`,
      amount: commercialRevenue,
    },
    {
      id: `fin-s${state.season}-md${md}-wage`,
      matchday: md,
      season: state.season,
      category: 'Wages',
      description: `Matchday ${md} squad weekly payroll (${userClub.squad.length} players)`,
      amount: -weeklyWages,
    },
  ];

  const maxMatchday = Math.max(...state.fixtures.map((f) => f.matchday));
  const seasonComplete = md >= maxMatchday;
  const nextMatchday = md + 1;

  // Periodic mid-season & late-season retirement consideration / announcements
  const leagueClubIds = new Set(leagueClubs.map((c) => c.id));
  const retirementCheck = processMidSeasonRetirementCheck(
    nextClubs,
    state.userClubId,
    leagueClubIds,
    state.retirementNotifications ?? [],
    state.season,
    md,
    rng
  );
  nextClubs = retirementCheck.clubs;

  const retiredNames = new Set((state.retiredPlayers ?? []).map((r) => r.playerName));
  const nextMarket = seasonComplete
    ? state.transferMarket
    : generateWeeklyMarket(
        nextClubs,
        state.userClubId,
        nextMatchday,
        state.season,
        rng,
        retiredNames
      );

  return {
    ...state,
    matchday: nextMatchday,
    clubs: nextClubs,
    fixtures: nextFixtures,
    transferMarket: nextMarket,
    finances: [...financeEntries, ...state.finances],
    seasonComplete,
    lastMatchdayResults: completedIds,
    retirementNotifications: retirementCheck.notifications,
  };
}

export function buyMarketPlayer(
  state: CareerState,
  targetId: string
): { state: CareerState; error?: string } {
  const target = state.transferMarket.find((t) => t.id === targetId);
  if (!target) return { state, error: 'Player is no longer available.' };

  const userClub = state.clubs[state.userClubId];
  if (userClub.budget < target.askingPrice) {
    return { state, error: 'Insufficient transfer budget for this signing.' };
  }
  if (userClub.squad.length >= 28) {
    return { state, error: 'Squad limit reached (28 players max). Sell a player first.' };
  }

  const usedNumbers = userClub.squad.map((p) => p.shirtNumber);
  const retired = state.retiredNumbers?.[userClub.id] ?? [];
  const assignedNumber = assignAvailableShirtNumber(
    usedNumbers,
    retired,
    target.player.position
  );

  const newPlayer: Player = {
    ...target.player,
    id: `${userClub.id}-signed-${state.season}-${state.matchday}-${Math.random()
      .toString(36)
      .slice(2, 6)}`,
    monthsAtClub: 0,
    shirtNumber: assignedNumber,
  };

  const updatedSquad = [...userClub.squad, newPlayer];
  const nextClub: Club = {
    ...userClub,
    budget: userClub.budget - target.askingPrice,
    squad: updatedSquad,
  };

  const financeRecord: FinanceRecord = {
    id: `fin-buy-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    matchday: state.matchday,
    season: state.season,
    category: 'Transfer In',
    description: `Signed ${newPlayer.name} (${newPlayer.rating} ${newPlayer.position}) from ${target.sellerClubName}`,
    amount: -target.askingPrice,
  };

  return {
    state: {
      ...state,
      clubs: { ...state.clubs, [userClub.id]: nextClub },
      transferMarket: state.transferMarket.filter((t) => t.id !== targetId),
      finances: [financeRecord, ...state.finances],
    },
  };
}

export function sellSquadPlayer(
  state: CareerState,
  playerId: string
): { state: CareerState; error?: string } {
  const userClub = state.clubs[state.userClubId];
  if (userClub.squad.length <= 16) {
    return { state, error: 'Minimum squad size is 16 players.' };
  }
  const idx = userClub.squad.findIndex((p) => p.id === playerId);
  if (idx === -1) return { state, error: 'Player not found.' };

  const player = userClub.squad[idx];
  const saleFee = Math.round((player.value * 0.92) / 100_000) * 100_000;
  const remaining = userClub.squad.filter((p) => p.id !== playerId);

  // If a starter (0..10) was sold, re-pick optimal XI for current formation
  const nextSquad = idx < 11 ? autoPickLineup(remaining, userClub.formation) : remaining;

  const nextClub: Club = {
    ...userClub,
    budget: userClub.budget + saleFee,
    squad: nextSquad,
  };

  const financeRecord: FinanceRecord = {
    id: `fin-sell-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    matchday: state.matchday,
    season: state.season,
    category: 'Transfer Out',
    description: `Sold ${player.name} (${player.rating} ${player.position})`,
    amount: saleFee,
  };

  return {
    state: {
      ...state,
      clubs: { ...state.clubs, [userClub.id]: nextClub },
      finances: [financeRecord, ...state.finances],
    },
  };
}

export function evaluateBoardVerdict(
  club: Club,
  finalRank: number
): {
  verdict: 'PASSED' | 'WARNING' | 'SACKED';
  summary: string;
  prizeMoney: number;
} {
  const target = club.objective.targetMaxRank;
  const leagueDef = getLeagueDef(club.leagueId);
  const rankFactor = Math.max(0.25, (11 - finalRank) / 10);
  const basePrize = Math.round((leagueDef.championPrize * rankFactor) / 100_000) * 100_000;

  if (finalRank <= target) {
    return {
      verdict: 'PASSED',
      summary:
        finalRank === 1
          ? `Champions! The board is thrilled with winning the league and awards a full objective bonus.`
          : `Objective met (${finalRank}${getOrdinal(finalRank)} place vs target Top ${target}). The board backs your project.`,
      prizeMoney: basePrize + club.objective.prizeBonus,
    };
  }
  if (finalRank <= target + 2) {
    return {
      verdict: 'WARNING',
      summary: `Finished ${finalRank}${getOrdinal(finalRank)} (target: ${club.objective.label}). The board expects stronger results next season.`,
      prizeMoney: basePrize,
    };
  }
  return {
    verdict: 'SACKED',
    summary: `Finished ${finalRank}${getOrdinal(finalRank)}, well short of ${club.objective.label}. The board has issued a final notice unless you turn things around immediately.`,
    prizeMoney: Math.round(basePrize * 0.7),
  };
}

export function getOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return 'th';
  switch (n % 10) {
    case 1:
      return 'st';
    case 2:
      return 'nd';
    case 3:
      return 'rd';
    default:
      return 'th';
  }
}

export function advanceToNewSeason(
  state: CareerState,
  rng: () => number = Math.random
): CareerState {
  const leagueDef = getLeagueDef(state.leagueId);
  const leagueClubs = getClubsForLeague(state.clubs, state.leagueId);
  const standings = computeStandings(leagueClubs, state.fixtures);
  const userRow = standings.find((r) => r.clubId === state.userClubId) ?? standings[0];
  const champion = standings[0];
  const scorers = computeTopScorers(leagueClubs, 1);
  const topScorer = scorers[0];
  const userClub = state.clubs[state.userClubId];
  const boardEval = evaluateBoardVerdict(userClub, userRow.rank);

  const historyEntry: SeasonHistoryEntry = {
    season: state.season,
    leagueName: leagueDef.name,
    clubName: userClub.name,
    finalRank: userRow.rank,
    points: userRow.points,
    won: userRow.won,
    drawn: userRow.drawn,
    lost: userRow.lost,
    championName: champion.clubName,
    topScorerName: topScorer ? topScorer.player.name : 'N/A',
    topScorerGoals: topScorer ? topScorer.player.goals : 0,
    verdict: boardEval.verdict,
  };

  const mgmt = state.clubManagement ?? createInitialClubManagement(userClub);
  const activeSponsor = mgmt.activeSponsor ?? createStarterSponsorContract(userClub);
  const sponsorMet = userRow.rank <= activeSponsor.targetMaxRank && activeSponsor.seasonsRemaining > 0;
  const sponsorBonus = sponsorMet ? activeSponsor.objectiveBonus : 0;
  const wonTitle = userRow.rank === 1 ? 1 : 0;

  // Process end-of-season retirements, career stats preservation, and Hall of Fame inductions
  const retirementOutcome = processEndOfSeasonRetirements(state, champion.clubId, rng);

  // Age surviving players across all clubs (+1 year, realistic longevity-aware development/decline, reset season stats)
  const agedClubs: Record<string, Club> = {};
  for (const [id, club] of Object.entries(retirementOutcome.clubs)) {
    const updatedSquad = club.squad.map((rawPlayer) => {
      const p = ensurePlayerCareerProfile(rawPlayer);
      const nextAge = p.age + 1;
      const fitness = p.fitness ?? 75;
      const isHighLongevity = fitness >= 86 && p.personality === 'driven';
      let delta = 0;
      if (nextAge <= 21) {
        delta = rng() < 0.75 ? (rng() < 0.35 ? 2 : 1) : 0;
      } else if (nextAge <= 25) {
        delta = rng() < 0.48 ? 1 : 0;
      } else if (nextAge <= 29) {
        delta = rng() < 0.18 ? 1 : rng() < 0.12 ? -1 : 0;
      } else if (nextAge <= 33) {
        delta = rng() < (isHighLongevity ? 0.2 : 0.45) ? -1 : 0;
      } else if (isHighLongevity) {
        // Elite fitness/ambition veterans (e.g., Ronaldo/Messi archetype) decline much more gracefully
        delta = rng() < 0.55 ? -1 : 0;
      } else {
        delta = rng() < (fitness < 62 ? 0.75 : 0.55) ? -2 : -1;
      }

      const nextRating = Math.max(60, Math.min(94, p.rating + delta));
      const fitnessDrop = nextAge >= 35 ? (isHighLongevity ? 1 : rng() < 0.6 ? 4 : 2) : nextAge >= 32 ? 2 : 0;
      const nextFitness = Math.max(30, Math.min(98, fitness - fitnessDrop));
      const nextMotivation =
        p.retirementStatus === 'one_more_season'
          ? Math.max(40, Math.min(96, (p.motivation ?? 75) + 4))
          : Math.max(32, Math.min(98, (p.motivation ?? 75) - (nextAge >= 36 ? 3 : 1)));

      return {
        ...p,
        age: nextAge,
        rating: nextRating,
        peakRating: Math.max(p.peakRating ?? p.rating, nextRating),
        fitness: nextFitness,
        motivation: nextMotivation,
        value: calculatePlayerValue(nextRating, nextAge),
        wage: calculatePlayerWage(nextRating),
        goals: 0,
        assists: 0,
        appearances: 0,
        yellowCards: 0,
        monthsAtClub: Number((getPlayerMonths(p) + OFFSEASON_MONTHS_STEP).toFixed(1)),
      };
    });

    const newBudget =
      id === state.userClubId
        ? club.budget + boardEval.prizeMoney + sponsorBonus
        : club.budget;
    agedClubs[id] = {
      ...club,
      budget: newBudget,
      squad: autoPickLineup(updatedSquad, club.formation),
    };
  }

  const nextSeason = state.season + 1;
  const nextLeagueClubs = getClubsForLeague(agedClubs, state.leagueId);
  const nextFixtures = generateDoubleRoundRobin(nextLeagueClubs);
  const retiredNames = new Set(retirementOutcome.retiredPlayers.map((r) => r.playerName));
  const nextMarket = generateWeeklyMarket(
    agedClubs,
    state.userClubId,
    1,
    nextSeason,
    rng,
    retiredNames
  );

  const newFinances: FinanceRecord[] = [
    {
      id: `fin-prize-s${state.season}`,
      matchday: 1,
      season: nextSeason,
      category: 'Prize Money',
      description: `Season ${state.season} finish (${userRow.rank}${getOrdinal(userRow.rank)}) prize & board allocation`,
      amount: boardEval.prizeMoney,
    },
  ];
  if (sponsorBonus > 0) {
    newFinances.unshift({
      id: `fin-sp-obj-s${state.season}`,
      matchday: 1,
      season: nextSeason,
      category: 'Commercial & Sponsors',
      description: `${activeSponsor.brandName} objective bonus (${activeSponsor.objectiveLabel} met)`,
      amount: sponsorBonus,
    });
  }

  const nextSponsorRemaining = Math.max(0, activeSponsor.seasonsRemaining - 1);

  return {
    ...state,
    season: nextSeason,
    matchday: 1,
    clubs: agedClubs,
    fixtures: nextFixtures,
    transferMarket: nextMarket,
    finances: [...newFinances, ...state.finances],
    history: [historyEntry, ...state.history],
    seasonComplete: false,
    lastMatchdayResults: [],
    hallOfFame: retirementOutcome.hallOfFame,
    retiredPlayers: retirementOutcome.retiredPlayers,
    retirementNotifications: retirementOutcome.notifications,
    trophiesWon: (state.trophiesWon ?? 0) + wonTitle,
    clubManagement: {
      ...mgmt,
      lastEventMatchday: 0,
      activeSponsor: {
        ...activeSponsor,
        seasonsRemaining: nextSponsorRemaining,
      },
    },
  };
}

export function formatMoney(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    return `${sign}€${(abs / 1_000_000).toFixed(1)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}€${Math.round(abs / 1_000)}K`;
  }
  return `${sign}€${abs}`;
}
