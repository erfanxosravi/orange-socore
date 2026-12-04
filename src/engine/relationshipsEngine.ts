import type {
  CareerState,
  Club,
  DressingRoomState,
  FinanceRecord,
  GameNotification,
  PairTrainingEntry,
  Player,
  PlayerRelationship,
  RelationshipCauseTag,
  RelationshipEventChoice,
  RelationshipEventItem,
  RelationshipEventLog,
  RelationshipHistoryEntry,
  RelationshipStatus,
  SocialTrait,
  TeamBuildingActivityId,
} from './types';

export const MAX_PAIR_ACTIONS_PER_MATCHDAY = 3;

export const ALL_SOCIAL_TRAITS: SocialTrait[] = [
  'friendly',
  'competitive',
  'ambitious',
  'quiet',
  'emotional',
  'professional',
  'aggressive',
  'leadership-oriented',
  'introverted',
  'extroverted',
];

export interface SocialTraitMeta {
  id: SocialTrait;
  labelEn: string;
  labelFa: string;
  tone: 'positive' | 'intense' | 'calm';
}

export const SOCIAL_TRAIT_META: Record<SocialTrait, SocialTraitMeta> = {
  friendly: { id: 'friendly', labelEn: 'Friendly', labelFa: 'صمیمی', tone: 'positive' },
  competitive: { id: 'competitive', labelEn: 'Competitive', labelFa: 'رقابتی', tone: 'intense' },
  ambitious: { id: 'ambitious', labelEn: 'Ambitious', labelFa: 'بلندپرواز', tone: 'intense' },
  quiet: { id: 'quiet', labelEn: 'Quiet', labelFa: 'آرام', tone: 'calm' },
  emotional: { id: 'emotional', labelEn: 'Emotional', labelFa: 'احساساتی', tone: 'intense' },
  professional: { id: 'professional', labelEn: 'Professional', labelFa: 'حرفه‌ای', tone: 'positive' },
  aggressive: { id: 'aggressive', labelEn: 'Aggressive', labelFa: 'تندخو', tone: 'intense' },
  'leadership-oriented': {
    id: 'leadership-oriented',
    labelEn: 'Leader',
    labelFa: 'رهبر',
    tone: 'positive',
  },
  introverted: { id: 'introverted', labelEn: 'Introverted', labelFa: 'درون‌گرا', tone: 'calm' },
  extroverted: { id: 'extroverted', labelEn: 'Extroverted', labelFa: 'برون‌گرا', tone: 'positive' },
};

export const RELATIONSHIP_STATUS_META: Record<
  RelationshipStatus,
  { labelEn: string; labelFa: string; sentiment: 'positive' | 'neutral' | 'negative' }
> = {
  'best-friends': { labelEn: 'Best Friends', labelFa: 'بهترین دوستان', sentiment: 'positive' },
  'very-good': { labelEn: 'Very Good', labelFa: 'بسیار خوب', sentiment: 'positive' },
  friendly: { labelEn: 'Friendly', labelFa: 'دوستانه', sentiment: 'positive' },
  neutral: { labelEn: 'Neutral', labelFa: 'خنثی', sentiment: 'neutral' },
  tension: { labelEn: 'Tension', labelFa: 'تنش خفیف', sentiment: 'negative' },
  'bad-relationship': { labelEn: 'Bad Relationship', labelFa: 'رابطه تیره', sentiment: 'negative' },
  'serious-conflict': { labelEn: 'Serious Conflict', labelFa: 'درگیری جدی', sentiment: 'negative' },
};

export interface TeamBuildingActivityMeta {
  id: TeamBuildingActivityId;
  labelEn: string;
  labelFa: string;
  descEn: string;
  descFa: string;
  cost: number;
  moraleGain: number;
  relGain: number;
  maxPairs: number;
  fatigueDelta: number;
}

export const TEAM_BUILDING_ACTIVITIES: TeamBuildingActivityMeta[] = [
  {
    id: 'dinner',
    labelEn: 'Team Dinner',
    labelFa: 'شام تیمی',
    descEn: 'Relaxed evening meal away from pressure to build camaraderie.',
    descFa: 'دورهمی آرام شام دور از فشار مسابقات برای تقویت صمیمیت.',
    cost: 80_000,
    moraleGain: 3,
    relGain: 4,
    maxPairs: 6,
    fatigueDelta: 0,
  },
  {
    id: 'outing',
    labelEn: 'Squad Day Outing',
    labelFa: 'اردو و گردش تیمی',
    descEn: 'Full-day squad excursion that cools tensions and deepens friendships.',
    descFa: 'برنامه تفریحی یک‌روزه برای کاهش تنش‌ها و نزدیک‌تر شدن بازیکنان.',
    cost: 120_000,
    moraleGain: 4,
    relGain: 5,
    maxPairs: 8,
    fatigueDelta: 0,
  },
  {
    id: 'group-games',
    labelEn: 'Group Bonding Games',
    labelFa: 'مسابقات و بازی‌های گروهی',
    descEn: 'Lighthearted team challenges to spark communication and laughter.',
    descFa: 'چالش‌های گروهی و سرگرم‌کننده برای تقویت ارتباط و روحیه تیم.',
    cost: 50_000,
    moraleGain: 2,
    relGain: 3,
    maxPairs: 5,
    fatigueDelta: 0,
  },
  {
    id: 'training-bonding',
    labelEn: 'Training Bonding Session',
    labelFa: 'جلسه همدلی در تمرین',
    descEn: 'Small-sided cooperative drills focused on trust and communication.',
    descFa: 'تمرینات گروهی با تمرکز بر اعتماد متقابل و هماهنگی تاکتیکی.',
    cost: 0,
    moraleGain: 2,
    relGain: 4,
    maxPairs: 6,
    fatigueDelta: 2,
  },
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function makePairKey(idA: string, idB: string): string {
  return idA < idB ? `${idA}:${idB}` : `${idB}:${idA}`;
}

export function getRelationshipLevel(rel: Pick<PlayerRelationship, 'level' | 'strength'>): number {
  const raw = typeof rel.level === 'number' ? rel.level : rel.strength;
  return clamp(Math.round(raw), 0, 100);
}

export function levelToRelationshipStatus(level: number): RelationshipStatus {
  const s = clamp(Math.round(level), 0, 100);
  if (s >= 88) return 'best-friends';
  if (s >= 74) return 'very-good';
  if (s >= 60) return 'friendly';
  if (s >= 43) return 'neutral';
  if (s >= 30) return 'tension';
  if (s >= 16) return 'bad-relationship';
  return 'serious-conflict';
}

export function levelToKind(
  level: number,
  isMentorship?: boolean
): PlayerRelationship['kind'] {
  if (level <= 42) return 'conflict';
  if (isMentorship && level >= 55) return 'mentorship';
  return 'friendship';
}

/**
 * Guarantees every player has 2 deterministic, coherent social personality traits.
 */
export function ensurePlayerTraits(player: Player): SocialTrait[] {
  if (player.traits && player.traits.length >= 2) {
    return player.traits.slice(0, 2);
  }
  const h = hashString(`${player.id}:${player.name}`);
  const poolPrimary: SocialTrait[] =
    player.personality === 'driven'
      ? ['competitive', 'ambitious', 'professional', 'leadership-oriented']
      : player.personality === 'loyal'
        ? ['friendly', 'professional', 'leadership-oriented', 'quiet']
        : player.personality === 'relaxed'
          ? ['friendly', 'extroverted', 'quiet', 'introverted']
          : ['professional', 'friendly', 'competitive', 'quiet'];

  const first =
    player.age >= 29 && player.rating >= 80 && h % 3 === 0
      ? 'leadership-oriented'
      : poolPrimary[h % poolPrimary.length];

  const remaining = ALL_SOCIAL_TRAITS.filter((t) => {
    if (t === first) return false;
    if (first === 'quiet' && t === 'extroverted') return false;
    if (first === 'extroverted' && (t === 'introverted' || t === 'quiet')) return false;
    if (first === 'introverted' && t === 'extroverted') return false;
    if (first === 'friendly' && t === 'aggressive') return false;
    if (first === 'aggressive' && t === 'friendly') return false;
    return true;
  });
  const second = remaining[(h >> 4) % remaining.length] ?? 'professional';
  return [first, second];
}

export function getPlayerTraitLabels(traits: SocialTrait[], lang: 'en' | 'fa'): string[] {
  return traits.map((tr) => (lang === 'fa' ? SOCIAL_TRAIT_META[tr].labelFa : SOCIAL_TRAIT_META[tr].labelEn));
}

export interface PersonalityCompatibilityResult {
  score: number; // 0..100
  labelEn: string;
  labelFa: string;
  reasonEn: string;
  reasonFa: string;
}

export function computePersonalityCompatibility(
  a: Player,
  b: Player
): PersonalityCompatibilityResult {
  const tA = ensurePlayerTraits(a);
  const tB = ensurePlayerTraits(b);
  const hasA = (t: SocialTrait) => tA.includes(t);
  const hasB = (t: SocialTrait) => tB.includes(t);
  const both = (t: SocialTrait) => hasA(t) && hasB(t);
  const either = (t1: SocialTrait, t2: SocialTrait) =>
    (hasA(t1) && hasB(t2)) || (hasA(t2) && hasB(t1));

  let score = 58;
  let reasonEn = 'Balanced temperaments that can work smoothly with regular communication.';
  let reasonFa = 'خلق‌وخوی متعادل که با ارتباط منظم به‌خوبی کنار می‌آیند.';

  if (a.nationality === b.nationality) {
    score += 12;
  }
  if (either('friendly', 'extroverted') || both('friendly')) {
    score += 18;
    reasonEn = 'Warm, approachable personalities that naturally click inside the dressing room.';
    reasonFa = 'شخصیت‌های صمیمی و خوش‌برخورد که به‌طور طبیعی با هم صمیمی می‌شوند.';
  } else if (either('professional', 'leadership-oriented') || both('professional')) {
    score += 14;
    reasonEn = 'Shared professionalism and high standards create steady mutual respect.';
    reasonFa = 'حرفه‌ای‌گری و استانداردهای بالا باعث احترام متقابل میان این دو شده است.';
  } else if (either('quiet', 'introverted') || both('quiet')) {
    score += 10;
    reasonEn = 'Calm, low-drama personalities who give each other comfortable space.';
    reasonFa = 'آرام و بی‌حاشیه؛ بدون تنش و با درک متقابل در کنار هم کار می‌کنند.';
  }

  if (both('aggressive') || either('aggressive', 'emotional')) {
    score -= 22;
    reasonEn = 'Fiery, emotional reactions can easily spark heated training ground clashes.';
    reasonFa = 'واکنش‌های تند و احساسی می‌تواند به تنش در تمرینات منجر شود.';
  } else if (either('aggressive', 'quiet') || either('aggressive', 'introverted')) {
    score -= 14;
    reasonEn = 'Confrontational intensity clashes with a quieter, reserved temperament.';
    reasonFa = 'روحیه تند با شخصیت آرام و درون‌گرا به‌سختی سازگار می‌شود.';
  } else if (both('leadership-oriented') && Math.abs(a.rating - b.rating) <= 3) {
    score -= 12;
    reasonEn = 'Two strong dressing room voices may vie for authority and influence.';
    reasonFa = 'دو شخصیت رهبرگرا که ممکن است بر سر نقش رهبری دچار رقابت شوند.';
  } else if (both('competitive') && a.position === b.position) {
    score -= 14;
    reasonEn = 'Fierce competitive drive over the same starting role creates sharp rivalry.';
    reasonFa = 'رقابت شدید هر دو بازیکن برای یک پست، تنش بین آن‌ها را بالا می‌برد.';
  } else if (either('ambitious', 'competitive')) {
    score += 4;
  }

  score = clamp(Math.round(score), 18, 96);
  const labelEn =
    score >= 76
      ? 'High Compatibility'
      : score >= 54
        ? 'Moderate Compatibility'
        : score >= 36
          ? 'Sensitive Mix'
          : 'Personality Clash';
  const labelFa =
    score >= 76
      ? 'سازگاری بالا'
      : score >= 54
        ? 'سازگاری متوسط'
        : score >= 36
          ? 'نیازمند مدیریت'
          : 'تضاد شخصیتی';

  return { score, labelEn, labelFa, reasonEn, reasonFa };
}

export function computePairChemistry(
  level: number,
  sharedMatches: number,
  pairTrainingSessions: number,
  compatScore: number,
  sameUnit: boolean
): number {
  const baseFromLevel = level * 0.62;
  const matchSynergy = Math.min(18, sharedMatches * 2.2);
  const trainingSynergy = Math.min(14, pairTrainingSessions * 3.5);
  const compatPart = compatScore * 0.12;
  const unitBonus = sameUnit ? 4 : 0;
  return clamp(Math.round(baseFromLevel + matchSynergy + trainingSynergy + compatPart + unitBonus), 8, 100);
}

function buildReasonText(
  cause: RelationshipCauseTag,
  a: Player,
  b: Player
): { note: string; noteFa: string } {
  switch (cause) {
    case 'position-competition':
      return {
        note: `Competing directly for the starting ${a.position} spot.`,
        noteFa: `رقابت مستقیم بر سر جایگاه فیکس در پست ${a.position}.`,
      };
    case 'training-argument':
      return {
        note: `Heated argument during tactical drills escalated tension between ${a.name} and ${b.name}.`,
        noteFa: `بحث تند در تمرینات تاکتیکی باعث کدورت بین ${a.name} و ${b.name} شده است.`,
      };
    case 'match-disagreement':
      return {
        note: `On-pitch frustration over passing decisions and defensive positioning.`,
        noteFa: `گلایه از تصمیمات پاس‌کاری و جای‌گیری در جریان مسابقه.`,
      };
    case 'personality-clash':
      return {
        note: `Clashing personalities make everyday dressing room communication difficult.`,
        noteFa: `تفاوت شخصیتی ارتباط روزمره این دو بازیکن را دشوار کرده است.`,
      };
    case 'playing-time':
      return {
        note: `Frustration over reduced starting minutes compared to ${b.name}.`,
        noteFa: `ناراحتی از کم شدن دقایق بازی در مقایسه با ${b.name}.`,
      };
    case 'wage-jealousy':
      return {
        note: `Resentment over wage and squad status disparity.`,
        noteFa: `حساسیت و نارضایتی نسبت به اختلاف دستمزد و جایگاه در تیم.`,
      };
    case 'leadership-clash':
      return {
        note: `Friction over dressing room leadership voice and tactical authority.`,
        noteFa: `اختلاف نظر بر سر نقش رهبری و نفوذ در رختکن.`,
      };
    case 'personal-misunderstanding':
      return {
        note: `A lingering personal misunderstanding has cooled their daily rapport.`,
        noteFa: `یک سوءتفاهم شخصی رابطه روزمره آن‌ها را سرد کرده است.`,
      };
    case 'ambition-gap':
      return {
        note: `Different career expectations and training intensity standards.`,
        noteFa: `تفاوت در سطح بلندپروازی و انتظارات حرفه‌ای در تمرینات.`,
      };
    case 'shared-nationality':
      return {
        note: `Shared ${a.nationality} roots and natural off-pitch camaraderie.`,
        noteFa: `هم‌وطن بودن (${a.nationality}) و صمیمیت بالا در خارج از زمین.`,
      };
    case 'mentorship-bond':
      return {
        note: `${a.age >= b.age ? a.name : b.name} guides ${a.age >= b.age ? b.name : a.name} in training and match preparation.`,
        noteFa: `${a.age >= b.age ? a.name : b.name} به عنوان بازیکن باتجربه راهنمای ${a.age >= b.age ? b.name : a.name} است.`,
      };
    case 'victory-bonding':
      return {
        note: `Shared crucial victories and celebrations strengthened their trust.`,
        noteFa: `پیروزی‌های مهم و شادی‌های مشترک اعتماد آن‌ها را عمیق‌تر کرده است.`,
      };
    case 'injury-support':
      return {
        note: `Support during injury recovery created genuine loyalty and trust.`,
        noteFa: `حمایت در دوران مصدومیت پیوند عاطفی و وفاداری آن‌ها را قوی کرد.`,
      };
    case 'team-building':
      return {
        note: `Squad team-building activities improved openness and warmth.`,
        noteFa: `برنامه‌های تیم‌سازی فضای صمیمی‌تری بین آن‌ها ایجاد کرد.`,
      };
    case 'pair-training':
      return {
        note: `Dedicated pair training sharpened passing angles and mutual understanding.`,
        noteFa: `تمرینات مشترک درک متقابل و هماهنگی پاس‌کاری آن‌ها را بالا برد.`,
      };
    case 'on-pitch-partnership':
    default:
      return {
        note: `Strong on-pitch understanding built from regular minutes together.`,
        noteFa: `هماهنگی خوب در زمین مسابقه پس از بازی‌های مشترک.`,
      };
  }
}

function appendHistory(
  rel: PlayerRelationship,
  entry: Omit<RelationshipHistoryEntry, 'id'>
): RelationshipHistoryEntry[] {
  const prev = rel.history ?? [];
  const next: RelationshipHistoryEntry = {
    ...entry,
    id: `rh-${rel.id}-${entry.season}-${entry.matchday}-${prev.length + 1}`,
  };
  return [next, ...prev].slice(0, 12);
}

function appendRoomLog(
  room: DressingRoomState,
  entry: Omit<RelationshipEventLog, 'id'>
): RelationshipEventLog[] {
  const prev = room.recentLogs ?? [];
  const next: RelationshipEventLog = {
    ...entry,
    id: `rlog-${entry.season}-${entry.matchday}-${prev.length + 1}`,
  };
  return [next, ...prev].slice(0, 18);
}

function enrichRelationship(
  raw: PlayerRelationship,
  playerA: Player,
  playerB: Player
): PlayerRelationship {
  const level = getRelationshipLevel(raw);
  const compat = computePersonalityCompatibility(playerA, playerB);
  const sharedMatches = raw.sharedMatches ?? Math.max(0, Math.round(Math.min(playerA.monthsAtClub, playerB.monthsAtClub) * 0.4));
  const pairTrainingSessions = raw.pairTrainingSessions ?? 0;
  const sameUnit = playerA.position === playerB.position;
  const chemistry =
    typeof raw.chemistry === 'number'
      ? clamp(Math.round(raw.chemistry), 8, 100)
      : computePairChemistry(level, sharedMatches, pairTrainingSessions, compat.score, sameUnit);
  const status = levelToRelationshipStatus(level);
  const isMentorship =
    raw.isMentorship ??
    (raw.kind === 'mentorship' ||
      (Math.abs(playerA.age - playerB.age) >= 6 &&
        Math.max(playerA.age, playerB.age) >= 28 &&
        level >= 58));

  return {
    ...raw,
    playerAName: playerA.name,
    playerBName: playerB.name,
    level,
    strength: Math.max(1, level),
    chemistry,
    status,
    kind: levelToKind(level, isMentorship),
    isMentorship,
    sharedMatches,
    pairTrainingSessions,
    history: raw.history ?? [],
  };
}

export function createBaselineRelationship(
  a: Player,
  b: Player,
  season = 1,
  matchday = 1
): PlayerRelationship {
  const key = makePairKey(a.id, b.id);
  const compat = computePersonalityCompatibility(a, b);
  let level = 50 + Math.round((compat.score - 55) * 0.2);
  let causeTag: RelationshipCauseTag = 'on-pitch-partnership';
  let isMentorship = false;

  const sameNat = a.nationality === b.nationality;
  const samePos = a.position === b.position;
  const ageGap = Math.abs(a.age - b.age);

  if (
    ageGap >= 7 &&
    Math.max(a.age, b.age) >= 28 &&
    Math.min(a.age, b.age) <= 22 &&
    samePos &&
    compat.score >= 50
  ) {
    level = clamp(68 + Math.round((compat.score - 55) * 0.3), 58, 86);
    causeTag = 'mentorship-bond';
    isMentorship = true;
  } else if (sameNat) {
    level = clamp(74 + Math.round((compat.score - 60) * 0.25), 62, 91);
    causeTag = 'shared-nationality';
  } else if (samePos && a.rating >= 75 && b.rating >= 75 && compat.score < 52) {
    level = clamp(34 + Math.round((compat.score - 45) * 0.35), 14, 44);
    causeTag = 'position-competition';
  } else if (compat.score <= 36) {
    level = clamp(30 + Math.round((compat.score - 35) * 0.3), 15, 41);
    causeTag = 'personality-clash';
  } else if (a.monthsAtClub >= 14 && b.monthsAtClub >= 14 && compat.score >= 64) {
    level = clamp(66 + Math.round((compat.score - 64) * 0.3), 60, 84);
    causeTag = 'on-pitch-partnership';
  }

  const reasons = buildReasonText(causeTag, a, b);
  const sharedMatches = Math.min(18, Math.round(Math.min(a.monthsAtClub, b.monthsAtClub) * 0.45));
  const chemistry = computePairChemistry(level, sharedMatches, 0, compat.score, samePos);

  return {
    id: `rel-${key}`,
    playerAId: a.id,
    playerBId: b.id,
    playerAName: a.name,
    playerBName: b.name,
    kind: levelToKind(level, isMentorship),
    strength: Math.max(1, level),
    level,
    chemistry,
    status: levelToRelationshipStatus(level),
    causeTag,
    isMentorship,
    sharedMatches,
    pairTrainingSessions: 0,
    note: reasons.note,
    noteFa: reasons.noteFa,
    history: [
      {
        id: `rh-init-${key}`,
        season,
        matchday,
        delta: 0,
        type: 'event',
        summary: reasons.note,
        summaryFa: reasons.noteFa,
      },
    ],
  };
}

export function pickCaptainId(club: Club): string | undefined {
  const candidates = [...club.squad].sort((a, b) => {
    const tA = ensurePlayerTraits(a);
    const tB = ensurePlayerTraits(b);
    const scoreA =
      a.monthsAtClub * 0.9 +
      a.rating * 1.4 +
      (a.age >= 26 ? 10 : 0) +
      (tA.includes('leadership-oriented') ? 12 : 0);
    const scoreB =
      b.monthsAtClub * 0.9 +
      b.rating * 1.4 +
      (b.age >= 26 ? 10 : 0) +
      (tB.includes('leadership-oriented') ? 12 : 0);
    return scoreB - scoreA;
  });
  return candidates[0]?.id;
}

/**
 * Computes atmosphereScore, chemistryBoost, and ensures persistent relationships
 * without ever wiping previously developed bonds, conflicts, or history.
 */
export function buildPersistentDressingRoom(
  club: Club,
  prev?: DressingRoomState,
  season = 1,
  matchday = 1,
  options?: { winStreak?: number }
): DressingRoomState {
  const squad = club.squad.map((p) => ({
    ...p,
    traits: ensurePlayerTraits(p),
  }));
  const squadById = new Map(squad.map((p) => [p.id, p]));

  const captainStillHere = prev?.captainId && squadById.has(prev.captainId);
  const captainId = captainStillHere ? prev.captainId : pickCaptainId(club);

  const relMap = new Map<string, PlayerRelationship>();

  // 1. Preserve ALL existing relationships for players still at the club
  for (const existing of prev?.relationships ?? []) {
    const pA = squadById.get(existing.playerAId);
    const pB = squadById.get(existing.playerBId);
    if (!pA || !pB) continue;
    const key = makePairKey(pA.id, pB.id);
    if (relMap.has(key)) continue;
    relMap.set(key, enrichRelationship(existing, pA, pB));
  }

  // 2. Seed baseline mentorships, friendships, starter links, and realistic conflicts if missing
  const ensurePair = (a: Player, b: Player, forcedLevel?: number, forcedCause?: RelationshipCauseTag, isMent?: boolean) => {
    const key = makePairKey(a.id, b.id);
    if (relMap.has(key)) return;
    if (typeof forcedLevel === 'number' && forcedCause) {
      const compat = computePersonalityCompatibility(a, b);
      const reasons = buildReasonText(forcedCause, a, b);
      const lvl = clamp(forcedLevel, 5, 96);
      const sharedMatches = Math.min(14, Math.round(Math.min(a.monthsAtClub, b.monthsAtClub) * 0.4));
      relMap.set(key, {
        id: `rel-${key}`,
        playerAId: a.id,
        playerBId: b.id,
        playerAName: a.name,
        playerBName: b.name,
        kind: levelToKind(lvl, isMent),
        strength: Math.max(1, lvl),
        level: lvl,
        chemistry: computePairChemistry(lvl, sharedMatches, 0, compat.score, a.position === b.position),
        status: levelToRelationshipStatus(lvl),
        causeTag: forcedCause,
        isMentorship: isMent,
        sharedMatches,
        pairTrainingSessions: 0,
        note: reasons.note,
        noteFa: reasons.noteFa,
        history: [
          {
            id: `rh-seed-${key}`,
            season,
            matchday,
            delta: 0,
            type: 'event',
            summary: reasons.note,
            summaryFa: reasons.noteFa,
          },
        ],
      });
    } else {
      relMap.set(key, createBaselineRelationship(a, b, season, matchday));
    }
  };

  // Seed mentorships
  const veterans = squad.filter((p) => p.age >= 29 && p.rating >= 74);
  const youngsters = squad.filter((p) => p.age <= 22);
  let seededMentors = 0;
  for (const vet of veterans) {
    if (seededMentors >= 3) break;
    const mentee = youngsters.find(
      (y) => y.position === vet.position && !relMap.has(makePairKey(vet.id, y.id))
    );
    if (mentee) {
      ensurePair(
        vet,
        mentee,
        Math.min(89, 68 + Math.round((vet.rating - 72) * 1.1)),
        'mentorship-bond',
        true
      );
      seededMentors++;
    }
  }

  // Seed friendships & starter tactical partnerships
  for (let i = 0; i < Math.min(11, squad.length); i++) {
    for (let j = i + 1; j < Math.min(14, squad.length); j++) {
      if (relMap.size >= 14) break;
      const a = squad[i];
      const b = squad[j];
      const sameNat = a.nationality === b.nationality;
      const adjacentPos =
        (a.position === 'FWD' && b.position === 'MID') ||
        (a.position === 'MID' && b.position === 'FWD') ||
        (a.position === 'DEF' && b.position === 'GK') ||
        (a.position === 'GK' && b.position === 'DEF') ||
        a.position === b.position;
      if (sameNat || (adjacentPos && i < 11 && j < 11 && hashString(makePairKey(a.id, b.id)) % 3 === 0)) {
        ensurePair(a, b);
      }
    }
  }

  // Seed realistic initial conflicts / tensions ONLY on initial creation (no prior room) and when not on a winning streak.
  // Never re-inject new conflicts after the user or a winning streak resolves tensions.
  const existingConflicts = [...relMap.values()].filter((r) => getRelationshipLevel(r) <= 42);
  if (!prev && (options?.winStreak ?? 0) < 2 && existingConflicts.length < 2) {
    // a) Bench vs starter same-position competition or low morale
    const benchRivals = squad
      .slice(11)
      .filter((p) => (p.morale ?? 74) < 62 || p.transferRequested || p.rating >= club.baseOvr - 4);
    for (const benchP of benchRivals.slice(0, 2)) {
      const rival = squad.slice(0, 11).find((s) => s.position === benchP.position && s.id !== benchP.id);
      if (rival && !relMap.has(makePairKey(benchP.id, rival.id))) {
        const isSevere = (benchP.morale ?? 74) < 52 || Boolean(benchP.transferRequested);
        ensurePair(
          benchP,
          rival,
          isSevere ? 24 : 36,
          (benchP.morale ?? 74) < 55 ? 'playing-time' : 'position-competition'
        );
      }
    }

    // b) Personality clash or wage jealousy between two squad members if still < 2 tensions
    const currentConflicts = [...relMap.values()].filter((r) => getRelationshipLevel(r) <= 42);
    if (currentConflicts.length === 0 && squad.length >= 12) {
      let worstA: Player | null = null;
      let worstB: Player | null = null;
      let worstCompat = 999;
      for (let i = 0; i < Math.min(12, squad.length); i++) {
        for (let j = i + 1; j < Math.min(15, squad.length); j++) {
          if (relMap.has(makePairKey(squad[i].id, squad[j].id))) continue;
          const comp = computePersonalityCompatibility(squad[i], squad[j]);
          if (comp.score < worstCompat) {
            worstCompat = comp.score;
            worstA = squad[i];
            worstB = squad[j];
          }
        }
      }
      if (worstA && worstB) {
        const wageRatio = Math.max(worstA.wage, worstB.wage) / Math.max(1, Math.min(worstA.wage, worstB.wage));
        const cause: RelationshipCauseTag =
          worstA.position === worstB.position
            ? 'position-competition'
            : wageRatio >= 2.2
              ? 'wage-jealousy'
              : 'personality-clash';
        ensurePair(worstA, worstB, worstCompat <= 40 ? 28 : 38, cause);
      }
    }
  }

  const relationships = [...relMap.values()].sort((a, b) => {
    const la = getRelationshipLevel(a);
    const lb = getRelationshipLevel(b);
    // Show conflicts & best friends prominently
    const prioA = la <= 42 ? 200 - la : la;
    const prioB = lb <= 42 ? 200 - lb : lb;
    return prioB - prioA;
  });

  // 3. Recompute atmosphere & chemistryBoost from morale + pairwise levels + leadership
  const avgMorale =
    squad.reduce((sum, p) => sum + (p.morale ?? 74), 0) / Math.max(1, squad.length);

  let bestFriendsCount = 0;
  let positiveCount = 0;
  let mentorships = 0;
  let tensionCount = 0;
  let badCount = 0;
  let seriousCount = 0;

  for (const r of relationships) {
    const st = r.status ?? levelToRelationshipStatus(getRelationshipLevel(r));
    if (r.isMentorship) mentorships++;
    if (st === 'best-friends') bestFriendsCount++;
    if (st === 'best-friends' || st === 'very-good' || st === 'friendly') positiveCount++;
    else if (st === 'tension') tensionCount++;
    else if (st === 'bad-relationship') badCount++;
    else if (st === 'serious-conflict') seriousCount++;
  }

  const captain = captainId ? squadById.get(captainId) : undefined;
  const captainTraits = captain ? ensurePlayerTraits(captain) : [];
  const captainLeadership = captain
    ? (captain.monthsAtClub >= 24 ? 5 : 2) +
      (captain.rating >= 80 ? 3 : 1) +
      (captainTraits.includes('leadership-oriented') ? 3 : 0)
    : 0;

  const rawAtmosphere =
    avgMorale * 0.72 +
    Math.min(18, positiveCount * 2.2 + bestFriendsCount * 2.5) +
    Math.min(9, mentorships * 3) +
    captainLeadership -
    (tensionCount * 4 + badCount * 7.5 + seriousCount * 12);

  const atmosphereScore = clamp(Math.round(rawAtmosphere), 16, 100);

  // Balanced chemistry boost (-2.2 .. +3.0 OVR)
  const chemistryBoost =
    atmosphereScore >= 88
      ? 3.0
      : atmosphereScore >= 78
        ? 2.0
        : atmosphereScore >= 66
          ? 0.9
          : atmosphereScore >= 54
            ? 0.2
            : atmosphereScore >= 42
              ? -0.8
              : -2.0;

  // Keep active pair training valid
  const activePairTraining = (prev?.activePairTraining ?? []).filter(
    (pt) => squadById.has(pt.playerAId) && squadById.has(pt.playerBId)
  );
  const activeEvents = (prev?.activeEvents ?? []).filter(
    (ev) => squadById.has(ev.playerAId) && squadById.has(ev.playerBId)
  );

  return {
    captainId,
    atmosphereScore,
    relationships,
    chemistryBoost,
    activeEvents,
    recentLogs: prev?.recentLogs ?? [],
    activePairTraining,
    lastTeamBuildingMatchday: prev?.lastTeamBuildingMatchday,
    actionsMatchday: prev?.actionsMatchday,
    actionsUsedThisMatchday: prev?.actionsUsedThisMatchday,
    lastSupportedInjuredMatchday: prev?.lastSupportedInjuredMatchday,
  };
}

/**
 * Looks up an existing pair relationship or creates a balanced neutral/compat baseline one.
 */
export function getOrBuildPairRelationship(
  club: Club,
  room: DressingRoomState,
  playerAId: string,
  playerBId: string,
  season = 1,
  matchday = 1
): PlayerRelationship | null {
  if (playerAId === playerBId) return null;
  const key = makePairKey(playerAId, playerBId);
  const existing = room.relationships.find((r) => makePairKey(r.playerAId, r.playerBId) === key);
  const pA = club.squad.find((p) => p.id === playerAId);
  const pB = club.squad.find((p) => p.id === playerBId);
  if (!pA || !pB) return null;
  if (existing) return enrichRelationship(existing, pA, pB);
  return createBaselineRelationship(pA, pB, season, matchday);
}

function upsertPairRelationship(
  room: DressingRoomState,
  updatedRel: PlayerRelationship
): DressingRoomState {
  const key = makePairKey(updatedRel.playerAId, updatedRel.playerBId);
  const exists = room.relationships.some((r) => makePairKey(r.playerAId, r.playerBId) === key);
  const nextList = exists
    ? room.relationships.map((r) => (makePairKey(r.playerAId, r.playerBId) === key ? updatedRel : r))
    : [updatedRel, ...room.relationships];
  return {
    ...room,
    relationships: nextList,
  };
}

function getActionsRemaining(room: DressingRoomState, matchday: number): number {
  const used = room.actionsMatchday === matchday ? room.actionsUsedThisMatchday ?? 0 : 0;
  return Math.max(0, MAX_PAIR_ACTIONS_PER_MATCHDAY - used);
}

function consumeMatchdayAction(room: DressingRoomState, matchday: number): DressingRoomState {
  const used = room.actionsMatchday === matchday ? room.actionsUsedThisMatchday ?? 0 : 0;
  return {
    ...room,
    actionsMatchday: matchday,
    actionsUsedThisMatchday: used + 1,
  };
}

export interface RelationshipActionResult {
  state: CareerState;
  success: boolean;
  delta?: number;
  messageEn: string;
  messageFa: string;
  error?: string;
}

/**
 * Manager Action 1: Private Conversation with one player about their relationship with another.
 */
export function talkToPlayerInPair(
  state: CareerState,
  targetPlayerId: string,
  partnerPlayerId: string,
  tone: 'encourage' | 'advice' | 'firm',
  rng: () => number = Math.random
): RelationshipActionResult {
  const club = state.clubs[state.userClubId];
  const prevRoom = buildPersistentDressingRoom(club, state.dressingRoom, state.season, state.matchday);
  if (getActionsRemaining(prevRoom, state.matchday) <= 0) {
    const err = `Daily relationship action limit (${MAX_PAIR_ACTIONS_PER_MATCHDAY}) reached for Matchday ${state.matchday}.`;
    return { state, success: false, messageEn: err, messageFa: `سقف ${MAX_PAIR_ACTIONS_PER_MATCHDAY} اقدام مدیریتی برای هفته ${state.matchday} تکمیل شده است.`, error: err };
  }

  const target = club.squad.find((p) => p.id === targetPlayerId);
  const partner = club.squad.find((p) => p.id === partnerPlayerId);
  if (!target || !partner || target.id === partner.id) {
    return { state, success: false, messageEn: 'Invalid players.', messageFa: 'بازیکنان نامعتبر.', error: 'Invalid players.' };
  }

  const rel = getOrBuildPairRelationship(club, prevRoom, target.id, partner.id, state.season, state.matchday);
  if (!rel) return { state, success: false, messageEn: 'Pair not found.', messageFa: 'رابطه یافت نشد.', error: 'Pair not found.' };

  if (rel.lastActionMatchday === state.matchday) {
    const err = `${target.name} & ${partner.name} already had a manager intervention this matchday.`;
    return {
      state,
      success: false,
      messageEn: err,
      messageFa: `در این هفته قبلاً با ${target.name} و ${partner.name} صحبت شده است.`,
      error: err,
    };
  }
  if ((rel.refusedUntilMatchday ?? 0) >= state.matchday) {
    const err = `${target.name} is not ready to discuss ${partner.name} right now.`;
    return {
      state,
      success: false,
      messageEn: err,
      messageFa: `${target.name} فعلاً حاضر به گفتگو درباره ${partner.name} نیست.`,
      error: err,
    };
  }

  const targetTraits = ensurePlayerTraits(target);
  const compat = computePersonalityCompatibility(target, partner);
  const curLevel = getRelationshipLevel(rel);

  let delta = 4;
  let moraleDelta = 2;
  let refused = false;

  if (tone === 'encourage') {
    delta = targetTraits.includes('friendly') || targetTraits.includes('emotional') ? 6 : 4;
    if (compat.score >= 65) delta += 2;
  } else if (tone === 'advice') {
    delta = targetTraits.includes('professional') || targetTraits.includes('quiet') ? 6 : 4;
    if (curLevel <= 25) delta = Math.max(3, delta - 1);
  } else {
    // 'firm'
    if (curLevel <= 25 && (targetTraits.includes('aggressive') || targetTraits.includes('emotional'))) {
      if (rng() < 0.45) {
        delta = -3;
        moraleDelta = -3;
        refused = true;
      } else {
        delta = 5;
      }
    } else if (targetTraits.includes('professional') || targetTraits.includes('competitive')) {
      delta = 6;
    } else {
      delta = 3;
    }
  }

  // Serious conflict softens gradually rather than overnight
  if (curLevel <= 15 && delta > 5) delta = 5;

  const nextLevel = clamp(curLevel + delta, 0, 100);
  const nextChem = computePairChemistry(
    nextLevel,
    rel.sharedMatches ?? 0,
    rel.pairTrainingSessions ?? 0,
    compat.score,
    target.position === partner.position
  );

  const toneLabelEn =
    tone === 'encourage' ? 'encouraging private talk' : tone === 'advice' ? 'tactical advice session' : 'firm accountability talk';
  const toneLabelFa =
    tone === 'encourage' ? 'گفتگوی حمایتی' : tone === 'advice' ? 'مشاوره فنی و شخصی' : 'گفتگوی قاطعانه';

  const summaryEn = refused
    ? `${target.name} reacted defensively to a firm talk about ${partner.name} (${delta}).`
    : `Manager held a ${toneLabelEn} with ${target.name} about ${partner.name} (${delta >= 0 ? '+' : ''}${delta}).`;
  const summaryFa = refused
    ? `${target.name} به گفتگوی قاطع درباره ${partner.name} واکنش منفی نشان داد (${delta}).`
    : `سرمربی یک ${toneLabelFa} با ${target.name} درباره ${partner.name} انجام داد (${delta >= 0 ? '+' : ''}${delta}).`;

  const updatedRel: PlayerRelationship = {
    ...rel,
    level: nextLevel,
    strength: Math.max(1, nextLevel),
    chemistry: nextChem,
    status: levelToRelationshipStatus(nextLevel),
    kind: levelToKind(nextLevel, rel.isMentorship),
    lastActionMatchday: state.matchday,
    refusedUntilMatchday: refused ? state.matchday + 1 : rel.refusedUntilMatchday,
    history: appendHistory(rel, {
      season: state.season,
      matchday: state.matchday,
      delta,
      type: 'action',
      summary: summaryEn,
      summaryFa: summaryFa,
    }),
  };

  const nextClub: Club = {
    ...club,
    squad: club.squad.map((p) =>
      p.id === target.id
        ? { ...p, morale: clamp((p.morale ?? 74) + moraleDelta, 20, 100), traits: targetTraits }
        : p
    ),
  };

  let nextRoom = upsertPairRelationship(prevRoom, updatedRel);
  nextRoom = consumeMatchdayAction(nextRoom, state.matchday);
  nextRoom = {
    ...nextRoom,
    recentLogs: appendRoomLog(nextRoom, {
      season: state.season,
      matchday: state.matchday,
      playerAId: target.id,
      playerBId: partner.id,
      title: refused ? 'Tense Private Talk' : 'Private Conversation',
      titleFa: refused ? 'واکنش تند در گفتگو' : 'گفتگوی خصوصی',
      detail: summaryEn,
      detailFa: summaryFa,
      sentiment: refused ? 'negative' : 'positive',
    }),
  };
  nextRoom = buildPersistentDressingRoom(nextClub, nextRoom, state.season, state.matchday);

  return {
    state: {
      ...state,
      clubs: { ...state.clubs, [club.id]: nextClub },
      dressingRoom: nextRoom,
    },
    success: !refused,
    delta,
    messageEn: summaryEn,
    messageFa: summaryFa,
  };
}

/**
 * Manager Action 2: Arrange a Meeting between two players to discuss & resolve misunderstandings.
 */
export function arrangePairMeeting(
  state: CareerState,
  playerAId: string,
  playerBId: string,
  approach: 'mediate' | 'clear-air' | 'compromise',
  rng: () => number = Math.random
): RelationshipActionResult {
  const club = state.clubs[state.userClubId];
  const prevRoom = buildPersistentDressingRoom(club, state.dressingRoom, state.season, state.matchday);
  if (getActionsRemaining(prevRoom, state.matchday) <= 0) {
    const err = `Daily relationship action limit (${MAX_PAIR_ACTIONS_PER_MATCHDAY}) reached for Matchday ${state.matchday}.`;
    return { state, success: false, messageEn: err, messageFa: `سقف ${MAX_PAIR_ACTIONS_PER_MATCHDAY} اقدام مدیریتی برای هفته ${state.matchday} تکمیل شده است.`, error: err };
  }

  const pA = club.squad.find((p) => p.id === playerAId);
  const pB = club.squad.find((p) => p.id === playerBId);
  if (!pA || !pB || pA.id === pB.id) {
    return { state, success: false, messageEn: 'Invalid pair.', messageFa: 'بازیکنان نامعتبر.', error: 'Invalid pair.' };
  }

  const rel = getOrBuildPairRelationship(club, prevRoom, pA.id, pB.id, state.season, state.matchday);
  if (!rel) return { state, success: false, messageEn: 'Pair not found.', messageFa: 'رابطه یافت نشد.', error: 'Pair not found.' };

  if (rel.lastActionMatchday === state.matchday) {
    const err = `${pA.name} & ${pB.name} already met this matchday.`;
    return { state, success: false, messageEn: err, messageFa: `در این هفته قبلاً جلسه‌ای برای ${pA.name} و ${pB.name} برگزار شده است.`, error: err };
  }
  if ((rel.refusedUntilMatchday ?? 0) >= state.matchday) {
    const err = `One player declined a joint meeting until next matchday.`;
    return { state, success: false, messageEn: err, messageFa: `یکی از بازیکنان تا هفته آینده از حضور در جلسه مشترک خودداری کرده است.`, error: err };
  }

  const compat = computePersonalityCompatibility(pA, pB);
  const tA = ensurePlayerTraits(pA);
  const tB = ensurePlayerTraits(pB);
  const curLevel = getRelationshipLevel(rel);

  let successProb = 0.72 + (compat.score - 55) * 0.005;
  if (curLevel <= 15) successProb -= 0.24;
  else if (curLevel <= 29) successProb -= 0.12;
  if (approach === 'clear-air' && (tA.includes('aggressive') || tB.includes('aggressive'))) {
    successProb -= 0.14;
  } else if (approach === 'compromise' && (tA.includes('professional') || tB.includes('professional'))) {
    successProb += 0.12;
  } else if (approach === 'mediate') {
    successProb += 0.08;
  }

  const worked = rng() < clamp(successProb, 0.3, 0.95);
  let delta = worked
    ? curLevel <= 20
      ? 7
      : curLevel <= 42
        ? 8
        : 6
    : -3;
  if (worked && compat.score >= 70) delta += 2;

  const nextLevel = clamp(curLevel + delta, 0, 100);
  const nextChem = computePairChemistry(
    nextLevel,
    rel.sharedMatches ?? 0,
    rel.pairTrainingSessions ?? 0,
    compat.score,
    pA.position === pB.position
  );

  const summaryEn = worked
    ? `Joint meeting cleared misunderstandings between ${pA.name} & ${pB.name} (+${delta}).`
    : `${pA.name} & ${pB.name} walked out of a heated meeting (${delta}).`;
  const summaryFa = worked
    ? `جلسه مشترک سوءتفاهم‌های ${pA.name} و ${pB.name} را کاهش داد (+${delta}).`
    : `جلسه ${pA.name} و ${pB.name} با تنش و بدون توافق به پایان رسید (${delta}).`;

  const updatedRel: PlayerRelationship = {
    ...rel,
    level: nextLevel,
    strength: Math.max(1, nextLevel),
    chemistry: nextChem,
    status: levelToRelationshipStatus(nextLevel),
    kind: levelToKind(nextLevel, rel.isMentorship),
    lastActionMatchday: state.matchday,
    refusedUntilMatchday: worked ? rel.refusedUntilMatchday : state.matchday + 1,
    history: appendHistory(rel, {
      season: state.season,
      matchday: state.matchday,
      delta,
      type: 'action',
      summary: summaryEn,
      summaryFa: summaryFa,
    }),
  };

  const moraleAdj = worked ? 2 : -2;
  const nextClub: Club = {
    ...club,
    squad: club.squad.map((p) =>
      p.id === pA.id || p.id === pB.id
        ? { ...p, morale: clamp((p.morale ?? 74) + moraleAdj, 20, 100) }
        : p
    ),
  };

  let nextRoom = upsertPairRelationship(prevRoom, updatedRel);
  nextRoom = consumeMatchdayAction(nextRoom, state.matchday);
  nextRoom = {
    ...nextRoom,
    recentLogs: appendRoomLog(nextRoom, {
      season: state.season,
      matchday: state.matchday,
      playerAId: pA.id,
      playerBId: pB.id,
      title: worked ? 'Productive Pair Meeting' : 'Meeting Breakdown',
      titleFa: worked ? 'جلسه آشتی‌کنان موفق' : 'اختلاف در جلسه مشترک',
      detail: summaryEn,
      detailFa: summaryFa,
      sentiment: worked ? 'positive' : 'negative',
    }),
  };
  nextRoom = buildPersistentDressingRoom(nextClub, nextRoom, state.season, state.matchday);

  return {
    state: {
      ...state,
      clubs: { ...state.clubs, [club.id]: nextClub },
      dressingRoom: nextRoom,
    },
    success: worked,
    delta,
    messageEn: summaryEn,
    messageFa: summaryFa,
  };
}

/**
 * Manager Action 3: Team-Building Activities (Dinner, Outing, Group Games, Training Bonding).
 */
export function organizeTeamBuilding(
  state: CareerState,
  activityId: TeamBuildingActivityId,
  rng: () => number = Math.random
): RelationshipActionResult {
  const club = state.clubs[state.userClubId];
  const prevRoom = buildPersistentDressingRoom(club, state.dressingRoom, state.season, state.matchday);
  if (prevRoom.lastTeamBuildingMatchday === state.matchday) {
    const err = `A team-building activity was already held on Matchday ${state.matchday}.`;
    return {
      state,
      success: false,
      messageEn: err,
      messageFa: `در هفته ${state.matchday} قبلاً یک برنامه تیم‌سازی برگزار شده است.`,
      error: err,
    };
  }

  const meta = TEAM_BUILDING_ACTIVITIES.find((a) => a.id === activityId) ?? TEAM_BUILDING_ACTIVITIES[0];
  if (club.budget < meta.cost) {
    const err = `Insufficient club budget for ${meta.labelEn}.`;
    return {
      state,
      success: false,
      messageEn: err,
      messageFa: `بودجه باشگاه برای ${meta.labelFa} کافی نیست.`,
      error: err,
    };
  }

  const squadMap = new Map(club.squad.map((p) => [p.id, p]));
  let boostedCount = 0;

  // Boost up to maxPairs relationships (prioritizing neutral/tension pairs & starters)
  const sortedRels = [...prevRoom.relationships].sort((a, b) => {
    const la = getRelationshipLevel(a);
    const lb = getRelationshipLevel(b);
    // Prioritize pairs in 25..78 range that benefit most from group bonding
    const scoreA = la >= 25 && la <= 78 ? 100 - Math.abs(52 - la) : 20;
    const scoreB = lb >= 25 && lb <= 78 ? 100 - Math.abs(52 - lb) : 20;
    return scoreB - scoreA;
  });

  const nextRels = prevRoom.relationships.map((r) => ({ ...r }));
  const pickedIds = new Set(sortedRels.slice(0, meta.maxPairs).map((r) => r.id));

  for (let i = 0; i < nextRels.length; i++) {
    const rel = nextRels[i];
    if (!pickedIds.has(rel.id)) continue;
    const pA = squadMap.get(rel.playerAId);
    const pB = squadMap.get(rel.playerBId);
    if (!pA || !pB) continue;

    const cur = getRelationshipLevel(rel);
    // Serious conflicts aren't fixed by dinner alone — small +1/+2 nudge only
    const delta = cur <= 15 ? 2 : meta.relGain + (rng() < 0.35 ? 1 : 0);
    const nextLevel = clamp(cur + delta, 0, 100);
    const compat = computePersonalityCompatibility(pA, pB);

    nextRels[i] = {
      ...rel,
      level: nextLevel,
      strength: Math.max(1, nextLevel),
      chemistry: computePairChemistry(
        nextLevel,
        rel.sharedMatches ?? 0,
        rel.pairTrainingSessions ?? 0,
        compat.score,
        pA.position === pB.position
      ),
      status: levelToRelationshipStatus(nextLevel),
      kind: levelToKind(nextLevel, rel.isMentorship),
      causeTag: cur < 50 && nextLevel >= 50 ? 'team-building' : rel.causeTag,
      history: appendHistory(rel, {
        season: state.season,
        matchday: state.matchday,
        delta,
        type: 'action',
        summary: `${meta.labelEn} improved squad bonding (+${delta}).`,
        summaryFa: `${meta.labelFa} صمیمیت بین این دو بازیکن را افزایش داد (+${delta}).`,
      }),
    };
    boostedCount++;
  }

  const nextSquad = club.squad.map((p) => ({
    ...p,
    morale: clamp((p.morale ?? 74) + meta.moraleGain, 20, 100),
    fatigue: p.injury ? p.fatigue : clamp((p.fatigue ?? 18) + meta.fatigueDelta, 0, 98),
  }));

  const nextClub: Club = {
    ...club,
    budget: club.budget - meta.cost,
    squad: nextSquad,
  };

  const financeEntry: FinanceRecord | null =
    meta.cost > 0
      ? {
          id: `fin-tb-${state.season}-${state.matchday}-${activityId}`,
          matchday: state.matchday,
          season: state.season,
          category: 'Club Upgrade',
          description: `${meta.labelEn} (Squad Bonding)`,
          amount: -meta.cost,
        }
      : null;

  const summaryEn = `${meta.labelEn} lifted squad morale (+${meta.moraleGain}) and strengthened ${boostedCount} connections.`;
  const summaryFa = `${meta.labelFa} روحیه تیم را (+${meta.moraleGain}) بالا برد و ${boostedCount} رابطه را تقویت کرد.`;

  const updatedRoom = buildPersistentDressingRoom(
    nextClub,
    {
      ...prevRoom,
      relationships: nextRels,
      lastTeamBuildingMatchday: state.matchday,
      recentLogs: appendRoomLog(prevRoom, {
        season: state.season,
        matchday: state.matchday,
        title: meta.labelEn,
        titleFa: meta.labelFa,
        detail: summaryEn,
        detailFa: summaryFa,
        sentiment: 'positive',
      }),
    },
    state.season,
    state.matchday
  );

  return {
    state: {
      ...state,
      clubs: { ...state.clubs, [club.id]: nextClub },
      finances: financeEntry ? [financeEntry, ...state.finances] : state.finances,
      dressingRoom: updatedRoom,
    },
    success: true,
    delta: meta.relGain,
    messageEn: summaryEn,
    messageFa: summaryFa,
  };
}

/**
 * Manager Action 4: Pair Training (assign two players to train together + run immediate drill).
 */
export function assignPairTraining(
  state: CareerState,
  playerAId: string,
  playerBId: string,
  runDrillNow = true,
  rng: () => number = Math.random
): RelationshipActionResult {
  const club = state.clubs[state.userClubId];
  const prevRoom = buildPersistentDressingRoom(club, state.dressingRoom, state.season, state.matchday);

  const pA = club.squad.find((p) => p.id === playerAId);
  const pB = club.squad.find((p) => p.id === playerBId);
  if (!pA || !pB || pA.id === pB.id) {
    return { state, success: false, messageEn: 'Invalid players.', messageFa: 'بازیکنان نامعتبر.', error: 'Invalid players.' };
  }
  if (pA.injury || pB.injury) {
    const err = 'Both players must be fit to complete pair training.';
    return {
      state,
      success: false,
      messageEn: err,
      messageFa: 'هر دو بازیکن برای تمرین دونفره باید آماده و بدون مصدومیت باشند.',
      error: err,
    };
  }

  const key = makePairKey(pA.id, pB.id);
  const existingEntries = prevRoom.activePairTraining ?? [];
  const alreadyAssigned = existingEntries.some((pt) => makePairKey(pt.playerAId, pt.playerBId) === key);

  if (!alreadyAssigned && existingEntries.length >= 2) {
    // Replace the oldest pair training slot cleanly
    existingEntries.pop();
  }

  let nextActivePairs: PairTrainingEntry[] = alreadyAssigned
    ? existingEntries
    : [
        {
          playerAId: pA.id,
          playerBId: pB.id,
          sessionsDone: 0,
          assignedMatchday: state.matchday,
        },
        ...existingEntries.filter((pt) => makePairKey(pt.playerAId, pt.playerBId) !== key),
      ];

  const rel = getOrBuildPairRelationship(club, prevRoom, pA.id, pB.id, state.season, state.matchday);
  if (!rel) return { state, success: false, messageEn: 'Pair not found.', messageFa: 'رابطه یافت نشد.', error: 'Pair not found.' };

  if (!runDrillNow) {
    const nextRoom = buildPersistentDressingRoom(
      club,
      upsertPairRelationship({ ...prevRoom, activePairTraining: nextActivePairs }, rel),
      state.season,
      state.matchday
    );
    return {
      state: { ...state, dressingRoom: nextRoom },
      success: true,
      delta: 0,
      messageEn: `${pA.name} & ${pB.name} are now assigned to ongoing pair training.`,
      messageFa: `${pA.name} و ${pB.name} برای تمرین مشترک منظم انتخاب شدند.`,
    };
  }

  if (getActionsRemaining(prevRoom, state.matchday) <= 0) {
    const err = `Daily relationship action limit (${MAX_PAIR_ACTIONS_PER_MATCHDAY}) reached for Matchday ${state.matchday}.`;
    return { state, success: false, messageEn: err, messageFa: `سقف ${MAX_PAIR_ACTIONS_PER_MATCHDAY} اقدام مدیریتی برای هفته ${state.matchday} تکمیل شده است.`, error: err };
  }
  if (rel.lastActionMatchday === state.matchday) {
    const err = `${pA.name} & ${pB.name} already completed a relationship action this matchday.`;
    return { state, success: false, messageEn: err, messageFa: `در این هفته قبلاً اقدام مشترکی برای این دو بازیکن ثبت شده است.`, error: err };
  }

  const compat = computePersonalityCompatibility(pA, pB);
  const curLevel = getRelationshipLevel(rel);
  const tA = ensurePlayerTraits(pA);
  const tB = ensurePlayerTraits(pB);

  const stubbornClash =
    curLevel <= 22 && (tA.includes('aggressive') || tB.includes('aggressive')) && rng() < 0.35;

  const delta = stubbornClash
    ? 1
    : compat.score >= 70
      ? 6
      : compat.score >= 50
        ? 4
        : 3;

  const nextLevel = clamp(curLevel + delta, 0, 100);
  const nextSessions = (rel.pairTrainingSessions ?? 0) + 1;
  const nextChem = computePairChemistry(
    nextLevel,
    rel.sharedMatches ?? 0,
    nextSessions,
    compat.score,
    pA.position === pB.position
  );

  nextActivePairs = nextActivePairs.map((pt) =>
    makePairKey(pt.playerAId, pt.playerBId) === key
      ? { ...pt, sessionsDone: pt.sessionsDone + 1 }
      : pt
  );

  const summaryEn = stubbornClash
    ? `${pA.name} & ${pB.name} trained together reluctantly (+${delta} level, +chemistry).`
    : `${pA.name} & ${pB.name} built sharper passing chemistry in pair training (+${delta}).`;
  const summaryFa = stubbornClash
    ? `${pA.name} و ${pB.name} با احتیاط در تمرین دونفره شرکت کردند (+${delta}).`
    : `تمرین مشترک ${pA.name} و ${pB.name} هماهنگی تاکتیکی و رابطه آن‌ها را بهبود داد (+${delta}).`;

  const updatedRel: PlayerRelationship = {
    ...rel,
    level: nextLevel,
    strength: Math.max(1, nextLevel),
    chemistry: nextChem,
    status: levelToRelationshipStatus(nextLevel),
    kind: levelToKind(nextLevel, rel.isMentorship),
    pairTrainingSessions: nextSessions,
    lastActionMatchday: state.matchday,
    causeTag: nextLevel >= 65 && curLevel < 65 ? 'pair-training' : rel.causeTag,
    history: appendHistory(rel, {
      season: state.season,
      matchday: state.matchday,
      delta,
      type: 'training',
      summary: summaryEn,
      summaryFa: summaryFa,
    }),
  };

  const nextClub: Club = {
    ...club,
    squad: club.squad.map((p) =>
      p.id === pA.id || p.id === pB.id
        ? {
            ...p,
            sharpness: clamp((p.sharpness ?? 80) + 3, 40, 100),
            fatigue: clamp((p.fatigue ?? 18) + 2, 0, 98),
          }
        : p
    ),
  };

  let nextRoom = upsertPairRelationship(
    { ...prevRoom, activePairTraining: nextActivePairs },
    updatedRel
  );
  nextRoom = consumeMatchdayAction(nextRoom, state.matchday);
  nextRoom = {
    ...nextRoom,
    recentLogs: appendRoomLog(nextRoom, {
      season: state.season,
      matchday: state.matchday,
      playerAId: pA.id,
      playerBId: pB.id,
      title: 'Pair Training Drill',
      titleFa: 'تمرین تخصصی دونفره',
      detail: summaryEn,
      detailFa: summaryFa,
      sentiment: 'positive',
    }),
  };
  nextRoom = buildPersistentDressingRoom(nextClub, nextRoom, state.season, state.matchday);

  return {
    state: {
      ...state,
      clubs: { ...state.clubs, [club.id]: nextClub },
      dressingRoom: nextRoom,
    },
    success: true,
    delta,
    messageEn: summaryEn,
    messageFa: summaryFa,
  };
}

/**
 * Manager Action 5: Leadership Intervention — ask captain or respected senior player to mediate.
 */
export function requestLeadershipIntervention(
  state: CareerState,
  playerAId: string,
  playerBId: string,
  mediatorId?: string,
  rng: () => number = Math.random
): RelationshipActionResult {
  const club = state.clubs[state.userClubId];
  const prevRoom = buildPersistentDressingRoom(club, state.dressingRoom, state.season, state.matchday);
  if (getActionsRemaining(prevRoom, state.matchday) <= 0) {
    const err = `Daily relationship action limit (${MAX_PAIR_ACTIONS_PER_MATCHDAY}) reached for Matchday ${state.matchday}.`;
    return { state, success: false, messageEn: err, messageFa: `سقف ${MAX_PAIR_ACTIONS_PER_MATCHDAY} اقدام مدیریتی برای هفته ${state.matchday} تکمیل شده است.`, error: err };
  }

  const pA = club.squad.find((p) => p.id === playerAId);
  const pB = club.squad.find((p) => p.id === playerBId);
  if (!pA || !pB || pA.id === pB.id) {
    return { state, success: false, messageEn: 'Invalid players.', messageFa: 'بازیکنان نامعتبر.', error: 'Invalid players.' };
  }

  const candidateMediators = club.squad.filter((p) => p.id !== pA.id && p.id !== pB.id);
  const captain = candidateMediators.find((p) => p.id === prevRoom.captainId);
  const chosenMediator =
    (mediatorId ? candidateMediators.find((p) => p.id === mediatorId) : undefined) ??
    captain ??
    [...candidateMediators].sort((a, b) => b.age + b.rating - (a.age + a.rating))[0];

  if (!chosenMediator) {
    return {
      state,
      success: false,
      messageEn: 'No eligible senior mediator available.',
      messageFa: 'بازیکن باتجربه‌ای برای میانجی‌گری در دسترس نیست.',
      error: 'No mediator available.',
    };
  }

  const rel = getOrBuildPairRelationship(club, prevRoom, pA.id, pB.id, state.season, state.matchday);
  if (!rel) return { state, success: false, messageEn: 'Pair not found.', messageFa: 'رابطه یافت نشد.', error: 'Pair not found.' };

  if (rel.lastActionMatchday === state.matchday) {
    const err = `${pA.name} & ${pB.name} already had a relationship intervention this matchday.`;
    return { state, success: false, messageEn: err, messageFa: `در این هفته قبلاً مداخله‌ای برای این دو بازیکن انجام شده است.`, error: err };
  }

  const medTraits = ensurePlayerTraits(chosenMediator);
  const isCaptain = chosenMediator.id === prevRoom.captainId;
  const leadershipPower =
    (isCaptain ? 3 : 1) +
    (medTraits.includes('leadership-oriented') || medTraits.includes('professional') ? 3 : 1) +
    (chosenMediator.age >= 28 ? 2 : 0) +
    (chosenMediator.rating >= 80 ? 2 : 0);

  const curLevel = getRelationshipLevel(rel);
  const successProb = clamp(0.6 + leadershipPower * 0.035, 0.55, 0.96);
  const worked = rng() < successProb;
  const delta = worked
    ? Math.min(11, 5 + Math.round(leadershipPower * 0.5))
    : 1;

  const nextLevel = clamp(curLevel + delta, 0, 100);
  const compat = computePersonalityCompatibility(pA, pB);

  const summaryEn = worked
    ? `${isCaptain ? 'Captain ' : ''}${chosenMediator.name} stepped in to mediate between ${pA.name} & ${pB.name} (+${delta}).`
    : `${chosenMediator.name} calmed things down slightly between ${pA.name} & ${pB.name} (+${delta}).`;
  const summaryFa = worked
    ? `${isCaptain ? 'کاپیتان ' : ''}${chosenMediator.name} با میانجی‌گری تنش بین ${pA.name} و ${pB.name} را کاهش داد (+${delta}).`
    : `${chosenMediator.name} توانست فضای بین ${pA.name} و ${pB.name} را کمی آرام‌تر کند (+${delta}).`;

  const updatedRel: PlayerRelationship = {
    ...rel,
    level: nextLevel,
    strength: Math.max(1, nextLevel),
    chemistry: computePairChemistry(
      nextLevel,
      rel.sharedMatches ?? 0,
      rel.pairTrainingSessions ?? 0,
      compat.score,
      pA.position === pB.position
    ),
    status: levelToRelationshipStatus(nextLevel),
    kind: levelToKind(nextLevel, rel.isMentorship),
    lastActionMatchday: state.matchday,
    refusedUntilMatchday: undefined,
    history: appendHistory(rel, {
      season: state.season,
      matchday: state.matchday,
      delta,
      type: 'action',
      summary: summaryEn,
      summaryFa: summaryFa,
    }),
  };

  let nextRoom = upsertPairRelationship(prevRoom, updatedRel);
  nextRoom = consumeMatchdayAction(nextRoom, state.matchday);
  nextRoom = {
    ...nextRoom,
    recentLogs: appendRoomLog(nextRoom, {
      season: state.season,
      matchday: state.matchday,
      playerAId: pA.id,
      playerBId: pB.id,
      title: 'Leadership Mediation',
      titleFa: 'میانجی‌گری کاپیتان/باتجربه',
      detail: summaryEn,
      detailFa: summaryFa,
      sentiment: 'positive',
    }),
  };
  nextRoom = buildPersistentDressingRoom(club, nextRoom, state.season, state.matchday);

  return {
    state: {
      ...state,
      dressingRoom: nextRoom,
    },
    success: worked,
    delta,
    messageEn: summaryEn,
    messageFa: summaryFa,
  };
}

/**
 * Medical Room Integration: teammates/friends visit and support an injured player.
 */
export function sendTeammateSupport(
  state: CareerState,
  injuredPlayerId: string,
  supporterId?: string
): RelationshipActionResult {
  const club = state.clubs[state.userClubId];
  const prevRoom = buildPersistentDressingRoom(club, state.dressingRoom, state.season, state.matchday);
  const injured = club.squad.find((p) => p.id === injuredPlayerId);
  if (!injured || !injured.injury) {
    return { state, success: false, messageEn: 'Player is not injured.', messageFa: 'بازیکن مصدوم نیست.', error: 'Not injured.' };
  }

  if (prevRoom.lastSupportedInjuredMatchday?.[injured.id] === state.matchday) {
    const err = `${injured.name} already received teammate support on Matchday ${state.matchday}.`;
    return {
      state,
      success: false,
      messageEn: err,
      messageFa: `در هفته ${state.matchday} هم‌تیمی‌ها از ${injured.name} حمایت کرده‌اند.`,
      error: err,
    };
  }

  const healthy = club.squad.filter((p) => p.id !== injured.id && !p.injury);
  if (healthy.length === 0) {
    return { state, success: false, messageEn: 'No fit teammates available.', messageFa: 'هم‌تیمی آماده‌ای در دسترس نیست.', error: 'No supporter.' };
  }

  let supporter = supporterId ? healthy.find((p) => p.id === supporterId) : undefined;
  if (!supporter) {
    // Prefer closest friend or captain
    let bestScore = -1;
    for (const cand of healthy) {
      const pair = prevRoom.relationships.find(
        (r) => makePairKey(r.playerAId, r.playerBId) === makePairKey(cand.id, injured.id)
      );
      const s =
        (pair ? getRelationshipLevel(pair) : 50) +
        (cand.id === prevRoom.captainId ? 20 : 0) +
        (cand.nationality === injured.nationality ? 12 : 0);
      if (s > bestScore) {
        bestScore = s;
        supporter = cand;
      }
    }
  }
  supporter = supporter ?? healthy[0];

  const rel = getOrBuildPairRelationship(club, prevRoom, supporter.id, injured.id, state.season, state.matchday)!;
  const compat = computePersonalityCompatibility(supporter, injured);
  const delta = 5;
  const nextLevel = clamp(getRelationshipLevel(rel) + delta, 0, 100);

  const summaryEn = `${supporter.name} visited ${injured.name} in the medical room, lifting spirits (+${delta}).`;
  const summaryFa = `${supporter.name} در بخش پزشکی از ${injured.name} حمایت کرد و روحیه‌اش را بالا برد (+${delta}).`;

  const updatedRel: PlayerRelationship = {
    ...rel,
    level: nextLevel,
    strength: Math.max(1, nextLevel),
    chemistry: computePairChemistry(
      nextLevel,
      rel.sharedMatches ?? 0,
      rel.pairTrainingSessions ?? 0,
      compat.score,
      supporter.position === injured.position
    ),
    status: levelToRelationshipStatus(nextLevel),
    kind: levelToKind(nextLevel, rel.isMentorship),
    causeTag: nextLevel >= 65 ? 'injury-support' : rel.causeTag,
    history: appendHistory(rel, {
      season: state.season,
      matchday: state.matchday,
      delta,
      type: 'medical',
      summary: summaryEn,
      summaryFa: summaryFa,
    }),
  };

  const nextClub: Club = {
    ...club,
    squad: club.squad.map((p) =>
      p.id === injured.id
        ? { ...p, morale: clamp((p.morale ?? 72) + 5, 20, 100) }
        : p.id === supporter!.id
          ? { ...p, morale: clamp((p.morale ?? 74) + 2, 20, 100) }
          : p
    ),
  };

  let nextRoom = upsertPairRelationship(
    {
      ...prevRoom,
      lastSupportedInjuredMatchday: {
        ...(prevRoom.lastSupportedInjuredMatchday ?? {}),
        [injured.id]: state.matchday,
      },
      recentLogs: appendRoomLog(prevRoom, {
        season: state.season,
        matchday: state.matchday,
        playerAId: supporter.id,
        playerBId: injured.id,
        title: 'Teammate Medical Support',
        titleFa: 'حمایت هم‌تیمی در مصدومیت',
        detail: summaryEn,
        detailFa: summaryFa,
        sentiment: 'positive',
      }),
    },
    updatedRel
  );
  nextRoom = buildPersistentDressingRoom(nextClub, nextRoom, state.season, state.matchday);

  return {
    state: {
      ...state,
      clubs: { ...state.clubs, [club.id]: nextClub },
      dressingRoom: nextRoom,
    },
    success: true,
    delta,
    messageEn: summaryEn,
    messageFa: summaryFa,
  };
}

/**
 * Resolves a manager's choice on an active dynamic relationship event.
 */
export function resolveRelationshipEventChoice(
  state: CareerState,
  eventId: string,
  choiceId: string,
  rng: () => number = Math.random
): RelationshipActionResult {
  const club = state.clubs[state.userClubId];
  const prevRoom = buildPersistentDressingRoom(club, state.dressingRoom, state.season, state.matchday);
  const ev = (prevRoom.activeEvents ?? []).find((e) => e.id === eventId);
  if (!ev) {
    return { state, success: false, messageEn: 'Event not found.', messageFa: 'رویداد یافت نشد.', error: 'Event not found.' };
  }
  const choice = ev.choices.find((c) => c.id === choiceId) ?? ev.choices[0];
  const pA = club.squad.find((p) => p.id === ev.playerAId);
  const pB = club.squad.find((p) => p.id === ev.playerBId);
  if (!pA || !pB) {
    return {
      state: {
        ...state,
        dressingRoom: {
          ...prevRoom,
          activeEvents: (prevRoom.activeEvents ?? []).filter((e) => e.id !== eventId),
        },
      },
      success: true,
      messageEn: 'Event cleared.',
      messageFa: 'رویداد بسته شد.',
    };
  }

  const rel = getOrBuildPairRelationship(club, prevRoom, pA.id, pB.id, state.season, state.matchday)!;
  const compat = computePersonalityCompatibility(pA, pB);
  const curLevel = getRelationshipLevel(rel);

  let delta = 4;
  let moraleDelta = 2;
  let nextCause = rel.causeTag;

  if (choice.tone === 'captain') {
    delta = 7;
    moraleDelta = 3;
  } else if (choice.tone === 'mediate') {
    delta = compat.score >= 45 ? 6 : 3;
    moraleDelta = 2;
  } else if (choice.tone === 'supportive') {
    delta = ev.kind === 'friendship-bloom' || ev.kind === 'match-understanding' || ev.kind === 'injury-visit' ? 6 : 5;
    moraleDelta = 3;
    if (ev.kind === 'friendship-bloom') nextCause = 'victory-bonding';
    if (ev.kind === 'match-understanding') nextCause = 'on-pitch-partnership';
  } else {
    // 'firm'
    if (rng() < 0.3 && curLevel < 38) {
      delta = -4;
      moraleDelta = -3;
    } else {
      delta = 4;
      moraleDelta = 1;
    }
  }

  const nextLevel = clamp(curLevel + delta, 0, 100);
  const summaryEn = `${ev.title}: ${choice.label} (${delta >= 0 ? '+' : ''}${delta} for ${pA.name} & ${pB.name}).`;
  const summaryFa = `${ev.titleFa}: ${choice.labelFa} (${delta >= 0 ? '+' : ''}${delta} برای ${pA.name} و ${pB.name}).`;

  const updatedRel: PlayerRelationship = {
    ...rel,
    level: nextLevel,
    strength: Math.max(1, nextLevel),
    chemistry: computePairChemistry(
      nextLevel,
      rel.sharedMatches ?? 0,
      rel.pairTrainingSessions ?? 0,
      compat.score,
      pA.position === pB.position
    ),
    status: levelToRelationshipStatus(nextLevel),
    kind: levelToKind(nextLevel, rel.isMentorship),
    causeTag: nextCause,
    history: appendHistory(rel, {
      season: state.season,
      matchday: state.matchday,
      delta,
      type: 'event',
      summary: summaryEn,
      summaryFa: summaryFa,
    }),
  };

  const nextClub: Club = {
    ...club,
    squad: club.squad.map((p) =>
      p.id === pA.id || p.id === pB.id
        ? { ...p, morale: clamp((p.morale ?? 74) + moraleDelta, 20, 100) }
        : p
    ),
  };

  let nextRoom = upsertPairRelationship(
    {
      ...prevRoom,
      activeEvents: (prevRoom.activeEvents ?? []).filter((e) => e.id !== eventId),
      recentLogs: appendRoomLog(prevRoom, {
        season: state.season,
        matchday: state.matchday,
        playerAId: pA.id,
        playerBId: pB.id,
        title: ev.title,
        titleFa: ev.titleFa,
        detail: summaryEn,
        detailFa: summaryFa,
        sentiment: delta >= 0 ? 'positive' : 'negative',
      }),
    },
    updatedRel
  );
  nextRoom = buildPersistentDressingRoom(nextClub, nextRoom, state.season, state.matchday);

  return {
    state: {
      ...state,
      clubs: { ...state.clubs, [club.id]: nextClub },
      dressingRoom: nextRoom,
    },
    success: delta >= 0,
    delta,
    messageEn: summaryEn,
    messageFa: summaryFa,
  };
}

export interface MatchRelationshipProgressionInput {
  starterIds: Set<string>;
  goalLinks?: Array<{ scorerId: string; assistId?: string }>;
  outcome: 'W' | 'D' | 'L';
  isDerby: boolean;
  winStreak?: number;
  redCardIds?: Set<string>;
  newlyInjuredIds?: string[];
  rng?: () => number;
}

/**
 * Advances natural relationship development after a matchday:
 * - On-pitch assists and shared wins build friendships & tactical chemistry
 * - Active pair training duos progress automatically
 * - Winning streaks dissolve dressing-room tension so winners stay united
 * - Unhappy bench rivals or losses can introduce realistic tensions & events
 */
export function advanceRelationshipsAfterMatch(
  state: CareerState,
  input: MatchRelationshipProgressionInput
): CareerState {
  const rng = input.rng ?? Math.random;
  const club = state.clubs[state.userClubId];
  if (!club) return state;

  const effectiveWinStreak =
    input.winStreak ??
    (input.outcome === 'W'
      ? Math.max(1, state.clubHistories?.[club.id]?.records.currentWinStreak ?? 1)
      : 0);
  const isWinningStreak = input.outcome === 'W' && effectiveWinStreak >= 2;

  let room = buildPersistentDressingRoom(club, state.dressingRoom, state.season, state.matchday, {
    winStreak: effectiveWinStreak,
  });
  const squadMap = new Map(club.squad.map((p) => [p.id, p]));
  let logs = [...(room.recentLogs ?? [])];
  const notifications = [...(state.notifications ?? [])];

  // 1. Goal-assist chemistry links
  for (const link of input.goalLinks ?? []) {
    if (!link.assistId || link.assistId === link.scorerId) continue;
    const scorer = squadMap.get(link.scorerId);
    const assister = squadMap.get(link.assistId);
    if (!scorer || !assister) continue;
    const rel = getOrBuildPairRelationship(club, room, scorer.id, assister.id, state.season, state.matchday);
    if (!rel) continue;
    const delta = input.outcome === 'W' ? 4 : 3;
    const nextLevel = clamp(getRelationshipLevel(rel) + delta, 0, 100);
    const compat = computePersonalityCompatibility(scorer, assister);
    const sharedMatches = (rel.sharedMatches ?? 0) + 1;
    const updated: PlayerRelationship = {
      ...rel,
      level: nextLevel,
      strength: Math.max(1, nextLevel),
      sharedMatches,
      chemistry: computePairChemistry(
        nextLevel,
        sharedMatches,
        rel.pairTrainingSessions ?? 0,
        compat.score,
        scorer.position === assister.position
      ),
      status: levelToRelationshipStatus(nextLevel),
      kind: levelToKind(nextLevel, rel.isMentorship),
      causeTag: 'on-pitch-partnership',
      history: appendHistory(rel, {
        season: state.season,
        matchday: state.matchday,
        delta,
        type: 'match',
        summary: `${assister.name} assisted ${scorer.name} in match action (+${delta}).`,
        summaryFa: `پاس گل ${assister.name} به ${scorer.name} درک متقابلشان را افزایش داد (+${delta}).`,
      }),
    };
    room = upsertPairRelationship(room, updated);
  }

  // 2. Shared matches, win bonding & winning-streak tension resolution across all squad pairs
  let healedConflictsCount = 0;
  const nextRels = room.relationships.map((rel) => {
    const pA = squadMap.get(rel.playerAId);
    const pB = squadMap.get(rel.playerBId);
    if (!pA || !pB) return rel;

    const bothPlayed = input.starterIds.has(pA.id) && input.starterIds.has(pB.id);
    const compat = computePersonalityCompatibility(pA, pB);
    let level = getRelationshipLevel(rel);
    let sharedMatches = rel.sharedMatches ?? 0;
    let delta = 0;
    let nextCause = rel.causeTag;
    let resolvedConflict = false;
    let nextHistory = rel.history;
    let nextRefused = rel.refusedUntilMatchday;

    if (bothPlayed) {
      sharedMatches += 1;
      if (input.outcome === 'W') {
        delta = input.isDerby ? 3 : 2;
        if (level < 60 && compat.score >= 60) nextCause = 'victory-bonding';
      } else if (input.outcome === 'D') {
        delta = 1;
      } else if (level <= 42 || (input.redCardIds?.has(pA.id) || input.redCardIds?.has(pB.id))) {
        delta = -2;
        nextCause = 'match-disagreement';
      }
    } else if (isWinningStreak) {
      delta = 1;
    } else if (
      input.outcome !== 'W' &&
      pA.position === pB.position &&
      (input.starterIds.has(pA.id) !== input.starterIds.has(pB.id)) &&
      ((pA.morale ?? 74) < 58 || (pB.morale ?? 74) < 58) &&
      rng() < 0.45
    ) {
      delta = -2;
      nextCause = 'playing-time';
    }

    // Winning streak (2+ consecutive wins) eliminates all dressing-room tension & conflict across the squad
    if (isWinningStreak && (level <= 42 || rel.kind === 'conflict')) {
      const targetFloor = 54 + Math.min(14, (effectiveWinStreak - 1) * 3);
      const nextLevel = clamp(Math.max(level + delta + 18, targetFloor), 54, 78);
      delta = nextLevel - level;
      level = nextLevel;
      nextCause = 'victory-bonding';
      nextRefused = undefined;
      resolvedConflict = true;
      healedConflictsCount += 1;
      nextHistory = appendHistory(rel, {
        season: state.season,
        matchday: state.matchday,
        delta,
        type: 'match',
        summary: `Winning streak (${effectiveWinStreak}W) cleared dressing-room tension.`,
        summaryFa: `روند بردهای متوالی (${effectiveWinStreak} پیروزی) تنش این دو بازیکن را کاملاً برطرف کرد.`,
      });
    } else {
      if (delta === 0 && !bothPlayed) return rel;
      level = clamp(level + delta, 0, 100);
    }

    return {
      ...rel,
      level,
      strength: Math.max(1, level),
      sharedMatches,
      chemistry: computePairChemistry(
        level,
        sharedMatches,
        rel.pairTrainingSessions ?? 0,
        compat.score,
        pA.position === pB.position
      ),
      status: levelToRelationshipStatus(level),
      kind: resolvedConflict ? levelToKind(level, rel.isMentorship) : levelToKind(level, rel.isMentorship),
      causeTag: nextCause,
      refusedUntilMatchday: nextRefused,
      history: nextHistory,
    };
  });
  room = { ...room, relationships: nextRels };

  // 3. Advance active Pair Training duos automatically
  const updatedPairTraining: PairTrainingEntry[] = [];
  for (const pt of room.activePairTraining ?? []) {
    const pA = squadMap.get(pt.playerAId);
    const pB = squadMap.get(pt.playerBId);
    if (!pA || !pB) continue;
    if (!pA.injury && !pB.injury) {
      const rel = getOrBuildPairRelationship(club, room, pA.id, pB.id, state.season, state.matchday);
      if (rel) {
        const compat = computePersonalityCompatibility(pA, pB);
        const delta = compat.score >= 60 ? 3 : 2;
        const nextLevel = clamp(getRelationshipLevel(rel) + delta, 0, 100);
        const sessions = (rel.pairTrainingSessions ?? 0) + 1;
        room = upsertPairRelationship(room, {
          ...rel,
          level: nextLevel,
          strength: Math.max(1, nextLevel),
          pairTrainingSessions: sessions,
          chemistry: computePairChemistry(
            nextLevel,
            rel.sharedMatches ?? 0,
            sessions,
            compat.score,
            pA.position === pB.position
          ),
          status: levelToRelationshipStatus(nextLevel),
          kind: levelToKind(nextLevel, rel.isMentorship),
          history: appendHistory(rel, {
            season: state.season,
            matchday: state.matchday,
            delta,
            type: 'training',
            summary: `Ongoing pair training improved cohesion (+${delta}).`,
            summaryFa: `تمرینات مشترک منظم هماهنگی این دو بازیکن را بالا برد (+${delta}).`,
          }),
        });
      }
      updatedPairTraining.push({ ...pt, sessionsDone: pt.sessionsDone + 1 });
    } else {
      updatedPairTraining.push(pt);
    }
  }
  room = { ...room, activePairTraining: updatedPairTraining };

  // 4. Trigger up to 1 dynamic relationship event (max 2 pending activeEvents)
  // On a winning streak, clear any lingering conflict events so the squad stays united.
  const prevActiveEvents = [...(room.activeEvents ?? [])];
  const activeEvents = isWinningStreak
    ? prevActiveEvents.filter(
        (ev) => ev.kind !== 'refuse-cooperate' && ev.kind !== 'training-disagreement'
      )
    : prevActiveEvents;
  const clearedEventsCount = prevActiveEvents.length - activeEvents.length;

  if (isWinningStreak && (healedConflictsCount > 0 || clearedEventsCount > 0)) {
    logs = [
      {
        id: `rlog-streak-s${state.season}-md${state.matchday}`,
        season: state.season,
        matchday: state.matchday,
        title: `Winning Streak Unity (${effectiveWinStreak}W)`,
        titleFa: `همدلی کامل در روند پیروزی‌ها (${effectiveWinStreak} برد متوالی)`,
        detail: `Consecutive victories united the dressing room and cleared ${Math.max(healedConflictsCount, clearedEventsCount)} squad tension(s).`,
        detailFa: `پیروزی‌های متوالی فضای رختکن را کاملاً آرام کرد و اختلافات بازیکنان برطرف شد.`,
        sentiment: 'positive' as const,
      },
      ...logs,
    ].slice(0, 18);
  }

  if (activeEvents.length < 2 && room.relationships.length > 0 && rng() < 0.65) {
    const conflictRel = room.relationships.find(
      (r) => getRelationshipLevel(r) <= 42 && !activeEvents.some((ev) => makePairKey(ev.playerAId, ev.playerBId) === makePairKey(r.playerAId, r.playerBId))
    );
    const friendlyRel = room.relationships.find(
      (r) => getRelationshipLevel(r) >= 65 && !activeEvents.some((ev) => makePairKey(ev.playerAId, ev.playerBId) === makePairKey(r.playerAId, r.playerBId))
    );

    let newEvent: RelationshipEventItem | null = null;
    if (input.outcome !== 'W' && conflictRel && (input.outcome === 'L' || rng() < 0.6)) {
      const level = getRelationshipLevel(conflictRel);
      const isRefusal = level <= 24;
      newEvent = {
        id: `rev-${state.season}-${state.matchday}-${conflictRel.id}`,
        kind: isRefusal ? 'refuse-cooperate' : 'training-disagreement',
        playerAId: conflictRel.playerAId,
        playerBId: conflictRel.playerBId,
        playerAName: conflictRel.playerAName,
        playerBName: conflictRel.playerBName,
        season: state.season,
        matchday: state.matchday,
        title: isRefusal
          ? 'Player Refuses to Cooperate'
          : 'Training Ground Disagreement',
        titleFa: isRefusal ? 'امتناع از همکاری در تمرین' : 'درگیری لفظی در تمرین',
        description: isRefusal
          ? `${conflictRel.playerAName} refused to run passing drills with ${conflictRel.playerBName} due to unresolved tension.`
          : `${conflictRel.playerAName} and ${conflictRel.playerBName} clashed during today's session.`,
        descriptionFa: isRefusal
          ? `${conflictRel.playerAName} به دلیل تنش حل‌نشده حاضر به تمرین مشترک با ${conflictRel.playerBName} نشد.`
          : `${conflictRel.playerAName} و ${conflictRel.playerBName} در تمرین امروز دچار اختلاف شدند.`,
        choices: [
          {
            id: 'c-mediate',
            label: 'Hold Mediation Talk',
            labelFa: 'برگزاری جلسه میانجی‌گری',
            hint: 'Steady improvement if personalities cooperate',
            hintFa: 'بهبود تدریجی رابطه با گفتگوی آرام',
            tone: 'mediate',
          },
          {
            id: 'c-captain',
            label: 'Ask Captain to Step In',
            labelFa: 'ورود کاپیتان برای حل اختلاف',
            hint: 'Strong mediation led by senior leadership',
            hintFa: 'مداخله موثر با کمک کاپیتان تیم',
            tone: 'captain',
          },
          {
            id: 'c-firm',
            label: 'Demand Professionalism',
            labelFa: 'برخورد قاطع و انضباطی',
            hint: 'May enforce order or risk backlash if tension is deep',
            hintFa: 'ایجاد نظم فوری یا ریسک واکنش منفی در تنش‌های شدید',
            tone: 'firm',
          },
        ],
      };
    } else if (friendlyRel) {
      const level = getRelationshipLevel(friendlyRel);
      const isTop = level >= 80;
      newEvent = {
        id: `rev-${state.season}-${state.matchday}-${friendlyRel.id}`,
        kind: isTop ? 'friendship-bloom' : 'match-understanding',
        playerAId: friendlyRel.playerAId,
        playerBId: friendlyRel.playerBId,
        playerAName: friendlyRel.playerAName,
        playerBName: friendlyRel.playerBName,
        season: state.season,
        matchday: state.matchday,
        title: isTop ? 'Close Friendship Developing' : 'Growing On-Pitch Understanding',
        titleFa: isTop ? 'شکل‌گیری دوستی صمیمی' : 'هماهنگی رو به رشد در زمین',
        description: isTop
          ? `${friendlyRel.playerAName} and ${friendlyRel.playerBName} have become inseparable leaders in the dressing room.`
          : `${friendlyRel.playerAName} and ${friendlyRel.playerBName} showed sharp tactical chemistry in recent play.`,
        descriptionFa: isTop
          ? `${friendlyRel.playerAName} و ${friendlyRel.playerBName} به زوجی بسیار صمیمی در رختکن تبدیل شده‌اند.`
          : `${friendlyRel.playerAName} و ${friendlyRel.playerBName} هماهنگی تاکتیکی چشمگیری نشان داده‌اند.`,
        choices: [
          {
            id: 'c-praise',
            label: 'Praise Their Partnership',
            labelFa: 'تمجید از همکاری آن‌ها',
            hint: 'Boosts morale and deepens mutual trust',
            hintFa: 'افزایش روحیه و تقویت دوستی',
            tone: 'supportive',
          },
          {
            id: 'c-pair',
            label: 'Build Tactics Around Link',
            labelFa: 'تاکید تاکتیکی بر این زوج',
            hint: 'Sharpens tactical chemistry between them',
            hintFa: 'تقویت هماهنگی تاکتیکی و پاس‌کاری',
            tone: 'mediate',
          },
        ],
      };
    }

    if (newEvent) {
      activeEvents.unshift(newEvent);
      logs = [
        {
          id: `rlog-ev-${newEvent.id}`,
          season: state.season,
          matchday: state.matchday,
          playerAId: newEvent.playerAId,
          playerBId: newEvent.playerBId,
          title: newEvent.title,
          titleFa: newEvent.titleFa,
          detail: newEvent.description,
          detailFa: newEvent.descriptionFa,
          sentiment: (newEvent.kind === 'friendship-bloom' || newEvent.kind === 'match-understanding' ? 'positive' : 'negative') as 'positive' | 'negative',
        },
        ...logs,
      ].slice(0, 18);

      const notif: GameNotification = {
        id: `notif-rel-${newEvent.id}`,
        category: 'ai-manager',
        title: newEvent.title,
        titleFa: newEvent.titleFa,
        body: newEvent.description,
        bodyFa: newEvent.descriptionFa,
        season: state.season,
        matchday: state.matchday,
        read: false,
        actionTab: 'tactics',
        relatedId: newEvent.id,
      };
      if (!notifications.some((n) => n.id === notif.id)) {
        notifications.unshift(notif);
      }
    }
  }

  const finalRoom = buildPersistentDressingRoom(
    club,
    {
      ...room,
      activeEvents,
      recentLogs: logs,
    },
    state.season,
    state.matchday,
    { winStreak: effectiveWinStreak }
  );

  return {
    ...state,
    dressingRoom: finalRoom,
    notifications: notifications.slice(0, 35),
  };
}

/**
 * Balanced gameplay calculation for match simulation based on active XI relationships.
 */
export function getPairwiseMatchEffects(
  club: Club,
  dressingRoom?: DressingRoomState,
  activeIds?: string[]
): {
  chemistryMod: number;
  passingCoordBonus: number;
  disciplineRiskMod: number;
  conflictPairsOnPitch: number;
  positivePairsOnPitch: number;
} {
  const room = dressingRoom ?? buildPersistentDressingRoom(club);
  const onPitch = new Set(
    activeIds && activeIds.length > 0
      ? activeIds
      : club.squad.slice(0, 11).map((p) => p.id)
  );

  let positivePairs = 0;
  let conflictPairs = 0;
  let seriousConflicts = 0;
  let avgChemistrySum = 0;
  let pairCount = 0;

  for (const rel of room.relationships) {
    if (!onPitch.has(rel.playerAId) || !onPitch.has(rel.playerBId)) continue;
    const lvl = getRelationshipLevel(rel);
    const chem = rel.chemistry ?? lvl;
    avgChemistrySum += chem;
    pairCount++;
    if (lvl >= 60) positivePairs++;
    else if (lvl <= 15) {
      conflictPairs++;
      seriousConflicts++;
    } else if (lvl <= 42) {
      conflictPairs++;
    }
  }

  const avgPairChem = pairCount > 0 ? avgChemistrySum / pairCount : 60;
  const chemDelta = ((avgPairChem - 55) / 45) * 1.4;
  const chemistryMod = clamp(
    Number((room.chemistryBoost * 0.65 + chemDelta + positivePairs * 0.14 - conflictPairs * 0.35).toFixed(2)),
    -2.5,
    3.2
  );
  const passingCoordBonus = clamp(
    Number((positivePairs * 0.015 - conflictPairs * 0.025).toFixed(3)),
    -0.08,
    0.09
  );
  const disciplineRiskMod = clamp(
    Number((conflictPairs * 0.04 + seriousConflicts * 0.06).toFixed(2)),
    0,
    0.22
  );

  return {
    chemistryMod,
    passingCoordBonus,
    disciplineRiskMod,
    conflictPairsOnPitch: conflictPairs,
    positivePairsOnPitch: positivePairs,
  };
}

export interface RecommendedRelationshipAction {
  id: string;
  playerAId: string;
  playerBId: string;
  playerAName: string;
  playerBName: string;
  priority: 'urgent' | 'opportunity';
  titleEn: string;
  titleFa: string;
  actionHintEn: string;
  actionHintFa: string;
}

export function getRecommendedRelationshipActions(
  club: Club,
  room: DressingRoomState
): RecommendedRelationshipAction[] {
  const recs: RecommendedRelationshipAction[] = [];
  const sorted = [...room.relationships].sort((a, b) => getRelationshipLevel(a) - getRelationshipLevel(b));

  for (const rel of sorted) {
    const lvl = getRelationshipLevel(rel);
    if (lvl <= 29 && recs.length < 3) {
      recs.push({
        id: `rec-${rel.id}`,
        playerAId: rel.playerAId,
        playerBId: rel.playerBId,
        playerAName: rel.playerAName,
        playerBName: rel.playerBName,
        priority: 'urgent',
        titleEn: `${rel.playerAName} & ${rel.playerBName} (${lvl}%)`,
        titleFa: `${rel.playerAName} و ${rel.playerBName} (${lvl}٪)`,
        actionHintEn:
          lvl <= 15
            ? 'Serious conflict — use Leadership Intervention or Private Talk'
            : 'Bad relationship — Arrange a Meeting to rebuild trust',
        actionHintFa:
          lvl <= 15
            ? 'درگیری جدی — از میانجی‌گری کاپیتان یا گفتگوی خصوصی استفاده کنید'
            : 'رابطه تیره — برای رفع سوءتفاهم جلسه مشترک بگذارید',
      });
    } else if (lvl <= 42 && recs.length < 3) {
      recs.push({
        id: `rec-${rel.id}`,
        playerAId: rel.playerAId,
        playerBId: rel.playerBId,
        playerAName: rel.playerAName,
        playerBName: rel.playerBName,
        priority: 'urgent',
        titleEn: `${rel.playerAName} & ${rel.playerBName} (${lvl}%)`,
        titleFa: `${rel.playerAName} و ${rel.playerBName} (${lvl}٪)`,
        actionHintEn: 'Tension — Arrange a Meeting or Private Conversation',
        actionHintFa: 'تنش خفیف — جلسه مشترک یا گفتگوی خصوصی پیشنهاد می‌شود',
      });
    }
  }

  // Opportunity: two Starting XI players with room to become Very Good / Best Friends
  const starters = new Set(club.squad.slice(0, 11).map((p) => p.id));
  for (const rel of room.relationships) {
    if (recs.length >= 4) break;
    const lvl = getRelationshipLevel(rel);
    if (starters.has(rel.playerAId) && starters.has(rel.playerBId) && lvl >= 52 && lvl < 82) {
      recs.push({
        id: `rec-opp-${rel.id}`,
        playerAId: rel.playerAId,
        playerBId: rel.playerBId,
        playerAName: rel.playerAName,
        playerBName: rel.playerBName,
        priority: 'opportunity',
        titleEn: `${rel.playerAName} & ${rel.playerBName} (${lvl}%)`,
        titleFa: `${rel.playerAName} و ${rel.playerBName} (${lvl}٪)`,
        actionHintEn: 'Pair Training can boost their on-pitch chemistry',
        actionHintFa: 'تمرین دونفره می‌تواند هماهنگی این دو بازیکن ترکیب اصلی را بالا ببرد',
      });
    }
  }

  return recs;
}
