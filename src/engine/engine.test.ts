import test from 'node:test';
import assert from 'node:assert/strict';
import {
  estimateMatchdayTicketForecast,
  getStadiumCapacity,
  getWeeklyCommercialBreakdown,
  hostStadiumEvent,
  selectClubSponsor,
  setTicketPriceTier,
  upgradeCommercialFacility,
  upgradeStadium,
} from './clubOps';
import { buildAllClubs, getActiveLeagues, getClubsForLeague, getDatabaseSummary, LEAGUES } from './data';
import {
  autoPickLineup,
  deduplicateSquadPlayers,
  FORMATION_LIST,
  FORMATIONS,
  getEffectivePlayerRating,
  getHarmonyEffectiveRating,
  getSlotRoleFit,
  getTeamLineRatings,
  isPlayerOutOfPosition,
  recommendBestFormationForSquad,
  swapSquadPlayers,
} from './formations';
import {
  getHallOfFameEligibility,
  inductPlayerToHallOfFame,
  retireShirtNumber,
} from './hallOfFame';
import {
  getClubHarmony,
  getPlayerChemistryBonus,
  getPlayerChemistryInfo,
} from './harmony';
import {
  applyManualSubstitution,
  createLiveMatch,
  getAssisterSelectionWeight,
  selectGoalAssister,
  simulateFullFixture,
  simulateRemainingMatch,
  stepLiveMatchMinute,
} from './matchSim';
import {
  classifyDevicePerformanceTier,
  computeFrameStats,
  resolveAdaptiveBudget,
} from './performance';
import { buildSponsorContractOffer, isSponsorUnlocked, REAL_SPONSOR_BRANDS } from './sponsors';
import { generateDoubleRoundRobin } from './schedule';
import {
  advanceToNewSeason,
  buyMarketPlayer,
  commitDomesticCupMatch,
  commitInternationalMatch,
  commitMatchday,
  commitMlsPlayoffMatch,
  computeStandings,
  computeTopAssists,
  computeTopScorers,
  createNewCareer,
  evaluateBoardVerdict,
  formatCompactMoney,
  resolvePostMatchTransition,
  sellSquadPlayer,
  simulateUserInternationalMatch,
} from './season';
import {
  checkMlsIncomingSigningCompliance,
  computeMlsConferenceTables,
  getMlsRosterCompliance,
  getNextPlayableMlsPlayoffMatch,
  getNextPlayableUserDomesticCupMatch,
  toggleClubDesignatedPlayer,
} from './mlsAndCups';
import {
  acceptNationalTeamOffer,
  buildNationalTeamClubWrapper,
  buildNationalTeamMatchSimContext,
  buildSeasonalNationalTournaments,
  callUpPlayerToNationalSquad,
  commitNationalTeamMatch,
  getEligiblePlayersForNation,
  getNextPlayableNationalTeamMatch,
  negotiateNationalTeamOffer,
  resignNationalTeam,
  runNationalTeamTrainingCamp,
} from './nationalTeamEngine';
import {
  OWNER_SPONSOR_PACKAGES,
  appointOwnedClubManager,
  applyOwnerControlsMatchdayEffects,
  approveOwnedClubSponsor,
  buyClubShares,
  computePersonalCapitalInjectionAmount,
  confirmTakeoverDeal,
  hasClubControllingOwnership,
  hireClubDirector,
  injectPersonalCapitalToOwnedClub,
  initiateTakeoverNegotiation,
  investOwnedClubInfrastructure,
  repayOwnedClubDebt,
  sellClubShares,
  submitTakeoverOffer,
  toggleOwnerCoachRole,
} from './stockMarketEngine';
import {
  buildBroadcastCommentaryLine,
  buildSpokenCommentaryLine,
  computeGoalSituationTag,
} from './commentary';
import {
  CommentaryQueueManager,
  DEFAULT_MATCH_SPEED_SETTINGS,
  estimateSpeechDurationMs,
  formatMatchSpeedMultiplier,
  getAdaptiveTickDelayMs,
  getEventCommentaryPriority,
  getNextMatchSpeedMultiplier,
  MATCH_SPEED_MULTIPLIERS,
  MATCH_SPEED_OPTIONS,
  normalizeMatchSpeedSettings,
  resolveMatchSpeedConfig,
  shouldSpeakEventAtSpeed,
} from './commentarySync';
import {
  EN_DICT,
  FA_DICT,
  formatFormLetter,
  formatRankOrdinal,
  translate,
  translateAtmosphereLabel,
  translateLeagueName,
  translateObjective,
} from './i18n';
import {
  assignMatchReferee,
  buildRefereeMatchReport,
  evaluateFoulDecision,
  evaluateGoalVarCheck,
  evaluatePenaltyIncident,
  REFEREE_POOL,
} from './referees';
import { updateClubHistoriesAfterMatchday } from './clubHistory';
import {
  applyFanActionReaction,
  findRivalry,
  getFanAttendanceMultiplier,
  updateFanStateAfterMatch,
  updateRivalriesAfterMatch,
} from './fansAndRivals';
import {
  calculateClubValuation,
  upgradeTrainingFacility,
} from './clubGrowth';
import {
  applyLiveTacticToClub,
  computeAdvancedTacticModifiers,
  computeTacticalMatchupModifiers,
  deriveInitialLiveTactic,
  LIVE_MATCH_TACTICS,
  runTacticalTrainingSession,
  setClubTrainingIntensity,
  updateClubTacticalSetup,
  updateSlotInstruction,
} from './tacticsEngine';
import {
  acceptManagerJobOffer,
  buildManagerPressHeadline,
  extendManagerContract,
  generateManagerJobOffers,
  getManagerFullName,
  negotiateManagerJobOffer,
  rejectManagerJobOffer,
  simulateAiManagerMovements,
  updateManagerProfile,
} from './managerEngine';
import {
  ensurePlayerNationalityProfile,
  getCountryInfo,
  simulateInternationalWindow,
} from './nationality';
import {
  getInterestedClubsForPlayer,
  processMatchdayTransferRequestsAndOffers,
  resolvePlayerTransferRequest,
  respondToIncomingOffer,
  respondToOutgoingCounteroffer,
  searchAllWorldPlayers,
  setUserPlayerAvailability,
  submitOutgoingTransferOffer,
  toggleShortlistPlayer,
} from './transferRequests';
import {
  buildInternationalMatchSimContext,
  getNextPlayableUserInternationalMatch,
  getUpcomingUserInternationalMatches,
  INTERNATIONAL_COMPETITIONS,
  INTERNATIONAL_COMPETITION_LIST,
  resolvePlayableInternationalClub,
} from './internationalCompetitions';
import {
  computeGlobalRankings,
  evaluateProjectedAwards,
  GLOBAL_AWARD_LIST,
} from './awardsEngine';
import type { CareerState } from './types';
import {
  promoteYouthProspect,
  scoutYouthRegion,
  simulateYouthMatchday,
  upgradeYouthAcademy,
} from './youthAcademy';
import {
  applyDepartureMoraleImpact,
  buildDressingRoom,
  createPlayerInjury,
  setPlayerRehabPlan,
  setTeamCaptain,
  updateSquadMoraleAfterMatch,
} from './injuriesAndMorale';
import {
  advanceRelationshipsAfterMatch,
  arrangePairMeeting,
  assignPairTraining,
  computePersonalityCompatibility,
  ensurePlayerTraits,
  getOrBuildPairRelationship,
  getPairwiseMatchEffects,
  levelToRelationshipStatus,
  organizeTeamBuilding,
  requestLeadershipIntervention,
  resolveRelationshipEventChoice,
  sendTeammateSupport,
  talkToPlayerInPair,
} from './relationshipsEngine';
import {
  evaluateContractOffer,
  exerciseLoanBuyOption,
  extendLoanDeal,
  loanOutSquadPlayer,
  negotiateMarketTransfer,
  processMatchdayLoanChecks,
  recallLoanedOutPlayer,
  simulateAiTransferActivity,
  updateSquadTransferRequests,
} from './transfersEngine';
import {
  clearPendingCareerSave,
  flushPendingCareerSave,
  migrateCareerState,
  scheduleSaveCareer,
} from './storage';
import {
  computePerformanceRatio,
  computeRetirementInclination,
  createIconicVeteranPlayer,
  ensurePlayerCareerProfile,
  evaluatePlayerRetirementDecision,
  processEndOfSeasonRetirements,
  processMidSeasonRetirementCheck,
  shouldInductRetiredPlayerToHallOfFame,
} from './retirement';
import { generateWeeklyMarket } from './season';
import {
  CrowdVariationTracker,
  DEFAULT_AUDIO_SETTINGS,
  deriveAudioCuesForEvent,
  getChantStyleForLeague,
  getMatchAtmosphereProfile,
  isClubDerby,
  normalizeAudioSettings,
} from './stadiumAudioLogic';
import { buildTeamProfileSummary, getClubHistoricalMeta } from './teamProfiles';

function makeSeededRng(seed = 42): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

test('database has 8 leagues, 10 clubs each, and 21-player squads', () => {
  assert.equal(LEAGUES.length, 8);
  const clubs = buildAllClubs();
  const allClubs = Object.values(clubs);
  assert.equal(allClubs.length, 80);

  for (const league of LEAGUES) {
    const lc = getClubsForLeague(clubs, league.id);
    assert.equal(lc.length, 10, `Expected 10 clubs in ${league.name}`);
    for (const club of lc) {
      assert.ok(
        club.squad.length >= 21 && club.squad.length <= 22,
        `Expected 21-22 players in ${club.name}, got ${club.squad.length}`
      );
      for (const p of club.squad) {
        assert.ok(p.rating >= 64 && p.rating <= 95);
        assert.ok(p.age >= 16 && p.age <= 45);
        assert.ok(p.value > 0);
        assert.equal(p.goals, 0);
      }
    }
    // Stronger club should have >= budget and <= targetMaxRank than weakest club
    assert.ok(lc[0].budget > lc[9].budget);
    assert.ok(lc[0].objective.targetMaxRank < lc[9].objective.targetMaxRank);
  }
});

test('double round-robin produces 18 matchdays with balanced home/away pairs', () => {
  const clubs = buildAllClubs();
  const pl = getClubsForLeague(clubs, 'premier-league');
  const fixtures = generateDoubleRoundRobin(pl);

  assert.equal(fixtures.length, 90);
  const pairCounts = new Map<string, number>();
  for (const fx of fixtures) {
    assert.notEqual(fx.homeClubId, fx.awayClubId);
    const key = `${fx.homeClubId}->${fx.awayClubId}`;
    pairCounts.set(key, (pairCounts.get(key) ?? 0) + 1);
  }
  // 10 * 9 = 90 ordered pairs, each appearing exactly once
  assert.equal(pairCounts.size, 90);
  for (const count of pairCounts.values()) {
    assert.equal(count, 1);
  }
});

test('formations, tap-to-swap, position penalties, and mentality modifiers work', () => {
  for (const f of FORMATION_LIST) {
    assert.equal(FORMATIONS[f].length, 11);
  }

  const clubs = buildAllClubs();
  const rma = { ...clubs['rma'] };
  const swapped = swapSquadPlayers(rma.squad, 9, 15);
  assert.equal(swapped[9].id, rma.squad[15].id);
  assert.equal(swapped[15].id, rma.squad[9].id);

  // Out-of-position penalty: striker in GK slot
  const gk = rma.squad[0];
  const st = rma.squad.find((p) => p.position === 'FWD')!;
  assert.equal(getEffectivePlayerRating(gk, 'GK'), gk.rating);
  assert.ok(getEffectivePlayerRating(st, 'GK') < st.rating - 15);

  const attackingRates = getTeamLineRatings({ ...rma, mentality: 'attacking' });
  const defensiveRates = getTeamLineRatings({ ...rma, mentality: 'defensive' });
  assert.ok(attackingRates.attack > defensiveRates.attack);
  assert.ok(defensiveRates.defense > attackingRates.defense);

  const repicked = autoPickLineup(rma.squad, '5-4-1');
  assert.equal(repicked.length, 21);
});

test('live match simulation steps 1..90 and produces valid stats', () => {
  const rng = makeSeededRng(1234);
  const career = createNewCareer('la-liga', 'fcb', rng);
  const fx = career.fixtures.find((f) => f.matchday === 1)!;
  let live = createLiveMatch(fx, career.clubs[fx.homeClubId], career.clubs[fx.awayClubId]);

  live = stepLiveMatchMinute(live, career.clubs[fx.homeClubId], career.clubs[fx.awayClubId], rng);
  assert.equal(live.minute, 1);
  assert.equal(live.finished, false);

  live = simulateRemainingMatch(
    live,
    career.clubs[fx.homeClubId],
    career.clubs[fx.awayClubId],
    rng
  );
  assert.equal(live.minute, 90);
  assert.equal(live.finished, true);
  assert.ok(live.homeOnTarget <= live.homeShots);
  assert.ok(live.awayOnTarget <= live.awayShots);
  assert.ok(live.events.some((e) => e.type === 'fulltime'));
});

test('transfer buy/sell and full 18-matchday season end + new season aging', () => {
  const rng = makeSeededRng(999);
  let career = createNewCareer('liga-portugal', 'scp', rng);

  // Buy a player
  const initialBudget = career.clubs['scp'].budget;
  const affordable = career.transferMarket.find((t) => t.askingPrice <= initialBudget);
  assert.ok(affordable, 'Should find at least one affordable target');
  const buyRes = buyMarketPlayer(career, affordable.id);
  assert.equal(buyRes.error, undefined);
  career = buyRes.state;
  assert.equal(career.clubs['scp'].squad.length, 22);
  assert.equal(career.clubs['scp'].budget, initialBudget - affordable.askingPrice);
  assert.equal(career.clubs['scp'].squad[21].monthsAtClub, 0);

  // Sell a bench player
  const benchPlayer = career.clubs['scp'].squad[21];
  const sellRes = sellSquadPlayer(career, benchPlayer.id);
  assert.equal(sellRes.error, undefined);
  career = sellRes.state;
  assert.equal(career.clubs['scp'].squad.length, 21);

  // Simulate all 18 matchdays
  for (let md = 1; md <= 18; md++) {
    const userFx = career.fixtures.find(
      (f) => f.matchday === md && (f.homeClubId === 'scp' || f.awayClubId === 'scp')
    )!;
    const live = simulateRemainingMatch(
      createLiveMatch(userFx, career.clubs[userFx.homeClubId], career.clubs[userFx.awayClubId]),
      career.clubs[userFx.homeClubId],
      career.clubs[userFx.awayClubId],
      rng
    );
    career = commitMatchday(career, live, rng);
  }

  assert.equal(career.seasonComplete, true);
  const leagueClubs = getClubsForLeague(career.clubs, 'liga-portugal');
  const table = computeStandings(leagueClubs, career.fixtures);
  assert.equal(table.length, 10);
  for (const row of table) {
    assert.equal(row.played, 18);
  }
  const scorers = computeTopScorers(leagueClubs, 5);
  assert.ok(scorers[0].player.goals > 0);

  const userRow = table.find((r) => r.clubId === 'scp')!;
  const verdict = evaluateBoardVerdict(career.clubs['scp'], userRow.rank);
  assert.ok(['PASSED', 'WARNING', 'SACKED'].includes(verdict.verdict));

  const prevAge = career.clubs['scp'].squad[0].age;
  const prevMonths = career.clubs['scp'].squad[0].monthsAtClub;
  const nextSeason = advanceToNewSeason(career, rng);
  assert.equal(nextSeason.season, 2);
  assert.equal(nextSeason.matchday, 1);
  assert.equal(nextSeason.seasonComplete, false);
  assert.equal(nextSeason.history.length, 1);
  assert.equal(nextSeason.fixtures.length, 90);
  const samePlayer = nextSeason.clubs['scp'].squad.find(
    (p) => p.name === career.clubs['scp'].squad[0].name
  )!;
  assert.equal(samePlayer.age, prevAge + 1);
  assert.equal(samePlayer.goals, 0);
  assert.ok(samePlayer.monthsAtClub >= 12, 'Retained player should reach 1 Year+ together by Season 2');
  assert.equal(samePlayer.monthsAtClub, prevMonths + 3);
});

test('team harmony chemistry tiers boost ratings and reward squad continuity', () => {
  assert.equal(getPlayerChemistryBonus(0), 0);
  assert.equal(getPlayerChemistryBonus(1), 1);
  assert.equal(getPlayerChemistryBonus(5.5), 1);
  assert.equal(getPlayerChemistryBonus(6), 2);
  assert.equal(getPlayerChemistryBonus(11.5), 2);
  assert.equal(getPlayerChemistryBonus(12), 3);
  assert.equal(getPlayerChemistryBonus(24), 4);

  const clubs = buildAllClubs();
  const baseClub = clubs['ars'];
  const freshSquadClub = {
    ...baseClub,
    squad: baseClub.squad.map((p) => ({ ...p, monthsAtClub: 0 })),
  };
  const sixMonthClub = {
    ...baseClub,
    squad: baseClub.squad.map((p) => ({ ...p, monthsAtClub: 6 })),
  };
  const oneYearClub = {
    ...baseClub,
    squad: baseClub.squad.map((p) => ({ ...p, monthsAtClub: 12 })),
  };

  const freshRates = getTeamLineRatings(freshSquadClub);
  const sixRates = getTeamLineRatings(sixMonthClub);
  const yearRates = getTeamLineRatings(oneYearClub);

  assert.equal(sixRates.overall, freshRates.overall + 2);
  assert.equal(yearRates.overall, freshRates.overall + 3);
  assert.ok(yearRates.attack > sixRates.attack && sixRates.attack > freshRates.attack);
  assert.ok(yearRates.defense > sixRates.defense && sixRates.defense > freshRates.defense);

  const yearHarmony = getClubHarmony(oneYearClub);
  const freshHarmony = getClubHarmony(freshSquadClub);
  assert.ok(yearHarmony.harmonyScore > freshHarmony.harmonyScore);
  assert.equal(yearHarmony.avgBonus, 3);
  assert.equal(freshHarmony.avgBonus, 0);
  assert.equal(getPlayerChemistryInfo(oneYearClub.squad[0]).tier, 'strong');
  assert.equal(
    getHarmonyEffectiveRating(oneYearClub.squad[0], 'GK'),
    Math.min(99, oneYearClub.squad[0].rating + 3)
  );
});

test('club management stadium, tickets, events, sponsors, and merch generate healthy income', () => {
  const rng = makeSeededRng(777);
  let career = createNewCareer('premier-league', 'ars', rng);
  const startCap = getStadiumCapacity(career.clubManagement);

  // Upgrade stadium
  const upgStad = upgradeStadium(career);
  assert.equal(upgStad.error, undefined);
  career = upgStad.state;
  assert.equal(career.clubManagement.stadiumLevel, 2);
  assert.ok(getStadiumCapacity(career.clubManagement) > startCap);

  // Ticket pricing & demand forecast
  const leagueClubs = getClubsForLeague(career.clubs, 'premier-league');
  const standings = computeStandings(leagueClubs, career.fixtures);
  const topOpponent = career.clubs['mci'];
  const stdForecast = estimateMatchdayTicketForecast(
    career.clubs['ars'],
    career.clubManagement,
    standings,
    topOpponent,
    'standard'
  );
  const vipForecast = estimateMatchdayTicketForecast(
    career.clubs['ars'],
    career.clubManagement,
    standings,
    topOpponent,
    'vip'
  );
  assert.ok(stdForecast.fillRate > vipForecast.fillRate);
  assert.ok(vipForecast.projectedGateIncome > 0);
  career = setTicketPriceTier(career, 'premium');
  assert.equal(career.clubManagement.ticketTier, 'premium');

  // Host stadium event + cooldown check
  const budgetBeforeEvent = career.clubs['ars'].budget;
  const evt1 = hostStadiumEvent(career, 'music-concert');
  assert.equal(evt1.error, undefined);
  assert.ok((evt1.netProfit ?? 0) > 0);
  career = evt1.state;
  assert.equal(career.clubs['ars'].budget, budgetBeforeEvent + (evt1.netProfit ?? 0));
  const evt2 = hostStadiumEvent(career, 'charity-cup');
  assert.ok(evt2.error, 'Second event on same matchday should be blocked by cooldown');

  // Negotiate real-world sponsor & upgrade merch/hospitality
  const spRes = selectClubSponsor(career, 'emirates', 2);
  assert.equal(spRes.error, undefined);
  career = spRes.state;
  assert.equal(career.clubManagement.activeSponsor.brandName, 'Emirates');
  assert.equal(career.clubManagement.activeSponsor.contractSeasons, 2);
  const beforeMerch = getWeeklyCommercialBreakdown(career.clubs['ars'], career.clubManagement);
  const merchRes = upgradeCommercialFacility(career, 'merch');
  assert.equal(merchRes.error, undefined);
  career = merchRes.state;
  const hospRes = upgradeCommercialFacility(career, 'hospitality');
  assert.equal(hospRes.error, undefined);
  career = hospRes.state;
  const afterMerch = getWeeklyCommercialBreakdown(career.clubs['ars'], career.clubManagement);
  assert.ok(afterMerch.totalGuaranteed > beforeMerch.totalGuaranteed);

  // Simulate 1 matchday and confirm commercial + matchday entries exist and keep budget healthy
  const budgetBeforeMd = career.clubs['ars'].budget;
  const fx = career.fixtures.find(
    (f) => f.matchday === 1 && (f.homeClubId === 'ars' || f.awayClubId === 'ars')
  )!;
  const live = simulateRemainingMatch(
    createLiveMatch(fx, career.clubs[fx.homeClubId], career.clubs[fx.awayClubId]),
    career.clubs[fx.homeClubId],
    career.clubs[fx.awayClubId],
    rng
  );
  career = commitMatchday(career, live, rng);
  assert.ok(career.finances.some((f) => f.category === 'Commercial & Sponsors'));
  assert.ok(career.clubs['ars'].budget > budgetBeforeMd);
});

test('hall of fame legends, player induction, and retired shirt number enforcement', () => {
  const rng = makeSeededRng(2026);
  let career = createNewCareer('premier-league', 'ars', rng);

  // Seeded legends exist across all clubs & pre-retired numbers are excluded from squads
  assert.ok((career.hallOfFame['ars'] ?? []).length >= 2);
  const mciRetired = new Set(career.retiredNumbers['mci'] ?? []);
  assert.ok(mciRetired.has(23), 'Manchester City #23 Marc-Vivien Foé should be pre-retired');
  for (const p of career.clubs['mci'].squad) {
    assert.ok(!mciRetired.has(p.shirtNumber), 'Active player must never wear retired #23');
  }

  // Unique shirt numbers across squad
  const arsNums = career.clubs['ars'].squad.map((p) => p.shirtNumber);
  assert.equal(new Set(arsNums).size, arsNums.length);

  // Retiring Thierry Henry #14 should lock #14 and reassign any active wearer
  const henry = career.hallOfFame['ars'].find((e) => e.playerName === 'Thierry Henry')!;
  const retireRes = retireShirtNumber(career, henry.id);
  assert.equal(retireRes.error, undefined);
  career = retireRes.state;
  assert.ok(career.retiredNumbers['ars'].includes(14));
  assert.ok(career.clubs['ars'].squad.every((p) => p.shirtNumber !== 14));

  // New market signing must also avoid retired #14
  const target = career.transferMarket[0];
  if (career.clubs['ars'].budget < target.askingPrice) {
    career.clubs['ars'].budget = target.askingPrice + 5_000_000;
  }
  const buyRes = buyMarketPlayer(career, target.id);
  assert.equal(buyRes.error, undefined);
  career = buyRes.state;
  const newest = career.clubs['ars'].squad[career.clubs['ars'].squad.length - 1];
  assert.notEqual(newest.shirtNumber, 14);

  // Inducting an active squad player after meeting 10+ appearances milestone
  const star = career.clubs['ars'].squad[9];
  assert.equal(getHallOfFameEligibility(star, career).eligible, false);
  career.clubs['ars'].squad[9] = { ...star, appearances: 12, goals: 9, assists: 4 };
  assert.equal(getHallOfFameEligibility(career.clubs['ars'].squad[9], career).eligible, true);

  const indRes = inductPlayerToHallOfFame(career, star.id, true);
  assert.equal(indRes.error, undefined);
  career = indRes.state;
  assert.ok(career.hallOfFame['ars'].some((e) => e.playerName === star.name));
  assert.ok(career.retiredNumbers['ars'].includes(star.shirtNumber));
});

test('real-world sponsor tiers, 1-3 season terms, and end-of-season objective payouts', () => {
  const rng = makeSeededRng(555);
  let career = createNewCareer('premier-league', 'nfo', rng);
  const etihad = REAL_SPONSOR_BRANDS.find((b) => b.id === 'etihad')!;

  // Mid-table club cannot sign Global Elite Etihad initially
  assert.equal(isSponsorUnlocked(etihad, career.clubs['nfo'], 0), false);
  const lockedAttempt = selectClubSponsor(career, 'etihad', 2);
  assert.ok(lockedAttempt.error);

  // Stronger club (Real Madrid) unlocks Etihad and earns higher terms for 3-year deal
  const rmaCareer = createNewCareer('la-liga', 'rma', rng);
  const rmaClub = rmaCareer.clubs['rma'];
  const offer1 = buildSponsorContractOffer(rmaClub, 'emirates', 1, 1);
  const offer3 = buildSponsorContractOffer(rmaClub, 'emirates', 3, 1);
  assert.ok(offer3.weeklyBase > offer1.weeklyBase);
  assert.ok(offer3.signingBonus > offer1.signingBonus);
  assert.ok(offer3.objectiveBonus > offer1.objectiveBonus);

  const budgetBefore = rmaClub.budget;
  const deal = selectClubSponsor(rmaCareer, 'emirates', 3);
  assert.equal(deal.error, undefined);
  assert.equal(deal.state.clubs['rma'].budget, budgetBefore + offer3.signingBonus);
});

test('pure stadium audio settings, derby/final atmosphere, home vs away reactions, and non-repetitive crowd variations', () => {
  // AudioSettings has exactly 4 independent volume channels + muted (no commentary, announcer, music)
  const norm = normalizeAudioSettings({
    muted: true,
    crowd: 140,
    referee: -15,
    players: 52.6,
  });
  assert.deepEqual(Object.keys(norm).sort(), ['crowd', 'muted', 'players', 'referee', 'sfx']);
  assert.equal(norm.muted, true);
  assert.equal(norm.crowd, 100);
  assert.equal(norm.referee, 0);
  assert.equal(norm.players, 53);
  assert.equal(norm.sfx, DEFAULT_AUDIO_SETTINGS.sfx);

  // CrowdVariationTracker never repeats the same variation back-to-back
  const tracker = new CrowdVariationTracker();
  const rng = makeSeededRng(77);
  let prev = -1;
  for (let i = 0; i < 20; i++) {
    const next = tracker.pick('chant-home', 3, rng);
    assert.ok(next >= 0 && next < 3);
    assert.notEqual(next, prev, 'Crowd variations must not repeat immediately');
    prev = next;
  }

  // Derby & chant styles across leagues
  assert.equal(isClubDerby('ars', 'tot'), true);
  assert.equal(isClubDerby('rma', 'fcb'), true);
  assert.equal(isClubDerby('gs', 'fb'), true);
  assert.equal(isClubDerby('ars', 'bha'), false);
  assert.equal(getChantStyleForLeague('premier-league'), 'english-terrace');
  assert.equal(getChantStyleForLeague('super-lig'), 'turkish-cauldron');

  const clubs = buildAllClubs();
  const ars = clubs['ars'];
  const tot = clubs['tot'];
  const nfo = clubs['nfo'];
  const standings = [
    {
      rank: 1,
      clubId: 'ars',
      clubName: ars.name,
      shortName: ars.shortName,
      primaryColor: ars.primaryColor,
      secondaryColor: ars.secondaryColor,
      played: 15,
      won: 12,
      drawn: 2,
      lost: 1,
      gf: 34,
      ga: 11,
      gd: 23,
      points: 38,
      form: ['W', 'W', 'D', 'W', 'W'] as ('W' | 'D' | 'L')[],
    },
    {
      rank: 2,
      clubId: 'tot',
      clubName: tot.name,
      shortName: tot.shortName,
      primaryColor: tot.primaryColor,
      secondaryColor: tot.secondaryColor,
      played: 15,
      won: 11,
      drawn: 2,
      lost: 2,
      gf: 30,
      ga: 15,
      gd: 15,
      points: 35,
      form: ['W', 'D', 'W', 'W', 'L'] as ('W' | 'D' | 'L')[],
    },
    {
      rank: 7,
      clubId: 'nfo',
      clubName: nfo.name,
      shortName: nfo.shortName,
      primaryColor: nfo.primaryColor,
      secondaryColor: nfo.secondaryColor,
      played: 15,
      won: 5,
      drawn: 4,
      lost: 6,
      gf: 18,
      ga: 20,
      gd: -2,
      points: 19,
      form: ['L', 'W', 'D', 'L', 'W'] as ('W' | 'D' | 'L')[],
    },
  ];

  // Late-season title derby & championship final boost atmosphere
  const derbyProfile = getMatchAtmosphereProfile(ars, tot, 'ars', standings, 16, 18);
  const finalProfile = getMatchAtmosphereProfile(ars, nfo, 'ars', standings, 18, 18);
  const calmProfile = getMatchAtmosphereProfile(nfo, tot, 'nfo', standings, 2, 18);
  assert.equal(derbyProfile.isDerby, true);
  assert.equal(derbyProfile.isDecider, true);
  assert.equal(finalProfile.isFinal, true);
  assert.equal(derbyProfile.userVenue, 'home');
  assert.equal(derbyProfile.atmosphereLabel, 'Electric Title Derby');
  assert.equal(finalProfile.atmosphereLabel, 'Championship Final Atmosphere');
  assert.ok(derbyProfile.intensityBase > calmProfile.intensityBase);
  assert.ok(finalProfile.intensityBase > calmProfile.intensityBase);

  const mockMatch = createLiveMatch(
    {
      id: 'fx-1',
      matchday: 16,
      homeClubId: 'ars',
      awayClubId: 'tot',
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      homeShots: 0,
      awayShots: 0,
      homeOnTarget: 0,
      awayOnTarget: 0,
      homePossession: 50,
      events: [],
    },
    ars,
    tot
  );

  // Home goal -> loud celebration + player celebrations + home chants (NO PA chime, NO music, NO speech text)
  const homeGoalPlan = deriveAudioCuesForEvent(
    { minute: 22, type: 'goal', teamId: 'ars', playerName: 'Bukayo Saka', text: 'Goal!' },
    mockMatch,
    ars,
    tot,
    derbyProfile
  );
  assert.equal(homeGoalPlan.crowdReaction, 'home-explode');
  assert.equal(homeGoalPlan.crowdEnergy, 1.0);
  assert.ok(homeGoalPlan.cues.includes('goal-home'));
  assert.ok(homeGoalPlan.cues.includes('player-celebrate'));
  assert.ok(homeGoalPlan.cues.includes('ball-kick'));
  assert.equal('announcerText' in homeGoalPlan, false);
  assert.equal('commentaryText' in homeGoalPlan, false);

  // Away goal when user is home -> quiet shock + crowd shock & boos
  const opponentGoalAtHome = deriveAudioCuesForEvent(
    { minute: 38, type: 'goal', teamId: 'tot', playerName: 'Son', text: 'Goal!' },
    mockMatch,
    ars,
    tot,
    derbyProfile
  );
  assert.equal(opponentGoalAtHome.crowdReaction, 'quiet-shock');
  assert.ok(opponentGoalAtHome.crowdEnergy < 0.5);
  assert.ok(opponentGoalAtHome.cues.includes('crowd-shock'));

  // Away match: user plays away at rival stadium
  const awayProfile = getMatchAtmosphereProfile(tot, ars, 'ars', standings, 16, 18);
  assert.equal(awayProfile.userVenue, 'away');
  const awayMatch = createLiveMatch(
    {
      id: 'fx-2',
      matchday: 16,
      homeClubId: 'tot',
      awayClubId: 'ars',
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      homeShots: 0,
      awayShots: 0,
      homeOnTarget: 0,
      awayOnTarget: 0,
      homePossession: 50,
      events: [],
    },
    tot,
    ars
  );

  // User scores away -> away-roar + away chants + player celebration
  const userAwayGoal = deriveAudioCuesForEvent(
    { minute: 65, type: 'goal', teamId: 'ars', playerName: 'Bukayo Saka', text: 'Goal!' },
    awayMatch,
    tot,
    ars,
    awayProfile
  );
  assert.equal(userAwayGoal.crowdReaction, 'away-roar');
  assert.ok(userAwayGoal.cues.includes('goal-away'));
  assert.ok(userAwayGoal.cues.includes('crowd-chant-away'));
  assert.ok(userAwayGoal.cues.includes('player-celebrate'));
  assert.ok(userAwayGoal.statusMoodText.toLowerCase().includes('away section'));

  // Away win full-time -> away supporters celebrate amidst home boos (no musical fanfare)
  const awayWinState = { ...awayMatch, minute: 90, finished: true, homeGoals: 1, awayGoals: 2 };
  const awayWinFT = deriveAudioCuesForEvent(
    { minute: 90, type: 'fulltime', text: 'FT' },
    awayWinState,
    tot,
    ars,
    awayProfile
  );
  assert.equal(awayWinFT.crowdReaction, 'away-victory');
  assert.ok(awayWinFT.cues.includes('whistle-fulltime'));
  assert.ok(awayWinFT.cues.includes('crowd-victory'));
  assert.ok(awayWinFT.cues.includes('player-celebrate'));
  assert.ok(awayWinFT.cues.includes('crowd-boo'));

  // Penalty, substitution, corner, miss, woodwork, yellow card cues
  const penPlan = deriveAudioCuesForEvent(
    { minute: 70, type: 'penalty', teamId: 'ars', text: 'Penalty!' },
    awayMatch,
    tot,
    ars,
    awayProfile
  );
  assert.ok(penPlan.cues.includes('whistle-penalty'));
  assert.ok(penPlan.cues.includes('player-protest'));
  assert.ok(penPlan.cues.includes('crowd-anticipation'));

  const subPlan = deriveAudioCuesForEvent(
    { minute: 76, type: 'substitution', teamId: 'ars', playerName: 'Trossard', text: 'Sub' },
    awayMatch,
    tot,
    ars,
    awayProfile
  );
  assert.ok(subPlan.cues.includes('player-call'));
  assert.ok(subPlan.cues.includes('crowd-chant-away'));

  const cornerPlan = deriveAudioCuesForEvent(
    { minute: 58, type: 'corner', teamId: 'tot', text: 'Corner' },
    awayMatch,
    tot,
    ars,
    awayProfile
  );
  assert.ok(cornerPlan.cues.includes('crowd-anticipation'));
  assert.ok(cornerPlan.cues.includes('ball-kick'));

  const missPlan = deriveAudioCuesForEvent(
    { minute: 44, type: 'miss', teamId: 'tot', text: 'Miss' },
    awayMatch,
    tot,
    ars,
    awayProfile
  );
  assert.ok(missPlan.cues.includes('shot-miss'));
  assert.ok(missPlan.cues.includes('crowd-gasp'));

  const woodPlan = deriveAudioCuesForEvent(
    { minute: 51, type: 'woodwork', teamId: 'tot', text: 'Post!' },
    awayMatch,
    tot,
    ars,
    awayProfile
  );
  assert.ok(woodPlan.cues.includes('shot-woodwork'));
  assert.ok(woodPlan.cues.includes('crowd-gasp'));
});

test('team profile engine covers all 80 clubs, positional leaders, squad stats, and match form', () => {
  const rng = makeSeededRng(31415);
  const allClubs = buildAllClubs();
  const clubList = Object.values(allClubs);
  assert.equal(clubList.length, 80);

  // Every single club across all 8 leagues has complete historical metadata
  for (const club of clubList) {
    const meta = getClubHistoricalMeta(club);
    assert.ok(meta.founded >= 1860 && meta.founded <= 2025, `${club.name} founded year`);
    assert.ok(meta.city.length > 2, `${club.name} city`);
    assert.ok(meta.manager.length > 2, `${club.name} manager`);
    assert.ok(meta.historySummary.length > 20, `${club.name} history`);
    assert.ok(meta.achievements.length >= 1, `${club.name} achievements`);
  }

  let career = createNewCareer('premier-league', 'ars', rng);
  career = upgradeStadium(career).state;

  // User club profile uses personalized manager name, stadium upgrades, and real squad breakdown
  const userProfile = buildTeamProfileSummary(career, 'ars')!;
  assert.ok(userProfile);
  assert.equal(userProfile.isUserClub, true);
  assert.equal(userProfile.clubInfo.manager, getManagerFullName(career.manager!));
  assert.ok(userProfile.stadiumCapacity > 60700);
  assert.equal(userProfile.bestPlayers.highestRated.length, 5);
  assert.equal(userProfile.bestPlayers.bestAttacker?.position, 'FWD');
  assert.equal(userProfile.bestPlayers.bestMidfielder?.position, 'MID');
  assert.equal(userProfile.bestPlayers.bestDefender?.position, 'DEF');
  assert.equal(userProfile.bestPlayers.bestGoalkeeper?.position, 'GK');
  assert.equal(userProfile.squadStats.starters.length, 11);
  assert.equal(userProfile.squadStats.bench.length, career.clubs['ars'].squad.length - 11);
  assert.ok(userProfile.squadStats.averageRating >= 75);
  assert.ok(userProfile.squadStats.averageAge >= 20 && userProfile.squadStats.averageAge <= 35);
  assert.ok(userProfile.clubInfo.hallOfFame.length >= 2);

  // AI club profile uses real historical manager and cross-league data works too
  const aiProfile = buildTeamProfileSummary(career, 'mci')!;
  assert.ok(aiProfile);
  assert.equal(aiProfile.isUserClub, false);
  assert.equal(aiProfile.clubInfo.manager, 'Pep Guardiola');
  assert.equal(aiProfile.financialStatus.label, 'Very Wealthy');
  assert.equal(aiProfile.reputation.stars, 5);

  const rmaCareer = createNewCareer('la-liga', 'fcb', rng);
  const rmaProfile = buildTeamProfileSummary(rmaCareer, 'rma')!;
  assert.equal(rmaProfile.clubInfo.manager, 'Carlo Ancelotti');
  assert.ok(rmaProfile.clubInfo.trophies.continentalTitles >= 15);

  // Simulate Matchday 1 and confirm match stats & recentMatches update
  const fx = career.fixtures.find(
    (f) => f.matchday === 1 && (f.homeClubId === 'ars' || f.awayClubId === 'ars')
  )!;
  const live = simulateRemainingMatch(
    createLiveMatch(fx, career.clubs[fx.homeClubId], career.clubs[fx.awayClubId]),
    career.clubs[fx.homeClubId],
    career.clubs[fx.awayClubId],
    rng
  );
  career = commitMatchday(career, live, rng);

  const afterMatchProfile = buildTeamProfileSummary(career, 'ars')!;
  assert.equal(afterMatchProfile.matchStats.played, 1);
  assert.equal(afterMatchProfile.matchStats.recentMatches.length, 1);
  assert.ok((afterMatchProfile.matchStats.avgPossession ?? 0) > 0);
  assert.equal(afterMatchProfile.standingsRow.played, 1);
});

test('i18n dictionaries maintain full en/fa key parity, interpolation, and domain helpers', () => {
  const enKeys = Object.keys(EN_DICT) as (keyof typeof EN_DICT)[];
  const faKeys = Object.keys(FA_DICT) as (keyof typeof FA_DICT)[];
  assert.equal(enKeys.length, faKeys.length);

  for (const key of enKeys) {
    assert.ok(EN_DICT[key].trim().length > 0, `EN missing value for ${key}`);
    assert.ok(FA_DICT[key].trim().length > 0, `FA missing value for ${key}`);
  }

  assert.equal(translate('en', 'topbar.playMd', { md: 5 }), 'Play MD 5');
  assert.equal(translate('fa', 'topbar.playMd', { md: 5 }), 'بازی هفته 5');
  assert.equal(translateLeagueName('premier-league', 'Premier League', 'fa'), 'لیگ برتر انگلستان');
  assert.equal(formatRankOrdinal(1, 'en'), '1st');
  assert.equal(formatRankOrdinal(1, 'fa'), 'اول');
  assert.equal(formatFormLetter('W', 'fa'), 'ب');
  assert.equal(formatFormLetter('L', 'en'), 'L');
  assert.equal(translateObjective('Win the Title', 'fa'), 'قهرمانی در لیگ');
  assert.equal(translateAtmosphereLabel('Electric Title Derby', 'fa'), 'دربی سرنوشت‌ساز قهرمانی');
});

test('bilingual match event descriptions and Persian stadium atmosphere status text work cleanly', () => {
  assert.equal(computeGoalSituationTag(12, true, 1, 0, false), 'opener');
  assert.equal(computeGoalSituationTag(44, false, 1, 1, false), 'equalizer');
  assert.equal(computeGoalSituationTag(87, true, 2, 1, false), 'late-winner');
  assert.equal(computeGoalSituationTag(60, true, 2, 0, true), 'penalty-goal');

  const clubs = buildAllClubs();
  const ars = clubs['ars'];
  const tot = clubs['tot'];
  const goalEvent = {
    minute: 88,
    type: 'goal' as const,
    teamId: 'ars',
    playerName: 'Bukayo Saka',
    assistName: 'Martin Ødegaard',
    scoreHome: 2,
    scoreAway: 1,
    situationTag: 'late-winner' as const,
    variant: 1,
    text: 'Goal!',
  };

  const enLine = buildBroadcastCommentaryLine(goalEvent, ars, tot, 'en');
  const faLine = buildBroadcastCommentaryLine(goalEvent, ars, tot, 'fa');
  assert.ok(enLine.includes('Bukayo Saka'));
  assert.ok(faLine.includes('Bukayo Saka'));
  assert.notEqual(enLine, faLine);
  assert.ok(/[\u0600-\u06FF]/.test(faLine), 'Persian event feed must include Persian script');

  const enSpoken = buildSpokenCommentaryLine(goalEvent, ars, tot, 'en');
  const faSpoken = buildSpokenCommentaryLine(goalEvent, ars, tot, 'fa');
  assert.ok(enSpoken && enSpoken.length > 5);
  assert.ok(faSpoken && /[\u0600-\u06FF]/.test(faSpoken));

  // Persian audio plan returns Persian stadium status mood with pure stadium cues (no voice/PA text)
  const profile = getMatchAtmosphereProfile(ars, tot, 'ars', [], 16, 18);
  const mockMatch = createLiveMatch(
    {
      id: 'fx-fa',
      matchday: 16,
      homeClubId: 'ars',
      awayClubId: 'tot',
      played: false,
      homeGoals: 2,
      awayGoals: 1,
      homeShots: 12,
      awayShots: 8,
      homeOnTarget: 6,
      awayOnTarget: 3,
      homePossession: 55,
      events: [],
    },
    ars,
    tot
  );
  const faPlan = deriveAudioCuesForEvent(goalEvent, mockMatch, ars, tot, profile, 'fa');
  assert.ok(/[\u0600-\u06FF]/.test(faPlan.statusMoodText));
  assert.ok(faPlan.cues.includes('goal-home'));
  assert.ok(faPlan.cues.includes('player-celebrate'));
});

test('dynamic player retirement respects performance, fitness, ambition (Ronaldo/Messi) and HOF induction', () => {
  // Iconic longevity examples: Cristiano Ronaldo (40) & Lionel Messi (38) are NOT auto-forced to retire
  const ronaldo = createIconicVeteranPlayer('ronaldo');
  const messi = createIconicVeteranPlayer('messi');

  const ronaldoPerf = computePerformanceRatio(ronaldo);
  const messiPerf = computePerformanceRatio(messi);
  assert.ok(ronaldoPerf >= 0.75, `Ronaldo performance ratio should stay high (got ${ronaldoPerf})`);
  assert.ok(messiPerf >= 0.75, `Messi performance ratio should stay high (got ${messiPerf})`);

  const ronaldoInc = computeRetirementInclination(ronaldo);
  const messiInc = computeRetirementInclination(messi);
  assert.ok(ronaldoInc.probability < 0.25, `Ronaldo inclination should stay low (${ronaldoInc.probability})`);
  assert.ok(messiInc.probability < 0.2, `Messi inclination should stay low (${messiInc.probability})`);

  // With a typical roll (0.5), both Ronaldo and Messi keep playing rather than forced retirement
  const ronaldoEval = evaluatePlayerRetirementDecision(ronaldo, 1, true, () => 0.5);
  const messiEval = evaluatePlayerRetirementDecision(messi, 1, true, () => 0.5);
  assert.notEqual(ronaldoEval.nextStatus, 'retiring_end_of_season');
  assert.notEqual(messiEval.nextStatus, 'retiring_end_of_season');

  // Same-age veteran whose performance dropped below 50% of peak has sharply higher retirement likelihood
  const declinedVeteran = ensurePlayerCareerProfile({
    ...ronaldo,
    id: 'vet-declined',
    name: 'Declined Veteran',
    age: 37,
    rating: 68,
    peakRating: 88,
    fitness: 45,
    ambition: 55,
    motivation: 48,
    personality: 'relaxed',
  });
  const declinedPerf = computePerformanceRatio(declinedVeteran);
  assert.ok(declinedPerf < 0.5, `Expected <50% performance ratio, got ${declinedPerf}`);
  const declinedInc = computeRetirementInclination(declinedVeteran);
  assert.ok(
    declinedInc.probability > 0.65 && declinedInc.probability < 1.0,
    `Declined veteran should have high but non-forced retirement chance (${declinedInc.probability})`
  );

  // Voluntary retirement while still performing well is possible for an accomplished balanced veteran
  const highNoteVeteran = ensurePlayerCareerProfile({
    ...messi,
    id: 'vet-highnote',
    name: 'Accomplished Veteran',
    age: 37,
    rating: 85,
    peakRating: 89,
    fitness: 82,
    ambition: 75,
    motivation: 72,
    personality: 'relaxed',
    careerTrophies: 14,
  });
  const highNoteInc = computeRetirementInclination(highNoteVeteran);
  assert.equal(highNoteInc.voluntaryHighNote, true);
  assert.ok(highNoteInc.probability > 0.15);

  // Mid-season check emits notifications when a veteran starts considering or announces retirement
  const rng = makeSeededRng(2027);
  let career = createNewCareer('la-liga', 'rma', rng);
  career.clubs['rma'].squad[10] = {
    ...declinedVeteran,
    id: 'rma-declined-vet',
    shirtNumber: 19,
  };
  const leagueIds = new Set(getClubsForLeague(career.clubs, 'la-liga').map((c) => c.id));
  const midCheck = processMidSeasonRetirementCheck(
    career.clubs,
    'rma',
    leagueIds,
    [],
    1,
    10,
    () => 0.1
  );
  assert.ok(
    midCheck.notifications.some((n) => n.playerName === 'Declined Veteran'),
    'Mid-season retirement check should emit notification for retiring/considering veteran'
  );

  // End-of-season retirement removes retired legend from active squad, preserves stats, inducts into HOF, and excludes from market
  const retiringLegend = ensurePlayerCareerProfile({
    ...ronaldo,
    id: 'rma-cr7-legend',
    name: 'Cristiano Ronaldo',
    appearances: 18,
    goals: 16,
    assists: 5,
    monthsAtClub: 24,
    shirtNumber: 77,
    retirementStatus: 'retiring_end_of_season',
  });
  career.clubs['rma'].squad = [...career.clubs['rma'].squad, retiringLegend];

  const hofDecision = shouldInductRetiredPlayerToHallOfFame(retiringLegend);
  assert.equal(hofDecision.induct, true);
  assert.equal(hofDecision.legendaryRecognition, true);

  const eos = processEndOfSeasonRetirements(career, 'rma', rng);
  assert.ok(
    eos.clubs['rma'].squad.every((p) => p.name !== 'Cristiano Ronaldo'),
    'Retired player must be removed from active squad'
  );
  const retRecord = eos.retiredPlayers.find((r) => r.playerName === 'Cristiano Ronaldo')!;
  assert.ok(retRecord, 'Retired player record must be preserved');
  assert.equal(retRecord.hallOfFameInducted, true);
  assert.equal(retRecord.legendaryRecognition, true);
  assert.equal(retRecord.careerGoals, ronaldo.careerGoals! + 16);
  assert.equal(retRecord.careerTrophies, ronaldo.careerTrophies! + 1);

  const hofEntry = eos.hallOfFame['rma'].find((e) => e.playerName === 'Cristiano Ronaldo');
  assert.ok(hofEntry, 'Deserving retired legend must be added to club Hall of Fame');
  assert.equal(hofEntry?.legendaryRecognition, true);

  // Retired players must never reappear in transfer market
  const retiredSet = new Set(eos.retiredPlayers.map((r) => r.playerName));
  for (let w = 1; w <= 8; w++) {
    const market = generateWeeklyMarket(eos.clubs, 'rma', w, 2, rng, retiredSet);
    assert.ok(
      market.every((t) => !retiredSet.has(t.player.name)),
      'Retired player must never appear in transfer market'
    );
  }
});

test('match speed presets and smart commentary synchronization prevent overlaps and stale lag', () => {
  // Preset configs & custom clamping
  const slowCfg = resolveMatchSpeedConfig({ preset: 'slow', customMsPerMinute: 680 });
  const normal125Cfg = resolveMatchSpeedConfig({
    preset: 'normal',
    customMsPerMinute: 544,
    multiplier: 1.25,
  });
  const normalCfg = resolveMatchSpeedConfig(DEFAULT_MATCH_SPEED_SETTINGS);
  const fastCfg = resolveMatchSpeedConfig({ preset: 'fast', customMsPerMinute: 680 });
  const customClamped = normalizeMatchSpeedSettings({ preset: 'custom', customMsPerMinute: 50 });

  assert.equal(DEFAULT_MATCH_SPEED_SETTINGS.multiplier, 1.5);
  assert.equal(normal125Cfg.baseMsPerMinute, 544);
  assert.equal(normalCfg.baseMsPerMinute, 453);
  assert.equal(getNextMatchSpeedMultiplier(1.5), 1.75);
  assert.equal(getNextMatchSpeedMultiplier(1.25), 1.5);
  assert.ok(slowCfg.baseMsPerMinute > normal125Cfg.baseMsPerMinute);
  assert.ok(normal125Cfg.baseMsPerMinute > normalCfg.baseMsPerMinute);
  assert.ok(normalCfg.baseMsPerMinute > fastCfg.baseMsPerMinute);
  assert.equal(customClamped.customMsPerMinute, 140);

  // Speed-aware event filtering
  assert.equal(shouldSpeakEventAtSpeed('pass', { preset: 'slow', customMsPerMinute: 680 }), true);
  assert.equal(shouldSpeakEventAtSpeed('pass', { preset: 'fast', customMsPerMinute: 680 }), false);
  assert.equal(shouldSpeakEventAtSpeed('goal', { preset: 'fast', customMsPerMinute: 680 }), true);
  assert.equal(shouldSpeakEventAtSpeed('penalty', { preset: 'fast', customMsPerMinute: 680 }), true);

  // Priority ranking
  assert.ok(getEventCommentaryPriority('goal') > getEventCommentaryPriority('save'));
  assert.ok(getEventCommentaryPriority('save') > getEventCommentaryPriority('corner'));
  assert.ok(getEventCommentaryPriority('corner') > getEventCommentaryPriority('pass'));

  // Queue manager: prevents overlap, interrupts minor chatter for goals, queues close high-priority events, drops stale lines
  const q = new CommentaryQueueManager();
  const passItem = {
    id: '1',
    text: 'Composed passing move.',
    channel: 'commentary' as const,
    rate: 1.0,
    pitch: 0.9,
    priority: 0,
    energyGain: 0.8,
    minute: 20,
    estimatedDurationMs: estimateSpeechDurationMs('Composed passing move.', 1.0, 'en'),
  };
  const goalItem = {
    id: '2',
    text: 'Goal! Brilliant strike!',
    channel: 'commentary' as const,
    rate: 1.1,
    pitch: 0.96,
    priority: 3,
    energyGain: 1.0,
    minute: 20,
    estimatedDurationMs: estimateSpeechDurationMs('Goal! Brilliant strike!', 1.1, 'en'),
  };
  const penaltyItem = {
    id: '3',
    text: 'Penalty kick awarded!',
    channel: 'commentary' as const,
    rate: 1.08,
    pitch: 0.95,
    priority: 3,
    energyGain: 0.98,
    minute: 21,
    estimatedDurationMs: estimateSpeechDurationMs('Penalty kick awarded!', 1.08, 'en'),
  };

  assert.equal(q.enqueue(passItem, 20).action, 'play_now');
  assert.equal(q.enqueue(goalItem, 20).action, 'interrupt');
  assert.equal(q.enqueue(penaltyItem, 21).action, 'queued');
  assert.equal(q.getQueueLength(), 1);

  // Low-priority pass dropped while critical goal is active
  assert.equal(q.enqueue({ ...passItem, id: '4', minute: 21 }, 21).action, 'dropped');

  // Finishing goal pops queued penalty cleanly
  q.markFinished();
  assert.equal(q.popNext(22)?.id, '3');

  // Stale pruning ensures commentary never falls far behind match clock
  q.enqueue({ ...passItem, id: '5', priority: 2, minute: 30 }, 30);
  q.markFinished();
  assert.equal(q.popNext(40), null);

  // Adaptive tick timing grants goals significantly more breathing room than quiet minutes
  const quietDelay = getAdaptiveTickDelayMs({
    speedSettings: DEFAULT_MATCH_SPEED_SETTINGS,
    isCommentaryActive: false,
    estimatedRemainingSpeechMs: 0,
    queuedCommentaryCount: 0,
    audioMutedOrSilent: false,
  });
  const goalDelay = getAdaptiveTickDelayMs({
    speedSettings: DEFAULT_MATCH_SPEED_SETTINGS,
    latestEventType: 'goal',
    isCommentaryActive: true,
    estimatedRemainingSpeechMs: 1800,
    queuedCommentaryCount: 0,
    audioMutedOrSilent: false,
  });
  assert.ok(goalDelay > quietDelay * 2, `Expected goalDelay (${goalDelay}) > 2x quietDelay (${quietDelay})`);
});

test('System 1: Smart Referee System supports distinct styles, cards, penalties, VAR and post-match evaluation', () => {
  assert.ok(REFEREE_POOL.length >= 12);
  const strictRef = REFEREE_POOL.find((r) => r.style === 'strict')!;
  const lenientRef = REFEREE_POOL.find((r) => r.style === 'lenient')!;
  assert.ok(strictRef.strictness > lenientRef.strictness);

  // Strict ref awards straight red on extreme fouls and second yellow when already booked
  const severeDecision = evaluateFoulDecision(strictRef, 0.96, false, false, () => 0.1);
  assert.equal(severeDecision.decision, 'straight-red');
  const secondYellow = evaluateFoulDecision(strictRef, 0.72, true, false, () => 0.5);
  assert.equal(secondYellow.decision, 'second-yellow');

  // Penalty & VAR decisions
  const penRes = evaluatePenaltyIncident(strictRef, 0.85, 'foul', () => 0.5);
  assert.equal(typeof penRes.awarded, 'boolean');
  assert.equal(penRes.awarded, true);
  const varCheck = evaluateGoalVarCheck(strictRef, () => 0.01);
  assert.equal(varCheck.overturned, true);
  assert.ok(varCheck.reason === 'offside' || varCheck.reason === 'handball');

  // Full live match generates assigned referee and post-match evaluation report
  const rng = makeSeededRng(1001);
  const career = createNewCareer('premier-league', 'ars', rng);
  const fx = career.fixtures[0];
  const home = career.clubs[fx.homeClubId];
  const away = career.clubs[fx.awayClubId];
  const ref = assignMatchReferee(fx, true, rng);
  assert.ok(ref.name.length > 0);
  const live = createLiveMatch(fx, home, away, { rng });
  assert.ok(live.referee && live.referee.name.length > 0);
  const finished = simulateRemainingMatch(live, home, away, rng);
  assert.ok(finished.refereeReport, 'Finished match must contain referee evaluation report');
  assert.ok(finished.refereeReport!.rating >= 4.0 && finished.refereeReport!.rating <= 9.8);
  const manualReport = buildRefereeMatchReport(finished);
  assert.equal(manualReport.refereeId, live.referee!.id);
});

test('Systems 2, 3, 4: Club History, Fan Culture & Protests, and Historical/Emergent Rivalries work together', () => {
  const rng = makeSeededRng(2028);
  const career = createNewCareer('premier-league', 'ars', rng);
  const ars = career.clubs['ars'];
  const tot = career.clubs['tot'];

  // Historical North London Derby exists
  const nld = findRivalry(career.rivalries ?? [], 'ars', 'tot');
  assert.ok(nld && nld.isHistorical && nld.name.includes('North London'));

  // Club History initialized for all clubs
  assert.ok(career.clubHistories && career.clubHistories['ars']);
  assert.ok(career.clubHistories['ars'].allTimeStats.length >= 3);
  assert.ok(career.clubHistories['ars'].managers.length >= 1);

  // Fan satisfaction drops on bad derby loss and triggers protest when very low
  let fan = career.fans!['ars'];
  const startSat = fan.satisfaction;
  fan = updateFanStateAfterMatch(fan, ars, 7, 'L', -4, true, tot.shortName, 1, 2);
  assert.ok(fan.satisfaction < startSat, 'Derby heavy defeat should lower fan satisfaction');

  for (let i = 0; i < 6; i++) {
    fan = applyFanActionReaction(fan, -12, 'Poor spell', 'نتایج ضعیف', 1, 3 + i);
  }
  assert.equal(fan.protestActive, true, 'Repeated drops should trigger supporter protests');
  assert.equal(fan.mood, 'protesting');
  assert.ok(getFanAttendanceMultiplier(fan) < 0.85, 'Protesting fans should reduce attendance');

  // Emergent rivalry forms on thrilling top-table clash with controversy
  const standings = [
    { clubId: 'mci', clubName: 'Manchester City', shortName: 'MCI', primaryColor: '#6CABDD', secondaryColor: '#1C2C5B', rank: 1, played: 8, won: 7, drawn: 1, lost: 0, gf: 20, ga: 5, gd: 15, points: 22, form: [] },
    { clubId: 'new', clubName: 'Newcastle United', shortName: 'NEW', primaryColor: '#241F20', secondaryColor: '#FFFFFF', rank: 2, played: 8, won: 6, drawn: 1, lost: 1, gf: 17, ga: 7, gd: 10, points: 19, form: [] },
  ];
  const updatedRivals = updateRivalriesAfterMatch(
    career.rivalries ?? [],
    career.clubs['mci'],
    career.clubs['new'],
    3,
    2,
    standings,
    1,
    8,
    true
  );
  const emergent = findRivalry(updatedRivals, 'mci', 'new');
  assert.ok(emergent && !emergent.isHistorical, 'High-stakes controversial top clash should create emergent rivalry');

  // Club history records biggest win & streaks after matchday
  const histAfter = updateClubHistoriesAfterMatchday(
    career.clubHistories!,
    career.clubs,
    [
      {
        id: 'fx-big',
        matchday: 1,
        homeClubId: 'ars',
        awayClubId: 'tot',
        played: true,
        homeGoals: 6,
        awayGoals: 0,
        homeShots: 20,
        awayShots: 3,
        homeOnTarget: 12,
        awayOnTarget: 1,
        homePossession: 65,
        events: [],
      },
    ],
    1
  );
  assert.equal(histAfter['ars'].records.biggestWin.score, '6-0');
  assert.equal(histAfter['ars'].records.currentWinStreak, 1);
});

test('Systems 5 & 6: Intelligent Transfer Negotiations, Loans, AI Transfers & Club Reputation/Valuation', () => {
  const rng = makeSeededRng(3030);
  let career = createNewCareer('premier-league', 'ars', rng);
  const userClub = career.clubs['ars'];
  const startVal = career.clubReputations!['ars'].clubValuation;
  assert.ok(startVal > 100_000_000, 'Premier League club valuation should exceed €100M');

  // Upgrade training facility boosts trainingLevel & updates valuation
  const trainRes = upgradeTrainingFacility(career);
  assert.equal(trainRes.error, undefined);
  career = trainRes.state;
  assert.ok(career.clubReputations!['ars'].trainingLevel >= 2);
  assert.ok(
    calculateClubValuation(
      career.clubs['ars'],
      career.clubReputations!['ars'],
      career.clubManagement,
      career.youthAcademy?.facilityLevel ?? 1
    ) > 0
  );

  // Contract negotiation: lowball fee rejected, fair offer accepted
  const target =
    career.transferMarket.find((t) => t.askingPrice * 1.08 < career.clubs['ars'].budget * 0.5) ??
    career.transferMarket[0];
  assert.ok(target);
  const lowEval = evaluateContractOffer(
    target,
    {
      transferFee: Math.round(target.askingPrice * 0.4),
      weeklyWage: target.player.wage,
      contractYears: 3,
      signingBonus: 0,
      releaseClause: target.askingPrice * 2,
    },
    userClub,
    career.clubReputations!['ars'].overallRep
  );
  assert.equal(lowEval.accepted, false);

  const fairNeg = negotiateMarketTransfer(career, target.id, {
    transferFee: target.askingPrice,
    weeklyWage: Math.round(target.player.wage * 1.6),
    contractYears: 4,
    signingBonus: Math.round(target.askingPrice * 0.06),
    releaseClause: Math.round(target.askingPrice * 1.8),
  });
  assert.equal(fairNeg.evaluation.accepted, true);
  career = fairNeg.state;

  // Loan-in with buy option & exercise buy option
  const loanTarget = career.transferMarket.find((t) => t.loanAvailable) ?? career.transferMarket[0];
  const loanInRes = negotiateMarketTransfer(career, loanTarget.id, {
    transferFee: loanTarget.loanFee ?? Math.round(loanTarget.askingPrice * 0.15),
    weeklyWage: Math.round(loanTarget.player.wage * 1.55),
    contractYears: 1,
    signingBonus: 0,
    releaseClause: loanTarget.askingPrice * 2,
    isLoan: true,
    buyOptionFee: 1_000_000,
  });
  assert.equal(loanInRes.evaluation.accepted, true);
  career = loanInRes.state;
  const loanInDeal = career.activeLoans!.find((l) => l.direction === 'in')!;
  assert.ok(loanInDeal);
  const buyOpt = exerciseLoanBuyOption(career, loanInDeal.id);
  assert.equal(buyOpt.error, undefined);
  career = buyOpt.state;

  // Loan out bench player & recall
  const benchPlayer = career.clubs['ars'].squad[12];
  const loanOutRes = loanOutSquadPlayer(career, benchPlayer.id, rng);
  assert.equal(loanOutRes.error, undefined);
  career = loanOutRes.state;
  const outDeal = loanOutRes.deal!;
  const recallRes = recallLoanedOutPlayer(career, outDeal.id);
  assert.equal(recallRes.error, undefined);
  career = recallRes.state;

  // AI-to-AI transfer activity runs on even matchdays and updates transferNews
  const evenDayCareer = { ...career, matchday: 2 };
  const afterAi = simulateAiTransferActivity(evenDayCareer, () => 0.05);
  assert.ok(Array.isArray(afterAi.transferNews));
  assert.ok(afterAi.transferNews!.length >= (career.transferNews?.length ?? 0));
});

test('Systems 7, 8, 9, 10: Advanced Tactics, Youth Academy, Medical/Rehab, Dressing Room & Save Migration', () => {
  const rng = makeSeededRng(4040);
  let career = createNewCareer('la-liga', 'fcb', rng);

  // System 7: Tactical style counters, home/away setup, slot instructions, familiarity training
  career = updateClubTacticalSetup(career, 'away', { style: 'counter', mentality: 'defensive' });
  career = updateSlotInstruction(career, 'home', 9, 'attack');
  career = setClubTrainingIntensity(career, 'intense');
  const famBefore = career.clubs['fcb'].tactics!.familiarity;
  const trainSession = runTacticalTrainingSession(career);
  assert.equal(trainSession.error, undefined);
  career = trainSession.state;
  assert.ok(career.clubs['fcb'].tactics!.familiarity > famBefore);

  const matchup = computeTacticalMatchupModifiers(
    career.clubs['fcb'],
    career.clubs['rma'],
    'fcb',
    'possession',
    'defensive-block'
  );
  assert.equal(typeof matchup.homeBonus.attack, 'number');
  assert.ok(matchup.homeBonus.midfield > matchup.awayBonus.midfield);

  // System 8: Youth Academy scouting, upgrade, U18 sim, and promotion
  const yaUpgrade = upgradeYouthAcademy(career, 'facility');
  assert.equal(yaUpgrade.error, undefined);
  career = yaUpgrade.state;
  const scoutRes = scoutYouthRegion(career, 'south-america', rng);
  assert.equal(scoutRes.error, undefined);
  assert.ok((scoutRes.found?.length ?? 0) >= 1);
  career = scoutRes.state;
  const afterU18 = simulateYouthMatchday(career.youthAcademy!, rng);
  assert.equal(afterU18.youthLeaguePlayed, 1);
  career = { ...career, youthAcademy: afterU18 };
  const prospect = career.youthAcademy!.prospects[0];
  const promRes = promoteYouthProspect(career, prospect.id);
  assert.equal(promRes.error, undefined);
  assert.equal(promRes.promoted?.isAcademyGraduate, true);
  career = promRes.state;

  // System 9: Realistic injury, physio rehab & rush-back
  const injuredTarget = career.clubs['fcb'].squad[5];
  const inj = createPlayerInjury(injuredTarget, 'hamstring', 3, 1, () => 0.5);
  career = {
    ...career,
    clubs: {
      ...career.clubs,
      fcb: {
        ...career.clubs['fcb'],
        squad: career.clubs['fcb'].squad.map((p) =>
          p.id === injuredTarget.id ? { ...p, injury: inj } : p
        ),
      },
    },
  };
  const physioRes = setPlayerRehabPlan(career, injuredTarget.id, 'physio-rehab');
  assert.equal(physioRes.error, undefined);
  career = physioRes.state;
  const updatedInj = career.clubs['fcb'].squad.find((p) => p.id === injuredTarget.id)!.injury!;
  assert.equal(updatedInj.rehabPlan, 'physio-rehab');
  assert.ok(updatedInj.reinjuryRisk < inj.reinjuryRisk);

  // System 10: Dressing room, captain selection, departure impact
  const newCaptain = career.clubs['fcb'].squad[2];
  career = setTeamCaptain(career, newCaptain.id);
  assert.equal(career.dressingRoom?.captainId, newCaptain.id);
  const room = buildDressingRoom(career.clubs['fcb'], career.dressingRoom);
  assert.ok(room.relationships.length >= 1);
  const dep = applyDepartureMoraleImpact(career.clubs['fcb'], room.relationships[0].playerAId, room);
  assert.ok(dep.club.squad.length === career.clubs['fcb'].squad.length);

  // Legacy Save Migration cleanly backfills all 10 systems without throwing
  const legacyRaw = { ...career };
  delete legacyRaw.clubHistories;
  delete legacyRaw.fans;
  delete legacyRaw.rivalries;
  delete legacyRaw.clubReputations;
  delete legacyRaw.youthAcademy;
  delete legacyRaw.dressingRoom;
  delete legacyRaw.activeLoans;
  delete legacyRaw.transferNews;
  const migrated = migrateCareerState(legacyRaw);
  assert.ok(migrated.clubHistories && migrated.clubHistories['fcb']);
  assert.ok(migrated.fans && migrated.fans['fcb']);
  assert.ok(migrated.rivalries && migrated.rivalries.length > 0);
  assert.ok(migrated.clubReputations && migrated.clubReputations['fcb']);
  assert.ok(migrated.youthAcademy && migrated.youthAcademy.prospects.length > 0);
  assert.ok(migrated.dressingRoom && migrated.dressingRoom.captainId);
});

test('live match 6 tactical controls and 5 advanced tactical settings dynamically influence match play', () => {
  const rng = makeSeededRng(7711);
  let career = createNewCareer('premier-league', 'ars', rng);

  // All 6 quick live tactical styles exist with bilingual labels
  assert.equal(LIVE_MATCH_TACTICS.length, 6);
  const tacticIds = LIVE_MATCH_TACTICS.map((item) => item.id);
  assert.deepEqual(tacticIds, [
    'attacking',
    'defensive',
    'balanced',
    'counter',
    'high-press',
    'possession',
  ]);

  // Applying a live tactic updates style, mentality, and all 5 advanced tactical dimensions
  const highPressClub = applyLiveTacticToClub(career.clubs['ars'], true, 'high-press');
  assert.equal(highPressClub.mentality, 'attacking');
  assert.equal(highPressClub.tactics?.home.style, 'high-press');
  assert.equal(highPressClub.tactics?.home.defensiveLine, 'high');
  assert.equal(highPressClub.tactics?.home.pressingIntensity, 'high');
  assert.equal(deriveInitialLiveTactic(highPressClub, true), 'high-press');

  const defensiveClub = applyLiveTacticToClub(career.clubs['ars'], true, 'defensive');
  assert.equal(defensiveClub.mentality, 'defensive');
  assert.equal(defensiveClub.tactics?.home.defensiveLine, 'low');
  assert.equal(defensiveClub.tactics?.home.pressingIntensity, 'low');
  assert.equal(deriveInitialLiveTactic(defensiveClub, true), 'defensive');

  // 5 Advanced Tactical Settings update via updateClubTacticalSetup and alter tactical modifiers
  career = updateClubTacticalSetup(career, 'home', {
    mentality: 'attacking',
    defensiveLine: 'high',
    pressingIntensity: 'high',
    passingStyle: 'short',
    teamWidth: 'wide',
  });
  const attackingSetup = career.clubs['ars'].tactics!.home;
  assert.equal(attackingSetup.defensiveLine, 'high');
  assert.equal(attackingSetup.pressingIntensity, 'high');
  assert.equal(attackingSetup.passingStyle, 'short');
  assert.equal(attackingSetup.teamWidth, 'wide');
  const atkMods = computeAdvancedTacticModifiers(attackingSetup);

  career = updateClubTacticalSetup(career, 'home', {
    mentality: 'defensive',
    defensiveLine: 'low',
    pressingIntensity: 'low',
    passingStyle: 'direct',
    teamWidth: 'narrow',
  });
  const defSetup = career.clubs['ars'].tactics!.home;
  const defMods = computeAdvancedTacticModifiers(defSetup);

  assert.ok(atkMods.attack > defMods.attack, 'Attacking high-line setup should produce higher attack delta');
  assert.ok(atkMods.possession > defMods.possession, 'Short passing + high line should produce higher possession delta');
  assert.ok(defMods.defense > atkMods.defense, 'Low block + narrow setup should produce higher defense delta');

  // Live minute-by-minute simulation adapts possession toward active live tactical style
  const fx = career.fixtures.find(
    (f) => f.matchday === 1 && (f.homeClubId === 'ars' || f.awayClubId === 'ars')
  )!;
  const possHome = applyLiveTacticToClub(career.clubs[fx.homeClubId], true, 'possession');
  const defAway = applyLiveTacticToClub(career.clubs[fx.awayClubId], false, 'defensive');
  let live = createLiveMatch(fx, possHome, defAway);
  for (let m = 0; m < 25; m++) {
    live = stepLiveMatchMinute(live, possHome, defAway, rng);
  }
  const possAfterPossession = live.homePossession;

  const defHome = applyLiveTacticToClub(career.clubs[fx.homeClubId], true, 'defensive');
  const possAway = applyLiveTacticToClub(career.clubs[fx.awayClubId], false, 'possession');
  let liveDef = createLiveMatch(fx, defHome, possAway);
  for (let m = 0; m < 25; m++) {
    liveDef = stepLiveMatchMinute(liveDef, defHome, possAway, rng);
  }
  assert.ok(
    possAfterPossession > liveDef.homePossession,
    `Possession style (${possAfterPossession}%) should achieve higher possession than defensive block (${liveDef.homePossession}%)`
  );
});

test('Major Update: Personalized Manager Identity creation, validation, editing, and career stats tracking', () => {
  const rng = makeSeededRng(4242);
  let career = createNewCareer('premier-league', 'ars', rng, {
    firstName: 'Darius',
    lastName: 'Kiani',
    nationality: 'IRN',
    dateOfBirth: '1988-04-12',
    avatarId: 'tactician',
  });

  assert.ok(career.manager);
  assert.equal(getManagerFullName(career.manager), 'Darius Kiani');
  assert.equal(career.manager.nationality, 'IRN');
  assert.equal(career.manager.avatarId, 'tactician');
  assert.equal(career.manager.dateOfBirth, '1988-04-12');

  // Empty name update is rejected safely
  const badRes = updateManagerProfile(career, { firstName: '   ', lastName: 'Kiani' });
  assert.ok(badRes.error, 'Empty first name must return validation error');
  assert.equal(getManagerFullName(badRes.state.manager!), 'Darius Kiani');

  // Valid edit updates identity across profile and press headlines
  const goodRes = updateManagerProfile(career, {
    firstName: 'Sina',
    lastName: 'Moradi',
    nationality: 'ESP',
    avatarId: 'modern-boss',
  });
  assert.equal(goodRes.error, undefined);
  career = goodRes.state;
  assert.equal(getManagerFullName(career.manager!), 'Sina Moradi');
  assert.equal(career.manager!.nationality, 'ESP');
  const headlineEn = buildManagerPressHeadline(career.manager!, 'Arsenal', 1, 5, 'en');
  assert.ok(headlineEn.includes('Sina Moradi'), 'Press headline must feature manager full name');
  const headlineFa = buildManagerPressHeadline(career.manager!, 'Arsenal', 1, 5, 'fa');
  assert.ok(headlineFa.includes('Sina Moradi'), 'Persian press headline must feature manager full name');

  // TeamProfile reflects personalized manager name
  const profile = buildTeamProfileSummary(career, 'ars')!;
  assert.equal(profile.clubInfo.manager, 'Sina Moradi');
});

test('Major Update: All 10 International Competitions run full season without duplicate fixtures and progress cleanly to Season 2', () => {
  const rng = makeSeededRng(7788);
  let career = createNewCareer('premier-league', 'mci', rng);

  assert.equal(INTERNATIONAL_COMPETITION_LIST.length, 10);
  assert.ok(career.internationalCompetitions);
  const compIds = Object.keys(career.internationalCompetitions.editions);
  assert.equal(compIds.length, 10);
  for (const id of [
    'ucl',
    'uel',
    'uecl',
    'usc',
    'acle',
    'acl2',
    'libertadores',
    'sudamericana',
    'caf-cl',
    'concacaf-cc',
  ] as const) {
    assert.ok(INTERNATIONAL_COMPETITIONS[id], `Competition definition ${id} exists`);
    assert.ok(career.internationalCompetitions.editions[id], `Edition ${id} initialized`);
  }

  // Play all 18 domestic matchdays + playable user UCL matches along the way
  let intlPlayedCount = 0;
  for (let md = 1; md <= 18; md++) {
    const userFx = career.fixtures.find(
      (f) =>
        f.matchday === md &&
        (f.homeClubId === career.userClubId || f.awayClubId === career.userClubId)
    )!;
    const live = createLiveMatch(
      userFx,
      career.clubs[userFx.homeClubId],
      career.clubs[userFx.awayClubId],
      { rng }
    );
    const finished = simulateRemainingMatch(
      live,
      career.clubs[userFx.homeClubId],
      career.clubs[userFx.awayClubId],
      rng
    );
    career = commitMatchday(career, finished, rng);

    // User continental matches due on/before this matchday MUST remain unplayed until user plays/sims
    let pendingIntl = getNextPlayableUserInternationalMatch(career);
    while (pendingIntl) {
      assert.equal(pendingIntl.match.played, false);
      const ctx = buildInternationalMatchSimContext(
        pendingIntl.match,
        pendingIntl.edition.matches,
        career.clubs,
        career.rivalries ?? [],
        career.userClubId,
        true,
        rng
      )!;
      const intlLive = simulateFullFixture(
        ctx.fixture,
        ctx.homeClub,
        ctx.awayClub,
        rng,
        ctx.simContext
      );
      career = commitInternationalMatch(career, pendingIntl.match.id, intlLive, rng);
      intlPlayedCount++;
      pendingIntl = getNextPlayableUserInternationalMatch(career);
    }
  }

  assert.equal(career.seasonComplete, true);
  assert.ok(intlPlayedCount >= 6, `User played ${intlPlayedCount} continental matches personally`);
  assert.equal(career.manager!.stats.matchesManaged, 18 + intlPlayedCount);

  // Every single one of the 10 competitions must crown a champion with zero duplicate match IDs
  for (const def of INTERNATIONAL_COMPETITION_LIST) {
    const ed = career.internationalCompetitions!.editions[def.id];
    assert.equal(ed.phase, 'completed', `${def.nameEn} should be completed by MD 18`);
    assert.ok(ed.championId && ed.championName, `${def.nameEn} must crown a champion`);
    const ids = new Set(ed.matches.map((m) => m.id));
    assert.equal(ids.size, ed.matches.length, `${def.nameEn} must have zero duplicate fixtures`);
    const playedMatches = ed.matches.filter((m) => m.played);
    assert.equal(playedMatches.length, ed.matches.length, `All ${def.nameEn} matches played`);
  }

  // Advance to Season 2 and verify fresh editions + archived history + manager season history
  const s2 = advanceToNewSeason(career, rng);
  assert.equal(s2.season, 2);
  assert.equal(s2.manager!.history.length, 1);
  assert.equal(s2.internationalCompetitions!.editions.ucl.season, 2);
  assert.equal(s2.internationalCompetitions!.editions.ucl.phase, 'league-phase');
  assert.ok(
    s2.internationalCompetitions!.history.some((h) => h.competitionId === 'ucl' && h.season === 1),
    'Season 1 UCL champion must be archived in competition history'
  );
  assert.ok(
    s2.internationalCompetitions!.history.some((h) => h.competitionId === 'acle' && h.season === 1),
    'Season 1 AFC CL Elite champion must be archived in competition history'
  );
});

test('Major Update: All 16 Global Awards are deterministic, performance-based, populate Player Achievements & Rankings, and legacy saves migrate cleanly', () => {
  const rng = makeSeededRng(9090);
  let career = createNewCareer('premier-league', 'ars', rng, {
    firstName: 'Kian',
    lastName: 'Amini',
    nationality: 'IRN',
  });

  // Boost a specific forward with massive goals to verify Golden Boot & Ballon d'Or respond to real stats
  const ars = career.clubs['ars'];
  const starFwd = ars.squad.find((p) => p.position === 'FWD')!;
  starFwd.goals = 42;
  starFwd.assists = 16;
  starFwd.appearances = 18;
  starFwd.matchRatingSum = 18 * 8.9;
  starFwd.internationalGoals = 12;

  // Boost a specific goalkeeper with huge clean sheets to verify Best Goalkeeper award
  const starGk = ars.squad.find((p) => p.position === 'GK')!;
  starGk.rating = 91;
  starGk.appearances = 18;
  starGk.cleanSheets = 15;
  starGk.matchRatingSum = 18 * 8.4;

  // Determinism check: running evaluateProjectedAwards twice returns identical winners & scores
  const runA = evaluateProjectedAwards(
    career.clubs,
    career.userClubId,
    career.internationalCompetitions,
    'ars',
    18
  );
  const runB = evaluateProjectedAwards(
    career.clubs,
    career.userClubId,
    career.internationalCompetitions,
    'ars',
    18
  );
  assert.equal(runA.length, 16);
  assert.equal(GLOBAL_AWARD_LIST.length, 16);
  for (let i = 0; i < runA.length; i++) {
    assert.equal(runA[i].awardId, runB[i].awardId);
    assert.equal(runA[i].winner.playerId, runB[i].winner.playerId);
    assert.equal(runA[i].winner.score, runB[i].winner.score);
    assert.equal(runA[i].finalists.length, 3, `${runA[i].awardId} must have top 3 finalists`);
    assert.ok(
      runA[i].nominees.length >= 3 && runA[i].nominees.length <= 5,
      `${runA[i].awardId} must have up to 5 nominees`
    );
  }

  // Performance-based verification
  const euroBoot = runA.find((a) => a.awardId === 'european-golden-shoe')!;
  assert.equal(euroBoot.winner.playerId, starFwd.id, '42-goal striker must win European Golden Shoe');
  const worldBoot = runA.find((a) => a.awardId === 'world-golden-boot')!;
  assert.equal(worldBoot.winner.playerId, starFwd.id, '42-goal striker must win World Golden Boot');
  const bestGk = runA.find((a) => a.awardId === 'best-goalkeeper')!;
  assert.equal(bestGk.winner.playerId, starGk.id, '15 clean-sheet GK must win Best Goalkeeper');
  const goldenBoy = runA.find((a) => a.awardId === 'golden-boy')!;
  assert.ok(goldenBoy.winner.age <= 21, `Golden Boy winner must be U21 (got ${goldenBoy.winner.age})`);

  // Global Rankings cover all regions, U21, and all 4 positions
  const rankings = computeGlobalRankings(
    career.clubs,
    career.userClubId,
    career.season,
    career.internationalCompetitions
  );
  assert.ok(rankings.world.length >= 10);
  assert.ok(rankings.europe.length >= 5);
  assert.ok(rankings.asia.length >= 5);
  assert.ok(rankings.africa.length >= 3);
  assert.ok(rankings.southAmerica.length >= 5);
  assert.ok(rankings.northAmerica.length >= 2);
  assert.ok(rankings.young.every((n) => n.age <= 21));
  assert.ok(rankings.byPosition.GK.every((n) => n.position === 'GK'));
  assert.ok(rankings.byPosition.DEF.every((n) => n.position === 'DEF'));
  assert.ok(rankings.byPosition.MID.every((n) => n.position === 'MID'));
  assert.ok(rankings.byPosition.FWD.every((n) => n.position === 'FWD'));

  // Complete season ceremony records awards on player.achievements and creates award news
  for (let md = 1; md <= 18; md++) {
    const userFx = career.fixtures.find(
      (f) =>
        f.matchday === md &&
        (f.homeClubId === career.userClubId || f.awayClubId === career.userClubId)
    )!;
    const live = createLiveMatch(
      userFx,
      career.clubs[userFx.homeClubId],
      career.clubs[userFx.awayClubId],
      { rng }
    );
    const finished = simulateRemainingMatch(
      live,
      career.clubs[userFx.homeClubId],
      career.clubs[userFx.awayClubId],
      rng
    );
    career = commitMatchday(career, finished, rng);
  }
  assert.equal(career.globalAwards!.ceremonyHistory.length, 1);
  assert.equal(career.globalAwards!.ceremonyHistory[0].awards.length, 16);
  assert.ok(career.globalAwards!.news.length >= 5);
  const updatedStar = career.clubs['ars'].squad.find((p) => p.id === starFwd.id)!;
  assert.ok(
    (updatedStar.achievements?.individualAwards.length ?? 0) >= 1,
    'Award winner must have individual awards logged in achievements'
  );

  // Legacy save migration cleanly backfills manager, internationalCompetitions, globalAwards, and player achievements
  const legacyRaw = { ...career } as Partial<CareerState>;
  delete legacyRaw.manager;
  delete legacyRaw.internationalCompetitions;
  delete legacyRaw.globalAwards;
  const migrated = migrateCareerState(legacyRaw as CareerState);
  assert.ok(migrated.manager && getManagerFullName(migrated.manager).length > 2);
  assert.ok(
    migrated.internationalCompetitions &&
      Object.keys(migrated.internationalCompetitions.editions).length === 10
  );
  assert.ok(migrated.globalAwards && migrated.globalAwards.currentRankings.world.length >= 10);
  assert.ok(migrated.clubs[migrated.userClubId].squad[0].achievements);
});

test('Match speed presets (1.00x to 4.00x) cycle cleanly, synchronize tick delays, and clamp bounds', () => {
  assert.deepEqual([...MATCH_SPEED_MULTIPLIERS], [1, 1.25, 1.5, 1.75, 2, 4]);
  assert.equal(MATCH_SPEED_OPTIONS.length, 6);
  assert.equal(formatMatchSpeedMultiplier(1), '1.00x');
  assert.equal(formatMatchSpeedMultiplier(1.75), '1.75x');
  assert.equal(formatMatchSpeedMultiplier(4), '4.00x');

  // Cycle passes cleanly through all 6 speeds
  let cur: (typeof MATCH_SPEED_MULTIPLIERS)[number] = 1;
  const visited: number[] = [cur];
  for (let i = 0; i < 6; i++) {
    cur = getNextMatchSpeedMultiplier(cur);
    visited.push(cur);
  }
  assert.deepEqual(visited, [1, 1.25, 1.5, 1.75, 2, 4, 1]);

  // Higher speed strictly lowers or matches tick delay without crashing or dipping below 140ms
  const d1 = getAdaptiveTickDelayMs({
    speedSettings: { preset: 'normal', customMsPerMinute: 453, multiplier: 1 },
    latestEventType: 'goal',
    isCommentaryActive: false,
    estimatedRemainingSpeechMs: 100,
    queuedCommentaryCount: 0,
    audioMutedOrSilent: false,
  });
  const d2 = getAdaptiveTickDelayMs({
    speedSettings: { preset: 'normal', customMsPerMinute: 453, multiplier: 2 },
    latestEventType: 'goal',
    isCommentaryActive: false,
    estimatedRemainingSpeechMs: 100,
    queuedCommentaryCount: 0,
    audioMutedOrSilent: false,
  });
  const d4 = getAdaptiveTickDelayMs({
    speedSettings: { preset: 'normal', customMsPerMinute: 453, multiplier: 4 },
    latestEventType: 'pass',
    isCommentaryActive: false,
    estimatedRemainingSpeechMs: 0,
    queuedCommentaryCount: 0,
    audioMutedOrSilent: false,
  });
  assert.ok(d1 >= d2);
  assert.ok(d4 >= 140);
});

test('Live match auto-substitutions, minor injury preference, max 5 sub limit, and appearance credit', () => {
  const rng = makeSeededRng(7701);
  let career = createNewCareer('premier-league', 'ars', rng);
  const fx = career.fixtures.find((f) => f.matchday === 1 && f.homeClubId === 'ars') ?? career.fixtures[0];
  const home = career.clubs[fx.homeClubId];
  const away = career.clubs[fx.awayClubId];

  // Deterministic injury on minute 15 -> with autoSubMinorInjuries=true, sub should trigger; with false, minor injuries stay on pitch unless moderate/severe
  let live = createLiveMatch(fx, home, away, {
    userClubId: 'ars',
    autoSubMinorInjuries: true,
    rng,
  });
  assert.equal(live.homeActiveIds?.length, 11);
  assert.ok((live.homeBenchIds?.length ?? 0) >= 5);
  assert.equal(live.maxSubs, 5);

  const subbedSet = new Set<string>();
  while (!live.finished) {
    live = stepLiveMatchMinute(live, home, away, {
      userClubId: 'ars',
      autoSubMinorInjuries: true,
      rng,
    });
    for (const id of live.homeSubInIds ?? []) subbedSet.add(id);
  }

  assert.ok((live.homeSubsUsed ?? 0) <= 5, 'User substitutions must never exceed maxSubs=5');
  assert.ok((live.awaySubsUsed ?? 0) <= 5, 'AI substitutions must never exceed maxSubs=5');
  assert.ok((live.homeSubsUsed ?? 0) >= 1, 'Second-half fatigue/tactical auto-sub should occur');
  assert.ok(live.homeEffectiveFormation);

  // Committing matchday credits appearances to starters AND subbed-in players
  const preApps = new Map(home.squad.map((p) => [p.id, p.appearances]));
  career = commitMatchday(career, live, rng);
  const updatedHome = career.clubs[home.id];
  for (const subInId of subbedSet) {
    const updatedPlayer = updatedHome.squad.find((p) => p.id === subInId);
    if (updatedPlayer) {
      assert.equal(
        updatedPlayer.appearances,
        (preApps.get(subInId) ?? 0) + 1,
        `Substitute ${updatedPlayer.name} must receive appearance credit`
      );
    }
  }
});

test('Smart autoPickLineup excludes injured/suspended players, rotates fatigued stars, and recommends best formation', () => {
  const rng = makeSeededRng(3312);
  const career = createNewCareer('premier-league', 'ars', rng);
  const club = career.clubs['ars'];
  const bestFwd = club.squad.find((p) => p.position === 'FWD')!;
  const bestMid = club.squad.find((p) => p.position === 'MID')!;

  const patchedSquad = club.squad.map((p) => {
    if (p.id === bestFwd.id) {
      return { ...p, injury: createPlayerInjury(bestFwd, 'hamstring', 1, 1, rng), suspendedMatches: 0 };
    }
    if (p.id === bestMid.id) {
      return { ...p, suspendedMatches: 2 };
    }
    return p;
  });

  const picked = autoPickLineup(patchedSquad, '4-3-3');
  const starterIds = new Set(picked.slice(0, 11).map((p) => p.id));
  assert.ok(!starterIds.has(bestFwd.id), 'Injured starter must be moved out of Starting XI');
  assert.ok(!starterIds.has(bestMid.id), 'Suspended starter must be moved out of Starting XI');

  // High fatigue rotation picks fresher option when preferRotation=true
  const tiredSquad = club.squad.map((p, idx) => (idx < 11 ? { ...p, fatigue: 92 } : { ...p, fatigue: 10 }));
  const rotated = autoPickLineup(tiredSquad, club.formation, { preferRotation: true });
  const freshStarters = rotated.slice(0, 11).filter((p) => (p.fatigue ?? 0) < 50).length;
  assert.ok(freshStarters >= 3, 'Rotation mode should bring fresh bench players into the XI');

  const rec = recommendBestFormationForSquad(club.squad, club.formation);
  assert.ok(FORMATION_LIST.includes(rec.formation));
  assert.ok(rec.avgStarterOvr > 60);
});

test('Global player search across all 60 clubs, shortlist, player exchange, counteroffers, and player transfer requests', () => {
  const rng = makeSeededRng(9091);
  let career = createNewCareer('premier-league', 'ars', rng);
  const userClub = career.clubs['ars'];
  userClub.budget = 250_000_000;

  // 1. Search players across all clubs (e.g. Bayern Munich in Bundesliga)
  const bayernResults = searchAllWorldPlayers(career, { clubId: 'fcbm' }, 'en');
  assert.ok(bayernResults.length >= 18, 'Global search must find Bayern players across leagues');

  const spanishPlayers = searchAllWorldPlayers(career, { nationality: 'ESP', minRating: 78 }, 'en');
  assert.ok(spanishPlayers.every((r) => r.player.nationality === 'ESP' || r.player.secondaryNationality === 'ESP'));
  assert.ok(spanishPlayers.every((r) => r.player.rating >= 78));

  // 2. Shortlist toggle
  const targetRes = bayernResults.find((r) => r.player.rating >= 80 && r.player.rating <= 88) ?? bayernResults[0];
  career = toggleShortlistPlayer(career, targetRes.player.id);
  assert.ok(career.shortlistPlayerIds?.includes(targetRes.player.id));

  // 3. Submit outgoing offer slightly below asking to trigger AI counteroffer, plus player exchange
  const swapCandidate = userClub.squad[userClub.squad.length - 1];
  const bidFee = Math.max(500_000, Math.round((targetRes.askingPrice * 0.78 - swapCandidate.value * 0.5) / 100_000) * 100_000);
  const submitRes = submitOutgoingTransferOffer(career, {
    playerId: targetRes.player.id,
    dealType: 'permanent',
    fee: bidFee,
    proposedWage: Math.round(targetRes.player.wage * 1.25),
    contractYears: 4,
    exchangePlayerId: swapCandidate.id,
  });
  assert.ok(!submitRes.error && submitRes.offer);
  career = submitRes.state;
  if (submitRes.offer!.status === 'countered') {
    const accRes = respondToOutgoingCounteroffer(career, submitRes.offer!.id, 'accept-counter');
    assert.ok(!accRes.error && accRes.offer?.status === 'accepted');
    career = accRes.state;
  }
  assert.ok(
    career.clubs['ars'].squad.some((p) => p.id === targetRes.player.id),
    'Signed player must join user squad'
  );
  assert.ok((career.transferHistoryLog?.length ?? 0) >= 1, 'Negotiation must be logged in transferHistoryLog');

  // 4. Transfer list own player & test interested clubs + incoming offer resolution
  const listedPlayer = career.clubs['ars'].squad[13];
  const availRes = setUserPlayerAvailability(career, listedPlayer.id, 'available-transfer', listedPlayer.value);
  assert.ok(!availRes.error);
  career = availRes.state;
  const interested = getInterestedClubsForPlayer(career, career.clubs['ars'].squad[13]);
  assert.ok(Array.isArray(interested));

  // Simulate matchday offers & player requests pipeline
  const simReq = processMatchdayTransferRequestsAndOffers(
    { ...career, matchday: 6 },
    4,
    makeSeededRng(42)
  );
  career = simReq;
  if ((career.transferOffers ?? []).some((o) => o.direction === 'incoming' && o.status === 'pending')) {
    const inc = career.transferOffers!.find((o) => o.direction === 'incoming' && o.status === 'pending')!;
    const rejRes = respondToIncomingOffer(career, inc.id, 'reject');
    assert.equal(rejRes.offer?.status, 'rejected');
    career = rejRes.state;
  }

  // 5. Player transfer request resolution
  const benchPlayer = career.clubs['ars'].squad[15];
  career = {
    ...career,
    playerTransferRequests: [
      {
        id: 'preq-test-1',
        playerId: benchPlayer.id,
        playerName: benchPlayer.name,
        playerPosition: benchPlayer.position,
        playerRating: benchPlayer.rating,
        playerNationality: benchPlayer.nationality,
        clubId: 'ars',
        reason: 'low-playing-time',
        status: 'pending',
        headline: 'Seeking regular football',
        headlineFa: 'درخواست زمان بازی بیشتر',
        detail: 'Player wants more starts.',
        detailFa: 'بازیکن فرصت بازی بیشتری می‌خواهد.',
        createdSeason: 1,
        createdMatchday: 6,
      },
    ],
  };
  const convRes = resolvePlayerTransferRequest(career, 'preq-test-1', 'negotiate-role');
  assert.equal(convRes.success, true);
  assert.equal(convRes.state.playerTransferRequests?.[0].status, 'negotiated');
});

test('Manager career contract extension, AI club job offers, negotiation, and cross-league club switch', () => {
  const rng = makeSeededRng(5521);
  let career = createNewCareer('premier-league', 'ars', rng);

  // Boost reputation & simulate enough progress so clubs across leagues make offers
  career = {
    ...career,
    matchday: 9,
    manager: {
      ...career.manager!,
      reputation: 88,
      stats: { ...career.manager!.stats, matchesManaged: 20, wins: 15, trophies: 2 },
    },
  };

  const extRes = extendManagerContract(career);
  assert.equal(extRes.success, true);
  assert.equal(extRes.state.manager?.contract?.yearsRemaining, 3);
  career = extRes.state;

  // Trigger AI job offers until at least one arrives
  for (let i = 0; i < 6 && (career.managerOffers ?? []).length === 0; i++) {
    career = generateManagerJobOffers(career, makeSeededRng(100 + i));
  }
  assert.ok((career.managerOffers?.length ?? 0) >= 1, 'High-rep manager should receive AI club offers');

  const offer = career.managerOffers![0];
  const negRes = negotiateManagerJobOffer(career, offer.id, Math.round(offer.proposedSalary * 1.1), 4);
  assert.equal(negRes.accepted, true);
  career = negRes.state;

  // Reject test on secondary offer if present, or verify acceptManagerJobOffer switches club & keeps career history
  const prevClubId = career.userClubId;
  const switchRes = acceptManagerJobOffer(career, offer.id);
  assert.ok(!switchRes.error);
  career = switchRes.state;
  assert.equal(career.userClubId, offer.clubId);
  assert.notEqual(career.userClubId, prevClubId);
  assert.equal(career.leagueId, offer.leagueId);
  assert.equal(career.manager?.contract?.clubId, offer.clubId);
  assert.ok((career.manager?.stats.trophies ?? 0) >= 2, 'Career trophies must persist after club change');

  // Verify AI manager movement simulator works cleanly
  const aiMoved = simulateAiManagerMovements({ ...career, matchday: 9 }, makeSeededRng(7));
  assert.ok(aiMoved.clubs[aiMoved.userClubId]);
});

test('Player nationality dual profile, FIFA international windows, and legacy save migration', () => {
  const rng = makeSeededRng(8812);
  let career = createNewCareer('premier-league', 'ars', rng);
  const sample = ensurePlayerNationalityProfile(career.clubs['ars'].squad[0]);
  assert.ok(sample.countryOfBirth);
  assert.ok(sample.representedNation);
  assert.ok(typeof sample.nationalTeamCaps === 'number');
  assert.ok(getCountryInfo(sample.nationality).colors.length === 3);

  // International window at Matchday 5 updates national team caps and call-ups
  const intlRes = simulateInternationalWindow(career.clubs, 1, 5, false, rng);
  const calledPlayers = intlRes.clubs['ars'].squad.filter((p) => p.internationalCallUp);
  assert.ok(calledPlayers.length >= 1, 'At least one Arsenal star should receive an international call-up');

  // Backward-compatible migration of legacy saves missing v3/v4 fields
  const legacySave = { ...career } as Partial<CareerState>;
  delete legacySave.transferOffers;
  delete legacySave.playerTransferRequests;
  delete legacySave.managerOffers;
  delete legacySave.notifications;
  delete legacySave.shortlistPlayerIds;
  delete legacySave.leagueFixtures;
  delete legacySave.autoSubMinorInjuries;

  const migrated = migrateCareerState(legacySave as CareerState);
  assert.ok(Array.isArray(migrated.transferOffers));
  assert.ok(Array.isArray(migrated.playerTransferRequests));
  assert.ok(Array.isArray(migrated.managerOffers));
  assert.ok(Array.isArray(migrated.notifications));
  assert.ok(Array.isArray(migrated.shortlistPlayerIds));
  assert.ok(migrated.leagueFixtures && Object.keys(migrated.leagueFixtures).length === 8);
  assert.equal(migrated.autoSubMinorInjuries, true);
});

test('Adaptive mobile performance classification, budget scaling, and frame telemetry stats', () => {
  assert.equal(
    classifyDevicePerformanceTier({
      hardwareConcurrency: 2,
      deviceMemoryGb: 2,
      isCoarsePointer: true,
      prefersReducedMotion: false,
      saveData: false,
    }),
    'battery-saver'
  );
  assert.equal(
    classifyDevicePerformanceTier({
      hardwareConcurrency: 8,
      deviceMemoryGb: 8,
      isCoarsePointer: true,
      prefersReducedMotion: false,
      saveData: true,
    }),
    'battery-saver'
  );
  assert.equal(
    classifyDevicePerformanceTier({
      hardwareConcurrency: 6,
      deviceMemoryGb: 4,
      isCoarsePointer: true,
      prefersReducedMotion: false,
      saveData: false,
    }),
    'balanced'
  );
  assert.equal(
    classifyDevicePerformanceTier({
      hardwareConcurrency: 8,
      deviceMemoryGb: 8,
      isCoarsePointer: false,
      prefersReducedMotion: false,
      saveData: false,
    }),
    'high'
  );

  const saverBudget = resolveAdaptiveBudget('battery-saver');
  const balancedBudget = resolveAdaptiveBudget('balanced');
  const highBudget = resolveAdaptiveBudget('high');
  assert.equal(saverBudget.useBackdropBlur, false);
  assert.equal(saverBudget.simplifyShadows, true);
  assert.equal(highBudget.useBackdropBlur, true);
  assert.ok(saverBudget.initialSearchBatchSize < highBudget.initialSearchBatchSize);
  assert.ok(balancedBudget.maxLiveCommentaryRows <= highBudget.maxLiveCommentaryRows);

  const emptyStats = computeFrameStats([]);
  assert.equal(emptyStats.sampleCount, 0);
  assert.equal(emptyStats.avgFps, 60);

  const deltas = [16.5, 16.7, 16.6, 33.4, 16.8, 41.2, 16.5, 16.6, 16.7, 16.8];
  const stats = computeFrameStats(deltas);
  assert.equal(stats.sampleCount, 10);
  assert.equal(stats.droppedFrames, 2);
  assert.ok(stats.avgFps >= 40 && stats.avgFps <= 60);
  assert.ok(stats.p95FrameMs >= 33);
});

test('Optimized match simulation preserves exact PRNG determinism and high throughput', () => {
  const careerA = createNewCareer('premier-league', 'ars', makeSeededRng(4242));
  const fx = careerA.fixtures.find((f) => f.matchday === 1)!;
  const home = careerA.clubs[fx.homeClubId];
  const away = careerA.clubs[fx.awayClubId];

  // Step-by-step live loop vs fast batch in-place loop must produce byte-identical outputs
  const rngLive = makeSeededRng(98765);
  let liveState = createLiveMatch(fx, home, away, { userClubId: 'ars', rng: rngLive });
  while (!liveState.finished) {
    liveState = stepLiveMatchMinute(liveState, home, away, {
      userClubId: 'ars',
      rng: rngLive,
    });
  }

  const rngBatch = makeSeededRng(98765);
  const initialBatch = createLiveMatch(fx, home, away, { userClubId: 'ars', rng: rngBatch });
  const batchState = simulateRemainingMatch(initialBatch, home, away, rngBatch, {
    userClubId: 'ars',
  });

  assert.equal(batchState.homeGoals, liveState.homeGoals);
  assert.equal(batchState.awayGoals, liveState.awayGoals);
  assert.equal(batchState.homeShots, liveState.homeShots);
  assert.equal(batchState.awayShots, liveState.awayShots);
  assert.equal(batchState.homePossession, liveState.homePossession);
  assert.deepEqual(batchState.events, liveState.events);

  // Throughput check across 30 full fixtures
  const t0 = performance.now();
  const benchRng = makeSeededRng(13579);
  for (let i = 0; i < 30; i++) {
    const f = careerA.fixtures[i % careerA.fixtures.length];
    const simmed = simulateFullFixture(f, careerA.clubs[f.homeClubId], careerA.clubs[f.awayClubId], benchRng);
    assert.equal(simmed.finished, true);
  }
  const elapsedMs = performance.now() - t0;
  assert.ok(elapsedMs < 1500, `Expected 30 full fixtures under 1500ms, got ${elapsedMs.toFixed(1)}ms`);
});

test('Formation ratings WeakMap cache, awards projection cache, and deferred career save lifecycle', () => {
  const career = createNewCareer('la-liga', 'rma', makeSeededRng(6543));
  const club = career.clubs['rma'];

  // Formation/mentality changes must never hit a stale WeakMap entry
  const r433 = getTeamLineRatings({ ...club, formation: '4-3-3', mentality: 'balanced' });
  const r433Repeat = getTeamLineRatings({ ...club, formation: '4-3-3', mentality: 'balanced' });
  assert.deepEqual(r433, r433Repeat);

  const r541Def = getTeamLineRatings({ ...club, formation: '5-4-1', mentality: 'defensive' });
  const r433Att = getTeamLineRatings({ ...club, formation: '4-3-3', mentality: 'attacking' });
  assert.ok(r541Def.defense >= r433Att.defense);
  assert.ok(r433Att.attack >= r541Def.attack);

  // Projected awards cache consistency
  const awardsFirst = evaluateProjectedAwards(career.clubs, career.userClubId, undefined, undefined, career.matchday);
  const awardsSecond = evaluateProjectedAwards(career.clubs, career.userClubId, undefined, undefined, career.matchday);
  assert.equal(awardsFirst.length, GLOBAL_AWARD_LIST.length);
  assert.deepEqual(awardsFirst, awardsSecond);

  // Storage deferred save & flush without throwing in Node or browser
  const store = new Map<string, string>();
  const prevStorage = (globalThis as { localStorage?: Storage }).localStorage;
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
  };
  try {
    scheduleSaveCareer(career, 200);
    flushPendingCareerSave();
    clearPendingCareerSave();
    assert.ok(store.has('orange_socor_career_v1'));
  } finally {
    (globalThis as { localStorage?: unknown }).localStorage = prevStorage;
  }
});

test('Playable European & International Competitions: zero auto-sim for user matches, 4 distinct formats, ET/Penalties knockouts, manual subs, and migration', () => {
  const rng = makeSeededRng(5566);
  let career = createNewCareer('premier-league', 'ars', rng);

  // 1. Verify all 4 authentic formats exist across the 10 competitions
  assert.equal(career.internationalCompetitions!.editions.ucl.format, 'league-phase');
  assert.equal(career.internationalCompetitions!.editions.uel.format, 'league-phase');
  assert.equal(career.internationalCompetitions!.editions.uecl.format, 'league-phase');
  assert.equal(career.internationalCompetitions!.editions.usc.format, 'super-cup');
  assert.equal(career.internationalCompetitions!.editions.acle.format, 'group-stage');
  assert.equal(career.internationalCompetitions!.editions.libertadores.format, 'group-stage');
  assert.equal(career.internationalCompetitions!.editions['concacaf-cc'].format, 'knockout-bracket');
  assert.equal(career.internationalCompetitions!.editions.acle.groups?.length, 2);

  // Non-UEFA club resolution produces full 21-man playable squads
  const alHilal = resolvePlayableInternationalClub(
    'afc-hilal',
    career.clubs,
    career.internationalCompetitions!.editions.acle.participants
  );
  assert.ok(alHilal && alHilal.squad.length === 21);

  // 2. Commit MD 1 & MD 2 domestically: AI UCL matches simulate, user's MD 2 UCL match MUST stay unplayed
  for (let md = 1; md <= 2; md++) {
    const fx = career.fixtures.find(
      (f) => f.matchday === md && (f.homeClubId === 'ars' || f.awayClubId === 'ars')
    )!;
    const simmed = simulateFullFixture(
      fx,
      career.clubs[fx.homeClubId],
      career.clubs[fx.awayClubId],
      rng,
      { userClubId: 'ars' }
    );
    career = commitMatchday(career, simmed, rng);
  }

  const upcomingUser = getUpcomingUserInternationalMatches(career);
  assert.ok(upcomingUser.length >= 1);
  const firstUserIntl = upcomingUser[0];
  assert.equal(firstUserIntl.match.scheduledMatchday, 2);
  assert.equal(firstUserIntl.match.played, false);

  const md2AiMatches = career.internationalCompetitions!.editions.ucl.matches.filter(
    (m) => m.scheduledMatchday === 2 && m.homeClubId !== 'ars' && m.awayClubId !== 'ars'
  );
  assert.ok(md2AiMatches.length > 0 && md2AiMatches.every((m) => m.played));

  // 3. Test live manual substitution during user's playable European match
  const ctx = buildInternationalMatchSimContext(
    firstUserIntl.match,
    firstUserIntl.edition.matches,
    career.clubs,
    career.rivalries ?? [],
    'ars',
    true,
    rng
  )!;
  assert.ok(ctx.simContext.competitionContext?.shortCode === 'UCL');

  let liveIntl = createLiveMatch(ctx.fixture, ctx.homeClub, ctx.awayClub, { ...ctx.simContext, rng });
  const userIsHome = ctx.homeClub.id === 'ars';
  const outId = (userIsHome ? liveIntl.homeActiveIds : liveIntl.awayActiveIds)![10];
  const inId = (userIsHome ? liveIntl.homeBenchIds : liveIntl.awayBenchIds)![0];
  liveIntl = applyManualSubstitution(liveIntl, ctx.homeClub, ctx.awayClub, 'ars', outId, inId);
  assert.equal(userIsHome ? liveIntl.homeSubsUsed : liveIntl.awaySubsUsed, 1);
  assert.ok(liveIntl.events.some((e) => e.type === 'substitution'));

  const finishedIntl = simulateRemainingMatch(liveIntl, ctx.homeClub, ctx.awayClub, rng, ctx.simContext);
  career = commitInternationalMatch(career, firstUserIntl.match.id, finishedIntl, rng);

  const playedUserUcl = career.internationalCompetitions!.editions.ucl.matches.find(
    (m) => m.id === firstUserIntl.match.id
  )!;
  assert.equal(playedUserUcl.played, true);
  assert.ok(playedUserUcl.matchReport);
  assert.ok((career.internationalCompetitions!.editions.ucl.playerStats?.length ?? 0) > 0);

  // 4. Test explicit manual simulateUserInternationalMatch on MD 4 user match
  for (let md = 3; md <= 4; md++) {
    const fx = career.fixtures.find(
      (f) => f.matchday === md && (f.homeClubId === 'ars' || f.awayClubId === 'ars')
    )!;
    const simmed = simulateFullFixture(
      fx,
      career.clubs[fx.homeClubId],
      career.clubs[fx.awayClubId],
      rng,
      { userClubId: 'ars' }
    );
    career = commitMatchday(career, simmed, rng);
  }
  const md4Playable = getNextPlayableUserInternationalMatch(career)!;
  assert.equal(md4Playable.match.scheduledMatchday, 4);
  career = simulateUserInternationalMatch(career, md4Playable.match.id, rng);
  const md4Updated = career.internationalCompetitions!.editions.ucl.matches.find(
    (m) => m.id === md4Playable.match.id
  )!;
  assert.equal(md4Updated.played, true);

  // 5. Legacy save migration backfills format, groups, topAssisters, and playerStats
  const legacySnapshot = structuredClone(career);
  delete legacySnapshot.internationalCompetitions!.editions.acle.format;
  delete legacySnapshot.internationalCompetitions!.editions.acle.groups;
  delete legacySnapshot.internationalCompetitions!.editions.acle.topAssisters;
  delete legacySnapshot.internationalCompetitions!.editions.acle.playerStats;
  const migrated = migrateCareerState(legacySnapshot);
  assert.equal(migrated.internationalCompetitions!.editions.acle.format, 'group-stage');
  assert.equal(migrated.internationalCompetitions!.editions.acle.groups?.length, 2);
  assert.ok(Array.isArray(migrated.internationalCompetitions!.editions.acle.topAssisters));
  assert.ok(Array.isArray(migrated.internationalCompetitions!.editions.acle.playerStats));
});

test('Loan System: 1-season & multi-season loans automatically return players, preserve stats/age/contract, notify, protect, and heal saves', () => {
  const rng = makeSeededRng(5150);
  let career = createNewCareer('premier-league', 'ars', rng);

  // 1. Loan out a bench player for 1 season
  const loPlayer = { ...career.clubs['ars'].squad[12] };
  const origAge = loPlayer.age;
  const origContract = Math.max(3, loPlayer.contractYears ?? 3);
  career.clubs['ars'].squad[12].contractYears = origContract;

  const loRes = loanOutSquadPlayer(career, loPlayer.id, rng, 1);
  assert.equal(loRes.error, undefined);
  career = loRes.state;
  const outDeal = loRes.deal!;
  assert.equal(outDeal.durationSeasons, 1);
  assert.equal(outDeal.fromClubId, 'ars');
  assert.equal(outDeal.status, 'active');

  // Player must be registered at destination club, removed from parent club, and visible in Global Search
  assert.equal(career.clubs['ars'].squad.some((p) => p.id === loPlayer.id), false);
  const destPlayer = career.clubs[outDeal.toClubId].squad.find((p) => p.id === loPlayer.id);
  assert.ok(destPlayer, 'Loaned-out player must be registered in destination club squad');
  assert.equal(destPlayer!.loanInfo?.parentClubId, 'ars');
  assert.equal(destPlayer!.loanInfo?.loanId, outDeal.id);

  const searchHit = searchAllWorldPlayers(career, { query: loPlayer.name }, 'en').find(
    (r) => r.player.id === loPlayer.id
  );
  assert.ok(searchHit, 'Loaned-out player must remain searchable in Global Search');

  // Loaned player must be protected from outgoing bids, AI transfers, and mid-loan retirement
  const blockedBid = submitOutgoingTransferOffer(career, {
    playerId: loPlayer.id,
    dealType: 'permanent',
    fee: 50_000_000,
    proposedWage: 120_000,
    contractYears: 4,
  });
  assert.ok(blockedBid.error, 'Active loaned player cannot be transferred via outgoing bid');

  // Simulate appearances/goals during loan spell + MD 16 pre-return reminder notification
  career.clubs[outDeal.toClubId].squad = career.clubs[outDeal.toClubId].squad.map((p) =>
    p.id === loPlayer.id ? { ...p, appearances: 14, goals: 6, assists: 4, age: origAge } : p
  );
  career = processMatchdayLoanChecks({ ...career, matchday: 16 });
  assert.ok(
    (career.notifications ?? []).some((n) => n.category === 'loan' && n.relatedId === outDeal.id),
    'Pre-return notification must fire near end of loan season'
  );

  // 2. Also loan IN a player for 1 season from another club via submitOutgoingTransferOffer
  const targetClub = career.clubs['che'];
  const inCandidate = targetClub.squad[13];
  const inAsk = Math.max(2_000_000, inCandidate.value * 2);
  const loanInOffer = submitOutgoingTransferOffer(career, {
    playerId: inCandidate.id,
    dealType: 'loan',
    fee: inAsk,
    proposedWage: Math.max(40_000, inCandidate.wage),
    contractYears: 1,
    loanDurationSeasons: 1,
    buyOptionFee: inCandidate.value,
  });
  assert.equal(loanInOffer.error, undefined);
  assert.equal(loanInOffer.offer?.status, 'accepted');
  career = loanInOffer.state;
  const inDeal = career.activeLoans!.find((d) => d.playerId === inCandidate.id)!;
  assert.ok(inDeal && inDeal.fromClubId === 'che' && inDeal.toClubId === 'ars');
  assert.ok(career.clubs['ars'].squad.some((p) => p.id === inCandidate.id));

  // Guard: loaned-in player cannot be sold by user club
  const sellLoanIn = sellSquadPlayer(career, inCandidate.id);
  assert.ok(sellLoanIn.error, 'Loaned-in player cannot be sold');

  // 3. Also start a 2-season multi-season loan
  const multiPlayer = career.clubs['ars'].squad[11];
  const multiRes = loanOutSquadPlayer(career, multiPlayer.id, rng, 2);
  assert.equal(multiRes.error, undefined);
  career = multiRes.state;
  const multiDeal = multiRes.deal!;
  assert.equal(multiDeal.seasonsRemaining, 2);
  assert.equal(multiDeal.endSeason, 2);

  // Advance Season 1 -> Season 2
  const s2 = advanceToNewSeason({ ...career, seasonComplete: true, matchday: 18 }, rng);
  assert.equal(s2.season, 2);

  // 1-season loaned-out player automatically returns to 'ars' with exact +1 age, intact stats, no duplicate at toClub
  const returnedOut = s2.clubs['ars'].squad.find((p) => p.id === loPlayer.id);
  assert.ok(returnedOut, '1-season loaned-out player must automatically return to parent club in Season 2');
  assert.equal(returnedOut!.age, origAge + 1, 'Returning player must age exactly +1 year (no double aging)');
  assert.equal(returnedOut!.loanInfo, undefined, 'loanInfo must be cleared upon return');
  assert.ok((returnedOut!.careerAppearances ?? 0) >= 14, 'Loan appearances must fold into career stats');
  assert.ok((returnedOut!.careerGoals ?? 0) >= 6, 'Loan goals must fold into career stats');
  assert.equal(
    s2.clubs[outDeal.toClubId].squad.some((p) => p.id === loPlayer.id),
    false,
    'Returned player must be removed from loan club (zero duplicates)'
  );

  // 1-season loaned-in player returns to parent club 'che' (NOT deleted from game!)
  assert.equal(s2.clubs['ars'].squad.some((p) => p.id === inCandidate.id), false);
  const returnedToChe = s2.clubs['che'].squad.find((p) => p.id === inCandidate.id);
  assert.ok(returnedToChe, '1-season loaned-in player must return to parent club che and never disappear');
  assert.equal(returnedToChe!.loanInfo, undefined);

  // Completed loans recorded in loanHistory and notifications emitted
  assert.ok((s2.loanHistory ?? []).some((h) => h.id === outDeal.id && h.status === 'completed'));
  assert.ok((s2.loanHistory ?? []).some((h) => h.id === inDeal.id && h.status === 'completed'));
  assert.ok((s2.notifications ?? []).some((n) => n.category === 'loan' && n.id.includes(outDeal.id)));

  // Multi-season (2-season) loan MUST stay at destination club for Season 2
  const activeMultiS2 = s2.activeLoans!.find((d) => d.id === multiDeal.id)!;
  assert.ok(activeMultiS2 && activeMultiS2.seasonsRemaining === 1);
  assert.ok(
    s2.clubs[multiDeal.toClubId].squad.some((p) => p.id === multiPlayer.id),
    'Multi-season loan must stay registered at loan club during Season 2'
  );
  assert.equal(s2.clubs['ars'].squad.some((p) => p.id === multiPlayer.id), false);

  // Advance Season 2 -> Season 3: multi-season loan now expires and returns automatically
  const s3 = advanceToNewSeason({ ...s2, seasonComplete: true, matchday: 18 }, rng);
  assert.equal(s3.season, 3);
  assert.ok(
    s3.clubs['ars'].squad.some((p) => p.id === multiPlayer.id),
    'Multi-season loaned-out player must return to parent club at end of Season 2'
  );
  assert.equal(s3.clubs[multiDeal.toClubId].squad.some((p) => p.id === multiPlayer.id), false);
  assert.ok((s3.loanHistory ?? []).some((h) => h.id === multiDeal.id && h.status === 'completed'));

  // 4. Test extendLoanDeal & broken-save healing via migrateCareerState
  const extPlayer = s3.clubs['ars'].squad[12];
  const extLoanStart = loanOutSquadPlayer(s3, extPlayer.id, rng, 1);
  assert.equal(extLoanStart.error, undefined);
  const extRes = extendLoanDeal(extLoanStart.state, extLoanStart.deal!.id, 1);
  assert.equal(extRes.error, undefined);
  assert.equal(extRes.deal!.seasonsRemaining, 2);
  assert.equal(extRes.deal!.status, 'extended');

  // Legacy broken save missing destination registration heals on migrateCareerState()
  const brokenSave = structuredClone(extRes.state);
  const brokenToId = extLoanStart.deal!.toClubId;
  brokenSave.clubs[brokenToId].squad = brokenSave.clubs[brokenToId].squad.filter(
    (p) => p.id !== extPlayer.id
  );
  const healed = migrateCareerState(brokenSave);
  assert.ok(
    healed.clubs[brokenToId].squad.some((p) => p.id === extPlayer.id && p.loanInfo),
    'migrateCareerState must repair missing loaned player registration at loan club'
  );
});

test('35. Post-match transition never auto-navigates to league or competition tables after non-domestic matches', () => {
  let state = createNewCareer('premier-league', 'ars', makeSeededRng(420));
  const intl = state.internationalCompetitions!;
  const ucl = intl.editions.ucl;
  const userMatch = ucl.matches.find(
    (m) =>
      !m.played &&
      (m.homeClubId === state.userClubId || m.awayClubId === state.userClubId)
  )!;
  assert.ok(userMatch, 'User must have a playable UCL match');

  // Advance domestic matchday so the international match is scheduled/ready
  state = { ...state, matchday: Math.max(state.matchday, userMatch.scheduledMatchday) };
  const built = buildInternationalMatchSimContext(
    userMatch,
    ucl.matches,
    state.clubs,
    state.rivalries ?? [],
    state.userClubId,
    true,
    makeSeededRng(421)
  )!;
  assert.ok(built);

  const liveResult = simulateFullFixture(
    built.fixture,
    built.homeClub,
    built.awayClub,
    makeSeededRng(422),
    built.simContext
  );

  // Mid-season international match returns directly to dashboard flow (no league/international redirect)
  const intlResolution = resolvePostMatchTransition(
    state,
    { kind: 'international', matchId: userMatch.id },
    liveResult,
    makeSeededRng(423)
  );
  assert.equal(intlResolution.nextTab, 'dashboard');
  assert.equal(intlResolution.openSeasonEnd, false);
  const committedMatch = intlResolution.state.internationalCompetitions!.editions.ucl.matches.find(
    (m) => m.id === userMatch.id
  )!;
  assert.equal(committedMatch.played, true);
  assert.equal(committedMatch.homeGoals, liveResult.homeGoals);
  assert.equal(committedMatch.awayGoals, liveResult.awayGoals);

  // Domestic match resolution uses the exact same normal post-match dashboard transition
  const domFx = state.fixtures.find(
    (f) =>
      !f.played &&
      f.matchday === state.matchday &&
      (f.homeClubId === state.userClubId || f.awayClubId === state.userClubId)
  )!;
  const domResult = simulateFullFixture(
    domFx,
    state.clubs[domFx.homeClubId],
    state.clubs[domFx.awayClubId],
    makeSeededRng(424),
    { userClubId: state.userClubId }
  );
  const domResolution = resolvePostMatchTransition(
    state,
    { kind: 'domestic' },
    domResult,
    makeSeededRng(425)
  );
  assert.equal(domResolution.nextTab, 'dashboard');
  assert.equal(domResolution.openSeasonEnd, false);
});

test('36. Live match state remains bounded and produces clean shootout & referee data without corrupt arrays', () => {
  const career = createNewCareer('premier-league', 'ars', makeSeededRng(501));
  const fx = career.fixtures[0];
  const home = career.clubs[fx.homeClubId];
  const away = career.clubs[fx.awayClubId];

  const live = createLiveMatch(fx, home, away, {
    userClubId: career.userClubId,
    mustHaveWinner: true,
  });
  const finished = simulateRemainingMatch(live, home, away, makeSeededRng(502), {
    userClubId: career.userClubId,
    mustHaveWinner: true,
  });

  assert.equal(finished.finished, true);
  assert.ok(finished.minute >= 90);
  assert.ok(finished.events.length > 0);
  assert.ok(Number.isFinite(finished.homePossession));
  assert.ok(Number.isFinite(finished.homeXG) && Number.isFinite(finished.awayXG));
  assert.ok(finished.refereeReport, 'Finished match must include referee report');
  if (finished.homeGoals === finished.awayGoals) {
    assert.ok(
      finished.penaltyShootout && finished.penaltyShootout.length >= 2 && finished.penaltiesWinnerId,
      'Must-have-winner knockout ties ending level must resolve via penalty shootout'
    );
  }
});

test('37. Interactive Relationship System: traits, statuses, 5 manager actions, medical support, match impact & season persistence', () => {
  const rng = makeSeededRng(7331);
  let career = createNewCareer('premier-league', 'ars', rng);
  const club = career.clubs['ars'];

  // 1. Personality traits and status tiers
  const p0 = club.squad[0];
  const p1 = club.squad[1];
  const p2 = club.squad[2];
  const p3 = club.squad[3];
  const traits0 = ensurePlayerTraits(p0);
  assert.equal(traits0.length, 2, 'Each player must have 2 deterministic social traits');

  assert.equal(levelToRelationshipStatus(90), 'best-friends');
  assert.equal(levelToRelationshipStatus(75), 'very-good');
  assert.equal(levelToRelationshipStatus(62), 'friendly');
  assert.equal(levelToRelationshipStatus(50), 'neutral');
  assert.equal(levelToRelationshipStatus(35), 'tension');
  assert.equal(levelToRelationshipStatus(20), 'bad-relationship');
  assert.equal(levelToRelationshipStatus(10), 'serious-conflict');

  const compat = computePersonalityCompatibility(p0, p1);
  assert.ok(compat.score >= 25 && compat.score <= 95);

  // 2. Seed a serious conflict pair with history and test manager actions + cooldown/limits
  const room = career.dressingRoom!;
  const conflictSeed = getOrBuildPairRelationship(club, room, p1.id, p2.id, 1, 1)!;
  career = {
    ...career,
    dressingRoom: {
      ...room,
      relationships: [
        {
          ...conflictSeed,
          level: 14,
          strength: 14,
          status: 'serious-conflict',
          kind: 'conflict',
          causeTag: 'training-argument',
          note: 'Heated training ground confrontation.',
          noteFa: 'درگیری لفظی در تمرین.',
        },
        ...room.relationships.filter((r) => r.id !== conflictSeed.id),
      ],
    },
  };

  // Action 1: Private Conversation on conflict pair
  const talkRes = talkToPlayerInPair(career, p1.id, p2.id, 'encourage', makeSeededRng(701));
  assert.equal(talkRes.error, undefined);
  assert.equal(talkRes.success, true);
  career = talkRes.state;
  const afterTalkRel = career.dressingRoom!.relationships.find((r) => r.id === conflictSeed.id)!;
  assert.ok((afterTalkRel.level ?? 0) > 14, 'Encouraging talk improves relationship level');
  assert.ok((afterTalkRel.history?.length ?? 0) >= 1, 'Interaction must append relationship history');

  // Same pair cannot receive second direct action on same matchday
  const blockedSameDay = arrangePairMeeting(career, p1.id, p2.id, 'mediate', rng);
  assert.ok(blockedSameDay.error, 'Pair cannot receive multiple direct actions on the same matchday');

  // Action 2: Arrange Meeting on another pair (p0 & p3)
  const meetRes = arrangePairMeeting(career, p0.id, p3.id, 'mediate', makeSeededRng(702));
  assert.equal(meetRes.error, undefined);
  career = meetRes.state;

  // Action 3: Pair Training on another pair (p2 & p3)
  const pairTrainRes = assignPairTraining(career, p2.id, p3.id);
  assert.equal(pairTrainRes.error, undefined);
  assert.equal(pairTrainRes.success, true);
  career = pairTrainRes.state;
  assert.ok((career.dressingRoom!.activePairTraining?.length ?? 0) >= 1);

  // Daily 3-action limit enforced
  const fourthAction = requestLeadershipIntervention(career, p0.id, p2.id);
  assert.ok(fourthAction.error, 'Daily limit of 3 pair actions per matchday must be enforced');

  // Advance to matchday 2 to test Action 4 (Team-Building) & Action 5 (Leadership Intervention)
  career = { ...career, matchday: 2 };
  const tbRes = organizeTeamBuilding(career, 'dinner', makeSeededRng(703));
  assert.equal(tbRes.error, undefined);
  assert.equal(tbRes.success, true);
  career = tbRes.state;

  const leaderRes = requestLeadershipIntervention(career, p1.id, p2.id, undefined, makeSeededRng(704));
  assert.equal(leaderRes.error, undefined);
  career = leaderRes.state;

  // Medical Room Teammate Support
  const injClub = career.clubs['ars'];
  const injuredTarget = injClub.squad[4];
  const injury = createPlayerInjury(injuredTarget, 'hamstring', 2, 1, rng);
  const injMoraleBefore = injuredTarget.morale ?? 74;
  career = {
    ...career,
    clubs: {
      ...career.clubs,
      ars: {
        ...injClub,
        squad: injClub.squad.map((p) => (p.id === injuredTarget.id ? { ...p, injury } : p)),
      },
    },
  };
  const supportRes = sendTeammateSupport(career, injuredTarget.id);
  assert.equal(supportRes.error, undefined);
  assert.equal(supportRes.success, true);
  career = supportRes.state;
  const supportedAfter = career.clubs['ars'].squad.find((p) => p.id === injuredTarget.id)!;
  assert.ok((supportedAfter.morale ?? 0) > injMoraleBefore, 'Teammate support boosts injured player morale');

  // Match effects reflect conflicts & positive pairs
  const effects = getPairwiseMatchEffects(career.clubs['ars'], career.dressingRoom);
  assert.ok(effects.conflictPairsOnPitch >= 1);
  assert.ok(effects.disciplineRiskMod > 0, 'Active conflict on pitch raises discipline risk');

  // Post-match progression & dynamic event resolution
  career = advanceRelationshipsAfterMatch(career, {
    starterIds: new Set(career.clubs['ars'].squad.slice(0, 11).map((p) => p.id)),
    goalLinks: [{ scorerId: p2.id, assistId: p3.id }],
    redCardIds: new Set<string>(),
    newlyInjuredIds: [],
    outcome: 'W',
    isDerby: false,
    rng: makeSeededRng(705),
  });
  if ((career.dressingRoom!.activeEvents?.length ?? 0) > 0) {
    const ev = career.dressingRoom!.activeEvents![0];
    const resolved = resolveRelationshipEventChoice(career, ev.id, ev.choices[0].id, makeSeededRng(706));
    assert.equal(resolved.error, undefined);
    career = resolved.state;
    assert.equal(
      (career.dressingRoom!.activeEvents ?? []).some((e) => e.id === ev.id),
      false,
      'Resolved relationship event should be removed from activeEvents'
    );
  }

  // Persistence across season rollover & save migration
  const preservedLevel = career.dressingRoom!.relationships.find((r) => r.id === conflictSeed.id)!.level!;
  const s2 = advanceToNewSeason({ ...career, seasonComplete: true, matchday: 18 }, makeSeededRng(707));
  const afterSeasonRel = s2.dressingRoom!.relationships.find((r) => r.id === conflictSeed.id);
  assert.ok(afterSeasonRel, 'Tracked relationship must persist across season transition');
  assert.equal(afterSeasonRel!.level, preservedLevel, 'Relationship level must survive season transition');

  const migrated = migrateCareerState(structuredClone(s2));
  assert.ok(migrated.dressingRoom!.relationships.some((r) => r.id === conflictSeed.id));
});

test('38. Iranian PGPL & American MLS: rosters, conferences, salary cap / DP rules, Hazfi Cup, and MLS Cup Playoffs', () => {
  const rng = makeSeededRng(3838);
  let pgpl = createNewCareer('persian-gulf-pro-league', 'prs', rng);
  assert.equal(getClubsForLeague(pgpl.clubs, 'persian-gulf-pro-league').length, 10);

  // Alireza Beiranvand at Tractor SC, Mehdi Taremi & Sardar Azmoun in abroadPlayers
  const tractor = pgpl.clubs['tra'];
  assert.ok(tractor, 'Tractor SC must exist in PGPL');
  assert.ok(
    tractor.squad.some((p) => p.name.includes('Beiranvand')),
    'Alireza Beiranvand must be registered at Tractor SC'
  );
  assert.ok(
    (pgpl.abroadPlayers ?? []).some((p) => p.name.includes('Taremi')) &&
      (pgpl.abroadPlayers ?? []).some((p) => p.name.includes('Azmoun')),
    'Iranian stars abroad (Taremi & Azmoun) must be available in abroadPlayers'
  );

  // Hazfi Cup unlocks by matchday 6 and is playable without auto-redirect
  assert.ok(pgpl.domesticCups?.['persian-gulf-pro-league']);
  assert.equal(pgpl.domesticCups!['persian-gulf-pro-league']!.cupNameEn, 'Hazfi Cup');
  for (let md = 1; md <= 6; md++) {
    const fx = pgpl.fixtures.find(
      (f) => f.matchday === md && (f.homeClubId === 'prs' || f.awayClubId === 'prs')
    )!;
    const res = simulateFullFixture(fx, pgpl.clubs[fx.homeClubId], pgpl.clubs[fx.awayClubId], rng, {
      userClubId: 'prs',
    });
    pgpl = commitMatchday(pgpl, res, rng);
  }
  const hazfiTie = getNextPlayableUserDomesticCupMatch(pgpl);
  assert.ok(hazfiTie, 'Persepolis Hazfi Cup QF tie must be playable by MD 6');
  const cupFx = {
    id: hazfiTie.id,
    matchday: hazfiTie.scheduledMatchday,
    homeClubId: hazfiTie.homeClubId,
    awayClubId: hazfiTie.awayClubId,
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
  const cupRes = simulateFullFixture(
    cupFx,
    pgpl.clubs[cupFx.homeClubId],
    pgpl.clubs[cupFx.awayClubId],
    rng,
    { userClubId: 'prs', mustHaveWinner: true }
  );
  const afterCup = resolvePostMatchTransition(pgpl, { kind: 'domestic-cup', matchId: hazfiTie.id }, cupRes, rng);
  assert.equal(afterCup.nextTab, 'dashboard');
  assert.equal(afterCup.state.domesticCups!['persian-gulf-pro-league']!.matches.find((m) => m.id === hazfiTie.id)!.played, true);

  // MLS Conferences, Messi at Inter Miami, Salary Cap, DP Slots & MLS Cup Playoffs
  let mls = createNewCareer('mls', 'mia', makeSeededRng(4041));
  const mia = mls.clubs['mia'];
  assert.ok(mia.squad.some((p) => p.name.includes('Messi')), 'Lionel Messi must lead Inter Miami');
  const standings = computeStandings(getClubsForLeague(mls.clubs, 'mls'), mls.fixtures);
  const conf = computeMlsConferenceTables(mls.clubs, mls.fixtures, standings);
  assert.equal(conf.east.length, 5);
  assert.equal(conf.west.length, 5);
  assert.equal(conf.supportersShield.length, 10);

  const comp = getMlsRosterCompliance(mia);
  assert.equal(comp.isMls, true);
  assert.equal(comp.dpCount, 3);
  const capFail = checkMlsIncomingSigningCompliance(
    mia,
    { ...mia.squad[0], id: 'fake-expensive', nationality: 'USA', representedNation: 'USA', wage: 2_500_000 },
    2_500_000,
    undefined,
    false
  );
  assert.equal(capFail.ok, false, 'Signing exceeding MLS salary cap without DP slot must be rejected');

  // Toggle DP slot cleanly
  const firstDp = comp.dpIds[0];
  const toggleOff = toggleClubDesignatedPlayer(mls, firstDp);
  assert.equal(toggleOff.error, undefined);
  assert.equal(getMlsRosterCompliance(toggleOff.state.clubs['mia']).dpCount, 2);

  // Play all 18 MLS matchdays -> MLS Cup Playoffs generated & user tie playable if qualified
  for (let md = 1; md <= 18; md++) {
    const fx = mls.fixtures.find(
      (f) => f.matchday === md && (f.homeClubId === 'mia' || f.awayClubId === 'mia')
    )!;
    const res = simulateFullFixture(fx, mls.clubs[fx.homeClubId], mls.clubs[fx.awayClubId], rng, {
      userClubId: 'mia',
    });
    mls = commitMatchday(mls, res, rng);
  }
  assert.ok(mls.mlsPlayoffs && mls.mlsPlayoffs.matches.length >= 4, 'MLS Cup Playoffs bracket must generate after MD 18');
  let playedPlayoffMatchCount = 0;
  let poMatch = getNextPlayableMlsPlayoffMatch(mls);
  while (poMatch) {
    const poFx = {
      id: poMatch.id,
      matchday: 19,
      homeClubId: poMatch.homeClubId,
      awayClubId: poMatch.awayClubId,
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
    const poRes = simulateFullFixture(poFx, mls.clubs[poFx.homeClubId], mls.clubs[poFx.awayClubId], rng, {
      userClubId: 'mia',
      mustHaveWinner: true,
    });
    mls = commitMlsPlayoffMatch(mls, poMatch.id, poRes, rng);
    assert.ok(mls.mlsPlayoffs!.matches.find((m) => m.id === poMatch!.id)!.played);
    playedPlayoffMatchCount++;
    poMatch = getNextPlayableMlsPlayoffMatch(mls);
  }
  assert.ok(mls.seasonComplete, `Expected MLS seasonComplete after ${playedPlayoffMatchCount} playoff match(es)`);
});

test('39. Club Stock Market & Ownership: 100% split, dynamic pricing, personal capital isolation, takeovers & owner controls', () => {
  const rng = makeSeededRng(3939);
  let career = createNewCareer('premier-league', 'ars', rng);
  assert.ok(career.stockMarket);
  assert.equal(Object.keys(career.stockMarket!.stocks).length, 80);

  // Ownership split sums to 100% for every club
  for (const prof of Object.values(career.stockMarket!.stocks)) {
    const sum = prof.majorityOwnerPct + prof.institutionalInvestorsPct + prof.publicFloatPct + prof.userPct;
    assert.ok(Math.abs(sum - 100) < 0.25, `Ownership split for ${prof.clubId} must total 100% (got ${sum})`);
  }

  // Personal balance is strictly isolated from club budget
  const initialClubBudget = career.clubs['ars'].budget;
  career = {
    ...career,
    stockMarket: {
      ...career.stockMarket!,
      personalBalance: 1_200_000_000,
    },
  };

  // Buy public shares in 'prs' capped cleanly at publicFloatPct
  const prsStart = career.stockMarket!.stocks['prs'];
  const floatAvail = prsStart.publicFloatPct;
  const overBuy = buyClubShares(career, 'prs', floatAvail + 5);
  assert.ok(overBuy.error, 'Cannot buy more than available public float directly');

  const buyRes = buyClubShares(career, 'prs', 2);
  assert.equal(buyRes.error, undefined);
  career = buyRes.state;
  assert.equal(career.stockMarket!.stocks['prs'].userPct, 2);
  assert.equal(career.clubs['ars'].budget, initialClubBudget, 'Buying shares must NEVER touch managed club budget');

  // Dynamic price update at MD 9 (half-season) & dividend payout
  const priceBeforeMd9 = career.stockMarket!.stocks['prs'].sharePrice;
  for (let md = 1; md <= 9; md++) {
    const fx = career.fixtures.find(
      (f) => f.matchday === md && (f.homeClubId === 'ars' || f.awayClubId === 'ars')
    )!;
    const res = simulateFullFixture(fx, career.clubs[fx.homeClubId], career.clubs[fx.awayClubId], rng, {
      userClubId: 'ars',
    });
    career = commitMatchday(career, res, rng);
  }
  assert.ok(career.stockMarket!.stocks['prs'].priceHistory.length >= 2);
  assert.notEqual(career.stockMarket!.stocks['prs'].sharePrice, 0);
  void priceBeforeMd9;

  // Sell 1% share
  const sellRes = sellClubShares(career, 'prs', 1);
  assert.equal(sellRes.error, undefined);
  career = sellRes.state;
  assert.equal(career.stockMarket!.stocks['prs'].userPct, 1);

  // Multi-round Takeover Negotiation to >= 51% and Owner Hub unlock
  const initTk = initiateTakeoverNegotiation(career, 'prs', 55, makeSeededRng(91));
  assert.equal(initTk.error, undefined);
  career = initTk.state;
  const negId = initTk.negotiation!.id;
  const offerRes = submitTakeoverOffer(career, negId, Math.round(initTk.negotiation!.currentDemandAmount * 1.05), rng);
  assert.equal(offerRes.error, undefined);
  career = offerRes.state;
  assert.equal(offerRes.negotiation!.status, 'agreed-pending-confirm');

  const confRes = confirmTakeoverDeal(career, negId);
  assert.equal(confRes.error, undefined);
  career = confRes.state;
  assert.ok(career.stockMarket!.stocks['prs'].userPct >= 51);
  assert.ok(career.stockMarket!.ownerControls['prs']);

  // Owner vs Coach separation + Hiring Directors + Capital Injection + Debt Repayment
  const prsBudgetBefore = career.clubs['prs'].budget;
  const prsDebtBefore = career.stockMarket!.stocks['prs'].debt;
  const roleRes = toggleOwnerCoachRole(career, 'prs', false);
  assert.equal(roleRes.error, undefined);
  career = roleRes.state;
  assert.equal(career.stockMarket!.ownerControls['prs'].userIsHeadCoach, false);

  const appRes = appointOwnedClubManager(career, 'prs', 0);
  assert.equal(appRes.error, undefined);
  career = appRes.state;

  const dirRes = hireClubDirector(career, 'prs', 'sporting', 0);
  assert.equal(dirRes.error, undefined);
  career = dirRes.state;
  assert.ok(career.stockMarket!.ownerControls['prs'].directors['sporting']);

  const injRes = injectPersonalCapitalToOwnedClub(career, 'prs', 5_000_000);
  assert.equal(injRes.error, undefined);
  career = injRes.state;
  assert.equal(career.clubs['prs'].budget, prsBudgetBefore + 5_000_000);

  if (prsDebtBefore > 0) {
    const repRes = repayOwnedClubDebt(career, 'prs', 2_000_000);
    assert.equal(repRes.error, undefined);
    career = repRes.state;
    assert.ok(career.stockMarket!.stocks['prs'].debt < prsDebtBefore);
  }

  // Persistence across season & backwards-compatible legacy save migration
  const s2 = advanceToNewSeason({ ...career, seasonComplete: true, matchday: 18 }, rng);
  assert.ok(s2.stockMarket!.stocks['prs'].userPct >= 51);
  const legacyRaw = { ...s2 } as Partial<CareerState>;
  delete legacyRaw.stockMarket;
  const migrated = migrateCareerState(legacyRaw as CareerState);
  assert.ok(migrated.stockMarket && Object.keys(migrated.stockMarket.stocks).length === 80);
});

test('40. National Team Management: federation offers, dual Club+NT role, global call-ups, playable matches & career history', () => {
  const rng = makeSeededRng(4040);
  let career = createNewCareer('persian-gulf-pro-league', 'prs', rng, {
    firstName: 'Ali',
    lastName: 'Daei',
    nationality: 'IRN',
  });

  // National team job offers generated for high-reputation or home-nation coach
  assert.ok(career.nationalTeam);
  assert.ok(career.nationalTeam!.jobOffers.length >= 1, 'Manager should receive National Team federation offers');

  const irnOffer =
    career.nationalTeam!.jobOffers.find((o) => o.nationCode === 'IRN') ??
    career.nationalTeam!.jobOffers[0];

  // Negotiate salary then accept -> Dual Role active without losing club post
  const negRes = negotiateNationalTeamOffer(
    career,
    irnOffer.id,
    Math.round(irnOffer.proposedWeeklySalary * 1.15)
  );
  assert.equal(negRes.error, undefined);
  career = negRes.state;

  const accRes = acceptNationalTeamOffer(career, irnOffer.id);
  assert.equal(accRes.error, undefined);
  career = accRes.state;
  assert.equal(career.userClubId, 'prs', 'Club role must remain intact alongside National Team');
  assert.equal(career.nationalTeam!.activeNationCode, irnOffer.nationCode);
  assert.ok(career.nationalTeam!.squadPlayerIds.length >= 15);
  assert.ok(career.nationalTeam!.activeTournaments.length >= 1);

  // Eligible player pool for IRN includes Iranian stars abroad (Taremi/Azmoun)
  if (irnOffer.nationCode === 'IRN') {
    const irnPool = getEligiblePlayersForNation(career, 'IRN');
    assert.ok(irnPool.some((e) => e.player.name.includes('Taremi')));
    const taremi = irnPool.find((e) => e.player.name.includes('Taremi'))!;
    if (!career.nationalTeam!.squadPlayerIds.includes(taremi.player.id)) {
      if (career.nationalTeam!.squadPlayerIds.length >= 23) {
        const dropId = career.nationalTeam!.squadPlayerIds[career.nationalTeam!.squadPlayerIds.length - 1];
        career = {
          ...career,
          nationalTeam: {
            ...career.nationalTeam!,
            squadPlayerIds: career.nationalTeam!.squadPlayerIds.filter((id) => id !== dropId),
          },
        };
      }
      const cuRes = callUpPlayerToNationalSquad(career, taremi.player.id);
      assert.equal(cuRes.error, undefined);
      career = cuRes.state;
      assert.ok(career.nationalTeam!.squadPlayerIds.includes(taremi.player.id));
    }
  }

  // Training camp boost + Playable National Team match on MD 3
  const campRes = runNationalTeamTrainingCamp(career);
  assert.equal(campRes.error, undefined);
  career = campRes.state;
  assert.ok(career.nationalTeam!.campMoraleBonus > 0);

  career = { ...career, matchday: 3 };
  const ntMatch = getNextPlayableNationalTeamMatch(career);
  assert.ok(ntMatch, 'Playable National Team match must exist at MD 3');
  const ctx = buildNationalTeamMatchSimContext(career, ntMatch.id)!;
  assert.ok(ctx);
  const ntLive = simulateFullFixture(ctx.fixture, ctx.homeClub, ctx.awayClub, rng, {
    userClubId: ctx.userNationClubId,
    mustHaveWinner: ntMatch.mustHaveWinner,
  });
  const afterNt = resolvePostMatchTransition(career, { kind: 'national-team', matchId: ntMatch.id }, ntLive, rng);
  assert.equal(afterNt.nextTab, 'dashboard', 'National Team post-match must return to dashboard without forced redirect');
  career = afterNt.state;
  assert.equal(career.nationalTeam!.stats.matchesManaged, 1);

  // Resign cleanly
  career = resignNationalTeam(career);
  assert.equal(career.nationalTeam!.activeNationCode, undefined);
});

test('Dynamic database summary, compact money formatting, and enhanced 8-league world player search filters & sorting', () => {
  const rng = makeSeededRng(7721);
  const allClubs = buildAllClubs();
  const summary = getDatabaseSummary(allClubs);
  assert.equal(summary.leagueCount, 8, 'Database summary must dynamically count all 8 leagues');
  assert.equal(summary.clubCount, 80, 'Database summary must dynamically count all 80 clubs');
  assert.equal(getActiveLeagues(allClubs).length, 8);

  // Compact money formatting
  assert.equal(formatCompactMoney(85_000_000), '€85M');
  assert.equal(formatCompactMoney(4_500_000), '€4.5M');
  assert.equal(formatCompactMoney(800_000), '€800K');

  const career = createNewCareer('premier-league', 'ars', rng);

  // PGPL & MLS must be searchable with available players by default
  const pgplAvailable = searchAllWorldPlayers(career, {
    leagueId: 'persian-gulf-pro-league',
    onlyAvailable: true,
  });
  assert.ok(pgplAvailable.length >= 10, 'PGPL must have available transfer/loan players');
  assert.ok(pgplAvailable.every((r) => r.leagueId === 'persian-gulf-pro-league'));

  const mlsAvailable = searchAllWorldPlayers(career, {
    leagueId: 'mls',
    onlyAvailable: true,
  });
  assert.ok(mlsAvailable.length >= 10, 'MLS must have available transfer/loan players');
  assert.ok(mlsAvailable.every((r) => r.leagueId === 'mls'));

  // No duplicate player IDs across club squads & weekly market targets
  const allAvailable = searchAllWorldPlayers(career, { onlyAvailable: true });
  const ids = new Set(allAvailable.map((r) => r.id));
  assert.equal(ids.size, allAvailable.length, 'Search results must not contain duplicate player IDs');

  // Multi-filter combination (age, value, OVR, role)
  const filteredYoung = searchAllWorldPlayers(career, {
    minAge: 18,
    maxAge: 23,
    minRating: 70,
    maxRating: 85,
    minValue: 1_000_000,
    sortBy: 'value',
    sortDir: 'desc',
  });
  assert.ok(filteredYoung.length > 0);
  for (let i = 0; i < filteredYoung.length; i++) {
    const p = filteredYoung[i].player;
    assert.ok(p.age >= 18 && p.age <= 23);
    assert.ok(p.rating >= 70 && p.rating <= 85);
    assert.ok(p.value >= 1_000_000);
    if (i > 0) {
      assert.ok(filteredYoung[i - 1].player.value >= p.value, 'Results must be sorted by value desc');
    }
  }

  // Name ascending sort
  const byNameAsc = searchAllWorldPlayers(career, {
    leagueId: 'la-liga',
    sortBy: 'name',
    sortDir: 'asc',
  });
  assert.ok(byNameAsc.length > 10);
  for (let i = 1; i < byNameAsc.length; i++) {
    assert.ok(
      byNameAsc[i - 1].player.name.localeCompare(byNameAsc[i].player.name) <= 0,
      'Name sort ascending must be ordered alphabetically'
    );
  }
});

test('41. Expansion Integration: 50% voting structure rule, owner infra/sponsors, stock events, MLS DP transfer offers & NT tournaments', () => {
  const rng = makeSeededRng(4141);

  // 1. Voting structure control rule (50% one-share-one-vote vs dual-class-founder)
  assert.equal(hasClubControllingOwnership({ userPct: 50, votingStructure: 'one-share-one-vote' }), true);
  assert.equal(hasClubControllingOwnership({ userPct: 50, votingStructure: 'dual-class-founder' }), false);
  assert.equal(hasClubControllingOwnership({ userPct: 51, votingStructure: 'dual-class-founder' }), true);

  // 2. Owner infra & sponsor approvals + matchday effects + stock event reactions
  let career = createNewCareer('premier-league', 'ars', rng);
  career = {
    ...career,
    clubs: {
      ...career.clubs,
      ars: { ...career.clubs['ars'], budget: 150_000_000 },
    },
    stockMarket: {
      ...career.stockMarket!,
      personalBalance: 5_000_000_000,
    },
  };
  const tkInit = initiateTakeoverNegotiation(career, 'ars', 55, makeSeededRng(55));
  assert.equal(tkInit.error, undefined);
  career = tkInit.state;
  const tkOffer = submitTakeoverOffer(
    career,
    tkInit.negotiation!.id,
    Math.round(tkInit.negotiation!.currentDemandAmount * 1.05),
    rng
  );
  assert.equal(tkOffer.error, undefined);
  const tkConf = confirmTakeoverDeal(tkOffer.state, tkInit.negotiation!.id);
  assert.equal(tkConf.error, undefined);
  career = tkConf.state;
  assert.ok(career.stockMarket!.stocks['ars'].userPct >= 51);

  const histBeforeInfra = career.stockMarket!.stocks['ars'].priceHistory.length;
  const infraRes = investOwnedClubInfrastructure(career, 'ars', 'stadium');
  assert.equal(infraRes.error, undefined);
  career = infraRes.state;
  assert.equal(career.stockMarket!.ownerControls['ars'].stadiumLevel, 2);
  assert.equal(career.clubManagement?.stadiumLevel, 2, 'User club stadium level must sync');
  assert.ok(
    career.stockMarket!.stocks['ars'].priceHistory.length > histBeforeInfra,
    'Infra upgrade must record stock event reaction'
  );

  const pkg = OWNER_SPONSOR_PACKAGES[0];
  const spRes = approveOwnedClubSponsor(career, 'ars', pkg.id);
  assert.equal(spRes.error, undefined);
  career = spRes.state;
  assert.equal(career.stockMarket!.ownerControls['ars'].sponsorName, pkg.name);
  assert.ok((career.stockMarket!.ownerControls['ars'].sponsorWeeklyBonus ?? 0) > 0);

  // Upgrade training facility directly triggers stock market event too
  const histBeforeTrain = career.stockMarket!.stocks['ars'].priceHistory.length;
  const trRes = upgradeTrainingFacility(career);
  assert.equal(trRes.error, undefined);
  career = trRes.state;
  assert.ok(career.stockMarket!.stocks['ars'].priceHistory.length > histBeforeTrain);

  // Matchday owner effects apply net sponsor revenue vs staff salaries
  const budgetBeforeEffects = career.clubs['ars'].budget;
  career = applyOwnerControlsMatchdayEffects(career);
  assert.notEqual(career.clubs['ars'].budget, budgetBeforeEffects);

  // 3. MLS Designated Player offer registration via outgoing transfer offer
  let mls = createNewCareer('mls', 'mia', makeSeededRng(8844));
  const foreignStar = Object.values(mls.clubs)
    .filter((c) => c.leagueId !== 'mls')
    .flatMap((c) => c.squad)
    .find((p) => p.rating >= 79 && p.wage <= 95_000)!;
  const beforeDps = (mls.clubs['mia'].mlsDesignatedPlayerIds ?? []).length;
  if (beforeDps < 3 && foreignStar) {
    mls = {
      ...mls,
      clubs: {
        ...mls.clubs,
        mia: { ...mls.clubs['mia'], budget: 180_000_000 },
      },
    };
    const outOffer = submitOutgoingTransferOffer(mls, {
      playerId: foreignStar.id,
      dealType: 'permanent',
      fee: foreignStar.value * 2,
      proposedWage: Math.max(80_000, foreignStar.wage + 10_000),
      contractYears: 3,
      registerAsMlsDp: true,
    });
    assert.equal(outOffer.error, undefined);
    if (outOffer.offer?.status === 'accepted') {
      assert.ok(
        outOffer.state.clubs['mia'].mlsDesignatedPlayerIds?.includes(foreignStar.id),
        'MLS DP offer acceptance must register player in mlsDesignatedPlayerIds'
      );
    }
  }

  // 4. Expanded National Team competitions, contractYears negotiation & real injury preservation
  const engEven = buildSeasonalNationalTournaments('ENG', 2);
  assert.ok(engEven.some((e) => e.competitionId === 'nations-league'), 'UEFA even season must generate Nations League');
  const engOdd = buildSeasonalNationalTournaments('ENG', 3);
  assert.ok(engOdd.some((e) => e.competitionId === 'euro-qualifiers'), 'UEFA odd season must generate EURO Qualifiers');
  const irnOdd = buildSeasonalNationalTournaments('IRN', 3);
  assert.ok(irnOdd.some((e) => e.competitionId === 'afc-qualifiers'), 'AFC odd season must generate Asian Qualifiers');

  let ntCareer = createNewCareer('premier-league', 'ars', makeSeededRng(9955), {
    firstName: 'Ali',
    lastName: 'Daei',
    nationality: 'IRN',
  });
  const offer = ntCareer.nationalTeam!.jobOffers[0];
  const negNt = negotiateNationalTeamOffer(ntCareer, offer.id, Math.round(offer.proposedWeeklySalary * 1.15), 4);
  assert.equal(negNt.error, undefined);
  assert.equal(
    negNt.state.nationalTeam!.jobOffers.find((o) => o.id === offer.id)?.contractYears,
    4,
    'Negotiating NT contract years must update offer contractYears'
  );
  ntCareer = acceptNationalTeamOffer(negNt.state, offer.id).state;
  const activeCode = ntCareer.nationalTeam!.activeNationCode!;
  const injuredId = ntCareer.nationalTeam!.squadPlayerIds[0];
  // Inject a real injury onto the first called-up NT player and verify wrapper preserves it
  for (const [cid, c] of Object.entries(ntCareer.clubs)) {
    if (c.squad.some((p) => p.id === injuredId)) {
      ntCareer = {
        ...ntCareer,
        clubs: {
          ...ntCareer.clubs,
          [cid]: {
            ...c,
            squad: c.squad.map((p) =>
              p.id === injuredId
                ? {
                    ...p,
                    injury: {
                      type: 'hamstring' as const,
                      severity: 'moderate' as const,
                      matchesRemaining: 3,
                      initialMatches: 3,
                      rehabPlan: 'standard' as const,
                      diagnosedMatchday: 1,
                      diagnosedSeason: 1,
                      reinjuryRisk: 0.1,
                    },
                  }
                : p
            ),
          },
        },
      };
      break;
    }
  }
  const ntWrapper = buildNationalTeamClubWrapper(ntCareer, activeCode);
  const wrappedPlayer = ntWrapper?.squad.find((p) => p.id === injuredId);
  assert.ok(wrappedPlayer?.injury, 'National Team match wrapper must preserve real player injuries');
});

test('43. Winning streaks eliminate teammate tension/events, keep bench happy, and accelerate squad growth', () => {
  const rng = makeSeededRng(4343);
  let career = createNewCareer('premier-league', 'ars', rng);
  const ars = career.clubs['ars'];
  const room = career.dressingRoom!;

  // Seed serious conflicts (starter-starter AND starter-bench) plus an active conflict event
  const starterA = ars.squad[1];
  const starterB = ars.squad[2];
  const benchP = ars.squad[12];
  const relStarter = getOrBuildPairRelationship(ars, room, starterA.id, starterB.id, 1, 1)!;
  const relBench = getOrBuildPairRelationship(ars, room, starterA.id, benchP.id, 1, 1)!;

  career = {
    ...career,
    matchday: 6,
    clubHistories: {
      ...(career.clubHistories ?? {}),
      ars: {
        ...career.clubHistories!['ars'],
        records: {
          ...career.clubHistories!['ars'].records,
          currentWinStreak: 2,
          longestWinStreak: Math.max(career.clubHistories!['ars'].records.longestWinStreak, 2),
        },
      },
    },
    dressingRoom: {
      ...room,
      relationships: [
        {
          ...relStarter,
          level: 16,
          strength: 16,
          status: 'serious-conflict',
          kind: 'conflict',
          causeTag: 'training-argument',
        },
        {
          ...relBench,
          level: 30,
          strength: 30,
          status: 'tension',
          kind: 'conflict',
          causeTag: 'playing-time',
        },
        ...room.relationships.filter((r) => r.id !== relStarter.id && r.id !== relBench.id),
      ],
      activeEvents: [
        {
          id: 'rev-test-conflict',
          kind: 'training-disagreement',
          playerAId: starterA.id,
          playerBId: starterB.id,
          playerAName: starterA.name,
          playerBName: starterB.name,
          season: 1,
          matchday: 5,
          title: 'Training Clash',
          titleFa: 'درگیری تمرینی',
          description: 'Tension in training.',
          descriptionFa: 'تنش در تمرین.',
          choices: [],
        },
      ],
    },
  };

  // 1. Advancing relationships on a winning streak (winStreak >= 2) clears ALL tensions & negative events
  career = advanceRelationshipsAfterMatch(career, {
    starterIds: new Set(ars.squad.slice(0, 11).map((p) => p.id)),
    outcome: 'W',
    isDerby: false,
    winStreak: 2,
    rng: makeSeededRng(4301),
  });

  const remainingConflicts = career.dressingRoom!.relationships.filter(
    (r) => (r.level ?? 50) <= 42 || r.kind === 'conflict'
  );
  assert.equal(remainingConflicts.length, 0, 'Winning streak must leave zero player tensions/conflicts');
  const remainingNegativeEvents = (career.dressingRoom!.activeEvents ?? []).filter(
    (e) => e.kind === 'training-disagreement' || e.kind === 'refuse-cooperate'
  );
  assert.equal(remainingNegativeEvents.length, 0, 'Winning streak must clear lingering negative conflict events');

  // 2. Rebuilding dressing room afterward must NOT re-inject artificial conflicts
  const rebuilt = buildDressingRoom(career.clubs['ars'], career.dressingRoom, 1, 7, { winStreak: 2 });
  assert.equal(
    rebuilt.relationships.filter((r) => (r.level ?? 50) <= 42 || r.kind === 'conflict').length,
    0,
    'buildDressingRoom must never re-seed new conflicts when tension was resolved'
  );

  // 3. Winning streak protects bench morale and suppresses unrest transfer requests
  const benchBefore = career.clubs['ars'].squad[12].morale ?? 74;
  const moraleUpdatedClub = updateSquadMoraleAfterMatch(
    career.clubs['ars'],
    new Set(career.clubs['ars'].squad.slice(0, 11).map((p) => p.id)),
    'W',
    false,
    3
  );
  const benchAfter = moraleUpdatedClub.squad[12].morale ?? 74;
  assert.ok(benchAfter > benchBefore, 'Bench players must gain morale on a winning streak rather than lose it');

  const unrestClub = {
    ...moraleUpdatedClub,
    squad: moraleUpdatedClub.squad.map((p, idx) =>
      idx === 12
        ? {
            ...p,
            rating: moraleUpdatedClub.baseOvr,
            appearances: 0,
            morale: 75,
            transferRequested: true,
            availabilityStatus: 'wants-to-leave' as const,
          }
        : p
    ),
  };
  const clubsAfterReqCheck = updateSquadTransferRequests(
    { ...career.clubs, ars: unrestClub },
    10,
    career.clubHistories
  );
  assert.equal(
    clubsAfterReqCheck['ars'].squad[12].transferRequested,
    false,
    'Winning streak must soothe unrest transfer requests when morale recovers'
  );

  const reqSimState = processMatchdayTransferRequestsAndOffers(
    { ...career, clubs: clubsAfterReqCheck, matchday: 10 },
    1,
    makeSeededRng(4302)
  );
  assert.equal(
    (reqSimState.playerTransferRequests ?? []).filter((r) => r.status === 'pending').length,
    0,
    'No proactive unrest transfer requests should trigger while on a winning streak'
  );

  // 4. Sustained 3-win streak via commitMatchday gives young starter growth (+1 OVR) and maintains 0 conflicts
  const md6Fx = career.fixtures.find(
    (f) => f.matchday === 6 && (f.homeClubId === 'ars' || f.awayClubId === 'ars')
  )!;
  const wasHome = md6Fx.homeClubId === 'ars';
  const youthStarter = career.clubs['ars'].squad.find(
    (p, idx) => idx < 11 && p.age <= 26 && p.rating < (p.potential ?? 91)
  );
  const youthPrevOvr = youthStarter?.rating ?? 0;
  const winLive = simulateFullFixture(md6Fx, career.clubs[md6Fx.homeClubId], career.clubs[md6Fx.awayClubId], rng, {
    userClubId: 'ars',
  });
  const forcedWin = {
    ...winLive,
    homeGoals: wasHome ? 3 : 0,
    awayGoals: wasHome ? 0 : 3,
  };
  const committed = commitMatchday(career, forcedWin, makeSeededRng(4303));
  assert.equal(committed.clubHistories!['ars'].records.currentWinStreak, 3);
  assert.equal(
    committed.dressingRoom!.relationships.filter((r) => (r.level ?? 50) <= 42 || r.kind === 'conflict').length,
    0,
    'Committed win-streak matchday must keep dressing room completely free of tension'
  );
  if (youthStarter) {
    const updatedYouth = committed.clubs['ars'].squad.find((p) => p.id === youthStarter.id);
    assert.ok(
      (updatedYouth?.rating ?? 0) >= youthPrevOvr,
      '3-win streak growth momentum preserves or lifts young starter OVR'
    );
  }

  // 5. Season rollover updates club baseOvr cleanly to reflect squad strength
  const nextSeasonState = advanceToNewSeason({ ...committed, seasonComplete: true, matchday: 18 }, makeSeededRng(4304));
  assert.ok(nextSeasonState.clubs['ars'].baseOvr >= 62 && nextSeasonState.clubs['ars'].baseOvr <= 93);
});

test('44. 2026-2027 6-League European Database: formations, official XIs, key transfers, OVRs & new clubs', () => {
  const clubs = buildAllClubs();

  // All 9 formations exist and have 11 well-spaced slots
  assert.equal(FORMATION_LIST.length, 9);
  for (const f of ['4-2-3-1', '3-4-2-1', '3-4-3', '3-4-1-2'] as const) {
    assert.ok(FORMATION_LIST.includes(f), `Expected formation ${f}`);
    assert.equal(FORMATIONS[f].length, 11);
  }

  // All 7 newly added 2026-27 clubs exist with valid squads and metadata
  for (const id of ['nfo', 'cel', 'tsg', 'm05', 'estp', 'kon', 'ala']) {
    const club = clubs[id];
    assert.ok(club, `Expected 2026-27 club ${id}`);
    assert.equal(club.squad.length, 21);
    const meta = getClubHistoricalMeta(club);
    assert.ok(meta.founded >= 1865 && meta.founded <= 2025);
  }

  // Verify flagship 2026-27 squads, formations, official starters & OVRs
  const checkStarter = (clubId: string, name: string, expectedOvr: number) => {
    const club = clubs[clubId];
    const xi = club.squad.slice(0, 11);
    const found = xi.find((p) => p.name === name);
    assert.ok(found, `Expected ${name} in ${club.name} starting XI`);
    assert.equal(found.rating, expectedOvr, `Expected ${name} OVR ${expectedOvr}, got ${found.rating}`);
  };

  assert.equal(clubs['ars'].formation, '4-3-3');
  checkStarter('ars', 'Viktor Gyökeres', 87);
  checkStarter('ars', 'Martín Zubimendi', 85);
  checkStarter('ars', 'William Saliba', 89);
  checkStarter('ars', 'Bukayo Saka', 89);

  assert.equal(clubs['liv'].formation, '4-2-3-1');
  checkStarter('liv', 'Florian Wirtz', 90);
  checkStarter('liv', 'Alexander Isak', 88);
  checkStarter('liv', 'Jeremie Frimpong', 85);
  checkStarter('liv', 'Ronald Araujo', 86);
  checkStarter('liv', 'Bradley Barcola', 85);

  assert.equal(clubs['mci'].formation, '4-3-3');
  checkStarter('mci', 'Gianluigi Donnarumma', 89);
  checkStarter('mci', 'Erling Haaland', 91);
  checkStarter('mci', 'Enzo Fernández', 85);

  assert.equal(clubs['che'].formation, '4-2-3-1');
  checkStarter('che', 'Emiliano Martínez', 87);
  checkStarter('che', 'Cole Palmer', 88);
  checkStarter('che', 'Estêvão', 83);

  assert.equal(clubs['mun'].formation, '3-4-2-1');
  checkStarter('mun', 'Benjamin Sesko', 84);
  checkStarter('mun', 'Senne Lammens', 81);

  assert.equal(clubs['rma'].formation, '4-3-3');
  checkStarter('rma', 'Kylian Mbappé', 92);
  checkStarter('rma', 'Trent Alexander-Arnold', 87);
  checkStarter('rma', 'Ibrahima Konaté', 85);

  assert.equal(clubs['fcb'].formation, '4-2-3-1');
  checkStarter('fcb', 'Lamine Yamal', 90);
  checkStarter('fcb', 'Joan Garcia', 83);

  assert.equal(clubs['fcbm'].formation, '4-2-3-1');
  checkStarter('fcbm', 'Harry Kane', 91);
  checkStarter('fcbm', 'Jamal Musiala', 90);
  checkStarter('fcbm', 'Jonathan Tah', 86);
  checkStarter('fcbm', 'Luis Díaz', 86);

  assert.equal(clubs['psg'].formation, '4-3-3');
  checkStarter('psg', 'Khvicha Kvaratskhelia', 88);
  checkStarter('psg', 'Vitinha', 88);

  assert.equal(clubs['gs'].formation, '4-2-3-1');
  checkStarter('gs', 'Victor Osimhen', 87);
});

test('45. Realistic Assist Generation: position/creativity/form/move weighting, on-pitch validity, and unassisted origins', () => {
  const rng = makeSeededRng(4501);
  const clubs = buildAllClubs();
  const liv = clubs['liv'];
  const active11 = liv.squad.slice(0, 11);
  const scorer = active11.find((p) => p.position === 'FWD') ?? active11[9];
  const camOrWinger = active11.find((p) =>
    ['CAM', 'LW', 'RW', 'LM', 'RM'].includes(p.role.toUpperCase()) && p.id !== scorer.id
  )!;
  const centerBack = active11.find((p) => p.role.toUpperCase() === 'CB')!;
  const gk = active11.find((p) => p.position === 'GK')!;

  assert.ok(camOrWinger && centerBack && gk, 'Test squad must have creator, CB, and GK');

  // 1. Direct weight hierarchy: creator > CB > GK, and recent move involvement boosts weight
  const wCreator = getAssisterSelectionWeight(camOrWinger);
  const wCb = getAssisterSelectionWeight(centerBack);
  const wGk = getAssisterSelectionWeight(gk);
  assert.ok(wCreator > wCb * 3, `Creator (${wCreator}) should strongly out-weight CB (${wCb})`);
  assert.ok(wCb > wGk * 5, `CB (${wCb}) should strongly out-weight GK (${wGk})`);

  const wCreatorInvolved = getAssisterSelectionWeight(camOrWinger, new Set([camOrWinger.id]), new Set([camOrWinger.id]));
  assert.ok(wCreatorInvolved > wCreator * 2, 'Very recent move involvement must significantly boost weight');

  // 2. Unassisted goal origins always return null assister
  for (const origin of ['penalty', 'direct-freekick', 'solo', 'rebound', 'own-goal'] as const) {
    const res = selectGoalAssister({ activePlayers: active11, scorer, goalOrigin: origin, rng });
    assert.equal(res.assister, null, `Origin ${origin} must have no assist`);
    assert.equal(res.goalOrigin, origin);
  }

  // 3. Over 600 open-play trials, wingers/CAMs/fullbacks out-assist CBs/GKs, some goals are unassisted, never self-assist
  let assistedCount = 0;
  let unassistedCount = 0;
  let creatorAssists = 0;
  let cbGkAssists = 0;
  const activeIdSet = new Set(active11.map((p) => p.id));

  for (let i = 0; i < 600; i++) {
    const res = selectGoalAssister({ activePlayers: active11, scorer, rng });
    if (res.assister) {
      assistedCount++;
      assert.notEqual(res.assister.id, scorer.id, 'Assister must never be the scorer');
      assert.ok(activeIdSet.has(res.assister.id), 'Assister must be on the pitch');
      const role = res.assister.role.toUpperCase();
      if (['CAM', 'LW', 'RW', 'CM', 'LB', 'RB', 'LWB', 'RWB'].includes(role)) creatorAssists++;
      if (role === 'CB' || res.assister.position === 'GK') cbGkAssists++;
    } else {
      unassistedCount++;
    }
  }

  assert.ok(assistedCount > 350, `Expected majority assisted open-play goals, got ${assistedCount}`);
  assert.ok(unassistedCount > 40, `Expected realistic unassisted open-play goals, got ${unassistedCount}`);
  assert.ok(
    creatorAssists > cbGkAssists * 4,
    `Creators/fullbacks (${creatorAssists}) must significantly out-assist CBs/GKs (${cbGkAssists})`
  );
});

test('46. End-to-End Assist Persistence, Stats, Top Assists, All Competitions & Legacy Saves', () => {
  const rng = makeSeededRng(4602);
  let career = createNewCareer('premier-league', 'liv', rng);

  // Play 2 matchdays to accumulate goals & assists across user + AI teams
  for (let round = 0; round < 2; round++) {
    const userFx = career.fixtures.find(
      (f) => f.matchday === career.matchday && (f.homeClubId === 'liv' || f.awayClubId === 'liv')
    )!;
    const hClub = career.clubs[userFx.homeClubId];
    const aClub = career.clubs[userFx.awayClubId];
    const live = simulateFullFixture(userFx, hClub, aClub, rng);

    // Every goal event must have assistPlayerId (string | null) and never self-assist
    const goalEvents = live.events.filter((e) => e.type === 'goal');
    for (const ev of goalEvents) {
      assert.ok(
        ev.assistPlayerId === null || typeof ev.assistPlayerId === 'string',
        'Goal event must always carry nullable assistPlayerId'
      );
      if (ev.assistPlayerId) {
        assert.notEqual(ev.assistPlayerId, ev.playerId, 'Goal event must never self-assist');
        assert.ok(ev.assistName && ev.assistName.length > 0, 'Assisted goal must carry assistName');
        const teamClub = ev.teamId === hClub.id ? hClub : aClub;
        assert.ok(
          teamClub.squad.some((p) => p.id === ev.assistPlayerId),
          'Assister must belong to the scoring team'
        );
      }
      if (ev.situationTag === 'penalty-goal') {
        assert.equal(ev.assistPlayerId, null, 'Penalty goal must have null assistPlayerId');
      }
    }

    career = commitMatchday(career, live, rng);
  }

  // Verify fixture history keeps assistPlayerId/assistName and league top assists populated
  const playedFixtures = career.fixtures.filter((f) => f.played);
  const allGoalEvents = playedFixtures.flatMap((f) => f.events.filter((e) => e.type === 'goal'));
  assert.ok(allGoalEvents.length > 0, 'Played fixtures should contain goal events');
  assert.ok(
    allGoalEvents.some((e) => typeof e.assistPlayerId === 'string' && Boolean(e.assistName)),
    'Played fixtures must persist assisted goals'
  );
  assert.ok(
    allGoalEvents.some((e) => e.assistPlayerId === null),
    'Played fixtures should include some unassisted goals'
  );

  const plClubs = getClubsForLeague(career.clubs, 'premier-league');
  const topAssists = computeTopAssists(plClubs, 10);
  assert.ok(topAssists.length > 0 && topAssists[0].player.assists > 0, 'League top assists must track player assists');
  for (let i = 1; i < topAssists.length; i++) {
    assert.ok(
      topAssists[i - 1].player.assists >= topAssists[i].player.assists,
      'computeTopAssists must be sorted descending by assists'
    );
  }

  // Verify equalizer & late-winner commentary include assister when present, and legacy event without assist loads cleanly
  const livClub = career.clubs['liv'];
  const arsClub = career.clubs['ars'];
  const eqAssisted = buildBroadcastCommentaryLine(
    {
      minute: 72,
      type: 'goal',
      teamId: livClub.id,
      playerId: livClub.squad[9].id,
      playerName: 'Alexander Isak',
      assistPlayerId: livClub.squad[8].id,
      assistName: 'Florian Wirtz',
      situationTag: 'equalizer',
      text: '',
    },
    livClub,
    arsClub,
    'en'
  );
  assert.ok(eqAssisted.includes('Florian Wirtz'), 'Equalizer commentary should include assister name');

  const legacyNoAssist = buildBroadcastCommentaryLine(
    {
      minute: 34,
      type: 'goal',
      teamId: livClub.id,
      playerName: 'Vangelis Pavlidis',
      text: '',
    },
    livClub,
    arsClub,
    'en'
  );
  assert.ok(legacyNoAssist.includes('Vangelis Pavlidis'), 'Legacy goal event without assistPlayerId must render safely');

  // Verify Domestic Cup preserves assistPlayerId and credits stats
  const cup = career.domesticCups?.['premier-league'];
  assert.ok(cup && cup.matches.length > 0);
  const userCupMatch = cup.matches.find((m) => m.homeClubId === 'liv' || m.awayClubId === 'liv')!;
  const cupHome = career.clubs[userCupMatch.homeClubId];
  const cupAway = career.clubs[userCupMatch.awayClubId];
  const cupLive = simulateFullFixture(
    {
      id: userCupMatch.id,
      matchday: userCupMatch.scheduledMatchday,
      homeClubId: cupHome.id,
      awayClubId: cupAway.id,
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      homeShots: 0,
      awayShots: 0,
      homeOnTarget: 0,
      awayOnTarget: 0,
      homePossession: 50,
      events: [],
    },
    cupHome,
    cupAway,
    makeSeededRng(4609),
    { mustHaveWinner: true }
  );
  const careerAfterCup = commitDomesticCupMatch(career, userCupMatch.id, cupLive, rng);
  const savedCupMatch = careerAfterCup.domesticCups!['premier-league']!.matches.find(
    (m) => m.id === userCupMatch.id
  )!;
  assert.equal(savedCupMatch.played, true);
  for (const s of savedCupMatch.scorers) {
    assert.ok(s.assistPlayerId === null || typeof s.assistPlayerId === 'string');
  }
});

test('47. Personal Capital Percentage Injection (10%, 25%, 50%) calculates and executes cleanly for large balances', () => {
  const balance = 84_560_000_000; // €84.56B
  assert.equal(computePersonalCapitalInjectionAmount(balance, 10), 8_456_000_000);
  assert.equal(computePersonalCapitalInjectionAmount(balance, 25), 21_140_000_000);
  assert.equal(computePersonalCapitalInjectionAmount(balance, 50), 42_280_000_000);
  assert.equal(computePersonalCapitalInjectionAmount(0, 10), 0);
  assert.equal(computePersonalCapitalInjectionAmount(-500, 25), 0);

  let career = createNewCareer('premier-league', 'ars', makeSeededRng(4701));
  career = {
    ...career,
    stockMarket: {
      ...career.stockMarket!,
      personalBalance: balance,
      stocks: {
        ...career.stockMarket!.stocks,
        ars: {
          ...career.stockMarket!.stocks['ars'],
          userPct: 60,
        },
      },
    },
  };

  const budgetBefore = career.clubs['ars'].budget;
  const inj25 = computePersonalCapitalInjectionAmount(career.stockMarket!.personalBalance, 25);
  const res = injectPersonalCapitalToOwnedClub(career, 'ars', inj25);
  assert.equal(res.error, undefined);
  assert.equal(res.state.clubs['ars'].budget, budgetBefore + inj25);
  assert.equal(res.state.stockMarket!.personalBalance, balance - inj25);
  assert.ok(
    res.state.stockMarket!.transactions[0].note.includes('€21.14B'),
    'Large injection transaction note should format cleanly in €B'
  );
});

test('48. Duplicate player prevention & save healing: Pedri duplicate (#18 and #23) is eliminated across autoPickLineup, migration, and transfer pipeline', () => {
  const rng = makeSeededRng(4801);
  let career = createNewCareer('la-liga', 'fcb', rng);
  const fcb = career.clubs['fcb'];
  const pedri = fcb.squad.find((p) => p.name === 'Pedri');
  assert.ok(pedri, 'FC Barcelona squad must contain Pedri');

  // 1. Simulate a corrupted old save with two Pedris (#18 and #23 with distinct IDs)
  const clonePedri = {
    ...pedri!,
    id: 'tr-s1-w4-pedri-dup',
    shirtNumber: 23,
  };
  const corruptedSquad = [
    ...fcb.squad.slice(0, 5),
    clonePedri,
    ...fcb.squad.slice(5),
  ];

  // deduplicateSquadPlayers collapses to a single Pedri
  const deduped = deduplicateSquadPlayers(corruptedSquad);
  assert.equal(
    deduped.filter((p) => p.name === 'Pedri').length,
    1,
    'deduplicateSquadPlayers must keep only one Pedri'
  );

  // autoPickLineup never places the same player in two XI slots
  const autoPicked = autoPickLineup(corruptedSquad, '4-4-2');
  const xiNames = autoPicked.slice(0, 11).map((p) => p.name);
  assert.equal(
    new Set(xiNames).size,
    11,
    'Starting XI must contain 11 unique players (no duplicate Pedri)'
  );
  assert.equal(
    autoPicked.filter((p) => p.name === 'Pedri').length,
    1,
    'Full squad returned by autoPickLineup must contain only one Pedri'
  );

  // migrateCareerState heals corrupted saves on load
  const corruptedSave = structuredClone(career);
  corruptedSave.clubs['fcb'].squad = corruptedSquad;
  const healed = migrateCareerState(corruptedSave);
  assert.equal(
    healed.clubs['fcb'].squad.filter((p) => p.name === 'Pedri').length,
    1,
    'migrateCareerState must automatically deduplicate duplicate players in old saves'
  );

  // 2. Transfer market preserves real club player IDs and removes sold players from seller
  const market = generateWeeklyMarket(career.clubs, 'fcb', 1, 2, rng);
  const clubListed = market.find((t) => t.sellerClubId && career.clubs[t.sellerClubId]);
  assert.ok(clubListed, 'Weekly market should contain at least one club player listing');
  const sellerSquad = career.clubs[clubListed!.sellerClubId!].squad;
  assert.ok(
    sellerSquad.some((p) => p.id === clubListed!.player.id),
    'Market listing for a club player must preserve real player.id'
  );

  // Buying a market player removes them from seller and blocks buying a duplicate
  career.clubs['fcb'].budget = 500_000_000;
  career = { ...career, transferMarket: market };
  const buyRes = buyMarketPlayer(career, clubListed!.id);
  assert.equal(buyRes.error, undefined);
  assert.equal(
    buyRes.state.clubs['fcb'].squad.filter((p) => p.name === clubListed!.player.name).length,
    1,
    'Bought player must appear exactly once in buyer squad'
  );
  assert.equal(
    buyRes.state.clubs[clubListed!.sellerClubId!].squad.some((p) => p.id === clubListed!.player.id),
    false,
    'Bought player must be removed from seller squad'
  );

  // Attempting to re-buy a player already owned via negotiateMarketTransfer must be rejected
  const dupTarget = {
    ...clubListed!,
    id: 'dup-target-test',
    player: { ...pedri!, id: 'synthetic-dup-pedri' },
  };
  const dupState = {
    ...buyRes.state,
    transferMarket: [dupTarget, ...buyRes.state.transferMarket],
  };
  const negDup = negotiateMarketTransfer(dupState, dupTarget.id, {
    transferFee: dupTarget.askingPrice,
    weeklyWage: pedri!.wage,
    signingBonus: 0,
    contractYears: 4,
    releaseClause: 0,
  });
  assert.ok(negDup.error, 'Negotiating a player already in buyer squad must fail with an error');
  assert.equal(
    negDup.state.clubs['fcb'].squad.filter((p) => p.name === 'Pedri').length,
    1,
    'Buyer squad must still have only one Pedri after rejected duplicate bid'
  );
});

test('49. Natural-position role fit, out-of-position detection, and Hungarian autoPickLineup placement', () => {
  const rng = makeSeededRng(4901);
  const career = createNewCareer('la-liga', 'fcb', rng);
  const fcb = career.clubs['fcb'];

  const slots442 = FORMATIONS['4-4-2'];
  const lbSlot = slots442[1];
  const cbSlot = slots442[2];
  const rbSlot = slots442[4];
  assert.equal(lbSlot.label, 'LB');
  assert.equal(cbSlot.label, 'CB');
  assert.equal(rbSlot.label, 'RB');

  const balde = fcb.squad.find((p) => p.role === 'LB')!;
  const cbPlayer = fcb.squad.find((p) => p.role === 'CB')!;
  const rbPlayer = fcb.squad.find((p) => p.role === 'RB')!;
  assert.ok(balde && cbPlayer && rbPlayer, 'FC Barcelona should have natural LB, CB, and RB defenders');

  // Role fit checks: CB at LB and LB at CB must be flagged out-of-position with rating penalty
  assert.equal(getSlotRoleFit(balde, lbSlot), 'natural');
  assert.equal(isPlayerOutOfPosition(balde, lbSlot), false);
  assert.equal(getSlotRoleFit(cbPlayer, lbSlot), 'out-of-position');
  assert.equal(isPlayerOutOfPosition(cbPlayer, lbSlot), true);
  assert.equal(getSlotRoleFit(balde, cbSlot), 'out-of-position');
  assert.equal(isPlayerOutOfPosition(balde, cbSlot), true);
  assert.equal(getSlotRoleFit(rbPlayer, lbSlot), 'out-of-position');
  assert.equal(getSlotRoleFit(rbPlayer, rbSlot), 'natural');

  assert.ok(
    getEffectivePlayerRating(cbPlayer, 'DEF', 'LB') < getEffectivePlayerRating(cbPlayer, 'DEF', 'CB'),
    'CB effective rating at LB must be penalized relative to CB'
  );
  assert.ok(
    getEffectivePlayerRating(balde, 'DEF', 'CB') < getEffectivePlayerRating(balde, 'DEF', 'LB'),
    'LB effective rating at CB must be penalized relative to LB'
  );

  // autoPickLineup on 4-4-2, 4-2-3-1, and 4-3-3 must assign defenders to natural slots (LB at LB, CBs at CB, RB at RB)
  for (const formation of ['4-4-2', '4-2-3-1', '4-3-3'] as const) {
    const picked = autoPickLineup(fcb.squad, formation);
    const slots = FORMATIONS[formation];
    const pickedLb = picked[1];
    const pickedLcb = picked[2];
    const pickedRcb = picked[3];
    const pickedRb = picked[4];

    assert.equal(pickedLb.role, 'LB', `${formation}: LB slot should receive natural LB (got ${pickedLb.name} ${pickedLb.role})`);
    assert.equal(pickedLcb.role, 'CB', `${formation}: CB slot 1 should receive natural CB (got ${pickedLcb.name} ${pickedLcb.role})`);
    assert.equal(pickedRcb.role, 'CB', `${formation}: CB slot 2 should receive natural CB (got ${pickedRcb.name} ${pickedRcb.role})`);
    assert.equal(pickedRb.role, 'RB', `${formation}: RB slot should receive natural RB (got ${pickedRb.name} ${pickedRb.role})`);
    assert.equal(isPlayerOutOfPosition(pickedLb, slots[1]), false);
    assert.equal(isPlayerOutOfPosition(pickedLcb, slots[2]), false);
    assert.equal(isPlayerOutOfPosition(pickedRcb, slots[3]), false);
    assert.equal(isPlayerOutOfPosition(pickedRb, slots[4]), false);
  }
});



