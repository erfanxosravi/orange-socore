import type {
  CareerState,
  Club,
  ClubTacticalSetup,
  ClubTacticsProfile,
  DefensiveLineLevel,
  FormationId,
  LiveMatchTacticId,
  Mentality,
  PassingStyleOption,
  PlayerInstruction,
  PressingIntensityLevel,
  TacticalStyle,
  TeamWidthOption,
  TrainingIntensity,
} from './types';

export interface TacticalStyleMeta {
  id: TacticalStyle;
  labelEn: string;
  labelFa: string;
  descEn: string;
  descFa: string;
  attackMod: number;
  midfieldMod: number;
  defenseMod: number;
  possessionMod: number;
  fatigueLoad: number; // 0.8..1.35
  injuryRiskMult: number; // 0.85..1.3
  counters: TacticalStyle[];
}

export const TACTICAL_STYLES: Record<TacticalStyle, TacticalStyleMeta> = {
  possession: {
    id: 'possession',
    labelEn: 'Possession Control',
    labelFa: 'مالکیت توپ',
    descEn: 'Patient passing triangles that dominate midfield and ball share.',
    descFa: 'پاس‌کاری منظم برای تسلط بر میانه میدان و مالکیت بالا.',
    attackMod: 0.6,
    midfieldMod: 2.2,
    defenseMod: 0.3,
    possessionMod: 7,
    fatigueLoad: 0.95,
    injuryRiskMult: 0.92,
    counters: ['defensive-block', 'high-press'],
  },
  counter: {
    id: 'counter',
    labelEn: 'Counter-Attack',
    labelFa: 'ضدحمله سریع',
    descEn: 'Absorb pressure in a compact shape and strike vertically on transitions.',
    descFa: 'دفاع فشرده و ضربات برق‌آسا در انتقال‌های سریع.',
    attackMod: 1.4,
    midfieldMod: -0.6,
    defenseMod: 1.5,
    possessionMod: -6,
    fatigueLoad: 0.96,
    injuryRiskMult: 0.95,
    counters: ['possession', 'high-press'],
  },
  gegenpressing: {
    id: 'gegenpressing',
    labelEn: 'Gegenpressing',
    labelFa: 'گگن‌پرسینگ',
    descEn: 'Immediate counter-press after turnovers; devastating but physically demanding.',
    descFa: 'پرس فوری پس از از دست دادن توپ؛ بسیار تهاجمی اما پرفشار.',
    attackMod: 2.1,
    midfieldMod: 1.6,
    defenseMod: -0.5,
    possessionMod: 3,
    fatigueLoad: 1.32,
    injuryRiskMult: 1.28,
    counters: ['possession', 'direct-play'],
  },
  'high-press': {
    id: 'high-press',
    labelEn: 'High Press',
    labelFa: 'پرس از بالا',
    descEn: 'Pin opponents inside their half to force mistakes high up the pitch.',
    descFa: 'فشار مداوم در زمین حریف برای گرفتن توپ نزدیک دروازه.',
    attackMod: 1.8,
    midfieldMod: 1.1,
    defenseMod: -0.7,
    possessionMod: 4,
    fatigueLoad: 1.24,
    injuryRiskMult: 1.18,
    counters: ['defensive-block', 'direct-play'],
  },
  'defensive-block': {
    id: 'defensive-block',
    labelEn: 'Defensive Block',
    labelFa: 'بلوک دفاعی',
    descEn: 'Disciplined low-to-mid block protecting the box and conserving stamina.',
    descFa: 'ساختار دفاعی مستحکم برای بستن فضاها و حفظ انرژی بازیکنان.',
    attackMod: -1.1,
    midfieldMod: 0.4,
    defenseMod: 2.6,
    possessionMod: -7,
    fatigueLoad: 0.84,
    injuryRiskMult: 0.85,
    counters: ['gegenpressing', 'counter'],
  },
  'direct-play': {
    id: 'direct-play',
    labelEn: 'Direct Play',
    labelFa: 'فوتبال مستقیم',
    descEn: 'Early crosses, long diagonals, and quick vertical service into forwards.',
    descFa: 'توپ‌های بلند، ارسال‌های سریع و بازی مستقیم رو به مهاجمان.',
    attackMod: 1.6,
    midfieldMod: -0.9,
    defenseMod: 0.8,
    possessionMod: -4,
    fatigueLoad: 1.02,
    injuryRiskMult: 1.04,
    counters: ['counter', 'defensive-block'],
  },
};

export const TACTICAL_STYLE_LIST: TacticalStyleMeta[] = Object.values(TACTICAL_STYLES);

export interface LiveMatchTacticMeta {
  id: LiveMatchTacticId;
  labelEn: string;
  labelFa: string;
  shortDescEn: string;
  shortDescFa: string;
  mappedStyle: TacticalStyle;
  mentality: Mentality;
  defensiveLine: DefensiveLineLevel;
  pressingIntensity: PressingIntensityLevel;
  passingStyle: PassingStyleOption;
  teamWidth: TeamWidthOption;
}

export const LIVE_MATCH_TACTICS: LiveMatchTacticMeta[] = [
  {
    id: 'attacking',
    labelEn: 'Attacking',
    labelFa: 'تهاجمی',
    shortDescEn: 'Push numbers forward to create chances and score.',
    shortDescFa: 'فشار هجومی بالا برای خلق موقعیت و گلزنی.',
    mappedStyle: 'direct-play',
    mentality: 'attacking',
    defensiveLine: 'high',
    pressingIntensity: 'high',
    passingStyle: 'direct',
    teamWidth: 'wide',
  },
  {
    id: 'defensive',
    labelEn: 'Defensive',
    labelFa: 'دفاعی',
    shortDescEn: 'Protect the box with a compact, disciplined shape.',
    shortDescFa: 'دفاع فشرده و منظم برای بسته نگه داشتن دروازه.',
    mappedStyle: 'defensive-block',
    mentality: 'defensive',
    defensiveLine: 'low',
    pressingIntensity: 'low',
    passingStyle: 'mixed',
    teamWidth: 'narrow',
  },
  {
    id: 'balanced',
    labelEn: 'Balanced',
    labelFa: 'متعادل',
    shortDescEn: 'Controlled balance between attacking thrust and defensive cover.',
    shortDescFa: 'تعادل هوشمندانه میان حمله و پوشش دفاعی.',
    mappedStyle: 'possession',
    mentality: 'balanced',
    defensiveLine: 'medium',
    pressingIntensity: 'medium',
    passingStyle: 'mixed',
    teamWidth: 'balanced',
  },
  {
    id: 'counter',
    labelEn: 'Counter-Attack',
    labelFa: 'ضدحمله',
    shortDescEn: 'Absorb pressure and break rapidly after turnovers.',
    shortDescFa: 'جذب فشار و حملات برق‌آسا پس از توپ‌گیری.',
    mappedStyle: 'counter',
    mentality: 'defensive',
    defensiveLine: 'low',
    pressingIntensity: 'medium',
    passingStyle: 'direct',
    teamWidth: 'wide',
  },
  {
    id: 'high-press',
    labelEn: 'High Press',
    labelFa: 'پرس از بالا',
    shortDescEn: 'Hunt possession aggressively high inside the opponent half.',
    shortDescFa: 'فشار شدید در زمین حریف برای بازپس‌گیری سریع توپ.',
    mappedStyle: 'high-press',
    mentality: 'attacking',
    defensiveLine: 'high',
    pressingIntensity: 'high',
    passingStyle: 'mixed',
    teamWidth: 'narrow',
  },
  {
    id: 'possession',
    labelEn: 'Possession',
    labelFa: 'مالکیت توپ',
    shortDescEn: 'Keep the ball with short passing and dictate match tempo.',
    shortDescFa: 'حفظ توپ با پاس‌های کوتاه و کنترل کامل ریتم بازی.',
    mappedStyle: 'possession',
    mentality: 'balanced',
    defensiveLine: 'high',
    pressingIntensity: 'medium',
    passingStyle: 'short',
    teamWidth: 'wide',
  },
];

export function getLiveTacticMeta(id: LiveMatchTacticId): LiveMatchTacticMeta {
  return LIVE_MATCH_TACTICS.find((t) => t.id === id) ?? LIVE_MATCH_TACTICS[2];
}

export function deriveInitialLiveTactic(club: Club, isHome: boolean): LiveMatchTacticId {
  const setup = getActiveTacticalSetup(club, isHome);
  if (setup.style === 'counter') return 'counter';
  if (setup.style === 'high-press' || setup.style === 'gegenpressing') return 'high-press';
  if (setup.style === 'defensive-block' || setup.mentality === 'defensive') return 'defensive';
  if (setup.style === 'possession' && (setup.passingStyle === 'short' || setup.mentality === 'balanced')) {
    return setup.passingStyle === 'short' ? 'possession' : 'balanced';
  }
  if (setup.mentality === 'attacking' || setup.style === 'direct-play') return 'attacking';
  return 'balanced';
}

export function applyLiveTacticToClub(
  club: Club,
  isHome: boolean,
  tacticId: LiveMatchTacticId
): Club {
  const meta = getLiveTacticMeta(tacticId);
  const profile = ensureClubTactics(club);
  const key = isHome ? 'home' : 'away';
  const nextSetup: ClubTacticalSetup = {
    ...profile[key],
    style: meta.mappedStyle,
    mentality: meta.mentality,
    defensiveLine: meta.defensiveLine,
    pressingIntensity: meta.pressingIntensity,
    passingStyle: meta.passingStyle,
    teamWidth: meta.teamWidth,
  };
  return {
    ...club,
    mentality: meta.mentality,
    tactics: {
      ...profile,
      [key]: nextSetup,
    },
  };
}

export function pickDefaultStyleForClub(club: Club): TacticalStyle {
  if (club.mentality === 'attacking') {
    return club.baseOvr >= 82 ? 'possession' : 'gegenpressing';
  }
  if (club.mentality === 'defensive') {
    return club.formation === '5-4-1' ? 'defensive-block' : 'counter';
  }
  if (club.baseOvr >= 81) return 'possession';
  if (club.baseOvr >= 76) return 'high-press';
  return 'counter';
}

export function createDefaultInstructions(): Record<number, PlayerInstruction> {
  const out: Record<number, PlayerInstruction> = {};
  for (let i = 0; i < 11; i++) {
    out[i] = i === 0 ? 'defend' : 'balanced';
  }
  return out;
}

function hydrateSetupDefaults(setup: ClubTacticalSetup): ClubTacticalSetup {
  const isHighPressStyle = setup.style === 'high-press' || setup.style === 'gegenpressing';
  const isLowBlockStyle = setup.style === 'defensive-block' || setup.style === 'counter';
  return {
    ...setup,
    defensiveLine: setup.defensiveLine ?? (isHighPressStyle ? 'high' : isLowBlockStyle ? 'low' : 'medium'),
    pressingIntensity: setup.pressingIntensity ?? (isHighPressStyle ? 'high' : isLowBlockStyle ? 'low' : 'medium'),
    passingStyle:
      setup.passingStyle ??
      (setup.style === 'possession'
        ? 'short'
        : setup.style === 'direct-play' || setup.style === 'counter'
          ? 'direct'
          : 'mixed'),
    teamWidth: setup.teamWidth ?? (setup.style === 'defensive-block' ? 'narrow' : 'balanced'),
  };
}

export function createDefaultClubTactics(club: Club): ClubTacticsProfile {
  const homeStyle = pickDefaultStyleForClub(club);
  const awayStyle: TacticalStyle =
    homeStyle === 'gegenpressing' || homeStyle === 'high-press'
      ? 'counter'
      : homeStyle === 'possession' && club.baseOvr < 82
        ? 'counter'
        : homeStyle;

  return {
    home: hydrateSetupDefaults({
      style: homeStyle,
      mentality: club.mentality,
      formation: club.formation,
      instructions: createDefaultInstructions(),
    }),
    away: hydrateSetupDefaults({
      style: awayStyle,
      mentality: club.mentality === 'attacking' ? 'balanced' : club.mentality,
      formation: club.formation,
      instructions: createDefaultInstructions(),
    }),
    familiarity: 74,
    trainingIntensity: 'normal',
    lastTacticalTrainingMatchday: 0,
  };
}

export function ensureClubTactics(club: Club): ClubTacticsProfile {
  if (!club.tactics) return createDefaultClubTactics(club);
  return {
    ...club.tactics,
    home: hydrateSetupDefaults(club.tactics.home),
    away: hydrateSetupDefaults(club.tactics.away),
  };
}

export function getActiveTacticalSetup(club: Club, isHome: boolean): ClubTacticalSetup {
  const profile = ensureClubTactics(club);
  return isHome ? profile.home : profile.away;
}

export function computeAdvancedTacticModifiers(setup: ClubTacticalSetup): {
  attack: number;
  midfield: number;
  defense: number;
  possession: number;
} {
  let attack = 0;
  let midfield = 0;
  let defense = 0;
  let possession = 0;

  // 1. Defensive Line
  if (setup.defensiveLine === 'high') {
    attack += 0.9;
    midfield += 0.8;
    defense -= 0.85;
    possession += 4;
  } else if (setup.defensiveLine === 'low') {
    defense += 1.25;
    attack -= 0.45;
    possession -= 4;
  }

  // 2. Pressing Intensity
  if (setup.pressingIntensity === 'high') {
    attack += 0.85;
    midfield += 0.9;
    defense -= 0.35;
    possession += 3;
  } else if (setup.pressingIntensity === 'low') {
    defense += 0.7;
    midfield -= 0.4;
    possession -= 3;
  }

  // 3. Passing Style
  if (setup.passingStyle === 'short') {
    midfield += 1.1;
    possession += 6;
    attack -= 0.15;
  } else if (setup.passingStyle === 'direct') {
    attack += 1.05;
    midfield -= 0.55;
    possession -= 5;
  }

  // 4. Team Width
  if (setup.teamWidth === 'wide') {
    attack += 0.75;
    defense -= 0.3;
    possession += 1.5;
  } else if (setup.teamWidth === 'narrow') {
    defense += 0.7;
    midfield += 0.45;
    attack -= 0.3;
  }

  return { attack, midfield, defense, possession };
}

function sumInstructionModifiers(instructions: Record<number, PlayerInstruction>): {
  attack: number;
  midfield: number;
  defense: number;
} {
  let attack = 0;
  let midfield = 0;
  let defense = 0;
  for (let i = 1; i < 11; i++) {
    const inst = instructions[i] ?? 'balanced';
    if (inst === 'attack') {
      attack += 0.25;
      defense -= 0.14;
    } else if (inst === 'defend') {
      defense += 0.25;
      attack -= 0.14;
    } else if (inst === 'support') {
      midfield += 0.2;
    } else if (inst === 'roam') {
      attack += 0.12;
      midfield += 0.14;
      defense -= 0.08;
    }
  }
  return { attack, midfield, defense };
}

/**
 * AI managers tactically adapt to counter the opponent's known style & reputation.
 */
export function selectAiAdaptedStyle(
  aiClub: Club,
  opponentStyle: TacticalStyle,
  isAiHome: boolean
): { style: TacticalStyle; adapted: boolean; note: string } {
  const baseSetup = getActiveTacticalSetup(aiClub, isAiHome);
  const counterEntry = TACTICAL_STYLE_LIST.find((s) => s.counters.includes(opponentStyle));

  // Stronger tactical coaches adapt more readily
  if (counterEntry && counterEntry.id !== baseSetup.style && aiClub.baseOvr >= 75) {
    return {
      style: counterEntry.id,
      adapted: true,
      note: `${aiClub.shortName} switched to ${counterEntry.labelEn} to counter ${TACTICAL_STYLES[opponentStyle].labelEn}.`,
    };
  }
  return {
    style: baseSetup.style,
    adapted: false,
    note: `${aiClub.shortName} stuck with ${TACTICAL_STYLES[baseSetup.style].labelEn}.`,
  };
}

export interface TacticalMatchupResult {
  homeStyle: TacticalStyle;
  awayStyle: TacticalStyle;
  homeBonus: { attack: number; midfield: number; defense: number; possession: number };
  awayBonus: { attack: number; midfield: number; defense: number; possession: number };
  aiAdaptationNote?: string;
}

export function computeTacticalMatchupModifiers(
  homeClub: Club,
  awayClub: Club,
  userClubId?: string,
  overrideHomeStyle?: TacticalStyle,
  overrideAwayStyle?: TacticalStyle
): TacticalMatchupResult {
  const homeProfile = ensureClubTactics(homeClub);
  const awayProfile = ensureClubTactics(awayClub);
  const homeSetup = homeProfile.home;
  const awaySetup = awayProfile.away;

  let homeStyle = overrideHomeStyle ?? homeSetup.style;
  let awayStyle = overrideAwayStyle ?? awaySetup.style;
  let aiAdaptationNote: string | undefined;

  // Let the AI opponent adapt tactically against the user's style
  if (userClubId && homeClub.id === userClubId && !overrideAwayStyle) {
    const adapt = selectAiAdaptedStyle(awayClub, homeStyle, false);
    awayStyle = adapt.style;
    if (adapt.adapted) aiAdaptationNote = adapt.note;
  } else if (userClubId && awayClub.id === userClubId && !overrideHomeStyle) {
    const adapt = selectAiAdaptedStyle(homeClub, awayStyle, true);
    homeStyle = adapt.style;
    if (adapt.adapted) aiAdaptationNote = adapt.note;
  }

  const hMeta = TACTICAL_STYLES[homeStyle];
  const aMeta = TACTICAL_STYLES[awayStyle];

  // Tactical familiarity scales how cleanly the team executes its style (0.65..1.12)
  const hFamScale = 0.65 + (homeProfile.familiarity / 100) * 0.47;
  const aFamScale = 0.65 + (awayProfile.familiarity / 100) * 0.47;

  // Rock-paper-scissors tactical counter advantage
  const hCountersA = hMeta.counters.includes(awayStyle) ? 1.45 : 0;
  const aCountersH = aMeta.counters.includes(homeStyle) ? 1.45 : 0;

  const hInst = sumInstructionModifiers(homeSetup.instructions);
  const aInst = sumInstructionModifiers(awaySetup.instructions);
  const hAdv = computeAdvancedTacticModifiers(homeSetup);
  const aAdv = computeAdvancedTacticModifiers(awaySetup);

  return {
    homeStyle,
    awayStyle,
    homeBonus: {
      attack: (hMeta.attackMod + hInst.attack + hAdv.attack) * hFamScale + hCountersA * 0.7,
      midfield: (hMeta.midfieldMod + hInst.midfield + hAdv.midfield) * hFamScale + hCountersA * 0.7,
      defense: (hMeta.defenseMod + hInst.defense + hAdv.defense) * hFamScale + hCountersA * 0.4,
      possession: hMeta.possessionMod + hAdv.possession,
    },
    awayBonus: {
      attack: (aMeta.attackMod + aInst.attack + aAdv.attack) * aFamScale + aCountersH * 0.7,
      midfield: (aMeta.midfieldMod + aInst.midfield + aAdv.midfield) * aFamScale + aCountersH * 0.7,
      defense: (aMeta.defenseMod + aInst.defense + aAdv.defense) * aFamScale + aCountersH * 0.4,
      possession: aMeta.possessionMod + aAdv.possession,
    },
    aiAdaptationNote,
  };
}

export function updateClubTacticalSetup(
  state: CareerState,
  venue: 'home' | 'away',
  patch: Partial<{
    style: TacticalStyle;
    mentality: Mentality;
    formation: FormationId;
    defensiveLine: DefensiveLineLevel;
    pressingIntensity: PressingIntensityLevel;
    passingStyle: PassingStyleOption;
    teamWidth: TeamWidthOption;
  }>
): CareerState {
  const club = state.clubs[state.userClubId];
  const tactics = ensureClubTactics(club);
  const prevVenue = tactics[venue];
  const styleChanged = patch.style && patch.style !== prevVenue.style;

  const nextVenue: ClubTacticalSetup = {
    ...prevVenue,
    ...patch,
  };

  const nextFamiliarity = styleChanged
    ? Math.max(40, tactics.familiarity - 8)
    : tactics.familiarity;

  const nextClub: Club = {
    ...club,
    formation: venue === 'home' && patch.formation ? patch.formation : club.formation,
    mentality: venue === 'home' && patch.mentality ? patch.mentality : club.mentality,
    tactics: {
      ...tactics,
      [venue]: nextVenue,
      familiarity: nextFamiliarity,
    },
  };

  return {
    ...state,
    clubs: { ...state.clubs, [club.id]: nextClub },
  };
}

export function updateSlotInstruction(
  state: CareerState,
  venue: 'home' | 'away',
  slotIdx: number,
  instruction: PlayerInstruction
): CareerState {
  const club = state.clubs[state.userClubId];
  const tactics = ensureClubTactics(club);
  const nextVenue: ClubTacticalSetup = {
    ...tactics[venue],
    instructions: {
      ...tactics[venue].instructions,
      [slotIdx]: instruction,
    },
  };
  return {
    ...state,
    clubs: {
      ...state.clubs,
      [club.id]: {
        ...club,
        tactics: {
          ...tactics,
          [venue]: nextVenue,
        },
      },
    },
  };
}

export function setClubTrainingIntensity(
  state: CareerState,
  intensity: TrainingIntensity
): CareerState {
  const club = state.clubs[state.userClubId];
  const tactics = ensureClubTactics(club);
  return {
    ...state,
    clubs: {
      ...state.clubs,
      [club.id]: {
        ...club,
        tactics: {
          ...tactics,
          trainingIntensity: intensity,
        },
      },
    },
  };
}

export function runTacticalTrainingSession(
  state: CareerState
): { state: CareerState; gain?: number; error?: string } {
  const club = state.clubs[state.userClubId];
  const tactics = ensureClubTactics(club);

  if (tactics.lastTacticalTrainingMatchday >= state.matchday) {
    return {
      state,
      error: `Tactical session already completed for Matchday ${state.matchday}.`,
    };
  }
  if (tactics.familiarity >= 100) {
    return { state, error: 'Tactical familiarity is already at 100%.' };
  }

  const trainingLevel = state.clubReputations?.[club.id]?.trainingLevel ?? 1;
  const intensityBonus =
    tactics.trainingIntensity === 'intense' ? 4 : tactics.trainingIntensity === 'normal' ? 2 : 0;
  const gain = Math.min(100 - tactics.familiarity, 6 + trainingLevel * 2 + intensityBonus);

  // Small fatigue cost from intense drills
  const fatigueAdd = tactics.trainingIntensity === 'intense' ? 6 : tactics.trainingIntensity === 'normal' ? 3 : 1;
  const nextSquad = club.squad.map((p) => ({
    ...p,
    fatigue: p.injury ? p.fatigue ?? 20 : Math.min(95, (p.fatigue ?? 18) + fatigueAdd),
    sharpness: p.injury ? p.sharpness ?? 65 : Math.min(100, (p.sharpness ?? 78) + 3),
  }));

  return {
    gain,
    state: {
      ...state,
      clubs: {
        ...state.clubs,
        [club.id]: {
          ...club,
          squad: nextSquad,
          tactics: {
            ...tactics,
            familiarity: Math.min(100, tactics.familiarity + gain),
            lastTacticalTrainingMatchday: state.matchday,
          },
        },
      },
    },
  };
}
