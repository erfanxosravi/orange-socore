import { buildBroadcastCommentaryLine, computeGoalSituationTag } from './commentary';
import {
  getMentalityModifiers,
  getTeamLineRatings,
  isPlayerAvailableForSelection,
  pickBestMatchSubstitute,
} from './formations';
import { getPlayerConditionModifier, rollInMatchInjury } from './injuriesAndMorale';
import {
  assignMatchReferee,
  buildRefereeMatchReport,
  evaluateFoulDecision,
  evaluateGoalVarCheck,
  evaluatePenaltyIncident,
  REFEREE_POOL,
} from './referees';
import { computeTacticalMatchupModifiers, ensureClubTactics } from './tacticsEngine';
import type {
  Club,
  Fixture,
  FormationId,
  GoalOrigin,
  LiveMatchState,
  MatchEvent,
  Player,
  RivalryRecord,
} from './types';

export interface MatchSimContext {
  userClubId?: string;
  rivalry?: RivalryRecord | null;
  homeChemistryBoost?: number;
  awayChemistryBoost?: number;
  homePassingCoordBonus?: number;
  awayPassingCoordBonus?: number;
  homeDisciplineRiskMod?: number;
  awayDisciplineRiskMod?: number;
  autoSubMinorInjuries?: boolean;
  mustHaveWinner?: boolean;
  aggregateHomeBase?: number;
  aggregateAwayBase?: number;
  competitionContext?: LiveMatchState['competitionContext'];
  rng?: () => number;
}

const MAX_MATCH_SUBS = 5;

const squadMapCache = new WeakMap<Player[], Map<string, Player>>();

function getSquadMap(club: Club): Map<string, Player> {
  let map = squadMapCache.get(club.squad);
  if (!map) {
    map = new Map<string, Player>();
    for (let i = 0; i < club.squad.length; i++) {
      const p = club.squad[i];
      map.set(p.id, p);
    }
    squadMapCache.set(club.squad, map);
  }
  return map;
}

function getClubActivePlayers(
  club: Club,
  activeIds: string[] | undefined,
  redSet: Set<string>,
  injuredIds: Set<string>,
  squadMap?: Map<string, Player>
): Player[] {
  const byId = squadMap ?? getSquadMap(club);
  const pool: Player[] = [];
  if (activeIds && activeIds.length > 0) {
    for (let i = 0; i < activeIds.length; i++) {
      const p = byId.get(activeIds[i]);
      if (p) pool.push(p);
    }
  } else {
    const limit = Math.min(11, club.squad.length);
    for (let i = 0; i < limit; i++) pool.push(club.squad[i]);
  }
  if (redSet.size === 0 && injuredIds.size === 0) return pool;
  const eligible: Player[] = [];
  for (let i = 0; i < pool.length; i++) {
    const p = pool[i];
    if (!redSet.has(p.id) && !injuredIds.has(p.id)) {
      eligible.push(p);
    }
  }
  return eligible.length > 0 ? eligible : pool;
}

const EMPTY_STR_SET = new Set<string>();

function getClubActiveGk(
  club: Club,
  activeIds: string[] | undefined,
  squadMap?: Map<string, Player>
): Player | undefined {
  const active = getClubActivePlayers(club, activeIds, EMPTY_STR_SET, EMPTY_STR_SET, squadMap);
  for (let i = 0; i < active.length; i++) {
    if (active[i].position === 'GK') return active[i];
  }
  return active[0] ?? club.squad[0];
}

const PRIMARY_CREATOR_ROLES = new Set([
  'CAM',
  'AM',
  'LW',
  'RW',
  'LM',
  'RM',
  'LWF',
  'RWF',
  'LAM',
  'RAM',
]);
const SECONDARY_CREATOR_ROLES = new Set([
  'CM',
  'MEZ',
  'AP',
  'DLP',
  'LWB',
  'RWB',
  'LB',
  'RB',
  'WB',
]);
const FORWARD_LINK_ROLES = new Set(['ST', 'CF', 'SS', 'LS', 'RS']);
const HOLDING_MID_ROLES = new Set(['CDM', 'DM', 'LDM', 'RDM']);
const CENTER_BACK_ROLES = new Set(['CB', 'LCB', 'RCB', 'SW']);

export function getAssisterSelectionWeight(
  player: Player,
  recentInvolvedIds?: ReadonlySet<string>,
  veryRecentInvolvedIds?: ReadonlySet<string>
): number {
  const role = (player.role ?? '').trim().toUpperCase();
  let roleWeight: number;
  if (player.position === 'GK' || role === 'GK') {
    roleWeight = 0.03;
  } else if (PRIMARY_CREATOR_ROLES.has(role)) {
    roleWeight = 5.2;
  } else if (SECONDARY_CREATOR_ROLES.has(role)) {
    roleWeight = 3.8;
  } else if (FORWARD_LINK_ROLES.has(role)) {
    roleWeight = 2.4;
  } else if (HOLDING_MID_ROLES.has(role)) {
    roleWeight = 2.1;
  } else if (CENTER_BACK_ROLES.has(role)) {
    roleWeight = 0.65;
  } else if (player.position === 'MID') {
    roleWeight = 3.9;
  } else if (player.position === 'FWD') {
    roleWeight = 2.6;
  } else {
    roleWeight = 1.05;
  }

  const passing =
    PRIMARY_CREATOR_ROLES.has(role)
      ? player.rating + 4
      : SECONDARY_CREATOR_ROLES.has(role)
        ? player.rating + 2
        : player.position === 'MID'
          ? player.rating + 2
          : player.position === 'GK'
            ? player.rating - 18
            : player.position === 'DEF'
              ? player.rating - 7
              : player.rating - 2;
  const dribbling =
    PRIMARY_CREATOR_ROLES.has(role) || player.position === 'FWD'
      ? player.rating + 2
      : player.position === 'MID'
        ? player.rating
        : player.position === 'GK'
          ? player.rating - 24
          : player.rating - 6;

  const creativity = passing * 0.65 + dribbling * 0.2 + player.rating * 0.15;
  const attrMult = Math.max(0.45, Math.min(1.85, 0.55 + (creativity - 64) * 0.038));

  const morale = player.morale ?? 75;
  const sharpness = player.sharpness ?? 80;
  const formContribution = Math.min(
    0.32,
    (player.assists ?? 0) * 0.03 + (player.goals ?? 0) * 0.015
  );
  const formMult = Math.max(
    0.72,
    Math.min(1.45, 0.85 + (morale - 65) * 0.004 + (sharpness - 70) * 0.003 + formContribution)
  );

  const moveMult = veryRecentInvolvedIds?.has(player.id)
    ? 2.6
    : recentInvolvedIds?.has(player.id)
      ? 1.9
      : 1.0;

  return Math.max(0.01, roleWeight * attrMult * formMult * moveMult);
}

export interface SelectGoalAssisterInput {
  activePlayers: Player[];
  scorer: Player;
  goalOrigin?: GoalOrigin;
  recentEvents?: MatchEvent[];
  teamId?: string;
  currentMinute?: number;
  passingCoordBonus?: number;
  rng?: () => number;
}

export function selectGoalAssister(input: SelectGoalAssisterInput): {
  assister: Player | null;
  goalOrigin: GoalOrigin;
} {
  const {
    activePlayers,
    scorer,
    goalOrigin,
    recentEvents = [],
    teamId,
    currentMinute,
    passingCoordBonus = 0,
    rng = Math.random,
  } = input;

  if (
    goalOrigin === 'penalty' ||
    goalOrigin === 'direct-freekick' ||
    goalOrigin === 'solo' ||
    goalOrigin === 'rebound' ||
    goalOrigin === 'own-goal'
  ) {
    return { assister: null, goalOrigin };
  }

  const eligible = activePlayers.filter((p) => p.id !== scorer.id);
  if (eligible.length === 0) {
    return { assister: null, goalOrigin: 'solo' };
  }

  const recentInvolvedIds = new Set<string>();
  const veryRecentInvolvedIds = new Set<string>();
  let hadRecentFreekick = false;
  let hadRecentReboundSetup = false;

  const refMinute = currentMinute ?? recentEvents[recentEvents.length - 1]?.minute ?? 0;
  for (let i = recentEvents.length - 1; i >= 0; i--) {
    const ev = recentEvents[i];
    const age = refMinute - ev.minute;
    if (age > 4) break;
    if (age < 0) continue;
    if (teamId && ev.teamId !== teamId) continue;

    if (ev.type === 'freekick' && age <= 2) hadRecentFreekick = true;
    if ((ev.type === 'save' || ev.type === 'woodwork') && age <= 2) {
      hadRecentReboundSetup = true;
    }

    if (
      ev.playerId &&
      ev.playerId !== scorer.id &&
      (ev.type === 'pass' ||
        ev.type === 'corner' ||
        ev.type === 'freekick' ||
        ev.type === 'tackle' ||
        ev.type === 'save' ||
        ev.type === 'woodwork' ||
        ev.type === 'miss')
    ) {
      recentInvolvedIds.add(ev.playerId);
      if (age <= 1) veryRecentInvolvedIds.add(ev.playerId);
    }
  }

  const scorerRole = (scorer.role ?? '').trim().toUpperCase();
  const isDribblerScorer = PRIMARY_CREATOR_ROLES.has(scorerRole) || scorer.rating >= 85;
  const fkChance = hadRecentFreekick ? 0.16 : 0.045;
  const reboundChance = hadRecentReboundSetup ? 0.18 : 0.06;
  const soloChance = 0.075 + (isDribblerScorer ? 0.025 : 0);
  const ownGoalChance = 0.015;

  const rawUnassistedChance = fkChance + reboundChance + soloChance + ownGoalChance;
  const adjustedScale = Math.max(0.62, Math.min(1.2, 1 - passingCoordBonus * 0.9));
  const originRoll = rng();

  const fkCut = fkChance * adjustedScale;
  const rebCut = fkCut + reboundChance * adjustedScale;
  const soloCut = rebCut + soloChance * adjustedScale;
  const ogCut = soloCut + ownGoalChance * adjustedScale;

  if (originRoll < fkCut) return { assister: null, goalOrigin: 'direct-freekick' };
  if (originRoll < rebCut) return { assister: null, goalOrigin: 'rebound' };
  if (originRoll < soloCut) return { assister: null, goalOrigin: 'solo' };
  if (originRoll < ogCut || rawUnassistedChance >= 1) {
    return { assister: null, goalOrigin: 'own-goal' };
  }

  let totalWeight = 0;
  const weights = new Array<number>(eligible.length);
  for (let i = 0; i < eligible.length; i++) {
    const w = getAssisterSelectionWeight(eligible[i], recentInvolvedIds, veryRecentInvolvedIds);
    weights[i] = w;
    totalWeight += w;
  }

  let pickRoll = rng() * totalWeight;
  let picked = eligible[eligible.length - 1];
  for (let i = 0; i < eligible.length; i++) {
    pickRoll -= weights[i];
    if (pickRoll <= 0) {
      picked = eligible[i];
      break;
    }
  }

  return { assister: picked, goalOrigin: 'open-play' };
}

function pickWeightedScorer(
  club: Club,
  activeIds: string[] | undefined,
  redSet: Set<string>,
  injuredIds: Set<string>,
  rng: () => number,
  squadMap?: Map<string, Player>,
  passingCoordBonus = 0,
  recentEvents?: MatchEvent[],
  currentMinute?: number
): { scorer: Player; assister: Player | null; goalOrigin: GoalOrigin } {
  const starters = getClubActivePlayers(club, activeIds, redSet, injuredIds, squadMap);
  let total = 0;
  const weights = new Array<number>(starters.length);
  for (let i = 0; i < starters.length; i++) {
    const p = starters[i];
    let w = 0.7;
    if ((i === 0 && p.position === 'GK') || p.position === 'GK') w = 0.02;
    else if (p.position === 'FWD') w = 6.5 + (p.rating - 70) * 0.12;
    else if (p.position === 'MID') w = 2.8 + (p.rating - 70) * 0.06;
    weights[i] = w;
    total += w;
  }

  let r = rng() * total;
  let scorer = starters[starters.length - 1];
  for (let i = 0; i < starters.length; i++) {
    r -= weights[i];
    if (r <= 0) {
      scorer = starters[i];
      break;
    }
  }

  const { assister, goalOrigin } = selectGoalAssister({
    activePlayers: starters,
    scorer,
    recentEvents,
    teamId: club.id,
    currentMinute,
    passingCoordBonus,
    rng,
  });

  return { scorer, assister, goalOrigin };
}

function pickRandomOutfielder(
  club: Club,
  activeIds: string[] | undefined,
  redSet: Set<string>,
  injuredIds: Set<string>,
  rng: () => number,
  squadMap?: Map<string, Player>
): Player {
  const active = getClubActivePlayers(club, activeIds, redSet, injuredIds, squadMap);
  const outfield: Player[] = [];
  for (let i = 0; i < active.length; i++) {
    if (active[i].position !== 'GK') outfield.push(active[i]);
  }
  if (outfield.length === 0) return active[0] ?? club.squad[0];
  return outfield[Math.floor(rng() * outfield.length)];
}

function pickVariantAvoidingRepeat(events: MatchEvent[], type: MatchEvent['type'], rng: () => number): number {
  let prevVariant: number | undefined;
  for (let i = events.length - 1; i >= 0; i--) {
    if (events[i].type === type) {
      prevVariant = events[i].variant;
      break;
    }
  }
  const candidate = Math.floor(rng() * 12);
  if (typeof prevVariant === 'number' && candidate % 4 === prevVariant % 4) {
    return candidate + 1;
  }
  return candidate;
}

function makeEvent(
  base: Omit<MatchEvent, 'text'>,
  homeClub: Club,
  awayClub: Club
): MatchEvent {
  const draft: MatchEvent = { ...base, text: '' };
  draft.text = buildBroadcastCommentaryLine(draft, homeClub, awayClub, 'en');
  return draft;
}

function getAverageConditionDelta(club: Club, activeIds?: string[], squadMap?: Map<string, Player>): number {
  const byId = squadMap ?? getSquadMap(club);
  let sum = 0;
  let count = 0;
  if (activeIds && activeIds.length > 0) {
    for (let i = 0; i < activeIds.length; i++) {
      const p = byId.get(activeIds[i]);
      if (p) {
        sum += getPlayerConditionModifier(p);
        count++;
      }
    }
  } else {
    const limit = Math.min(11, club.squad.length);
    for (let i = 0; i < limit; i++) {
      sum += getPlayerConditionModifier(club.squad[i]);
      count++;
    }
  }
  return count === 0 ? 0 : sum / count;
}

export function createLiveMatch(
  fixture: Fixture,
  homeClub: Club,
  awayClub: Club,
  ctx?: MatchSimContext
): LiveMatchState {
  const rng = ctx?.rng ?? Math.random;
  const isDerby = Boolean(ctx?.rivalry);
  const referee = assignMatchReferee(fixture, isDerby, rng);
  const matchup = computeTacticalMatchupModifiers(homeClub, awayClub, ctx?.userClubId);

  const homeRates = getTeamLineRatings(homeClub);
  const awayRates = getTeamLineRatings(awayClub);
  const homeMent = getMentalityModifiers(homeClub.mentality);
  const awayMent = getMentalityModifiers(awayClub.mentality);

  const midDiff =
    homeRates.midfield + matchup.homeBonus.midfield - (awayRates.midfield + matchup.awayBonus.midfield);
  const rawPoss = Math.round(
    50 +
      midDiff * 0.8 +
      homeMent.possessionBonus -
      awayMent.possessionBonus +
      (matchup.homeBonus.possession - matchup.awayBonus.possession) * 0.55 +
      2
  );
  const homePossession = Math.max(30, Math.min(70, rawPoss));

  const kickoffEvent = makeEvent(
    {
      minute: 1,
      type: 'kickoff',
      scoreHome: 0,
      scoreAway: 0,
      variant: fixture.matchday % 3,
    },
    homeClub,
    awayClub
  );

  const homeActiveIds = homeClub.squad.slice(0, 11).map((p) => p.id);
  const awayActiveIds = awayClub.squad.slice(0, 11).map((p) => p.id);
  const homeBenchIds = homeClub.squad
    .slice(11)
    .filter(isPlayerAvailableForSelection)
    .slice(0, 9)
    .map((p) => p.id);
  const awayBenchIds = awayClub.squad
    .slice(11)
    .filter(isPlayerAvailableForSelection)
    .slice(0, 9)
    .map((p) => p.id);

  return {
    fixtureId: fixture.id,
    matchday: fixture.matchday,
    homeClubId: homeClub.id,
    awayClubId: awayClub.id,
    minute: 0,
    finished: false,
    homeGoals: 0,
    awayGoals: 0,
    homeShots: 0,
    awayShots: 0,
    homeOnTarget: 0,
    awayOnTarget: 0,
    homeXG: 0,
    awayXG: 0,
    homePossession,
    events: [kickoffEvent],
    goalScorerIds: [],
    yellowCardIds: [],
    redCardIds: [],
    injuredPlayers: [],
    referee,
    isDerby,
    rivalryName: ctx?.rivalry?.name,
    homeTacticalStyle: matchup.homeStyle,
    awayTacticalStyle: matchup.awayStyle,
    aiAdaptationNote: matchup.aiAdaptationNote,
    homeActiveIds,
    awayActiveIds,
    homeBenchIds,
    awayBenchIds,
    homeSubInIds: [],
    awaySubInIds: [],
    homeSubOutIds: [],
    awaySubOutIds: [],
    homeSubsUsed: 0,
    awaySubsUsed: 0,
    maxSubs: MAX_MATCH_SUBS,
    autoSubMinorInjuries: ctx?.autoSubMinorInjuries ?? false,
    homeEffectiveFormation: homeClub.formation,
    awayEffectiveFormation: awayClub.formation,
    matchAlerts: [],
    mustHaveWinner: ctx?.mustHaveWinner ?? false,
    extraTime: false,
    aggregateHomeBase: ctx?.aggregateHomeBase,
    aggregateAwayBase: ctx?.aggregateAwayBase,
    competitionContext: ctx?.competitionContext,
  };
}

function isTieLevelAtFullTime(state: LiveMatchState, homeGoals: number, awayGoals: number): boolean {
  if (typeof state.aggregateHomeBase === 'number' && typeof state.aggregateAwayBase === 'number') {
    return state.aggregateHomeBase + homeGoals === state.aggregateAwayBase + awayGoals;
  }
  return homeGoals === awayGoals;
}

function resolvePenaltyShootout(
  homeClub: Club,
  awayClub: Club,
  homeActiveIds: string[],
  awayActiveIds: string[],
  redSet: Set<string>,
  injuredIdSet: Set<string>,
  homeMap: Map<string, Player>,
  awayMap: Map<string, Player>,
  rng: () => number
) {
  const buildTakers = (club: Club, activeIds: string[], map: Map<string, Player>) => {
    const active = getClubActivePlayers(club, activeIds, redSet, injuredIdSet, map)
      .filter((p) => p.position !== 'GK')
      .sort((a, b) => b.rating - a.rating);
    if (active.length >= 5) return active;
    const fallback = club.squad.filter((p) => p.position !== 'GK');
    return active.length > 0 ? [...active, ...fallback.filter((p) => !active.includes(p))] : fallback;
  };
  const hTakers = buildTakers(homeClub, homeActiveIds, homeMap);
  const aTakers = buildTakers(awayClub, awayActiveIds, awayMap);
  const hGk = getClubActiveGk(homeClub, homeActiveIds, homeMap);
  const aGk = getClubActiveGk(awayClub, awayActiveIds, awayMap);

  const penaltyShootout: NonNullable<LiveMatchState['penaltyShootout']> = [];
  let homePenalties = 0;
  let awayPenalties = 0;

  for (let round = 1; round <= 12; round++) {
    const hShooter = hTakers[(round - 1) % Math.max(1, hTakers.length)] ?? homeClub.squad[0];
    const hProb = Math.max(0.62, Math.min(0.88, 0.76 + (hShooter.rating - (aGk?.rating ?? 75)) * 0.004));
    const hScored = rng() < hProb;
    if (hScored) homePenalties++;
    penaltyShootout.push({ teamId: homeClub.id, playerName: hShooter.name, scored: hScored, round });

    if (round <= 5) {
      const hRem = 5 - round;
      const aRem = 5 - (round - 1);
      if (homePenalties - awayPenalties > aRem || awayPenalties - homePenalties > hRem) break;
    }

    const aShooter = aTakers[(round - 1) % Math.max(1, aTakers.length)] ?? awayClub.squad[0];
    const aProb = Math.max(0.62, Math.min(0.88, 0.76 + (aShooter.rating - (hGk?.rating ?? 75)) * 0.004));
    const aScored = rng() < aProb;
    if (aScored) awayPenalties++;
    penaltyShootout.push({ teamId: awayClub.id, playerName: aShooter.name, scored: aScored, round });

    if (round <= 5) {
      const rem = 5 - round;
      if (Math.abs(homePenalties - awayPenalties) > rem) break;
    } else if (homePenalties !== awayPenalties) {
      break;
    }
  }

  if (homePenalties === awayPenalties) {
    if (rng() < 0.5) homePenalties++;
    else awayPenalties++;
  }

  return {
    homePenalties,
    awayPenalties,
    penaltiesWinnerId: homePenalties > awayPenalties ? homeClub.id : awayClub.id,
    penaltyShootout,
  };
}

function cloneWorkingLiveMatch(state: LiveMatchState, homeClub: Club, awayClub: Club): LiveMatchState {
  return {
    ...state,
    events: [...state.events],
    goalScorerIds: [...state.goalScorerIds],
    yellowCardIds: [...state.yellowCardIds],
    redCardIds: [...(state.redCardIds ?? [])],
    injuredPlayers: [...(state.injuredPlayers ?? [])],
    homeActiveIds: [...(state.homeActiveIds ?? homeClub.squad.slice(0, 11).map((p) => p.id))],
    awayActiveIds: [...(state.awayActiveIds ?? awayClub.squad.slice(0, 11).map((p) => p.id))],
    homeBenchIds: [...(state.homeBenchIds ?? homeClub.squad.slice(11, 20).map((p) => p.id))],
    awayBenchIds: [...(state.awayBenchIds ?? awayClub.squad.slice(11, 20).map((p) => p.id))],
    homeSubInIds: [...(state.homeSubInIds ?? [])],
    awaySubInIds: [...(state.awaySubInIds ?? [])],
    homeSubOutIds: [...(state.homeSubOutIds ?? [])],
    awaySubOutIds: [...(state.awaySubOutIds ?? [])],
    homeSubsUsed: state.homeSubsUsed ?? 0,
    awaySubsUsed: state.awaySubsUsed ?? 0,
    maxSubs: state.maxSubs ?? MAX_MATCH_SUBS,
    homeEffectiveFormation: state.homeEffectiveFormation ?? homeClub.formation,
    awayEffectiveFormation: state.awayEffectiveFormation ?? awayClub.formation,
    matchAlerts: [...(state.matchAlerts ?? [])],
    penaltyShootout: state.penaltyShootout ? [...state.penaltyShootout] : undefined,
  };
}

function stepMatchMinuteInPlace(
  state: LiveMatchState,
  homeClub: Club,
  awayClub: Club,
  rng: () => number,
  ctx?: MatchSimContext,
  homeSquadMap: Map<string, Player> = getSquadMap(homeClub),
  awaySquadMap: Map<string, Player> = getSquadMap(awayClub),
  injuredIdSet: Set<string> = new Set((state.injuredPlayers ?? []).map((i) => i.playerId)),
  redSet: Set<string> = new Set(state.redCardIds ?? []),
  yellowSet: Set<string> = new Set(state.yellowCardIds)
): void {
  const maxMinute = state.extraTime ? 120 : 90;
  if (state.finished || state.minute >= maxMinute) {
    state.finished = true;
    return;
  }

  const nextMinute = state.minute + 1;
  const referee = state.referee ?? REFEREE_POOL[0];
  const isDerby = Boolean(state.isDerby || ctx?.rivalry);
  const redCardIds = state.redCardIds ?? (state.redCardIds = []);
  const injuredPlayers = state.injuredPlayers ?? (state.injuredPlayers = []);
  const maxSubs = state.maxSubs ?? MAX_MATCH_SUBS;
  const homeActiveIds = state.homeActiveIds ?? (state.homeActiveIds = homeClub.squad.slice(0, 11).map((p) => p.id));
  const awayActiveIds = state.awayActiveIds ?? (state.awayActiveIds = awayClub.squad.slice(0, 11).map((p) => p.id));
  const homeBenchIds = state.homeBenchIds ?? (state.homeBenchIds = homeClub.squad.slice(11, 20).map((p) => p.id));
  const awayBenchIds = state.awayBenchIds ?? (state.awayBenchIds = awayClub.squad.slice(11, 20).map((p) => p.id));
  const homeSubInIds = state.homeSubInIds ?? (state.homeSubInIds = []);
  const awaySubInIds = state.awaySubInIds ?? (state.awaySubInIds = []);
  const homeSubOutIds = state.homeSubOutIds ?? (state.homeSubOutIds = []);
  const awaySubOutIds = state.awaySubOutIds ?? (state.awaySubOutIds = []);
  let homeSubsUsed = state.homeSubsUsed ?? 0;
  let awaySubsUsed = state.awaySubsUsed ?? 0;
  let homeEffectiveFormation: FormationId = state.homeEffectiveFormation ?? homeClub.formation;
  let awayEffectiveFormation: FormationId = state.awayEffectiveFormation ?? awayClub.formation;
  const matchAlerts = state.matchAlerts ?? (state.matchAlerts = []);

  let homeRedInList = 0;
  let awayRedInList = 0;
  for (let i = 0; i < redCardIds.length; i++) {
    const rid = redCardIds[i];
    if (homeSquadMap.has(rid)) homeRedInList++;
    if (awaySquadMap.has(rid)) awayRedInList++;
  }
  const homeRedCount = homeRedInList + Math.max(0, 11 - homeActiveIds.length);
  const awayRedCount = awayRedInList + Math.max(0, 11 - awayActiveIds.length);

  const matchup = computeTacticalMatchupModifiers(
    homeClub,
    awayClub,
    ctx?.userClubId,
    state.homeTacticalStyle,
    state.awayTacticalStyle
  );

  const homeRates = getTeamLineRatings(homeClub);
  const awayRates = getTeamLineRatings(awayClub);
  const homeMent = getMentalityModifiers(homeClub.mentality);
  const awayMent = getMentalityModifiers(awayClub.mentality);

  const homeCond = getAverageConditionDelta(homeClub, homeActiveIds, homeSquadMap);
  const awayCond = getAverageConditionDelta(awayClub, awayActiveIds, awaySquadMap);
  const homeChem = ctx?.homeChemistryBoost ?? 0;
  const awayChem = ctx?.awayChemistryBoost ?? 0;
  const derbyBoost = isDerby ? 0.9 : 0;

  const effHomeAtk =
    homeRates.attack + matchup.homeBonus.attack + homeCond * 0.45 + homeChem * 0.55 + derbyBoost - homeRedCount * 4.2;
  const effHomeDef =
    homeRates.defense + matchup.homeBonus.defense + homeCond * 0.45 + homeChem * 0.45 - homeRedCount * 4.5;
  const effAwayAtk =
    awayRates.attack + matchup.awayBonus.attack + awayCond * 0.45 + awayChem * 0.55 + derbyBoost - awayRedCount * 4.2;
  const effAwayDef =
    awayRates.defense + matchup.awayBonus.defense + awayCond * 0.45 + awayChem * 0.45 - awayRedCount * 4.5;

  // Home advantage ~ +2.2 OVR
  const homeAttackEdge = (effHomeAtk + 2.2 - effAwayDef) * 0.015;
  const awayAttackEdge = (effAwayAtk - (effHomeDef + 1.8)) * 0.015;

  const homeChanceProb = Math.max(
    0.05,
    Math.min(0.25, ((0.125 + homeAttackEdge) * homeMent.attackFactor) / awayMent.defenseFactor)
  );
  const awayChanceProb = Math.max(
    0.04,
    Math.min(0.23, ((0.11 + awayAttackEdge) * awayMent.attackFactor) / homeMent.defenseFactor)
  );

  let homeGoals = state.homeGoals;
  let awayGoals = state.awayGoals;
  let homeShots = state.homeShots;
  let awayShots = state.awayShots;
  let homeOnTarget = state.homeOnTarget;
  let awayOnTarget = state.awayOnTarget;
  let homeXG = state.homeXG;
  let awayXG = state.awayXG;
  const events = state.events;
  const goalScorerIds = state.goalScorerIds;
  const yellowCardIds = state.yellowCardIds;

  if (nextMinute === 45 || nextMinute === 105) {
    events.push(
      makeEvent(
        {
          minute: nextMinute,
          type: 'halftime',
          scoreHome: homeGoals,
          scoreAway: awayGoals,
          variant: pickVariantAvoidingRepeat(events, 'halftime', rng),
        },
        homeClub,
        awayClub
      )
    );
  }

  const evaluateAttackChance = (forHome: boolean) => {
    const atkClub = forHome ? homeClub : awayClub;
    const defClub = forHome ? awayClub : homeClub;
    const atkMap = forHome ? homeSquadMap : awaySquadMap;
    const defMap = forHome ? awaySquadMap : homeSquadMap;
    const atkActiveIds = forHome ? homeActiveIds : awayActiveIds;
    const defActiveIds = forHome ? awayActiveIds : homeActiveIds;
    const atkEdge = forHome ? homeAttackEdge : awayAttackEdge;

    if (rng() < 0.085) {
      const { scorer } = pickWeightedScorer(atkClub, atkActiveIds, redSet, injuredIdSet, rng, atkMap);
      events.push(
        makeEvent(
          {
            minute: nextMinute,
            type: 'offside',
            teamId: atkClub.id,
            playerId: scorer.id,
            playerName: scorer.name,
            variant: pickVariantAvoidingRepeat(events, 'offside', rng),
          },
          homeClub,
          awayClub
        )
      );
      return;
    }

    if (forHome) {
      homeShots++;
      homeXG = Number((homeXG + 0.06 + rng() * 0.16).toFixed(2));
    } else {
      awayShots++;
      awayXG = Number((awayXG + 0.05 + rng() * 0.15).toFixed(2));
    }

    const passBonus = forHome ? (ctx?.homePassingCoordBonus ?? 0) : (ctx?.awayPassingCoordBonus ?? 0);
    const baseGoalTh = (forHome ? 0.11 : 0.105) + passBonus * 0.18;
    const goalThreshold = Math.max(0.05, Math.min(0.24, baseGoalTh + atkEdge * 0.65));
    const roll = rng();
    const { scorer, assister, goalOrigin } = pickWeightedScorer(
      atkClub,
      atkActiveIds,
      redSet,
      injuredIdSet,
      rng,
      atkMap,
      passBonus,
      events,
      nextMinute
    );

    if (roll < goalThreshold) {
      const varCheck = evaluateGoalVarCheck(referee, rng);
      if (varCheck.overturned) {
        events.push(
          makeEvent(
            {
              minute: nextMinute,
              type: 'var',
              teamId: atkClub.id,
              playerId: scorer.id,
              playerName: scorer.name,
              situationTag: 'var-goal-overturned',
              isControversial: varCheck.isControversial,
              variant: pickVariantAvoidingRepeat(events, 'var', rng),
            },
            homeClub,
            awayClub
          )
        );
        return;
      }

      if (forHome) {
        homeGoals++;
        homeOnTarget++;
      } else {
        awayGoals++;
        awayOnTarget++;
      }
      const assistPlayerId = assister ? assister.id : null;
      goalScorerIds.push({
        teamId: atkClub.id,
        playerId: scorer.id,
        assistId: assister?.id,
        assistPlayerId,
        assistName: assister?.name,
      });
      events.push(
        makeEvent(
          {
            minute: nextMinute,
            type: 'goal',
            teamId: atkClub.id,
            playerId: scorer.id,
            playerName: scorer.name,
            assistPlayerId,
            assistName: assister?.name,
            goalOrigin,
            scoreHome: homeGoals,
            scoreAway: awayGoals,
            situationTag: computeGoalSituationTag(nextMinute, forHome, homeGoals, awayGoals),
            variant: pickVariantAvoidingRepeat(events, 'goal', rng),
          },
          homeClub,
          awayClub
        )
      );
    } else if (roll < goalThreshold + 0.34) {
      if (forHome) homeOnTarget++;
      else awayOnTarget++;
      const gk = getClubActiveGk(defClub, defActiveIds, defMap);
      events.push(
        makeEvent(
          {
            minute: nextMinute,
            type: 'save',
            teamId: atkClub.id,
            playerId: scorer.id,
            playerName: scorer.name,
            gkName: gk?.name,
            variant: pickVariantAvoidingRepeat(events, 'save', rng),
          },
          homeClub,
          awayClub
        )
      );
      if (rng() < 0.45) {
        events.push(
          makeEvent(
            {
              minute: nextMinute,
              type: 'corner',
              teamId: atkClub.id,
              playerId: assister?.id ?? scorer.id,
              playerName: assister?.name ?? scorer.name,
              variant: pickVariantAvoidingRepeat(events, 'corner', rng),
            },
            homeClub,
            awayClub
          )
        );
      }
    } else if (roll < goalThreshold + 0.41) {
      events.push(
        makeEvent(
          {
            minute: nextMinute,
            type: 'woodwork',
            teamId: atkClub.id,
            playerId: scorer.id,
            playerName: scorer.name,
            variant: pickVariantAvoidingRepeat(events, 'woodwork', rng),
          },
          homeClub,
          awayClub
        )
      );
    } else if (rng() < 0.26) {
      events.push(
        makeEvent(
          {
            minute: nextMinute,
            type: 'miss',
            teamId: atkClub.id,
            playerId: scorer.id,
            playerName: scorer.name,
            variant: pickVariantAvoidingRepeat(events, 'miss', rng),
          },
          homeClub,
          awayClub
        )
      );
    }
  };

  if (rng() < homeChanceProb) evaluateAttackChance(true);
  if (rng() < awayChanceProb) evaluateAttackChance(false);

  const boxIncidentRate = 0.011 + (isDerby ? 0.004 : 0);
  if (rng() < boxIncidentRate && nextMinute > 10 && nextMinute < 118 && nextMinute !== 90 && nextMinute !== 105) {
    const forHome = rng() < 0.54;
    const atkClub = forHome ? homeClub : awayClub;
    const defClub = forHome ? awayClub : homeClub;
    const atkMap = forHome ? homeSquadMap : awaySquadMap;
    const defMap = forHome ? awaySquadMap : homeSquadMap;
    const atkActiveIds = forHome ? homeActiveIds : awayActiveIds;
    const defActiveIds = forHome ? awayActiveIds : homeActiveIds;
    const incidentReason: 'foul' | 'handball' = rng() < 0.34 ? 'handball' : 'foul';
    const intensity = 0.32 + rng() * 0.65;
    const penDecision = evaluatePenaltyIncident(referee, intensity, incidentReason, rng);

    if (incidentReason === 'handball') {
      const defPlayer = pickRandomOutfielder(defClub, defActiveIds, redSet, injuredIdSet, rng, defMap);
      events.push(
        makeEvent(
          {
            minute: nextMinute,
            type: 'handball',
            teamId: defClub.id,
            playerId: defPlayer.id,
            playerName: defPlayer.name,
            isControversial: penDecision.isControversial,
            variant: pickVariantAvoidingRepeat(events, 'handball', rng),
          },
          homeClub,
          awayClub
        )
      );
    }

    if (penDecision.viaVar) {
      events.push(
        makeEvent(
          {
            minute: nextMinute,
            type: 'var',
            teamId: atkClub.id,
            situationTag: penDecision.varCancelled ? 'var-penalty-cancelled' : 'var-penalty-awarded',
            isControversial: penDecision.isControversial,
            variant: pickVariantAvoidingRepeat(events, 'var', rng),
          },
          homeClub,
          awayClub
        )
      );
    }

    if (penDecision.awarded) {
      const { scorer } = pickWeightedScorer(atkClub, atkActiveIds, redSet, injuredIdSet, rng, atkMap);
      events.push(
        makeEvent(
          {
            minute: nextMinute,
            type: 'penalty',
            teamId: atkClub.id,
            playerId: scorer.id,
            playerName: scorer.name,
            isControversial: penDecision.isControversial,
            variant: pickVariantAvoidingRepeat(events, 'penalty', rng),
          },
          homeClub,
          awayClub
        )
      );

      if (forHome) {
        homeShots++;
        homeOnTarget++;
        homeXG = Number((homeXG + 0.76).toFixed(2));
      } else {
        awayShots++;
        awayOnTarget++;
        awayXG = Number((awayXG + 0.76).toFixed(2));
      }

      if (rng() < 0.78) {
        if (forHome) homeGoals++;
        else awayGoals++;
        goalScorerIds.push({ teamId: atkClub.id, playerId: scorer.id, assistPlayerId: null });
        events.push(
          makeEvent(
            {
              minute: nextMinute,
              type: 'goal',
              teamId: atkClub.id,
              playerId: scorer.id,
              playerName: scorer.name,
              assistPlayerId: null,
              goalOrigin: 'penalty',
              scoreHome: homeGoals,
              scoreAway: awayGoals,
              situationTag: 'penalty-goal',
              variant: pickVariantAvoidingRepeat(events, 'goal', rng),
            },
            homeClub,
            awayClub
          )
        );
      } else {
        events.push(
          makeEvent(
            {
              minute: nextMinute,
              type: 'save',
              teamId: atkClub.id,
              playerId: scorer.id,
              playerName: scorer.name,
              gkName: getClubActiveGk(defClub, defActiveIds, defMap)?.name,
              situationTag: 'penalty-save',
              variant: pickVariantAvoidingRepeat(events, 'save', rng),
            },
            homeClub,
            awayClub
          )
        );
      }
    }
  }

  if (rng() < 0.036 && nextMinute > 3 && nextMinute < 119 && nextMinute !== 45 && nextMinute !== 90 && nextMinute !== 105) {
    const forHome = rng() < state.homePossession / 100;
    const club = forHome ? homeClub : awayClub;
    const map = forHome ? homeSquadMap : awaySquadMap;
    const activeIds = forHome ? homeActiveIds : awayActiveIds;
    const player = pickRandomOutfielder(club, activeIds, redSet, injuredIdSet, rng, map);
    const kindRoll = rng();
    const type: MatchEvent['type'] =
      kindRoll < 0.34 ? 'freekick' : kindRoll < 0.68 ? 'tackle' : 'pass';
    events.push(
      makeEvent(
        {
          minute: nextMinute,
          type,
          teamId: club.id,
          playerId: player.id,
          playerName: player.name,
          variant: pickVariantAvoidingRepeat(events, type, rng),
        },
        homeClub,
        awayClub
      )
    );
  }

  const performSubstitution = (
    forHome: boolean,
    outPlayer: Player,
    preferredTargetPos = outPlayer.position,
    reasonKind: 'injury' | 'sub' = 'sub'
  ): Player | null => {
    const club = forHome ? homeClub : awayClub;
    const map = forHome ? homeSquadMap : awaySquadMap;
    const activeIds = forHome ? homeActiveIds : awayActiveIds;
    const benchIds = forHome ? homeBenchIds : awayBenchIds;
    const subInIds = forHome ? homeSubInIds : awaySubInIds;
    const subOutIds = forHome ? homeSubOutIds : awaySubOutIds;
    const used = forHome ? homeSubsUsed : awaySubsUsed;
    if (used >= maxSubs || benchIds.length === 0) return null;

    const benchPlayers: Player[] = [];
    for (let i = 0; i < benchIds.length; i++) {
      const p = map.get(benchIds[i]);
      if (p && !injuredIdSet.has(p.id)) benchPlayers.push(p);
    }
    const goalDiff = forHome ? homeGoals - awayGoals : awayGoals - homeGoals;
    const excludeIds = new Set<string>(injuredIdSet);
    for (let i = 0; i < subOutIds.length; i++) excludeIds.add(subOutIds[i]);
    for (let i = 0; i < subInIds.length; i++) excludeIds.add(subInIds[i]);
    for (let i = 0; i < redCardIds.length; i++) excludeIds.add(redCardIds[i]);

    const subIn = pickBestMatchSubstitute(benchPlayers, preferredTargetPos, {
      excludeIds,
      attackingNeed: reasonKind === 'sub' && goalDiff < 0 && nextMinute >= 65,
      defensiveNeed: reasonKind === 'sub' && goalDiff > 0 && nextMinute >= 74,
    });
    if (!subIn) return null;

    const outIdx = activeIds.indexOf(outPlayer.id);
    if (outIdx !== -1) activeIds[outIdx] = subIn.id;
    else activeIds.push(subIn.id);

    const benchIdx = benchIds.indexOf(subIn.id);
    if (benchIdx !== -1) benchIds.splice(benchIdx, 1);

    subOutIds.push(outPlayer.id);
    subInIds.push(subIn.id);
    if (forHome) homeSubsUsed++;
    else awaySubsUsed++;

    events.push(
      makeEvent(
        {
          minute: nextMinute,
          type: 'substitution',
          teamId: club.id,
          playerId: subIn.id,
          playerName: subIn.name,
          subOutName: outPlayer.name,
          variant: pickVariantAvoidingRepeat(events, 'substitution', rng),
        },
        homeClub,
        awayClub
      )
    );

    if (reasonKind === 'sub') {
      matchAlerts.push({
        id: `sub-${club.id}-${nextMinute}-${subIn.id}`,
        minute: nextMinute,
        teamId: club.id,
        kind: 'sub',
        text: `${club.shortName}: ${subIn.name} replaces ${outPlayer.name} (${nextMinute}')`,
        textFa: `${club.shortName}: ${subIn.name} جانشین ${outPlayer.name} شد (${nextMinute}')`,
      });
    }
    return subIn;
  };

  if (nextMinute === 60 || nextMinute === 68 || nextMinute === 76 || nextMinute === 82) {
    const runSmartHalfSub = (forHome: boolean) => {
      const club = forHome ? homeClub : awayClub;
      const map = forHome ? homeSquadMap : awaySquadMap;
      const activeIds = forHome ? homeActiveIds : awayActiveIds;
      const used = forHome ? homeSubsUsed : awaySubsUsed;
      if (used >= maxSubs) return;

      const goalDiff = forHome ? homeGoals - awayGoals : awayGoals - homeGoals;
      const isUser = club.id === ctx?.userClubId;
      if (isUser && nextMinute !== 68 && nextMinute !== 76) return;
      if (!isUser && nextMinute === 60 && Math.abs(goalDiff) === 0 && rng() < 0.55) return;

      const active = getClubActivePlayers(club, activeIds, redSet, injuredIdSet, map);
      let bestPlayer: Player | undefined;
      let bestNeed = -Infinity;
      for (let i = 0; i < active.length; i++) {
        const p = active[i];
        if (p.position === 'GK') continue;
        let need = (p.fatigue ?? 20) + (nextMinute - 55) * 0.65;
        if (goalDiff < 0 && p.position === 'DEF') need += 12;
        if (goalDiff > 0 && p.position === 'FWD') need += 10;
        if (yellowSet.has(p.id)) need += 14;
        need += (80 - p.rating) * 0.45;
        if (need > bestNeed) {
          bestNeed = need;
          bestPlayer = p;
        }
      }

      if (!bestPlayer) return;
      const targetPos =
        goalDiff < 0 && bestPlayer.position === 'DEF'
          ? 'FWD'
          : goalDiff > 0 && bestPlayer.position === 'FWD'
            ? 'MID'
            : bestPlayer.position;

      performSubstitution(forHome, bestPlayer, targetPos, 'sub');
    };

    runSmartHalfSub(true);
    runSmartHalfSub(false);
  }

  const homeDis = ctx?.homeDisciplineRiskMod ?? 0;
  const awayDis = ctx?.awayDisciplineRiskMod ?? 0;
  const foulCheckProb = (0.024 + referee.strictness * 0.015 + (homeDis + awayDis) * 0.035) * (isDerby ? 1.32 : 1.0);
  if (rng() < foulCheckProb && nextMinute > 6 && nextMinute < 119 && nextMinute !== 90 && nextMinute !== 105) {
    const bookedHome = rng() < Math.max(0.25, Math.min(0.75, 0.48 + (homeDis - awayDis) * 0.5));
    const club = bookedHome ? homeClub : awayClub;
    const map = bookedHome ? homeSquadMap : awaySquadMap;
    const activeIds = bookedHome ? homeActiveIds : awayActiveIds;
    const player = pickRandomOutfielder(club, activeIds, redSet, injuredIdSet, rng, map);
    const alreadyYellow = yellowSet.has(player.id);
    const severity = 0.25 + rng() * 0.72;
    const decision = evaluateFoulDecision(referee, severity, alreadyYellow, isDerby, rng);

    if (decision.decision === 'yellow') {
      yellowCardIds.push(player.id);
      yellowSet.add(player.id);
      events.push(
        makeEvent(
          {
            minute: nextMinute,
            type: 'yellow',
            teamId: club.id,
            playerId: player.id,
            playerName: player.name,
            isControversial: decision.isControversial,
            variant: pickVariantAvoidingRepeat(events, 'yellow', rng),
          },
          homeClub,
          awayClub
        )
      );
    } else if (decision.decision === 'second-yellow') {
      yellowCardIds.push(player.id);
      yellowSet.add(player.id);
      redCardIds.push(player.id);
      redSet.add(player.id);
      events.push(
        makeEvent(
          {
            minute: nextMinute,
            type: 'red',
            teamId: club.id,
            playerId: player.id,
            playerName: player.name,
            situationTag: 'second-yellow',
            isControversial: decision.isControversial,
            variant: pickVariantAvoidingRepeat(events, 'red', rng),
          },
          homeClub,
          awayClub
        )
      );
    } else if (decision.decision === 'straight-red') {
      redCardIds.push(player.id);
      redSet.add(player.id);
      if (decision.varChecked) {
        events.push(
          makeEvent(
            {
              minute: nextMinute,
              type: 'var',
              teamId: club.id,
              playerId: player.id,
              playerName: player.name,
              situationTag: 'var-red-card',
              isControversial: decision.isControversial,
              variant: pickVariantAvoidingRepeat(events, 'var', rng),
            },
            homeClub,
            awayClub
          )
        );
      }
      events.push(
        makeEvent(
          {
            minute: nextMinute,
            type: 'red',
            teamId: club.id,
            playerId: player.id,
            playerName: player.name,
            situationTag: decision.reason,
            isControversial: decision.isControversial,
            variant: pickVariantAvoidingRepeat(events, 'red', rng),
          },
          homeClub,
          awayClub
        )
      );
    }
  }

  if ((nextMinute === 28 || nextMinute === 71) && injuredPlayers.length < 3) {
    const checkSide = (forHome: boolean, style: LiveMatchState['homeTacticalStyle']) => {
      const club = forHome ? homeClub : awayClub;
      const map = forHome ? homeSquadMap : awaySquadMap;
      const activeIds = forHome ? homeActiveIds : awayActiveIds;
      const candidate = pickRandomOutfielder(club, activeIds, redSet, injuredIdSet, rng, map);
      const tactics = ensureClubTactics(club);
      const inj = rollInMatchInjury(
        candidate,
        style ?? tactics.home.style,
        tactics.trainingIntensity,
        rng
      );
      if (!inj) return;

      injuredPlayers.push({
        teamId: club.id,
        playerId: candidate.id,
        type: inj.type,
        severity: inj.severity,
      });
      injuredIdSet.add(candidate.id);
      events.push(
        makeEvent(
          {
            minute: nextMinute,
            type: 'injury',
            teamId: club.id,
            playerId: candidate.id,
            playerName: candidate.name,
            injuryType: inj.type,
            variant: pickVariantAvoidingRepeat(events, 'injury', rng),
          },
          homeClub,
          awayClub
        )
      );

      const isUser = club.id === ctx?.userClubId;
      const autoSubMinor = ctx?.autoSubMinorInjuries ?? state.autoSubMinorInjuries ?? true;
      const shouldSubOff =
        inj.severity !== 'minor' || (isUser ? Boolean(autoSubMinor) : true);

      if (shouldSubOff) {
        const replacement = performSubstitution(forHome, candidate, candidate.position, 'injury');
        if (replacement) {
          matchAlerts.push({
            id: `inj-sub-${club.id}-${nextMinute}-${candidate.id}`,
            minute: nextMinute,
            teamId: club.id,
            kind: 'injury',
            text: `Injury Sub: ${candidate.name} (${inj.severity}) replaced automatically by ${replacement.name}.`,
            textFa: `تعویض مصدومیت: ${candidate.name} به دلیل مصدومیت (${inj.severity}) با ${replacement.name} جایگزین شد.`,
          });
        } else {
          const idx = activeIds.indexOf(candidate.id);
          if (idx !== -1) activeIds.splice(idx, 1);
          if (forHome) {
            homeEffectiveFormation = '4-5-1';
          } else {
            awayEffectiveFormation = '4-5-1';
          }
          matchAlerts.push({
            id: `inj-tac-${club.id}-${nextMinute}-${candidate.id}`,
            minute: nextMinute,
            teamId: club.id,
            kind: 'tactics',
            text: `${club.shortName}: ${candidate.name} forced off injured — out of subs, shifted to compact shape.`,
            textFa: `${club.shortName}: ${candidate.name} مصدوم و خارج شد — تعویض باقی نمانده، آرایش تاکتیکی فشرده شد.`,
          });
        }
      } else {
        matchAlerts.push({
          id: `inj-knock-${club.id}-${nextMinute}-${candidate.id}`,
          minute: nextMinute,
          teamId: club.id,
          kind: 'injury',
          text: `${candidate.name} picked up a minor knock and continues with caution.`,
          textFa: `${candidate.name} دچار کوفتگی جزئی شد اما فعلاً به بازی ادامه می‌دهد.`,
        });
      }
    };
    checkSide(true, state.homeTacticalStyle);
    checkSide(false, state.awayTacticalStyle);
  }

  let finished = false;
  if (nextMinute === 90 && !state.extraTime) {
    if (state.mustHaveWinner && isTieLevelAtFullTime(state, homeGoals, awayGoals)) {
      state.extraTime = true;
      events.push(
        makeEvent(
          {
            minute: 90,
            type: 'halftime',
            scoreHome: homeGoals,
            scoreAway: awayGoals,
          },
          homeClub,
          awayClub
        )
      );
    } else {
      finished = true;
      events.push(
        makeEvent(
          {
            minute: 90,
            type: 'fulltime',
            scoreHome: homeGoals,
            scoreAway: awayGoals,
          },
          homeClub,
          awayClub
        )
      );
    }
  } else if (nextMinute >= 120 && state.extraTime) {
    finished = true;
    if (isTieLevelAtFullTime(state, homeGoals, awayGoals)) {
      const shootout = resolvePenaltyShootout(
        homeClub,
        awayClub,
        homeActiveIds,
        awayActiveIds,
        redSet,
        injuredIdSet,
        homeSquadMap,
        awaySquadMap,
        rng
      );
      state.homePenalties = shootout.homePenalties;
      state.awayPenalties = shootout.awayPenalties;
      state.penaltiesWinnerId = shootout.penaltiesWinnerId;
      state.penaltyShootout = shootout.penaltyShootout;
      const winClub = shootout.penaltiesWinnerId === homeClub.id ? homeClub : awayClub;
      events.push(
        makeEvent(
          {
            minute: 120,
            type: 'fulltime',
            teamId: winClub.id,
            playerName: winClub.name,
            gkName: `${shootout.homePenalties}-${shootout.awayPenalties}`,
            scoreHome: homeGoals,
            scoreAway: awayGoals,
            situationTag: 'penalty-goal',
          },
          homeClub,
          awayClub
        )
      );
    } else {
      events.push(
        makeEvent(
          {
            minute: 120,
            type: 'fulltime',
            scoreHome: homeGoals,
            scoreAway: awayGoals,
          },
          homeClub,
          awayClub
        )
      );
    }
  }

  const midDiffLive =
    homeRates.midfield + matchup.homeBonus.midfield - (awayRates.midfield + matchup.awayBonus.midfield);
  const targetPoss = Math.max(
    28,
    Math.min(
      72,
      Math.round(
        50 +
          midDiffLive * 0.75 +
          homeMent.possessionBonus -
          awayMent.possessionBonus +
          (matchup.homeBonus.possession - matchup.awayBonus.possession) * 0.65 +
          2
      )
    )
  );
  const nextHomePossession =
    state.homePossession < targetPoss
      ? Math.min(targetPoss, state.homePossession + 1)
      : state.homePossession > targetPoss
        ? Math.max(targetPoss, state.homePossession - 1)
        : state.homePossession;

  state.minute = nextMinute;
  state.finished = finished;
  state.homeGoals = homeGoals;
  state.awayGoals = awayGoals;
  state.homeShots = homeShots;
  state.awayShots = awayShots;
  state.homeOnTarget = homeOnTarget;
  state.awayOnTarget = awayOnTarget;
  state.homeXG = homeXG;
  state.awayXG = awayXG;
  state.homePossession = nextHomePossession;
  state.referee = referee;
  state.isDerby = isDerby;
  state.homeTacticalStyle = matchup.homeStyle;
  state.awayTacticalStyle = matchup.awayStyle;
  state.aiAdaptationNote = matchup.aiAdaptationNote ?? state.aiAdaptationNote;
  state.homeSubsUsed = homeSubsUsed;
  state.awaySubsUsed = awaySubsUsed;
  state.homeEffectiveFormation = homeEffectiveFormation;
  state.awayEffectiveFormation = awayEffectiveFormation;
}

export function stepLiveMatchMinute(
  state: LiveMatchState,
  homeClub: Club,
  awayClub: Club,
  rngOrCtx: (() => number) | MatchSimContext = Math.random,
  maybeCtx?: MatchSimContext
): LiveMatchState {
  const ctx = typeof rngOrCtx === 'function' ? maybeCtx : rngOrCtx;
  const rng = typeof rngOrCtx === 'function' ? rngOrCtx : (rngOrCtx?.rng ?? Math.random);

  const maxMin = state.extraTime ? 120 : 90;
  if (state.finished || state.minute >= maxMin) {
    return { ...state, finished: true };
  }

  const work = cloneWorkingLiveMatch(state, homeClub, awayClub);
  stepMatchMinuteInPlace(work, homeClub, awayClub, rng, ctx);
  if (work.matchAlerts && work.matchAlerts.length > 8) {
    work.matchAlerts = work.matchAlerts.slice(-8);
  }
  if (work.finished) {
    work.refereeReport = buildRefereeMatchReport(work);
  }
  return work;
}

export function simulateRemainingMatch(
  state: LiveMatchState,
  homeClub: Club,
  awayClub: Club,
  rng: () => number = Math.random,
  ctx?: MatchSimContext
): LiveMatchState {
  const maxMin = state.extraTime ? 120 : 90;
  if (state.finished || state.minute >= maxMin) {
    return { ...state, finished: true };
  }
  const work = cloneWorkingLiveMatch(state, homeClub, awayClub);
  const homeMap = getSquadMap(homeClub);
  const awayMap = getSquadMap(awayClub);
  const injuredIdSet = new Set((work.injuredPlayers ?? []).map((i) => i.playerId));
  const redSet = new Set(work.redCardIds ?? []);
  const yellowSet = new Set(work.yellowCardIds);

  while (!work.finished && work.minute < 120) {
    stepMatchMinuteInPlace(work, homeClub, awayClub, rng, ctx, homeMap, awayMap, injuredIdSet, redSet, yellowSet);
  }
  if (work.matchAlerts && work.matchAlerts.length > 8) {
    work.matchAlerts = work.matchAlerts.slice(-8);
  }
  if (work.finished) {
    work.refereeReport = buildRefereeMatchReport(work);
  }
  return work;
}

export function simulateFullFixture(
  fixture: Fixture,
  homeClub: Club,
  awayClub: Club,
  rng: () => number = Math.random,
  ctx?: MatchSimContext
): LiveMatchState {
  const initial = createLiveMatch(fixture, homeClub, awayClub, { ...ctx, rng });
  return simulateRemainingMatch(initial, homeClub, awayClub, rng, ctx);
}

export function applyManualSubstitution(
  state: LiveMatchState,
  homeClub: Club,
  awayClub: Club,
  teamId: string,
  outPlayerId: string,
  inPlayerId: string
): LiveMatchState {
  if (state.finished) return state;
  const forHome = teamId === homeClub.id;
  if (!forHome && teamId !== awayClub.id) return state;

  const club = forHome ? homeClub : awayClub;
  const maxSubs = state.maxSubs ?? MAX_MATCH_SUBS;
  const subsUsed = forHome ? (state.homeSubsUsed ?? 0) : (state.awaySubsUsed ?? 0);
  if (subsUsed >= maxSubs) return state;

  const work = cloneWorkingLiveMatch(state, homeClub, awayClub);
  const activeIds = forHome ? work.homeActiveIds! : work.awayActiveIds!;
  const benchIds = forHome ? work.homeBenchIds! : work.awayBenchIds!;
  const subInIds = forHome ? work.homeSubInIds! : work.awaySubInIds!;
  const subOutIds = forHome ? work.homeSubOutIds! : work.awaySubOutIds!;

  const outIdx = activeIds.indexOf(outPlayerId);
  const benchIdx = benchIds.indexOf(inPlayerId);
  if (outIdx === -1 || benchIdx === -1) return state;

  const redSet = new Set(work.redCardIds ?? []);
  const injuredSet = new Set((work.injuredPlayers ?? []).map((i) => i.playerId));
  if (redSet.has(outPlayerId) || injuredSet.has(inPlayerId)) return state;

  const squadMap = getSquadMap(club);
  const outPlayer = squadMap.get(outPlayerId);
  const inPlayer = squadMap.get(inPlayerId);
  if (!outPlayer || !inPlayer || !isPlayerAvailableForSelection(inPlayer)) return state;

  activeIds[outIdx] = inPlayerId;
  benchIds.splice(benchIdx, 1);
  subOutIds.push(outPlayerId);
  subInIds.push(inPlayerId);
  if (forHome) {
    work.homeSubsUsed = (work.homeSubsUsed ?? 0) + 1;
  } else {
    work.awaySubsUsed = (work.awaySubsUsed ?? 0) + 1;
  }

  const minute = Math.max(1, work.minute);
  work.events.push(
    makeEvent(
      {
        minute,
        type: 'substitution',
        teamId: club.id,
        playerId: inPlayer.id,
        playerName: inPlayer.name,
        subOutName: outPlayer.name,
        variant: (work.events.length + minute) % 4,
      },
      homeClub,
      awayClub
    )
  );

  const alerts = work.matchAlerts ?? (work.matchAlerts = []);
  alerts.push({
    id: `manual-sub-${club.id}-${minute}-${inPlayer.id}`,
    minute,
    teamId: club.id,
    kind: 'sub',
    text: `${club.shortName}: Tactical sub — ${inPlayer.name} on for ${outPlayer.name} (${minute}')`,
    textFa: `${club.shortName}: تعویض مربی — ${inPlayer.name} به جای ${outPlayer.name} وارد زمین شد (${minute}')`,
  });
  if (alerts.length > 8) {
    work.matchAlerts = alerts.slice(-8);
  }

  return work;
}

