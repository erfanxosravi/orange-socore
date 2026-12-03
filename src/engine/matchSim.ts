import { buildBroadcastCommentaryLine, computeGoalSituationTag } from './commentary';
import { getMentalityModifiers, getTeamLineRatings } from './formations';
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
  rng?: () => number;
}

function getEligibleStarters(club: Club, redCardIds: string[], injuredIds: Set<string>): Player[] {
  const redSet = new Set(redCardIds);
  const active = club.squad
    .slice(0, 11)
    .filter((p) => !redSet.has(p.id) && !injuredIds.has(p.id));
  return active.length > 0 ? active : club.squad.slice(0, 11);
}

function pickWeightedScorer(
  club: Club,
  redCardIds: string[],
  injuredIds: Set<string>,
  rng: () => number
): { scorer: Player; assister?: Player } {
  const starters = getEligibleStarters(club, redCardIds, injuredIds);
  const weights = starters.map((p, idx) => {
    if (idx === 0 || p.position === 'GK') return 0.02;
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
  redCardIds: string[],
  injuredIds: Set<string>,
  rng: () => number
): Player {
  const redSet = new Set(redCardIds);
  const outfield = club.squad
    .slice(1, 11)
    .filter((p) => !redSet.has(p.id) && !injuredIds.has(p.id));
  if (outfield.length === 0) return club.squad[0];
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

function getAverageConditionDelta(club: Club): number {
  const xi = club.squad.slice(0, 11);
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
  };
}

export function stepLiveMatchMinute(
  state: LiveMatchState,
  homeClub: Club,
  awayClub: Club,
  rng: () => number = Math.random,
  ctx?: MatchSimContext
): LiveMatchState {
  if (state.finished || state.minute >= 90) {
    return { ...state, finished: true };
  }

  const nextMinute = state.minute + 1;
  const referee = state.referee ?? REFEREE_POOL[0];
  const isDerby = Boolean(state.isDerby || ctx?.rivalry);
  const redCardIds = [...(state.redCardIds ?? [])];
  const injuredPlayers = [...(state.injuredPlayers ?? [])];
  const injuredIdSet = new Set(injuredPlayers.map((i) => i.playerId));

  // Count sent-off players per team for realistic numeric disadvantage
  const homeRedCount = homeClub.squad.filter((p) => redCardIds.includes(p.id)).length;
  const awayRedCount = awayClub.squad.filter((p) => redCardIds.includes(p.id)).length;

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

  const homeCond = getAverageConditionDelta(homeClub);
  const awayCond = getAverageConditionDelta(awayClub);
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
    const atkEdge = forHome ? homeAttackEdge : awayAttackEdge;

    // Occasional offside interruption on high-tempo attacks
    if (rng() < 0.085) {
      const { scorer } = pickWeightedScorer(atkClub, redCardIds, injuredIdSet, rng);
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
    const { scorer, assister } = pickWeightedScorer(atkClub, redCardIds, injuredIdSet, rng);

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
      const gk = defClub.squad[0];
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
    const incidentReason: 'foul' | 'handball' = rng() < 0.34 ? 'handball' : 'foul';
    const intensity = 0.32 + rng() * 0.65;
    const penDecision = evaluatePenaltyIncident(referee, intensity, incidentReason, rng);

    if (incidentReason === 'handball') {
      const defPlayer = pickRandomOutfielder(defClub, redCardIds, injuredIdSet, rng);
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
      const { scorer } = pickWeightedScorer(atkClub, redCardIds, injuredIdSet, rng);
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
              gkName: defClub.squad[0]?.name,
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
    const player = pickRandomOutfielder(club, redCardIds, injuredIdSet, rng);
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

  // Tactical substitutions in second half
  if (nextMinute === 64 || nextMinute === 76) {
    const subClub = nextMinute === 64 ? homeClub : awayClub;
    const subIn = subClub.squad[12] ?? subClub.squad[11];
    const subOut = subClub.squad[9] ?? subClub.squad[8];
    if (subIn && subOut && !subIn.injury) {
      events.push(
        makeEvent(
          {
            minute: nextMinute,
            type: 'substitution',
            teamId: subClub.id,
            playerId: subIn.id,
            playerName: subIn.name,
            subOutName: subOut.name,
            variant: pickVariantAvoidingRepeat(events, 'substitution', rng),
          },
          homeClub,
          awayClub
        )
      );
    }
  }

  // Smart Referee discipline checks (yellow cards, second yellows, straight reds + VAR)
  const foulCheckProb = (0.024 + referee.strictness * 0.015) * (isDerby ? 1.32 : 1.0);
  if (rng() < foulCheckProb && nextMinute > 6 && nextMinute < 89) {
    const bookedHome = rng() < 0.48;
    const club = bookedHome ? homeClub : awayClub;
    const player = pickRandomOutfielder(club, redCardIds, injuredIdSet, rng);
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

  // Realistic in-match injury window (checked once per half window around min 28 and 71)
  if ((nextMinute === 28 || nextMinute === 71) && injuredPlayers.length < 2) {
    const checkSide = (club: Club, style: LiveMatchState['homeTacticalStyle']) => {
      const candidate = pickRandomOutfielder(club, redCardIds, injuredIdSet, rng);
      const tactics = ensureClubTactics(club);
      const inj = rollInMatchInjury(
        candidate,
        style ?? tactics.home.style,
        tactics.trainingIntensity,
        rng
      );
      if (inj) {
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
      }
    };
    checkSide(homeClub, state.homeTacticalStyle);
    checkSide(awayClub, state.awayTacticalStyle);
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
