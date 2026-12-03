import { buildSpokenCommentaryLine } from './commentary';
import type {
  AppLanguage,
  AudioSettings,
  Club,
  LeagueId,
  LiveMatchState,
  MatchEvent,
  StandingsRow,
} from './types';

export type ChantStyle =
  | 'english-terrace'
  | 'spanish-fiesta'
  | 'german-wall'
  | 'french-ultras'
  | 'portuguese-cauldron'
  | 'turkish-cauldron';

export type CrowdReactionType =
  | 'steady'
  | 'home-explode'
  | 'away-roar'
  | 'home-groan'
  | 'home-boo'
  | 'quiet-shock'
  | 'tense-swell'
  | 'home-victory'
  | 'away-victory'
  | 'home-defeat-boo';

export type SoundCueType =
  | 'whistle-kickoff'
  | 'whistle-foul'
  | 'whistle-setpiece'
  | 'whistle-penalty'
  | 'whistle-halftime'
  | 'whistle-fulltime'
  | 'goal-home'
  | 'goal-away'
  | 'shot-save'
  | 'shot-woodwork'
  | 'shot-miss'
  | 'ball-pass'
  | 'ball-tackle'
  | 'player-shout'
  | 'pa-sub'
  | 'pa-goal'
  | 'crowd-chant'
  | 'crowd-boo'
  | 'victory-fanfare';

export interface MatchAtmosphereProfile {
  homeClubId: string;
  awayClubId: string;
  userClubId: string;
  userVenue: 'home' | 'away' | 'neutral';
  isDerby: boolean;
  isDecider: boolean;
  chantStyle: ChantStyle;
  stadiumScale: number; // 0.65 .. 1.0
  intensityBase: number; // 0.45 .. 1.0
  atmosphereLabel: string;
}

export interface EventAudioPlan {
  cues: SoundCueType[];
  crowdReaction: CrowdReactionType;
  crowdEnergy: number; // 0.2 .. 1.0
  statusMoodText: string;
  announcerText?: string;
  commentaryText?: string;
  speechPriority: number; // 0 low .. 3 critical
  speechRate: number;
  speechPitch: number;
  speechEnergyGain: number;
}

export interface SpeechVoiceLike {
  name: string;
  lang: string;
  localService?: boolean;
  default?: boolean;
}

const MALE_VOICE_HINTS = [
  'male',
  'daniel',
  'oliver',
  'arthur',
  'george',
  'ryan',
  'guy',
  'christopher',
  'eric',
  'steffan',
  'david',
  'mark',
  'brian',
  'liam',
  'thomas',
  'alex',
  'aaron',
  'farid',
  'sina',
  'reza',
  'ali',
  'amir',
];

const FEMALE_VOICE_HINTS = [
  'female',
  'samantha',
  'victoria',
  'karen',
  'zira',
  'hazel',
  'sonia',
  'libby',
  'jenny',
  'aria',
  'susan',
  'kate',
  'moira',
  'tessa',
  'dilara',
  'sara',
  'parisa',
];

export function selectMaleBroadcastVoice<T extends SpeechVoiceLike>(
  voices: readonly T[],
  lang: AppLanguage
): T | null {
  if (!voices || voices.length === 0) return null;
  const targetPrefix = lang === 'fa' ? 'fa' : 'en';
  const langMatched = voices.filter((v) => v.lang.toLowerCase().startsWith(targetPrefix));
  const pool = langMatched.length > 0 ? langMatched : lang === 'en' ? voices : [];
  if (pool.length === 0) return null;

  const scoreVoice = (v: T): number => {
    const n = v.name.toLowerCase();
    let score = 0;
    if (lang === 'en' && v.lang.toLowerCase().includes('en-gb')) score += 12;
    if (lang === 'fa' && v.lang.toLowerCase().includes('fa-ir')) score += 15;
    if (MALE_VOICE_HINTS.some((hint) => n.includes(hint))) score += 40;
    if (FEMALE_VOICE_HINTS.some((hint) => n.includes(hint))) score -= 45;
    if (n.includes('natural') || n.includes('neural') || n.includes('online')) score += 18;
    if (n.includes('google') || n.includes('microsoft')) score += 8;
    if (v.default) score += 2;
    return score;
  };

  return [...pool].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] ?? null;
}

export function getSpeechDynamicsForEvent(
  type: MatchEvent['type'],
  lang: AppLanguage = 'en',
  isUserPositive = false,
  isLateDrama = false
): { priority: number; rate: number; pitch: number; energyGain: number } {
  const isFa = lang === 'fa';
  switch (type) {
    case 'goal':
      return {
        priority: 3,
        rate: isFa ? (isLateDrama ? 1.24 : 1.18) : isLateDrama ? 1.3 : 1.24,
        pitch: isUserPositive ? 0.98 : 0.92,
        energyGain: 1.0,
      };
    case 'penalty':
      return {
        priority: 3,
        rate: isFa ? 1.16 : 1.22,
        pitch: 0.95,
        energyGain: 0.98,
      };
    case 'fulltime':
      return {
        priority: 3,
        rate: isFa ? 1.12 : 1.16,
        pitch: 0.93,
        energyGain: 0.95,
      };
    case 'save':
    case 'woodwork':
      return {
        priority: 2,
        rate: isFa ? 1.16 : 1.2,
        pitch: 0.94,
        energyGain: 0.92,
      };
    case 'kickoff':
    case 'halftime':
      return {
        priority: 2,
        rate: isFa ? 1.05 : 1.1,
        pitch: 0.88,
        energyGain: 0.85,
      };
    case 'miss':
    case 'yellow':
    case 'tackle':
      return {
        priority: 1,
        rate: isFa ? 1.08 : 1.12,
        pitch: 0.89,
        energyGain: 0.82,
      };
    case 'substitution':
      return {
        priority: 1,
        rate: 0.96,
        pitch: 0.84,
        energyGain: 0.82,
      };
    default:
      return {
        priority: 0,
        rate: 1.05,
        pitch: 0.88,
        energyGain: 0.78,
      };
  }
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  muted: false,
  crowd: 78,
  commentary: 65,
  announcer: 70,
  referee: 80,
  sfx: 82,
  music: 45,
};

export function clampVolume(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(100, Math.round(v)));
}

export function normalizeAudioSettings(partial?: Partial<AudioSettings> | null): AudioSettings {
  return {
    muted: Boolean(partial?.muted ?? DEFAULT_AUDIO_SETTINGS.muted),
    crowd: clampVolume(partial?.crowd ?? DEFAULT_AUDIO_SETTINGS.crowd),
    commentary: clampVolume(partial?.commentary ?? DEFAULT_AUDIO_SETTINGS.commentary),
    announcer: clampVolume(partial?.announcer ?? DEFAULT_AUDIO_SETTINGS.announcer),
    referee: clampVolume(partial?.referee ?? DEFAULT_AUDIO_SETTINGS.referee),
    sfx: clampVolume(partial?.sfx ?? DEFAULT_AUDIO_SETTINGS.sfx),
    music: clampVolume(partial?.music ?? DEFAULT_AUDIO_SETTINGS.music),
  };
}

const DERBY_PAIRS: [string, string][] = [
  ['ars', 'tot'],
  ['ars', 'che'],
  ['ars', 'mun'],
  ['liv', 'mun'],
  ['liv', 'mci'],
  ['mci', 'mun'],
  ['che', 'tot'],
  ['che', 'whu'],
  ['rma', 'fcb'],
  ['rma', 'atm'],
  ['fcb', 'atm'],
  ['bet', 'sev'],
  ['ath', 'rso'],
  ['fcbm', 'bvb'],
  ['bvb', 'b04'],
  ['fcbm', 'rbl'],
  ['psg', 'om'],
  ['psg', 'ol'],
  ['ol', 'om'],
  ['slb', 'scp'],
  ['slb', 'fcp'],
  ['scp', 'fcp'],
  ['gs', 'fb'],
  ['gs', 'bjk'],
  ['fb', 'bjk'],
  ['ts', 'gs'],
];

export function isClubDerby(clubA: string, clubB: string): boolean {
  return DERBY_PAIRS.some(
    ([a, b]) => (a === clubA && b === clubB) || (a === clubB && b === clubA)
  );
}

export function getChantStyleForLeague(leagueId: LeagueId): ChantStyle {
  switch (leagueId) {
    case 'premier-league':
      return 'english-terrace';
    case 'la-liga':
      return 'spanish-fiesta';
    case 'bundesliga':
      return 'german-wall';
    case 'ligue-1':
      return 'french-ultras';
    case 'liga-portugal':
      return 'portuguese-cauldron';
    case 'super-lig':
      return 'turkish-cauldron';
  }
}

export function getMatchAtmosphereProfile(
  homeClub: Club,
  awayClub: Club,
  userClubId: string,
  standings: StandingsRow[] = [],
  matchday = 1,
  totalMatchdays = 18
): MatchAtmosphereProfile {
  const userVenue: 'home' | 'away' | 'neutral' =
    homeClub.id === userClubId ? 'home' : awayClub.id === userClubId ? 'away' : 'neutral';

  const isDerby = isClubDerby(homeClub.id, awayClub.id);
  const homeRank = standings.find((r) => r.clubId === homeClub.id)?.rank ?? 5;
  const awayRank = standings.find((r) => r.clubId === awayClub.id)?.rank ?? 5;
  const isLateSeason = matchday >= Math.max(12, totalMatchdays - 4);
  const isDecider =
    (isLateSeason && (homeRank <= 3 || awayRank <= 3)) ||
    (homeRank <= 2 && awayRank <= 2 && matchday >= 6);

  const stadiumScale = Math.max(
    0.65,
    Math.min(1.0, 0.65 + Math.max(0, homeClub.baseOvr - 70) * 0.022)
  );

  let intensityBase = 0.52 + (stadiumScale - 0.65) * 0.45;
  if (isDerby) intensityBase += 0.24;
  if (isDecider) intensityBase += 0.16;
  intensityBase = Math.max(0.45, Math.min(1.0, Number(intensityBase.toFixed(2))));

  const atmosphereLabel =
    isDerby && isDecider
      ? 'Electric Title Derby'
      : isDerby
        ? 'Fierce Rivalry'
        : isDecider
          ? 'High-Stakes Decider'
          : stadiumScale >= 0.9
            ? 'Packed Fortress'
            : 'Matchday Crowd';

  return {
    homeClubId: homeClub.id,
    awayClubId: awayClub.id,
    userClubId,
    userVenue,
    isDerby,
    isDecider,
    chantStyle: getChantStyleForLeague(homeClub.leagueId),
    stadiumScale,
    intensityBase,
    atmosphereLabel,
  };
}

export function deriveAudioCuesForEvent(
  event: MatchEvent,
  match: LiveMatchState,
  homeClub: Club,
  awayClub: Club,
  profile: MatchAtmosphereProfile,
  lang: AppLanguage = 'en'
): EventAudioPlan {
  const isHomeEvent = event.teamId === homeClub.id;
  const isUserEvent = event.teamId === profile.userClubId;
  const baseEnergy = profile.intensityBase;
  const lateBoost = match.minute >= 75 ? 0.12 : 0;
  const isLateDrama = match.minute >= 78;
  const isFa = lang === 'fa';
  const dyn = getSpeechDynamicsForEvent(event.type, lang, isUserEvent, isLateDrama);
  const spokenComm = buildSpokenCommentaryLine(event, homeClub, awayClub, lang);

  switch (event.type) {
    case 'kickoff':
      return {
        cues: ['whistle-kickoff', 'crowd-chant'],
        crowdReaction: 'tense-swell',
        crowdEnergy: Math.min(1, baseEnergy + 0.15),
        statusMoodText: isFa
          ? profile.userVenue === 'away'
            ? `هواداران پرشور میزبان در ${homeClub.stadium} · صدای تشویق بخش میهمان`
            : `ورزشگاه ${homeClub.stadium} آماده سوت آغاز`
          : profile.userVenue === 'away'
            ? `Rival ${homeClub.shortName} fans loud · Away end singing`
            : `${homeClub.stadium} roaring for kick-off`,
        announcerText: isFa
          ? `به ورزشگاه ${homeClub.stadium} خوش آمدید. دیدار ${homeClub.name} و ${awayClub.name}.`
          : `Welcome to ${homeClub.stadium}. ${homeClub.name} versus ${awayClub.name}.`,
        commentaryText: spokenComm || `We are underway at ${homeClub.stadium}!`,
        speechPriority: dyn.priority,
        speechRate: dyn.rate,
        speechPitch: dyn.pitch,
        speechEnergyGain: dyn.energyGain,
      };

    case 'goal': {
      if (isHomeEvent) {
        const homeFansCelebrate = profile.userVenue !== 'away';
        return {
          cues: ['goal-home', 'pa-goal', 'crowd-chant'],
          crowdReaction: 'home-explode',
          crowdEnergy: 1.0,
          statusMoodText: isFa
            ? homeFansCelebrate
              ? `انفجار شادی هواداران ${homeClub.shortName}!`
              : `جوشش سکوهای میزبان برای ${homeClub.shortName}`
            : homeFansCelebrate
              ? `${homeClub.shortName} fans erupt in celebration!`
              : `Home stands erupt for ${homeClub.shortName}`,
          announcerText: isFa
            ? `گل برای ${homeClub.name}! زننده گل: ${event.playerName ?? homeClub.shortName}.`
            : `Goal for ${homeClub.name}! Scored by ${event.playerName ?? 'number nine'}.`,
          commentaryText:
            spokenComm ||
            `Goal! ${event.playerName ?? homeClub.shortName} scores for ${homeClub.shortName}!`,
          speechPriority: dyn.priority,
          speechRate: dyn.rate,
          speechPitch: dyn.pitch,
          speechEnergyGain: dyn.energyGain,
        };
      }
      return {
        cues: ['goal-away', 'pa-goal'],
        crowdReaction: isUserEvent ? 'away-roar' : 'quiet-shock',
        crowdEnergy: isUserEvent ? Math.min(0.95, baseEnergy + 0.25) : 0.42,
        statusMoodText: isFa
          ? isUserEvent
            ? `جایگاه میهمان غرق شادی شد! سکوت سنگین در سکوهای میزبان`
            : `بُهت و سکوت ناگهانی در ${homeClub.stadium}`
          : isUserEvent
            ? `Away section erupts! Home crowd stunned`
            : `Stunned murmur across ${homeClub.stadium}`,
        announcerText: isFa
          ? `گل برای ${awayClub.name}. ${event.playerName ?? ''}.`
          : `Goal for ${awayClub.name}. ${event.playerName ?? 'Visitor strike'}.`,
        commentaryText:
          spokenComm ||
          `Goal for ${awayClub.shortName}! ${event.playerName ?? ''} silences the home end.`,
        speechPriority: dyn.priority,
        speechRate: dyn.rate,
        speechPitch: dyn.pitch,
        speechEnergyGain: dyn.energyGain,
      };
    }

    case 'save':
      return {
        cues: ['shot-save', 'player-shout'],
        crowdReaction: isHomeEvent ? 'home-groan' : 'tense-swell',
        crowdEnergy: Math.min(0.95, baseEnergy + 0.18 + lateBoost),
        statusMoodText: isFa
          ? isHomeEvent
            ? `حسرت تماشاگران پس از مهار تماشایی دروازه‌بان!`
            : `تشویق شدید دروازه‌بان میزبان پس از واکنش نجات‌بخش`
          : isHomeEvent
            ? `Crowd groans after big save!`
            : `Home keeper cheered after crucial stop`,
        commentaryText: spokenComm || `What a save!`,
        speechPriority: dyn.priority,
        speechRate: dyn.rate,
        speechPitch: dyn.pitch,
        speechEnergyGain: dyn.energyGain,
      };

    case 'woodwork':
      return {
        cues: ['shot-woodwork'],
        crowdReaction: 'home-groan',
        crowdEnergy: Math.min(0.96, baseEnergy + 0.2 + lateBoost),
        statusMoodText: isFa
          ? `آه جمعی ورزشگاه — توپ به تیر دروازه خورد!`
          : `Collective gasp — off the woodwork!`,
        commentaryText: spokenComm || `Off the woodwork! Inches away!`,
        speechPriority: dyn.priority,
        speechRate: dyn.rate,
        speechPitch: dyn.pitch,
        speechEnergyGain: dyn.energyGain,
      };

    case 'miss':
      return {
        cues: ['shot-miss'],
        crowdReaction: isHomeEvent ? 'home-groan' : 'steady',
        crowdEnergy: Math.min(0.85, baseEnergy + 0.08),
        statusMoodText: isFa
          ? isHomeEvent
            ? `واکنش ناامیدانه سکوها پس از از دست رفتن موقعیت`
            : `نفس راحت تماشاگران در ${homeClub.stadium}`
          : isHomeEvent
            ? `Disappointment from the stands after missed chance`
            : `Relief around ${homeClub.stadium}`,
        commentaryText: spokenComm || undefined,
        speechPriority: dyn.priority,
        speechRate: dyn.rate,
        speechPitch: dyn.pitch,
        speechEnergyGain: dyn.energyGain,
      };

    case 'yellow':
      return {
        cues: ['whistle-foul', 'crowd-boo'],
        crowdReaction: 'home-boo',
        crowdEnergy: Math.min(0.92, baseEnergy + 0.16),
        statusMoodText: isFa
          ? `سوت‌های اعتراض‌آمیز سکوها پس از کارت زرد`
          : `Whistles and boos greet the booking`,
        commentaryText:
          spokenComm || `Yellow card for ${event.playerName ?? 'the defender'}.`,
        speechPriority: dyn.priority,
        speechRate: dyn.rate,
        speechPitch: dyn.pitch,
        speechEnergyGain: dyn.energyGain,
      };

    case 'corner':
      return {
        cues: ['whistle-setpiece', 'ball-pass', 'crowd-chant'],
        crowdReaction: 'tense-swell',
        crowdEnergy: Math.min(0.9, baseEnergy + 0.14 + lateBoost),
        statusMoodText: isFa
          ? `هیجان سکوها پیش از ارسال ضربه کرنر`
          : `Anticipation builds for the corner kick`,
        speechPriority: dyn.priority,
        speechRate: dyn.rate,
        speechPitch: dyn.pitch,
        speechEnergyGain: dyn.energyGain,
      };

    case 'freekick':
      return {
        cues: ['whistle-setpiece', 'player-shout'],
        crowdReaction: 'tense-swell',
        crowdEnergy: Math.min(0.92, baseEnergy + 0.16 + lateBoost),
        statusMoodText: isFa
          ? `سکوت پرالتهاب پیش از ضربه آزاد خطرناک`
          : `Tense hush before dangerous free kick`,
        speechPriority: dyn.priority,
        speechRate: dyn.rate,
        speechPitch: dyn.pitch,
        speechEnergyGain: dyn.energyGain,
      };

    case 'penalty':
      return {
        cues: ['whistle-penalty', 'crowd-boo'],
        crowdReaction: 'tense-swell',
        crowdEnergy: 0.98,
        statusMoodText: isFa
          ? `اوج هیجان و هیاهو در محوطه جریمه — پنالتی!`
          : `Deafening tension at the penalty spot!`,
        announcerText: isFa ? `اعلام ضربه پنالتی.` : `Penalty kick awarded.`,
        commentaryText: spokenComm || `Penalty! Huge moment in the match!`,
        speechPriority: dyn.priority,
        speechRate: dyn.rate,
        speechPitch: dyn.pitch,
        speechEnergyGain: dyn.energyGain,
      };

    case 'substitution':
      return {
        cues: ['pa-sub', 'crowd-chant'],
        crowdReaction: 'steady',
        crowdEnergy: Math.min(0.82, baseEnergy + 0.04),
        statusMoodText: isFa
          ? `اعلام تعویض از بلندگوی ورزشگاه`
          : `Tactical change announced over the PA`,
        announcerText: isFa
          ? `تعویض برای ${isHomeEvent ? homeClub.name : awayClub.name}. ${event.playerName ?? 'بازیکن جدید'} وارد زمین می‌شود.`
          : `Substitution for ${isHomeEvent ? homeClub.name : awayClub.name}. ${event.playerName ?? 'Fresh legs'} enters the pitch.`,
        speechPriority: dyn.priority,
        speechRate: dyn.rate,
        speechPitch: dyn.pitch,
        speechEnergyGain: dyn.energyGain,
      };

    case 'tackle':
      return {
        cues: ['ball-tackle', 'player-shout'],
        crowdReaction: 'tense-swell',
        crowdEnergy: Math.min(0.86, baseEnergy + 0.1),
        statusMoodText: isFa
          ? `تشویق سکوها پس از تکل محکم و دقیق`
          : `Roar greets crunching challenge`,
        commentaryText: spokenComm || undefined,
        speechPriority: dyn.priority,
        speechRate: dyn.rate,
        speechPitch: dyn.pitch,
        speechEnergyGain: dyn.energyGain,
      };

    case 'pass':
      return {
        cues: ['ball-pass', 'player-shout'],
        crowdReaction: 'steady',
        crowdEnergy: Math.min(0.82, baseEnergy + lateBoost * 0.5),
        statusMoodText: isFa
          ? `تشویق و سرودهای هماهنگ در ${homeClub.stadium}`
          : profile.isDerby
            ? `${profile.atmosphereLabel} intensity in midfield`
            : `Chants echo around ${homeClub.stadium}`,
        speechPriority: dyn.priority,
        speechRate: dyn.rate,
        speechPitch: dyn.pitch,
        speechEnergyGain: dyn.energyGain,
      };

    case 'halftime': {
      const homeTrailing = match.homeGoals < match.awayGoals;
      return {
        cues: homeTrailing ? ['whistle-halftime', 'crowd-boo'] : ['whistle-halftime'],
        crowdReaction: homeTrailing ? 'home-boo' : 'steady',
        crowdEnergy: homeTrailing ? 0.68 : 0.52,
        statusMoodText: isFa
          ? homeTrailing
            ? `سوت‌های اعتراضی بین دو نیمه`
            : `پایان نیمه اول در ${homeClub.stadium}`
          : homeTrailing
            ? `Impatient whistles at half-time`
            : `Half-time break at ${homeClub.stadium}`,
        announcerText: isFa
          ? `نتیجه نیمه اول: ${homeClub.name} ${match.homeGoals}، ${awayClub.name} ${match.awayGoals}.`
          : `Half-time score: ${homeClub.name} ${match.homeGoals}, ${awayClub.name} ${match.awayGoals}.`,
        speechPriority: dyn.priority,
        speechRate: dyn.rate,
        speechPitch: dyn.pitch,
        speechEnergyGain: dyn.energyGain,
      };
    }

    case 'fulltime': {
      const homeWon = match.homeGoals > match.awayGoals;
      const awayWon = match.awayGoals > match.homeGoals;
      if (homeWon) {
        return {
          cues: ['whistle-fulltime', 'victory-fanfare', 'goal-home'],
          crowdReaction: 'home-victory',
          crowdEnergy: 1.0,
          statusMoodText: isFa
            ? profile.userVenue === 'away'
              ? `جشن پیروزی میزبان و تشویق هواداران میهمان`
              : `جشن پیروزی پرشور در ${homeClub.stadium}!`
            : profile.userVenue === 'away'
              ? `Home fans celebrate while away support applauds`
              : `Victory celebration echoes around ${homeClub.stadium}!`,
          announcerText: isFa
            ? `سوت پایان! پیروزی ${homeClub.name} با نتیجه ${match.homeGoals} بر ${match.awayGoals}.`
            : `Full-time! ${homeClub.name} win ${match.homeGoals} to ${match.awayGoals}.`,
          commentaryText: spokenComm || `Full-time! ${homeClub.shortName} claim all three points!`,
          speechPriority: dyn.priority,
          speechRate: dyn.rate,
          speechPitch: dyn.pitch,
          speechEnergyGain: dyn.energyGain,
        };
      }
      if (awayWon) {
        return {
          cues:
            profile.userVenue === 'away'
              ? ['whistle-fulltime', 'victory-fanfare', 'crowd-boo']
              : ['whistle-fulltime', 'crowd-boo'],
          crowdReaction: profile.userVenue === 'away' ? 'away-victory' : 'home-defeat-boo',
          crowdEnergy: profile.userVenue === 'away' ? 0.92 : 0.72,
          statusMoodText: isFa
            ? profile.userVenue === 'away'
              ? `شادی هواداران میهمان میان اعتراض میزبان!`
              : `اعتراض سکوها پس از شکست خانگی ${homeClub.shortName}`
            : profile.userVenue === 'away'
              ? `Away supporters celebrate victory amidst home boos!`
              : `Frustrated boos as ${homeClub.shortName} fall at home`,
          announcerText: isFa
            ? `سوت پایان: ${homeClub.name} ${match.homeGoals}، ${awayClub.name} ${match.awayGoals}.`
            : `Full-time: ${homeClub.name} ${match.homeGoals}, ${awayClub.name} ${match.awayGoals}.`,
          commentaryText:
            spokenComm ||
            (profile.userVenue === 'away'
              ? `Full-time! Huge away win for ${awayClub.shortName}!`
              : `Full-time whistle. Disappointment for the home fans.`),
          speechPriority: dyn.priority,
          speechRate: dyn.rate,
          speechPitch: dyn.pitch,
          speechEnergyGain: dyn.energyGain,
        };
      }
      return {
        cues: ['whistle-fulltime'],
        crowdReaction: 'steady',
        crowdEnergy: 0.65,
        statusMoodText: isFa ? `تقسیم امتیازها در سوت پایان` : `Honours even at full-time`,
        announcerText: isFa
          ? `پایان بازی با تساوی: ${homeClub.name} ${match.homeGoals}، ${awayClub.name} ${match.awayGoals}.`
          : `Full-time draw: ${homeClub.name} ${match.homeGoals}, ${awayClub.name} ${match.awayGoals}.`,
        commentaryText: spokenComm || undefined,
        speechPriority: dyn.priority,
        speechRate: dyn.rate,
        speechPitch: dyn.pitch,
        speechEnergyGain: dyn.energyGain,
      };
    }
  }
}

