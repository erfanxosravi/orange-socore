import { getClubsForLeague, getLeagueDef, LEAGUES } from './data';
import { computeStandings } from './season';
import type {
  Club,
  CompetitionEdition,
  CompetitionHistoryRecord,
  CompetitionMatch,
  CompetitionScorerEntry,
  CompetitionStandingsRow,
  ConfederationId,
  InternationalClubSummary,
  InternationalCompetitionId,
  InternationalCompetitionsState,
  LeagueId,
  Position,
} from './types';

export interface InternationalCompetitionDef {
  id: InternationalCompetitionId;
  nameEn: string;
  nameFa: string;
  shortCode: string;
  confederation: ConfederationId;
  regionGroup: 'europe' | 'asia' | 'americas-africa';
  tier: 1 | 2 | 3;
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
    accentColor: '#fb923c',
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
    accentColor: '#f97316',
    qualificationEn: 'Champions & elite runners-up from West & East Asia',
    qualificationFa: 'قهرمانان و نایب‌قهرمانان لیگ‌های غرب و شرق آسیا',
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
    accentColor: '#fb923c',
    qualificationEn: 'Cup winners & top continental qualifiers across Asia',
    qualificationFa: 'قهرمانان جام حذفی و برترین‌های مرحله دوم آسیا',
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
    accentColor: '#f59e0b',
    qualificationEn: 'Top domestic champions from South America (CONMEBOL)',
    qualificationFa: 'برترین قهرمانان لیگ‌های آمریکای جنوبی',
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
    accentColor: '#ea580c',
    qualificationEn: 'Continental challengers from South American leagues',
    qualificationFa: 'مدعیان قاره‌ای لیگ‌های آمریکای جنوبی',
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
    accentColor: '#d97706',
    qualificationEn: 'Premier domestic champions across Africa (CAF)',
    qualificationFa: 'قهرمانان برتر لیگ‌های قاره آفریقا',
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
    accentColor: '#fb923c',
    qualificationEn: 'Top clubs from MLS, Liga MX & Central America',
    qualificationFa: 'تیم‌های برتر آمریکا، مکزیک و آمریکای مرکزی',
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
    confederation: 'UEFA',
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

export function computeCompetitionStandings(
  participants: InternationalClubSummary[],
  matches: CompetitionMatch[]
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
    r.qualified = idx < 4;
  });
  return rows;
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
    phase: 'final',
    participants,
    standings: [],
    matches: [match],
    topScorers: [],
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
  const matches = buildLeaguePhaseMatches(competitionId, season, participants);
  const standings = computeCompetitionStandings(participants, matches);
  const userParticipating = participants.some((p) => p.id === userClubId);
  const def = INTERNATIONAL_COMPETITIONS[competitionId];
  return {
    competitionId,
    season,
    phase: 'league-phase',
    participants,
    standings,
    matches,
    topScorers: [],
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
  const rankedByLeague = new Map<LeagueId, Club[]>();
  for (const league of LEAGUES) {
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
  const userLeagueOrdered = rankedByLeague.get(userLeagueId) ?? [];

  // UCL: Top 2 from user's league + league champions & elite runners-up from the other 5 leagues (total 8)
  const uclCandidates: Club[] = [
    ...userLeagueOrdered.slice(0, 2),
    ...LEAGUES.filter((l) => l.id !== userLeagueId).flatMap((l) =>
      (rankedByLeague.get(l.id) ?? []).slice(0, 1)
    ),
    ...LEAGUES.filter((l) => l.id !== userLeagueId).flatMap((l) =>
      (rankedByLeague.get(l.id) ?? []).slice(1, 2)
    ),
  ];
  const ucl = pickUnique(uclCandidates, used, 8);

  // UEL: 3rd & 4th from user's league + 2nd/3rd from other leagues (total 8)
  const uelCandidates: Club[] = [
    ...userLeagueOrdered.slice(2, 4),
    ...LEAGUES.filter((l) => l.id !== userLeagueId).flatMap((l) =>
      (rankedByLeague.get(l.id) ?? []).slice(1, 3)
    ),
  ];
  const uel = pickUnique(uelCandidates, used, 8);

  // UECL: 5th & 6th from user's league + 4th/5th from other leagues (total 8)
  const ueclCandidates: Club[] = [
    ...userLeagueOrdered.slice(4, 6),
    ...LEAGUES.filter((l) => l.id !== userLeagueId).flatMap((l) =>
      (rankedByLeague.get(l.id) ?? []).slice(3, 5)
    ),
  ];
  const uecl = pickUnique(ueclCandidates, used, 8);

  return { ucl, uel, uecl };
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

  const afcElite = GLOBAL_NON_UEFA_CLUBS.AFC.slice(0, 8);
  const afcTwo = GLOBAL_NON_UEFA_CLUBS.AFC.slice(8, 16);
  const libTeams = GLOBAL_NON_UEFA_CLUBS.CONMEBOL.slice(0, 8);
  const sudTeams = GLOBAL_NON_UEFA_CLUBS.CONMEBOL.slice(8, 16);
  const cafTeams = GLOBAL_NON_UEFA_CLUBS.CAF.slice(0, 8);
  const cccTeams = GLOBAL_NON_UEFA_CLUBS.CONCACAF.slice(0, 8);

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

function pickScorerForInternationalClub(
  clubSummary: InternationalClubSummary,
  clubs: Record<string, Club>,
  rng: () => number
): { playerId: string; playerName: string; nationality: string } {
  const domestic = clubs[clubSummary.id];
  if (domestic && domestic.squad.length >= 11) {
    const attackers = domestic.squad
      .slice(0, 11)
      .filter((p) => p.position === 'FWD' || p.position === 'MID');
    const pool = attackers.length > 0 ? attackers : domestic.squad.slice(1, 11);
    const weights = pool.map((p) => (p.position === 'FWD' ? 3.2 : 1.4) * (p.rating / 75));
    const total = weights.reduce((a, b) => a + b, 0);
    let r = rng() * total;
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        return { playerId: pool[i].id, playerName: pool[i].name, nationality: pool[i].nationality };
      }
    }
    const top = pool[0];
    return { playerId: top.id, playerName: top.name, nationality: top.nationality };
  }

  // Non-UEFA club: star player scores ~52% of goals, squad teammates score the rest
  if (rng() < 0.52) {
    return {
      playerId: `${clubSummary.id}-star`,
      playerName: clubSummary.starPlayerName,
      nationality: clubSummary.starPlayerNat,
    };
  }
  const squadRoles = ['Attacking Mid', 'Winger', 'Striker'];
  const idx = Math.floor(rng() * squadRoles.length);
  return {
    playerId: `${clubSummary.id}-sq-${idx}`,
    playerName: `${clubSummary.shortName} ${squadRoles[idx]}`,
    nationality: clubSummary.starPlayerNat,
  };
}

function simulateInternationalMatch(
  match: CompetitionMatch,
  participants: Map<string, InternationalClubSummary>,
  clubs: Record<string, Club>,
  rng: () => number,
  mustHaveWinner: boolean
): CompetitionMatch {
  const hInfo = participants.get(match.homeClubId);
  const aInfo = participants.get(match.awayClubId);
  const hOvr = hInfo?.ovr ?? 77;
  const aOvr = aInfo?.ovr ?? 77;

  const diff = (hOvr - aOvr) / 12;
  const homeExp = Math.max(0.45, Math.min(3.3, 1.42 + diff + (mustHaveWinner ? 0 : 0.2)));
  const awayExp = Math.max(0.4, Math.min(3.0, 1.15 - diff));

  const sampleGoals = (lambda: number) => {
    let goals = 0;
    for (let i = 0; i < 6; i++) {
      if (rng() < lambda / 6) goals++;
    }
    return goals;
  };

  const homeGoals = sampleGoals(homeExp);
  const awayGoals = sampleGoals(awayExp);
  const scorers: CompetitionMatch['scorers'] = [];

  for (let i = 0; i < homeGoals; i++) {
    const sc = hInfo
      ? pickScorerForInternationalClub(hInfo, clubs, rng)
      : { playerId: `${match.homeClubId}-s`, playerName: match.homeShortName, nationality: 'ENG' };
    scorers.push({
      clubId: match.homeClubId,
      playerId: sc.playerId,
      playerName: sc.playerName,
      minute: Math.max(4, Math.min(90, Math.floor(rng() * 86) + 4)),
    });
  }
  for (let i = 0; i < awayGoals; i++) {
    const sc = aInfo
      ? pickScorerForInternationalClub(aInfo, clubs, rng)
      : { playerId: `${match.awayClubId}-s`, playerName: match.awayShortName, nationality: 'ENG' };
    scorers.push({
      clubId: match.awayClubId,
      playerId: sc.playerId,
      playerName: sc.playerName,
      minute: Math.max(4, Math.min(90, Math.floor(rng() * 86) + 4)),
    });
  }
  scorers.sort((a, b) => a.minute - b.minute);

  let penaltiesWinnerId: string | undefined;
  if (mustHaveWinner && homeGoals === awayGoals) {
    penaltiesWinnerId = rng() < 0.5 + (hOvr - aOvr) * 0.01 ? match.homeClubId : match.awayClubId;
  }

  return {
    ...match,
    played: true,
    homeGoals,
    awayGoals,
    penaltiesWinnerId,
    scorers,
  };
}

function resolveTwoLegWinner(
  leg1: CompetitionMatch,
  leg2: CompetitionMatch,
  participants: Map<string, InternationalClubSummary>,
  rng: () => number
): { winnerId: string; runnerUpId: string; penWinnerId?: string } {
  // leg1: A (home) vs B (away), leg2: B (home) vs A (away)
  const teamA = leg1.homeClubId;
  const teamB = leg1.awayClubId;
  const aggA = leg1.homeGoals + leg2.awayGoals;
  const aggB = leg1.awayGoals + leg2.homeGoals;
  if (aggA > aggB) return { winnerId: teamA, runnerUpId: teamB };
  if (aggB > aggA) return { winnerId: teamB, runnerUpId: teamA };
  const ovrA = participants.get(teamA)?.ovr ?? 78;
  const ovrB = participants.get(teamB)?.ovr ?? 78;
  const winnerId = rng() < 0.5 + (ovrA - ovrB) * 0.01 ? teamA : teamB;
  return {
    winnerId,
    runnerUpId: winnerId === teamA ? teamB : teamA,
    penWinnerId: winnerId,
  };
}

function aggregateTopScorers(
  matches: CompetitionMatch[],
  participants: Map<string, InternationalClubSummary>,
  clubs: Record<string, Club>
): CompetitionScorerEntry[] {
  const map = new Map<string, CompetitionScorerEntry>();
  for (const m of matches) {
    if (!m.played) continue;
    for (const s of m.scorers) {
      const pid = s.playerId ?? `${s.clubId}-${s.playerName}`;
      const existing = map.get(pid);
      if (existing) {
        existing.goals += 1;
      } else {
        const clubInfo = participants.get(s.clubId);
        const domClub = clubs[s.clubId];
        const domPlayer = domClub?.squad.find((p) => p.id === pid);
        map.set(pid, {
          playerId: pid,
          playerName: s.playerName,
          clubId: s.clubId,
          clubName: clubInfo?.name ?? domClub?.name ?? s.clubId,
          shortName: clubInfo?.shortName ?? domClub?.shortName ?? 'CLB',
          nationality: domPlayer?.nationality ?? clubInfo?.starPlayerNat ?? 'ENG',
          goals: 1,
          assists: 0,
        });
      }
    }
  }
  return Array.from(map.values())
    .sort((a, b) => b.goals - a.goals || a.playerName.localeCompare(b.playerName))
    .slice(0, 12);
}

export interface InternationalMatchdayAdvanceResult {
  internationalCompetitions: InternationalCompetitionsState;
  clubs: Record<string, Club>;
  userPrizeAwarded: number;
  prizeDescriptions: { description: string; amount: number }[];
  userInternationalTrophiesWon: { competitionId: InternationalCompetitionId; nameEn: string; nameFa: string }[];
}

/**
 * Advances all 10 international competitions cleanly in sync with domestic matchday (1..18):
 * - MD 1: UEFA Super Cup
 * - MD 2, 4, 6, 8, 10, 12: League Phase Rounds 1..6 (all 9 league/knockout cups)
 * - MD 14: Quarter-Finals (2-legged ties among top 4 -> wait: 8 teams, top 4 go straight to Semi-Finals OR top 8 -> QF 1v8, 2v7, 3v6, 4v5!)
 *   Let's do FULL Quarter-Finals (MD 14, 2 legs: 1v8, 2v7, 3v6, 4v5) -> Semi-Finals (MD 16, 2 legs) -> Grand Final (MD 18)!
 */
export function advanceInternationalCompetitionsForMatchday(
  currentState: InternationalCompetitionsState,
  clubs: Record<string, Club>,
  userClubId: string,
  matchday: number,
  rng: () => number = Math.random
): InternationalMatchdayAdvanceResult {
  if (matchday <= currentState.lastProcessedMatchday) {
    return {
      internationalCompetitions: currentState,
      clubs,
      userPrizeAwarded: 0,
      prizeDescriptions: [],
      userInternationalTrophiesWon: [],
    };
  }

  let nextClubs = { ...clubs };
  const nextEditions = { ...currentState.editions };
  const newHistoryRecords: CompetitionHistoryRecord[] = [];
  let userPrizeAwarded = 0;
  const prizeDescriptions: { description: string; amount: number }[] = [];
  const userInternationalTrophiesWon: {
    competitionId: InternationalCompetitionId;
    nameEn: string;
    nameFa: string;
  }[] = [];

  const recordDomesticPlayerIntlGoals = (matchesPlayed: CompetitionMatch[]) => {
    const goalCounts = new Map<string, Map<string, number>>();
    for (const m of matchesPlayed) {
      for (const s of m.scorers) {
        if (!s.playerId || !nextClubs[s.clubId]) continue;
        if (!goalCounts.has(s.clubId)) goalCounts.set(s.clubId, new Map());
        const cmap = goalCounts.get(s.clubId)!;
        cmap.set(s.playerId, (cmap.get(s.playerId) ?? 0) + 1);
      }
    }
    for (const [cid, pmap] of goalCounts.entries()) {
      const c = nextClubs[cid];
      if (!c) continue;
      nextClubs[cid] = {
        ...c,
        squad: c.squad.map((p) => {
          const g = pmap.get(p.id) ?? 0;
          if (!g) return p;
          return {
            ...p,
            internationalGoals: (p.internationalGoals ?? 0) + g,
            careerGoals: (p.careerGoals ?? p.goals) + g,
          };
        }),
      };
    }
  };

  for (const compId of Object.keys(nextEditions) as InternationalCompetitionId[]) {
    const def = INTERNATIONAL_COMPETITIONS[compId];
    let edition = { ...nextEditions[compId] };
    const pMap = new Map(edition.participants.map((p) => [p.id, p]));
    const newlyPlayed: CompetitionMatch[] = [];

    // 1. UEFA Super Cup on Matchday 1
    if (def.isSuperCup) {
      if (matchday === 1 && edition.phase !== 'completed') {
        const updatedMatches = edition.matches.map((m) => {
          if (m.played) return m;
          const res = simulateInternationalMatch(m, pMap, nextClubs, rng, true);
          newlyPlayed.push(res);
          return res;
        });
        const finalM = updatedMatches[0];
        const champId =
          finalM.homeGoals > finalM.awayGoals
            ? finalM.homeClubId
            : finalM.awayGoals > finalM.homeGoals
              ? finalM.awayClubId
              : finalM.penaltiesWinnerId ?? finalM.homeClubId;
        const runnerId = champId === finalM.homeClubId ? finalM.awayClubId : finalM.homeClubId;
        const champ = pMap.get(champId);
        const runner = pMap.get(runnerId);
        const scoreStr = `${finalM.homeGoals}-${finalM.awayGoals}${finalM.penaltiesWinnerId ? ' (P)' : ''}`;
        const scorers = aggregateTopScorers(updatedMatches, pMap, nextClubs);

        if (edition.userParticipating) {
          const wonCup = champId === userClubId;
          const bonus = wonCup ? def.winnerPrize : def.runnerUpPrize;
          userPrizeAwarded += bonus;
          edition.userPrizeEarned += bonus;
          prizeDescriptions.push({
            description: `${def.nameEn} ${wonCup ? 'Champions' : 'Runner-Up'} Prize`,
            amount: bonus,
          });
          edition.userStatus = wonCup ? 'Champions!' : 'Runners-Up';
          edition.userStatusFa = wonCup ? 'قهرمان سوپرجام!' : 'نایب‌قهرمان';
          if (wonCup) {
            userInternationalTrophiesWon.push({
              competitionId: compId,
              nameEn: def.nameEn,
              nameFa: def.nameFa,
            });
          }
        }

        edition = {
          ...edition,
          phase: 'completed',
          matches: updatedMatches,
          topScorers: scorers,
          championId: champId,
          championName: champ?.name ?? finalM.homeClubName,
          runnerUpId: runnerId,
          runnerUpName: runner?.name ?? finalM.awayClubName,
          finalScore: scoreStr,
        };
        newHistoryRecords.push({
          competitionId: compId,
          season: edition.season,
          championName: edition.championName!,
          championCountry: champ?.country ?? 'Europe',
          runnerUpName: edition.runnerUpName!,
          finalScore: scoreStr,
          topScorerName: scorers[0]?.playerName ?? champ?.starPlayerName ?? 'N/A',
          topScorerGoals: scorers[0]?.goals ?? 1,
        });
      }
      recordDomesticPlayerIntlGoals(newlyPlayed);
      nextEditions[compId] = edition;
      continue;
    }

    // 2. League Phase Rounds on MD 2, 4, 6, 8, 10, 12
    if (edition.phase === 'league-phase') {
      const updatedMatches = edition.matches.map((m) => {
        if (m.played || m.stage !== 'league-phase' || m.scheduledMatchday !== matchday) return m;
        const res = simulateInternationalMatch(m, pMap, nextClubs, rng, false);
        newlyPlayed.push(res);
        return res;
      });

      // Award user win bonuses in league phase
      for (const pm of newlyPlayed) {
        if (pm.homeClubId === userClubId && pm.homeGoals > pm.awayGoals) {
          userPrizeAwarded += def.winPrize;
          edition.userPrizeEarned += def.winPrize;
          prizeDescriptions.push({
            description: `${def.shortCode} Match Win Bonus vs ${pm.awayShortName}`,
            amount: def.winPrize,
          });
        } else if (pm.awayClubId === userClubId && pm.awayGoals > pm.homeGoals) {
          userPrizeAwarded += def.winPrize;
          edition.userPrizeEarned += def.winPrize;
          prizeDescriptions.push({
            description: `${def.shortCode} Away Win Bonus at ${pm.homeShortName}`,
            amount: def.winPrize,
          });
        }
      }

      const standings = computeCompetitionStandings(edition.participants, updatedMatches);
      let nextPhase: CompetitionEdition['phase'] = edition.phase;
      let allMatches = updatedMatches;

      // After MD 12 (all 6 rounds done), seed two-legged Quarter-Finals (1v8, 2v7, 3v6, 4v5) for MD 14!
      if (matchday >= 12 && standings.length >= 8) {
        const pairs: [number, number][] = [
          [0, 7],
          [3, 4],
          [1, 6],
          [2, 5],
        ];
        const qfMatches: CompetitionMatch[] = [];
        pairs.forEach(([hi, lo], idx) => {
          const high = pMap.get(standings[hi].clubId)!;
          const low = pMap.get(standings[lo].clubId)!;
          const tieId = `${compId}-s${edition.season}-qf${idx + 1}`;
          qfMatches.push(
            {
              id: `${tieId}-leg1`,
              competitionId: compId,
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
              competitionId: compId,
              stage: 'quarter-finals',
              roundNumber: 8,
              scheduledMatchday: 14,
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
        allMatches = [...updatedMatches, ...qfMatches];
        nextPhase = 'knockout-qf';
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
      }

      edition = {
        ...edition,
        phase: nextPhase,
        standings,
        matches: allMatches,
        topScorers: aggregateTopScorers(allMatches, pMap, nextClubs),
      };
    } else if (edition.phase === 'knockout-qf' && matchday >= 14) {
      // Simulate both legs of QF and build two-legged Semi-Finals for MD 16
      const updatedMatches = edition.matches.map((m) => {
        if (m.played || m.stage !== 'quarter-finals') return m;
        const res = simulateInternationalMatch(m, pMap, nextClubs, rng, false);
        newlyPlayed.push(res);
        return res;
      });

      const qfWinners: InternationalClubSummary[] = [];
      for (let i = 1; i <= 4; i++) {
        const tieId = `${compId}-s${edition.season}-qf${i}`;
        const leg1 = updatedMatches.find((m) => m.tieId === tieId && m.leg === 1);
        const leg2 = updatedMatches.find((m) => m.tieId === tieId && m.leg === 2);
        if (leg1 && leg2) {
          const outcome = resolveTwoLegWinner(leg1, leg2, pMap, rng);
          if (outcome.penWinnerId) {
            leg2.penaltiesWinnerId = outcome.penWinnerId;
          }
          const winClub = pMap.get(outcome.winnerId);
          if (winClub) qfWinners.push(winClub);
        }
      }

      const sfMatches: CompetitionMatch[] = [];
      for (let i = 0; i < 2; i++) {
        const a = qfWinners[i * 2];
        const b = qfWinners[i * 2 + 1];
        if (!a || !b) continue;
        const tieId = `${compId}-s${edition.season}-sf${i + 1}`;
        sfMatches.push(
          {
            id: `${tieId}-leg1`,
            competitionId: compId,
            stage: 'semi-finals',
            roundNumber: 9,
            scheduledMatchday: 16,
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
            competitionId: compId,
            stage: 'semi-finals',
            roundNumber: 10,
            scheduledMatchday: 16,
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

      const allMatches = [...updatedMatches, ...sfMatches];
      edition = {
        ...edition,
        phase: 'knockout-sf',
        matches: allMatches,
        topScorers: aggregateTopScorers(allMatches, pMap, nextClubs),
      };
    } else if (edition.phase === 'knockout-sf' && matchday >= 16) {
      // Simulate both legs of SF and create Grand Final for MD 18
      const updatedMatches = edition.matches.map((m) => {
        if (m.played || m.stage !== 'semi-finals') return m;
        const res = simulateInternationalMatch(m, pMap, nextClubs, rng, false);
        newlyPlayed.push(res);
        return res;
      });

      const finalists: InternationalClubSummary[] = [];
      for (let i = 1; i <= 2; i++) {
        const tieId = `${compId}-s${edition.season}-sf${i}`;
        const leg1 = updatedMatches.find((m) => m.tieId === tieId && m.leg === 1);
        const leg2 = updatedMatches.find((m) => m.tieId === tieId && m.leg === 2);
        if (leg1 && leg2) {
          const outcome = resolveTwoLegWinner(leg1, leg2, pMap, rng);
          if (outcome.penWinnerId) {
            leg2.penaltiesWinnerId = outcome.penWinnerId;
          }
          const winClub = pMap.get(outcome.winnerId);
          if (winClub) finalists.push(winClub);
        }
      }

      const finalMatches: CompetitionMatch[] = [];
      if (finalists.length === 2) {
        finalMatches.push({
          id: `${compId}-s${edition.season}-final`,
          competitionId: compId,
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

      const allMatches = [...updatedMatches, ...finalMatches];
      edition = {
        ...edition,
        phase: 'final',
        matches: allMatches,
        topScorers: aggregateTopScorers(allMatches, pMap, nextClubs),
      };
    } else if (edition.phase === 'final' && matchday >= 18) {
      // Simulate the Grand Final!
      const updatedMatches = edition.matches.map((m) => {
        if (m.played || m.stage !== 'final') return m;
        const res = simulateInternationalMatch(m, pMap, nextClubs, rng, true);
        newlyPlayed.push(res);
        return res;
      });
      const finalM = updatedMatches.find((m) => m.stage === 'final');
      const scorers = aggregateTopScorers(updatedMatches, pMap, nextClubs);
      if (finalM) {
        const champId =
          finalM.homeGoals > finalM.awayGoals
            ? finalM.homeClubId
            : finalM.awayGoals > finalM.homeGoals
              ? finalM.awayClubId
              : finalM.penaltiesWinnerId ?? finalM.homeClubId;
        const runnerId = champId === finalM.homeClubId ? finalM.awayClubId : finalM.homeClubId;
        const champ = pMap.get(champId);
        const runner = pMap.get(runnerId);
        const scoreStr = `${finalM.homeGoals}-${finalM.awayGoals}${finalM.penaltiesWinnerId ? ' (P)' : ''}`;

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
            userInternationalTrophiesWon.push({
              competitionId: compId,
              nameEn: def.nameEn,
              nameFa: def.nameFa,
            });
          }
        }

        // Credit winning domestic club's squad with UCL/international trophy career achievements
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
                    ach.championsLeagueTitles + (compId === 'ucl' ? 1 : 0),
                  internationalTrophies: ach.internationalTrophies + 1,
                },
              };
            }),
          };
        }

        edition = {
          ...edition,
          phase: 'completed',
          matches: updatedMatches,
          topScorers: scorers,
          championId: champId,
          championName: champ?.name ?? finalM.homeClubName,
          runnerUpId: runnerId,
          runnerUpName: runner?.name ?? finalM.awayClubName,
          finalScore: scoreStr,
        };
        newHistoryRecords.push({
          competitionId: compId,
          season: edition.season,
          championName: edition.championName!,
          championCountry: champ?.country ?? 'International',
          runnerUpName: edition.runnerUpName!,
          finalScore: scoreStr,
          topScorerName: scorers[0]?.playerName ?? champ?.starPlayerName ?? 'N/A',
          topScorerGoals: scorers[0]?.goals ?? 4,
        });
      }
    }

    recordDomesticPlayerIntlGoals(newlyPlayed);
    nextEditions[compId] = edition;
  }

  return {
    internationalCompetitions: {
      ...currentState,
      editions: nextEditions,
      history: [...newHistoryRecords, ...currentState.history],
      lastProcessedMatchday: matchday,
    },
    clubs: nextClubs,
    userPrizeAwarded,
    prizeDescriptions,
    userInternationalTrophiesWon,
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
