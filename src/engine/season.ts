import {
  buildInitialClubReputations,
  calculateClubValuation,
  calculateFinancialStability,
  createInitialClubReputation,
  updateReputationAfterMatch,
  updateReputationsAtSeasonEnd,
} from './clubGrowth';
import {
  buildInitialClubHistories,
  recordSeasonEndClubHistories,
  updateClubHistoriesAfterMatchday,
} from './clubHistory';
import {
  createInitialClubManagement,
  estimateMatchdayTicketForecast,
  getWeeklyCommercialBreakdown,
} from './clubOps';
import { buildAllClubs, buildInitialAbroadPlayers, calculatePlayerValue, calculatePlayerWage, getClubsForLeague, getLeagueDef, LEAGUES } from './data';
import {
  applyFanActionReaction,
  buildInitialFanStates,
  buildInitialRivalries,
  createInitialFanState,
  findRivalry,
  updateFanStateAfterMatch,
  updateRivalriesAfterMatch,
} from './fansAndRivals';
import { autoPickLineup, recommendBestFormationForSquad } from './formations';
import { assignAvailableShirtNumber, buildInitialHallOfFameAndRetired } from './hallOfFame';
import { getPlayerMonths, MATCHDAY_MONTHS_STEP, OFFSEASON_MONTHS_STEP } from './harmony';
import {
  applyDepartureMoraleImpact,
  applyPostMatchdayConditionUpdate,
  buildDressingRoom,
  ensurePlayerCondition,
  updateSquadMoraleAfterMatch,
} from './injuriesAndMorale';
import { advanceRelationshipsAfterMatch } from './relationshipsEngine';
import { simulateFullFixture } from './matchSim';
import {
  advanceDomesticCupsForMatchday,
  applyUserDomesticCupMatchResult,
  applyUserMlsPlayoffMatchResult,
  checkMlsIncomingSigningCompliance,
  createInitialDomesticCups,
  createMlsPlayoffsBracket,
  ensureAllMlsClubsHaveConferencesAndDps,
  getNextPlayableMlsPlayoffMatch,
} from './mlsAndCups';
import {
  advanceAiNationalMatchesForMatchday,
  buildSeasonalNationalTournaments,
  commitNationalTeamMatch,
  createInitialNationalTeamState,
  generateNationalTeamJobOffers,
} from './nationalTeamEngine';
import {
  ensurePlayerCareerProfile,
  processEndOfSeasonRetirements,
  processMidSeasonRetirementCheck,
} from './retirement';
import { generateDoubleRoundRobin } from './schedule';
import { createStarterSponsorContract } from './sponsors';
import {
  accrueManagerSalaryToPersonalBalance,
  applyOwnerControlsMatchdayEffects,
  createInitialStockMarket,
  ensureStockMarketState,
  recalculateStockMarketPrices,
} from './stockMarketEngine';
import { createDefaultClubTactics, ensureClubTactics } from './tacticsEngine';
import { processMatchdayTransferRequestsAndOffers } from './transferRequests';
import {
  enrichTransferTarget,
  processMatchdayLoanChecks,
  resolveLoansAtSeasonEnd,
  simulateAiTransferActivity,
  updateSquadTransferRequests,
} from './transfersEngine';
import {
  computeGlobalRankings,
  createInitialGlobalAwardsState,
  ensurePlayerAchievements,
  runAnnualAwardsCeremony,
} from './awardsEngine';
import {
  advanceInternationalCompetitionsForMatchday,
  applyUserInternationalMatchResult,
  buildInternationalMatchSimContext,
  createInitialInternationalCompetitions,
  getNextPlayableUserInternationalMatch,
  startNextSeasonInternationalCompetitions,
} from './internationalCompetitions';
import {
  createDefaultManagerProfile,
  ensureManagerContract,
  ensureManagerProfile,
  generateManagerJobOffers,
  recordManagerMatchResult,
  recordManagerSeasonSummary,
  simulateAiManagerMovements,
  type ManagerProfileInput,
} from './managerEngine';
import { ensurePlayerNationalityProfile, simulateInternationalWindow } from './nationality';
import {
  advanceYouthAcademySeason,
  createInitialYouthAcademy,
  simulateYouthMatchday,
} from './youthAcademy';
import type {
  CareerState,
  Club,
  FinanceRecord,
  Fixture,
  GameNotification,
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
  const ownedNames = new Set(userClub ? userClub.squad.map((p) => p.name.trim().toLowerCase()) : []);
  const allClubNames = new Set<string>();
  for (const c of Object.values(clubs)) {
    for (const p of c.squad) {
      allClubNames.add(p.name.trim().toLowerCase());
    }
  }

  const targets: TransferTarget[] = [];
  const usedNames = new Set<string>();

  for (let i = 0; i < 20; i++) {
    const useExternal = i % 3 === 0;
    if (useExternal) {
      const template = FREE_AGENT_NAMES[Math.floor(rng() * FREE_AGENT_NAMES.length)];
      const normName = template.name.trim().toLowerCase();
      if (
        ownedNames.has(normName) ||
        allClubNames.has(normName) ||
        usedNames.has(normName) ||
        retiredPlayerNames.has(template.name)
      ) {
        continue;
      }
      if (template.baseOvr > userOvr + 6) continue;
      usedNames.add(normName);

      const rating = Math.max(69, Math.min(90, template.baseOvr + Math.floor(rng() * 3) - 1));
      const value = calculatePlayerValue(rating, template.age);
      const askingPrice = Math.round((value * (0.95 + rng() * 0.2)) / 100_000) * 100_000;
      const sellerLabel =
        template.name === 'Cristiano Ronaldo'
          ? 'Al-Nassr'
          : template.name === 'Lionel Messi'
            ? 'Inter Miami'
            : 'International Scout Pool';

      const baseTarget: TransferTarget = {
        id: `mkt-s${season}-w${week}-${i}`,
        sellerClubName: sellerLabel,
        askingPrice,
        player: ensurePlayerNationalityProfile(
          ensurePlayerCondition(
            ensurePlayerCareerProfile({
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
            })
          )
        ),
      };
      targets.push(enrichTransferTarget(baseTarget, clubs, 76, rng));
    } else {
      const affordableClubs = otherClubs.filter((c) => c.baseOvr <= userOvr + 4);
      const pool = i % 2 === 0 && affordableClubs.length > 0 ? affordableClubs : otherClubs;
      const seller = pool[Math.floor(rng() * pool.length)];
      if (!seller || seller.squad.length <= 16) continue;
      const candidate = seller.squad[Math.floor(rng() * seller.squad.length)];
      const candNorm = candidate ? candidate.name.trim().toLowerCase() : '';
      if (
        !candidate ||
        ownedNames.has(candNorm) ||
        usedNames.has(candNorm) ||
        retiredPlayerNames.has(candidate.name) ||
        candidate.retirementStatus === 'retiring_end_of_season'
      ) {
        continue;
      }
      if (targets.length < 6 && candidate.value > userBudget * 1.15) continue;
      usedNames.add(candNorm);

      const askingPrice =
        Math.round((candidate.value * (1.0 + rng() * 0.22)) / 100_000) * 100_000;
      const baseTarget: TransferTarget = {
        id: `mkt-s${season}-w${week}-${i}`,
        sellerClubId: seller.id,
        sellerClubName: seller.name,
        askingPrice,
        player: ensurePlayerNationalityProfile(
          ensurePlayerCondition(
            ensurePlayerCareerProfile({
              ...candidate,
              goals: 0,
              assists: 0,
              appearances: 0,
              yellowCards: 0,
              monthsAtClub: 0,
            })
          )
        ),
      };
      targets.push(enrichTransferTarget(baseTarget, clubs, seller.baseOvr, rng));
    }
  }

  return targets.sort((a, b) => b.player.rating - a.player.rating);
}

export function createNewCareer(
  leagueId: LeagueId,
  userClubId: string,
  rng: () => number = Math.random,
  managerInput?: Partial<ManagerProfileInput>
): CareerState {
  const rawClubs = buildAllClubs();
  const clubs: Record<string, Club> = {};
  for (const [id, club] of Object.entries(rawClubs)) {
    const initializedClub: Club = {
      ...club,
      squad: club.squad.map((p, idx) => {
        const prepped = ensurePlayerNationalityProfile(
          ensurePlayerCondition(ensurePlayerCareerProfile(p))
        );
        let initialAvail = prepped.availabilityStatus;
        if (!initialAvail) {
          if (idx >= 18 && prepped.age <= 23) {
            initialAvail = 'available-loan';
          } else if (idx === 20) {
            initialAvail = 'available-transfer';
          } else {
            initialAvail = 'not-for-sale';
          }
        }
        return {
          ...prepped,
          availabilityStatus: initialAvail,
          achievements: ensurePlayerAchievements(prepped),
        };
      }),
    };
    initializedClub.tactics = createDefaultClubTactics(initializedClub);
    clubs[id] = initializedClub;
  }

  const leagueFixtures: Partial<Record<LeagueId, Fixture[]>> = {};
  for (const l of LEAGUES) {
    const lid = l.id as LeagueId;
    const lClubs = getClubsForLeague(clubs, lid);
    leagueFixtures[lid] = generateDoubleRoundRobin(lClubs);
  }
  const fixtures = leagueFixtures[leagueId] ?? generateDoubleRoundRobin(getClubsForLeague(clubs, leagueId));
  const transferMarket = generateWeeklyMarket(clubs, userClubId, 1, 1, rng);
  const { hallOfFame, retiredNumbers } = buildInitialHallOfFameAndRetired(clubs);
  const clubManagement = createInitialClubManagement(clubs[userClubId]);
  const clubHistories = buildInitialClubHistories(clubs, hallOfFame);
  const fans = buildInitialFanStates(clubs);
  const rivalries = buildInitialRivalries(clubs);
  const youthAcademy = createInitialYouthAcademy(clubs[userClubId], 1, rng);
  const clubReputations = buildInitialClubReputations(
    clubs,
    clubHistories,
    userClubId,
    clubManagement,
    youthAcademy.facilityLevel
  );
  const dressingRoom = buildDressingRoom(clubs[userClubId]);
  const manager = ensureManagerContract(createDefaultManagerProfile(managerInput), clubs[userClubId], 1);
  const internationalCompetitions = createInitialInternationalCompetitions(
    clubs,
    leagueId,
    userClubId,
    1
  );
  const globalAwards = createInitialGlobalAwardsState(
    clubs,
    userClubId,
    1,
    internationalCompetitions
  );

  const initializedClubs = ensureAllMlsClubsHaveConferencesAndDps(clubs);
  const abroadPlayers = buildInitialAbroadPlayers();
  const domesticCups = createInitialDomesticCups(initializedClubs, 1, userClubId, rng);
  const stockMarket = createInitialStockMarket(initializedClubs, clubReputations, 1);
  const nationalTeam = createInitialNationalTeamState();

  const baseCareer: CareerState = {
    version: 1,
    season: 1,
    matchday: 1,
    leagueId,
    userClubId,
    clubs: initializedClubs,
    fixtures,
    transferMarket,
    finances: [],
    history: [],
    seasonComplete: false,
    lastMatchdayResults: [],
    clubManagement,
    hallOfFame,
    retiredNumbers,
    trophiesWon: 0,
    retirementNotifications: [],
    retiredPlayers: [],
    clubHistories,
    fans,
    rivalries,
    activeLoans: [],
    loanHistory: [],
    transferNews: [],
    clubReputations,
    youthAcademy,
    dressingRoom,
    manager,
    internationalCompetitions,
    globalAwards,
    transferOffers: [],
    transferHistoryLog: [],
    playerTransferRequests: [],
    shortlistPlayerIds: [],
    managerOffers: [],
    notifications: [],
    leagueFixtures,
    autoLineupEnabled: false,
    squadRotationEnabled: false,
    autoSubMinorInjuries: true,
    domesticCups,
    mlsPlayoffs: undefined,
    abroadPlayers,
    stockMarket,
    nationalTeam,
  };

  return generateNationalTeamJobOffers(baseCareer, rng).state;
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

export function computeTopAssists(clubs: Club[], limit = 15): TopScorerEntry[] {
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
    if (b.player.assists !== a.player.assists) return b.player.assists - a.player.assists;
    if (b.player.goals !== a.player.goals) return b.player.goals - a.player.goals;
    return b.player.rating - a.player.rating;
  });
  return entries.slice(0, limit);
}

function applyMatchResultToClubs(
  clubs: Record<string, Club>,
  result: LiveMatchState,
  season: number,
  matchday: number,
  trainingLevels: Record<string, number>,
  rng: () => number,
  winStreaks: Record<string, number> = {}
): Record<string, Club> {
  const nextClubs = { ...clubs };
  const redSet = new Set(result.redCardIds ?? []);
  const injuries = result.injuredPlayers ?? [];

  const updateClubStats = (clubId: string, isHome: boolean) => {
    const club = nextClubs[clubId];
    if (!club) return;
    const starterIds = new Set(club.squad.slice(0, 11).map((p) => p.id));
    const subInIds = new Set((isHome ? result.homeSubInIds : result.awaySubInIds) ?? []);
    const playedIds = new Set<string>([...starterIds, ...subInIds]);
    const goalsMap = new Map<string, number>();
    const assistsMap = new Map<string, number>();
    const cardsMap = new Map<string, number>();

    for (const g of result.goalScorerIds) {
      if (g.teamId === clubId) {
        goalsMap.set(g.playerId, (goalsMap.get(g.playerId) ?? 0) + 1);
        const assistPid = g.assistPlayerId ?? g.assistId;
        if (assistPid) {
          assistsMap.set(assistPid, (assistsMap.get(assistPid) ?? 0) + 1);
        }
      }
    }
    for (const pid of result.yellowCardIds) {
      cardsMap.set(pid, (cardsMap.get(pid) ?? 0) + 1);
    }

    const gf = isHome ? result.homeGoals : result.awayGoals;
    const ga = isHome ? result.awayGoals : result.homeGoals;
    const keptCleanSheet = ga === 0;
    const teamWinBonus = gf > ga ? 0.35 : gf === ga ? 0.05 : -0.25;

    const withStats: Club = {
      ...club,
      squad: club.squad.map((p) => {
        const played = playedIds.has(p.id);
        const started = starterIds.has(p.id);
        const g = goalsMap.get(p.id) ?? 0;
        const a = assistsMap.get(p.id) ?? 0;
        const y = cardsMap.get(p.id) ?? 0;
        const csInc = started && keptCleanSheet && (p.position === 'GK' || p.position === 'DEF') ? 1 : 0;
        const matchRating = played
          ? Math.max(
              5.0,
              Math.min(
                9.8,
                6.55 +
                  (p.rating - 75) * 0.045 +
                  teamWinBonus +
                  g * 0.85 +
                  a * 0.55 +
                  csInc * 0.5 -
                  y * 0.25 -
                  (redSet.has(p.id) ? 1.4 : 0)
              )
            )
          : 0;
        return {
          ...p,
          appearances: played ? p.appearances + 1 : p.appearances,
          goals: p.goals + g,
          assists: p.assists + a,
          yellowCards: p.yellowCards + y,
          cleanSheets: (p.cleanSheets ?? 0) + csInc,
          careerCleanSheets: (p.careerCleanSheets ?? 0) + csInc,
          matchRatingSum: Number(((p.matchRatingSum ?? 0) + matchRating).toFixed(2)),
          monthsAtClub: Number((getPlayerMonths(p) + MATCHDAY_MONTHS_STEP).toFixed(1)),
        };
      }),
    };

    const tactics = ensureClubTactics(withStats);
    const activeStyle =
      (isHome ? result.homeTacticalStyle : result.awayTacticalStyle) ??
      (isHome ? tactics.home.style : tactics.away.style);
    const sideInjuries = injuries
      .filter((i) => i.teamId === clubId)
      .map((i) => ({ playerId: i.playerId, type: i.type }));

    const withCondition = applyPostMatchdayConditionUpdate(
      withStats,
      playedIds,
      sideInjuries,
      redSet,
      activeStyle,
      tactics.trainingIntensity,
      matchday,
      season,
      trainingLevels[clubId] ?? 1,
      rng
    );

    const outcome: 'W' | 'D' | 'L' = gf > ga ? 'W' : gf < ga ? 'L' : 'D';
    const clubStreak = outcome === 'W' ? (winStreaks[clubId] ?? 0) + 1 : 0;
    const withMorale = updateSquadMoraleAfterMatch(
      withCondition,
      playedIds,
      outcome,
      Boolean(result.isDerby),
      clubStreak
    );

    // Passive tactical familiarity growth from playing matches
    const nextFam = Math.min(100, tactics.familiarity + 2);
    nextClubs[clubId] = {
      ...withMorale,
      tactics: {
        ...tactics,
        familiarity: nextFam,
      },
    };
  };

  updateClubStats(result.homeClubId, true);
  updateClubStats(result.awayClubId, false);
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
  const completedFixtures: Fixture[] = [];
  const trainingLevels: Record<string, number> = {};
  for (const [cid, rep] of Object.entries(state.clubReputations ?? {})) {
    trainingLevels[cid] = rep.trainingLevel;
  }
  const winStreaks: Record<string, number> = {};
  for (const [cid, hist] of Object.entries(state.clubHistories ?? {})) {
    winStreaks[cid] = hist.records.currentWinStreak ?? 0;
  }

  let nextRivalries = state.rivalries ?? buildInitialRivalries(nextClubs);
  const completedMeta: Array<{
    fx: Fixture;
    isDerby: boolean;
    hadControversy: boolean;
  }> = [];

  const nextFixtures = state.fixtures.map((fx) => {
    if (fx.matchday !== md) return fx;
    completedIds.push(fx.id);

    const rivalry = findRivalry(nextRivalries, fx.homeClubId, fx.awayClubId);

    if (fx.id === userLiveResult.fixtureId) {
      nextClubs = applyMatchResultToClubs(
        nextClubs,
        userLiveResult,
        state.season,
        md,
        trainingLevels,
        rng,
        winStreaks
      );
      const updatedFx: Fixture = {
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
        refereeReport: userLiveResult.refereeReport,
      };
      completedFixtures.push(updatedFx);
      completedMeta.push({
        fx: updatedFx,
        isDerby: Boolean(rivalry || userLiveResult.isDerby),
        hadControversy: (userLiveResult.refereeReport?.controversialCalls ?? 0) > 0,
      });
      return updatedFx;
    }

    const homeClub = nextClubs[fx.homeClubId];
    const awayClub = nextClubs[fx.awayClubId];
    const simResult = simulateFullFixture(fx, homeClub, awayClub, rng, { rivalry });
    nextClubs = applyMatchResultToClubs(nextClubs, simResult, state.season, md, trainingLevels, rng, winStreaks);
    const updatedFx: Fixture = {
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
      refereeReport: simResult.refereeReport,
    };
    completedFixtures.push(updatedFx);
    completedMeta.push({
      fx: updatedFx,
      isDerby: Boolean(rivalry),
      hadControversy: (simResult.refereeReport?.controversialCalls ?? 0) > 0,
    });
    return updatedFx;
  });

  // Also simulate matchday md across all other leagues so the entire football world stays synchronized
  const nextLeagueFixtures: Partial<Record<LeagueId, Fixture[]>> = {
    ...(state.leagueFixtures ?? {}),
    [state.leagueId]: nextFixtures,
  };
  for (const l of LEAGUES) {
    const lid = l.id as LeagueId;
    if (lid === state.leagueId) continue;
    const rawFx = nextLeagueFixtures[lid];
    if (!rawFx || rawFx.length === 0) continue;
    const updatedOtherFx = rawFx.map((fx) => {
      if (fx.matchday !== md || fx.played) return fx;
      const hClub = nextClubs[fx.homeClubId];
      const aClub = nextClubs[fx.awayClubId];
      if (!hClub || !aClub) return fx;
      const riv = findRivalry(nextRivalries, fx.homeClubId, fx.awayClubId);
      const simRes = simulateFullFixture(fx, hClub, aClub, rng, { rivalry: riv });
      nextClubs = applyMatchResultToClubs(nextClubs, simRes, state.season, md, trainingLevels, rng, winStreaks);
      const doneFx: Fixture = {
        ...fx,
        played: true,
        homeGoals: simRes.homeGoals,
        awayGoals: simRes.awayGoals,
        homeShots: simRes.homeShots,
        awayShots: simRes.awayShots,
        homeOnTarget: simRes.homeOnTarget,
        awayOnTarget: simRes.awayOnTarget,
        homePossession: simRes.homePossession,
        events: simRes.events,
        refereeReport: simRes.refereeReport,
      };
      completedFixtures.push(doneFx);
      return doneFx;
    });
    nextLeagueFixtures[lid] = updatedOtherFx;
  }

  // Process weekly finances for user club (with fan attendance & derby factor)
  const userClub = nextClubs[state.userClubId];
  const leagueDef = getLeagueDef(state.leagueId);
  const leagueClubs = getClubsForLeague(nextClubs, state.leagueId);
  const preRoundStandings = computeStandings(leagueClubs, state.fixtures);
  const postRoundStandings = computeStandings(leagueClubs, nextFixtures);
  const userPostRank = postRoundStandings.find((s) => s.clubId === state.userClubId)?.rank ?? 5;
  const wasHome = userLiveResult.homeClubId === state.userClubId;
  const oppClub = nextClubs[wasHome ? userLiveResult.awayClubId : userLiveResult.homeClubId] ?? null;
  const userGoals = wasHome ? userLiveResult.homeGoals : userLiveResult.awayGoals;
  const oppGoals = wasHome ? userLiveResult.awayGoals : userLiveResult.homeGoals;
  const won = userGoals > oppGoals;
  const drew = userGoals === oppGoals;
  const userFanState = state.fans?.[state.userClubId];
  const userMatchIsDerby = Boolean(
    oppClub && findRivalry(nextRivalries, userClub.id, oppClub.id)
  );

  const mgmt = state.clubManagement ?? createInitialClubManagement(userClub);
  const gateForecast = wasHome
    ? estimateMatchdayTicketForecast(
        userClub,
        mgmt,
        preRoundStandings,
        oppClub,
        mgmt.ticketTier,
        userFanState,
        userMatchIsDerby
      )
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
      description:
        wasHome && gateForecast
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

  // Update System 2 (Club Histories), System 3 (Fans), System 4 (Rivalries), System 6 (Reputation/Valuation)
  const nextHistories = updateClubHistoriesAfterMatchday(
    state.clubHistories ?? buildInitialClubHistories(nextClubs, state.hallOfFame),
    nextClubs,
    completedFixtures,
    state.season
  );

  const nextFans = { ...(state.fans ?? buildInitialFanStates(nextClubs)) };
  const nextReps = {
    ...(state.clubReputations ??
      buildInitialClubReputations(nextClubs, nextHistories, state.userClubId, mgmt, state.youthAcademy?.facilityLevel ?? 1)),
  };

  for (const item of completedMeta) {
    const fx = item.fx;
    const hClub = nextClubs[fx.homeClubId];
    const aClub = nextClubs[fx.awayClubId];
    if (!hClub || !aClub) continue;

    nextRivalries = updateRivalriesAfterMatch(
      nextRivalries,
      hClub,
      aClub,
      fx.homeGoals,
      fx.awayGoals,
      postRoundStandings,
      state.season,
      md,
      item.hadControversy
    );

    const hRank = postRoundStandings.find((s) => s.clubId === hClub.id)?.rank ?? 5;
    const aRank = postRoundStandings.find((s) => s.clubId === aClub.id)?.rank ?? 5;
    const hOut: 'W' | 'D' | 'L' = fx.homeGoals > fx.awayGoals ? 'W' : fx.homeGoals < fx.awayGoals ? 'L' : 'D';
    const aOut: 'W' | 'D' | 'L' = fx.awayGoals > fx.homeGoals ? 'W' : fx.awayGoals < fx.homeGoals ? 'L' : 'D';

    nextFans[hClub.id] = updateFanStateAfterMatch(
      nextFans[hClub.id] ?? createInitialFanState(hClub),
      hClub,
      hRank,
      hOut,
      fx.homeGoals - fx.awayGoals,
      item.isDerby,
      aClub.shortName,
      state.season,
      md
    );
    nextFans[aClub.id] = updateFanStateAfterMatch(
      nextFans[aClub.id] ?? createInitialFanState(aClub),
      aClub,
      aRank,
      aOut,
      fx.awayGoals - fx.homeGoals,
      item.isDerby,
      hClub.shortName,
      state.season,
      md
    );

    const hRepPrev = nextReps[hClub.id] ?? createInitialClubReputation(hClub);
    const aRepPrev = nextReps[aClub.id] ?? createInitialClubReputation(aClub);
    nextReps[hClub.id] = updateReputationAfterMatch(
      hRepPrev,
      hClub,
      hOut,
      item.isDerby,
      aRepPrev.overallRep,
      hClub.id === state.userClubId ? mgmt : undefined,
      hClub.id === state.userClubId ? state.youthAcademy?.facilityLevel ?? 1 : 1
    );
    nextReps[aClub.id] = updateReputationAfterMatch(
      aRepPrev,
      aClub,
      aOut,
      item.isDerby,
      hRepPrev.overallRep,
      aClub.id === state.userClubId ? mgmt : undefined,
      aClub.id === state.userClubId ? state.youthAcademy?.facilityLevel ?? 1 : 1
    );
  }

  // System 8: Simulate U18 Youth Academy matchday & prospect growth (boosted by Academy Director / youth-first ownership)
  const userOwnerCtrl = state.stockMarket?.ownerControls?.[state.userClubId];
  const academyBoost =
    (userOwnerCtrl?.directors?.academy ? 0.03 : 0) +
    (userOwnerCtrl?.strategicDirection === 'youth-first' ? 0.025 : 0);
  const nextYouthAcademy = state.youthAcademy
    ? simulateYouthMatchday(state.youthAcademy, rng, academyBoost)
    : createInitialYouthAcademy(nextClubs[state.userClubId], state.season, rng);

  // System 5: Update squad transfer requests from unhappy / underplayed players (suppressed during winning streaks)
  nextClubs = updateSquadTransferRequests(nextClubs, md, nextHistories);

  // System 10: Rebuild user club dressing room relationships & chemistry
  const userWinStreak = nextHistories[state.userClubId]?.records.currentWinStreak ?? (won ? 1 : 0);
  const nextDressingRoom = buildDressingRoom(
    nextClubs[state.userClubId],
    state.dressingRoom,
    state.season,
    md,
    { winStreak: userWinStreak }
  );

  const maxMatchday = Math.max(...state.fixtures.map((f) => f.matchday));
  const regularSeasonEnded = md >= maxMatchday;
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

  // International Break Windows (MD 5, 11, 16) updating national team caps, goals & call-ups
  if (!regularSeasonEnded && (md === 5 || md === 11 || md === 16)) {
    const intlWin = simulateInternationalWindow(nextClubs, state.season, md, false, rng);
    nextClubs = intlWin.clubs;
  }

  // Automatically pick best fit Starting XI for user club if Auto-Lineup automation is enabled
  if (!regularSeasonEnded && state.autoLineupEnabled && nextClubs[state.userClubId]) {
    const uc = nextClubs[state.userClubId];
    nextClubs[state.userClubId] = {
      ...uc,
      squad: autoPickLineup(uc.squad, uc.formation, {
        preferRotation: Boolean(state.squadRotationEnabled),
      }),
    };
  }

  const retiredNames = new Set((state.retiredPlayers ?? []).map((r) => r.playerName));
  const nextMarket = regularSeasonEnded
    ? state.transferMarket
    : generateWeeklyMarket(
        nextClubs,
        state.userClubId,
        nextMatchday,
        state.season,
        rng,
        retiredNames
      );

  // Advance International Competitions in sync with matchday (zero schedule conflicts)
  const baseIntl =
    state.internationalCompetitions ??
    createInitialInternationalCompetitions(nextClubs, state.leagueId, state.userClubId, state.season);
  const intlAdvance = advanceInternationalCompetitionsForMatchday(
    baseIntl,
    nextClubs,
    state.userClubId,
    md,
    rng
  );
  nextClubs = intlAdvance.clubs;
  if (intlAdvance.userPrizeAwarded > 0) {
    nextClubs[state.userClubId] = {
      ...nextClubs[state.userClubId],
      budget: nextClubs[state.userClubId].budget + intlAdvance.userPrizeAwarded,
    };
    intlAdvance.prizeDescriptions.forEach((pd, idx) => {
      financeEntries.unshift({
        id: `fin-intl-s${state.season}-md${md}-${idx}`,
        matchday: md,
        season: state.season,
        category: 'Prize Money',
        description: pd.description,
        amount: pd.amount,
      });
    });
  }

  let nextTrophiesWon = state.trophiesWon ?? 0;
  if (intlAdvance.userInternationalTrophiesWon.length > 0) {
    nextTrophiesWon += intlAdvance.userInternationalTrophiesWon.length;
    if (nextHistories[state.userClubId]) {
      nextHistories[state.userClubId] = {
        ...nextHistories[state.userClubId],
        internationalTitles:
          nextHistories[state.userClubId].internationalTitles +
          intlAdvance.userInternationalTrophiesWon.length,
      };
    }
  }

  // Advance playable domestic cups (Hazfi Cup, U.S. Open Cup, FA Cup, etc.)
  const nextDomesticCups = advanceDomesticCupsForMatchday(
    state.domesticCups,
    nextClubs,
    state.leagueId,
    state.userClubId,
    md,
    state.season,
    rng
  );

  // MLS Cup Playoffs launch at MD 18 for MLS careers; seasonComplete pauses only while user is actively in playoffs
  let nextMlsPlayoffs = state.mlsPlayoffs;
  let seasonComplete = regularSeasonEnded;
  if (regularSeasonEnded && state.leagueId === 'mls') {
    nextMlsPlayoffs = createMlsPlayoffsBracket(
      { ...state, clubs: nextClubs, fixtures: nextFixtures },
      postRoundStandings,
      rng
    );
    const hasPlayablePo =
      !nextMlsPlayoffs.userEliminated &&
      nextMlsPlayoffs.matches.some(
        (m) => !m.played && (m.homeClubId === state.userClubId || m.awayClubId === state.userClubId)
      );
    if (hasPlayablePo) {
      seasonComplete = false;
    }
  }

  // Update Personalized Manager career match record & job security
  const nextManager = recordManagerMatchResult(
    ensureManagerProfile(state),
    userGoals,
    oppGoals,
    userMatchIsDerby,
    userPostRank,
    userClub.objective.targetMaxRank
  );

  // Update live Global Player Rankings
  const liveRankings = computeGlobalRankings(
    nextClubs,
    state.userClubId,
    state.season,
    intlAdvance.internationalCompetitions,
    seasonComplete ? postRoundStandings[0]?.clubId : undefined,
    md
  );
  let nextGlobalAwards = {
    ...(state.globalAwards ??
      createInitialGlobalAwardsState(
        nextClubs,
        state.userClubId,
        state.season,
        intlAdvance.internationalCompetitions
      )),
    currentRankings: liveRankings,
  };

  let nextState: CareerState = {
    ...state,
    matchday: nextMatchday,
    clubs: nextClubs,
    fixtures: nextFixtures,
    leagueFixtures: nextLeagueFixtures,
    transferMarket: nextMarket,
    finances: [...financeEntries, ...state.finances],
    seasonComplete,
    lastMatchdayResults: completedIds,
    retirementNotifications: retirementCheck.notifications,
    clubHistories: nextHistories,
    fans: nextFans,
    rivalries: nextRivalries,
    clubReputations: nextReps,
    youthAcademy: nextYouthAcademy,
    dressingRoom: nextDressingRoom,
    trophiesWon: nextTrophiesWon,
    manager: nextManager,
    internationalCompetitions: intlAdvance.internationalCompetitions,
    globalAwards: nextGlobalAwards,
    domesticCups: nextDomesticCups,
    mlsPlayoffs: nextMlsPlayoffs,
  };

  // Accrue weekly salary into personal investor capital (strictly separate from club budget)
  nextState = accrueManagerSalaryToPersonalBalance(nextState);

  // Apply Majority-Owner staff payroll, partner bonuses, commercial directors & strategy effects
  nextState = applyOwnerControlsMatchdayEffects(nextState);

  // Build standings map across all leagues for half-season (MD 9) and season-end dynamic share pricing
  if (md === 9 || seasonComplete) {
    const standingsByLeague = new Map<string, StandingsRow[]>();
    for (const l of LEAGUES) {
      const lid = l.id as LeagueId;
      const lClubs = getClubsForLeague(nextClubs, lid);
      const lFx = nextLeagueFixtures[lid] ?? (lid === state.leagueId ? nextFixtures : []);
      if (lClubs.length > 0 && lFx.length > 0) {
        standingsByLeague.set(lid, computeStandings(lClubs, lFx));
      }
    }
    if (md === 9) {
      nextState = recalculateStockMarketPrices(nextState, 'half-season', {
        standingsByLeague,
        rng,
      });
    }
    if (seasonComplete) {
      nextState = recalculateStockMarketPrices(nextState, 'season-end', {
        standingsByLeague,
        rng,
      });
    }
  }

  // Major international trophy event stock boost
  if (intlAdvance.userInternationalTrophiesWon.length > 0) {
    nextState = recalculateStockMarketPrices(nextState, 'event', {
      focusClubId: state.userClubId,
      eventBoost: 0.11,
      reasonEn: 'Continental Trophy Triumph Surge',
      reasonFa: 'جهش سهام پس از قهرمانی قاره‌ای',
      rng,
    });
  }

  // Unexpected injury / liquidity risk shock on club share price
  const userMajorInjury = (userLiveResult.injuredPlayers ?? []).find(
    (inj) => inj.teamId === state.userClubId && (inj.severity === 'severe' || inj.severity === 'moderate')
  );
  if (userMajorInjury) {
    const injPlayerName =
      nextState.clubs[state.userClubId]?.squad.find((p) => p.id === userMajorInjury.playerId)?.name ??
      nextState.clubs[state.userClubId]?.name ??
      'Squad';
    nextState = recalculateStockMarketPrices(nextState, 'event', {
      focusClubId: state.userClubId,
      eventBoost: userMajorInjury.severity === 'severe' ? -0.038 : -0.02,
      reasonEn: `Injury Setback to ${injPlayerName} Pressured Valuation`,
      reasonFa: `مصدومیت ${injPlayerName} ارزش سهام باشگاه را تحت فشار گذاشت`,
      rng,
    });
  } else if (nextState.clubs[state.userClubId].budget < 2_500_000) {
    nextState = recalculateStockMarketPrices(nextState, 'event', {
      focusClubId: state.userClubId,
      eventBoost: -0.032,
      reasonEn: 'Tight Cash Reserves Sparked Investor Caution',
      reasonFa: 'کاهش نقدینگی باشگاه باعث احتیاط سرمایه‌گذاران شد',
      rng,
    });
  }

  // System 10: Progress pairwise player relationships based on match outcome, goals, assists & pair training
  const userGoalsList = userLiveResult.goalScorerIds.filter((g) => g.teamId === state.userClubId);
  const userStarterSet = new Set(
    (wasHome ? userLiveResult.homeActiveIds : userLiveResult.awayActiveIds) ??
      nextClubs[state.userClubId].squad.slice(0, 11).map((p) => p.id)
  );
  for (const sid of (wasHome ? userLiveResult.homeSubInIds : userLiveResult.awaySubInIds) ?? []) {
    userStarterSet.add(sid);
  }
  const userClubIdSet = new Set(nextClubs[state.userClubId].squad.map((p) => p.id));
  nextState = advanceRelationshipsAfterMatch(nextState, {
    starterIds: userStarterSet,
    goalLinks: userGoalsList.map((g) => ({ scorerId: g.playerId, assistId: g.assistId })),
    redCardIds: new Set((userLiveResult.redCardIds ?? []).filter((id) => userClubIdSet.has(id))),
    newlyInjuredIds: (userLiveResult.injuredPlayers ?? [])
      .filter((inj) => inj.teamId === state.userClubId)
      .map((inj) => inj.playerId),
    outcome: won ? 'W' : drew ? 'D' : 'L',
    isDerby: userMatchIsDerby,
    winStreak: userWinStreak,
    rng,
  });

  // Sustained winning-streak squad development: every 3rd consecutive win lifts 1 young/prime starter (+1 OVR)
  if (won && userWinStreak >= 3 && userWinStreak % 3 === 0 && nextState.clubs[state.userClubId]) {
    const uc = nextState.clubs[state.userClubId];
    const growthCandidate = uc.squad
      .filter((p) => userStarterSet.has(p.id) && !p.injury && p.age <= 26 && p.rating < Math.min(94, p.potential ?? 91))
      .sort((a, b) => (b.potential ?? 86) - b.rating - ((a.potential ?? 86) - a.rating) || a.age - b.age)[0];
    if (growthCandidate) {
      const upgradedOvr = Math.min(94, growthCandidate.rating + 1);
      const upgradedSquad = uc.squad.map((p) =>
        p.id === growthCandidate.id
          ? {
              ...p,
              rating: upgradedOvr,
              peakRating: Math.max(p.peakRating ?? p.rating, upgradedOvr),
              value: calculatePlayerValue(upgradedOvr, p.age),
              wage: calculatePlayerWage(upgradedOvr),
            }
          : p
      );
      const growthNotif: GameNotification = {
        id: `notif-growth-s${state.season}-md${md}-${growthCandidate.id}`,
        category: 'ai-manager',
        title: `Squad Growth: ${growthCandidate.name} (+1 OVR)`,
        titleFa: `پیشرفت بازیکن: ${growthCandidate.name} (+۱ OVR)`,
        body: `Your ${userWinStreak}-match winning streak accelerated ${growthCandidate.name}'s development to ${upgradedOvr} OVR.`,
        bodyFa: `روند ${userWinStreak} پیروزی متوالی باعث رشد ${growthCandidate.name} به قدرت ${upgradedOvr} شد.`,
        season: state.season,
        matchday: md,
        read: false,
        actionTab: 'tactics',
      };
      nextState = {
        ...nextState,
        clubs: {
          ...nextState.clubs,
          [state.userClubId]: {
            ...uc,
            squad: upgradedSquad,
          },
        },
        notifications: [growthNotif, ...(nextState.notifications ?? [])].slice(0, 45),
      };
    }
  }

  // Advance AI National Team matches on international windows & periodically refresh NT offers
  nextState = advanceAiNationalMatchesForMatchday(nextState, md, rng);
  if (md === 4 || md === 9 || md === 14 || md === 18) {
    nextState = generateNationalTeamJobOffers(nextState, rng).state;
  }

  // Run the Annual Global Awards Ceremony automatically at Season End (after MD 18)
  if (seasonComplete) {
    const ceremonyOutcome = runAnnualAwardsCeremony(
      nextState,
      postRoundStandings[0]?.clubId ?? state.userClubId,
      nextManager
    );
    nextState = {
      ...nextState,
      clubs: ceremonyOutcome.clubs,
      globalAwards: ceremonyOutcome.globalAwards,
    };
  }

  // Advance Transfer Requests, Incoming Offers, Shortlist Alerts, AI Transfers, Manager Job Offers & AI Manager Carousel
  if (!regularSeasonEnded) {
    nextState = simulateAiTransferActivity(nextState, rng);
    nextState = processMatchdayTransferRequestsAndOffers(nextState, userPostRank, rng);
    nextState = simulateAiManagerMovements(nextState, rng);
    nextState = processMatchdayLoanChecks(nextState);
  }
  nextState = generateManagerJobOffers(nextState, rng);

  return nextState;
}

export function commitMlsPlayoffMatch(
  state: CareerState,
  matchId: string,
  liveResult: LiveMatchState,
  rng: () => number = Math.random
): CareerState {
  let nextState = applyUserMlsPlayoffMatchResult(state, matchId, liveResult, rng);
  const wonMlsCup =
    nextState.mlsPlayoffs?.phase === 'completed' &&
    nextState.mlsPlayoffs.championClubId === state.userClubId;

  if (wonMlsCup) {
    const mgr = ensureManagerProfile(nextState);
    nextState = {
      ...nextState,
      manager: {
        ...mgr,
        reputation: Math.min(99, mgr.reputation + 5),
        stats: {
          ...mgr.stats,
          trophies: mgr.stats.trophies + 1,
        },
      },
    };
    nextState = recalculateStockMarketPrices(nextState, 'event', {
      focusClubId: state.userClubId,
      eventBoost: 0.1,
      reasonEn: 'Won MLS Cup Championship',
      reasonFa: 'جهش سهام پس از قهرمانی در MLS Cup',
      rng,
    });
  }

  const finishedPlayoffs = Boolean(
    nextState.mlsPlayoffs &&
      (nextState.mlsPlayoffs.userEliminated || nextState.mlsPlayoffs.phase === 'completed')
  );
  if (finishedPlayoffs && !nextState.seasonComplete) {
    const leagueClubs = getClubsForLeague(nextState.clubs, nextState.leagueId);
    const standings = computeStandings(leagueClubs, nextState.fixtures);
    const standingsByLeague = new Map<string, StandingsRow[]>();
    for (const l of LEAGUES) {
      const lid = l.id as LeagueId;
      const lClubs = getClubsForLeague(nextState.clubs, lid);
      const lFx = nextState.leagueFixtures?.[lid] ?? (lid === nextState.leagueId ? nextState.fixtures : []);
      if (lClubs.length > 0 && lFx.length > 0) {
        standingsByLeague.set(lid, computeStandings(lClubs, lFx));
      }
    }
    const ceremonyOutcome = runAnnualAwardsCeremony(
      nextState,
      standings[0]?.clubId ?? state.userClubId,
      ensureManagerProfile(nextState)
    );
    nextState = {
      ...nextState,
      seasonComplete: true,
      clubs: ceremonyOutcome.clubs,
      globalAwards: ceremonyOutcome.globalAwards,
    };
    nextState = recalculateStockMarketPrices(nextState, 'season-end', {
      standingsByLeague,
      rng,
    });
  }

  return nextState;
}

export function commitDomesticCupMatch(
  state: CareerState,
  matchId: string,
  liveResult: LiveMatchState,
  rng: () => number = Math.random
): CareerState {
  let nextState = applyUserDomesticCupMatchResult(state, matchId, liveResult, rng);
  const ed = nextState.domesticCups?.[nextState.leagueId];
  const wonCup = ed?.phase === 'completed' && ed.championClubId === state.userClubId;
  if (wonCup) {
    const mgr = ensureManagerProfile(nextState);
    nextState = {
      ...nextState,
      manager: {
        ...mgr,
        reputation: Math.min(99, mgr.reputation + 4),
        stats: {
          ...mgr.stats,
          trophies: mgr.stats.trophies + 1,
        },
      },
    };
    nextState = recalculateStockMarketPrices(nextState, 'event', {
      focusClubId: state.userClubId,
      eventBoost: 0.08,
      reasonEn: `Won ${ed.cupNameEn}`,
      reasonFa: `جهش ارزش سهام پس از قهرمانی ${ed.cupNameFa}`,
      rng,
    });
  }
  return nextState;
}

export function commitInternationalMatch(
  state: CareerState,
  matchId: string,
  liveResult: LiveMatchState,
  rng: () => number = Math.random
): CareerState {
  const outcome = applyUserInternationalMatchResult(state, matchId, liveResult, rng);
  if (!outcome) return state;

  let nextClubs = outcome.clubs;
  let nextIntl = outcome.internationalCompetitions;
  let userPrizeAwarded = outcome.userPrizeAwarded;
  const prizeDescriptions = [...outcome.prizeDescriptions];
  const trophiesList = outcome.userTrophyWon ? [outcome.userTrophyWon] : [];

  // If finishing this user match unlocked the next knockout stage (e.g. QF->SF or SF->Final),
  // catch up any AI-only matches due up to lastProcessedMatchday (user matches stay strictly untouched).
  if (nextIntl.lastProcessedMatchday > 0) {
    const catchUp = advanceInternationalCompetitionsForMatchday(
      nextIntl,
      nextClubs,
      state.userClubId,
      nextIntl.lastProcessedMatchday,
      rng
    );
    nextIntl = catchUp.internationalCompetitions;
    nextClubs = catchUp.clubs;
    userPrizeAwarded += catchUp.userPrizeAwarded;
    prizeDescriptions.push(...catchUp.prizeDescriptions);
    trophiesList.push(...catchUp.userInternationalTrophiesWon);
  }

  const financeEntries: FinanceRecord[] = [];
  if (userPrizeAwarded > 0 && nextClubs[state.userClubId]) {
    nextClubs[state.userClubId] = {
      ...nextClubs[state.userClubId],
      budget: nextClubs[state.userClubId].budget + userPrizeAwarded,
    };
    prizeDescriptions.forEach((pd, idx) => {
      financeEntries.unshift({
        id: `fin-intl-user-s${state.season}-${matchId}-${idx}`,
        matchday: state.matchday,
        season: state.season,
        category: 'Prize Money',
        description: pd.description,
        amount: pd.amount,
      });
    });
  }

  const nextHistories = {
    ...(state.clubHistories ?? buildInitialClubHistories(nextClubs, state.hallOfFame)),
  };
  let nextTrophiesWon = state.trophiesWon ?? 0;
  if (trophiesList.length > 0) {
    nextTrophiesWon += trophiesList.length;
    if (nextHistories[state.userClubId]) {
      nextHistories[state.userClubId] = {
        ...nextHistories[state.userClubId],
        internationalTitles:
          nextHistories[state.userClubId].internationalTitles + trophiesList.length,
      };
    }
  }

  const leagueClubs = getClubsForLeague(nextClubs, state.leagueId);
  const standings = computeStandings(leagueClubs, state.fixtures);
  const userDomRank = standings.find((r) => r.clubId === state.userClubId)?.rank ?? 5;
  const userClub = nextClubs[state.userClubId];

  let nextManager = recordManagerMatchResult(
    ensureManagerProfile(state),
    outcome.userGoals,
    outcome.oppGoals,
    Boolean(liveResult.isDerby),
    userDomRank,
    userClub.objective.targetMaxRank
  );
  if (trophiesList.length > 0 && nextManager.contract) {
    nextManager = {
      ...nextManager,
      reputation: Math.min(99, nextManager.reputation + outcome.competitionDef.reputationBoost),
      contract: {
        ...nextManager.contract,
        jobSecurity: Math.min(99, nextManager.contract.jobSecurity + 10),
      },
    };
  }

  const intlWon = outcome.userGoals > outcome.oppGoals;
  const intlWinStreak = intlWon
    ? (state.clubHistories?.[state.userClubId]?.records.currentWinStreak ?? 0) + 1
    : 0;
  const nextDressingRoom = buildDressingRoom(userClub, state.dressingRoom, state.season, state.matchday, {
    winStreak: intlWinStreak,
  });
  const nextReps = {
    ...(state.clubReputations ??
      buildInitialClubReputations(
        nextClubs,
        nextHistories,
        state.userClubId,
        state.clubManagement,
        state.youthAcademy?.facilityLevel ?? 1
      )),
  };
  if (nextReps[state.userClubId]) {
    const curRep = nextReps[state.userClubId];
    const intlBonus = trophiesList.length > 0 ? outcome.competitionDef.reputationBoost : 0;
    const winDelta = outcome.userGoals > outcome.oppGoals ? 1 : 0;
    const nextIntlRep = Math.min(99, curRep.internationalRep + winDelta + intlBonus);
    const nextOverallRep = Math.round((curRep.domesticRep * 0.52 + nextIntlRep * 0.48));
    nextReps[state.userClubId] = {
      ...curRep,
      internationalRep: nextIntlRep,
      overallRep: nextOverallRep,
    };
  }

  const liveRankings = computeGlobalRankings(
    nextClubs,
    state.userClubId,
    state.season,
    nextIntl,
    state.seasonComplete ? standings[0]?.clubId : undefined,
    state.matchday
  );
  const nextGlobalAwards = {
    ...(state.globalAwards ??
      createInitialGlobalAwardsState(nextClubs, state.userClubId, state.season, nextIntl)),
    currentRankings: liveRankings,
  };

  const baseIntlState: CareerState = {
    ...state,
    clubs: nextClubs,
    finances: [...financeEntries, ...state.finances],
    clubHistories: nextHistories,
    clubReputations: nextReps,
    dressingRoom: nextDressingRoom,
    trophiesWon: nextTrophiesWon,
    manager: nextManager,
    internationalCompetitions: nextIntl,
    globalAwards: nextGlobalAwards,
  };

  const userWasHome = liveResult.homeClubId === state.userClubId;
  const intlStarterSet = new Set(
    (userWasHome ? liveResult.homeActiveIds : liveResult.awayActiveIds) ??
      userClub.squad.slice(0, 11).map((p) => p.id)
  );
  for (const sid of (userWasHome ? liveResult.homeSubInIds : liveResult.awaySubInIds) ?? []) {
    intlStarterSet.add(sid);
  }
  const intlGoalList = liveResult.goalScorerIds.filter((g) => g.teamId === state.userClubId);
  const intlSquadIds = new Set(userClub.squad.map((p) => p.id));

  return advanceRelationshipsAfterMatch(baseIntlState, {
    starterIds: intlStarterSet,
    goalLinks: intlGoalList.map((g) => ({ scorerId: g.playerId, assistId: g.assistId })),
    redCardIds: new Set((liveResult.redCardIds ?? []).filter((id) => intlSquadIds.has(id))),
    newlyInjuredIds: (liveResult.injuredPlayers ?? [])
      .filter((inj) => inj.teamId === state.userClubId)
      .map((inj) => inj.playerId),
    outcome: intlWon ? 'W' : outcome.userGoals < outcome.oppGoals ? 'L' : 'D',
    isDerby: Boolean(liveResult.isDerby),
    winStreak: intlWinStreak,
    rng,
  });
}

export function simulateUserInternationalMatch(
  state: CareerState,
  matchId: string,
  rng: () => number = Math.random
): CareerState {
  const intl = state.internationalCompetitions;
  if (!intl) return state;

  let targetMatch: ReturnType<typeof Object.values<typeof intl.editions[keyof typeof intl.editions]>>[number]['matches'][number] | undefined;
  let targetMatches: typeof intl.editions[keyof typeof intl.editions]['matches'] = [];
  for (const ed of Object.values(intl.editions)) {
    const found = ed.matches.find((m) => m.id === matchId);
    if (found) {
      targetMatch = found;
      targetMatches = ed.matches;
      break;
    }
  }
  if (!targetMatch || targetMatch.played) return state;

  const built = buildInternationalMatchSimContext(
    targetMatch,
    targetMatches,
    state.clubs,
    state.rivalries ?? [],
    state.userClubId,
    Boolean(state.autoSubMinorInjuries),
    rng
  );
  if (!built) return state;

  const finished = simulateFullFixture(
    built.fixture,
    built.homeClub,
    built.awayClub,
    rng,
    built.simContext
  );

  return commitInternationalMatch(state, matchId, finished, rng);
}

export function buyMarketPlayer(
  state: CareerState,
  targetId: string,
  registerAsMlsDp = false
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
  const targetNormName = target.player.name.trim().toLowerCase();
  const alreadyOwned = userClub.squad.some(
    (p) =>
      p.id === target.player.id ||
      (p.name.trim().toLowerCase() === targetNormName && p.position === target.player.position)
  );
  if (alreadyOwned) {
    return { state, error: `${target.player.name} is already in your squad.` };
  }
  if (userClub.leagueId === 'mls') {
    const mlsCheck = checkMlsIncomingSigningCompliance(
      userClub,
      target.player,
      target.player.wage,
      undefined,
      registerAsMlsDp
    );
    if (!mlsCheck.ok) {
      return { state, error: mlsCheck.errorEn };
    }
  }

  const usedNumbers = userClub.squad.map((p) => p.shirtNumber);
  const retired = state.retiredNumbers?.[userClub.id] ?? [];
  const assignedNumber = assignAvailableShirtNumber(
    usedNumbers,
    retired,
    target.player.position
  );

  const newPlayer: Player = ensurePlayerCondition({
    ...target.player,
    id:
      target.player.id ||
      `${userClub.id}-signed-${state.season}-${state.matchday}-${Math.random()
        .toString(36)
        .slice(2, 6)}`,
    monthsAtClub: 0,
    shirtNumber: assignedNumber,
    morale: 84,
  });

  const existingDps = userClub.mlsDesignatedPlayerIds ?? [];
  const shouldAddDp =
    userClub.leagueId === 'mls' &&
    (registerAsMlsDp || newPlayer.wage > 75_000) &&
    !existingDps.includes(newPlayer.id) &&
    existingDps.length < 3;

  const updatedSquad = [...userClub.squad, newPlayer];
  const nextClub: Club = {
    ...userClub,
    budget: userClub.budget - target.askingPrice,
    squad: updatedSquad,
    mlsDesignatedPlayerIds: shouldAddDp
      ? [...existingDps, newPlayer.id]
      : userClub.mlsDesignatedPlayerIds,
  };

  const nextClubs: Record<string, Club> = { ...state.clubs, [userClub.id]: nextClub };
  if (target.sellerClubId && target.sellerClubId !== userClub.id && nextClubs[target.sellerClubId]) {
    const seller = nextClubs[target.sellerClubId];
    const sellerIdx = seller.squad.findIndex(
      (p) =>
        p.id === target.player.id ||
        (p.name.trim().toLowerCase() === targetNormName && p.position === target.player.position)
    );
    if (sellerIdx >= 0) {
      const remainingSeller = seller.squad.filter((_, i) => i !== sellerIdx);
      nextClubs[seller.id] = {
        ...seller,
        budget: seller.budget + target.askingPrice,
        squad: sellerIdx < 11 ? autoPickLineup(remainingSeller, seller.formation) : remainingSeller,
      };
    }
  }

  const financeRecord: FinanceRecord = {
    id: `fin-buy-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    matchday: state.matchday,
    season: state.season,
    category: 'Transfer In',
    description: `Signed ${newPlayer.name} (${newPlayer.rating} ${newPlayer.position}) from ${target.sellerClubName}`,
    amount: -target.askingPrice,
  };

  let nextFans = state.fans;
  if (nextFans && nextFans[userClub.id] && newPlayer.rating >= userClub.baseOvr - 1) {
    nextFans = {
      ...nextFans,
      [userClub.id]: applyFanActionReaction(
        nextFans[userClub.id],
        5,
        `Fans welcome the arrival of ${newPlayer.name}!`,
        `هواداران از پیوستن ${newPlayer.name} استقبال کردند!`,
        state.season,
        Math.min(18, state.matchday)
      ),
    };
  }

  let nextState: CareerState = {
    ...state,
    clubs: nextClubs,
    transferMarket: state.transferMarket.filter((t) => t.id !== targetId),
    finances: [financeRecord, ...state.finances],
    fans: nextFans,
    dressingRoom: buildDressingRoom(nextClub, state.dressingRoom, state.season, state.matchday),
  };

  if (target.askingPrice >= 12_000_000 || newPlayer.rating >= userClub.baseOvr) {
    nextState = recalculateStockMarketPrices(nextState, 'event', {
      focusClubId: userClub.id,
      eventBoost: 0.032,
      reasonEn: `Marquee Signing: ${newPlayer.name} Boosted Investor Demand`,
      reasonFa: `خرید بزرگ ${newPlayer.name} تقاضای سهام باشگاه را افزایش داد`,
    });
  }

  return { state: nextState };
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
  if (player.loanInfo) {
    return { state, error: 'You cannot sell a player who is currently on loan at your club.' };
  }
  const saleFee = Math.round((player.value * 0.92) / 100_000) * 100_000;
  const remaining = userClub.squad.filter((p) => p.id !== playerId);

  // If a starter (0..10) was sold, re-pick optimal XI for current formation
  const nextSquad = idx < 11 ? autoPickLineup(remaining, userClub.formation) : remaining;

  const baseClub: Club = {
    ...userClub,
    budget: userClub.budget + saleFee,
    squad: nextSquad,
  };

  // System 10: Close friends / mentees suffer a morale hit when a teammate leaves
  const moraleImpact = applyDepartureMoraleImpact(baseClub, playerId, state.dressingRoom);
  const nextClub = moraleImpact.club;

  // System 3: Fans react negatively if a key star / fan favorite is sold
  let nextFans = state.fans;
  if (nextFans && nextFans[userClub.id] && (player.rating >= userClub.baseOvr + 1 || player.monthsAtClub >= 36)) {
    nextFans = {
      ...nextFans,
      [userClub.id]: applyFanActionReaction(
        nextFans[userClub.id],
        -6,
        `Supporters dismayed by the sale of key figure ${player.name}.`,
        `فروش بازیکن محبوب ${player.name} با ناراحتی هواداران همراه شد.`,
        state.season,
        Math.min(18, state.matchday)
      ),
    };
  }

  const financeRecord: FinanceRecord = {
    id: `fin-sell-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    matchday: state.matchday,
    season: state.season,
    category: 'Transfer Out',
    description: `Sold ${player.name} (${player.rating} ${player.position})`,
    amount: saleFee,
  };

  let nextState: CareerState = {
    ...state,
    clubs: { ...state.clubs, [userClub.id]: nextClub },
    finances: [financeRecord, ...state.finances],
    fans: nextFans,
    dressingRoom: buildDressingRoom(nextClub, state.dressingRoom, state.season, state.matchday),
  };

  if (saleFee >= 20_000_000 || player.rating >= userClub.baseOvr + 1) {
    nextState = recalculateStockMarketPrices(nextState, 'event', {
      focusClubId: userClub.id,
      eventBoost: saleFee >= 25_000_000 ? 0.022 : -0.022,
      reasonEn: `Key Departure: ${player.name} Sold for €${(saleFee / 1_000_000).toFixed(1)}M`,
      reasonFa: `انتقال ${player.name} به مبلغ ${(saleFee / 1_000_000).toFixed(1)} میلیون یورو`,
    });
  }

  return { state: nextState };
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

  // Simulate season-end International Tournament Window before aging & stats reset
  const intlSeasonEnd = simulateInternationalWindow(state.clubs, state.season, 18, true, rng);
  const stateAfterIntlEnd: CareerState = { ...state, clubs: intlSeasonEnd.clubs };

  // Resolve expiring loans before aging & retirements
  const afterLoans = resolveLoansAtSeasonEnd(stateAfterIntlEnd);

  // Process end-of-season retirements, career stats preservation, and Hall of Fame inductions
  const retirementOutcome = processEndOfSeasonRetirements(afterLoans, champion.clubId, rng);

  // Age surviving players across all clubs (+1 year, realistic longevity-aware development/decline, reset season stats)
  const agedClubs: Record<string, Club> = {};
  for (const [id, club] of Object.entries(retirementOutcome.clubs)) {
    const trainingLevel = state.clubReputations?.[id]?.trainingLevel ?? 1;
    const isUser = id === state.userClubId;
    const clubRank = standings.find((s) => s.clubId === id)?.rank ?? 5;
    const clubHist = state.clubHistories?.[id];
    const clubBestStreak = clubHist?.records.longestWinStreak ?? 0;
    const avgClubMorale =
      club.squad.reduce((sum, pl) => sum + (pl.morale ?? 74), 0) / Math.max(1, club.squad.length);
    const ownerCtrl = state.stockMarket?.ownerControls?.[id];
    const academyBonus = isUser ? Math.max(0, (state.youthAcademy?.facilityLevel ?? 1) - 1) * 0.035 : 0;
    const directorBonus =
      (ownerCtrl?.directors?.sporting ? 0.03 : 0) + (ownerCtrl?.directors?.academy ? 0.03 : 0);
    const harmonyBonus =
      isUser && state.dressingRoom
        ? state.dressingRoom.atmosphereScore >= 80
          ? 0.12
          : state.dressingRoom.atmosphereScore >= 70
            ? 0.06
            : 0
        : 0;
    const winningCultureBonus =
      (clubRank === 1 ? 0.14 : clubRank <= 3 ? 0.08 : 0) +
      (clubBestStreak >= 4 ? 0.06 : 0) +
      (avgClubMorale >= 76 ? 0.05 : 0);
    const trainingBoost =
      (trainingLevel >= 4 ? 0.12 : trainingLevel >= 2 ? 0.05 : 0) +
      academyBonus +
      directorBonus +
      harmonyBonus +
      winningCultureBonus;
    const strongGrowthCulture = trainingBoost >= 0.22;

    const updatedSquad = club.squad.map((rawPlayer) => {
      const p = ensurePlayerNationalityProfile(
        ensurePlayerCondition(ensurePlayerCareerProfile(rawPlayer))
      );
      const nextAge = p.age + 1;
      const fitness = p.fitness ?? 75;
      const isHighLongevity = fitness >= 86 && p.personality === 'driven';
      let cap = p.potential ?? 92;
      if (strongGrowthCulture && nextAge <= 24 && cap < 93 && rng() < 0.35) {
        cap = Math.min(94, cap + 1);
      }

      let delta = 0;
      if (nextAge <= 21) {
        delta =
          p.rating < cap && rng() < Math.min(0.96, 0.75 + trainingBoost)
            ? rng() < (strongGrowthCulture ? 0.54 : 0.38)
              ? 2
              : 1
            : 0;
      } else if (nextAge <= 25) {
        delta =
          p.rating < cap && rng() < Math.min(0.92, 0.48 + trainingBoost)
            ? strongGrowthCulture && p.rating + 2 <= cap && rng() < 0.28
              ? 2
              : 1
            : 0;
      } else if (nextAge <= 29) {
        const primeUpChance = Math.min(0.55, 0.18 + trainingBoost);
        const primeDownChance = strongGrowthCulture ? 0.02 : 0.12;
        delta = rng() < primeUpChance ? 1 : rng() < primeDownChance ? -1 : 0;
      } else if (nextAge <= 33) {
        delta = rng() < (isHighLongevity || strongGrowthCulture ? 0.18 : 0.45) ? -1 : 0;
      } else if (isHighLongevity) {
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
        potential: cap,
        peakRating: Math.max(p.peakRating ?? p.rating, nextRating),
        fitness: nextFitness,
        motivation: nextMotivation,
        value: calculatePlayerValue(nextRating, nextAge),
        wage: calculatePlayerWage(nextRating),
        goals: 0,
        assists: 0,
        appearances: 0,
        yellowCards: 0,
        redCards: 0,
        suspendedMatches: 0,
        cleanSheets: 0,
        matchRatingSum: 0,
        internationalGoals: 0,
        internationalAssists: 0,
        internationalCallUp: false,
        fatigue: 12,
        sharpness: 82,
        injury: undefined,
        contractYears: Math.max(1, (p.contractYears ?? 3) - 1),
        monthsAtClub: Number((getPlayerMonths(p) + OFFSEASON_MONTHS_STEP).toFixed(1)),
      };
    });

    const newBudget =
      id === state.userClubId
        ? club.budget + boardEval.prizeMoney + sponsorBonus
        : club.budget;
    const prevTactics = ensureClubTactics(club);
    const nextSquadLineup = autoPickLineup(updatedSquad, club.formation);
    const top11Avg = Math.round(
      nextSquadLineup.slice(0, 11).reduce((s, p) => s + p.rating, 0) /
        Math.max(1, Math.min(11, nextSquadLineup.length))
    );
    agedClubs[id] = {
      ...club,
      baseOvr: Math.max(62, Math.min(93, top11Avg)),
      budget: newBudget,
      squad: nextSquadLineup,
      tactics: {
        ...prevTactics,
        lastTacticalTrainingMatchday: 0,
      },
    };
  }

  const nextSeason = state.season + 1;
  const nextLeagueFixtures: Partial<Record<LeagueId, Fixture[]>> = {};
  for (const l of LEAGUES) {
    const lid = l.id as LeagueId;
    nextLeagueFixtures[lid] = generateDoubleRoundRobin(getClubsForLeague(agedClubs, lid));
  }
  const nextFixtures =
    nextLeagueFixtures[state.leagueId] ??
    generateDoubleRoundRobin(getClubsForLeague(agedClubs, state.leagueId));
  const retiredNames = new Set(retirementOutcome.retiredPlayers.map((r) => r.playerName));
  const nextMarket = generateWeeklyMarket(
    agedClubs,
    state.userClubId,
    1,
    nextSeason,
    rng,
    retiredNames
  );

  // System 2: Record season archive & trophy cabinet into club histories
  const nextClubHistories = recordSeasonEndClubHistories(
    state.clubHistories ?? buildInitialClubHistories(agedClubs, retirementOutcome.hallOfFame),
    agedClubs,
    standings,
    state.season,
    state.userClubId
  );

  // System 8: Advance youth academy prospects & intake
  const nextYouthAcademy = state.youthAcademy
    ? advanceYouthAcademySeason(state.youthAcademy, agedClubs[state.userClubId], nextSeason, rng)
    : createInitialYouthAcademy(agedClubs[state.userClubId], nextSeason, rng);

  // System 6: Update club reputations & valuations for season finishes
  const nextReputations = updateReputationsAtSeasonEnd(
    state.clubReputations ??
      buildInitialClubReputations(agedClubs, nextClubHistories, state.userClubId, mgmt, nextYouthAcademy.facilityLevel),
    agedClubs,
    standings,
    state.userClubId,
    mgmt,
    nextYouthAcademy.facilityLevel
  );
  // Refresh user club valuation after budget & prize money updates
  if (nextReputations[state.userClubId]) {
    const r = nextReputations[state.userClubId];
    nextReputations[state.userClubId] = {
      ...r,
      clubValuation: calculateClubValuation(agedClubs[state.userClubId], r, mgmt, nextYouthAcademy.facilityLevel),
      financialStability: calculateFinancialStability(agedClubs[state.userClubId]),
    };
  }

  // System 3: Fan reaction to winning title / meeting or missing objective
  const nextFans = { ...(state.fans ?? buildInitialFanStates(agedClubs)) };
  if (nextFans[state.userClubId]) {
    nextFans[state.userClubId] = applyFanActionReaction(
      nextFans[state.userClubId],
      wonTitle ? 18 : boardEval.verdict === 'PASSED' ? 8 : -10,
      wonTitle
        ? `CHAMPIONS! Supporters flood the streets to celebrate the Season ${state.season} title!`
        : boardEval.verdict === 'PASSED'
          ? `Fans pleased with Season ${state.season} finish (#${userRow.rank}).`
          : `Supporters demand improvement after finishing #${userRow.rank} in Season ${state.season}.`,
      wonTitle
        ? `قهرمان لیگ! هواداران جشن قهرمانی فصل ${state.season} را برپا کردند!`
        : boardEval.verdict === 'PASSED'
          ? `هواداران از رتبه ${userRow.rank} در فصل ${state.season} رضایت دارند.`
          : `هواداران پس از رتبه ${userRow.rank} در فصل ${state.season} خواستار تغییرات جدی هستند.`,
      state.season,
      18
    );
  }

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

  // Ensure Annual Awards Ceremony was archived for the closing season
  const alreadyHeldCeremony = state.globalAwards?.ceremonyHistory.some(
    (c) => c.season === state.season
  );
  const ceremonySource = alreadyHeldCeremony
    ? {
        globalAwards: state.globalAwards!,
        userClubAwardsCount:
          state.globalAwards?.latestCeremony?.awards.filter((a) => a.winner.isUserClubPlayer)
            .length ?? 0,
      }
    : runAnnualAwardsCeremony(state, champion.clubId, ensureManagerProfile(state));

  // Roll over International Competitions to Season N+1 using final domestic standings
  const prevIntl =
    state.internationalCompetitions ??
    createInitialInternationalCompetitions(agedClubs, state.leagueId, state.userClubId, state.season);
  const userContinentalWins = Object.values(prevIntl.editions).filter(
    (ed) => ed.championId === state.userClubId
  );
  const nextIntl = startNextSeasonInternationalCompetitions(
    prevIntl,
    agedClubs,
    state.leagueId,
    state.userClubId,
    nextSeason,
    standings.map((r) => ({ clubId: r.clubId, rank: r.rank }))
  );

  // Record Manager's closed-season summary & career history
  const seasonTrophies: string[] = [
    ...(wonTitle ? [`${leagueDef.name} Champion`] : []),
    ...userContinentalWins.map((ed) => ed.competitionId.toUpperCase()),
  ];
  const nextManager = recordManagerSeasonSummary(
    ensureManagerProfile(state),
    {
      season: state.season,
      clubId: state.userClubId,
      clubName: userClub.name,
      leagueName: leagueDef.name,
      finalRank: userRow.rank,
      trophies: seasonTrophies,
      internationalResult: prevIntl.editions.ucl.userParticipating
        ? `UCL: ${prevIntl.editions.ucl.userStatus ?? 'Played'}`
        : prevIntl.editions.uel.userParticipating
          ? `UEL: ${prevIntl.editions.uel.userStatus ?? 'Played'}`
          : prevIntl.editions.uecl.userParticipating
            ? `UECL: ${prevIntl.editions.uecl.userStatus ?? 'Played'}`
            : undefined,
      highlight: wonTitle
        ? `Won ${leagueDef.name} (${userRow.points} pts)`
        : `Finished #${userRow.rank} in ${leagueDef.name} (${userRow.won}W-${userRow.drawn}D-${userRow.lost}L)`,
      highlightFa: wonTitle
        ? `قهرمانی در ${leagueDef.name} با ${userRow.points} امتیاز`
        : `رتبه ${userRow.rank} در ${leagueDef.name} (${userRow.won} برد، ${userRow.drawn} مساوی، ${userRow.lost} باخت)`,
    },
    wonTitle === 1,
    userContinentalWins.length,
    ceremonySource.userClubAwardsCount
  );

  const refreshedGlobalAwards = {
    ...ceremonySource.globalAwards,
    currentRankings: computeGlobalRankings(
      agedClubs,
      state.userClubId,
      nextSeason,
      nextIntl,
      undefined,
      1
    ),
  };

  const agedAbroadPlayers = (state.abroadPlayers ?? []).map((p) => {
    const nextAge = p.age + 1;
    const delta = nextAge <= 25 ? (rng() < 0.4 ? 1 : 0) : nextAge >= 32 ? (rng() < 0.4 ? -1 : 0) : 0;
    const nextRating = Math.max(66, Math.min(92, p.rating + delta));
    return {
      ...p,
      age: nextAge,
      rating: nextRating,
      value: calculatePlayerValue(nextRating, nextAge),
      wage: calculatePlayerWage(nextRating),
      goals: 0,
      assists: 0,
      appearances: 0,
    };
  });

  const prevNt = state.nationalTeam;
  let nextNationalTeam = prevNt;
  if (prevNt?.activeNationCode) {
    nextNationalTeam = {
      ...prevNt,
      contractYearsRemaining: Math.max(1, prevNt.contractYearsRemaining - 1),
      lastCampMatchday: 0,
      activeTournaments: buildSeasonalNationalTournaments(prevNt.activeNationCode, nextSeason),
      friendlies: [],
    };
  }

  let nextSeasonState: CareerState = {
    ...state,
    season: nextSeason,
    matchday: 1,
    clubs: ensureAllMlsClubsHaveConferencesAndDps(agedClubs),
    fixtures: nextFixtures,
    leagueFixtures: nextLeagueFixtures,
    transferMarket: [
      ...nextMarket,
      ...afterLoans.transferMarket.filter(
        (t) =>
          t.id.startsWith('mkt-ret-') &&
          !nextMarket.some((nm) => nm.player.id === t.player.id)
      ),
    ],
    finances: [...newFinances, ...state.finances],
    history: [historyEntry, ...state.history],
    seasonComplete: false,
    lastMatchdayResults: [],
    hallOfFame: retirementOutcome.hallOfFame,
    retiredPlayers: retirementOutcome.retiredPlayers,
    retirementNotifications: retirementOutcome.notifications,
    trophiesWon: (state.trophiesWon ?? 0) + wonTitle,
    clubHistories: nextClubHistories,
    fans: nextFans,
    activeLoans: afterLoans.activeLoans ?? [],
    loanHistory: afterLoans.loanHistory ?? state.loanHistory ?? [],
    notifications: afterLoans.notifications ?? state.notifications ?? [],
    clubReputations: nextReputations,
    youthAcademy: nextYouthAcademy,
    dressingRoom: buildDressingRoom(
      agedClubs[state.userClubId],
      state.dressingRoom
        ? {
            ...state.dressingRoom,
            relationships: state.dressingRoom.relationships.map((r) => ({
              ...r,
              lastActionMatchday: undefined,
              refusedUntilMatchday: undefined,
            })),
            actionsMatchday: 1,
            actionsUsedThisMatchday: 0,
            lastTeamBuildingMatchday: undefined,
            lastSupportedInjuredMatchday: undefined,
          }
        : undefined,
      nextSeason,
      1
    ),
    manager: nextManager,
    internationalCompetitions: nextIntl,
    globalAwards: refreshedGlobalAwards,
    transferOffers: (state.transferOffers ?? []).map((o) =>
      o.status === 'pending' || o.status === 'countered' ? { ...o, status: 'expired' as const } : o
    ),
    clubManagement: {
      ...mgmt,
      lastEventMatchday: 0,
      activeSponsor: {
        ...activeSponsor,
        seasonsRemaining: nextSponsorRemaining,
      },
    },
    abroadPlayers: agedAbroadPlayers,
    domesticCups: createInitialDomesticCups(agedClubs, nextSeason, state.userClubId, rng),
    mlsPlayoffs: undefined,
    stockMarket: ensureStockMarketState(state),
    nationalTeam: nextNationalTeam,
  };

  nextSeasonState = generateManagerJobOffers(nextSeasonState, rng);
  nextSeasonState = generateNationalTeamJobOffers(nextSeasonState, rng).state;
  return nextSeasonState;
}

export function markNotificationsRead(state: CareerState, notificationId?: string): CareerState {
  const current = state.notifications ?? [];
  if (current.length === 0) return state;
  return {
    ...state,
    notifications: current.map((n) =>
      !notificationId || n.id === notificationId ? { ...n, read: true } : n
    ),
  };
}

export function applySquadManagementPreferences(
  state: CareerState,
  patch: {
    autoLineupEnabled?: boolean;
    squadRotationEnabled?: boolean;
    autoSubMinorInjuries?: boolean;
  }
): CareerState {
  const autoLineupEnabled =
    patch.autoLineupEnabled !== undefined ? patch.autoLineupEnabled : Boolean(state.autoLineupEnabled);
  const squadRotationEnabled =
    patch.squadRotationEnabled !== undefined ? patch.squadRotationEnabled : Boolean(state.squadRotationEnabled);
  const autoSubMinorInjuries =
    patch.autoSubMinorInjuries !== undefined
      ? patch.autoSubMinorInjuries
      : Boolean(state.autoSubMinorInjuries);

  let nextClubs = state.clubs;
  const userClub = state.clubs[state.userClubId];
  if (userClub && autoLineupEnabled) {
    const recommended = recommendBestFormationForSquad(userClub.squad, userClub.formation);
    const chosenFormation = recommended.formation ? userClub.formation : userClub.formation;
    nextClubs = {
      ...state.clubs,
      [userClub.id]: {
        ...userClub,
        squad: autoPickLineup(userClub.squad, chosenFormation, {
          preferRotation: squadRotationEnabled,
        }),
      },
    };
  }

  return {
    ...state,
    clubs: nextClubs,
    autoLineupEnabled,
    squadRotationEnabled,
    autoSubMinorInjuries,
  };
}

export interface PostMatchFlowResolution {
  state: CareerState;
  nextTab: 'dashboard';
  openSeasonEnd: boolean;
}

export function resolvePostMatchTransition(
  prevState: CareerState,
  target:
    | { kind: 'domestic' }
    | { kind: 'international'; matchId: string }
    | { kind: 'mls-playoff'; matchId: string }
    | { kind: 'domestic-cup'; matchId: string }
    | { kind: 'national-team'; matchId: string },
  result: LiveMatchState,
  rng: () => number = Math.random
): PostMatchFlowResolution {
  let nextState: CareerState;
  if (target.kind === 'international') {
    nextState = commitInternationalMatch(prevState, target.matchId, result, rng);
  } else if (target.kind === 'mls-playoff') {
    nextState = commitMlsPlayoffMatch(prevState, target.matchId, result, rng);
  } else if (target.kind === 'domestic-cup') {
    nextState = commitDomesticCupMatch(prevState, target.matchId, result, rng);
  } else if (target.kind === 'national-team') {
    nextState = commitNationalTeamMatch(prevState, target.matchId, result, rng);
  } else {
    nextState = commitMatchday(prevState, result, rng);
  }

  const openSeasonEnd = Boolean(
    nextState.seasonComplete &&
      !getNextPlayableUserInternationalMatch(nextState) &&
      !getNextPlayableMlsPlayoffMatch(nextState)
  );

  return {
    state: nextState,
    nextTab: 'dashboard',
    openSeasonEnd,
  };
}

export function formatMoney(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}€${(abs / 1_000_000_000).toFixed(2)}B`;
  }
  if (abs >= 1_000_000) {
    return `${sign}€${(abs / 1_000_000).toFixed(1)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}€${Math.round(abs / 1_000)}K`;
  }
  return `${sign}€${abs}`;
}

export function formatCompactMoney(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    const val = (abs / 1_000_000_000).toFixed(2).replace(/\.?0+$/, '');
    return `${sign}€${val}B`;
  }
  if (abs >= 1_000_000) {
    const decimals = abs >= 10_000_000 ? 0 : 1;
    const raw = (abs / 1_000_000).toFixed(decimals);
    const val = raw.endsWith('.0') ? raw.slice(0, -2) : raw;
    return `${sign}€${val}M`;
  }
  if (abs >= 1_000) {
    return `${sign}€${Math.round(abs / 1_000)}K`;
  }
  return `${sign}€${Math.round(abs)}`;
}
