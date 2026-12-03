import type { Club, Fixture } from './types';

/**
 * Generates a full double round-robin schedule using the Berger circle method.
 * For 10 clubs: 9 first-half rounds + 9 mirrored second-half rounds = 18 matchdays, 5 matches/day = 90 fixtures.
 */
export function generateDoubleRoundRobin(clubs: Club[]): Fixture[] {
  const clubIds = clubs.map((c) => c.id);
  const n = clubIds.length;
  if (n < 2 || n % 2 !== 0) {
    throw new Error('League must have an even number of clubs >= 2');
  }

  const halfRounds = n - 1;
  const matchesPerRound = n / 2;
  const fixtures: Fixture[] = [];

  const rotating = clubIds.slice(1);
  const fixed = clubIds[0];

  const firstHalf: { matchday: number; home: string; away: string }[] = [];

  for (let round = 0; round < halfRounds; round++) {
    const roundClubs = [fixed, ...rotating];
    const matchday = round + 1;

    for (let m = 0; m < matchesPerRound; m++) {
      const t1 = roundClubs[m];
      const t2 = roundClubs[n - 1 - m];

      // Alternate home/away for fixed team and pair parity to avoid long streaks
      const swapHome = m === 0 ? round % 2 === 1 : (round + m) % 2 === 1;
      const home = swapHome ? t2 : t1;
      const away = swapHome ? t1 : t2;

      firstHalf.push({ matchday, home, away });
      fixtures.push({
        id: `md${matchday}-${home}-vs-${away}`,
        matchday,
        homeClubId: home,
        awayClubId: away,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        homeShots: 0,
        awayShots: 0,
        homeOnTarget: 0,
        awayOnTarget: 0,
        homePossession: 50,
        events: [],
      });
    }

    // Rotate clockwise
    const last = rotating.pop()!;
    rotating.unshift(last);
  }

  // Second half: reverse home and away
  for (const leg of firstHalf) {
    const matchday = leg.matchday + halfRounds;
    fixtures.push({
      id: `md${matchday}-${leg.away}-vs-${leg.home}`,
      matchday,
      homeClubId: leg.away,
      awayClubId: leg.home,
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      homeShots: 0,
      awayShots: 0,
      homeOnTarget: 0,
      awayOnTarget: 0,
      homePossession: 50,
      events: [],
    });
  }

  return fixtures;
}
