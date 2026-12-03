import type {
  Fixture,
  LiveMatchState,
  RefereeMatchReport,
  RefereeProfile,
  RefereeStyle,
} from './types';

export const REFEREE_POOL: RefereeProfile[] = [
  {
    id: 'ref-oliver',
    name: 'Michael Oliver',
    nationality: 'ENG',
    style: 'balanced',
    strictness: 0.62,
    cardTendency: 0.58,
    penaltyThreshold: 0.58,
    varReliance: 0.72,
    consistency: 0.86,
    controversyRate: 0.07,
  },
  {
    id: 'ref-taylor',
    name: 'Anthony Taylor',
    nationality: 'ENG',
    style: 'physical',
    strictness: 0.48,
    cardTendency: 0.54,
    penaltyThreshold: 0.64,
    varReliance: 0.68,
    consistency: 0.76,
    controversyRate: 0.14,
  },
  {
    id: 'ref-lahoz',
    name: 'Mateu Soriano',
    nationality: 'ESP',
    style: 'card-happy',
    strictness: 0.86,
    cardTendency: 0.92,
    penaltyThreshold: 0.44,
    varReliance: 0.62,
    consistency: 0.66,
    controversyRate: 0.19,
  },
  {
    id: 'ref-manzano',
    name: 'Jesús Gil',
    nationality: 'ESP',
    style: 'strict',
    strictness: 0.82,
    cardTendency: 0.8,
    penaltyThreshold: 0.48,
    varReliance: 0.78,
    consistency: 0.74,
    controversyRate: 0.15,
  },
  {
    id: 'ref-zwayer',
    name: 'Felix Zwayer',
    nationality: 'GER',
    style: 'strict',
    strictness: 0.78,
    cardTendency: 0.74,
    penaltyThreshold: 0.52,
    varReliance: 0.84,
    consistency: 0.8,
    controversyRate: 0.11,
  },
  {
    id: 'ref-siebert',
    name: 'Daniel Siebert',
    nationality: 'GER',
    style: 'balanced',
    strictness: 0.6,
    cardTendency: 0.56,
    penaltyThreshold: 0.6,
    varReliance: 0.76,
    consistency: 0.84,
    controversyRate: 0.08,
  },
  {
    id: 'ref-turpin',
    name: 'Clément Turpin',
    nationality: 'FRA',
    style: 'balanced',
    strictness: 0.66,
    cardTendency: 0.6,
    penaltyThreshold: 0.55,
    varReliance: 0.82,
    consistency: 0.9,
    controversyRate: 0.05,
  },
  {
    id: 'ref-letexier',
    name: 'François Letexier',
    nationality: 'FRA',
    style: 'strict',
    strictness: 0.76,
    cardTendency: 0.72,
    penaltyThreshold: 0.5,
    varReliance: 0.85,
    consistency: 0.86,
    controversyRate: 0.07,
  },
  {
    id: 'ref-marciniak',
    name: 'Szymon Marciniak',
    nationality: 'POL',
    style: 'physical',
    strictness: 0.55,
    cardTendency: 0.5,
    penaltyThreshold: 0.62,
    varReliance: 0.74,
    consistency: 0.92,
    controversyRate: 0.04,
  },
  {
    id: 'ref-orsato',
    name: 'Daniele Orsato',
    nationality: 'ITA',
    style: 'lenient',
    strictness: 0.42,
    cardTendency: 0.46,
    penaltyThreshold: 0.7,
    varReliance: 0.65,
    consistency: 0.82,
    controversyRate: 0.09,
  },
  {
    id: 'ref-soares',
    name: 'Artur Soares Dias',
    nationality: 'POR',
    style: 'card-happy',
    strictness: 0.8,
    cardTendency: 0.84,
    penaltyThreshold: 0.48,
    varReliance: 0.78,
    consistency: 0.75,
    controversyRate: 0.13,
  },
  {
    id: 'ref-meler',
    name: 'Halil Umut Meler',
    nationality: 'TUR',
    style: 'lenient',
    strictness: 0.46,
    cardTendency: 0.52,
    penaltyThreshold: 0.66,
    varReliance: 0.72,
    consistency: 0.78,
    controversyRate: 0.12,
  },
];

export function getRefereeById(id?: string): RefereeProfile {
  return REFEREE_POOL.find((r) => r.id === id) ?? REFEREE_POOL[0];
}

export function getRefereeStyleMeta(style: RefereeStyle): {
  labelEn: string;
  labelFa: string;
  descEn: string;
  descFa: string;
} {
  switch (style) {
    case 'strict':
      return {
        labelEn: 'Strict',
        labelFa: 'سخت‌گیر',
        descEn: 'Quick whistle on tactical fouls and tight penalty calls.',
        descFa: 'سوت سریع روی خطاهای تاکتیکی و دقت بالا روی پنالتی‌ها.',
      };
    case 'card-happy':
      return {
        labelEn: 'Card-Happy',
        labelFa: 'کارت‌باز',
        descEn: 'Reaches for his pocket early; high red-card risk in derbies.',
        descFa: 'زود کارت نشان می‌دهد؛ ریسک اخراج بالا به‌خصوص در دربی‌ها.',
      };
    case 'physical':
      return {
        labelEn: 'Lets It Flow',
        labelFa: 'بازی فیزیکی',
        descEn: 'Allows strong challenges and keeps match tempo high.',
        descFa: 'اجازه درگیری فیزیکی می‌دهد و ریتم بازی را زنده نگه می‌دارد.',
      };
    case 'lenient':
      return {
        labelEn: 'Lenient',
        labelFa: 'ملایم',
        descEn: 'Gives warnings before booking and sets a high bar for penalties.',
        descFa: 'پیش از کارت تذکر می‌دهد و به‌راحتی پنالتی نمی‌گیرد.',
      };
    case 'balanced':
    default:
      return {
        labelEn: 'Balanced',
        labelFa: 'متعادل',
        descEn: 'Consistent match control with measured VAR intervention.',
        descFa: 'قضاوت متعادل و منسجم با استفاده دقیق از VAR.',
      };
  }
}

/**
 * Deterministic-yet-varied referee assignment for a fixture.
 * High-profile derbies lean slightly toward elite, experienced referees.
 */
export function assignMatchReferee(
  fixture: Pick<Fixture, 'id' | 'matchday' | 'homeClubId' | 'awayClubId'>,
  isDerby = false,
  rng: () => number = Math.random
): RefereeProfile {
  const pool = isDerby
    ? REFEREE_POOL.filter((r) => r.consistency >= 0.74 || r.style === 'card-happy')
    : REFEREE_POOL;
  const seedHash =
    fixture.matchday * 17 +
    fixture.homeClubId.charCodeAt(0) * 7 +
    fixture.awayClubId.charCodeAt(0) * 13;
  const idx = Math.floor((rng() * pool.length + seedHash) % pool.length);
  return pool[Math.abs(idx) % pool.length];
}

export type FoulOutcome =
  | { decision: 'warning'; isControversial: boolean }
  | { decision: 'yellow'; isControversial: boolean }
  | { decision: 'second-yellow'; isControversial: boolean }
  | {
      decision: 'straight-red';
      reason: 'dangerous-tackle' | 'professional-foul';
      varChecked: boolean;
      isControversial: boolean;
    };

/**
 * Evaluates a foul consistently based on foul severity, referee profile,
 * whether the player already holds a yellow card, and derby heat.
 */
export function evaluateFoulDecision(
  referee: RefereeProfile,
  severity: number, // 0..1 (1 = reckless/last-man)
  alreadyYellow: boolean,
  isDerby: boolean,
  rng: () => number = Math.random
): FoulOutcome {
  const derbyHeat = isDerby ? 0.08 : 0;
  const effectiveSeverity = Math.min(1, severity + derbyHeat);
  const controversyRoll = rng() < referee.controversyRate * 0.55;

  // Straight red for extreme fouls (dangerous tackles or last-man professional fouls)
  const straightRedThreshold = 0.89 - referee.strictness * 0.12 - (controversyRoll ? 0.08 : 0);
  if (effectiveSeverity >= straightRedThreshold) {
    const reason = rng() < 0.58 ? 'dangerous-tackle' : 'professional-foul';
    const varChecked = rng() < referee.varReliance;
    return {
      decision: 'straight-red',
      reason,
      varChecked,
      isControversial: controversyRoll,
    };
  }

  // Yellow card threshold driven by referee's cardTendency & strictness
  const yellowThreshold =
    0.58 - referee.cardTendency * 0.24 - referee.strictness * 0.08 + (alreadyYellow ? 0.09 : 0);

  if (effectiveSeverity >= yellowThreshold) {
    if (alreadyYellow) {
      return { decision: 'second-yellow', isControversial: controversyRoll };
    }
    return { decision: 'yellow', isControversial: controversyRoll && effectiveSeverity < yellowThreshold + 0.06 };
  }

  return { decision: 'warning', isControversial: false };
}

export interface PenaltyDecisionResult {
  awarded: boolean;
  viaVar: boolean;
  varCancelled: boolean;
  reason: 'foul' | 'handball';
  isControversial: boolean;
}

/**
 * Evaluates a box incident (tackle or handball) with consistent rules + VAR review.
 */
export function evaluatePenaltyIncident(
  referee: RefereeProfile,
  incidentIntensity: number, // 0..1
  reason: 'foul' | 'handball',
  rng: () => number = Math.random
): PenaltyDecisionResult {
  const onFieldAward = incidentIntensity >= referee.penaltyThreshold * 0.88;
  const triggersVar = rng() < referee.varReliance * 0.72;
  const controversy = rng() < referee.controversyRate;

  if (onFieldAward) {
    if (triggersVar && incidentIntensity < referee.penaltyThreshold + 0.08 && rng() < 0.42) {
      return {
        awarded: false,
        viaVar: true,
        varCancelled: true,
        reason,
        isControversial: controversy,
      };
    }
    return {
      awarded: true,
      viaVar: false,
      varCancelled: false,
      reason,
      isControversial: controversy && incidentIntensity < referee.penaltyThreshold + 0.05,
    };
  }

  // Not given on field, VAR may intervene on clear error
  if (triggersVar && incidentIntensity >= referee.penaltyThreshold * 0.72 && rng() < 0.5) {
    return {
      awarded: true,
      viaVar: true,
      varCancelled: false,
      reason,
      isControversial: controversy,
    };
  }

  return {
    awarded: false,
    viaVar: false,
    varCancelled: false,
    reason,
    isControversial: controversy && incidentIntensity >= referee.penaltyThreshold * 0.76,
  };
}

/**
 * Evaluates a tight goal for offside / handball via VAR.
 */
export function evaluateGoalVarCheck(
  referee: RefereeProfile,
  rng: () => number = Math.random
): { overturned: boolean; reason: 'offside' | 'handball'; isControversial: boolean } {
  const checkTriggered = rng() < 0.095 * referee.varReliance;
  if (!checkTriggered) {
    return { overturned: false, reason: 'offside', isControversial: false };
  }
  const overturned = rng() < 0.62;
  const reason: 'offside' | 'handball' = rng() < 0.72 ? 'offside' : 'handball';
  const isControversial = overturned && rng() < referee.controversyRate * 1.4;
  return { overturned, reason, isControversial };
}

/**
 * Generates an objective post-match referee performance evaluation.
 */
export function buildRefereeMatchReport(state: LiveMatchState): RefereeMatchReport {
  const ref = state.referee ?? REFEREE_POOL[0];
  let yellowCards = 0;
  let redCards = 0;
  let penaltiesAwarded = 0;
  let varChecks = 0;
  let varOverturns = 0;
  let controversialCalls = 0;

  for (const ev of state.events) {
    if (ev.type === 'yellow') yellowCards++;
    if (ev.type === 'red') redCards++;
    if (ev.type === 'penalty') penaltiesAwarded++;
    if (ev.type === 'var') {
      varChecks++;
      if (
        ev.situationTag === 'var-goal-overturned' ||
        ev.situationTag === 'var-penalty-awarded' ||
        ev.situationTag === 'var-penalty-cancelled' ||
        ev.situationTag === 'var-red-card'
      ) {
        varOverturns++;
      }
    }
    if (ev.isControversial) controversialCalls++;
  }

  // Base rating reflects consistency, penalizes controversies & excessive VAR overturns
  let rating = 7.4 + (ref.consistency - 0.72) * 3.8;
  rating -= controversialCalls * 1.05;
  rating -= varOverturns * 0.35;
  if (yellowCards + redCards * 2 > 7) rating -= 0.4;
  if (state.isDerby && controversialCalls === 0) rating += 0.45;
  rating = Number(Math.max(4.2, Math.min(9.6, rating)).toFixed(1));

  const summaryKey: RefereeMatchReport['summaryKey'] =
    controversialCalls >= 2 || rating < 6.0
      ? 'controversial'
      : rating >= 8.2
        ? 'excellent'
        : rating >= 7.0
          ? 'solid'
          : 'mixed';

  return {
    refereeId: ref.id,
    refereeName: ref.name,
    refereeStyle: ref.style,
    rating,
    yellowCards,
    redCards,
    penaltiesAwarded,
    varChecks,
    varOverturns,
    controversialCalls,
    summaryKey,
  };
}
