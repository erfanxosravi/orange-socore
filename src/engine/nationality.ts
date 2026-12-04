import type {
  AppLanguage,
  Club,
  ConfederationId,
  LeagueId,
  Player,
  ScoutingRegion,
} from './types';

export interface CountryDef {
  code: string;
  iso2: string;
  emoji: string;
  nameEn: string;
  nameFa: string;
  confederation: ConfederationId;
  strength: number; // 45..95 national team strength
  colors: [string, string, string];
}

function isoToFlag(iso2: string): string {
  const upper = iso2.toUpperCase();
  if (upper.length !== 2) return '🏳️';
  const a = upper.charCodeAt(0) - 65 + 0x1f1e6;
  const b = upper.charCodeAt(1) - 65 + 0x1f1e6;
  return String.fromCodePoint(a, b);
}

function c(
  code: string,
  iso2: string,
  nameEn: string,
  nameFa: string,
  confederation: ConfederationId,
  strength: number,
  colors: [string, string, string],
  customEmoji?: string
): CountryDef {
  return {
    code,
    iso2,
    emoji: customEmoji ?? isoToFlag(iso2),
    nameEn,
    nameFa,
    confederation,
    strength,
    colors,
  };
}

export const COUNTRY_DEFS: Record<string, CountryDef> = {
  // Europe (UEFA)
  ALB: c('ALB', 'al', 'Albania', 'آلبانی', 'UEFA', 68, ['#e41e20', '#111111', '#e41e20']),
  AUT: c('AUT', 'at', 'Austria', 'اتریش', 'UEFA', 78, ['#ed2939', '#ffffff', '#ed2939']),
  BEL: c('BEL', 'be', 'Belgium', 'بلژیک', 'UEFA', 85, ['#111111', '#fae042', '#ed2939']),
  BIH: c('BIH', 'ba', 'Bosnia & Herzegovina', 'بوسنی و هرزگوین', 'UEFA', 70, ['#002395', '#fecb00', '#002395']),
  BUL: c('BUL', 'bg', 'Bulgaria', 'بلغارستان', 'UEFA', 66, ['#ffffff', '#00966e', '#d62612']),
  CRO: c('CRO', 'hr', 'Croatia', 'کرواسی', 'UEFA', 84, ['#ff0000', '#ffffff', '#171796']),
  CZE: c('CZE', 'cz', 'Czechia', 'جمهوری چک', 'UEFA', 76, ['#11457e', '#ffffff', '#d7141a']),
  DEN: c('DEN', 'dk', 'Denmark', 'دانمارک', 'UEFA', 80, ['#c60c30', '#ffffff', '#c60c30']),
  ENG: c('ENG', 'gb-eng', 'England', 'انگلستان', 'UEFA', 89, ['#ffffff', '#ce1124', '#ffffff'], '🏴󠁧󠁢󠁥󠁮󠁧󠁿'),
  ESP: c('ESP', 'es', 'Spain', 'اسپانیا', 'UEFA', 91, ['#aa151b', '#f1bf00', '#aa151b']),
  FIN: c('FIN', 'fi', 'Finland', 'فنلاند', 'UEFA', 67, ['#ffffff', '#003580', '#ffffff']),
  FRA: c('FRA', 'fr', 'France', 'فرانسه', 'UEFA', 92, ['#0055a4', '#ffffff', '#ef4135']),
  GEO: c('GEO', 'ge', 'Georgia', 'گرجستان', 'UEFA', 72, ['#ffffff', '#ff0000', '#ffffff']),
  GER: c('GER', 'de', 'Germany', 'آلمان', 'UEFA', 89, ['#111111', '#dd0000', '#ffce00']),
  GRE: c('GRE', 'gr', 'Greece', 'یونان', 'UEFA', 75, ['#0d5eaf', '#ffffff', '#0d5eaf']),
  HUN: c('HUN', 'hu', 'Hungary', 'مجارستان', 'UEFA', 75, ['#cd2a3e', '#ffffff', '#436f4d']),
  IRL: c('IRL', 'ie', 'Ireland', 'ایرلند', 'UEFA', 71, ['#169b62', '#ffffff', '#ff883e']),
  ISL: c('ISL', 'is', 'Iceland', 'ایسلند', 'UEFA', 69, ['#02529c', '#ffffff', '#dc1e35']),
  ISR: c('ISR', 'il', 'Israel', 'اسرائیل', 'UEFA', 68, ['#ffffff', '#0038b8', '#ffffff']),
  ITA: c('ITA', 'it', 'Italy', 'ایتالیا', 'UEFA', 87, ['#009246', '#ffffff', '#ce2b37']),
  KOS: c('KOS', 'xk', 'Kosovo', 'کوزوو', 'UEFA', 67, ['#244aa5', '#d0a650', '#244aa5']),
  LUX: c('LUX', 'lu', 'Luxembourg', 'لوکزامبورگ', 'UEFA', 64, ['#ea141d', '#ffffff', '#51adff']),
  MKD: c('MKD', 'mk', 'North Macedonia', 'مقدونیه شمالی', 'UEFA', 68, ['#d20000', '#ffe600', '#d20000']),
  MNE: c('MNE', 'me', 'Montenegro', 'مونته‌نگرو', 'UEFA', 68, ['#c40308', '#d4af37', '#c40308']),
  NED: c('NED', 'nl', 'Netherlands', 'هلند', 'UEFA', 87, ['#ae1c28', '#ffffff', '#21468b']),
  NIR: c('NIR', 'gb-nir', 'Northern Ireland', 'ایرلند شمالی', 'UEFA', 69, ['#ffffff', '#d71a28', '#169b62'], '🇬🇧'),
  NOR: c('NOR', 'no', 'Norway', 'نروژ', 'UEFA', 80, ['#ba0c2f', '#00205b', '#ffffff']),
  POL: c('POL', 'pl', 'Poland', 'لهستان', 'UEFA', 78, ['#ffffff', '#dc143c', '#ffffff']),
  POR: c('POR', 'pt', 'Portugal', 'پرتغال', 'UEFA', 88, ['#006600', '#ff0000', '#ffcc00']),
  ROU: c('ROU', 'ro', 'Romania', 'رومانی', 'UEFA', 73, ['#002b7f', '#fcd116', '#ce1126']),
  RUS: c('RUS', 'ru', 'Russia', 'روسیه', 'UEFA', 76, ['#ffffff', '#0039a6', '#d52b1e']),
  SCO: c('SCO', 'gb-sct', 'Scotland', 'اسکاتلند', 'UEFA', 76, ['#005eb8', '#ffffff', '#005eb8'], '🏴󠁧󠁢󠁳󠁣󠁴󠁿'),
  SRB: c('SRB', 'rs', 'Serbia', 'صربستان', 'UEFA', 78, ['#c6363c', '#0c4076', '#ffffff']),
  SUI: c('SUI', 'ch', 'Switzerland', 'سوئیس', 'UEFA', 81, ['#ff0000', '#ffffff', '#ff0000']),
  SVK: c('SVK', 'sk', 'Slovakia', 'اسلواکی', 'UEFA', 74, ['#ffffff', '#0b4ea2', '#ee1c25']),
  SVN: c('SVN', 'si', 'Slovenia', 'اسلوونی', 'UEFA', 75, ['#ffffff', '#005da4', '#ed1c24']),
  SWE: c('SWE', 'se', 'Sweden', 'سوئد', 'UEFA', 79, ['#006aa7', '#fecc00', '#006aa7']),
  TUR: c('TUR', 'tr', 'Turkey', 'ترکیه', 'UEFA', 81, ['#e30a17', '#ffffff', '#e30a17']),
  UKR: c('UKR', 'ua', 'Ukraine', 'اوکراین', 'UEFA', 78, ['#005bbb', '#ffd500', '#005bbb']),
  WAL: c('WAL', 'gb-wls', 'Wales', 'ولز', 'UEFA', 74, ['#ffffff', '#d30731', '#00ad36'], '🏴󠁧󠁢󠁷󠁬󠁳󠁿'),

  // South America (CONMEBOL)
  ARG: c('ARG', 'ar', 'Argentina', 'آرژانتین', 'CONMEBOL', 92, ['#74acdf', '#ffffff', '#74acdf']),
  BRA: c('BRA', 'br', 'Brazil', 'برزیل', 'CONMEBOL', 91, ['#009c3b', '#ffdf00', '#002776']),
  CHI: c('CHI', 'cl', 'Chile', 'شیلی', 'CONMEBOL', 76, ['#0039a6', '#ffffff', '#d52b1e']),
  COL: c('COL', 'co', 'Colombia', 'کلمبیا', 'CONMEBOL', 83, ['#fcd116', '#003893', '#ce1126']),
  ECU: c('ECU', 'ec', 'Ecuador', 'اکوادور', 'CONMEBOL', 79, ['#ffdd00', '#034ea2', '#ed1c24']),
  PAR: c('PAR', 'py', 'Paraguay', 'پاراگوئه', 'CONMEBOL', 74, ['#d52b1e', '#ffffff', '#0038a8']),
  PER: c('PER', 'pe', 'Peru', 'پرو', 'CONMEBOL', 72, ['#d91023', '#ffffff', '#d91023']),
  URU: c('URU', 'uy', 'Uruguay', 'اروگوئه', 'CONMEBOL', 85, ['#0038a8', '#ffffff', '#fcd116']),
  VEN: c('VEN', 've', 'Venezuela', 'ونزوئلا', 'CONMEBOL', 73, ['#ffcc00', '#00247d', '#cf142b']),

  // North & Central America & Caribbean (CONCACAF)
  CAN: c('CAN', 'ca', 'Canada', 'کانادا', 'CONCACAF', 78, ['#ff0000', '#ffffff', '#ff0000']),
  CRC: c('CRC', 'cr', 'Costa Rica', 'کاستاریکا', 'CONCACAF', 72, ['#002b7f', '#ffffff', '#ce1126']),
  CUW: c('CUW', 'cw', 'Curaçao', 'کوراسائو', 'CONCACAF', 65, ['#002b7f', '#f9e814', '#002b7f']),
  DOM: c('DOM', 'do', 'Dominican Rep.', 'جمهوری دومینیکن', 'CONCACAF', 62, ['#002d62', '#ffffff', '#ce1126']),
  GLP: c('GLP', 'gp', 'Guadeloupe', 'گوادلوپ', 'CONCACAF', 64, ['#0055a4', '#ffffff', '#ef4135']),
  JAM: c('JAM', 'jm', 'Jamaica', 'جامائیکا', 'CONCACAF', 72, ['#009b3a', '#fed100', '#111111']),
  MEX: c('MEX', 'mx', 'Mexico', 'مکزیک', 'CONCACAF', 79, ['#006847', '#ffffff', '#ce1126']),
  PAN: c('PAN', 'pa', 'Panama', 'پاناما', 'CONCACAF', 71, ['#ffffff', '#005293', '#d21034']),
  SUR: c('SUR', 'sr', 'Suriname', 'سورینام', 'CONCACAF', 67, ['#377e3f', '#b40a2d', '#ecc81d']),
  USA: c('USA', 'us', 'United States', 'ایالات متحده', 'CONCACAF', 81, ['#b22234', '#ffffff', '#3c3b6e']),

  // Asia & Oceania (AFC)
  AUS: c('AUS', 'au', 'Australia', 'استرالیا', 'AFC', 77, ['#00008b', '#ffffff', '#ff0000']),
  CHN: c('CHN', 'cn', 'China', 'چین', 'AFC', 66, ['#de2910', '#ffde00', '#de2910']),
  IRN: c('IRN', 'ir', 'Iran', 'ایران', 'AFC', 80, ['#239f40', '#ffffff', '#da0000']),
  IRQ: c('IRQ', 'iq', 'Iraq', 'عراق', 'AFC', 73, ['#ce1126', '#ffffff', '#007a3d']),
  JOR: c('JOR', 'jo', 'Jordan', 'اردن', 'AFC', 71, ['#111111', '#ffffff', '#007a3d']),
  JPN: c('JPN', 'jp', 'Japan', 'ژاپن', 'AFC', 83, ['#ffffff', '#bc002d', '#ffffff']),
  KOR: c('KOR', 'kr', 'South Korea', 'کره جنوبی', 'AFC', 82, ['#ffffff', '#cd2e3a', '#0047a0']),
  KSA: c('KSA', 'sa', 'Saudi Arabia', 'عربستان سعودی', 'AFC', 75, ['#006c35', '#ffffff', '#006c35']),
  NZL: c('NZL', 'nz', 'New Zealand', 'نیوزیلند', 'AFC', 72, ['#00247d', '#ffffff', '#cc142b']),
  QAT: c('QAT', 'qa', 'Qatar', 'قطر', 'AFC', 73, ['#ffffff', '#8d1b3d', '#8d1b3d']),
  UAE: c('UAE', 'ae', 'UAE', 'امارات', 'AFC', 72, ['#ff0000', '#00732f', '#111111']),
  UZB: c('UZB', 'uz', 'Uzbekistan', 'ازبکستان', 'AFC', 73, ['#1eb53a', '#ffffff', '#0099b5']),

  // Africa (CAF)
  ALG: c('ALG', 'dz', 'Algeria', 'الجزایر', 'CAF', 79, ['#006233', '#ffffff', '#d21034']),
  ANG: c('ANG', 'ao', 'Angola', 'آنگولا', 'CAF', 71, ['#cc092f', '#111111', '#ffcb00']),
  BDI: c('BDI', 'bi', 'Burundi', 'بوروندی', 'CAF', 62, ['#ce1126', '#ffffff', '#1eb53a']),
  BFA: c('BFA', 'bf', 'Burkina Faso', 'بورکینافاسو', 'CAF', 72, ['#ef2b2d', '#009e49', '#fcd116']),
  CGO: c('CGO', 'cg', 'Congo', 'کنگو برازاویل', 'CAF', 68, ['#009543', '#fbde4a', '#dc241f']),
  CHA: c('CHA', 'td', 'Chad', 'چاد', 'CAF', 62, ['#002664', '#fecb00', '#c60c30']),
  CIV: c('CIV', 'ci', 'Ivory Coast', 'ساحل عاج', 'CAF', 81, ['#f77f00', '#ffffff', '#009e60']),
  CMR: c('CMR', 'cm', 'Cameroon', 'کامرون', 'CAF', 78, ['#007a5e', '#ce1126', '#fcd116']),
  COD: c('COD', 'cd', 'DR Congo', 'کنگو', 'CAF', 75, ['#007fff', '#f7d618', '#ce1021']),
  COM: c('COM', 'km', 'Comoros', 'کومور', 'CAF', 65, ['#ffd100', '#3d8e33', '#ce1126']),
  CPV: c('CPV', 'cv', 'Cape Verde', 'کیپ ورد', 'CAF', 71, ['#003893', '#ffffff', '#cf2027']),
  CTA: c('CTA', 'cf', 'Central African Rep.', 'آفریقای مرکزی', 'CAF', 63, ['#003082', '#ffffff', '#289728']),
  EGY: c('EGY', 'eg', 'Egypt', 'مصر', 'CAF', 80, ['#ce1126', '#ffffff', '#111111']),
  EQG: c('EQG', 'gq', 'Equatorial Guinea', 'گینه استوایی', 'CAF', 68, ['#3e9a00', '#ffffff', '#e32118']),
  GAB: c('GAB', 'ga', 'Gabon', 'گابن', 'CAF', 72, ['#009e60', '#fcd116', '#3a75c4']),
  GAM: c('GAM', 'gm', 'Gambia', 'گامبیا', 'CAF', 68, ['#ce1126', '#0c1c8c', '#3a7728']),
  GHA: c('GHA', 'gh', 'Ghana', 'غنا', 'CAF', 77, ['#cf0921', '#fcd20f', '#006b3d']),
  GNB: c('GNB', 'gw', 'Guinea-Bissau', 'گینه بیسائو', 'CAF', 67, ['#ce1126', '#fcd116', '#009e49']),
  GUI: c('GUI', 'gn', 'Guinea', 'گینه', 'CAF', 72, ['#ce1126', '#fcd116', '#009460']),
  LBY: c('LBY', 'ly', 'Libya', 'لیبی', 'CAF', 67, ['#e70013', '#111111', '#239e46']),
  MAR: c('MAR', 'ma', 'Morocco', 'مراکش', 'CAF', 85, ['#c1272d', '#006233', '#c1272d']),
  MLI: c('MLI', 'ml', 'Mali', 'مالی', 'CAF', 76, ['#14b53a', '#fcd116', '#ce1126']),
  MOZ: c('MOZ', 'mz', 'Mozambique', 'موزامبیک', 'CAF', 66, ['#007168', '#fce100', '#d21034']),
  NGA: c('NGA', 'ng', 'Nigeria', 'نیجریه', 'CAF', 81, ['#008751', '#ffffff', '#008751']),
  RSA: c('RSA', 'za', 'South Africa', 'آفریقای جنوبی', 'CAF', 72, ['#007749', '#ffb81c', '#de3831']),
  SEN: c('SEN', 'sn', 'Senegal', 'سنگال', 'CAF', 83, ['#00853f', '#fdef42', '#e31b23']),
  SLE: c('SLE', 'sl', 'Sierra Leone', 'سیرالئون', 'CAF', 65, ['#1eb53a', '#ffffff', '#0072c6']),
  TAN: c('TAN', 'tz', 'Tanzania', 'تانزانیا', 'CAF', 64, ['#1eb53a', '#fcd116', '#00a3dd']),
  TUN: c('TUN', 'tn', 'Tunisia', 'تونس', 'CAF', 75, ['#e70013', '#ffffff', '#e70013']),
};

export const ALL_COUNTRY_CODES: string[] = Object.keys(COUNTRY_DEFS).sort((a, b) =>
  COUNTRY_DEFS[a].nameEn.localeCompare(COUNTRY_DEFS[b].nameEn)
);

const DUAL_NATIONALITY_MAP: Record<string, string[]> = {
  FRA: ['ALG', 'MAR', 'SEN', 'MLI', 'CIV', 'CMR', 'POR', 'ESP', 'ITA'],
  ENG: ['JAM', 'NGA', 'IRL', 'GHA', 'SCO', 'WAL', 'NIR'],
  GER: ['TUR', 'POL', 'CRO', 'BIH', 'GHA', 'NGA', 'AUT'],
  NED: ['SUR', 'MAR', 'CUW', 'IDN', 'BEL'],
  BEL: ['COD', 'MAR', 'FRA', 'NED'],
  ESP: ['ARG', 'URU', 'COL', 'MAR', 'FRA', 'BRA'],
  POR: ['BRA', 'ANG', 'CPV', 'GNB', 'FRA', 'MOZ'],
  ITA: ['ARG', 'BRA', 'URU', 'FRA'],
  SUI: ['ALB', 'KOS', 'BIH', 'TUR', 'ITA', 'FRA'],
  ALG: ['FRA'],
  MAR: ['FRA', 'NED', 'BEL', 'ESP'],
  SEN: ['FRA'],
  MLI: ['FRA'],
  CIV: ['FRA'],
  CMR: ['FRA'],
  COD: ['BEL', 'FRA'],
  TUR: ['GER', 'NED', 'AUT'],
  ARG: ['ITA', 'ESP'],
  BRA: ['POR', 'ITA', 'ESP'],
  URU: ['ESP', 'ITA'],
  SUR: ['NED'],
  JAM: ['ENG'],
  USA: ['MEX', 'COL', 'GER', 'ENG'],
  CAN: ['ENG', 'FRA', 'JAM', 'POR'],
  IRN: ['SWE', 'GER', 'ENG'],
};

function hashText(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function getCountryInfo(code: string | undefined): CountryDef {
  const clean = (code ?? 'ENG').toUpperCase();
  if (COUNTRY_DEFS[clean]) return COUNTRY_DEFS[clean];
  return {
    code: clean,
    iso2: clean.slice(0, 2).toLowerCase(),
    emoji: '🏳️',
    nameEn: clean,
    nameFa: clean,
    confederation: 'UEFA',
    strength: 70,
    colors: ['#f97316', '#171717', '#ffffff'],
  };
}

export function getCountryName(code: string | undefined, lang: AppLanguage): string {
  const info = getCountryInfo(code);
  return lang === 'fa' ? info.nameFa : info.nameEn;
}

export function getFlagEmoji(code: string | undefined): string {
  return getCountryInfo(code).emoji;
}

export function getDualNationalityDisplay(
  player: Pick<Player, 'nationality' | 'secondaryNationality' | 'countryOfBirth' | 'representedNation'>,
  lang: AppLanguage
): string {
  const primary = player.representedNation || player.nationality;
  const primaryInfo = getCountryInfo(primary);
  const sec = player.secondaryNationality;
  if (!sec || sec === primary) {
    return `${primaryInfo.emoji} ${lang === 'fa' ? primaryInfo.nameFa : primaryInfo.nameEn}`;
  }
  const secInfo = getCountryInfo(sec);
  return `${primaryInfo.emoji} ${lang === 'fa' ? primaryInfo.nameFa : primaryInfo.nameEn} / ${secInfo.emoji} ${lang === 'fa' ? secInfo.nameFa : secInfo.nameEn}`;
}

export function ensurePlayerNationalityProfile(player: Player): Player {
  const hasCaps = typeof player.nationalTeamCaps === 'number';
  const hasGoals = typeof player.nationalTeamGoals === 'number';
  const hasHonors = Array.isArray(player.nationalTeamHonors);
  if (player.countryOfBirth && player.representedNation && hasCaps && hasGoals && hasHonors) {
    return player;
  }

  const h = hashText(`${player.id}:${player.name}:${player.nationality}`);
  const nat = (player.nationality || 'ENG').toUpperCase();
  const secondaryPool = DUAL_NATIONALITY_MAP[nat];
  let secondary = player.secondaryNationality;
  if (!secondary && secondaryPool && secondaryPool.length > 0 && h % 5 === 0) {
    secondary = secondaryPool[h % secondaryPool.length];
  }

  let countryOfBirth = player.countryOfBirth;
  if (!countryOfBirth) {
    if (secondary && (h >> 3) % 3 === 0) {
      countryOfBirth = secondary;
    } else {
      countryOfBirth = nat;
    }
  }

  const representedNation = player.representedNation ?? nat;
  const info = getCountryInfo(representedNation);
  const bar = info.strength >= 86 ? 80 : info.strength >= 78 ? 75 : 70;

  let caps = player.nationalTeamCaps;
  if (typeof caps !== 'number') {
    if (player.age >= 20 && player.rating >= bar - 2) {
      const yearsSenior = Math.max(1, player.age - 19);
      const ovrEdge = Math.max(0, player.rating - (bar - 4));
      caps = Math.min(135, Math.round(yearsSenior * 3.4 + ovrEdge * 2.2 + (h % 7)));
    } else if (player.age <= 20 && player.rating >= bar) {
      caps = 1 + (h % 4);
    } else {
      caps = 0;
    }
  }

  let intlGoals = player.nationalTeamGoals;
  if (typeof intlGoals !== 'number') {
    if (caps <= 0 || player.position === 'GK') {
      intlGoals = 0;
    } else if (player.position === 'FWD') {
      intlGoals = Math.max(0, Math.round(caps * (0.28 + ((h % 14) / 100))));
    } else if (player.position === 'MID') {
      intlGoals = Math.max(0, Math.round(caps * (0.12 + ((h % 8) / 100))));
    } else {
      intlGoals = Math.max(0, Math.round(caps * 0.04));
    }
  }

  let honors = player.nationalTeamHonors;
  if (!Array.isArray(honors)) {
    honors = [];
    if (caps >= 35 && player.rating >= 83 && info.strength >= 84 && h % 3 === 0) {
      honors.push(
        info.confederation === 'UEFA'
          ? 'European Championship Finalist'
          : info.confederation === 'CONMEBOL'
            ? 'Copa América Winner'
            : info.confederation === 'AFC'
              ? 'Asian Cup Winner'
              : info.confederation === 'CAF'
                ? 'AFCON Champion'
                : 'Continental Nations Winner'
      );
    }
    if (caps >= 55 && player.rating >= 86 && info.strength >= 89 && (h >> 2) % 4 === 0) {
      honors.push('World Finals Medalist');
    }
  }

  return {
    ...player,
    countryOfBirth,
    secondaryNationality: secondary && secondary !== representedNation ? secondary : undefined,
    representedNation,
    nationalTeamCaps: caps,
    nationalTeamGoals: intlGoals,
    nationalTeamHonors: honors,
    internationalCallUp: player.internationalCallUp ?? false,
  };
}

const LEAGUE_HOME_NATIONS: Record<LeagueId, string> = {
  'premier-league': 'ENG',
  'la-liga': 'ESP',
  bundesliga: 'GER',
  'ligue-1': 'FRA',
  'liga-portugal': 'POR',
  'super-lig': 'TUR',
  'persian-gulf-pro-league': 'IRN',
  mls: 'USA',
};

export function getNationalityScoutingAffinity(
  nationalityCode: string,
  region: ScoutingRegion,
  userLeagueId: LeagueId
): number {
  const info = getCountryInfo(nationalityCode);
  if (region === 'domestic') {
    return info.code === LEAGUE_HOME_NATIONS[userLeagueId] ? 1.35 : 1.0;
  }
  if (region === 'europe') return info.confederation === 'UEFA' ? 1.25 : 1.0;
  if (region === 'south-america') return info.confederation === 'CONMEBOL' ? 1.3 : 1.0;
  if (region === 'africa') return info.confederation === 'CAF' ? 1.3 : 1.0;
  return 1.1;
}

/**
 * Simulates FIFA international call-ups, caps, international goals, and tournament honors
 * at seasonal international break windows (Matchdays 5, 11, 16, and season-end).
 */
export function simulateInternationalWindow(
  clubs: Record<string, Club>,
  season: number,
  matchday: number,
  isSeasonEnd: boolean,
  rng: () => number = Math.random
): { clubs: Record<string, Club>; userCalledUpNames: string[] } {
  const isBreakWindow = isSeasonEnd || matchday === 5 || matchday === 11 || matchday === 16;
  if (!isBreakWindow) {
    return { clubs, userCalledUpNames: [] };
  }

  // Group eligible players by represented nation
  const byNation = new Map<string, { clubId: string; player: Player; score: number }[]>();
  for (const club of Object.values(clubs)) {
    for (const p of club.squad) {
      if (p.injury) continue;
      const nation = (p.representedNation ?? p.nationality ?? 'ENG').toUpperCase();
      const formBonus = p.goals * 1.1 + p.assists * 0.8 + (p.cleanSheets ?? 0) * 0.7;
      const score = p.rating + formBonus * 0.45 + (p.age <= 29 ? 1.5 : -1);
      const list = byNation.get(nation) ?? [];
      list.push({ clubId: club.id, player: p, score });
      byNation.set(nation, list);
    }
  }

  const calledIds = new Set<string>();
  const tournamentWinningNations = new Set<string>();

  for (const [nation, entries] of byNation.entries()) {
    entries.sort((a, b) => b.score - a.score);
    const info = getCountryInfo(nation);
    const minBar = info.strength >= 85 ? 77 : info.strength >= 76 ? 72 : 66;
    const capCount = Math.min(entries.length, info.strength >= 80 ? 8 : 5);
    for (let i = 0; i < capCount; i++) {
      if (entries[i].player.rating >= minBar || i < 2) {
        calledIds.add(entries[i].player.id);
      }
    }
    if (isSeasonEnd && entries.length >= 2 && info.strength >= 78 && rng() < (info.strength >= 86 ? 0.28 : 0.12)) {
      tournamentWinningNations.add(nation);
    }
  }

  const nextClubs: Record<string, Club> = {};
  const userCalledUpNames: string[] = [];

  for (const [clubId, club] of Object.entries(clubs)) {
    const nextSquad = club.squad.map((raw) => {
      const p = ensurePlayerNationalityProfile(raw);
      const called = calledIds.has(p.id);
      if (!called) {
        return p.internationalCallUp ? { ...p, internationalCallUp: false } : p;
      }

      const capsAdd = isSeasonEnd ? 2 : rng() < 0.78 ? 2 : 1;
      const goalProb =
        p.position === 'FWD' ? 0.36 : p.position === 'MID' ? 0.16 : p.position === 'DEF' ? 0.05 : 0;
      let goalsAdd = 0;
      for (let m = 0; m < capsAdd; m++) {
        if (rng() < goalProb + (p.rating - 78) * 0.01) goalsAdd++;
      }

      const nation = (p.representedNation ?? p.nationality).toUpperCase();
      const honors = [...(p.nationalTeamHonors ?? [])];
      if (isSeasonEnd && tournamentWinningNations.has(nation)) {
        const info = getCountryInfo(nation);
        const honorTitle =
          info.confederation === 'UEFA'
            ? `S${season} European Nations Winner`
            : info.confederation === 'CONMEBOL'
              ? `S${season} South American Champion`
              : info.confederation === 'AFC'
                ? `S${season} Asian Nations Winner`
                : info.confederation === 'CAF'
                  ? `S${season} African Nations Champion`
                  : `S${season} Continental Cup Winner`;
        if (!honors.includes(honorTitle)) {
          honors.unshift(honorTitle);
        }
      }

      userCalledUpNames.push(`${clubId}:${p.name}`);

      return {
        ...p,
        internationalCallUp: true,
        nationalTeamCaps: (p.nationalTeamCaps ?? 0) + capsAdd,
        nationalTeamGoals: (p.nationalTeamGoals ?? 0) + goalsAdd,
        nationalTeamHonors: honors.slice(0, 6),
        sharpness: Math.min(100, (p.sharpness ?? 75) + 4),
        morale: Math.min(100, (p.morale ?? 72) + 3),
      };
    });
    nextClubs[clubId] = { ...club, squad: nextSquad };
  }

  return { clubs: nextClubs, userCalledUpNames };
}
