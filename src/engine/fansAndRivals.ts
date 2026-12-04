import type {
  Club,
  FanMood,
  FanReactionEntry,
  FanState,
  RivalryRecord,
  StandingsRow,
} from './types';

function computeFanMood(satisfaction: number, protestActive: boolean): FanMood {
  if (protestActive || satisfaction < 28) return 'protesting';
  if (satisfaction >= 84) return 'ecstatic';
  if (satisfaction >= 66) return 'happy';
  if (satisfaction >= 45) return 'content';
  return 'restless';
}

export function createInitialFanState(club: Club): FanState {
  const expectationTier: FanState['expectationTier'] =
    club.objective.targetMaxRank <= 1
      ? 'title'
      : club.objective.targetMaxRank <= 4
        ? 'europe'
        : club.objective.targetMaxRank <= 7
          ? 'midtable'
          : 'survival';

  const baseFans = Math.round(
    (120_000 + Math.max(0, club.baseOvr - 68) * 115_000) *
      (club.baseOvr >= 84 ? 3.2 : club.baseOvr >= 80 ? 1.8 : 1.0)
  );

  const satisfaction = 68;
  const loyalty = Math.min(92, Math.max(58, Math.round(62 + (club.baseOvr - 70) * 1.4)));

  return {
    satisfaction,
    loyalty,
    supporterBase: baseFans,
    expectationTier,
    mood: computeFanMood(satisfaction, false),
    protestActive: false,
    recentReactions: [
      {
        id: `fan-init-${club.id}`,
        season: 1,
        matchday: 0,
        delta: 0,
        reason: `Supporters rally behind ${club.shortName} for the new campaign.`,
        reasonFa: `هواداران با امیدواری پشت ${club.shortName} برای فصل جدید ایستاده‌اند.`,
      },
    ],
  };
}

export function buildInitialFanStates(clubs: Record<string, Club>): Record<string, FanState> {
  const out: Record<string, FanState> = {};
  for (const club of Object.values(clubs)) {
    out[club.id] = createInitialFanState(club);
  }
  return out;
}

export function applyFanActionReaction(
  fan: FanState,
  delta: number,
  reason: string,
  reasonFa: string,
  season: number,
  matchday: number
): FanState {
  const nextSat = Math.max(5, Math.min(100, Math.round(fan.satisfaction + delta)));
  const protestActive = nextSat < 28 || (fan.protestActive && nextSat < 38);
  const loyaltyDelta = delta >= 8 ? 2 : delta <= -8 ? -2 : delta > 0 ? 1 : delta < -4 ? -1 : 0;
  const nextLoyalty = Math.max(25, Math.min(100, fan.loyalty + loyaltyDelta));
  const supporterGrowth =
    delta >= 5
      ? Math.round(fan.supporterBase * 0.015)
      : delta <= -6
        ? -Math.round(fan.supporterBase * 0.008)
        : 0;

  const entry: FanReactionEntry = {
    id: `fan-${season}-${matchday}-${Math.random().toString(36).slice(2, 6)}`,
    season,
    matchday,
    delta,
    reason,
    reasonFa,
  };

  return {
    ...fan,
    satisfaction: nextSat,
    loyalty: nextLoyalty,
    supporterBase: Math.max(50_000, fan.supporterBase + supporterGrowth),
    protestActive,
    mood: computeFanMood(nextSat, protestActive),
    recentReactions: [entry, ...fan.recentReactions].slice(0, 12),
  };
}

export function updateFanStateAfterMatch(
  fan: FanState,
  club: Club,
  currentRank: number,
  outcome: 'W' | 'D' | 'L',
  goalDiff: number,
  isDerby: boolean,
  opponentShort: string,
  season: number,
  matchday: number
): FanState {
  let delta = 0;
  let reason = '';
  let reasonFa = '';

  const highExpectations = fan.expectationTier === 'title' || fan.expectationTier === 'europe';

  if (outcome === 'W') {
    delta = isDerby ? 10 : goalDiff >= 3 ? 6 : 4;
    reason = isDerby
      ? `Derby victory over ${opponentShort} sends the stands into raptures!`
      : goalDiff >= 3
        ? `Dominant win over ${opponentShort} thrills the faithful.`
        : `Three points against ${opponentShort} lift the mood.`;
    reasonFa = isDerby
      ? `پیروزی در دربی مقابل ${opponentShort} ورزشگاه را منفجر کرد!`
      : goalDiff >= 3
        ? `برد قاطع مقابل ${opponentShort} هواداران را به وجد آورد.`
        : `کسب ۳ امتیاز مقابل ${opponentShort} رضایت هواداران را بالا برد.`;
  } else if (outcome === 'D') {
    delta = isDerby ? 1 : highExpectations ? -2 : 1;
    reason = isDerby
      ? `Hard-fought derby draw against ${opponentShort}.`
      : highExpectations
        ? `Fans expected a victory rather than a draw vs ${opponentShort}.`
        : `Respectable point earned against ${opponentShort}.`;
    reasonFa = isDerby
      ? `تساوی پرتنش دربی برابر ${opponentShort}.`
      : highExpectations
        ? `هواداران برابر ${opponentShort} انتظار برد داشتند نه تساوی.`
        : `امتیاز ارزشمند برابر ${opponentShort}.`;
  } else {
    delta = isDerby ? -11 : goalDiff <= -3 ? -8 : highExpectations ? -6 : -4;
    reason = isDerby
      ? `Bitter derby defeat to ${opponentShort} sparks anger in the stands.`
      : goalDiff <= -3
        ? `Heavy loss to ${opponentShort} triggers boos at full time.`
        : `Defeat against ${opponentShort} dampens supporter optimism.`;
    reasonFa = isDerby
      ? `شکست تلخ در دربی برابر ${opponentShort} خشم سکوها را برانگیخت.`
      : goalDiff <= -3
        ? `شکست سنگین برابر ${opponentShort} با سوت‌های اعتراضی همراه شد.`
        : `باخت برابر ${opponentShort} امیدواری هواداران را کم کرد.`;
  }

  // Table expectation pressure
  if (matchday >= 5 && currentRank > club.objective.targetMaxRank + 2) {
    delta -= 2;
  } else if (matchday >= 5 && currentRank <= club.objective.targetMaxRank) {
    delta += 1;
  }

  return applyFanActionReaction(fan, delta, reason, reasonFa, season, matchday);
}

/**
 * Attendance multiplier applied to matchday ticket forecasts (0.68..1.16).
 * Protests sharply reduce gate fill; ecstatic fans pack the stadium.
 */
export function getFanAttendanceMultiplier(fan?: FanState): number {
  if (!fan) return 1.0;
  if (fan.protestActive) return 0.72;
  if (fan.satisfaction >= 85) return 1.14;
  if (fan.satisfaction >= 70) return 1.05;
  if (fan.satisfaction >= 50) return 0.97;
  return 0.85;
}

// ---------- SYSTEM 4: RIVALRY & DERBY SYSTEM ----------

interface HistoricalRivalrySeed {
  clubAId: string;
  clubBId: string;
  name: string;
  nameFa: string;
  intensity: number;
  clubAWins: number;
  clubBWins: number;
  draws: number;
}

const HISTORICAL_RIVALRIES: HistoricalRivalrySeed[] = [
  // Premier League
  { clubAId: 'mci', clubBId: 'mun', name: 'Manchester Derby', nameFa: 'دربی منچستر', intensity: 95, clubAWins: 61, clubBWins: 79, draws: 53 },
  { clubAId: 'ars', clubBId: 'tot', name: 'North London Derby', nameFa: 'دربی شمال لندن', intensity: 96, clubAWins: 86, clubBWins: 61, draws: 51 },
  { clubAId: 'liv', clubBId: 'mun', name: 'North-West Derby', nameFa: 'دربی شمال‌غرب انگلیس', intensity: 94, clubAWins: 72, clubBWins: 83, draws: 59 },
  { clubAId: 'ars', clubBId: 'che', name: 'London Big Clash', nameFa: 'دربی بزرگ لندن', intensity: 82, clubAWins: 83, clubBWins: 66, draws: 60 },
  { clubAId: 'che', clubBId: 'tot', name: 'West vs North London', nameFa: 'نبرد لندن', intensity: 84, clubAWins: 80, clubBWins: 55, draws: 43 },
  { clubAId: 'liv', clubBId: 'mci', name: 'Modern Title Rivalry', nameFa: 'رقابت مدرن قهرمانی', intensity: 88, clubAWins: 91, clubBWins: 52, draws: 54 },
  { clubAId: 'liv', clubBId: 'nfo', name: 'Historic European Cup Rivals', nameFa: 'رقابت تاریخی قهرمانان اروپا', intensity: 80, clubAWins: 60, clubBWins: 32, draws: 30 },

  // La Liga
  { clubAId: 'rma', clubBId: 'fcb', name: 'El Clásico', nameFa: 'ال‌کلاسیکو', intensity: 100, clubAWins: 105, clubBWins: 100, draws: 52 },
  { clubAId: 'rma', clubBId: 'atm', name: 'El Derbi Madrileño', nameFa: 'دربی مادرید', intensity: 94, clubAWins: 116, clubBWins: 59, draws: 62 },
  { clubAId: 'bet', clubBId: 'sev', name: 'El Gran Derbi', nameFa: 'دربی سویل', intensity: 95, clubAWins: 40, clubBWins: 65, draws: 35 },
  { clubAId: 'ath', clubBId: 'rso', name: 'Basque Derby', nameFa: 'دربی باسک', intensity: 90, clubAWins: 75, clubBWins: 58, draws: 44 },
  { clubAId: 'vil', clubBId: 'val', name: 'Derbi de la Comunitat', nameFa: 'دربی والنسیا', intensity: 78, clubAWins: 23, clubBWins: 24, draws: 14 },

  // Bundesliga
  { clubAId: 'fcbm', clubBId: 'bvb', name: 'Der Klassiker', nameFa: 'در کلاسیکر', intensity: 96, clubAWins: 67, clubBWins: 33, draws: 35 },
  { clubAId: 'fcbm', clubBId: 'b04', name: 'Bundesliga Title Clash', nameFa: 'نبرد صدر بوندس‌لیگا', intensity: 85, clubAWins: 59, clubBWins: 21, draws: 20 },
  { clubAId: 'bvb', clubBId: 'bmg', name: 'Borussen Derby', nameFa: 'دربی بروسیا', intensity: 82, clubAWins: 54, clubBWins: 33, draws: 29 },
  { clubAId: 'vfb', clubBId: 'scf', name: 'Baden-Württemberg Derby', nameFa: 'دربی بادن-وورتمبرگ', intensity: 80, clubAWins: 28, clubBWins: 17, draws: 11 },
  { clubAId: 'sge', clubBId: 'm05', name: 'Rhein-Main Derby', nameFa: 'دربی راین-ماین', intensity: 84, clubAWins: 16, clubBWins: 13, draws: 11 },
  { clubAId: 'vfb', clubBId: 'tsg', name: 'Baden-Schwaben Clash', nameFa: 'نبرد بادن و شوابن', intensity: 76, clubAWins: 14, clubBWins: 10, draws: 8 },

  // Ligue 1
  { clubAId: 'psg', clubBId: 'om', name: 'Le Classique', nameFa: 'لو کلاسیک', intensity: 97, clubAWins: 51, clubBWins: 34, draws: 23 },
  { clubAId: 'ol', clubBId: 'om', name: 'Choc des Olympiques', nameFa: 'نبرد المپیک‌ها', intensity: 88, clubAWins: 42, clubBWins: 39, draws: 41 },
  { clubAId: 'losc', clubBId: 'rcl', name: 'Derby du Nord', nameFa: 'دربی شمال فرانسه', intensity: 92, clubAWins: 46, clubBWins: 37, draws: 35 },
  { clubAId: 'asm', clubBId: 'ogcn', name: 'Derby de la Côte d’Azur', nameFa: 'دربی کوت دازور', intensity: 86, clubAWins: 50, clubBWins: 35, draws: 31 },
  { clubAId: 'srfc', clubBId: 'sb29', name: 'Derby Breton', nameFa: 'دربی برتانی', intensity: 76, clubAWins: 16, clubBWins: 8, draws: 10 },

  // Liga Portugal
  { clubAId: 'slb', clubBId: 'fcp', name: 'O Clássico', nameFa: 'او کلاسیکو پرتغال', intensity: 98, clubAWins: 91, clubBWins: 102, draws: 62 },
  { clubAId: 'slb', clubBId: 'scp', name: 'Derby de Lisboa', nameFa: 'دربی لیسبون', intensity: 97, clubAWins: 139, clubBWins: 115, draws: 68 },
  { clubAId: 'fcp', clubBId: 'scp', name: 'Clássico dos Dragões e Leões', nameFa: 'نبرد پورتو و اسپورتینگ', intensity: 92, clubAWins: 94, clubBWins: 84, draws: 72 },
  { clubAId: 'scb', clubBId: 'vsc', name: 'Derby do Minho', nameFa: 'دربی مینیو', intensity: 90, clubAWins: 64, clubBWins: 55, draws: 38 },

  // Süper Lig
  { clubAId: 'gs', clubBId: 'fb', name: 'Intercontinental Derby', nameFa: 'دربی بین‌قاره‌ای استانبول', intensity: 100, clubAWins: 129, clubBWins: 149, draws: 123 },
  { clubAId: 'gs', clubBId: 'bjk', name: 'Istanbul Derby', nameFa: 'دربی استانبول', intensity: 95, clubAWins: 128, clubBWins: 115, draws: 114 },
  { clubAId: 'fb', clubBId: 'bjk', name: 'Bosphorus Derby', nameFa: 'دربی بسفر', intensity: 95, clubAWins: 135, clubBWins: 128, draws: 97 },
  { clubAId: 'ts', clubBId: 'fb', name: 'Black Sea vs Istanbul', nameFa: 'نبرد ترابزون و فنرباغچه', intensity: 88, clubAWins: 44, clubBWins: 53, draws: 39 },
  { clubAId: 'ts', clubBId: 'riz', name: 'Black Sea Derby', nameFa: 'دربی دریای سیاه', intensity: 80, clubAWins: 30, clubBWins: 9, draws: 9 },

  // Persian Gulf Pro League
  { clubAId: 'prs', clubBId: 'est', name: 'Tehran Derby (Sorkhabi)', nameFa: 'دربی سرخابی پایتخت', intensity: 100, clubAWins: 29, clubBWins: 26, draws: 49 },
  { clubAId: 'prs', clubBId: 'sep', name: 'El Clásico of Iran', nameFa: 'ال‌کلاسیکو فوتبال ایران', intensity: 93, clubAWins: 28, clubBWins: 25, draws: 30 },
  { clubAId: 'sep', clubBId: 'zob', name: 'Isfahan Derby', nameFa: 'دربی اصفهان', intensity: 89, clubAWins: 32, clubBWins: 21, draws: 24 },
  { clubAId: 'tra', clubBId: 'prs', name: 'Tabriz vs Tehran', nameFa: 'نبرد بزرگ تراکتور و پرسپولیس', intensity: 91, clubAWins: 16, clubBWins: 22, draws: 14 },
  { clubAId: 'tra', clubBId: 'est', name: 'Red vs Blue Clash', nameFa: 'تقابل تراکتور و استقلال', intensity: 88, clubAWins: 18, clubBWins: 20, draws: 15 },

  // Major League Soccer
  { clubAId: 'lafc', clubBId: 'lag', name: 'El Tráfico (LA Derby)', nameFa: 'ال‌ترافیکو (دربی لس‌آنجلس)', intensity: 96, clubAWins: 10, clubBWins: 11, draws: 5 },
  { clubAId: 'sea', clubBId: 'por', name: 'Cascadia Cup', nameFa: 'دربی کاسکیدیا', intensity: 94, clubAWins: 21, clubBWins: 20, draws: 11 },
  { clubAId: 'clb', clubBId: 'cin', name: 'Hell Is Real Derby', nameFa: 'دربی اوهایو', intensity: 92, clubAWins: 10, clubBWins: 5, draws: 4 },
  { clubAId: 'mia', clubBId: 'clb', name: 'Eastern Contenders', nameFa: 'نبرد مدعیان شرق MLS', intensity: 85, clubAWins: 4, clubBWins: 4, draws: 2 },
  { clubAId: 'mia', clubBId: 'atl', name: 'Southern Showcase', nameFa: 'رقابت جنوب شرق آمریکا', intensity: 83, clubAWins: 6, clubBWins: 5, draws: 4 },
];

export function buildInitialRivalries(clubs: Record<string, Club>): RivalryRecord[] {
  const records: RivalryRecord[] = [];
  for (const seed of HISTORICAL_RIVALRIES) {
    if (!clubs[seed.clubAId] || !clubs[seed.clubBId]) continue;
    records.push({
      id: `riv-${seed.clubAId}-${seed.clubBId}`,
      clubAId: seed.clubAId,
      clubBId: seed.clubBId,
      name: seed.name,
      nameFa: seed.nameFa,
      intensity: seed.intensity,
      isHistorical: true,
      clubAWins: seed.clubAWins,
      clubBWins: seed.clubBWins,
      draws: seed.draws,
      clubAGoals: seed.clubAWins * 2 + seed.draws,
      clubBGoals: seed.clubBWins * 2 + seed.draws,
      recentMeetings: [],
    });
  }
  return records;
}

export function findRivalry(
  rivalries: RivalryRecord[] | undefined,
  clubAId: string,
  clubBId: string
): RivalryRecord | null {
  if (!rivalries) return null;
  return (
    rivalries.find(
      (r) =>
        (r.clubAId === clubAId && r.clubBId === clubBId) ||
        (r.clubAId === clubBId && r.clubBId === clubAId)
    ) ?? null
  );
}

export function getClubRivalries(
  rivalries: RivalryRecord[] | undefined,
  clubId: string
): RivalryRecord[] {
  if (!rivalries) return [];
  return rivalries
    .filter((r) => r.clubAId === clubId || r.clubBId === clubId)
    .sort((a, b) => b.intensity - a.intensity);
}

/**
 * Updates H2H records & intensity after a match, and dynamically sparks emergent rivalries
 * when two top-3 contenders or controversial high-tension opponents collide.
 */
export function updateRivalriesAfterMatch(
  rivalries: RivalryRecord[],
  homeClub: Club,
  awayClub: Club,
  homeGoals: number,
  awayGoals: number,
  standings: StandingsRow[],
  season: number,
  matchday: number,
  hadControversy: boolean
): RivalryRecord[] {
  const existing = findRivalry(rivalries, homeClub.id, awayClub.id);
  const meeting = {
    season,
    matchday,
    homeClubId: homeClub.id,
    awayClubId: awayClub.id,
    homeGoals,
    awayGoals,
    wasControversial: hadControversy,
  };

  if (existing) {
    return rivalries.map((r) => {
      if (r.id !== existing.id) return r;
      const homeIsA = r.clubAId === homeClub.id;
      const aGoals = homeIsA ? homeGoals : awayGoals;
      const bGoals = homeIsA ? awayGoals : homeGoals;
      const aWon = aGoals > bGoals;
      const bWon = bGoals > aGoals;
      const heatGain = hadControversy ? 4 : Math.abs(aGoals - bGoals) <= 1 ? 2 : 1;

      return {
        ...r,
        intensity: Math.min(100, r.intensity + heatGain),
        clubAWins: r.clubAWins + (aWon ? 1 : 0),
        clubBWins: r.clubBWins + (bWon ? 1 : 0),
        draws: r.draws + (!aWon && !bWon ? 1 : 0),
        clubAGoals: r.clubAGoals + aGoals,
        clubBGoals: r.clubBGoals + bGoals,
        recentMeetings: [meeting, ...r.recentMeetings].slice(0, 8),
      };
    });
  }

  // Emergent rivalry formation: both clubs in top 3 after matchday 6, or controversial high-scoring thriller
  const homeRank = standings.find((s) => s.clubId === homeClub.id)?.rank ?? 10;
  const awayRank = standings.find((s) => s.clubId === awayClub.id)?.rank ?? 10;
  const isTitleBattle = matchday >= 6 && homeRank <= 3 && awayRank <= 3;
  const isHeatedThriller = hadControversy && homeGoals + awayGoals >= 4;

  if (!isTitleBattle && !isHeatedThriller) {
    return rivalries;
  }

  const newRivalry: RivalryRecord = {
    id: `riv-emergent-${homeClub.id}-${awayClub.id}`,
    clubAId: homeClub.id,
    clubBId: awayClub.id,
    name: `${homeClub.shortName} vs ${awayClub.shortName} Rivalry`,
    nameFa: `رقابت تازه ${homeClub.shortName} و ${awayClub.shortName}`,
    intensity: isTitleBattle ? 68 : 60,
    isHistorical: false,
    clubAWins: homeGoals > awayGoals ? 1 : 0,
    clubBWins: awayGoals > homeGoals ? 1 : 0,
    draws: homeGoals === awayGoals ? 1 : 0,
    clubAGoals: homeGoals,
    clubBGoals: awayGoals,
    recentMeetings: [meeting],
  };

  return [...rivalries, newRivalry];
}
