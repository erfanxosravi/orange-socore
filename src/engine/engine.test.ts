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
import { buildAllClubs, getClubsForLeague, LEAGUES } from './data';
import {
  autoPickLineup,
  FORMATION_LIST,
  FORMATIONS,
  getEffectivePlayerRating,
  getHarmonyEffectiveRating,
  getTeamLineRatings,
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
import { createLiveMatch, simulateRemainingMatch, stepLiveMatchMinute } from './matchSim';
import { buildSponsorContractOffer, isSponsorUnlocked, REAL_SPONSOR_BRANDS } from './sponsors';
import { generateDoubleRoundRobin } from './schedule';
import {
  advanceToNewSeason,
  buyMarketPlayer,
  commitMatchday,
  computeStandings,
  computeTopScorers,
  createNewCareer,
  evaluateBoardVerdict,
  sellSquadPlayer,
} from './season';
import {
  buildBroadcastCommentaryLine,
  buildSpokenCommentaryLine,
  computeGoalSituationTag,
} from './commentary';
import {
  CommentaryQueueManager,
  DEFAULT_MATCH_SPEED_SETTINGS,
  estimateSpeechDurationMs,
  getAdaptiveTickDelayMs,
  getEventCommentaryPriority,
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

test('database has 6 leagues, 10 clubs each, and 21-player squads', () => {
  assert.equal(LEAGUES.length, 6);
  const clubs = buildAllClubs();
  const allClubs = Object.values(clubs);
  assert.equal(allClubs.length, 60);

  for (const league of LEAGUES) {
    const lc = getClubsForLeague(clubs, league.id);
    assert.equal(lc.length, 10, `Expected 10 clubs in ${league.name}`);
    for (const club of lc) {
      assert.equal(club.squad.length, 21, `Expected 21 players in ${club.name}`);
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
  const whuRetired = new Set(career.retiredNumbers['whu'] ?? []);
  assert.ok(whuRetired.has(6), 'West Ham #6 Bobby Moore should be pre-retired');
  for (const p of career.clubs['whu'].squad) {
    assert.ok(!whuRetired.has(p.shirtNumber), 'Active player must never wear retired #6');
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
  let career = createNewCareer('premier-league', 'whu', rng);
  const etihad = REAL_SPONSOR_BRANDS.find((b) => b.id === 'etihad')!;

  // Mid-table club cannot sign Global Elite Etihad initially
  assert.equal(isSponsorUnlocked(etihad, career.clubs['whu'], 0), false);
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
  const whu = clubs['whu'];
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
      clubId: 'whu',
      clubName: whu.name,
      shortName: whu.shortName,
      primaryColor: whu.primaryColor,
      secondaryColor: whu.secondaryColor,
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
  const finalProfile = getMatchAtmosphereProfile(ars, whu, 'ars', standings, 18, 18);
  const calmProfile = getMatchAtmosphereProfile(whu, tot, 'whu', standings, 2, 18);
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

test('team profile engine covers all 60 clubs, positional leaders, squad stats, and match form', () => {
  const rng = makeSeededRng(31415);
  const allClubs = buildAllClubs();
  const clubList = Object.values(allClubs);
  assert.equal(clubList.length, 60);

  // Every single club across all 6 leagues has complete historical metadata
  for (const club of clubList) {
    const meta = getClubHistoricalMeta(club);
    assert.ok(meta.founded >= 1870 && meta.founded <= 2015, `${club.name} founded year`);
    assert.ok(meta.city.length > 2, `${club.name} city`);
    assert.ok(meta.manager.length > 2, `${club.name} manager`);
    assert.ok(meta.historySummary.length > 20, `${club.name} history`);
    assert.ok(meta.achievements.length >= 1, `${club.name} achievements`);
  }

  let career = createNewCareer('premier-league', 'ars', rng);
  career = upgradeStadium(career).state;

  // User club profile uses user manager label, stadium upgrades, and real squad breakdown
  const userProfile = buildTeamProfileSummary(career, 'ars')!;
  assert.ok(userProfile);
  assert.equal(userProfile.isUserClub, true);
  assert.equal(userProfile.clubInfo.manager, 'You (Head Coach)');
  assert.ok(userProfile.stadiumCapacity > 60700);
  assert.equal(userProfile.bestPlayers.highestRated.length, 5);
  assert.equal(userProfile.bestPlayers.bestAttacker?.position, 'FWD');
  assert.equal(userProfile.bestPlayers.bestMidfielder?.position, 'MID');
  assert.equal(userProfile.bestPlayers.bestDefender?.position, 'DEF');
  assert.equal(userProfile.bestPlayers.bestGoalkeeper?.position, 'GK');
  assert.equal(userProfile.squadStats.starters.length, 11);
  assert.equal(userProfile.squadStats.bench.length, 10);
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
  const normalCfg = resolveMatchSpeedConfig(DEFAULT_MATCH_SPEED_SETTINGS);
  const fastCfg = resolveMatchSpeedConfig({ preset: 'fast', customMsPerMinute: 680 });
  const customClamped = normalizeMatchSpeedSettings({ preset: 'custom', customMsPerMinute: 50 });

  assert.ok(slowCfg.baseMsPerMinute > normalCfg.baseMsPerMinute);
  assert.ok(normalCfg.baseMsPerMinute > fastCfg.baseMsPerMinute);
  assert.equal(customClamped.customMsPerMinute, 220);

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




