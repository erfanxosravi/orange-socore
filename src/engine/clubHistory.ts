import { getClubHistoricalMeta } from './teamProfiles';
import type {
  Club,
  ClubAllTimeStatEntry,
  ClubHistoryRecord,
  Fixture,
  HallOfFameEntry,
  HistoricalManagerEntry,
  Player,
  StandingsRow,
} from './types';

function seedHistoricalManagers(club: Club, meta: ReturnType<typeof getClubHistoricalMeta>): HistoricalManagerEntry[] {
  const list: HistoricalManagerEntry[] = [];
  if (meta.leagueTitles >= 15) {
    list.push({
      name: 'Historic Dynasty Boss',
      era: `${meta.founded + 55}–${meta.founded + 72}`,
      trophies: Math.max(3, Math.round(meta.leagueTitles * 0.35)),
      highlight: `Forged the golden identity of ${club.shortName}`,
    });
  }
  list.push({
    name: meta.manager,
    era: 'Modern Era',
    trophies: Math.max(0, Math.min(8, Math.floor((meta.leagueTitles + meta.domesticCups) * 0.12))),
    highlight: meta.achievements[0] ?? `Led ${club.name} in top-flight competition`,
  });
  return list;
}

function seedAllTimeStats(
  club: Club,
  hallOfFameEntries: HallOfFameEntry[]
): ClubAllTimeStatEntry[] {
  const map = new Map<string, ClubAllTimeStatEntry>();

  for (const hof of hallOfFameEntries) {
    map.set(hof.playerName.toLowerCase(), {
      playerName: hof.playerName,
      position: hof.position,
      appearances: hof.appearances,
      goals: hof.goals,
      assists: hof.assists,
      era: hof.era,
      active: false,
    });
  }

  // Include current long-serving / star players so live career stats accumulate onto the club leaderboard
  for (const p of club.squad) {
    const key = p.name.toLowerCase();
    const existing = map.get(key);
    const baseApps = p.careerAppearances ?? Math.max(10, Math.round(p.monthsAtClub * 2.4));
    const baseGoals = p.careerGoals ?? Math.round(baseApps * (p.position === 'FWD' ? 0.36 : p.position === 'MID' ? 0.14 : 0.03));
    const baseAssists = p.careerAssists ?? Math.round(baseApps * (p.position === 'MID' ? 0.2 : p.position === 'FWD' ? 0.16 : 0.05));
    if (existing) {
      map.set(key, {
        ...existing,
        appearances: Math.max(existing.appearances, baseApps),
        goals: Math.max(existing.goals, baseGoals),
        assists: Math.max(existing.assists, baseAssists),
        active: true,
      });
    } else if (p.monthsAtClub >= 24 || p.rating >= 80) {
      map.set(key, {
        playerName: p.name,
        position: p.position,
        appearances: baseApps,
        goals: baseGoals,
        assists: baseAssists,
        era: 'Current Squad',
        active: true,
      });
    }
  }

  return Array.from(map.values()).slice(0, 30);
}

export function createInitialClubHistory(
  club: Club,
  hallOfFameEntries: HallOfFameEntry[]
): ClubHistoryRecord {
  const meta = getClubHistoricalMeta(club);
  const domesticTitles = meta.leagueTitles + meta.domesticCups;
  const internationalTitles = meta.continentalTitles;

  return {
    domesticTitles,
    internationalTitles,
    seasonArchive: [],
    allTimeStats: seedAllTimeStats(club, hallOfFameEntries),
    managers: seedHistoricalManagers(club, meta),
    records: {
      biggestWin: {
        opponentName: 'League Rival',
        score: club.baseOvr >= 82 ? '5-0' : '4-0',
        margin: club.baseOvr >= 82 ? 5 : 4,
        season: 0,
      },
      longestWinStreak: club.baseOvr >= 82 ? 8 : 5,
      longestUnbeatenRun: club.baseOvr >= 82 ? 14 : 9,
      currentWinStreak: 0,
      currentUnbeatenRun: 0,
    },
  };
}

export function buildInitialClubHistories(
  clubs: Record<string, Club>,
  hallOfFame: Record<string, HallOfFameEntry[]>
): Record<string, ClubHistoryRecord> {
  const histories: Record<string, ClubHistoryRecord> = {};
  for (const club of Object.values(clubs)) {
    histories[club.id] = createInitialClubHistory(club, hallOfFame[club.id] ?? []);
  }
  return histories;
}

/**
 * Updates club records (biggest win, win/unbeaten streaks) and all-time player leaderboards
 * after a matchday completes. Preserves former players even after transfer/retirement.
 */
export function updateClubHistoriesAfterMatchday(
  histories: Record<string, ClubHistoryRecord>,
  clubs: Record<string, Club>,
  completedFixtures: Fixture[],
  season: number
): Record<string, ClubHistoryRecord> {
  const next: Record<string, ClubHistoryRecord> = { ...histories };

  for (const fx of completedFixtures) {
    if (!fx.played) continue;
    const sides: Array<{
      clubId: string;
      oppId: string;
      gf: number;
      ga: number;
    }> = [
      { clubId: fx.homeClubId, oppId: fx.awayClubId, gf: fx.homeGoals, ga: fx.awayGoals },
      { clubId: fx.awayClubId, oppId: fx.homeClubId, gf: fx.awayGoals, ga: fx.homeGoals },
    ];

    for (const side of sides) {
      const club = clubs[side.clubId];
      const opp = clubs[side.oppId];
      if (!club) continue;
      const base = next[side.clubId] ?? createInitialClubHistory(club, []);
      const rec = { ...base.records };

      if (side.gf > side.ga) {
        rec.currentWinStreak += 1;
        rec.currentUnbeatenRun += 1;
        if (rec.currentWinStreak > rec.longestWinStreak) {
          rec.longestWinStreak = rec.currentWinStreak;
        }
        if (rec.currentUnbeatenRun > rec.longestUnbeatenRun) {
          rec.longestUnbeatenRun = rec.currentUnbeatenRun;
        }
        const margin = side.gf - side.ga;
        if (margin > rec.biggestWin.margin || (margin === rec.biggestWin.margin && rec.biggestWin.season === 0)) {
          rec.biggestWin = {
            opponentName: opp?.name ?? side.oppId,
            score: `${side.gf}-${side.ga}`,
            margin,
            season,
          };
        }
      } else if (side.gf === side.ga) {
        rec.currentWinStreak = 0;
        rec.currentUnbeatenRun += 1;
        if (rec.currentUnbeatenRun > rec.longestUnbeatenRun) {
          rec.longestUnbeatenRun = rec.currentUnbeatenRun;
        }
      } else {
        rec.currentWinStreak = 0;
        rec.currentUnbeatenRun = 0;
      }

      // Sync starter appearances, goals & assists from this fixture into all-time stats
      const statsMap = new Map<string, ClubAllTimeStatEntry>();
      for (const entry of base.allTimeStats) {
        statsMap.set(entry.playerName.toLowerCase(), { ...entry });
      }

      const activeNames = new Set(club.squad.map((p) => p.name.toLowerCase()));
      for (const [k, v] of statsMap.entries()) {
        if (v.active && !activeNames.has(k)) {
          v.active = false;
        }
      }

      const starterSet = club.squad.slice(0, 11);
      const goalCounts = new Map<string, number>();
      const assistCounts = new Map<string, number>();
      for (const ev of fx.events) {
        if (ev.type === 'goal' && ev.teamId === club.id) {
          if (ev.playerName) {
            goalCounts.set(ev.playerName, (goalCounts.get(ev.playerName) ?? 0) + 1);
          }
          if (ev.assistName) {
            assistCounts.set(ev.assistName, (assistCounts.get(ev.assistName) ?? 0) + 1);
          }
        }
      }

      const ensurePlayerStat = (p: Player, appInc: number) => {
        const key = p.name.toLowerCase();
        const existing = statsMap.get(key);
        const gInc = goalCounts.get(p.name) ?? 0;
        const aInc = assistCounts.get(p.name) ?? 0;
        if (existing) {
          existing.appearances += appInc;
          existing.goals += gInc;
          existing.assists += aInc;
          existing.active = true;
        } else if (appInc > 0 || gInc > 0 || aInc > 0) {
          statsMap.set(key, {
            playerName: p.name,
            position: p.position,
            appearances: Math.max(appInc, p.appearances),
            goals: Math.max(gInc, p.goals),
            assists: Math.max(aInc, p.assists),
            era: `S${season}–Present`,
            active: true,
          });
        }
      };

      for (const starter of starterSet) {
        ensurePlayerStat(starter, 1);
      }

      // Keep top 28 entries spanning scorers, assisters, and appearances so history never bloats
      const allEntries = Array.from(statsMap.values());
      const topIds = new Set<string>();
      const keepTop = (list: ClubAllTimeStatEntry[], n: number) => {
        for (const item of list.slice(0, n)) {
          topIds.add(item.playerName.toLowerCase());
        }
      };
      keepTop([...allEntries].sort((a, b) => b.goals - a.goals), 10);
      keepTop([...allEntries].sort((a, b) => b.assists - a.assists), 10);
      keepTop([...allEntries].sort((a, b) => b.appearances - a.appearances), 10);

      next[side.clubId] = {
        ...base,
        records: rec,
        allTimeStats: allEntries.filter((e) => topIds.has(e.playerName.toLowerCase())),
      };
    }
  }

  return next;
}

/**
 * Records final season standings, league title additions, and manager honors into every club's history.
 */
export function recordSeasonEndClubHistories(
  histories: Record<string, ClubHistoryRecord>,
  clubs: Record<string, Club>,
  standings: StandingsRow[],
  season: number,
  userClubId: string
): Record<string, ClubHistoryRecord> {
  const next: Record<string, ClubHistoryRecord> = { ...histories };

  for (const row of standings) {
    const club = clubs[row.clubId];
    if (!club) continue;
    const base = next[row.clubId] ?? createInitialClubHistory(club, []);
    const wonLeague = row.rank === 1;

    const alreadyArchived = base.seasonArchive.some((s) => s.season === season);
    const nextArchive = alreadyArchived
      ? base.seasonArchive
      : [
          {
            season,
            rank: row.rank,
            points: row.points,
            won: row.won,
            drawn: row.drawn,
            lost: row.lost,
            gf: row.gf,
            ga: row.ga,
            trophyWon: wonLeague,
          },
          ...base.seasonArchive,
        ];

    let nextManagers = [...base.managers];
    if (row.clubId === userClubId) {
      const userMgrIdx = nextManagers.findIndex((m) => m.name === 'You (Head Coach)');
      if (userMgrIdx >= 0) {
        const cur = nextManagers[userMgrIdx];
        nextManagers[userMgrIdx] = {
          ...cur,
          era: `S1–S${season}`,
          trophies: cur.trophies + (wonLeague ? 1 : 0),
          highlight: wonLeague
            ? `League Champions in Season ${season} (${row.points} pts)`
            : `Season ${season}: #${row.rank} finish (${row.points} pts)`,
        };
      } else {
        nextManagers = [
          {
            name: 'You (Head Coach)',
            era: `S1–S${season}`,
            trophies: wonLeague ? 1 : 0,
            highlight: wonLeague
              ? `League Champions in Season ${season} (${row.points} pts)`
              : `Season ${season}: #${row.rank} finish (${row.points} pts)`,
          },
          ...nextManagers,
        ];
      }
    } else if (wonLeague && nextManagers.length > 0) {
      nextManagers[0] = {
        ...nextManagers[0],
        trophies: nextManagers[0].trophies + 1,
        highlight: `League Champions in Season ${season}`,
      };
    }

    next[row.clubId] = {
      ...base,
      domesticTitles: base.domesticTitles + (wonLeague ? 1 : 0),
      seasonArchive: nextArchive,
      managers: nextManagers,
    };
  }

  return next;
}
