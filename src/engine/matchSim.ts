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
  autoSubMinorInjuries?: boolean;
  rng?: () => number;
}

const MAX_MATCH_SUBS = 5;

function getClubActivePlayers(
  club: Club,
  activeIds: string[] | undefined,
  redCardIds: string[],
  injuredIds: Set<string>
): Player[] {
  const redSet = new Set(redCardIds);
  const pool =
    activeIds && activeIds.length > 0
      ? activeIds
          .map((id) => club.squad.find((p) => p.id === id))
          .filter((p): p is Player => Boolean(p))
      : club.squad.slice(0, 11);
  const eligible = pool.filter((p) => !redSet.has(p.id) && !injuredIds.has(p.id));
  return eligible.length > 0 ? eligible : pool;
}

function getClubActiveGk(club: Club, activeIds: string[] | undefined): Player | undefined {
  const active = getClubActivePlayers(club, activeIds, [], new Set());
  return active.find((p) => p.position === 'GK') ?? active[0] ?? club.squad[0];
}

function pickWeightedScorer(
  club: Club,
  activeIds: string[] | undefined,
  redCardIds: string[],
  injuredIds: Set<string>,
  rng: () => number
): { scorer: Player; assister?: Player } {
  const starters = getClubActivePlayers(club, activeIds, redCardIds, injuredIds);
  const weights = starters.map((p, idx) => {
    if ((idx === 0 && p.position === 'GK') || p.position === 'GK') return 0.02;
    if (p.position === 'FWD') return 6.5 + (p.rating - 70) * 0.12;
    if (p.position === 'MID') return 2.8 + (p.rating - 70) * 0.06;
    return 0.7;
  });

  const total = weights.reduce((acc, w) => acc + w, 0);
  let r = rng() * total;
  let scorer = starters[starters.length - 1];
  for (let i = 0; i < starters.length; i++) {
    r -= weights[i];
    if (r <= 0) {
      scorer = starters[i];
      break;
    }
  }

  const assistPool = starters.filter((p) => p.id !== scorer.id && p.position !== 'GK');
  let assister: Player | undefined;
  if (assistPool.length > 0 && rng() < 0.72) {
    const assistWeights = assistPool.map((p) =>
      p.position === 'MID' ? 4.2 : p.position === 'FWD' ? 3.1 : 1.3
    );
    const aTotal = assistWeights.reduce((acc, w) => acc + w, 0);
    let ar = rng() * aTotal;
    assister = assistPool[0];
    for (let i = 0; i < assistPool.length; i++) {
      ar -= assistWeights[i];
      if (ar <= 0) {
        assister = assistPool[i];
        break;
      }
    }
  }

  return { scorer, assister };
}

function pickRandomOutfielder(
  club: Club,
  activeIds: string[] | undefined,
  redCardIds: string[],
  injuredIds: Set<string>,
  rng: () => number
): Player {
  const active = getClubActivePlayers(club, activeIds, redCardIds, injuredIds);
  const outfield = active.filter((p) => p.position !== 'GK');
  if (outfield.length === 0) return active[0] ?? club.squad[0];
  return outfield[Math.floor(rng() * outfield.length)];
}

function pickVariantAvoidingRepeat(events: MatchEvent[], type: MatchEvent['type'], rng: () => number): number {
  const prevSame = [...events].reverse().find((e) => e.type === type);
  const candidate = Math.floor(rng() * 12);
  if (prevSame && typeof prevSame.variant === 'number' && candidate % 4 === prevSame.variant % 4) {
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

function getAverageConditionDelta(club: Club, activeIds?: string[]): number {
  const xi =
    activeIds && activeIds.length > 0
      ? activeIds
          .map((id) => club.squad.find((p) => p.id === id))
          .filter((p): p is Player => Boolean(p))
      : club.squad.slice(0, 11);
  if (xi.length === 0) return 0;
  const sum = xi.reduce((acc, p) => acc + getPlayerConditionModifier(p), 0);
  return sum / xi.length;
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
  };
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

  if (state.finished || state.minute >= 90) {
    return { ...state, finished: true };
  }

  const nextMinute = state.minute + 1;
  const referee = state.referee ?? REFEREE_POOL[0];
  const isDerby = Boolean(state.isDerby || ctx?.rivalry);
  const redCardIds = [...(state.redCardIds ?? [])];
  const injuredPlayers = [...(state.injuredPlayers ?? [])];
  const injuredIdSet = new Set(injuredPlayers.map((i) => i.playerId));
  const maxSubs = state.maxSubs ?? MAX_MATCH_SUBS;
  const homeActiveIds = [...(state.homeActiveIds ?? homeClub.squad.slice(0, 11).map((p) => p.id))];
  const awayActiveIds = [...(state.awayActiveIds ?? awayClub.squad.slice(0, 11).map((p) => p.id))];
  const homeBenchIds = [...(state.homeBenchIds ?? homeClub.squad.slice(11, 20).map((p) => p.id))];
  const awayBenchIds = [...(state.awayBenchIds ?? awayClub.squad.slice(11, 20).map((p) => p.id))];
  const homeSubInIds = [...(state.homeSubInIds ?? [])];
  const awaySubInIds = [...(state.awaySubInIds ?? [])];
  const homeSubOutIds = [...(state.homeSubOutIds ?? [])];
  const awaySubOutIds = [...(state.awaySubOutIds ?? [])];
  let homeSubsUsed = state.homeSubsUsed ?? 0;
  let awaySubsUsed = state.awaySubsUsed ?? 0;
  let homeEffectiveFormation: FormationId = state.homeEffectiveFormation ?? homeClub.formation;
  let awayEffectiveFormation: FormationId = state.awayEffectiveFormation ?? awayClub.formation;
  const matchAlerts = [...(state.matchAlerts ?? [])];

  // Count sent-off or unable-to-continue missing players per team for realistic numeric disadvantage
  const homeRedCount = homeClub.squad.filter((p) => redCardIds.includes(p.id)).length + Math.max(0, 11 - homeActiveIds.length);
  const awayRedCount = awayClub.squad.filter((p) => redCardIds.includes(p.id)).length + Math.max(0, 11 - awayActiveIds.length);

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

  const homeCond = getAverageConditionDelta(homeClub, homeActiveIds);
  const awayCond = getAverageConditionDelta(awayClub, awayActiveIds);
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
  const events: MatchEvent[] = [...state.events];
  const goalScorerIds = [...state.goalScorerIds];
  const yellowCardIds = [...state.yellowCardIds];

  if (nextMinute === 45) {
    events.push(
      makeEvent(
        {
          minute: 45,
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

  // Helper to process an attacking chance for either side (with VAR offside/handball checks)
  const evaluateAttackChance = (forHome: boolean) => {
    const atkClub = forHome ? homeClub : awayClub;
    const defClub = forHome ? awayClub : homeClub;
    const atkActiveIds = forHome ? homeActiveIds : awayActiveIds;
    const defActiveIds = forHome ? awayActiveIds : homeActiveIds;
    const atkEdge = forHome ? homeAttackEdge : awayAttackEdge;

    // Occasional offside interruption on high-tempo attacks
    if (rng() < 0.085) {
      const { scorer } = pickWeightedScorer(atkClub, atkActiveIds, redCardIds, injuredIdSet, rng);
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

    const baseGoalTh = forHome ? 0.11 : 0.105;
    const goalThreshold = Math.max(0.05, Math.min(0.24, baseGoalTh + atkEdge * 0.65));
    const roll = rng();
    const { scorer, assister } = pickWeightedScorer(atkClub, atkActiveIds, redCardIds, injuredIdSet, rng);

    if (roll < goalThreshold) {
      // Smart VAR check on tight goals (offside or handball in build-up)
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
      goalScorerIds.push({
        teamId: atkClub.id,
        playerId: scorer.id,
        assistId: assister?.id,
      });
      events.push(
        makeEvent(
          {
            minute: nextMinute,
            type: 'goal',
            teamId: atkClub.id,
            playerId: scorer.id,
            playerName: scorer.name,
            assistName: assister?.name,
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
      const gk = getClubActiveGk(defClub, defActiveIds);
      events.push(
        makeEvent(
          {
            minute: nextMinute,
            type: 'save',
            teamId: atkClub.id,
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
              playerName: scorer.name,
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

  // Box incidents: penalty fouls, handballs & VAR reviews governed by referee personality
  const boxIncidentRate = 0.011 + (isDerby ? 0.004 : 0);
  if (rng() < boxIncidentRate && nextMinute > 10 && nextMinute < 88) {
    const forHome = rng() < 0.54;
    const atkClub = forHome ? homeClub : awayClub;
    const defClub = forHome ? awayClub : homeClub;
    const atkActiveIds = forHome ? homeActiveIds : awayActiveIds;
    const defActiveIds = forHome ? awayActiveIds : homeActiveIds;
    const incidentReason: 'foul' | 'handball' = rng() < 0.34 ? 'handball' : 'foul';
    const intensity = 0.32 + rng() * 0.65;
    const penDecision = evaluatePenaltyIncident(referee, intensity, incidentReason, rng);

    if (incidentReason === 'handball') {
      const defPlayer = pickRandomOutfielder(defClub, defActiveIds, redCardIds, injuredIdSet, rng);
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
      const { scorer } = pickWeightedScorer(atkClub, atkActiveIds, redCardIds, injuredIdSet, rng);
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
        goalScorerIds.push({ teamId: atkClub.id, playerId: scorer.id });
        events.push(
          makeEvent(
            {
              minute: nextMinute,
              type: 'goal',
              teamId: atkClub.id,
              playerId: scorer.id,
              playerName: scorer.name,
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
              playerName: scorer.name,
              gkName: getClubActiveGk(defClub, defActiveIds)?.name,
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

  // Occasional free kicks, midfield tackles & passing build-up
  if (rng() < 0.036 && nextMinute > 3 && nextMinute < 89 && nextMinute !== 45) {
    const forHome = rng() < state.homePossession / 100;
    const club = forHome ? homeClub : awayClub;
    const activeIds = forHome ? homeActiveIds : awayActiveIds;
    const player = pickRandomOutfielder(club, activeIds, redCardIds, injuredIdSet, rng);
    const kindRoll = rng();
    const type: MatchEvent['type'] =
      kindRoll < 0.34 ? 'freekick' : kindRoll < 0.68 ? 'tackle' : 'pass';
    events.push(
      makeEvent(
        {
          minute: nextMinute,
          type,
          teamId: club.id,
          playerName: player.name,
          variant: pickVariantAvoidingRepeat(events, type, rng),
        },
        homeClub,
        awayClub
      )
    );
  }

  // Helper to execute a real substitution updating active XI, bench, sub counts & commentary
  const performSubstitution = (
    forHome: boolean,
    outPlayer: Player,
    preferredTargetPos = outPlayer.position,
    reasonKind: 'injury' | 'sub' = 'sub'
  ): Player | null => {
    const club = forHome ? homeClub : awayClub;
    const activeIds = forHome ? homeActiveIds : awayActiveIds;
    const benchIds = forHome ? homeBenchIds : awayBenchIds;
    const subInIds = forHome ? homeSubInIds : awaySubInIds;
    const subOutIds = forHome ? homeSubOutIds : awaySubOutIds;
    const used = forHome ? homeSubsUsed : awaySubsUsed;
    if (used >= maxSubs || benchIds.length === 0) return null;

    const benchPlayers = benchIds
      .map((id) => club.squad.find((p) => p.id === id))
      .filter((p): p is Player => p !== undefined)
      .filter((p) => !injuredIdSet.has(p.id));
    const goalDiff = forHome ? homeGoals - awayGoals : awayGoals - homeGoals;
    const subIn = pickBestMatchSubstitute(benchPlayers, preferredTargetPos, {
      excludeIds: new Set([...subOutIds, ...subInIds, ...injuredIdSet, ...redCardIds]),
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

  // Smart 2nd-half tactical & fatigue substitutions (up to 5 subs total per side)
  if (nextMinute === 60 || nextMinute === 68 || nextMinute === 76 || nextMinute === 82) {
    const runSmartHalfSub = (forHome: boolean) => {
      const club = forHome ? homeClub : awayClub;
      const activeIds = forHome ? homeActiveIds : awayActiveIds;
      const used = forHome ? homeSubsUsed : awaySubsUsed;
      if (used >= maxSubs) return;

      const goalDiff = forHome ? homeGoals - awayGoals : awayGoals - homeGoals;
      const isUser = club.id === ctx?.userClubId;
      // User side does smart fatigue/tactical auto-subs around 68' & 76' if subs remain
      if (isUser && nextMinute !== 68 && nextMinute !== 76) return;
      if (!isUser && nextMinute === 60 && Math.abs(goalDiff) === 0 && rng() < 0.55) return;

      const activeOutfield = getClubActivePlayers(club, activeIds, redCardIds, injuredIdSet).filter(
        (p) => p.position !== 'GK'
      );
      if (activeOutfield.length === 0) return;

      // Pick player most in need of replacement (high fatigue or tactical chase/lockdown)
      const scoredOut = activeOutfield
        .map((p) => {
          let need = (p.fatigue ?? 20) + (nextMinute - 55) * 0.65;
          if (goalDiff < 0 && p.position === 'DEF') need += 12;
          if (goalDiff > 0 && p.position === 'FWD') need += 10;
          if (yellowCardIds.includes(p.id)) need += 14;
          need += (80 - p.rating) * 0.45;
          return { player: p, need };
        })
        .sort((a, b) => b.need - a.need);

      const candidateOut = scoredOut[0]?.player;
      if (!candidateOut) return;
      const targetPos =
        goalDiff < 0 && candidateOut.position === 'DEF'
          ? 'FWD'
          : goalDiff > 0 && candidateOut.position === 'FWD'
            ? 'MID'
            : candidateOut.position;

      performSubstitution(forHome, candidateOut, targetPos, 'sub');
    };

    runSmartHalfSub(true);
    runSmartHalfSub(false);
  }

  // Smart Referee discipline checks (yellow cards, second yellows, straight reds + VAR)
  const foulCheckProb = (0.024 + referee.strictness * 0.015) * (isDerby ? 1.32 : 1.0);
  if (rng() < foulCheckProb && nextMinute > 6 && nextMinute < 89) {
    const bookedHome = rng() < 0.48;
    const club = bookedHome ? homeClub : awayClub;
    const activeIds = bookedHome ? homeActiveIds : awayActiveIds;
    const player = pickRandomOutfielder(club, activeIds, redCardIds, injuredIdSet, rng);
    const alreadyYellow = yellowCardIds.includes(player.id);
    const severity = 0.25 + rng() * 0.72;
    const decision = evaluateFoulDecision(referee, severity, alreadyYellow, isDerby, rng);

    if (decision.decision === 'yellow') {
      yellowCardIds.push(player.id);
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
      redCardIds.push(player.id);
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

  // Realistic in-match injury window with automatic substitution & tactical fallback
  if ((nextMinute === 28 || nextMinute === 71) && injuredPlayers.length < 3) {
    const checkSide = (forHome: boolean, style: LiveMatchState['homeTacticalStyle']) => {
      const club = forHome ? homeClub : awayClub;
      const activeIds = forHome ? homeActiveIds : awayActiveIds;
      const candidate = pickRandomOutfielder(club, activeIds, redCardIds, injuredIdSet, rng);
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
          // No subs left or no fit bench player: pull player off pitch and adapt tactical formation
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

  const finished = nextMinute >= 90;
  if (finished) {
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
  // Smoothly shift live match possession toward the active tactical setup's target
  const nextHomePossession =
    state.homePossession < targetPoss
      ? Math.min(targetPoss, state.homePossession + 1)
      : state.homePossession > targetPoss
        ? Math.max(targetPoss, state.homePossession - 1)
        : state.homePossession;

  const nextState: LiveMatchState = {
    ...state,
    minute: nextMinute,
    finished,
    homeGoals,
    awayGoals,
    homeShots,
    awayShots,
    homeOnTarget,
    awayOnTarget,
    homeXG,
    awayXG,
    homePossession: nextHomePossession,
    events,
    goalScorerIds,
    yellowCardIds,
    redCardIds,
    injuredPlayers,
    referee,
    isDerby,
    homeTacticalStyle: matchup.homeStyle,
    awayTacticalStyle: matchup.awayStyle,
    aiAdaptationNote: matchup.aiAdaptationNote ?? state.aiAdaptationNote,
    homeActiveIds,
    awayActiveIds,
    homeBenchIds,
    awayBenchIds,
    homeSubInIds,
    awaySubInIds,
    homeSubOutIds,
    awaySubOutIds,
    homeSubsUsed,
    awaySubsUsed,
    maxSubs,
    autoSubMinorInjuries: state.autoSubMinorInjuries,
    homeEffectiveFormation,
    awayEffectiveFormation,
    matchAlerts: matchAlerts.slice(-8),
  };

  if (finished) {
    nextState.refereeReport = buildRefereeMatchReport(nextState);
  }

  return nextState;
}

export function simulateRemainingMatch(
  state: LiveMatchState,
  homeClub: Club,
  awayClub: Club,
  rng: () => number = Math.random,
  ctx?: MatchSimContext
): LiveMatchState {
  let current = state;
  while (!current.finished && current.minute < 90) {
    current = stepLiveMatchMinute(current, homeClub, awayClub, rng, ctx);
  }
  return current;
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
