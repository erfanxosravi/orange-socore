import { buildBroadcastCommentaryLine, computeGoalSituationTag } from './commentary';
import { getMentalityModifiers, getTeamLineRatings } from './formations';
import type { Club, Fixture, LiveMatchState, MatchEvent, Player } from './types';

function pickWeightedScorer(club: Club, rng: () => number): { scorer: Player; assister?: Player } {
  const starters = club.squad.slice(0, 11);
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

function pickRandomOutfielder(club: Club, rng: () => number): Player {
  const outfield = club.squad.slice(1, 11);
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

export function createLiveMatch(fixture: Fixture, homeClub: Club, awayClub: Club): LiveMatchState {
  const homeRates = getTeamLineRatings(homeClub);
  const awayRates = getTeamLineRatings(awayClub);
  const homeMent = getMentalityModifiers(homeClub.mentality);
  const awayMent = getMentalityModifiers(awayClub.mentality);

  const midDiff = homeRates.midfield - awayRates.midfield;
  const rawPoss = Math.round(
    50 + midDiff * 0.8 + homeMent.possessionBonus - awayMent.possessionBonus + 2
  );
  const homePossession = Math.max(32, Math.min(68, rawPoss));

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
  };
}

export function stepLiveMatchMinute(
  state: LiveMatchState,
  homeClub: Club,
  awayClub: Club,
  rng: () => number = Math.random
): LiveMatchState {
  if (state.finished || state.minute >= 90) {
    return { ...state, finished: true };
  }

  const nextMinute = state.minute + 1;
  const homeRates = getTeamLineRatings(homeClub);
  const awayRates = getTeamLineRatings(awayClub);
  const homeMent = getMentalityModifiers(homeClub.mentality);
  const awayMent = getMentalityModifiers(awayClub.mentality);

  // Home advantage ~ +2.2 OVR
  const homeAttackEdge = (homeRates.attack + 2.2 - awayRates.defense) * 0.015;
  const awayAttackEdge = (awayRates.attack - (homeRates.defense + 1.8)) * 0.015;

  const homeChanceProb = Math.max(
    0.055,
    Math.min(0.24, (0.125 + homeAttackEdge) * homeMent.attackFactor / awayMent.defenseFactor)
  );
  const awayChanceProb = Math.max(
    0.045,
    Math.min(0.22, (0.11 + awayAttackEdge) * awayMent.attackFactor / homeMent.defenseFactor)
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

  // Evaluate home chance
  if (rng() < homeChanceProb) {
    homeShots++;
    const xGShot = 0.06 + rng() * 0.16;
    homeXG = Number((homeXG + xGShot).toFixed(2));
    const goalThreshold = Math.max(0.06, Math.min(0.24, 0.11 + homeAttackEdge * 0.65));
    const roll = rng();
    const { scorer, assister } = pickWeightedScorer(homeClub, rng);

    if (roll < goalThreshold) {
      homeGoals++;
      homeOnTarget++;
      goalScorerIds.push({
        teamId: homeClub.id,
        playerId: scorer.id,
        assistId: assister?.id,
      });
      events.push(
        makeEvent(
          {
            minute: nextMinute,
            type: 'goal',
            teamId: homeClub.id,
            playerId: scorer.id,
            playerName: scorer.name,
            assistName: assister?.name,
            scoreHome: homeGoals,
            scoreAway: awayGoals,
            situationTag: computeGoalSituationTag(nextMinute, true, homeGoals, awayGoals),
            variant: pickVariantAvoidingRepeat(events, 'goal', rng),
          },
          homeClub,
          awayClub
        )
      );
    } else if (roll < goalThreshold + 0.34) {
      homeOnTarget++;
      const gk = awayClub.squad[0];
      events.push(
        makeEvent(
          {
            minute: nextMinute,
            type: 'save',
            teamId: homeClub.id,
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
              teamId: homeClub.id,
              playerName: scorer.name,
              variant: pickVariantAvoidingRepeat(events, 'corner', rng),
            },
            homeClub,
            awayClub
          )
        );
      }
    } else if (roll < goalThreshold + 0.42) {
      events.push(
        makeEvent(
          {
            minute: nextMinute,
            type: 'woodwork',
            teamId: homeClub.id,
            playerName: scorer.name,
            variant: pickVariantAvoidingRepeat(events, 'woodwork', rng),
          },
          homeClub,
          awayClub
        )
      );
    } else if (rng() < 0.28) {
      events.push(
        makeEvent(
          {
            minute: nextMinute,
            type: 'miss',
            teamId: homeClub.id,
            playerName: scorer.name,
            variant: pickVariantAvoidingRepeat(events, 'miss', rng),
          },
          homeClub,
          awayClub
        )
      );
    }
  }

  // Evaluate away chance
  if (rng() < awayChanceProb) {
    awayShots++;
    const xGShot = 0.05 + rng() * 0.15;
    awayXG = Number((awayXG + xGShot).toFixed(2));
    const goalThreshold = Math.max(0.05, Math.min(0.22, 0.105 + awayAttackEdge * 0.65));
    const roll = rng();
    const { scorer, assister } = pickWeightedScorer(awayClub, rng);

    if (roll < goalThreshold) {
      awayGoals++;
      awayOnTarget++;
      goalScorerIds.push({
        teamId: awayClub.id,
        playerId: scorer.id,
        assistId: assister?.id,
      });
      events.push(
        makeEvent(
          {
            minute: nextMinute,
            type: 'goal',
            teamId: awayClub.id,
            playerId: scorer.id,
            playerName: scorer.name,
            assistName: assister?.name,
            scoreHome: homeGoals,
            scoreAway: awayGoals,
            situationTag: computeGoalSituationTag(nextMinute, false, homeGoals, awayGoals),
            variant: pickVariantAvoidingRepeat(events, 'goal', rng),
          },
          homeClub,
          awayClub
        )
      );
    } else if (roll < goalThreshold + 0.34) {
      awayOnTarget++;
      const gk = homeClub.squad[0];
      events.push(
        makeEvent(
          {
            minute: nextMinute,
            type: 'save',
            teamId: awayClub.id,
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
              teamId: awayClub.id,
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
            teamId: awayClub.id,
            playerName: scorer.name,
            variant: pickVariantAvoidingRepeat(events, 'woodwork', rng),
          },
          homeClub,
          awayClub
        )
      );
    } else if (rng() < 0.25) {
      events.push(
        makeEvent(
          {
            minute: nextMinute,
            type: 'miss',
            teamId: awayClub.id,
            playerName: scorer.name,
            variant: pickVariantAvoidingRepeat(events, 'miss', rng),
          },
          homeClub,
          awayClub
        )
      );
    }
  }

  // Occasional penalty kick drama
  if (rng() < 0.008 && nextMinute > 12 && nextMinute < 87) {
    const forHome = rng() < 0.54;
    const atkClub = forHome ? homeClub : awayClub;
    const defClub = forHome ? awayClub : homeClub;
    const { scorer } = pickWeightedScorer(atkClub, rng);
    events.push(
      makeEvent(
        {
          minute: nextMinute,
          type: 'penalty',
          teamId: atkClub.id,
          playerId: scorer.id,
          playerName: scorer.name,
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
      if (rng() < 0.78) {
        homeGoals++;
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
    } else {
      awayShots++;
      awayOnTarget++;
      awayXG = Number((awayXG + 0.76).toFixed(2));
      if (rng() < 0.78) {
        awayGoals++;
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
    const player = pickRandomOutfielder(club, rng);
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
    if (subIn && subOut) {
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

  // Occasional yellow card
  if (rng() < 0.022 && nextMinute > 8 && nextMinute < 88) {
    const bookedHome = rng() < 0.48;
    const club = bookedHome ? homeClub : awayClub;
    const player = pickRandomOutfielder(club, rng);
    yellowCardIds.push(player.id);
    events.push(
      makeEvent(
        {
          minute: nextMinute,
          type: 'yellow',
          teamId: club.id,
          playerId: player.id,
          playerName: player.name,
          variant: pickVariantAvoidingRepeat(events, 'yellow', rng),
        },
        homeClub,
        awayClub
      )
    );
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

  return {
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
    events,
    goalScorerIds,
    yellowCardIds,
  };
}

export function simulateRemainingMatch(
  state: LiveMatchState,
  homeClub: Club,
  awayClub: Club,
  rng: () => number = Math.random
): LiveMatchState {
  let current = state;
  while (!current.finished && current.minute < 90) {
    current = stepLiveMatchMinute(current, homeClub, awayClub, rng);
  }
  return current;
}

export function simulateFullFixture(
  fixture: Fixture,
  homeClub: Club,
  awayClub: Club,
  rng: () => number = Math.random
): LiveMatchState {
  const initial = createLiveMatch(fixture, homeClub, awayClub);
  return simulateRemainingMatch(initial, homeClub, awayClub, rng);
}
