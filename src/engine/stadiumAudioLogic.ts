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
  | 'ball-kick'
  | 'ball-pass'
  | 'ball-tackle'
  | 'player-call'
  | 'player-shout'
  | 'player-celebrate'
  | 'player-protest'
  | 'crowd-chant-home'
  | 'crowd-chant-away'
  | 'crowd-anticipation'
  | 'crowd-gasp'
  | 'crowd-shock'
  | 'crowd-boo'
  | 'crowd-victory';

export interface MatchAtmosphereProfile {
  homeClubId: string;
  awayClubId: string;
  userClubId: string;
  userVenue: 'home' | 'away' | 'neutral';
  isDerby: boolean;
  isDecider: boolean;
  isFinal: boolean;
  chantStyle: ChantStyle;
  stadiumScale: number; // 0.65 .. 1.0
  intensityBase: number; // 0.45 .. 1.0
  atmosphereLabel: string;
}

export interface EventAudioPlan {
  eventType: MatchEvent['type'];
  eventMinute: number;
  cues: SoundCueType[];
  crowdReaction: CrowdReactionType;
  crowdEnergy: number; // 0.2 .. 1.0
  statusMoodText: string;
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  muted: false,
  crowd: 82,
  referee: 80,
  players: 76,
  sfx: 84,
};

export function clampVolume(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(100, Math.round(v)));
}

export function normalizeAudioSettings(partial?: Partial<AudioSettings> | null): AudioSettings {
  return {
    muted: Boolean(partial?.muted ?? DEFAULT_AUDIO_SETTINGS.muted),
    crowd: clampVolume(partial?.crowd ?? DEFAULT_AUDIO_SETTINGS.crowd),
    referee: clampVolume(partial?.referee ?? DEFAULT_AUDIO_SETTINGS.referee),
    players: clampVolume(partial?.players ?? DEFAULT_AUDIO_SETTINGS.players),
    sfx: clampVolume(partial?.sfx ?? DEFAULT_AUDIO_SETTINGS.sfx),
  };
}

/**
 * Tracks recently used sound variations per category so crowd chants, roars,
 * groans, boos, and player voices never feel repetitive back-to-back.
 */
export class CrowdVariationTracker {
  private lastByCategory = new Map<string, number>();

  public pick(category: string, count: number, rng: () => number = Math.random): number {
    if (count <= 1) return 0;
    const prev = this.lastByCategory.get(category);
    let idx = Math.floor(rng() * count);
    if (idx >= count) idx = count - 1;
    if (prev !== undefined && idx === prev) {
      idx = (idx + 1 + Math.floor(rng() * Math.max(1, count - 1))) % count;
    }
    this.lastByCategory.set(category, idx);
    return idx;
  }

  public reset(): void {
    this.lastByCategory.clear();
  }
}

const DERBY_PAIRS: [string, string][] = [
  ['ars', 'tot'],
  ['ars', 'che'],
  ['ars', 'mun'],
  ['liv', 'mun'],
  ['liv', 'mci'],
  ['mci', 'mun'],
  ['che', 'tot'],
  ['liv', 'nfo'],
  ['rma', 'fcb'],
  ['rma', 'atm'],
  ['fcb', 'atm'],
  ['bet', 'sev'],
  ['ath', 'rso'],
  ['fcbm', 'bvb'],
  ['bvb', 'b04'],
  ['fcbm', 'rbl'],
  ['sge', 'm05'],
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
  ['prs', 'est'],
  ['prs', 'sep'],
  ['sep', 'zob'],
  ['tra', 'prs'],
  ['tra', 'est'],
  ['lafc', 'lag'],
  ['mia', 'clb'],
  ['mia', 'atl'],
  ['sea', 'por'],
  ['clb', 'cin'],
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
    case 'persian-gulf-pro-league':
      return 'turkish-cauldron';
    case 'mls':
      return 'english-terrace';
  }
}

export function getMatchAtmosphereProfile(
  homeClub: Club,
  awayClub: Club,
  userClubId: string,
  standings: StandingsRow[] = [],
  matchday = 1,
  totalMatchdays = 18,
  competitionContext?: { competitionId?: string; stage?: string; isFinal?: boolean }
): MatchAtmosphereProfile {
  const userVenue: 'home' | 'away' | 'neutral' =
    homeClub.id === userClubId ? 'home' : awayClub.id === userClubId ? 'away' : 'neutral';

  const isDerby = isClubDerby(homeClub.id, awayClub.id);
  const homeRank = standings.find((r) => r.clubId === homeClub.id)?.rank ?? 5;
  const awayRank = standings.find((r) => r.clubId === awayClub.id)?.rank ?? 5;
  const isLateSeason = matchday >= Math.max(12, totalMatchdays - 4);
  const isIntl = Boolean(competitionContext?.competitionId);
  const isIntlKnockout =
    competitionContext?.stage === 'quarter-finals' ||
    competitionContext?.stage === 'semi-finals';
  const isIntlFinal =
    Boolean(competitionContext?.isFinal) ||
    competitionContext?.stage === 'final' ||
    competitionContext?.stage === 'super-cup';
  const isFinal =
    isIntlFinal ||
    (matchday >= totalMatchdays && (homeRank <= 2 || awayRank <= 2 || Math.abs(homeRank - awayRank) <= 1));
  const isDecider =
    isFinal ||
    isIntlKnockout ||
    (isLateSeason && (homeRank <= 3 || awayRank <= 3)) ||
    (homeRank <= 2 && awayRank <= 2 && matchday >= 6);

  const stadiumScale = Math.max(
    0.65,
    Math.min(1.0, 0.65 + Math.max(0, homeClub.baseOvr - 70) * 0.022)
  );

  let intensityBase = 0.52 + (stadiumScale - 0.65) * 0.45;
  if (isIntl) intensityBase += 0.14;
  if (isIntlKnockout) intensityBase += 0.1;
  if (isDerby) intensityBase += 0.24;
  if (isDecider) intensityBase += 0.16;
  if (isFinal) intensityBase += 0.12;
  intensityBase = Math.max(0.45, Math.min(1.0, Number(intensityBase.toFixed(2))));

  const atmosphereLabel = isIntlFinal
    ? 'Continental Grand Final'
    : isIntlKnockout
      ? 'European Knockout Night'
      : isIntl
        ? 'Continental Matchday Night'
        : isDerby && isDecider
          ? 'Electric Title Derby'
          : isFinal
            ? 'Championship Final Atmosphere'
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
    isFinal,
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
  const importanceBoost = (profile.isDerby ? 0.06 : 0) + (profile.isDecider ? 0.05 : 0);
  const lateBoost = match.minute >= 75 ? 0.12 : 0;
  const isFa = lang === 'fa';

  const baseMeta = {
    eventType: event.type,
    eventMinute: event.minute,
  };

  switch (event.type) {
    case 'kickoff':
      return {
        ...baseMeta,
        cues: [
          'whistle-kickoff',
          'ball-pass',
          'player-call',
          profile.userVenue === 'away' ? 'crowd-chant-away' : 'crowd-chant-home',
        ],
        crowdReaction: 'tense-swell',
        crowdEnergy: Math.min(1, baseEnergy + 0.15 + importanceBoost),
        statusMoodText: isFa
          ? profile.userVenue === 'away'
            ? `هواداران پرشور میزبان در ${homeClub.stadium} · صدای تشویق جایگاه میهمان`
            : `تشویق پرشور سکوهای ${homeClub.stadium} با سوت آغاز`
          : profile.userVenue === 'away'
            ? `Rival ${homeClub.shortName} fans loud · Away end singing`
            : `${homeClub.stadium} roaring for kick-off`,
      };

    case 'goal': {
      if (isHomeEvent) {
        const homeFansCelebrate = profile.userVenue !== 'away';
        return {
          ...baseMeta,
          cues: ['ball-kick', 'goal-home', 'player-celebrate', 'crowd-chant-home'],
          crowdReaction: 'home-explode',
          crowdEnergy: 1.0,
          statusMoodText: isFa
            ? homeFansCelebrate
              ? `انفجار شادی هواداران ${homeClub.shortName} در سراسر ورزشگاه!`
              : `جوشش سکوهای میزبان برای گل ${homeClub.shortName}`
            : homeFansCelebrate
              ? `${homeClub.shortName} fans erupt in celebration!`
              : `Home stands erupt for ${homeClub.shortName}`,
        };
      }
      return {
        ...baseMeta,
        cues: isUserEvent
          ? ['ball-kick', 'goal-away', 'player-celebrate', 'crowd-chant-away', 'crowd-shock']
          : ['ball-kick', 'goal-away', 'player-celebrate', 'crowd-shock', 'crowd-boo'],
        crowdReaction: isUserEvent ? 'away-roar' : 'quiet-shock',
        crowdEnergy: isUserEvent ? Math.min(0.96, baseEnergy + 0.25) : 0.42,
        statusMoodText: isFa
          ? isUserEvent
            ? `جایگاه میهمان غرق شادی شد! سکوت سنگین در سکوهای میزبان`
            : `بُهت و ناراحتی تماشاگران در ${homeClub.stadium}`
          : isUserEvent
            ? `Away section erupts! Home crowd stunned`
            : `Stunned silence and groans across ${homeClub.stadium}`,
      };
    }

    case 'save':
      return {
        ...baseMeta,
        cues: ['ball-kick', 'shot-save', 'player-shout', isHomeEvent ? 'crowd-gasp' : 'crowd-chant-home'],
        crowdReaction: isHomeEvent ? 'home-groan' : 'tense-swell',
        crowdEnergy: Math.min(0.95, baseEnergy + 0.18 + lateBoost),
        statusMoodText: isFa
          ? isHomeEvent
            ? `حسرت تماشاگران پس از مهار تماشایی دروازه‌بان!`
            : `تشویق شدید دروازه‌بان میزبان پس از واکنش نجات‌بخش`
          : isHomeEvent
            ? `Crowd groans after big goalkeeper save!`
            : `Home keeper cheered after crucial stop`,
      };

    case 'woodwork':
      return {
        ...baseMeta,
        cues: ['ball-kick', 'shot-woodwork', 'crowd-gasp', 'player-shout'],
        crowdReaction: 'home-groan',
        crowdEnergy: Math.min(0.96, baseEnergy + 0.2 + lateBoost),
        statusMoodText: isFa
          ? `آه جمعی ورزشگاه — توپ به تیر دروازه خورد!`
          : `Collective gasp — off the woodwork!`,
      };

    case 'miss':
      return {
        ...baseMeta,
        cues: ['shot-miss', 'crowd-gasp', 'player-shout'],
        crowdReaction: isHomeEvent ? 'home-groan' : 'steady',
        crowdEnergy: Math.min(0.86, baseEnergy + 0.08 + lateBoost * 0.5),
        statusMoodText: isFa
          ? isHomeEvent
            ? `واکنش ناامیدانه سکوها پس از از دست رفتن موقعیت`
            : `نفس راحت تماشاگران در ${homeClub.stadium}`
          : isHomeEvent
            ? `Groans from the stands after missed chance`
            : `Relieved murmur around ${homeClub.stadium}`,
      };

    case 'yellow':
      return {
        ...baseMeta,
        cues: ['whistle-foul', 'ball-tackle', 'player-protest', 'crowd-boo'],
        crowdReaction: 'home-boo',
        crowdEnergy: Math.min(0.94, baseEnergy + 0.16 + importanceBoost),
        statusMoodText: isFa
          ? `سوت‌های اعتراض‌آمیز سکوها و واکنش بازیکنان پس از خطا`
          : `Jeers and whistles from the stands after the booking`,
      };

    case 'red':
      return {
        ...baseMeta,
        cues: ['whistle-penalty', 'player-protest', 'crowd-boo', 'crowd-shock'],
        crowdReaction: 'home-boo',
        crowdEnergy: 0.99,
        statusMoodText: isFa
          ? `انفجار اعتراض و هیاهو در ورزشگاه پس از کارت قرمز!`
          : `Furious uproar around the stadium after the red card!`,
      };

    case 'var':
      return {
        ...baseMeta,
        cues: ['whistle-foul', 'crowd-anticipation', 'crowd-boo', 'player-protest'],
        crowdReaction: 'tense-swell',
        crowdEnergy: 0.96,
        statusMoodText: isFa
          ? `سکوت نفس‌گیر و سپس اعتراض سکوها هم‌زمان با تصمیم VAR`
          : `Tense hush followed by loud jeers for the VAR decision`,
      };

    case 'offside':
    case 'handball':
      return {
        ...baseMeta,
        cues: ['whistle-foul', 'player-protest', 'crowd-gasp'],
        crowdReaction: 'home-groan',
        crowdEnergy: Math.min(0.88, baseEnergy + 0.1),
        statusMoodText: isFa
          ? `سوت داور و واکنش معترضانه بازیکنان و تماشاگران`
          : `Sharp whistle and frustrated murmurs around the ground`,
      };

    case 'injury':
      return {
        ...baseMeta,
        cues: ['whistle-foul', 'player-call', 'crowd-gasp'],
        crowdReaction: 'quiet-shock',
        crowdEnergy: Math.max(0.35, baseEnergy - 0.12),
        statusMoodText: isFa
          ? `سکوت نگران‌کننده در ورزشگاه با ورود کادر پزشکی به زمین`
          : `Concerned hush around the stands as medics sprint onto the pitch`,
      };

    case 'corner':
      return {
        ...baseMeta,
        cues: [
          'whistle-setpiece',
          'ball-kick',
          'player-call',
          'crowd-anticipation',
          isHomeEvent ? 'crowd-chant-home' : 'crowd-chant-away',
        ],
        crowdReaction: 'tense-swell',
        crowdEnergy: Math.min(0.92, baseEnergy + 0.15 + lateBoost),
        statusMoodText: isFa
          ? `هیجان و تشویق ریتمیک سکوها پیش از ارسال ضربه کرنر`
          : `Rising claps and anticipation for the corner kick`,
      };

    case 'freekick':
      return {
        ...baseMeta,
        cues: ['whistle-setpiece', 'ball-kick', 'player-shout', 'crowd-anticipation'],
        crowdReaction: 'tense-swell',
        crowdEnergy: Math.min(0.94, baseEnergy + 0.17 + lateBoost),
        statusMoodText: isFa
          ? `التهاب سکوها و فریاد مدافعان پیش از ضربه آزاد خطرناک`
          : `Tense stadium swell before a dangerous free kick`,
      };

    case 'penalty':
      return {
        ...baseMeta,
        cues: ['whistle-penalty', 'player-protest', 'crowd-anticipation', 'crowd-boo'],
        crowdReaction: 'tense-swell',
        crowdEnergy: 0.98,
        statusMoodText: isFa
          ? `اوج هیجان، اعتراض و هیاهو در محوطه جریمه — پنالتی!`
          : `Deafening whistles and tension at the penalty spot!`,
      };

    case 'substitution':
      return {
        ...baseMeta,
        cues: ['player-call', isHomeEvent ? 'crowd-chant-home' : 'crowd-chant-away'],
        crowdReaction: 'steady',
        crowdEnergy: Math.min(0.84, baseEnergy + 0.05),
        statusMoodText: isFa
          ? `تشویق سکوها هنگام ورود بازیکن تازه‌نفس به زمین`
          : `Applause from the stands as fresh legs enter the pitch`,
      };

    case 'tackle':
      return {
        ...baseMeta,
        cues: ['ball-tackle', 'player-shout', 'crowd-anticipation'],
        crowdReaction: 'tense-swell',
        crowdEnergy: Math.min(0.88, baseEnergy + 0.11 + importanceBoost * 0.5),
        statusMoodText: isFa
          ? `تشویق سکوها پس از تکل محکم و دقیق`
          : `Roar greets crunching challenge`,
      };

    case 'pass':
      return {
        ...baseMeta,
        cues: ['ball-pass', 'player-call'],
        crowdReaction: 'steady',
        crowdEnergy: Math.min(0.84, baseEnergy + lateBoost * 0.5),
        statusMoodText: isFa
          ? `تشویق و سرودهای هماهنگ تماشاگران در ${homeClub.stadium}`
          : profile.isDerby
            ? `${profile.atmosphereLabel} echoing around the pitch`
            : `Chants and on-pitch calls echo around ${homeClub.stadium}`,
      };

    case 'halftime': {
      const homeTrailing = match.homeGoals < match.awayGoals;
      return {
        ...baseMeta,
        cues: homeTrailing
          ? ['whistle-halftime', 'crowd-boo', 'player-shout']
          : ['whistle-halftime', 'crowd-chant-home'],
        crowdReaction: homeTrailing ? 'home-boo' : 'steady',
        crowdEnergy: homeTrailing ? 0.7 : 0.54,
        statusMoodText: isFa
          ? homeTrailing
            ? `سوت‌های اعتراضی هواداران در پایان نیمه اول`
            : `سوت پایان نیمه اول در ${homeClub.stadium}`
          : homeTrailing
            ? `Impatient boos greet the half-time whistle`
            : `Half-time whistle at ${homeClub.stadium}`,
      };
    }

    case 'fulltime': {
      const homeWon = match.homeGoals > match.awayGoals;
      const awayWon = match.awayGoals > match.homeGoals;
      if (homeWon) {
        return {
          ...baseMeta,
          cues: ['whistle-fulltime', 'crowd-victory', 'player-celebrate', 'crowd-chant-home'],
          crowdReaction: 'home-victory',
          crowdEnergy: 1.0,
          statusMoodText: isFa
            ? profile.userVenue === 'away'
              ? `جشن پیروزی میزبان و تشویق هواداران میهمان`
              : `جشن پیروزی پرشور در سکوهای ${homeClub.stadium}!`
            : profile.userVenue === 'away'
              ? `Home fans celebrate while away support applauds`
              : `Victory roar echoes around ${homeClub.stadium}!`,
        };
      }
      if (awayWon) {
        return {
          ...baseMeta,
          cues:
            profile.userVenue === 'away'
              ? ['whistle-fulltime', 'crowd-victory', 'player-celebrate', 'crowd-chant-away', 'crowd-boo']
              : ['whistle-fulltime', 'crowd-boo', 'crowd-chant-away'],
          crowdReaction: profile.userVenue === 'away' ? 'away-victory' : 'home-defeat-boo',
          crowdEnergy: profile.userVenue === 'away' ? 0.92 : 0.74,
          statusMoodText: isFa
            ? profile.userVenue === 'away'
              ? `شادی هواداران میهمان میان اعتراض سکوهای میزبان!`
              : `اعتراض سکوها پس از شکست خانگی ${homeClub.shortName}`
            : profile.userVenue === 'away'
              ? `Away supporters celebrate victory amidst home boos!`
              : `Frustrated boos as ${homeClub.shortName} fall at home`,
        };
      }
      return {
        ...baseMeta,
        cues: ['whistle-fulltime', 'crowd-chant-home'],
        crowdReaction: 'steady',
        crowdEnergy: 0.66,
        statusMoodText: isFa ? `سوت پایان و تقسیم امتیازها` : `Full-time whistle — honours even`,
      };
    }
  }
}
