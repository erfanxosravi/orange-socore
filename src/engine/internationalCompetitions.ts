import { getClubsForLeague, getLeagueDef, LEAGUES } from './data';
import { findRivalry } from './fansAndRivals';
import { autoPickLineup, FORMATIONS, isPlayerAvailableForSelection } from './formations';
import {
  applyPostMatchdayConditionUpdate,
  ensurePlayerCondition,
  updateSquadMoraleAfterMatch,
} from './injuriesAndMorale';
import { simulateFullFixture, type MatchSimContext } from './matchSim';
import { ensurePlayerNationalityProfile } from './nationality';
import { ensurePlayerCareerProfile } from './retirement';
import { createDefaultClubTactics, ensureClubTactics } from './tacticsEngine';
import type {
  CareerState,
  Club,
  CompetitionEdition,
  CompetitionFormat,
  CompetitionGroup,
  CompetitionHistoryRecord,
  CompetitionMatch,
  CompetitionMatchReport,
  CompetitionScorerEntry,
  CompetitionStage,
  CompetitionStandingsRow,
  ConfederationId,
  FinanceRecord,
  Fixture,
  InternationalClubSummary,
  InternationalCompetitionId,
  InternationalCompetitionsState,
  LeagueId,
  LiveMatchState,
  Player,
  Position,
  RivalryRecord,
} from './types';

export interface InternationalCompetitionDef {
  id: InternationalCompetitionId;
  nameEn: string;
  nameFa: string;
  shortCode: string;
  confederation: ConfederationId;
  regionGroup: 'europe' | 'asia' | 'americas-africa';
  tier: 1 | 2 | 3;
  format: CompetitionFormat;
  isSuperCup?: boolean;
  accentColor: string;
  qualificationEn: string;
  qualificationFa: string;
  participationPrize: number;
  winPrize: number;
  qfPrize: number;
  sfPrize: number;
  runnerUpPrize: number;
  winnerPrize: number;
  reputationBoost: number;
  recordHolderEn: string;
  recordHolderFa: string;
}

export const INTERNATIONAL_COMPETITIONS: Record<
  InternationalCompetitionId,
  InternationalCompetitionDef
> = {
  ucl: {
    id: 'ucl',
    nameEn: 'UEFA Champions League',
    nameFa: 'لیگ قهرمانان اروپا',
    shortCode: 'UCL',
    confederation: 'UEFA',
    regionGroup: 'europe',
    tier: 1,
    format: 'league-phase',
    accentColor: '#f97316',
    qualificationEn: 'Top 2 clubs from each European domestic league',
    qualificationFa: '۲ تیم برتر هر لیگ اروپایی',
    participationPrize: 15_500_000,
    winPrize: 2_200_000,
    qfPrize: 10_500_000,
    sfPrize: 12_500_000,
    runnerUpPrize: 15_500_000,
    winnerPrize: 22_000_000,
    reputationBoost: 9,
    recordHolderEn: 'Real Madrid (15 Titles)',
    recordHolderFa: 'رئال مادرید (۱۵ قهرمانی)',
  },
  uel: {
    id: 'uel',
    nameEn: 'UEFA Europa League',
    nameFa: 'لیگ اروپا',
    shortCode: 'UEL',
    confederation: 'UEFA',
    regionGroup: 'europe',
    tier: 2,
    format: 'league-phase',
    accentColor: '#ea580c',
    qualificationEn: '3rd & 4th placed clubs across European leagues',
    qualificationFa: 'تیم‌های سوم و چهارم لیگ‌های اروپایی',
    participationPrize: 5_200_000,
    winPrize: 750_000,
    qfPrize: 2_800_000,
    sfPrize: 4_200_000,
    runnerUpPrize: 5_500_000,
    winnerPrize: 9_500_000,
    reputationBoost: 6,
    recordHolderEn: 'Sevilla FC (7 Titles)',
    recordHolderFa: 'سویا (۷ قهرمانی)',
  },
  uecl: {
    id: 'uecl',
    nameEn: 'UEFA Conference League',
    nameFa: 'لیگ کنفرانس اروپا',
    shortCode: 'UECL',
    confederation: 'UEFA',
    regionGroup: 'europe',
    tier: 3,
    format: 'league-phase',
    accentColor: '#10b981',
    qualificationEn: '5th & 6th placed clubs across European leagues',
    qualificationFa: 'تیم‌های پنجم و ششم لیگ‌های اروپایی',
    participationPrize: 3_100_000,
    winPrize: 450_000,
    qfPrize: 1_400_000,
    sfPrize: 2_300_000,
    runnerUpPrize: 3_200_000,
    winnerPrize: 5_600_000,
    reputationBoost: 4,
    recordHolderEn: 'AS Roma / West Ham / Olympiacos / Chelsea',
    recordHolderFa: 'رم / وستهم / المپیاکوس / چلسی',
  },
  usc: {
    id: 'usc',
    nameEn: 'UEFA Super Cup',
    nameFa: 'سوپرجام اروپا',
    shortCode: 'USC',
    confederation: 'UEFA',
    regionGroup: 'europe',
    tier: 1,
    format: 'super-cup',
    isSuperCup: true,
    accentColor: '#f59e0b',
    qualificationEn: 'UEFA Champions League Winner vs UEFA Europa League Winner',
    qualificationFa: 'قهرمان لیگ قهرمانان اروپا مقابل قهرمان لیگ اروپا',
    participationPrize: 3_500_000,
    winPrize: 0,
    qfPrize: 0,
    sfPrize: 0,
    runnerUpPrize: 1_500_000,
    winnerPrize: 5_000_000,
    reputationBoost: 4,
    recordHolderEn: 'Real Madrid (6 Titles)',
    recordHolderFa: 'رئال مادرید (۶ قهرمانی)',
  },
  acle: {
    id: 'acle',
    nameEn: 'AFC Champions League Elite',
    nameFa: 'لیگ نخبگان آسیا',
    shortCode: 'ACLE',
    confederation: 'AFC',
    regionGroup: 'asia',
    tier: 1,
    format: 'group-stage',
    accentColor: '#f97316',
    qualificationEn: 'Champions & elite runners-up from West & East Asia (Groups A & B)',
    qualificationFa: 'قهرمانان و نایب‌قهرمانان لیگ‌های غرب و شرق آسیا (گروه‌های A و B)',
    participationPrize: 4_500_000,
    winPrize: 550_000,
    qfPrize: 1_800_000,
    sfPrize: 2_800_000,
    runnerUpPrize: 4_500_000,
    winnerPrize: 10_000_000,
    reputationBoost: 7,
    recordHolderEn: 'Al-Hilal (4 Titles)',
    recordHolderFa: 'الهلال (۴ قهرمانی)',
  },
  acl2: {
    id: 'acl2',
    nameEn: 'AFC Champions League Two',
    nameFa: 'لیگ قهرمانان آسیا ۲',
    shortCode: 'ACL2',
    confederation: 'AFC',
    regionGroup: 'asia',
    tier: 2,
    format: 'group-stage',
    accentColor: '#fb923c',
    qualificationEn: 'Cup winners & top continental qualifiers across Asia (Groups A & B)',
    qualificationFa: 'قهرمانان جام حذفی و برترین‌های مرحله دوم آسیا (گروه‌های A و B)',
    participationPrize: 1_500_000,
    winPrize: 220_000,
    qfPrize: 650_000,
    sfPrize: 1_100_000,
    runnerUpPrize: 1_800_000,
    winnerPrize: 3_200_000,
    reputationBoost: 4,
    recordHolderEn: 'Al-Kuwait / Al-Quwa Al-Jawiya (3 Titles)',
    recordHolderFa: 'الکویت / نیروی هوایی عراق (۳ قهرمانی)',
  },
  libertadores: {
    id: 'libertadores',
    nameEn: 'Copa Libertadores',
    nameFa: 'کوپا لیبرتادورس',
    shortCode: 'LIB',
    confederation: 'CONMEBOL',
    regionGroup: 'americas-africa',
    tier: 1,
    format: 'group-stage',
    accentColor: '#f59e0b',
    qualificationEn: 'Top domestic champions from South America (CONMEBOL Groups)',
    qualificationFa: 'برترین قهرمانان لیگ‌های آمریکای جنوبی (مرحله گروهی)',
    participationPrize: 6_000_000,
    winPrize: 800_000,
    qfPrize: 2_500_000,
    sfPrize: 4_000_000,
    runnerUpPrize: 7_000_000,
    winnerPrize: 18_000_000,
    reputationBoost: 8,
    recordHolderEn: 'Independiente (7 Titles)',
    recordHolderFa: 'ایندپندینته (۷ قهرمانی)',
  },
  sudamericana: {
    id: 'sudamericana',
    nameEn: 'Copa Sudamericana',
    nameFa: 'کوپا سودامریکانا',
    shortCode: 'SUD',
    confederation: 'CONMEBOL',
    regionGroup: 'americas-africa',
    tier: 2,
    format: 'group-stage',
    accentColor: '#ea580c',
    qualificationEn: 'Continental challengers from South American leagues (Groups A & B)',
    qualificationFa: 'مدعیان قاره‌ای لیگ‌های آمریکای جنوبی (گروه‌های A و B)',
    participationPrize: 2_200_000,
    winPrize: 300_000,
    qfPrize: 1_000_000,
    sfPrize: 1_600_000,
    runnerUpPrize: 2_400_000,
    winnerPrize: 6_000_000,
    reputationBoost: 5,
    recordHolderEn: 'LDU Quito / Boca / Athletico PR (2 Titles)',
    recordHolderFa: 'ال‌دی‌یو کیتو / بوکا جونیورز (۲ قهرمانی)',
  },
  'caf-cl': {
    id: 'caf-cl',
    nameEn: 'CAF Champions League',
    nameFa: 'لیگ قهرمانان آفریقا',
    shortCode: 'CAF',
    confederation: 'CAF',
    regionGroup: 'americas-africa',
    tier: 1,
    format: 'group-stage',
    accentColor: '#d97706',
    qualificationEn: 'Premier domestic champions across Africa (CAF Groups)',
    qualificationFa: 'قهرمانان برتر لیگ‌های قاره آفریقا (مرحله گروهی)',
    participationPrize: 1_800_000,
    winPrize: 260_000,
    qfPrize: 900_000,
    sfPrize: 1_400_000,
    runnerUpPrize: 2_200_000,
    winnerPrize: 4_000_000,
    reputationBoost: 6,
    recordHolderEn: 'Al Ahly (12 Titles)',
    recordHolderFa: 'الاهلی مصر (۱۲ قهرمانی)',
  },
  'concacaf-cc': {
    id: 'concacaf-cc',
    nameEn: 'CONCACAF Champions Cup',
    nameFa: 'جام قهرمانان کونکاکاف',
    shortCode: 'CCC',
    confederation: 'CONCACAF',
    regionGroup: 'americas-africa',
    tier: 1,
    format: 'knockout-bracket',
    accentColor: '#fb923c',
    qualificationEn: 'Direct 8-club two-legged knockout cup across North & Central America',
    qualificationFa: 'حذفی مستقیم ۸ تیمی رفت‌وبرگشت از آمریکای شمالی و مرکزی',
    participationPrize: 2_000_000,
    winPrize: 300_000,
    qfPrize: 1_000_000,
    sfPrize: 1_750_000,
    runnerUpPrize: 2_500_000,
    winnerPrize: 5_000_000,
    reputationBoost: 6,
    recordHolderEn: 'Club América (7 Titles)',
    recordHolderFa: 'کلاب آمریکا (۷ قهرمانی)',
  },
};

export const INTERNATIONAL_COMPETITION_LIST: InternationalCompetitionDef[] = Object.values(
  INTERNATIONAL_COMPETITIONS
);

// Curated global clubs for AFC, CONMEBOL, CAF & CONCACAF (with real stars for global awards & continental cups)
export const GLOBAL_NON_UEFA_CLUBS: Record<
  Exclude<ConfederationId, 'UEFA'>,
  InternationalClubSummary[]
> = {
  AFC: [
    {
      id: 'afc-hilal',
      name: 'Al-Hilal',
      shortName: 'HIL',
      country: 'Saudi Arabia',
      confederation: 'AFC',
      primaryColor: '#1d4ed8',
      secondaryColor: '#ffffff',
      ovr: 82,
      starPlayerName: 'Salem Al-Dawsari',
      starPlayerPos: 'FWD',
      starPlayerNat: 'KSA',
      starPlayerAge: 33,
      starPlayerOvr: 82,
      isDomesticClub: false,
    },
    {
      id: 'afc-nassr',
      name: 'Al-Nassr',
      shortName: 'NSR',
      country: 'Saudi Arabia',
      confederation: 'AFC',
      primaryColor: '#facc15',
      secondaryColor: '#1e3a8a',
      ovr: 82,
      starPlayerName: 'Cristiano Ronaldo',
      starPlayerPos: 'FWD',
      starPlayerNat: 'POR',
      starPlayerAge: 40,
      starPlayerOvr: 86,
      isDomesticClub: false,
    },
    {
      id: 'afc-persepolis',
      name: 'Persepolis FC',
      shortName: 'PRS',
      country: 'Iran',
      confederation: 'AFC',
      primaryColor: '#dc2626',
      secondaryColor: '#ffffff',
      ovr: 77,
      starPlayerName: 'Mehdi Torabi',
      starPlayerPos: 'MID',
      starPlayerNat: 'IRN',
      starPlayerAge: 30,
      starPlayerOvr: 78,
      isDomesticClub: false,
    },
    {
      id: 'afc-esteghlal',
      name: 'Esteghlal FC',
      shortName: 'EST',
      country: 'Iran',
      confederation: 'AFC',
      primaryColor: '#2563eb',
      secondaryColor: '#ffffff',
      ovr: 76,
      starPlayerName: 'Ramin Rezaeian',
      starPlayerPos: 'DEF',
      starPlayerNat: 'IRN',
      starPlayerAge: 34,
      starPlayerOvr: 77,
      isDomesticClub: false,
    },
    {
      id: 'afc-sadd',
      name: 'Al-Sadd',
      shortName: 'SAD',
      country: 'Qatar',
      confederation: 'AFC',
      primaryColor: '#111827',
      secondaryColor: '#ffffff',
      ovr: 78,
      starPlayerName: 'Akram Afif',
      starPlayerPos: 'FWD',
      starPlayerNat: 'QAT',
      starPlayerAge: 28,
      starPlayerOvr: 81,
      isDomesticClub: false,
    },
    {
      id: 'afc-alain',
      name: 'Al-Ain',
      shortName: 'AIN',
      country: 'UAE',
      confederation: 'AFC',
      primaryColor: '#7c3aed',
      secondaryColor: '#ffffff',
      ovr: 78,
      starPlayerName: 'Soufiane Rahimi',
      starPlayerPos: 'FWD',
      starPlayerNat: 'MAR',
      starPlayerAge: 28,
      starPlayerOvr: 80,
      isDomesticClub: false,
    },
    {
      id: 'afc-vissel',
      name: 'Vissel Kobe',
      shortName: 'KOB',
      country: 'Japan',
      confederation: 'AFC',
      primaryColor: '#991b1b',
      secondaryColor: '#ffffff',
      ovr: 77,
      starPlayerName: 'Yuya Osako',
      starPlayerPos: 'FWD',
      starPlayerNat: 'JPN',
      starPlayerAge: 34,
      starPlayerOvr: 78,
      isDomesticClub: false,
    },
    {
      id: 'afc-ulsan',
      name: 'Ulsan HD',
      shortName: 'ULS',
      country: 'South Korea',
      confederation: 'AFC',
      primaryColor: '#1d4ed8',
      secondaryColor: '#facc15',
      ovr: 77,
      starPlayerName: 'Jo Hyeon-woo',
      starPlayerPos: 'GK',
      starPlayerNat: 'KOR',
      starPlayerAge: 33,
      starPlayerOvr: 79,
      isDomesticClub: false,
    },
    // Second-tier AFC CL Two clubs
    {
      id: 'afc-sepahan',
      name: 'Sepahan SC',
      shortName: 'SEP',
      country: 'Iran',
      confederation: 'AFC',
      primaryColor: '#eab308',
      secondaryColor: '#111827',
      ovr: 75,
      starPlayerName: 'Mohammad Mohebi',
      starPlayerPos: 'FWD',
      starPlayerNat: 'IRN',
      starPlayerAge: 26,
      starPlayerOvr: 77,
      isDomesticClub: false,
    },
    {
      id: 'afc-tractor',
      name: 'Tractor SC',
      shortName: 'TRC',
      country: 'Iran',
      confederation: 'AFC',
      primaryColor: '#b91c1c',
      secondaryColor: '#ffffff',
      ovr: 75,
      starPlayerName: 'Amirhossein Hosseinzadeh',
      starPlayerPos: 'MID',
      starPlayerNat: 'IRN',
      starPlayerAge: 24,
      starPlayerOvr: 76,
      isDomesticClub: false,
    },
    {
      id: 'afc-shabab',
      name: 'Shabab Al-Ahli',
      shortName: 'SAH',
      country: 'UAE',
      confederation: 'AFC',
      primaryColor: '#dc2626',
      secondaryColor: '#111827',
      ovr: 75,
      starPlayerName: 'Sardar Azmoun',
      starPlayerPos: 'FWD',
      starPlayerNat: 'IRN',
      starPlayerAge: 30,
      starPlayerOvr: 79,
      isDomesticClub: false,
    },
    {
      id: 'afc-sanfrecce',
      name: 'Sanfrecce Hiroshima',
      shortName: 'HIR',
      country: 'Japan',
      confederation: 'AFC',
      primaryColor: '#6d28d9',
      secondaryColor: '#ffffff',
      ovr: 75,
      starPlayerName: 'Mutsuki Kato',
      starPlayerPos: 'FWD',
      starPlayerNat: 'JPN',
      starPlayerAge: 27,
      starPlayerOvr: 75,
      isDomesticClub: false,
    },
    {
      id: 'afc-jeonbuk',
      name: 'Jeonbuk Hyundai',
      shortName: 'JEO',
      country: 'South Korea',
      confederation: 'AFC',
      primaryColor: '#15803d',
      secondaryColor: '#ffffff',
      ovr: 75,
      starPlayerName: 'Song Min-kyu',
      starPlayerPos: 'FWD',
      starPlayerNat: 'KOR',
      starPlayerAge: 25,
      starPlayerOvr: 76,
      isDomesticClub: false,
    },
    {
      id: 'afc-sydney',
      name: 'Sydney FC',
      shortName: 'SYD',
      country: 'Australia',
      confederation: 'AFC',
      primaryColor: '#0284c7',
      secondaryColor: '#1e3a8a',
      ovr: 73,
      starPlayerName: 'Joe Lolley',
      starPlayerPos: 'FWD',
      starPlayerNat: 'ENG',
      starPlayerAge: 32,
      starPlayerOvr: 74,
      isDomesticClub: false,
    },
    {
      id: 'afc-wakrah',
      name: 'Al-Wakrah',
      shortName: 'WAK',
      country: 'Qatar',
      confederation: 'AFC',
      primaryColor: '#0ea5e9',
      secondaryColor: '#ffffff',
      ovr: 74,
      starPlayerName: 'Gelson Dala',
      starPlayerPos: 'FWD',
      starPlayerNat: 'ANG',
      starPlayerAge: 28,
      starPlayerOvr: 75,
      isDomesticClub: false,
    },
    {
      id: 'afc-kawasaki',
      name: 'Kawasaki Frontale',
      shortName: 'KAW',
      country: 'Japan',
      confederation: 'AFC',
      primaryColor: '#0284c7',
      secondaryColor: '#111827',
      ovr: 76,
      starPlayerName: 'Kota Takai',
      starPlayerPos: 'DEF',
      starPlayerNat: 'JPN',
      starPlayerAge: 20,
      starPlayerOvr: 76,
      isDomesticClub: false,
    },
  ],
  CONMEBOL: [
    {
      id: 'con-flamengo',
      name: 'CR Flamengo',
      shortName: 'FLA',
      country: 'Brazil',
      confederation: 'CONMEBOL',
      primaryColor: '#dc2626',
      secondaryColor: '#111827',
      ovr: 82,
      starPlayerName: 'Pedro Guilherme',
      starPlayerPos: 'FWD',
      starPlayerNat: 'BRA',
      starPlayerAge: 27,
      starPlayerOvr: 82,
      isDomesticClub: false,
    },
    {
      id: 'con-palmeiras',
      name: 'SE Palmeiras',
      shortName: 'PAL',
      country: 'Brazil',
      confederation: 'CONMEBOL',
      primaryColor: '#15803d',
      secondaryColor: '#ffffff',
      ovr: 82,
      starPlayerName: 'Estêvão Willian',
      starPlayerPos: 'FWD',
      starPlayerNat: 'BRA',
      starPlayerAge: 18,
      starPlayerOvr: 81,
      isDomesticClub: false,
    },
    {
      id: 'con-river',
      name: 'River Plate',
      shortName: 'RIV',
      country: 'Argentina',
      confederation: 'CONMEBOL',
      primaryColor: '#ef4444',
      secondaryColor: '#ffffff',
      ovr: 80,
      starPlayerName: 'Franco Mastantuono',
      starPlayerPos: 'MID',
      starPlayerNat: 'ARG',
      starPlayerAge: 18,
      starPlayerOvr: 79,
      isDomesticClub: false,
    },
    {
      id: 'con-botafogo',
      name: 'Botafogo FR',
      shortName: 'BOT',
      country: 'Brazil',
      confederation: 'CONMEBOL',
      primaryColor: '#18181b',
      secondaryColor: '#ffffff',
      ovr: 81,
      starPlayerName: 'Thiago Almada',
      starPlayerPos: 'MID',
      starPlayerNat: 'ARG',
      starPlayerAge: 24,
      starPlayerOvr: 81,
      isDomesticClub: false,
    },
    {
      id: 'con-boca',
      name: 'Boca Juniors',
      shortName: 'BOC',
      country: 'Argentina',
      confederation: 'CONMEBOL',
      primaryColor: '#1d4ed8',
      secondaryColor: '#facc15',
      ovr: 79,
      starPlayerName: 'Edinson Cavani',
      starPlayerPos: 'FWD',
      starPlayerNat: 'URU',
      starPlayerAge: 38,
      starPlayerOvr: 79,
      isDomesticClub: false,
    },
    {
      id: 'con-saopaulo',
      name: 'São Paulo FC',
      shortName: 'SAO',
      country: 'Brazil',
      confederation: 'CONMEBOL',
      primaryColor: '#dc2626',
      secondaryColor: '#111827',
      ovr: 79,
      starPlayerName: 'Lucas Moura',
      starPlayerPos: 'MID',
      starPlayerNat: 'BRA',
      starPlayerAge: 32,
      starPlayerOvr: 80,
      isDomesticClub: false,
    },
    {
      id: 'con-penarol',
      name: 'CA Peñarol',
      shortName: 'PEN',
      country: 'Uruguay',
      confederation: 'CONMEBOL',
      primaryColor: '#facc15',
      secondaryColor: '#111827',
      ovr: 77,
      starPlayerName: 'Leo Fernández',
      starPlayerPos: 'MID',
      starPlayerNat: 'URU',
      starPlayerAge: 26,
      starPlayerOvr: 78,
      isDomesticClub: false,
    },
    {
      id: 'con-racing',
      name: 'Racing Club',
      shortName: 'RAC',
      country: 'Argentina',
      confederation: 'CONMEBOL',
      primaryColor: '#38bdf8',
      secondaryColor: '#ffffff',
      ovr: 79,
      starPlayerName: 'Adrián Martínez',
      starPlayerPos: 'FWD',
      starPlayerNat: 'ARG',
      starPlayerAge: 32,
      starPlayerOvr: 79,
      isDomesticClub: false,
    },
    // Sudamericana pool
    {
      id: 'con-cruzeiro',
      name: 'Cruzeiro EC',
      shortName: 'CRU',
      country: 'Brazil',
      confederation: 'CONMEBOL',
      primaryColor: '#1d4ed8',
      secondaryColor: '#ffffff',
      ovr: 77,
      starPlayerName: 'Matheus Pereira',
      starPlayerPos: 'MID',
      starPlayerNat: 'BRA',
      starPlayerAge: 28,
      starPlayerOvr: 79,
      isDomesticClub: false,
    },
    {
      id: 'con-corinthians',
      name: 'SC Corinthians',
      shortName: 'COR',
      country: 'Brazil',
      confederation: 'CONMEBOL',
      primaryColor: '#111827',
      secondaryColor: '#ffffff',
      ovr: 78,
      starPlayerName: 'Yuri Alberto',
      starPlayerPos: 'FWD',
      starPlayerNat: 'BRA',
      starPlayerAge: 24,
      starPlayerOvr: 78,
      isDomesticClub: false,
    },
    {
      id: 'con-lanus',
      name: 'CA Lanús',
      shortName: 'LAN',
      country: 'Argentina',
      confederation: 'CONMEBOL',
      primaryColor: '#881337',
      secondaryColor: '#ffffff',
      ovr: 75,
      starPlayerName: 'Marcelino Moreno',
      starPlayerPos: 'MID',
      starPlayerNat: 'ARG',
      starPlayerAge: 30,
      starPlayerOvr: 76,
      isDomesticClub: false,
    },
    {
      id: 'con-ldu',
      name: 'LDU Quito',
      shortName: 'LDU',
      country: 'Ecuador',
      confederation: 'CONMEBOL',
      primaryColor: '#e5e7eb',
      secondaryColor: '#1d4ed8',
      ovr: 76,
      starPlayerName: 'Álex Arce',
      starPlayerPos: 'FWD',
      starPlayerNat: 'PAR',
      starPlayerAge: 29,
      starPlayerOvr: 77,
      isDomesticClub: false,
    },
    {
      id: 'con-fortaleza',
      name: 'Fortaleza EC',
      shortName: 'FOR',
      country: 'Brazil',
      confederation: 'CONMEBOL',
      primaryColor: '#2563eb',
      secondaryColor: '#dc2626',
      ovr: 77,
      starPlayerName: 'Juan Lucero',
      starPlayerPos: 'FWD',
      starPlayerNat: 'ARG',
      starPlayerAge: 33,
      starPlayerOvr: 77,
      isDomesticClub: false,
    },
    {
      id: 'con-medellin',
      name: 'Independiente Medellín',
      shortName: 'DIM',
      country: 'Colombia',
      confederation: 'CONMEBOL',
      primaryColor: '#dc2626',
      secondaryColor: '#1d4ed8',
      ovr: 74,
      starPlayerName: 'Brayan León',
      starPlayerPos: 'FWD',
      starPlayerNat: 'COL',
      starPlayerAge: 24,
      starPlayerOvr: 74,
      isDomesticClub: false,
    },
    {
      id: 'con-libertad',
      name: 'Club Libertad',
      shortName: 'LIB',
      country: 'Paraguay',
      confederation: 'CONMEBOL',
      primaryColor: '#18181b',
      secondaryColor: '#ffffff',
      ovr: 75,
      starPlayerName: 'Óscar Cardozo',
      starPlayerPos: 'FWD',
      starPlayerNat: 'PAR',
      starPlayerAge: 41,
      starPlayerOvr: 74,
      isDomesticClub: false,
    },
    {
      id: 'con-colocolo',
      name: 'Colo-Colo',
      shortName: 'COL',
      country: 'Chile',
      confederation: 'CONMEBOL',
      primaryColor: '#ffffff',
      secondaryColor: '#111827',
      ovr: 76,
      starPlayerName: 'Arturo Vidal',
      starPlayerPos: 'MID',
      starPlayerNat: 'CHI',
      starPlayerAge: 37,
      starPlayerOvr: 76,
      isDomesticClub: false,
    },
  ],
  CAF: [
    {
      id: 'caf-ahly',
      name: 'Al Ahly SC',
      shortName: 'AHL',
      country: 'Egypt',
      confederation: 'CAF',
      primaryColor: '#dc2626',
      secondaryColor: '#ffffff',
      ovr: 79,
      starPlayerName: 'Emam Ashour',
      starPlayerPos: 'MID',
      starPlayerNat: 'EGY',
      starPlayerAge: 27,
      starPlayerOvr: 79,
      isDomesticClub: false,
    },
    {
      id: 'caf-sundowns',
      name: 'Mamelodi Sundowns',
      shortName: 'SUN',
      country: 'South Africa',
      confederation: 'CAF',
      primaryColor: '#eab308',
      secondaryColor: '#15803d',
      ovr: 77,
      starPlayerName: 'Ronwen Williams',
      starPlayerPos: 'GK',
      starPlayerNat: 'RSA',
      starPlayerAge: 33,
      starPlayerOvr: 79,
      isDomesticClub: false,
    },
    {
      id: 'caf-esperance',
      name: 'Espérance de Tunis',
      shortName: 'EST',
      country: 'Tunisia',
      confederation: 'CAF',
      primaryColor: '#dc2626',
      secondaryColor: '#facc15',
      ovr: 76,
      starPlayerName: 'Youcef Belaïli',
      starPlayerPos: 'FWD',
      starPlayerNat: 'ALG',
      starPlayerAge: 33,
      starPlayerOvr: 77,
      isDomesticClub: false,
    },
    {
      id: 'caf-wydad',
      name: 'Wydad AC',
      shortName: 'WAC',
      country: 'Morocco',
      confederation: 'CAF',
      primaryColor: '#dc2626',
      secondaryColor: '#ffffff',
      ovr: 76,
      starPlayerName: 'Jamal Harkass',
      starPlayerPos: 'DEF',
      starPlayerNat: 'MAR',
      starPlayerAge: 29,
      starPlayerOvr: 76,
      isDomesticClub: false,
    },
    {
      id: 'caf-raja',
      name: 'Raja CA',
      shortName: 'RCA',
      country: 'Morocco',
      confederation: 'CAF',
      primaryColor: '#16a34a',
      secondaryColor: '#ffffff',
      ovr: 75,
      starPlayerName: 'Yousri Bouzok',
      starPlayerPos: 'FWD',
      starPlayerNat: 'ALG',
      starPlayerAge: 28,
      starPlayerOvr: 76,
      isDomesticClub: false,
    },
    {
      id: 'caf-pyramids',
      name: 'Pyramids FC',
      shortName: 'PYR',
      country: 'Egypt',
      confederation: 'CAF',
      primaryColor: '#1d4ed8',
      secondaryColor: '#ffffff',
      ovr: 76,
      starPlayerName: 'Fiston Mayele',
      starPlayerPos: 'FWD',
      starPlayerNat: 'COD',
      starPlayerAge: 30,
      starPlayerOvr: 77,
      isDomesticClub: false,
    },
    {
      id: 'caf-mazembe',
      name: 'TP Mazembe',
      shortName: 'TPM',
      country: 'DR Congo',
      confederation: 'CAF',
      primaryColor: '#111827',
      secondaryColor: '#ffffff',
      ovr: 74,
      starPlayerName: 'Fily Traoré',
      starPlayerPos: 'FWD',
      starPlayerNat: 'MLI',
      starPlayerAge: 23,
      starPlayerOvr: 75,
      isDomesticClub: false,
    },
    {
      id: 'caf-orlando',
      name: 'Orlando Pirates',
      shortName: 'ORL',
      country: 'South Africa',
      confederation: 'CAF',
      primaryColor: '#18181b',
      secondaryColor: '#dc2626',
      ovr: 75,
      starPlayerName: 'Relebohile Mofokeng',
      starPlayerPos: 'FWD',
      starPlayerNat: 'RSA',
      starPlayerAge: 20,
      starPlayerOvr: 76,
      isDomesticClub: false,
    },
  ],
  CONCACAF: [
    {
      id: 'ccc-miami',
      name: 'Inter Miami CF',
      shortName: 'MIA',
      country: 'USA',
      confederation: 'CONCACAF',
      primaryColor: '#ec4899',
      secondaryColor: '#111827',
      ovr: 80,
      starPlayerName: 'Lionel Messi',
      starPlayerPos: 'FWD',
      starPlayerNat: 'ARG',
      starPlayerAge: 38,
      starPlayerOvr: 88,
      isDomesticClub: false,
    },
    {
      id: 'ccc-america',
      name: 'Club América',
      shortName: 'AME',
      country: 'Mexico',
      confederation: 'CONCACAF',
      primaryColor: '#facc15',
      secondaryColor: '#1e3a8a',
      ovr: 79,
      starPlayerName: 'Henry Martín',
      starPlayerPos: 'FWD',
      starPlayerNat: 'MEX',
      starPlayerAge: 32,
      starPlayerOvr: 80,
      isDomesticClub: false,
    },
    {
      id: 'ccc-monterrey',
      name: 'CF Monterrey',
      shortName: 'MTY',
      country: 'Mexico',
      confederation: 'CONCACAF',
      primaryColor: '#1e3a8a',
      secondaryColor: '#ffffff',
      ovr: 78,
      starPlayerName: 'Sergio Canales',
      starPlayerPos: 'MID',
      starPlayerNat: 'ESP',
      starPlayerAge: 34,
      starPlayerOvr: 80,
      isDomesticClub: false,
    },
    {
      id: 'ccc-tigres',
      name: 'Tigres UANL',
      shortName: 'TIG',
      country: 'Mexico',
      confederation: 'CONCACAF',
      primaryColor: '#f59e0b',
      secondaryColor: '#1d4ed8',
      ovr: 78,
      starPlayerName: 'André-Pierre Gignac',
      starPlayerPos: 'FWD',
      starPlayerNat: 'FRA',
      starPlayerAge: 39,
      starPlayerOvr: 78,
      isDomesticClub: false,
    },
    {
      id: 'ccc-columbus',
      name: 'Columbus Crew',
      shortName: 'CLB',
      country: 'USA',
      confederation: 'CONCACAF',
      primaryColor: '#eab308',
      secondaryColor: '#111827',
      ovr: 77,
      starPlayerName: 'Cucho Hernández',
      starPlayerPos: 'FWD',
      starPlayerNat: 'COL',
      starPlayerAge: 26,
      starPlayerOvr: 79,
      isDomesticClub: false,
    },
    {
      id: 'ccc-lafc',
      name: 'Los Angeles FC',
      shortName: 'LAFC',
      country: 'USA',
      confederation: 'CONCACAF',
      primaryColor: '#111827',
      secondaryColor: '#d97706',
      ovr: 77,
      starPlayerName: 'Denis Bouanga',
      starPlayerPos: 'FWD',
      starPlayerNat: 'GAB',
      starPlayerAge: 30,
      starPlayerOvr: 79,
      isDomesticClub: false,
    },
    {
      id: 'ccc-cruzazul',
      name: 'Cruz Azul',
      shortName: 'CAZ',
      country: 'Mexico',
      confederation: 'CONCACAF',
      primaryColor: '#2563eb',
      secondaryColor: '#ffffff',
      ovr: 78,
      starPlayerName: 'Carlos Rodríguez',
      starPlayerPos: 'MID',
      starPlayerNat: 'MEX',
      starPlayerAge: 28,
      starPlayerOvr: 78,
      isDomesticClub: false,
    },
    {
      id: 'ccc-pachuca',
      name: 'CF Pachuca',
      shortName: 'PAC',
      country: 'Mexico',
      confederation: 'CONCACAF',
      primaryColor: '#1e40af',
      secondaryColor: '#ffffff',
      ovr: 76,
      starPlayerName: 'Salomón Rondón',
      starPlayerPos: 'FWD',
      starPlayerNat: 'VEN',
      starPlayerAge: 35,
      starPlayerOvr: 78,
      isDomesticClub: false,
    },
  ],
};

// Initial authentic pre-career historical records for each competition
const SEEDED_COMPETITION_HISTORY: CompetitionHistoryRecord[] = [
  {
    competitionId: 'ucl',
    season: 0,
    championName: 'Real Madrid',
    championCountry: 'Spain',
    runnerUpName: 'Borussia Dortmund',
    finalScore: '2-0',
    topScorerName: 'Kylian Mbappé',
    topScorerGoals: 8,
  },
  {
    competitionId: 'uel',
    season: 0,
    championName: 'Atalanta BC',
    championCountry: 'Italy',
    runnerUpName: 'Bayer Leverkusen',
    finalScore: '3-0',
    topScorerName: 'Pierre-Emerick Aubameyang',
    topScorerGoals: 10,
  },
  {
    competitionId: 'uecl',
    season: 0,
    championName: 'Olympiacos',
    championCountry: 'Greece',
    runnerUpName: 'Fiorentina',
    finalScore: '1-0',
    topScorerName: 'Ayoub El Kaabi',
    topScorerGoals: 11,
  },
  {
    competitionId: 'usc',
    season: 0,
    championName: 'Real Madrid',
    championCountry: 'Spain',
    runnerUpName: 'Atalanta BC',
    finalScore: '2-0',
    topScorerName: 'Kylian Mbappé',
    topScorerGoals: 1,
  },
  {
    competitionId: 'acle',
    season: 0,
    championName: 'Al-Ain',
    championCountry: 'UAE',
    runnerUpName: 'Yokohama F. Marinos',
    finalScore: '6-3',
    topScorerName: 'Soufiane Rahimi',
    topScorerGoals: 13,
  },
  {
    competitionId: 'acl2',
    season: 0,
    championName: 'Central Coast Mariners',
    championCountry: 'Australia',
    runnerUpName: 'Al-Ahed',
    finalScore: '1-0',
    topScorerName: 'Marco Túlio',
    topScorerGoals: 8,
  },
  {
    competitionId: 'libertadores',
    season: 0,
    championName: 'Botafogo FR',
    championCountry: 'Brazil',
    runnerUpName: 'Atlético Mineiro',
    finalScore: '3-1',
    topScorerName: 'Júnior Santos',
    topScorerGoals: 10,
  },
  {
    competitionId: 'sudamericana',
    season: 0,
    championName: 'Racing Club',
    championCountry: 'Argentina',
    runnerUpName: 'Cruzeiro EC',
    finalScore: '3-1',
    topScorerName: 'Adrián Martínez',
    topScorerGoals: 10,
  },
  {
    competitionId: 'caf-cl',
    season: 0,
    championName: 'Al Ahly SC',
    championCountry: 'Egypt',
    runnerUpName: 'Espérance de Tunis',
    finalScore: '1-0',
    topScorerName: 'Wessam Abou Ali',
    topScorerGoals: 7,
  },
  {
    competitionId: 'concacaf-cc',
    season: 0,
    championName: 'CF Pachuca',
    championCountry: 'Mexico',
    runnerUpName: 'Columbus Crew',
    finalScore: '3-0',
    topScorerName: 'Salomón Rondón',
    topScorerGoals: 9,
  },
];

function leagueConfederation(leagueId: LeagueId): ConfederationId {
  if (leagueId === 'persian-gulf-pro-league') return 'AFC';
  if (leagueId === 'mls') return 'CONCACAF';
  return 'UEFA';
}

function clubToInternationalSummary(club: Club): InternationalClubSummary {
  const leagueDef = getLeagueDef(club.leagueId);
  const star =
    [...club.squad].sort((a, b) => {
      const aScore = a.rating + (a.position === 'FWD' ? 2 : a.position === 'MID' ? 1 : 0);
      const bScore = b.rating + (b.position === 'FWD' ? 2 : b.position === 'MID' ? 1 : 0);
      return bScore - aScore;
    })[0] ?? club.squad[0];

  return {
    id: club.id,
    name: club.name,
    shortName: club.shortName,
    country: leagueDef.country,
    confederation: leagueConfederation(club.leagueId),
    primaryColor: club.primaryColor,
    secondaryColor: club.secondaryColor,
    ovr: club.baseOvr,
    starPlayerName: star?.name ?? club.name,
    starPlayerPos: star?.position ?? 'FWD',
    starPlayerNat: star?.nationality ?? 'ENG',
    starPlayerAge: star?.age ?? 26,
    starPlayerOvr: star?.rating ?? club.baseOvr,
    isDomesticClub: true,
  };
}

const SYNTHETIC_CLUB_CACHE = new Map<string, Club>();

const SYNTHETIC_POOLS: Record<Exclude<ConfederationId, 'UEFA'>, { first: string[]; last: string[] }> = {
  AFC: {
    first: ['Ali', 'Hassan', 'Tariq', 'Koji', 'Min-jae', 'Reza', 'Saeed', 'Yuto', 'Omar', 'Faisal', 'Takumi', 'Amir'],
    last: ['Al-Ghamdi', 'Moradi', 'Tanaka', 'Kim', 'Al-Mansour', 'Karimi', 'Watanabe', 'Park', 'Al-Harbi', 'Sato', 'Rostami', 'Choi'],
  },
  CONMEBOL: {
    first: ['Lucas', 'Mateo', 'Gabriel', 'Matías', 'Bruno', 'Enzo', 'Thiago', 'Nicolás', 'Rafael', 'Joaquín', 'Rodrigo', 'Franco'],
    last: ['Silva', 'Gómez', 'Oliveira', 'Rodríguez', 'Santos', 'Fernández', 'Pereira', 'Martínez', 'Costa', 'Álvarez', 'Ribeiro', 'Acuña'],
  },
  CAF: {
    first: ['Mohamed', 'Youssef', 'Chancel', 'Ibrahim', 'Percy', 'Hamza', 'Moussa', 'Karim', 'Samuel', 'Achraf', 'Sadio', 'Amadou'],
    last: ['El-Shenawy', 'Diallo', 'Tau', 'Benali', 'Mensah', 'Bennani', 'Kamara', 'Mabrouk', 'Zungu', 'Traoré', 'Kouyaté', 'Ndiaye'],
  },
  CONCACAF: {
    first: ['Diego', 'Carlos', 'Tyler', 'Jonathan', 'Mateo', 'Luis', 'Kevin', 'Alejandro', 'Jordan', 'Jesús', 'Christian', 'Brandon'],
    last: ['Vega', 'Reyes', 'Adams', 'Morales', 'Hernández', 'Gutiérrez', 'Moore', 'Sánchez', 'Miller', 'Castillo', 'Flores', 'Cruz'],
  },
};

function hashStringDeterministic(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function findInternationalClubSummary(
  clubId: string,
  participants?: InternationalClubSummary[]
): InternationalClubSummary | undefined {
  const fromParticipants = participants?.find((p) => p.id === clubId);
  if (fromParticipants) return fromParticipants;
  for (const list of Object.values(GLOBAL_NON_UEFA_CLUBS)) {
    const found = list.find((c) => c.id === clubId);
    if (found) return found;
  }
  return undefined;
}

/**
 * Resolves any domestic or global club into a full playable 21-man Club object
 * ready for matchSim.ts and LiveMatchView.tsx.
 */
export function resolvePlayableInternationalClub(
  clubId: string,
  clubs: Record<string, Club>,
  participants?: InternationalClubSummary[]
): Club | null {
  if (clubs[clubId]) return clubs[clubId];
  const summary = findInternationalClubSummary(clubId, participants);
  if (!summary) return null;

  const cacheKey = `${summary.id}:${summary.ovr}:${summary.starPlayerOvr}`;
  const cached = SYNTHETIC_CLUB_CACHE.get(cacheKey);
  if (cached) return cached;

  const conf: Exclude<ConfederationId, 'UEFA'> =
    summary.confederation === 'UEFA' ? 'AFC' : summary.confederation;
  const pool = SYNTHETIC_POOLS[conf];
  const slotsNeeded: Position[] = [
    'GK', 'DEF', 'DEF', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'FWD', 'FWD', 'FWD',
    'GK', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'MID', 'FWD', 'FWD', 'FWD',
  ];
  const rolesByPos: Record<Position, string[]> = {
    GK: ['Shot Stopper', 'Sweeper Keeper'],
    DEF: ['Ball-Playing CB', 'Full-Back', 'Stopper'],
    MID: ['Deep-Lying Playmaker', 'Box-to-Box', 'Attacking Mid'],
    FWD: ['Inside Forward', 'Target Striker', 'Inverted Winger'],
  };

  let starPlaced = false;
  const squad: Player[] = slotsNeeded.map((pos, idx) => {
    const seed = hashStringDeterministic(`${summary.id}-${idx}`);
    const useStar = !starPlaced && pos === summary.starPlayerPos;
    if (useStar) {
      starPlaced = true;
      return ensurePlayerNationalityProfile(
        ensurePlayerCondition(
          ensurePlayerCareerProfile({
            id: `${summary.id}-star`,
            name: summary.starPlayerName,
            age: summary.starPlayerAge,
            position: summary.starPlayerPos,
            role: rolesByPos[summary.starPlayerPos][0],
            rating: summary.starPlayerOvr,
            nationality: summary.starPlayerNat,
            shirtNumber: summary.starPlayerPos === 'GK' ? 1 : summary.starPlayerPos === 'FWD' ? 10 : 8,
            value: 18_000_000,
            wage: 95_000,
            goals: 0,
            assists: 0,
            appearances: 0,
            yellowCards: 0,
            monthsAtClub: 36,
            availabilityStatus: 'not-for-sale',
          })
        )
      );
    }

    const first = pool.first[(seed + idx * 3) % pool.first.length];
    const last = pool.last[(seed + idx * 5) % pool.last.length];
    const isStarter = idx < 11;
    const ratingDelta = isStarter ? (seed % 5) - 2 : -((seed % 5) + 2);
    const rating = Math.max(64, Math.min(89, summary.ovr + ratingDelta));
    const age = 20 + (seed % 13);
    const roleList = rolesByPos[pos];
    return ensurePlayerNationalityProfile(
      ensurePlayerCondition(
        ensurePlayerCareerProfile({
          id: `${summary.id}-p${idx}`,
          name: `${first} ${last}`,
          age,
          position: pos,
          role: roleList[seed % roleList.length],
          rating,
          nationality: summary.starPlayerNat,
          shirtNumber: idx === 0 ? 1 : idx + 2,
          value: Math.max(1_200_000, (rating - 60) * 850_000),
          wage: Math.max(12_000, (rating - 60) * 3_500),
          goals: 0,
          assists: 0,
          appearances: 0,
          yellowCards: 0,
          monthsAtClub: 18 + (seed % 30),
          availabilityStatus: 'not-for-sale',
        })
      )
    );
  });

  const baseClub: Club = {
    id: summary.id,
    name: summary.name,
    shortName: summary.shortName,
    leagueId: 'premier-league',
    primaryColor: summary.primaryColor,
    secondaryColor: summary.secondaryColor,
    stadium: `${summary.name} Arena`,
    budget: 45_000_000,
    baseOvr: summary.ovr,
    objective: {
      label: 'Continental Contender',
      targetMaxRank: 2,
      prizeBonus: 5_000_000,
    },
    formation: '4-3-3',
    mentality: summary.ovr >= 79 ? 'attacking' : 'balanced',
    squad: autoPickLineup(squad, '4-3-3'),
  };
  baseClub.tactics = createDefaultClubTactics(baseClub);
  SYNTHETIC_CLUB_CACHE.set(cacheKey, baseClub);
  return baseClub;
}

/**
 * Generate a 6-round league phase for 8 clubs (no duplicate fixtures, balanced 3H/3A).
 * Scheduled on domestic matchdays 2, 4, 6, 8, 10, 12.
 */
function buildLeaguePhaseMatches(
  competitionId: InternationalCompetitionId,
  season: number,
  participants: InternationalClubSummary[]
): CompetitionMatch[] {
  const teams = participants.slice(0, 8);
  if (teams.length < 2) return [];
  const n = teams.length;
  const scheduledMatchdays = [2, 4, 6, 8, 10, 12];
  const matches: CompetitionMatch[] = [];
  const fixed = teams[0];
  const rotating = teams.slice(1);

  for (let round = 0; round < Math.min(6, n - 1); round++) {
    const order = [fixed, ...rotating];
    const md = scheduledMatchdays[round] ?? (round + 1) * 2;
    for (let i = 0; i < Math.floor(n / 2); i++) {
      const a = order[i];
      const b = order[n - 1 - i];
      const swap = (round + i) % 2 === 1;
      const home = swap ? b : a;
      const away = swap ? a : b;
      matches.push({
        id: `${competitionId}-s${season}-r${round + 1}-${i}`,
        competitionId,
        stage: 'league-phase',
        roundNumber: round + 1,
        scheduledMatchday: md,
        homeClubId: home.id,
        homeClubName: home.name,
        homeShortName: home.shortName,
        homeColor: home.primaryColor,
        awayClubId: away.id,
        awayClubName: away.name,
        awayShortName: away.shortName,
        awayColor: away.primaryColor,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        scorers: [],
      });
    }
    const last = rotating.pop()!;
    rotating.unshift(last);
  }
  return matches;
}

/**
 * Split 8 clubs into Group A & Group B (4 each), generating a 6-round double round-robin
 * aligned with matchdays 2, 4, 6, 8, 10, 12.
 */
function buildGroupStageMatches(
  competitionId: InternationalCompetitionId,
  season: number,
  participants: InternationalClubSummary[]
): CompetitionMatch[] {
  const teams = participants.slice(0, 8);
  if (teams.length < 8) return buildLeaguePhaseMatches(competitionId, season, teams);

  const groupA = [teams[0], teams[3], teams[4], teams[7]];
  const groupB = [teams[1], teams[2], teams[5], teams[6]];
  const scheduledMatchdays = [2, 4, 6, 8, 10, 12];
  const matches: CompetitionMatch[] = [];

  const buildFourClubDoubleRR = (groupId: 'A' | 'B', grp: InternationalClubSummary[]) => {
    const fixed = grp[0];
    const rotating = grp.slice(1);
    const firstLegRounds: Array<Array<[InternationalClubSummary, InternationalClubSummary]>> = [];
    for (let r = 0; r < 3; r++) {
      const order = [fixed, ...rotating];
      firstLegRounds.push([
        r % 2 === 0 ? [order[0], order[3]] : [order[3], order[0]],
        r % 2 === 1 ? [order[1], order[2]] : [order[2], order[1]],
      ]);
      rotating.unshift(rotating.pop()!);
    }

    const allRounds = [
      ...firstLegRounds,
      ...firstLegRounds.map((pairs) =>
        pairs.map(([h, a]): [InternationalClubSummary, InternationalClubSummary] => [a, h])
      ),
    ];

    allRounds.forEach((pairs, roundIdx) => {
      const md = scheduledMatchdays[roundIdx] ?? (roundIdx + 1) * 2;
      pairs.forEach(([home, away], matchIdx) => {
        matches.push({
          id: `${competitionId}-s${season}-g${groupId}-r${roundIdx + 1}-${matchIdx}`,
          competitionId,
          stage: 'league-phase',
          groupId,
          roundNumber: roundIdx + 1,
          scheduledMatchday: md,
          homeClubId: home.id,
          homeClubName: home.name,
          homeShortName: home.shortName,
          homeColor: home.primaryColor,
          awayClubId: away.id,
          awayClubName: away.name,
          awayShortName: away.shortName,
          awayColor: away.primaryColor,
          played: false,
          homeGoals: 0,
          awayGoals: 0,
          scorers: [],
        });
      });
    });
  };

  buildFourClubDoubleRR('A', groupA);
  buildFourClubDoubleRR('B', groupB);
  return matches;
}

/**
 * Direct 8-club two-legged Knockout Bracket (QF Leg 1 MD 6, QF Leg 2 MD 8).
 */
function buildKnockoutBracketMatches(
  competitionId: InternationalCompetitionId,
  season: number,
  participants: InternationalClubSummary[]
): CompetitionMatch[] {
  const teams = participants.slice(0, 8);
  const pairs: [number, number][] = [
    [0, 7],
    [3, 4],
    [1, 6],
    [2, 5],
  ];
  const matches: CompetitionMatch[] = [];
  pairs.forEach(([hi, lo], idx) => {
    const high = teams[hi];
    const low = teams[lo];
    if (!high || !low) return;
    const tieId = `${competitionId}-s${season}-qf${idx + 1}`;
    matches.push(
      {
        id: `${tieId}-leg1`,
        competitionId,
        stage: 'quarter-finals',
        roundNumber: 7,
        scheduledMatchday: 6,
        leg: 1,
        tieId,
        homeClubId: low.id,
        homeClubName: low.name,
        homeShortName: low.shortName,
        homeColor: low.primaryColor,
        awayClubId: high.id,
        awayClubName: high.name,
        awayShortName: high.shortName,
        awayColor: high.primaryColor,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        scorers: [],
      },
      {
        id: `${tieId}-leg2`,
        competitionId,
        stage: 'quarter-finals',
        roundNumber: 8,
        scheduledMatchday: 8,
        leg: 2,
        tieId,
        homeClubId: high.id,
        homeClubName: high.name,
        homeShortName: high.shortName,
        homeColor: high.primaryColor,
        awayClubId: low.id,
        awayClubName: low.name,
        awayShortName: low.shortName,
        awayColor: low.primaryColor,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        scorers: [],
      }
    );
  });
  return matches;
}

export function computeCompetitionStandings(
  participants: InternationalClubSummary[],
  matches: CompetitionMatch[],
  qualifiedCutoff = 4
): CompetitionStandingsRow[] {
  const map = new Map<string, CompetitionStandingsRow>();
  for (const club of participants) {
    map.set(club.id, {
      rank: 0,
      clubId: club.id,
      clubName: club.name,
      shortName: club.shortName,
      country: club.country,
      primaryColor: club.primaryColor,
      secondaryColor: club.secondaryColor,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      gd: 0,
      points: 0,
    });
  }

  for (const m of matches) {
    if (!m.played || m.stage !== 'league-phase') continue;
    const h = map.get(m.homeClubId);
    const a = map.get(m.awayClubId);
    if (!h || !a) continue;
    h.played++;
    a.played++;
    h.gf += m.homeGoals;
    h.ga += m.awayGoals;
    a.gf += m.awayGoals;
    a.ga += m.homeGoals;
    if (m.homeGoals > m.awayGoals) {
      h.won++;
      h.points += 3;
      a.lost++;
    } else if (m.awayGoals > m.homeGoals) {
      a.won++;
      a.points += 3;
      h.lost++;
    } else {
      h.drawn++;
      a.drawn++;
      h.points += 1;
      a.points += 1;
    }
  }

  const rows = Array.from(map.values()).map((r) => ({ ...r, gd: r.gf - r.ga }));
  rows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.gd !== a.gd) return b.gd - a.gd;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return a.clubName.localeCompare(b.clubName);
  });
  rows.forEach((r, idx) => {
    r.rank = idx + 1;
    r.qualified = idx < qualifiedCutoff;
  });
  return rows;
}

export function computeCompetitionGroups(
  participants: InternationalClubSummary[],
  matches: CompetitionMatch[]
): CompetitionGroup[] {
  const teams = participants.slice(0, 8);
  if (teams.length < 8) return [];
  const groupATeams = [teams[0], teams[3], teams[4], teams[7]];
  const groupBTeams = [teams[1], teams[2], teams[5], teams[6]];
  const groupAMatches = matches.filter((m) => m.groupId === 'A');
  const groupBMatches = matches.filter((m) => m.groupId === 'B');
  return [
    {
      groupId: 'A',
      nameEn: 'Group A',
      nameFa: 'گروه A',
      standings: computeCompetitionStandings(groupATeams, groupAMatches, 2),
    },
    {
      groupId: 'B',
      nameEn: 'Group B',
      nameFa: 'گروه B',
      standings: computeCompetitionStandings(groupBTeams, groupBMatches, 2),
    },
  ];
}

function buildSuperCupEdition(
  season: number,
  uclHolder: InternationalClubSummary,
  uelHolder: InternationalClubSummary,
  userClubId: string
): CompetitionEdition {
  const participants = [uclHolder, uelHolder];
  const match: CompetitionMatch = {
    id: `usc-s${season}-final`,
    competitionId: 'usc',
    stage: 'super-cup',
    roundNumber: 0,
    scheduledMatchday: 1,
    homeClubId: uclHolder.id,
    homeClubName: uclHolder.name,
    homeShortName: uclHolder.shortName,
    homeColor: uclHolder.primaryColor,
    awayClubId: uelHolder.id,
    awayClubName: uelHolder.name,
    awayShortName: uelHolder.shortName,
    awayColor: uelHolder.primaryColor,
    played: false,
    homeGoals: 0,
    awayGoals: 0,
    scorers: [],
  };
  const userParticipating = participants.some((p) => p.id === userClubId);
  return {
    competitionId: 'usc',
    season,
    format: 'super-cup',
    phase: 'final',
    participants,
    standings: [],
    matches: [match],
    topScorers: [],
    topAssisters: [],
    playerStats: [],
    userParticipating,
    userStatus: userParticipating ? 'Super Cup Finalist' : 'Not Qualified',
    userStatusFa: userParticipating ? 'فینالیست سوپرجام اروپا' : 'غایب در این دوره',
    userPrizeEarned: userParticipating ? INTERNATIONAL_COMPETITIONS.usc.participationPrize : 0,
  };
}

function buildStandardEdition(
  competitionId: InternationalCompetitionId,
  season: number,
  participants: InternationalClubSummary[],
  userClubId: string
): CompetitionEdition {
  const def = INTERNATIONAL_COMPETITIONS[competitionId];
  const userParticipating = participants.some((p) => p.id === userClubId);

  if (def.format === 'group-stage') {
    const matches = buildGroupStageMatches(competitionId, season, participants);
    const groups = computeCompetitionGroups(participants, matches);
    const standings = computeCompetitionStandings(participants, matches, 4);
    return {
      competitionId,
      season,
      format: 'group-stage',
      phase: 'league-phase',
      participants,
      standings,
      groups,
      matches,
      topScorers: [],
      topAssisters: [],
      playerStats: [],
      userParticipating,
      userStatus: userParticipating ? 'Group Stage' : 'Not Qualified',
      userStatusFa: userParticipating ? 'مرحله گروهی' : 'عدم صعود',
      userPrizeEarned: userParticipating ? def.participationPrize : 0,
    };
  }

  if (def.format === 'knockout-bracket') {
    const matches = buildKnockoutBracketMatches(competitionId, season, participants);
    return {
      competitionId,
      season,
      format: 'knockout-bracket',
      phase: 'knockout-qf',
      participants,
      standings: [],
      matches,
      topScorers: [],
      topAssisters: [],
      playerStats: [],
      userParticipating,
      userStatus: userParticipating ? 'Quarter-Finals' : 'Not Qualified',
      userStatusFa: userParticipating ? 'یک‌چهارم نهایی' : 'عدم صعود',
      userPrizeEarned: userParticipating ? def.participationPrize : 0,
    };
  }

  const matches = buildLeaguePhaseMatches(competitionId, season, participants);
  const standings = computeCompetitionStandings(participants, matches, 8);
  return {
    competitionId,
    season,
    format: 'league-phase',
    phase: 'league-phase',
    participants,
    standings,
    matches,
    topScorers: [],
    topAssisters: [],
    playerStats: [],
    userParticipating,
    userStatus: userParticipating ? 'League Phase' : 'Not Qualified',
    userStatusFa: userParticipating ? 'مرحله لیگی' : 'عدم صعود',
    userPrizeEarned: userParticipating ? def.participationPrize : 0,
  };
}

/**
 * Qualify European clubs into UCL (8 clubs), UEL (8 clubs), and UECL (8 clubs)
 * based on domestic league standings (if provided from prior season) or initial club strength.
 */
function selectEuropeanQualifiers(
  clubs: Record<string, Club>,
  userLeagueId: LeagueId,
  priorUserLeagueStandings?: { clubId: string; rank: number }[]
): {
  ucl: InternationalClubSummary[];
  uel: InternationalClubSummary[];
  uecl: InternationalClubSummary[];
} {
  const euroLeagues = LEAGUES.filter((l) => leagueConfederation(l.id) === 'UEFA');
  const effectiveUserEuroLeague =
    leagueConfederation(userLeagueId) === 'UEFA' ? userLeagueId : 'premier-league';

  const rankedByLeague = new Map<LeagueId, Club[]>();
  for (const league of euroLeagues) {
    const lClubs = getClubsForLeague(clubs, league.id);
    if (league.id === userLeagueId && priorUserLeagueStandings && priorUserLeagueStandings.length > 0) {
      const rankMap = new Map(priorUserLeagueStandings.map((r) => [r.clubId, r.rank]));
      lClubs.sort((a, b) => (rankMap.get(a.id) ?? 99) - (rankMap.get(b.id) ?? 99));
    } else {
      lClubs.sort((a, b) => b.baseOvr - a.baseOvr || b.budget - a.budget);
    }
    rankedByLeague.set(league.id, lClubs);
  }

  const pickUnique = (candidates: Club[], used: Set<string>, limit: number): InternationalClubSummary[] => {
    const out: InternationalClubSummary[] = [];
    for (const c of candidates) {
      if (out.length >= limit) break;
      if (used.has(c.id)) continue;
      used.add(c.id);
      out.push(clubToInternationalSummary(c));
    }
    return out;
  };

  const used = new Set<string>();
  const userLeagueOrdered = rankedByLeague.get(effectiveUserEuroLeague) ?? [];

  // UCL: Top 2 from user's European league + champions & runners-up from the other 5 European leagues (total 8)
  const uclCandidates: Club[] = [
    ...userLeagueOrdered.slice(0, 2),
    ...euroLeagues.filter((l) => l.id !== effectiveUserEuroLeague).flatMap((l) =>
      (rankedByLeague.get(l.id) ?? []).slice(0, 1)
    ),
    ...euroLeagues.filter((l) => l.id !== effectiveUserEuroLeague).flatMap((l) =>
      (rankedByLeague.get(l.id) ?? []).slice(1, 2)
    ),
  ];
  const ucl = pickUnique(uclCandidates, used, 8);

  // UEL: 3rd & 4th from user's European league + 2nd/3rd from other European leagues (total 8)
  const uelCandidates: Club[] = [
    ...userLeagueOrdered.slice(2, 4),
    ...euroLeagues.filter((l) => l.id !== effectiveUserEuroLeague).flatMap((l) =>
      (rankedByLeague.get(l.id) ?? []).slice(1, 3)
    ),
  ];
  const uel = pickUnique(uelCandidates, used, 8);

  // UECL: 5th & 6th from user's European league + 4th/5th from other European leagues (total 8)
  const ueclCandidates: Club[] = [
    ...userLeagueOrdered.slice(4, 6),
    ...euroLeagues.filter((l) => l.id !== effectiveUserEuroLeague).flatMap((l) =>
      (rankedByLeague.get(l.id) ?? []).slice(3, 5)
    ),
  ];
  const uecl = pickUnique(ueclCandidates, used, 8);

  return { ucl, uel, uecl };
}

function selectRegionalLeagueParticipants(
  clubs: Record<string, Club>,
  leagueId: LeagueId,
  userLeagueId: LeagueId,
  priorUserLeagueStandings: { clubId: string; rank: number }[] | undefined,
  fallbackPool: InternationalClubSummary[],
  excludedNames: Set<string>,
  primarySlots: number,
  secondarySlots: number
): { primary: InternationalClubSummary[]; secondary: InternationalClubSummary[] } {
  const domesticClubs = getClubsForLeague(clubs, leagueId);
  if (leagueId === userLeagueId && priorUserLeagueStandings && priorUserLeagueStandings.length > 0) {
    const rankMap = new Map(priorUserLeagueStandings.map((r) => [r.clubId, r.rank]));
    domesticClubs.sort((a, b) => (rankMap.get(a.id) ?? 99) - (rankMap.get(b.id) ?? 99));
  } else {
    domesticClubs.sort((a, b) => b.baseOvr - a.baseOvr || b.budget - a.budget);
  }

  const domSummaries = domesticClubs.map(clubToInternationalSummary);
  const domPrimary = domSummaries.slice(0, primarySlots);
  const domSecondary = domSummaries.slice(primarySlots, primarySlots + secondarySlots);

  const filteredFallback = fallbackPool.filter((c) => !excludedNames.has(c.name));
  const primary = [...domPrimary, ...filteredFallback].slice(0, 8);
  const usedInPrimary = new Set(primary.map((c) => c.id));
  const remainingFallback = filteredFallback.filter((c) => !usedInPrimary.has(c.id));
  const secondary = [...domSecondary, ...remainingFallback].slice(0, 8);

  return { primary, secondary };
}

export function createInitialInternationalCompetitions(
  clubs: Record<string, Club>,
  userLeagueId: LeagueId,
  userClubId: string,
  season = 1,
  priorUserLeagueStandings?: { clubId: string; rank: number }[],
  priorHistory?: CompetitionHistoryRecord[],
  priorChampions?: { uclHolderId?: string; uelHolderId?: string }
): InternationalCompetitionsState {
  const { ucl, uel, uecl } = selectEuropeanQualifiers(clubs, userLeagueId, priorUserLeagueStandings);

  const uclHolderClub =
    (priorChampions?.uclHolderId && clubs[priorChampions.uclHolderId]) ||
    clubs['rma'] ||
    clubs[ucl[0]?.id];
  const uelHolderClub =
    (priorChampions?.uelHolderId && clubs[priorChampions.uelHolderId]) ||
    clubs['lev'] ||
    clubs[uel[0]?.id];

  const uclHolder = clubToInternationalSummary(uclHolderClub);
  const uelHolder =
    uelHolderClub.id === uclHolderClub.id && uel[0]
      ? uel[0]
      : clubToInternationalSummary(uelHolderClub);

  const afcSelection = selectRegionalLeagueParticipants(
    clubs,
    'persian-gulf-pro-league',
    userLeagueId,
    priorUserLeagueStandings,
    GLOBAL_NON_UEFA_CLUBS.AFC,
    new Set(['Persepolis FC', 'Sepahan SC', 'Esteghlal FC', 'Tractor SC']),
    3,
    2
  );
  const afcElite = afcSelection.primary;
  const afcTwo = afcSelection.secondary;

  const libTeams = GLOBAL_NON_UEFA_CLUBS.CONMEBOL.slice(0, 8);
  const sudTeams = GLOBAL_NON_UEFA_CLUBS.CONMEBOL.slice(8, 16);
  const cafTeams = GLOBAL_NON_UEFA_CLUBS.CAF.slice(0, 8);

  const concacafSelection = selectRegionalLeagueParticipants(
    clubs,
    'mls',
    userLeagueId,
    priorUserLeagueStandings,
    GLOBAL_NON_UEFA_CLUBS.CONCACAF,
    new Set(['Inter Miami CF', 'Columbus Crew', 'Los Angeles FC', 'LA Galaxy', 'Seattle Sounders FC']),
    4,
    0
  );
  const cccTeams = concacafSelection.primary;

  const editions: Record<InternationalCompetitionId, CompetitionEdition> = {
    ucl: buildStandardEdition('ucl', season, ucl, userClubId),
    uel: buildStandardEdition('uel', season, uel, userClubId),
    uecl: buildStandardEdition('uecl', season, uecl, userClubId),
    usc: buildSuperCupEdition(season, uclHolder, uelHolder, userClubId),
    acle: buildStandardEdition('acle', season, afcElite, userClubId),
    acl2: buildStandardEdition('acl2', season, afcTwo, userClubId),
    libertadores: buildStandardEdition('libertadores', season, libTeams, userClubId),
    sudamericana: buildStandardEdition('sudamericana', season, sudTeams, userClubId),
    'caf-cl': buildStandardEdition('caf-cl', season, cafTeams, userClubId),
    'concacaf-cc': buildStandardEdition('concacaf-cc', season, cccTeams, userClubId),
  };

  return {
    season,
    editions,
    history: priorHistory ? [...priorHistory] : [...SEEDED_COMPETITION_HISTORY],
    lastProcessedMatchday: 0,
  };
}

function buildCompetitionFixture(match: CompetitionMatch): Fixture {
  return {
    id: match.id,
    matchday: match.scheduledMatchday,
    homeClubId: match.homeClubId,
    awayClubId: match.awayClubId,
    played: false,
    homeGoals: 0,
    awayGoals: 0,
    homeShots: 0,
    awayShots: 0,
    homeOnTarget: 0,
    awayOnTarget: 0,
    homePossession: 50,
    events: [],
  };
}

export function buildInternationalMatchSimContext(
  match: CompetitionMatch,
  allMatches: CompetitionMatch[],
  clubs: Record<string, Club>,
  rivalries: RivalryRecord[] = [],
  userClubId?: string,
  autoSubMinorInjuries = true,
  rng: () => number = Math.random
): {
  fixture: Fixture;
  homeClub: Club;
  awayClub: Club;
  simContext: MatchSimContext;
  rivalry: RivalryRecord | null;
  leg1Match?: CompetitionMatch;
} | null {
  const homeClub = resolvePlayableInternationalClub(match.homeClubId, clubs);
  const awayClub = resolvePlayableInternationalClub(match.awayClubId, clubs);
  if (!homeClub || !awayClub) return null;

  const def = INTERNATIONAL_COMPETITIONS[match.competitionId];
  const leg1Match =
    match.leg === 2 && match.tieId
      ? allMatches.find((m) => m.tieId === match.tieId && m.leg === 1)
      : undefined;

  const isFinal = match.stage === 'final' || match.stage === 'super-cup';
  const mustHaveWinner = isFinal || match.leg === 2;
  const aggregateHomeBase = leg1Match ? leg1Match.awayGoals : undefined;
  const aggregateAwayBase = leg1Match ? leg1Match.homeGoals : undefined;
  const rivalry = findRivalry(rivalries, homeClub.id, awayClub.id);

  const competitionContext: NonNullable<LiveMatchState['competitionContext']> = {
    competitionId: match.competitionId,
    competitionNameEn: def.nameEn,
    competitionNameFa: def.nameFa,
    shortCode: def.shortCode,
    accentColor: def.accentColor,
    stage: match.stage,
    leg: match.leg,
    isFinal,
    matchId: match.id,
  };

  return {
    fixture: buildCompetitionFixture(match),
    homeClub,
    awayClub,
    rivalry,
    leg1Match,
    simContext: {
      userClubId,
      rivalry,
      autoSubMinorInjuries,
      mustHaveWinner,
      aggregateHomeBase,
      aggregateAwayBase,
      competitionContext,
      rng,
    },
  };
}

export function convertLiveResultToCompetitionMatch(
  match: CompetitionMatch,
  live: LiveMatchState
): CompetitionMatch {
  const goalEvents = live.events.filter((e) => e.type === 'goal');
  const scorers: CompetitionMatch['scorers'] = goalEvents.map((ev, idx) => {
    const linked = live.goalScorerIds[idx];
    const resolvedAssistId = ev.assistPlayerId ?? linked?.assistPlayerId ?? linked?.assistId ?? null;
    return {
      clubId: ev.teamId ?? linked?.teamId ?? match.homeClubId,
      playerId: ev.playerId ?? linked?.playerId,
      playerName: ev.playerName ?? match.homeShortName,
      assistId: resolvedAssistId ?? undefined,
      assistPlayerId: resolvedAssistId,
      assistName: ev.assistName ?? linked?.assistName,
      minute: ev.minute,
    };
  });

  let homeEtGoals: number | undefined;
  let awayEtGoals: number | undefined;
  if (live.extraTime) {
    homeEtGoals = goalEvents.filter((e) => e.minute > 90 && e.teamId === match.homeClubId).length;
    awayEtGoals = goalEvents.filter((e) => e.minute > 90 && e.teamId === match.awayClubId).length;
  }

  const matchReport: CompetitionMatchReport = {
    homePossession: live.homePossession,
    awayPossession: 100 - live.homePossession,
    homeShots: live.homeShots,
    awayShots: live.awayShots,
    homeOnTarget: live.homeOnTarget,
    awayOnTarget: live.awayOnTarget,
    homeXG: live.homeXG,
    awayXG: live.awayXG,
    refereeName: live.refereeReport?.refereeName ?? live.referee?.name,
    refereeStyle: live.refereeReport?.refereeStyle ?? live.referee?.style,
    refereeRating: live.refereeReport?.rating,
    yellowCards: live.yellowCardIds.length,
    redCards: (live.redCardIds ?? []).length,
    homeFormation: live.homeEffectiveFormation,
    awayFormation: live.awayEffectiveFormation,
    events: live.events,
  };

  return {
    ...match,
    played: true,
    homeGoals: live.homeGoals,
    awayGoals: live.awayGoals,
    extraTime: Boolean(live.extraTime),
    homeEtGoals,
    awayEtGoals,
    homePenalties: live.homePenalties,
    awayPenalties: live.awayPenalties,
    penaltiesWinnerId: live.penaltiesWinnerId,
    penaltyShootout: live.penaltyShootout,
    scorers,
    matchReport,
  };
}

function simulateAiInternationalMatch(
  match: CompetitionMatch,
  allMatches: CompetitionMatch[],
  clubs: Record<string, Club>,
  rng: () => number
): CompetitionMatch {
  const prep = buildInternationalMatchSimContext(match, allMatches, clubs, [], undefined, true, rng);
  if (!prep) {
    return { ...match, played: true };
  }
  const live = simulateFullFixture(prep.fixture, prep.homeClub, prep.awayClub, rng, prep.simContext);
  return convertLiveResultToCompetitionMatch(match, live);
}

function resolveTwoLegWinner(
  leg1: CompetitionMatch,
  leg2: CompetitionMatch,
  participants: Map<string, InternationalClubSummary>,
  rng: () => number
): { winnerId: string; runnerUpId: string; penWinnerId?: string } {
  const teamA = leg1.homeClubId;
  const teamB = leg1.awayClubId;
  const aggA = leg1.homeGoals + leg2.awayGoals;
  const aggB = leg1.awayGoals + leg2.homeGoals;
  if (aggA > aggB) return { winnerId: teamA, runnerUpId: teamB };
  if (aggB > aggA) return { winnerId: teamB, runnerUpId: teamA };
  if (leg2.penaltiesWinnerId === teamA || leg2.penaltiesWinnerId === teamB) {
    return {
      winnerId: leg2.penaltiesWinnerId,
      runnerUpId: leg2.penaltiesWinnerId === teamA ? teamB : teamA,
      penWinnerId: leg2.penaltiesWinnerId,
    };
  }
  const ovrA = participants.get(teamA)?.ovr ?? 78;
  const ovrB = participants.get(teamB)?.ovr ?? 78;
  const winnerId = rng() < 0.5 + (ovrA - ovrB) * 0.01 ? teamA : teamB;
  return {
    winnerId,
    runnerUpId: winnerId === teamA ? teamB : teamA,
    penWinnerId: winnerId,
  };
}

function aggregateCompetitionPlayerLeaders(
  matches: CompetitionMatch[],
  participants: Map<string, InternationalClubSummary>,
  clubs: Record<string, Club>
): {
  topScorers: CompetitionScorerEntry[];
  topAssisters: CompetitionScorerEntry[];
  playerStats: CompetitionScorerEntry[];
} {
  const map = new Map<string, CompetitionScorerEntry>();
  const ensureEntry = (
    pid: string,
    name: string,
    clubId: string,
    ratingHint?: number
  ): CompetitionScorerEntry => {
    const existing = map.get(pid);
    if (existing) return existing;
    const clubInfo = participants.get(clubId);
    const domClub = clubs[clubId] ?? resolvePlayableInternationalClub(clubId, clubs, Array.from(participants.values()));
    const domPlayer = domClub?.squad.find((p) => p.id === pid);
    const created: CompetitionScorerEntry = {
      playerId: pid,
      playerName: name,
      clubId,
      clubName: clubInfo?.name ?? domClub?.name ?? clubId,
      shortName: clubInfo?.shortName ?? domClub?.shortName ?? 'CLB',
      nationality: domPlayer?.nationality ?? clubInfo?.starPlayerNat ?? 'ENG',
      position: domPlayer?.position,
      goals: 0,
      assists: 0,
      appearances: 0,
      avgRating: ratingHint ?? (domPlayer ? Number((6.6 + (domPlayer.rating - 72) * 0.05).toFixed(2)) : 7.0),
    };
    map.set(pid, created);
    return created;
  };

  for (const m of matches) {
    if (!m.played) continue;
    const matchedClubApp = new Set<string>();
    for (const s of m.scorers) {
      const pid = s.playerId ?? `${s.clubId}-${s.playerName}`;
      const scorerEntry = ensureEntry(pid, s.playerName, s.clubId);
      scorerEntry.goals += 1;
      if (!matchedClubApp.has(pid)) {
        scorerEntry.appearances = (scorerEntry.appearances ?? 0) + 1;
        matchedClubApp.add(pid);
      }

      if (s.assistName) {
        const aid = s.assistId ?? `${s.clubId}-ast-${s.assistName}`;
        const assisterEntry = ensureEntry(aid, s.assistName, s.clubId);
        assisterEntry.assists += 1;
        if (!matchedClubApp.has(aid)) {
          assisterEntry.appearances = (assisterEntry.appearances ?? 0) + 1;
          matchedClubApp.add(aid);
        }
      }
    }
  }

  // Refine appearances & avgRating from total matches played by each club
  const clubPlayedCount = new Map<string, number>();
  for (const m of matches) {
    if (!m.played) continue;
    clubPlayedCount.set(m.homeClubId, (clubPlayedCount.get(m.homeClubId) ?? 0) + 1);
    clubPlayedCount.set(m.awayClubId, (clubPlayedCount.get(m.awayClubId) ?? 0) + 1);
  }
  for (const entry of map.values()) {
    const clubApps = clubPlayedCount.get(entry.clubId) ?? entry.appearances ?? 1;
    entry.appearances = Math.max(entry.appearances ?? 1, clubApps);
    const contribPerGame = (entry.goals * 0.48 + entry.assists * 0.34) / Math.max(1, entry.appearances);
    entry.avgRating = Number(Math.min(9.6, 6.85 + contribPerGame).toFixed(2));
  }

  const allEntries = Array.from(map.values());
  const topScorers = allEntries
    .filter((e) => e.goals > 0)
    .sort((a, b) => b.goals - a.goals || b.assists - a.assists || a.playerName.localeCompare(b.playerName))
    .slice(0, 12);

  const topAssisters = allEntries
    .filter((e) => e.assists > 0)
    .sort((a, b) => b.assists - a.assists || b.goals - a.goals || a.playerName.localeCompare(b.playerName))
    .slice(0, 12);

  const playerStats = [...allEntries]
    .sort(
      (a, b) =>
        b.goals * 2 + b.assists * 1.4 - (a.goals * 2 + a.assists * 1.4) ||
        (b.avgRating ?? 0) - (a.avgRating ?? 0)
    )
    .slice(0, 24);

  return { topScorers, topAssisters, playerStats };
}

interface StageProgressionOutcome {
  edition: CompetitionEdition;
  clubs: Record<string, Club>;
  userPrizeAwarded: number;
  prizeDescriptions: { description: string; amount: number }[];
  userTrophyWon?: { competitionId: InternationalCompetitionId; nameEn: string; nameFa: string };
  historyRecord?: CompetitionHistoryRecord;
}

/**
 * Idempotently evaluates whether the current stage of a CompetitionEdition is 100% played
 * and transitions to the next stage (QF -> SF -> Final -> Completed).
 */
function tryProgressEditionStage(
  inputEdition: CompetitionEdition,
  clubs: Record<string, Club>,
  userClubId: string,
  rng: () => number
): StageProgressionOutcome {
  const def = INTERNATIONAL_COMPETITIONS[inputEdition.competitionId];
  const format = inputEdition.format ?? def.format;
  let edition: CompetitionEdition = { ...inputEdition, format };
  let nextClubs = { ...clubs };
  const pMap = new Map(edition.participants.map((p) => [p.id, p]));
  let userPrizeAwarded = 0;
  const prizeDescriptions: { description: string; amount: number }[] = [];
  let userTrophyWon: StageProgressionOutcome['userTrophyWon'];
  let historyRecord: CompetitionHistoryRecord | undefined;

  const refreshTablesAndStats = (ed: CompetitionEdition): CompetitionEdition => {
    const groups =
      format === 'group-stage' ? computeCompetitionGroups(ed.participants, ed.matches) : ed.groups;
    const standings = def.isSuperCup
      ? []
      : computeCompetitionStandings(
          ed.participants,
          ed.matches,
          format === 'group-stage' ? 4 : 8
        );
    const { topScorers, topAssisters, playerStats } = aggregateCompetitionPlayerLeaders(
      ed.matches,
      pMap,
      nextClubs
    );
    return {
      ...ed,
      format: ed.format ?? format,
      groups,
      standings,
      topScorers,
      topAssisters,
      playerStats,
    };
  };

  edition = refreshTablesAndStats(edition);

  // 1. League Phase or Group Stage -> QF (league-phase) or SF (group-stage)
  if (edition.phase === 'league-phase') {
    const phaseMatches = edition.matches.filter((m) => m.stage === 'league-phase');
    if (phaseMatches.length > 0 && phaseMatches.every((m) => m.played)) {
      if (format === 'group-stage' && edition.groups && edition.groups.length === 2) {
        const gA = edition.groups[0].standings;
        const gB = edition.groups[1].standings;
        const sfPairs: [InternationalClubSummary | undefined, InternationalClubSummary | undefined][] = [
          [pMap.get(gB[1]?.clubId ?? ''), pMap.get(gA[0]?.clubId ?? '')], // B2 hosts leg 1 vs A1
          [pMap.get(gA[1]?.clubId ?? ''), pMap.get(gB[0]?.clubId ?? '')], // A2 hosts leg 1 vs B1
        ];
        const hasExistingSf = edition.matches.some((m) => m.stage === 'semi-finals');
        const sfMatches: CompetitionMatch[] = [];
        if (!hasExistingSf) {
          sfPairs.forEach(([low, high], idx) => {
            if (!low || !high) return;
            const tieId = `${edition.competitionId}-s${edition.season}-sf${idx + 1}`;
            sfMatches.push(
              {
                id: `${tieId}-leg1`,
                competitionId: edition.competitionId,
                stage: 'semi-finals',
                roundNumber: 9,
                scheduledMatchday: 15,
                leg: 1,
                tieId,
                homeClubId: low.id,
                homeClubName: low.name,
                homeShortName: low.shortName,
                homeColor: low.primaryColor,
                awayClubId: high.id,
                awayClubName: high.name,
                awayShortName: high.shortName,
                awayColor: high.primaryColor,
                played: false,
                homeGoals: 0,
                awayGoals: 0,
                scorers: [],
              },
              {
                id: `${tieId}-leg2`,
                competitionId: edition.competitionId,
                stage: 'semi-finals',
                roundNumber: 10,
                scheduledMatchday: 16,
                leg: 2,
                tieId,
                homeClubId: high.id,
                homeClubName: high.name,
                homeShortName: high.shortName,
                homeColor: high.primaryColor,
                awayClubId: low.id,
                awayClubName: low.name,
                awayShortName: low.shortName,
                awayColor: low.primaryColor,
                played: false,
                homeGoals: 0,
                awayGoals: 0,
                scorers: [],
              }
            );
          });
        }

        const qualifiedIds = new Set([gA[0]?.clubId, gA[1]?.clubId, gB[0]?.clubId, gB[1]?.clubId]);
        if (edition.userParticipating) {
          if (qualifiedIds.has(userClubId)) {
            edition.userStatus = 'Semi-Finals';
            edition.userStatusFa = 'نیمه‌نهایی';
            userPrizeAwarded += def.sfPrize;
            edition.userPrizeEarned += def.sfPrize;
            prizeDescriptions.push({
              description: `${def.nameEn} Semi-Final Qualification Bonus`,
              amount: def.sfPrize,
            });
          } else {
            edition.userStatus = 'Eliminated in Group Stage';
            edition.userStatusFa = 'حذف در مرحله گروهی';
          }
        }
        edition = refreshTablesAndStats({
          ...edition,
          phase: 'knockout-sf',
          matches: [...edition.matches, ...sfMatches],
        });
      } else if (edition.standings.length >= 8 && !edition.matches.some((m) => m.stage === 'quarter-finals')) {
        const pairs: [number, number][] = [
          [0, 7],
          [3, 4],
          [1, 6],
          [2, 5],
        ];
        const qfMatches: CompetitionMatch[] = [];
        pairs.forEach(([hi, lo], idx) => {
          const high = pMap.get(edition.standings[hi].clubId)!;
          const low = pMap.get(edition.standings[lo].clubId)!;
          const tieId = `${edition.competitionId}-s${edition.season}-qf${idx + 1}`;
          qfMatches.push(
            {
              id: `${tieId}-leg1`,
              competitionId: edition.competitionId,
              stage: 'quarter-finals',
              roundNumber: 7,
              scheduledMatchday: 14,
              leg: 1,
              tieId,
              homeClubId: low.id,
              homeClubName: low.name,
              homeShortName: low.shortName,
              homeColor: low.primaryColor,
              awayClubId: high.id,
              awayClubName: high.name,
              awayShortName: high.shortName,
              awayColor: high.primaryColor,
              played: false,
              homeGoals: 0,
              awayGoals: 0,
              scorers: [],
            },
            {
              id: `${tieId}-leg2`,
              competitionId: edition.competitionId,
              stage: 'quarter-finals',
              roundNumber: 8,
              scheduledMatchday: 15,
              leg: 2,
              tieId,
              homeClubId: high.id,
              homeClubName: high.name,
              homeShortName: high.shortName,
              homeColor: high.primaryColor,
              awayClubId: low.id,
              awayClubName: low.name,
              awayShortName: low.shortName,
              awayColor: low.primaryColor,
              played: false,
              homeGoals: 0,
              awayGoals: 0,
              scorers: [],
            }
          );
        });
        if (edition.userParticipating) {
          edition.userStatus = 'Quarter-Finals';
          edition.userStatusFa = 'یک‌چهارم نهایی';
          userPrizeAwarded += def.qfPrize;
          edition.userPrizeEarned += def.qfPrize;
          prizeDescriptions.push({
            description: `${def.nameEn} Quarter-Final Qualification Bonus`,
            amount: def.qfPrize,
          });
        }
        edition = refreshTablesAndStats({
          ...edition,
          phase: 'knockout-qf',
          matches: [...edition.matches, ...qfMatches],
        });
      }
    }
  }

  // 2. Quarter-Finals -> Semi-Finals
  if (edition.phase === 'knockout-qf') {
    const qfMatches = edition.matches.filter((m) => m.stage === 'quarter-finals');
    if (qfMatches.length >= 8 && qfMatches.every((m) => m.played)) {
      const updatedMatches = edition.matches.map((m) => ({ ...m }));
      const qfWinners: InternationalClubSummary[] = [];
      for (let i = 1; i <= 4; i++) {
        const tieId = `${edition.competitionId}-s${edition.season}-qf${i}`;
        const leg1 = updatedMatches.find((m) => m.tieId === tieId && m.leg === 1);
        const leg2 = updatedMatches.find((m) => m.tieId === tieId && m.leg === 2);
        if (leg1 && leg2) {
          const outcome = resolveTwoLegWinner(leg1, leg2, pMap, rng);
          if (outcome.penWinnerId && !leg2.penaltiesWinnerId) {
            leg2.penaltiesWinnerId = outcome.penWinnerId;
          }
          const winClub = pMap.get(outcome.winnerId);
          if (winClub) qfWinners.push(winClub);
        }
      }

      const hasSf = updatedMatches.some((m) => m.stage === 'semi-finals');
      const sfMatches: CompetitionMatch[] = [];
      if (!hasSf) {
        const sfLeg1Md = format === 'knockout-bracket' ? 12 : 16;
        const sfLeg2Md = format === 'knockout-bracket' ? 14 : 17;
        for (let i = 0; i < 2; i++) {
          const a = qfWinners[i * 2];
          const b = qfWinners[i * 2 + 1];
          if (!a || !b) continue;
          const tieId = `${edition.competitionId}-s${edition.season}-sf${i + 1}`;
          sfMatches.push(
            {
              id: `${tieId}-leg1`,
              competitionId: edition.competitionId,
              stage: 'semi-finals',
              roundNumber: 9,
              scheduledMatchday: sfLeg1Md,
              leg: 1,
              tieId,
              homeClubId: a.id,
              homeClubName: a.name,
              homeShortName: a.shortName,
              homeColor: a.primaryColor,
              awayClubId: b.id,
              awayClubName: b.name,
              awayShortName: b.shortName,
              awayColor: b.primaryColor,
              played: false,
              homeGoals: 0,
              awayGoals: 0,
              scorers: [],
            },
            {
              id: `${tieId}-leg2`,
              competitionId: edition.competitionId,
              stage: 'semi-finals',
              roundNumber: 10,
              scheduledMatchday: sfLeg2Md,
              leg: 2,
              tieId,
              homeClubId: b.id,
              homeClubName: b.name,
              homeShortName: b.shortName,
              homeColor: b.primaryColor,
              awayClubId: a.id,
              awayClubName: a.name,
              awayShortName: a.shortName,
              awayColor: a.primaryColor,
              played: false,
              homeGoals: 0,
              awayGoals: 0,
              scorers: [],
            }
          );
        }
      }

      if (edition.userParticipating) {
        const userInSf = qfWinners.some((c) => c.id === userClubId);
        if (userInSf) {
          edition.userStatus = 'Semi-Finals';
          edition.userStatusFa = 'نیمه‌نهایی';
          userPrizeAwarded += def.sfPrize;
          edition.userPrizeEarned += def.sfPrize;
          prizeDescriptions.push({
            description: `${def.nameEn} Semi-Final Qualification Bonus`,
            amount: def.sfPrize,
          });
        } else {
          edition.userStatus = 'Eliminated in QF';
          edition.userStatusFa = 'حذف در یک‌چهارم نهایی';
        }
      }

      edition = refreshTablesAndStats({
        ...edition,
        phase: 'knockout-sf',
        matches: [...updatedMatches, ...sfMatches],
      });
    }
  }

  // 3. Semi-Finals -> Grand Final
  if (edition.phase === 'knockout-sf') {
    const sfMatches = edition.matches.filter((m) => m.stage === 'semi-finals');
    if (sfMatches.length >= 4 && sfMatches.every((m) => m.played)) {
      const updatedMatches = edition.matches.map((m) => ({ ...m }));
      const finalists: InternationalClubSummary[] = [];
      for (let i = 1; i <= 2; i++) {
        const tieId = `${edition.competitionId}-s${edition.season}-sf${i}`;
        const leg1 = updatedMatches.find((m) => m.tieId === tieId && m.leg === 1);
        const leg2 = updatedMatches.find((m) => m.tieId === tieId && m.leg === 2);
        if (leg1 && leg2) {
          const outcome = resolveTwoLegWinner(leg1, leg2, pMap, rng);
          if (outcome.penWinnerId && !leg2.penaltiesWinnerId) {
            leg2.penaltiesWinnerId = outcome.penWinnerId;
          }
          const winClub = pMap.get(outcome.winnerId);
          if (winClub) finalists.push(winClub);
        }
      }

      const finalMatches: CompetitionMatch[] = [];
      if (finalists.length === 2 && !updatedMatches.some((m) => m.stage === 'final')) {
        finalMatches.push({
          id: `${edition.competitionId}-s${edition.season}-final`,
          competitionId: edition.competitionId,
          stage: 'final',
          roundNumber: 11,
          scheduledMatchday: 18,
          homeClubId: finalists[0].id,
          homeClubName: finalists[0].name,
          homeShortName: finalists[0].shortName,
          homeColor: finalists[0].primaryColor,
          awayClubId: finalists[1].id,
          awayClubName: finalists[1].name,
          awayShortName: finalists[1].shortName,
          awayColor: finalists[1].primaryColor,
          played: false,
          homeGoals: 0,
          awayGoals: 0,
          scorers: [],
        });
      }

      if (edition.userParticipating) {
        const userInFinal = finalists.some((c) => c.id === userClubId);
        if (userInFinal) {
          edition.userStatus = 'Grand Final!';
          edition.userStatusFa = 'صعود به فینال!';
        } else if (edition.userStatus === 'Semi-Finals') {
          edition.userStatus = 'Eliminated in SF';
          edition.userStatusFa = 'حذف در نیمه‌نهایی';
        }
      }

      edition = refreshTablesAndStats({
        ...edition,
        phase: 'final',
        matches: [...updatedMatches, ...finalMatches],
      });
    }
  }

  // 4. Final / Super Cup -> Completed & Champion Crowned
  if (edition.phase === 'final') {
    const finalM = edition.matches.find((m) => m.stage === 'final' || m.stage === 'super-cup');
    if (finalM && finalM.played) {
      const champId =
        finalM.homeGoals > finalM.awayGoals
          ? finalM.homeClubId
          : finalM.awayGoals > finalM.homeGoals
            ? finalM.awayClubId
            : finalM.penaltiesWinnerId ?? finalM.homeClubId;
      const runnerId = champId === finalM.homeClubId ? finalM.awayClubId : finalM.homeClubId;
      const champ = pMap.get(champId);
      const runner = pMap.get(runnerId);
      const penTag =
        typeof finalM.homePenalties === 'number' && typeof finalM.awayPenalties === 'number'
          ? ` (${finalM.homePenalties}-${finalM.awayPenalties} P)`
          : finalM.penaltiesWinnerId
            ? ' (P)'
            : '';
      const aetTag = finalM.extraTime && !finalM.penaltiesWinnerId ? ' (AET)' : '';
      const scoreStr = `${finalM.homeGoals}-${finalM.awayGoals}${aetTag}${penTag}`;

      if (edition.userParticipating && (champId === userClubId || runnerId === userClubId)) {
        const won = champId === userClubId;
        const bonus = won ? def.winnerPrize : def.runnerUpPrize;
        userPrizeAwarded += bonus;
        edition.userPrizeEarned += bonus;
        prizeDescriptions.push({
          description: `${def.nameEn} ${won ? 'Champions' : 'Runner-Up'} Prize`,
          amount: bonus,
        });
        edition.userStatus = won ? 'Champions!' : 'Runners-Up';
        edition.userStatusFa = won ? 'قهرمان!' : 'نایب‌قهرمان';
        if (won) {
          userTrophyWon = {
            competitionId: edition.competitionId,
            nameEn: def.nameEn,
            nameFa: def.nameFa,
          };
        }
      }

      const domChamp = nextClubs[champId];
      if (domChamp) {
        nextClubs[champId] = {
          ...domChamp,
          squad: domChamp.squad.map((p) => {
            const ach = p.achievements ?? {
              individualAwards: [],
              goldenBoots: 0,
              bestPlayerAwards: 0,
              leagueTitles: 0,
              championsLeagueTitles: 0,
              internationalTrophies: 0,
              personalRecords: [],
              personalRecordsFa: [],
            };
            return {
              ...p,
              careerTrophies: (p.careerTrophies ?? 0) + 1,
              achievements: {
                ...ach,
                championsLeagueTitles:
                  ach.championsLeagueTitles + (edition.competitionId === 'ucl' ? 1 : 0),
                internationalTrophies: ach.internationalTrophies + 1,
              },
            };
          }),
        };
      }

      edition = refreshTablesAndStats({
        ...edition,
        phase: 'completed',
        championId: champId,
        championName: champ?.name ?? finalM.homeClubName,
        runnerUpId: runnerId,
        runnerUpName: runner?.name ?? finalM.awayClubName,
        finalScore: scoreStr,
      });

      historyRecord = {
        competitionId: edition.competitionId,
        season: edition.season,
        championName: edition.championName!,
        championCountry: champ?.country ?? 'International',
        runnerUpName: edition.runnerUpName!,
        finalScore: scoreStr,
        topScorerName: edition.topScorers[0]?.playerName ?? champ?.starPlayerName ?? 'N/A',
        topScorerGoals: edition.topScorers[0]?.goals ?? 1,
      };
    }
  }

  return {
    edition,
    clubs: nextClubs,
    userPrizeAwarded,
    prizeDescriptions,
    userTrophyWon,
    historyRecord,
  };
}

function recordDomesticPlayerIntlStats(
  clubs: Record<string, Club>,
  matchesPlayed: CompetitionMatch[]
): Record<string, Club> {
  if (matchesPlayed.length === 0) return clubs;
  const nextClubs = { ...clubs };
  const goalCounts = new Map<string, Map<string, number>>();
  const assistCounts = new Map<string, Map<string, number>>();

  for (const m of matchesPlayed) {
    for (const s of m.scorers) {
      if (s.playerId && nextClubs[s.clubId]) {
        if (!goalCounts.has(s.clubId)) goalCounts.set(s.clubId, new Map());
        const cmap = goalCounts.get(s.clubId)!;
        cmap.set(s.playerId, (cmap.get(s.playerId) ?? 0) + 1);
      }
      const resolvedAssistId = s.assistPlayerId ?? s.assistId;
      if (resolvedAssistId && nextClubs[s.clubId]) {
        if (!assistCounts.has(s.clubId)) assistCounts.set(s.clubId, new Map());
        const amap = assistCounts.get(s.clubId)!;
        amap.set(resolvedAssistId, (amap.get(resolvedAssistId) ?? 0) + 1);
      }
    }
  }

  const touchedClubIds = new Set([...goalCounts.keys(), ...assistCounts.keys()]);
  for (const cid of touchedClubIds) {
    const c = nextClubs[cid];
    if (!c) continue;
    const gmap = goalCounts.get(cid);
    const amap = assistCounts.get(cid);
    nextClubs[cid] = {
      ...c,
      squad: c.squad.map((p) => {
        const g = gmap?.get(p.id) ?? 0;
        const a = amap?.get(p.id) ?? 0;
        if (!g && !a) return p;
        return {
          ...p,
          internationalGoals: (p.internationalGoals ?? 0) + g,
          internationalAssists: (p.internationalAssists ?? 0) + a,
          careerGoals: (p.careerGoals ?? p.goals) + g,
          careerAssists: (p.careerAssists ?? p.assists) + a,
        };
      }),
    };
  }
  return nextClubs;
}

export interface InternationalMatchdayAdvanceResult {
  internationalCompetitions: InternationalCompetitionsState;
  clubs: Record<string, Club>;
  userPrizeAwarded: number;
  prizeDescriptions: { description: string; amount: number }[];
  userInternationalTrophiesWon: { competitionId: InternationalCompetitionId; nameEn: string; nameFa: string }[];
}

/**
 * Advances all 10 international competitions for AI-controlled matches up to `matchday`.
 * CRITICAL: Never simulates any match involving `userClubId` — user matches remain 100% playable.
 */
export function advanceInternationalCompetitionsForMatchday(
  currentState: InternationalCompetitionsState,
  clubs: Record<string, Club>,
  userClubId: string,
  matchday: number,
  rng: () => number = Math.random
): InternationalMatchdayAdvanceResult {
  let nextClubs = { ...clubs };
  const nextEditions = { ...currentState.editions };
  let nextHistory = [...currentState.history];
  let userPrizeAwarded = 0;
  const prizeDescriptions: { description: string; amount: number }[] = [];
  const userInternationalTrophiesWon: {
    competitionId: InternationalCompetitionId;
    nameEn: string;
    nameFa: string;
  }[] = [];

  for (const compId of Object.keys(nextEditions) as InternationalCompetitionId[]) {
    let edition = { ...nextEditions[compId] };
    if (edition.phase === 'completed') {
      nextEditions[compId] = edition;
      continue;
    }

    const newlyPlayedAiMatches: CompetitionMatch[] = [];
    const currentStageMatches = edition.matches.map((m) => {
      if (m.played || m.scheduledMatchday > matchday) return m;
      const involvesUser = m.homeClubId === userClubId || m.awayClubId === userClubId;
      // STRICT GUARD: Never auto-simulate a match involving the user's club
      if (involvesUser) return m;
      // For two-legged ties, ensure Leg 2 waits until Leg 1 of the tie is played
      if (m.leg === 2 && m.tieId) {
        const leg1 = edition.matches.find((x) => x.tieId === m.tieId && x.leg === 1);
        if (leg1 && !leg1.played) return m;
      }
      const res = simulateAiInternationalMatch(m, edition.matches, nextClubs, rng);
      newlyPlayedAiMatches.push(res);
      return res;
    });

    nextClubs = recordDomesticPlayerIntlStats(nextClubs, newlyPlayedAiMatches);

    const progressed = tryProgressEditionStage(
      { ...edition, matches: currentStageMatches },
      nextClubs,
      userClubId,
      rng
    );
    edition = progressed.edition;
    nextClubs = progressed.clubs;
    userPrizeAwarded += progressed.userPrizeAwarded;
    prizeDescriptions.push(...progressed.prizeDescriptions);
    if (progressed.userTrophyWon) {
      userInternationalTrophiesWon.push(progressed.userTrophyWon);
    }
    if (
      progressed.historyRecord &&
      !nextHistory.some(
        (h) =>
          h.competitionId === progressed.historyRecord!.competitionId &&
          h.season === progressed.historyRecord!.season
      )
    ) {
      nextHistory = [progressed.historyRecord, ...nextHistory];
    }

    // Check if progressing unlocked a new knockout stage that also has AI matches due <= matchday
    // (e.g. direct knockout QF->SF if scheduled <= matchday)
    let safety = 0;
    while (safety < 2 && edition.phase !== 'completed') {
      safety++;
      const followPlayed: CompetitionMatch[] = [];
      const followMatches = edition.matches.map((m) => {
        if (m.played || m.scheduledMatchday > matchday) return m;
        const involvesUser = m.homeClubId === userClubId || m.awayClubId === userClubId;
        if (involvesUser) return m;
        if (m.leg === 2 && m.tieId) {
          const leg1 = edition.matches.find((x) => x.tieId === m.tieId && x.leg === 1);
          if (leg1 && !leg1.played) return m;
        }
        const res = simulateAiInternationalMatch(m, edition.matches, nextClubs, rng);
        followPlayed.push(res);
        return res;
      });
      if (followPlayed.length === 0) break;
      nextClubs = recordDomesticPlayerIntlStats(nextClubs, followPlayed);
      const nextProg = tryProgressEditionStage(
        { ...edition, matches: followMatches },
        nextClubs,
        userClubId,
        rng
      );
      edition = nextProg.edition;
      nextClubs = nextProg.clubs;
      userPrizeAwarded += nextProg.userPrizeAwarded;
      prizeDescriptions.push(...nextProg.prizeDescriptions);
      if (nextProg.userTrophyWon) userInternationalTrophiesWon.push(nextProg.userTrophyWon);
      if (
        nextProg.historyRecord &&
        !nextHistory.some(
          (h) =>
            h.competitionId === nextProg.historyRecord!.competitionId &&
            h.season === nextProg.historyRecord!.season
        )
      ) {
        nextHistory = [nextProg.historyRecord, ...nextHistory];
      }
    }

    nextEditions[compId] = edition;
  }

  return {
    internationalCompetitions: {
      ...currentState,
      editions: nextEditions,
      history: nextHistory,
      lastProcessedMatchday: Math.max(currentState.lastProcessedMatchday, matchday),
    },
    clubs: nextClubs,
    userPrizeAwarded,
    prizeDescriptions,
    userInternationalTrophiesWon,
  };
}

export interface PlayableUserInternationalMatch {
  edition: CompetitionEdition;
  match: CompetitionMatch;
  def: InternationalCompetitionDef;
}

/**
 * Returns all upcoming/unplayed international matches for the user club (ordered chronologically).
 * Leg 2 of a tie is only marked `playableNow` once Leg 1 is complete.
 */
export function getUpcomingUserInternationalMatches(
  career: CareerState
): PlayableUserInternationalMatch[] {
  const intl = career.internationalCompetitions;
  if (!intl) return [];
  const results: PlayableUserInternationalMatch[] = [];

  for (const compId of Object.keys(intl.editions) as InternationalCompetitionId[]) {
    const edition = intl.editions[compId];
    const def = INTERNATIONAL_COMPETITIONS[compId];
    for (const m of edition.matches) {
      if (m.played) continue;
      if (m.homeClubId !== career.userClubId && m.awayClubId !== career.userClubId) continue;
      if (m.leg === 2 && m.tieId) {
        const leg1 = edition.matches.find((x) => x.tieId === m.tieId && x.leg === 1);
        if (leg1 && !leg1.played) continue;
      }
      results.push({ edition, match: m, def });
    }
  }

  results.sort((a, b) => {
    if (a.match.scheduledMatchday !== b.match.scheduledMatchday) {
      return a.match.scheduledMatchday - b.match.scheduledMatchday;
    }
    if ((a.match.leg ?? 1) !== (b.match.leg ?? 1)) {
      return (a.match.leg ?? 1) - (b.match.leg ?? 1);
    }
    return a.def.tier - b.def.tier;
  });

  return results;
}

/**
 * Returns the next playable user international match due on or before the current matchday
 * (or any pending user match if domestic season is at MD 18 / completed).
 */
export function getNextPlayableUserInternationalMatch(
  career: CareerState,
  includeFuture = false
): PlayableUserInternationalMatch | null {
  const all = getUpcomingUserInternationalMatches(career);
  if (all.length === 0) return null;
  if (includeFuture || career.seasonComplete) return all[0];
  return all.find((item) => item.match.scheduledMatchday <= career.matchday) ?? null;
}

/**
 * Applies a finished LiveMatchState (user-played or explicitly user-simulated) for an international match,
 * updating clubs, stats, prizes, trophies, and triggering stage progression if the round is complete.
 */
export function applyUserInternationalMatchResult(
  state: CareerState,
  matchId: string,
  liveResult: LiveMatchState,
  rng: () => number = Math.random
): {
  internationalCompetitions: InternationalCompetitionsState;
  clubs: Record<string, Club>;
  competitionDef: InternationalCompetitionDef;
  updatedMatch: CompetitionMatch;
  userPrizeAwarded: number;
  prizeDescriptions: { description: string; amount: number }[];
  userTrophyWon?: { competitionId: InternationalCompetitionId; nameEn: string; nameFa: string };
  userGoals: number;
  oppGoals: number;
} | null {
  const intl =
    state.internationalCompetitions ??
    createInitialInternationalCompetitions(state.clubs, state.leagueId, state.userClubId, state.season);

  let targetEdition: CompetitionEdition | null = null;
  let targetMatch: CompetitionMatch | null = null;
  for (const ed of Object.values(intl.editions)) {
    const found = ed.matches.find((m) => m.id === matchId);
    if (found) {
      targetEdition = ed;
      targetMatch = found;
      break;
    }
  }
  if (!targetEdition || !targetMatch || targetMatch.played) return null;

  const def = INTERNATIONAL_COMPETITIONS[targetEdition.competitionId];
  const converted = convertLiveResultToCompetitionMatch(targetMatch, liveResult);
  const trainingLevels: Record<string, number> = {};
  for (const [cid, rep] of Object.entries(state.clubReputations ?? {})) {
    trainingLevels[cid] = rep.trainingLevel;
  }

  let nextClubs = { ...state.clubs };
  const redSet = new Set(liveResult.redCardIds ?? []);
  const injuries = liveResult.injuredPlayers ?? [];

  const updateDomesticClubAfterIntl = (clubId: string, isHome: boolean) => {
    const club = nextClubs[clubId];
    if (!club) return;
    const starterIds = new Set(club.squad.slice(0, 11).map((p) => p.id));
    const subInIds = new Set((isHome ? liveResult.homeSubInIds : liveResult.awaySubInIds) ?? []);
    const playedIds = new Set<string>([...starterIds, ...subInIds]);

    const goalsMap = new Map<string, number>();
    const assistsMap = new Map<string, number>();
    for (const g of liveResult.goalScorerIds) {
      if (g.teamId === clubId) {
        goalsMap.set(g.playerId, (goalsMap.get(g.playerId) ?? 0) + 1);
        const resolvedAssistId = g.assistPlayerId ?? g.assistId;
        if (resolvedAssistId) {
          assistsMap.set(resolvedAssistId, (assistsMap.get(resolvedAssistId) ?? 0) + 1);
        }
      }
    }

    const gf = isHome ? liveResult.homeGoals : liveResult.awayGoals;
    const ga = isHome ? liveResult.awayGoals : liveResult.homeGoals;
    const keptCleanSheet = ga === 0;
    const teamWinBonus = gf > ga ? 0.35 : gf === ga ? 0.05 : -0.22;

    const withStats: Club = {
      ...club,
      squad: club.squad.map((p) => {
        const played = playedIds.has(p.id);
        const started = starterIds.has(p.id);
        const g = goalsMap.get(p.id) ?? 0;
        const a = assistsMap.get(p.id) ?? 0;
        const csInc = started && keptCleanSheet && (p.position === 'GK' || p.position === 'DEF') ? 1 : 0;
        const matchRating = played
          ? Math.max(
              5.2,
              Math.min(
                9.9,
                6.65 + (p.rating - 75) * 0.045 + teamWinBonus + g * 0.85 + a * 0.55 + csInc * 0.5
              )
            )
          : 0;
        return {
          ...p,
          appearances: played ? p.appearances + 1 : p.appearances,
          careerAppearances: played ? (p.careerAppearances ?? p.appearances) + 1 : p.careerAppearances,
          internationalGoals: (p.internationalGoals ?? 0) + g,
          internationalAssists: (p.internationalAssists ?? 0) + a,
          careerGoals: (p.careerGoals ?? p.goals) + g,
          careerAssists: (p.careerAssists ?? p.assists) + a,
          cleanSheets: (p.cleanSheets ?? 0) + csInc,
          careerCleanSheets: (p.careerCleanSheets ?? 0) + csInc,
          matchRatingSum: Number(((p.matchRatingSum ?? 0) + matchRating).toFixed(2)),
        };
      }),
    };

    const tactics = ensureClubTactics(withStats);
    const activeStyle =
      (isHome ? liveResult.homeTacticalStyle : liveResult.awayTacticalStyle) ??
      (isHome ? tactics.home.style : tactics.away.style);
    const sideInjuries = injuries
      .filter((i) => i.teamId === clubId)
      .map((i) => ({ playerId: i.playerId, type: i.type }));

    const withCond = applyPostMatchdayConditionUpdate(
      withStats,
      playedIds,
      sideInjuries,
      redSet,
      activeStyle,
      tactics.trainingIntensity,
      targetMatch!.scheduledMatchday,
      state.season,
      trainingLevels[clubId] ?? 1,
      rng
    );

    const outcome: 'W' | 'D' | 'L' = gf > ga ? 'W' : gf < ga ? 'L' : 'D';
    const prevStreak = state.clubHistories?.[clubId]?.records.currentWinStreak ?? 0;
    const intlWinStreak = outcome === 'W' ? prevStreak + 1 : 0;
    const withMorale = updateSquadMoraleAfterMatch(
      withCond,
      playedIds,
      outcome,
      Boolean(liveResult.isDerby),
      intlWinStreak
    );
    nextClubs[clubId] = {
      ...withMorale,
      tactics: {
        ...tactics,
        familiarity: Math.min(100, tactics.familiarity + 2),
      },
    };
  };

  updateDomesticClubAfterIntl(targetMatch.homeClubId, true);
  updateDomesticClubAfterIntl(targetMatch.awayClubId, false);

  let userPrizeAwarded = 0;
  const prizeDescriptions: { description: string; amount: number }[] = [];

  const updatedMatches = targetEdition.matches.map((m) => (m.id === matchId ? converted : m));
  let updatedEdition: CompetitionEdition = { ...targetEdition, matches: updatedMatches };

  const userWasHome = targetMatch.homeClubId === state.userClubId;
  const userGoals = userWasHome ? converted.homeGoals : converted.awayGoals;
  const oppGoals = userWasHome ? converted.awayGoals : converted.homeGoals;

  if (converted.stage === 'league-phase' && def.winPrize > 0 && userGoals > oppGoals) {
    userPrizeAwarded += def.winPrize;
    updatedEdition.userPrizeEarned += def.winPrize;
    prizeDescriptions.push({
      description: `${def.shortCode} Match Win Bonus vs ${
        userWasHome ? converted.awayShortName : converted.homeShortName
      }`,
      amount: def.winPrize,
    });
  }

  const progressed = tryProgressEditionStage(updatedEdition, nextClubs, state.userClubId, rng);
  updatedEdition = progressed.edition;
  nextClubs = progressed.clubs;
  userPrizeAwarded += progressed.userPrizeAwarded;
  prizeDescriptions.push(...progressed.prizeDescriptions);

  let nextHistory = [...intl.history];
  if (
    progressed.historyRecord &&
    !nextHistory.some(
      (h) =>
        h.competitionId === progressed.historyRecord!.competitionId &&
        h.season === progressed.historyRecord!.season
    )
  ) {
    nextHistory = [progressed.historyRecord, ...nextHistory];
  }

  return {
    internationalCompetitions: {
      ...intl,
      editions: {
        ...intl.editions,
        [targetEdition.competitionId]: updatedEdition,
      },
      history: nextHistory,
    },
    clubs: nextClubs,
    competitionDef: def,
    updatedMatch: converted,
    userPrizeAwarded,
    prizeDescriptions,
    userTrophyWon: progressed.userTrophyWon,
    userGoals,
    oppGoals,
  };
}

export function startNextSeasonInternationalCompetitions(
  prevState: InternationalCompetitionsState,
  clubs: Record<string, Club>,
  userLeagueId: LeagueId,
  userClubId: string,
  nextSeason: number,
  userLeagueStandings: { clubId: string; rank: number }[]
): InternationalCompetitionsState {
  return createInitialInternationalCompetitions(
    clubs,
    userLeagueId,
    userClubId,
    nextSeason,
    userLeagueStandings,
    prevState.history,
    {
      uclHolderId: prevState.editions.ucl?.championId,
      uelHolderId: prevState.editions.uel?.championId,
    }
  );
}
