import { buildInitialAbroadPlayers, calculatePlayerValue } from './data';
import { autoPickLineup } from './formations';
import { simulateFullFixture } from './matchSim';
import { ensurePlayerNationalityProfile } from './nationality';
import { ensureStockMarketState } from './stockMarketEngine';
import type {
  CareerState,
  Club,
  FormationId,
  GameNotification,
  LiveMatchState,
  Mentality,
  NationalCompetitionId,
  NationalConfederationId,
  NationalTeamDef,
  NationalTeamGroup,
  NationalTeamJobOffer,
  NationalTeamMatch,
  NationalTeamStandingsRow,
  NationalTeamState,
  NationalTeamTournamentEdition,
  Player,
  Position,
  TacticalStyle,
} from './types';

export const NATIONAL_TEAMS: NationalTeamDef[] = [
  // AFC
  { code: 'IRN', nameEn: 'Iran', nameFa: 'ایران (تیم ملی)', confederation: 'AFC', primaryColor: '#16A34A', secondaryColor: '#DC2626', baseStrength: 81, worldRanking: 18, expectationEn: 'Reach Asian Cup Final & Qualify for World Cup', expectationFa: 'صعود به فینال جام ملت‌های آسیا و جام جهانی', baseSalaryWeekly: 38_000 },
  { code: 'JPN', nameEn: 'Japan', nameFa: 'ژاپن', confederation: 'AFC', primaryColor: '#1D4ED8', secondaryColor: '#FFFFFF', baseStrength: 83, worldRanking: 15, expectationEn: 'Win Asian Cup & Reach World Cup Knockouts', expectationFa: 'قهرمانی آسیا و صعود از گروه جام جهانی', baseSalaryWeekly: 45_000 },
  { code: 'KOR', nameEn: 'South Korea', nameFa: 'کره جنوبی', confederation: 'AFC', primaryColor: '#E11D48', secondaryColor: '#1E293B', baseStrength: 82, worldRanking: 22, expectationEn: 'Win Asian Cup & World Cup Round of 16', expectationFa: 'قهرمانی آسیا و صعود در جام جهانی', baseSalaryWeekly: 42_000 },
  { code: 'AUS', nameEn: 'Australia', nameFa: 'استرالیا', confederation: 'AFC', primaryColor: '#EAB308', secondaryColor: '#15803D', baseStrength: 78, worldRanking: 26, expectationEn: 'Asian Cup Semi-Finals & World Cup Qualification', expectationFa: 'نیمه‌نهایی آسیا و صعود به جام جهانی', baseSalaryWeekly: 32_000 },
  { code: 'KSA', nameEn: 'Saudi Arabia', nameFa: 'عربستان سعودی', confederation: 'AFC', primaryColor: '#15803D', secondaryColor: '#FFFFFF', baseStrength: 76, worldRanking: 56, expectationEn: 'Asian Cup Semi-Finals', expectationFa: 'نیمه‌نهایی جام ملت‌های آسیا', baseSalaryWeekly: 55_000 },
  { code: 'UZB', nameEn: 'Uzbekistan', nameFa: 'ازبکستان', confederation: 'AFC', primaryColor: '#0284C7', secondaryColor: '#FFFFFF', baseStrength: 75, worldRanking: 58, expectationEn: 'World Cup Qualification Push', expectationFa: 'تلاش برای صعود تاریخی به جام جهانی', baseSalaryWeekly: 26_000 },
  { code: 'QAT', nameEn: 'Qatar', nameFa: 'قطر', confederation: 'AFC', primaryColor: '#881337', secondaryColor: '#FFFFFF', baseStrength: 75, worldRanking: 48, expectationEn: 'Defend Asian Contender Status', expectationFa: 'حفظ جایگاه مدعی آسیا', baseSalaryWeekly: 46_000 },
  { code: 'IRQ', nameEn: 'Iraq', nameFa: 'عراق', confederation: 'AFC', primaryColor: '#16A34A', secondaryColor: '#FFFFFF', baseStrength: 74, worldRanking: 55, expectationEn: 'Asian Cup Quarter-Finals', expectationFa: 'یک‌چهارم نهایی جام ملت‌ها', baseSalaryWeekly: 24_000 },

  // UEFA
  { code: 'FRA', nameEn: 'France', nameFa: 'فرانسه', confederation: 'UEFA', primaryColor: '#1D4ED8', secondaryColor: '#EF4444', baseStrength: 91, worldRanking: 2, expectationEn: 'Win Major International Trophy', expectationFa: 'قهرمانی در جام جهانی یا یورو', baseSalaryWeekly: 92_000 },
  { code: 'ESP', nameEn: 'Spain', nameFa: 'اسپانیا', confederation: 'UEFA', primaryColor: '#DC2626', secondaryColor: '#FACC15', baseStrength: 90, worldRanking: 3, expectationEn: 'Win UEFA EURO & World Cup Contender', expectationFa: 'قهرمانی یورو و مدعی جام جهانی', baseSalaryWeekly: 88_000 },
  { code: 'ENG', nameEn: 'England', nameFa: 'انگلستان', confederation: 'UEFA', primaryColor: '#F8FAFC', secondaryColor: '#1E3A8A', baseStrength: 89, worldRanking: 4, expectationEn: 'Reach Major Tournament Final', expectationFa: 'صعود به فینال تورنمنت بزرگ', baseSalaryWeekly: 95_000 },
  { code: 'GER', nameEn: 'Germany', nameFa: 'آلمان', confederation: 'UEFA', primaryColor: '#18181B', secondaryColor: '#FACC15', baseStrength: 89, worldRanking: 10, expectationEn: 'Semi-Finals Minimum', expectationFa: 'حداقل صعود به نیمه‌نهایی', baseSalaryWeekly: 85_000 },
  { code: 'POR', nameEn: 'Portugal', nameFa: 'پرتغال', confederation: 'UEFA', primaryColor: '#B91C1C', secondaryColor: '#15803D', baseStrength: 88, worldRanking: 6, expectationEn: 'EURO & World Cup Semi-Finals', expectationFa: 'صعود به نیمه‌نهایی یورو و جام جهانی', baseSalaryWeekly: 76_000 },
  { code: 'NED', nameEn: 'Netherlands', nameFa: 'هلند', confederation: 'UEFA', primaryColor: '#F97316', secondaryColor: '#1E293B', baseStrength: 87, worldRanking: 7, expectationEn: 'Reach Quarter-Finals+', expectationFa: 'صعود به جمع ۸ تیم برتر', baseSalaryWeekly: 68_000 },
  { code: 'ITA', nameEn: 'Italy', nameFa: 'ایتالیا', confederation: 'UEFA', primaryColor: '#2563EB', secondaryColor: '#FFFFFF', baseStrength: 86, worldRanking: 9, expectationEn: 'EURO Final Four & World Cup Knockouts', expectationFa: 'نیمه‌نهایی یورو و مراحل حذفی جام جهانی', baseSalaryWeekly: 72_000 },
  { code: 'BEL', nameEn: 'Belgium', nameFa: 'بلژیک', confederation: 'UEFA', primaryColor: '#DC2626', secondaryColor: '#FACC15', baseStrength: 84, worldRanking: 8, expectationEn: 'Reach Knockout Rounds', expectationFa: 'صعود به مراحل حذفی', baseSalaryWeekly: 62_000 },
  { code: 'CRO', nameEn: 'Croatia', nameFa: 'کرواسی', confederation: 'UEFA', primaryColor: '#EF4444', secondaryColor: '#FFFFFF', baseStrength: 83, worldRanking: 13, expectationEn: 'Qualify & Deep Knockout Run', expectationFa: 'صعود و درخشش در مراحل حذفی', baseSalaryWeekly: 52_000 },
  { code: 'TUR', nameEn: 'Turkey', nameFa: 'ترکیه', confederation: 'UEFA', primaryColor: '#E11D48', secondaryColor: '#FFFFFF', baseStrength: 81, worldRanking: 27, expectationEn: 'EURO Quarter-Finals & World Cup Push', expectationFa: 'یک‌چهارم نهایی یورو و صعود به جام جهانی', baseSalaryWeekly: 48_000 },
  { code: 'NOR', nameEn: 'Norway', nameFa: 'نروژ', confederation: 'UEFA', primaryColor: '#DC2626', secondaryColor: '#1D4ED8', baseStrength: 80, worldRanking: 38, expectationEn: 'Qualify for Major Finals', expectationFa: 'صعود به تورنمنت‌های بزرگ', baseSalaryWeekly: 40_000 },
  { code: 'SUI', nameEn: 'Switzerland', nameFa: 'سوئیس', confederation: 'UEFA', primaryColor: '#DC2626', secondaryColor: '#FFFFFF', baseStrength: 80, worldRanking: 20, expectationEn: 'Knockout Qualification', expectationFa: 'صعود از مرحله گروهی', baseSalaryWeekly: 44_000 },

  // CONMEBOL
  { code: 'ARG', nameEn: 'Argentina', nameFa: 'آرژانتین', confederation: 'CONMEBOL', primaryColor: '#38BDF8', secondaryColor: '#FFFFFF', baseStrength: 92, worldRanking: 1, expectationEn: 'Defend World & Continental Crowns', expectationFa: 'دفاع از قهرمانی جهان و کوپا آمریکا', baseSalaryWeekly: 90_000 },
  { code: 'BRA', nameEn: 'Brazil', nameFa: 'برزیل', confederation: 'CONMEBOL', primaryColor: '#FACC15', secondaryColor: '#15803D', baseStrength: 90, worldRanking: 5, expectationEn: 'Win Copa América & World Cup', expectationFa: 'قهرمانی در کوپا آمریکا و جام جهانی', baseSalaryWeekly: 88_000 },
  { code: 'URU', nameEn: 'Uruguay', nameFa: 'اروگوئه', confederation: 'CONMEBOL', primaryColor: '#0EA5E9', secondaryColor: '#111827', baseStrength: 85, worldRanking: 11, expectationEn: 'Copa América Semi-Finals', expectationFa: 'نیمه‌نهایی کوپا آمریکا', baseSalaryWeekly: 56_000 },
  { code: 'COL', nameEn: 'Colombia', nameFa: 'کلمبیا', confederation: 'CONMEBOL', primaryColor: '#EAB308', secondaryColor: '#1D4ED8', baseStrength: 83, worldRanking: 12, expectationEn: 'Copa América Contender', expectationFa: 'مدعی قهرمانی کوپا آمریکا', baseSalaryWeekly: 50_000 },
  { code: 'ECU', nameEn: 'Ecuador', nameFa: 'اکوادور', confederation: 'CONMEBOL', primaryColor: '#FACC15', secondaryColor: '#1E3A8A', baseStrength: 79, worldRanking: 24, expectationEn: 'World Cup Qualification', expectationFa: 'صعود به جام جهانی', baseSalaryWeekly: 36_000 },

  // CONCACAF
  { code: 'USA', nameEn: 'United States', nameFa: 'ایالات متحده (USA)', confederation: 'CONCACAF', primaryColor: '#1D4ED8', secondaryColor: '#DC2626', baseStrength: 81, worldRanking: 16, expectationEn: 'Win Gold Cup & World Cup Quarter-Finals', expectationFa: 'قهرمانی گلد کاپ و صعود به مراحل بالای جام جهانی', baseSalaryWeekly: 54_000 },
  { code: 'MEX', nameEn: 'Mexico', nameFa: 'مکزیک', confederation: 'CONCACAF', primaryColor: '#15803D', secondaryColor: '#DC2626', baseStrength: 79, worldRanking: 19, expectationEn: 'Win CONCACAF Gold Cup', expectationFa: 'قهرمانی در گلد کاپ کونکاکاف', baseSalaryWeekly: 52_000 },
  { code: 'CAN', nameEn: 'Canada', nameFa: 'کانادا', confederation: 'CONCACAF', primaryColor: '#DC2626', secondaryColor: '#FFFFFF', baseStrength: 78, worldRanking: 31, expectationEn: 'Gold Cup Final & World Cup Knockouts', expectationFa: 'فینال گلد کاپ و صعود از گروه جام جهانی', baseSalaryWeekly: 40_000 },
  { code: 'CRC', nameEn: 'Costa Rica', nameFa: 'کاستاریکا', confederation: 'CONCACAF', primaryColor: '#B91C1C', secondaryColor: '#1E3A8A', baseStrength: 73, worldRanking: 52, expectationEn: 'Gold Cup Semi-Finals', expectationFa: 'نیمه‌نهایی گلد کاپ', baseSalaryWeekly: 24_000 },

  // CAF
  { code: 'MAR', nameEn: 'Morocco', nameFa: 'مراکش', confederation: 'CAF', primaryColor: '#B91C1C', secondaryColor: '#15803D', baseStrength: 85, worldRanking: 14, expectationEn: 'Win AFCON & World Cup Semi-Finals', expectationFa: 'قهرمانی جام ملت‌های آفریقا', baseSalaryWeekly: 58_000 },
  { code: 'SEN', nameEn: 'Senegal', nameFa: 'سنگال', confederation: 'CAF', primaryColor: '#16A34A', secondaryColor: '#FACC15', baseStrength: 83, worldRanking: 17, expectationEn: 'Win AFCON Title', expectationFa: 'قهرمانی جام ملت‌های آفریقا', baseSalaryWeekly: 48_000 },
  { code: 'NGA', nameEn: 'Nigeria', nameFa: 'نیجریه', confederation: 'CAF', primaryColor: '#15803D', secondaryColor: '#FFFFFF', baseStrength: 81, worldRanking: 44, expectationEn: 'AFCON Finalist', expectationFa: 'فینال جام ملت‌های آفریقا', baseSalaryWeekly: 44_000 },
  { code: 'EGY', nameEn: 'Egypt', nameFa: 'مصر', confederation: 'CAF', primaryColor: '#DC2626', secondaryColor: '#111827', baseStrength: 80, worldRanking: 33, expectationEn: 'AFCON Contender', expectationFa: 'مدعی جام ملت‌های آفریقا', baseSalaryWeekly: 45_000 },
  { code: 'CIV', nameEn: 'Ivory Coast', nameFa: 'ساحل عاج', confederation: 'CAF', primaryColor: '#F97316', secondaryColor: '#16A34A', baseStrength: 81, worldRanking: 41, expectationEn: 'Defend AFCON Crown', expectationFa: 'دفاع از قهرمانی آفریقا', baseSalaryWeekly: 44_000 },
  { code: 'ALG', nameEn: 'Algeria', nameFa: 'الجزایر', confederation: 'CAF', primaryColor: '#16A34A', secondaryColor: '#FFFFFF', baseStrength: 79, worldRanking: 36, expectationEn: 'AFCON Semi-Finals', expectationFa: 'نیمه‌نهایی جام ملت‌های آفریقا', baseSalaryWeekly: 42_000 },

  // OFC
  { code: 'NZL', nameEn: 'New Zealand', nameFa: 'نیوزیلند', confederation: 'OFC', primaryColor: '#111827', secondaryColor: '#FFFFFF', baseStrength: 72, worldRanking: 86, expectationEn: 'Dominate OFC & Qualify for World Cup', expectationFa: 'قهرمانی اقیانوسیه و صعود به جام جهانی', baseSalaryWeekly: 22_000 },
];

export function getNationalTeamDef(code: string): NationalTeamDef {
  return (
    NATIONAL_TEAMS.find((t) => t.code === code) ?? {
      code,
      nameEn: code,
      nameFa: code,
      confederation: 'UEFA',
      primaryColor: '#334155',
      secondaryColor: '#FFFFFF',
      baseStrength: 74,
      worldRanking: 50,
      expectationEn: 'Competitive Showing',
      expectationFa: 'عملکرد رقابتی',
      baseSalaryWeekly: 30_000,
    }
  );
}

const SYNTHETIC_NT_CACHE = new Map<string, Player[]>();

function hashNt(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

const NT_NAME_POOLS: Record<string, { first: string[]; last: string[] }> = {
  IRN: {
    first: ['Hossein', 'Amir', 'Alireza', 'Mehdi', 'Reza', 'Mohammad', 'Saeid', 'Omid', 'Morteza', 'Pouria'],
    last: ['Hosseini', 'Mohammadi', 'Karimi', 'Rezaei', 'Ahmadi', 'Jafari', 'Nouri', 'Azizi', 'Gholami', 'Moradi'],
  },
  USA: {
    first: ['Christian', 'Weston', 'Tyler', 'Gio', 'Folarin', 'Antonee', 'Yunus', 'Chris', 'Brenden', 'Tim'],
    last: ['Pulisic', 'McKennie', 'Adams', 'Reyna', 'Balogun', 'Robinson', 'Musah', 'Richards', 'Aaronson', 'Weah'],
  },
  DEFAULT: {
    first: ['Alex', 'Lucas', 'Daniel', 'Marco', 'Jonas', 'Sam', 'David', 'Liam', 'Victor', 'Noah'],
    last: ['Silva', 'Miller', 'Costa', 'Weber', 'Santos', 'Meyer', 'Rossi', 'Larsen', 'Kovacs', 'Berg'],
  },
};

export interface EligibleNationalPlayerEntry {
  player: Player;
  clubName: string;
  clubId?: string;
}

export function getEligiblePlayersForNation(
  state: CareerState,
  nationCode: string
): EligibleNationalPlayerEntry[] {
  const code = nationCode.toUpperCase();
  const entries: EligibleNationalPlayerEntry[] = [];
  const seenIds = new Set<string>();

  for (const club of Object.values(state.clubs)) {
    for (const p of club.squad) {
      const nat = (p.nationality || '').toUpperCase();
      const rep = (p.representedNation || '').toUpperCase();
      const sec = (p.secondaryNationality || '').toUpperCase();
      if (nat === code || rep === code || sec === code) {
        seenIds.add(p.id);
        entries.push({ player: p, clubName: club.name, clubId: club.id });
      }
    }
  }

  const abroad = state.abroadPlayers ?? buildInitialAbroadPlayers();
  for (const p of abroad) {
    if (seenIds.has(p.id)) continue;
    const nat = (p.nationality || '').toUpperCase();
    const rep = (p.representedNation || '').toUpperCase();
    if (nat === code || rep === code) {
      seenIds.add(p.id);
      entries.push({ player: p, clubName: 'Abroad Club' });
    }
  }

  // Ensure every nation always has at least 26 eligible players covering all positions
  if (entries.length < 26) {
    const def = getNationalTeamDef(code);
    let synth = SYNTHETIC_NT_CACHE.get(code);
    if (!synth) {
      const pool = NT_NAME_POOLS[code] ?? NT_NAME_POOLS.DEFAULT;
      const posOrder: Position[] = [
        'GK', 'GK', 'GK',
        'DEF', 'DEF', 'DEF', 'DEF', 'DEF', 'DEF', 'DEF', 'DEF',
        'MID', 'MID', 'MID', 'MID', 'MID', 'MID', 'MID', 'MID',
        'FWD', 'FWD', 'FWD', 'FWD', 'FWD', 'FWD', 'FWD',
      ];
      synth = posOrder.map((pos, idx) => {
        const seed = hashNt(`${code}-nt-${idx}`);
        const first = pool.first[(seed + idx) % pool.first.length];
        const last = pool.last[(seed + idx * 3) % pool.last.length];
        const rating = Math.max(66, Math.min(89, def.baseStrength - 3 + (seed % 7) - (idx > 14 ? 4 : 0)));
        const age = 20 + (seed % 12);
        return ensurePlayerNationalityProfile({
          id: `nt-${code}-p${idx}`,
          name: `${first} ${last}`,
          position: pos,
          role: pos,
          age,
          rating,
          value: calculatePlayerValue(rating, age),
          wage: Math.max(12_000, (rating - 60) * 3_200),
          goals: 0,
          assists: 0,
          appearances: 0,
          yellowCards: 0,
          nationality: code,
          representedNation: code,
          countryOfBirth: code,
          monthsAtClub: 24,
          shirtNumber: idx + 1,
        });
      });
      SYNTHETIC_NT_CACHE.set(code, synth);
    }

    for (const sp of synth) {
      if (entries.length >= 28) break;
      if (!seenIds.has(sp.id)) {
        seenIds.add(sp.id);
        entries.push({ player: sp, clubName: `${def.nameEn} Pool` });
      }
    }
  }

  entries.sort((a, b) => b.player.rating - a.player.rating);
  return entries;
}

export function autoSelectNationalSquadIds(
  state: CareerState,
  nationCode: string,
  formation: FormationId = '4-3-3'
): string[] {
  const pool = getEligiblePlayersForNation(state, nationCode)
    .map((e) => e.player)
    .sort((a, b) => {
      const aInj = a.injury ? 1 : 0;
      const bInj = b.injury ? 1 : 0;
      if (aInj !== bInj) return aInj - bInj;
      return b.rating - a.rating;
    });
  // Guarantee at least 3 GKs, 8 DEFs, 7 MIDs, 5 FWDs if available
  const gks = pool.filter((p) => p.position === 'GK').slice(0, 3);
  const defs = pool.filter((p) => p.position === 'DEF').slice(0, 8);
  const mids = pool.filter((p) => p.position === 'MID').slice(0, 7);
  const fwds = pool.filter((p) => p.position === 'FWD').slice(0, 5);
  const combined = [...gks, ...defs, ...mids, ...fwds];
  const used = new Set(combined.map((p) => p.id));
  for (const p of pool) {
    if (combined.length >= 23) break;
    if (!used.has(p.id)) {
      used.add(p.id);
      combined.push(p);
    }
  }
  const ordered = autoPickLineup(combined.slice(0, 23), formation);
  return ordered.map((p) => p.id);
}

// ─── Initial State & Job Offer Generation ──────────────────────────────────────

export function createInitialNationalTeamState(): NationalTeamState {
  return {
    activeNationCode: undefined,
    contractWeeklySalary: 0,
    contractYearsRemaining: 0,
    squadPlayerIds: [],
    formation: '4-3-3',
    mentality: 'balanced',
    tacticalStyle: 'possession',
    campMoraleBonus: 0,
    campSharpnessBonus: 0,
    lastCampMatchday: 0,
    jobOffers: [],
    activeTournaments: [],
    friendlies: [],
    history: [],
    stats: {
      matchesManaged: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      trophies: 0,
    },
  };
}

export function generateNationalTeamJobOffers(
  state: CareerState,
  rng: () => number = Math.random
): { state: CareerState; newOffers: NationalTeamJobOffer[] } {
  const nt = state.nationalTeam ?? createInitialNationalTeamState();
  const rep = state.manager?.reputation ?? 60;
  const trophies = state.trophiesWon ?? 0;
  const mgrNat = (state.manager?.nationality ?? 'IRN').toUpperCase();

  // Filter nations manager qualifies for by reputation & trophies
  const activeOfferCodes = new Set(
    nt.jobOffers
      .filter((o) => o.status === 'pending' || o.status === 'negotiated')
      .map((o) => o.nationCode)
  );

  const candidates = NATIONAL_TEAMS.filter((t) => {
    if (t.code === nt.activeNationCode || activeOfferCodes.has(t.code)) return false;
    const natBonus = t.code === mgrNat ? 14 : 0;
    const effectiveRep = rep + trophies * 5 + natBonus;
    if (t.baseStrength >= 88) return effectiveRep >= 74;
    if (t.baseStrength >= 83) return effectiveRep >= 64;
    return effectiveRep >= 45;
  });

  // Always offer 2–3 appealing nations including manager's nationality/PGPL/MLS stars early on
  const prioritized = [...candidates].sort((a, b) => {
    const aHome = a.code === mgrNat ? 1 : 0;
    const bHome = b.code === mgrNat ? 1 : 0;
    if (aHome !== bHome) return bHome - aHome;
    const aSpecial = a.code === 'IRN' || a.code === 'USA' ? 1 : 0;
    const bSpecial = b.code === 'IRN' || b.code === 'USA' ? 1 : 0;
    if (aSpecial !== bSpecial) return bSpecial - aSpecial;
    return Math.abs(b.baseStrength - rep) - Math.abs(a.baseStrength - rep) + (rng() - 0.5) * 8;
  });

  const maxToAdd = Math.max(0, 4 - activeOfferCodes.size);
  const picks = prioritized.slice(0, Math.min(3, maxToAdd));
  const md = Math.min(18, state.matchday);

  const newOffers: NationalTeamJobOffer[] = picks.map((team, idx) => ({
    id: `nt-offer-${team.code}-s${state.season}-m${md}-${idx}`,
    nationCode: team.code,
    nationNameEn: team.nameEn,
    nationNameFa: team.nameFa,
    confederation: team.confederation,
    worldRanking: team.worldRanking,
    teamStrength: team.baseStrength,
    proposedWeeklySalary: team.baseSalaryWeekly,
    contractYears: 2,
    expectationEn: team.expectationEn,
    expectationFa: team.expectationFa,
    reasonEn:
      team.code === mgrNat
        ? `Football Federation wants homegrown leader for ${team.nameEn} National Team.`
        : trophies > 0
          ? `Your trophy pedigree and tactical rating attracted ${team.nameEn} Federation.`
          : `${team.nameEn} FA seeks an ambitious head coach for the international cycle.`,
    reasonFa:
      team.code === mgrNat
        ? `فدراسیون ${team.nameFa} خواهان هدایت تیم ملی توسط مربی هم‌وطن است.`
        : `افتخارات و امتیاز تاکتیکی شما توجه فدراسیون ${team.nameFa} را جلب کرده است.`,
    status: 'pending',
    createdSeason: state.season,
    createdMatchday: md,
  }));

  const notifications: GameNotification[] = newOffers.map((o) => ({
    id: `notif-${o.id}`,
    category: 'national-team',
    title: `National Team Offer: ${o.nationNameEn}`,
    titleFa: `پیشنهاد سرمربی‌گری تیم ملی ${o.nationNameFa}`,
    body: `${o.nationNameEn} FA offered you a ${o.contractYears}-year international contract (€${(o.proposedWeeklySalary / 1_000).toFixed(0)}K/wk).`,
    bodyFa: `فدراسیون ${o.nationNameFa} پیشنهاد قرارداد ${o.contractYears} ساله با حقوق هفتگی ${(o.proposedWeeklySalary / 1_000).toFixed(0)} هزار یورو ارائه داد.`,
    season: state.season,
    matchday: md,
    read: false,
    actionTab: 'national-team',
    relatedId: o.id,
  }));

  return {
    newOffers,
    state: {
      ...state,
      notifications: [...notifications, ...(state.notifications ?? [])].slice(0, 50),
      nationalTeam: {
        ...nt,
        jobOffers: [...newOffers, ...nt.jobOffers].slice(0, 16),
      },
    },
  };
}

export function negotiateNationalTeamOffer(
  state: CareerState,
  offerId: string,
  requestedWeeklySalary: number,
  requestedContractYears?: number
): { state: CareerState; offer?: NationalTeamJobOffer; error?: string } {
  const nt = state.nationalTeam ?? createInitialNationalTeamState();
  const existing = nt.jobOffers.find((o) => o.id === offerId);
  if (!existing) return { state, error: 'Offer not found.' };
  const maxWilling = Math.round(existing.proposedWeeklySalary * 1.28);
  const agreed = Math.min(maxWilling, Math.max(existing.proposedWeeklySalary, Math.round(requestedWeeklySalary)));
  const agreedYears =
    typeof requestedContractYears === 'number'
      ? Math.max(1, Math.min(4, Math.round(requestedContractYears)))
      : existing.contractYears;
  const updated: NationalTeamJobOffer = {
    ...existing,
    proposedWeeklySalary: agreed,
    contractYears: agreedYears,
    status: 'negotiated',
  };
  return {
    offer: updated,
    state: {
      ...state,
      nationalTeam: {
        ...nt,
        jobOffers: nt.jobOffers.map((o) => (o.id === offerId ? updated : o)),
      },
    },
  };
}

export function rejectNationalTeamOffer(state: CareerState, offerId: string): CareerState {
  const nt = state.nationalTeam ?? createInitialNationalTeamState();
  return {
    ...state,
    nationalTeam: {
      ...nt,
      jobOffers: nt.jobOffers.map((o) => (o.id === offerId ? { ...o, status: 'rejected' } : o)),
    },
  };
}

export function resignNationalTeam(state: CareerState): CareerState {
  const nt = state.nationalTeam ?? createInitialNationalTeamState();
  if (!nt.activeNationCode) return state;
  return {
    ...state,
    nationalTeam: {
      ...nt,
      activeNationCode: undefined,
      contractWeeklySalary: 0,
      contractYearsRemaining: 0,
      squadPlayerIds: [],
      campMoraleBonus: 0,
      campSharpnessBonus: 0,
    },
  };
}

// ─── Tournaments & Group Stage / Knockout Generation ───────────────────────────

function getContinentalCompetitionMeta(conf: NationalConfederationId): {
  id: NationalCompetitionId;
  nameEn: string;
  nameFa: string;
} {
  switch (conf) {
    case 'AFC':
      return { id: 'asian-cup', nameEn: 'AFC Asian Cup', nameFa: 'جام ملت‌های آسیا (AFC Asian Cup)' };
    case 'UEFA':
      return { id: 'euro', nameEn: 'UEFA EURO Championship', nameFa: 'جام ملت‌های اروپا (UEFA EURO)' };
    case 'CONMEBOL':
      return { id: 'copa-america', nameEn: 'Copa América', nameFa: 'کوپا آمریکا' };
    case 'CAF':
      return { id: 'afcon', nameEn: 'Africa Cup of Nations', nameFa: 'جام ملت‌های آفریقا (AFCON)' };
    case 'CONCACAF':
      return { id: 'gold-cup', nameEn: 'CONCACAF Gold Cup', nameFa: 'گلد کاپ کونکاکاف' };
    case 'OFC':
      return { id: 'ofc-nations', nameEn: 'OFC Nations Cup', nameFa: 'جام ملت‌های اقیانوسیه' };
  }
}

function buildNationalGroupTable(
  codes: string[],
  matches: NationalTeamMatch[],
  groupId: 'A' | 'B' | 'C' | 'D'
): NationalTeamStandingsRow[] {
  const map = new Map<string, NationalTeamStandingsRow>();
  for (const code of codes) {
    const def = getNationalTeamDef(code);
    map.set(code, {
      rank: 0,
      code,
      nameEn: def.nameEn,
      nameFa: def.nameFa,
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
    if (!m.played || m.groupId !== groupId || m.stage !== 'group-stage') continue;
    const h = map.get(m.homeCode);
    const a = map.get(m.awayCode);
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

  const rows = Array.from(map.values())
    .map((r) => ({ ...r, gd: r.gf - r.ga }))
    .sort((a, b) => b.points - a.points || b.gd - a.gd || b.gf - a.gf);
  return rows.map((r, idx) => ({ ...r, rank: idx + 1, qualified: idx < 2 }));
}

export function buildNationalTournamentEdition(
  nationCode: string,
  season: number,
  mode: 'continental' | 'world-cup' | 'qualifiers' | 'nations-league' | 'euro-qualifiers' | 'afc-qualifiers'
): NationalTeamTournamentEdition {
  const userNation = getNationalTeamDef(nationCode);
  let participants: string[] = [];
  let compId: NationalCompetitionId = 'world-cup';
  let nameEn = 'FIFA World Cup';
  let nameFa = 'جام جهانی فوتبال (FIFA World Cup)';
  let conf: NationalConfederationId | 'FIFA' = 'FIFA';

  const pickSameConfParticipants = (targetConf: NationalConfederationId) => {
    const sameConf = NATIONAL_TEAMS.filter((t) => t.confederation === targetConf).map((t) => t.code);
    const others = NATIONAL_TEAMS.filter((t) => t.confederation !== targetConf).map((t) => t.code);
    const set = new Set<string>([nationCode, ...sameConf]);
    for (const c of others) {
      if (set.size >= 8) break;
      set.add(c);
    }
    return Array.from(set).slice(0, 8);
  };

  if (mode === 'continental') {
    const meta = getContinentalCompetitionMeta(userNation.confederation);
    compId = meta.id;
    nameEn = meta.nameEn;
    nameFa = meta.nameFa;
    conf = userNation.confederation;
    participants = pickSameConfParticipants(userNation.confederation);
  } else if (mode === 'nations-league') {
    compId = 'nations-league';
    nameEn = 'UEFA Nations League';
    nameFa = 'لیگ ملت‌های اروپا (Nations League)';
    conf = 'UEFA';
    participants = pickSameConfParticipants('UEFA');
  } else if (mode === 'euro-qualifiers') {
    compId = 'euro-qualifiers';
    nameEn = 'UEFA EURO Qualifiers';
    nameFa = 'مقدماتی جام ملت‌های اروپا (UEFA)';
    conf = 'UEFA';
    participants = pickSameConfParticipants('UEFA');
  } else if (mode === 'afc-qualifiers') {
    compId = 'afc-qualifiers';
    nameEn = 'AFC Asian Qualifiers';
    nameFa = 'مقدماتی جام ملت‌های آسیا و جام جهانی (AFC)';
    conf = 'AFC';
    participants = pickSameConfParticipants('AFC');
  } else if (mode === 'qualifiers') {
    compId = 'world-cup-qualifiers';
    nameEn = `${userNation.confederation} World Cup Qualifiers`;
    nameFa = `مقدماتی جام جهانی (${userNation.confederation})`;
    conf = userNation.confederation;
    participants = pickSameConfParticipants(userNation.confederation);
  } else {
    // FIFA World Cup: 8 elite/diverse nations across 2 groups A & B (clean playable 3-round group + SF + Final!)
    const baseWC = ['ARG', 'FRA', 'ESP', 'ENG', 'BRA', 'GER', 'JPN', 'USA', 'IRN', 'MAR', 'POR', 'NED'];
    const set = new Set<string>([nationCode, ...baseWC]);
    participants = Array.from(set).slice(0, 8);
  }

  const groupACodes = participants.slice(0, 4);
  const groupBCodes = participants.slice(4, 8);
  const roundMatchdays = [3, 7, 11];
  const matches: NationalTeamMatch[] = [];

  const addGroupMatches = (groupId: 'A' | 'B', codes: string[]) => {
    if (codes.length < 4) return;
    const pairings: Array<[number, number, number]> = [
      [0, 1, 1],
      [2, 3, 1],
      [0, 2, 2],
      [1, 3, 2],
      [0, 3, 3],
      [1, 2, 3],
    ];
    pairings.forEach(([hIdx, aIdx, r], idx) => {
      matches.push({
        id: `nt-${compId}-s${season}-${groupId}-r${r}-${idx}`,
        competitionId: compId,
        competitionNameEn: nameEn,
        competitionNameFa: nameFa,
        stage: 'group-stage',
        roundNumber: r,
        scheduledMatchday: roundMatchdays[r - 1] ?? 11,
        groupId,
        homeCode: codes[hIdx],
        awayCode: codes[aIdx],
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        scorers: [],
      });
    });
  };

  addGroupMatches('A', groupACodes);
  addGroupMatches('B', groupBCodes);

  const groups: NationalTeamGroup[] = [
    { groupId: 'A', standings: buildNationalGroupTable(groupACodes, matches, 'A') },
    { groupId: 'B', standings: buildNationalGroupTable(groupBCodes, matches, 'B') },
  ];

  return {
    id: `nt-ed-${compId}-s${season}-${nationCode}`,
    competitionId: compId,
    nameEn,
    nameFa,
    season,
    confederation: conf,
    phase: 'group-stage',
    participants,
    groups,
    matches,
    userParticipating: participants.includes(nationCode),
  };
}

export function buildSeasonalNationalTournaments(
  nationCode: string,
  season: number
): NationalTeamTournamentEdition[] {
  const def = getNationalTeamDef(nationCode);
  if (season % 2 === 0) {
    const wc = buildNationalTournamentEdition(nationCode, season, 'world-cup');
    const secondary =
      def.confederation === 'UEFA'
        ? buildNationalTournamentEdition(nationCode, season, 'nations-league')
        : buildNationalTournamentEdition(nationCode, season, 'qualifiers');
    return [wc, secondary];
  }

  const continental = buildNationalTournamentEdition(nationCode, season, 'continental');
  const qualMode =
    def.confederation === 'UEFA'
      ? 'euro-qualifiers'
      : def.confederation === 'AFC'
        ? 'afc-qualifiers'
        : 'qualifiers';
  const qualTournament = buildNationalTournamentEdition(nationCode, season, qualMode);
  return [continental, qualTournament];
}

export function acceptNationalTeamOffer(
  state: CareerState,
  offerId: string
): { state: CareerState; error?: string } {
  const nt = state.nationalTeam ?? createInitialNationalTeamState();
  const offer = nt.jobOffers.find((o) => o.id === offerId);
  if (!offer) return { state, error: 'Offer not found.' };

  const squadIds = autoSelectNationalSquadIds(state, offer.nationCode, nt.formation);
  const activeTournaments = buildSeasonalNationalTournaments(offer.nationCode, state.season);

  const notif: GameNotification = {
    id: `notif-nt-accept-${offer.nationCode}-${Date.now()}`,
    category: 'national-team',
    title: `Appointed ${offer.nationNameEn} Head Coach`,
    titleFa: `انتصاب به عنوان سرمربی تیم ملی ${offer.nationNameFa}`,
    body: `You are now managing ${offer.nationNameEn} alongside ${state.clubs[state.userClubId]?.name ?? 'your club'}. Select your 23-man squad for upcoming internationals.`,
    bodyFa: `اکنون هم‌زمان با باشگاه خود، هدایت تیم ملی ${offer.nationNameFa} را بر عهده دارید.`,
    season: state.season,
    matchday: Math.min(18, state.matchday),
    read: false,
    actionTab: 'national-team',
  };

  return {
    state: {
      ...state,
      notifications: [notif, ...(state.notifications ?? [])].slice(0, 50),
      nationalTeam: {
        ...nt,
        activeNationCode: offer.nationCode,
        contractWeeklySalary: offer.proposedWeeklySalary,
        contractYearsRemaining: offer.contractYears,
        squadPlayerIds: squadIds,
        jobOffers: nt.jobOffers.map((o) =>
          o.id === offerId
            ? { ...o, status: 'accepted' }
            : o.status === 'pending' || o.status === 'negotiated'
              ? { ...o, status: 'expired' }
              : o
        ),
        activeTournaments,
      },
    },
  };
}

// ─── Squad Management & Camp ───────────────────────────────────────────────────

export function callUpPlayerToNationalSquad(
  state: CareerState,
  playerId: string
): { state: CareerState; error?: string } {
  const nt = state.nationalTeam;
  if (!nt?.activeNationCode) return { state, error: 'No active national team.' };
  if (nt.squadPlayerIds.includes(playerId)) return { state, error: 'Player is already in the 23-man squad.' };
  if (nt.squadPlayerIds.length >= 23) {
    return { state, error: 'National squad is full (23 players max). Remove a player first.' };
  }
  const eligible = getEligiblePlayersForNation(state, nt.activeNationCode);
  if (!eligible.some((e) => e.player.id === playerId)) {
    return { state, error: 'Player is not eligible for this national team.' };
  }
  return {
    state: {
      ...state,
      nationalTeam: {
        ...nt,
        squadPlayerIds: [...nt.squadPlayerIds, playerId],
      },
    },
  };
}

export function removePlayerFromNationalSquad(
  state: CareerState,
  playerId: string
): { state: CareerState; error?: string } {
  const nt = state.nationalTeam;
  if (!nt?.activeNationCode) return { state, error: 'No active national team.' };
  if (nt.squadPlayerIds.length <= 15) {
    return { state, error: 'Keep at least 15 players in the national camp.' };
  }
  return {
    state: {
      ...state,
      nationalTeam: {
        ...nt,
        squadPlayerIds: nt.squadPlayerIds.filter((id) => id !== playerId),
      },
    },
  };
}

export function swapNationalSquadPlayers(
  state: CareerState,
  indexA: number,
  indexB: number
): CareerState {
  const nt = state.nationalTeam;
  if (!nt?.activeNationCode) return state;
  const list = [...nt.squadPlayerIds];
  if (indexA < 0 || indexB < 0 || indexA >= list.length || indexB >= list.length || indexA === indexB) {
    return state;
  }
  [list[indexA], list[indexB]] = [list[indexB], list[indexA]];
  return {
    ...state,
    nationalTeam: {
      ...nt,
      squadPlayerIds: list,
    },
  };
}

export function updateNationalTeamTactics(
  state: CareerState,
  formation: FormationId,
  mentality: Mentality,
  tacticalStyle: TacticalStyle
): CareerState {
  const nt = state.nationalTeam;
  if (!nt?.activeNationCode) return state;
  const eligibleMap = new Map(
    getEligiblePlayersForNation(state, nt.activeNationCode).map((e) => [e.player.id, e.player])
  );
  const currentPlayers = nt.squadPlayerIds.map((id) => eligibleMap.get(id)).filter((p): p is Player => Boolean(p));
  const reordered = currentPlayers.length >= 11 ? autoPickLineup(currentPlayers, formation).map((p) => p.id) : nt.squadPlayerIds;
  return {
    ...state,
    nationalTeam: {
      ...nt,
      formation,
      mentality,
      tacticalStyle,
      squadPlayerIds: reordered,
    },
  };
}

export function runNationalTeamTrainingCamp(
  state: CareerState
): { state: CareerState; error?: string } {
  const nt = state.nationalTeam;
  if (!nt?.activeNationCode) return { state, error: 'No active national team.' };
  const md = Math.min(18, state.matchday);
  if (nt.lastCampMatchday === md) {
    return { state, error: 'Training camp session already completed this matchday window.' };
  }
  return {
    state: {
      ...state,
      nationalTeam: {
        ...nt,
        campMoraleBonus: Math.min(12, nt.campMoraleBonus + 4),
        campSharpnessBonus: Math.min(12, nt.campSharpnessBonus + 4),
        lastCampMatchday: md,
      },
    },
  };
}

// ─── Friendly Scheduling & Playable Match Resolution ───────────────────────────

export function scheduleNationalTeamFriendly(
  state: CareerState,
  opponentCode: string
): { state: CareerState; match?: NationalTeamMatch; error?: string } {
  const nt = state.nationalTeam;
  if (!nt?.activeNationCode) return { state, error: 'Accept a national team offer first.' };
  if (opponentCode === nt.activeNationCode) return { state, error: 'Select a different nation.' };
  const md = Math.min(18, state.matchday);
  const match: NationalTeamMatch = {
    id: `nt-friendly-s${state.season}-m${md}-${nt.activeNationCode}-${opponentCode}-${Date.now()}`,
    competitionId: 'friendly',
    competitionNameEn: 'International Friendly',
    competitionNameFa: 'دیدار دوستانه ملی',
    stage: 'friendly',
    roundNumber: 0,
    scheduledMatchday: md,
    homeCode: nt.activeNationCode,
    awayCode: opponentCode,
    played: false,
    homeGoals: 0,
    awayGoals: 0,
    scorers: [],
  };
  return {
    match,
    state: {
      ...state,
      nationalTeam: {
        ...nt,
        friendlies: [match, ...nt.friendlies].slice(0, 12),
      },
    },
  };
}

export function buildNationalTeamClubWrapper(
  state: CareerState,
  nationCode: string
): Club {
  const def = getNationalTeamDef(nationCode);
  const nt = state.nationalTeam;
  const isUserNation = nt?.activeNationCode === nationCode;
  const eligible = getEligiblePlayersForNation(state, nationCode);
  const byId = new Map(eligible.map((e) => [e.player.id, e.player]));

  let squad: Player[];
  if (isUserNation && nt && nt.squadPlayerIds.length >= 11) {
    squad = nt.squadPlayerIds
      .map((id) => byId.get(id))
      .filter((p): p is Player => Boolean(p));
    for (const e of eligible) {
      if (squad.length >= 23) break;
      if (!squad.some((s) => s.id === e.player.id)) squad.push(e.player);
    }
  } else {
    squad = autoPickLineup(eligible.slice(0, 23).map((e) => e.player), '4-3-3');
  }

  const moraleBoost = isUserNation && nt ? nt.campMoraleBonus : 0;
  const sharpBoost = isUserNation && nt ? nt.campSharpnessBonus : 0;
  squad = squad.map((p) => ({
    ...p,
    morale: Math.min(99, (p.morale ?? 76) + moraleBoost),
    sharpness: Math.min(99, (p.sharpness ?? 78) + sharpBoost),
    fatigue: Math.max(8, (p.fatigue ?? 16) - 6),
    suspendedMatches: 0,
  }));

  return {
    id: `nt-${nationCode}`,
    name: def.nameEn,
    shortName: nationCode,
    leagueId: 'premier-league',
    primaryColor: def.primaryColor,
    secondaryColor: def.secondaryColor,
    stadium: `${def.nameEn} National Stadium`,
    budget: 50_000_000,
    baseOvr: def.baseStrength,
    objective: {
      label: def.expectationEn,
      targetMaxRank: 2,
      prizeBonus: 2_000_000,
    },
    formation: isUserNation && nt ? nt.formation : '4-3-3',
    mentality: isUserNation && nt ? nt.mentality : 'balanced',
    squad,
  };
}

export function getNextPlayableNationalTeamMatch(
  state: CareerState
): NationalTeamMatch | null {
  const nt = state.nationalTeam;
  if (!nt?.activeNationCode) return null;
  const code = nt.activeNationCode;

  for (const ed of nt.activeTournaments) {
    if (ed.phase === 'completed') continue;
    const found = ed.matches.find(
      (m) =>
        !m.played &&
        m.scheduledMatchday <= state.matchday &&
        (m.homeCode === code || m.awayCode === code)
    );
    if (found) return found;
  }

  const friendly = nt.friendlies.find(
    (m) => !m.played && (m.homeCode === code || m.awayCode === code)
  );
  return friendly ?? null;
}

function simulateAiNationalMatch(
  match: NationalTeamMatch,
  state: CareerState,
  rng: () => number
): NationalTeamMatch {
  const home = buildNationalTeamClubWrapper(state, match.homeCode);
  const away = buildNationalTeamClubWrapper(state, match.awayCode);
  const live = simulateFullFixture(
    {
      id: match.id,
      matchday: match.scheduledMatchday,
      homeClubId: home.id,
      awayClubId: away.id,
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      homeShots: 0,
      awayShots: 0,
      homeOnTarget: 0,
      awayOnTarget: 0,
      homePossession: 50,
      events: [],
    },
    home,
    away,
    rng,
    { mustHaveWinner: match.mustHaveWinner }
  );

  const penWinnerCode = live.penaltiesWinnerId
    ? live.penaltiesWinnerId.replace(/^nt-/, '')
    : undefined;

  return {
    ...match,
    played: true,
    homeGoals: live.homeGoals,
    awayGoals: live.awayGoals,
    homePenalties: live.homePenalties,
    awayPenalties: live.awayPenalties,
    penaltiesWinnerCode: penWinnerCode,
    scorers: live.events
      .filter((e) => e.type === 'goal' && e.playerName && e.teamId)
      .map((e) => ({
        teamCode: e.teamId!.replace(/^nt-/, ''),
        playerId: e.playerId,
        playerName: e.playerName!,
        assistPlayerId: e.assistPlayerId ?? null,
        assistName: e.assistName,
        minute: e.minute,
      })),
  };
}

function advanceNationalTournamentIfReady(
  ed: NationalTeamTournamentEdition,
  activeNationCode: string
): NationalTeamTournamentEdition {
  let next = {
    ...ed,
    groups: ed.groups.map((g) => ({
      ...g,
      standings: buildNationalGroupTable(
        g.standings.map((r) => r.code),
        ed.matches,
        g.groupId
      ),
    })),
    matches: [...ed.matches],
  };

  if (next.phase === 'group-stage') {
    const grpMatches = next.matches.filter((m) => m.stage === 'group-stage');
    if (grpMatches.length > 0 && grpMatches.every((m) => m.played)) {
      const gA = next.groups.find((g) => g.groupId === 'A')?.standings ?? [];
      const gB = next.groups.find((g) => g.groupId === 'B')?.standings ?? [];
      if (gA.length >= 2 && gB.length >= 2) {
        next.phase = 'knockout-sf';
        next.matches.push(
          {
            id: `${ed.id}-sf1`,
            competitionId: ed.competitionId,
            competitionNameEn: ed.nameEn,
            competitionNameFa: ed.nameFa,
            stage: 'semi-finals',
            roundNumber: 4,
            scheduledMatchday: 15,
            homeCode: gA[0].code,
            awayCode: gB[1].code,
            played: false,
            homeGoals: 0,
            awayGoals: 0,
            scorers: [],
            mustHaveWinner: true,
          },
          {
            id: `${ed.id}-sf2`,
            competitionId: ed.competitionId,
            competitionNameEn: ed.nameEn,
            competitionNameFa: ed.nameFa,
            stage: 'semi-finals',
            roundNumber: 4,
            scheduledMatchday: 15,
            homeCode: gB[0].code,
            awayCode: gA[1].code,
            played: false,
            homeGoals: 0,
            awayGoals: 0,
            scorers: [],
            mustHaveWinner: true,
          }
        );
      }
    }
  }

  if (next.phase === 'knockout-sf') {
    const sfs = next.matches.filter((m) => m.stage === 'semi-finals');
    if (sfs.length === 2 && sfs.every((m) => m.played)) {
      const winnerOf = (m: NationalTeamMatch) =>
        m.homeGoals > m.awayGoals
          ? m.homeCode
          : m.awayGoals > m.homeGoals
            ? m.awayCode
            : m.penaltiesWinnerCode ?? m.homeCode;
      const w1 = winnerOf(sfs[0]);
      const w2 = winnerOf(sfs[1]);
      next.phase = 'final';
      next.matches.push({
        id: `${ed.id}-final`,
        competitionId: ed.competitionId,
        competitionNameEn: ed.nameEn,
        competitionNameFa: ed.nameFa,
        stage: 'final',
        roundNumber: 5,
        scheduledMatchday: 17,
        homeCode: w1,
        awayCode: w2,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        scorers: [],
        mustHaveWinner: true,
      });
    }
  }

  if (next.phase === 'final') {
    const fin = next.matches.find((m) => m.stage === 'final');
    if (fin && fin.played) {
      const champ =
        fin.homeGoals > fin.awayGoals
          ? fin.homeCode
          : fin.awayGoals > fin.homeGoals
            ? fin.awayCode
            : fin.penaltiesWinnerCode ?? fin.homeCode;
      const runner = champ === fin.homeCode ? fin.awayCode : fin.homeCode;
      next.phase = 'completed';
      next.championCode = champ;
      next.runnerUpCode = runner;
      next.finalScore = `${fin.homeGoals}-${fin.awayGoals}${fin.penaltiesWinnerCode ? ` (${fin.homePenalties ?? 0}-${fin.awayPenalties ?? 0} pen)` : ''}`;
    }
  }

  void activeNationCode;
  return next;
}

export function advanceAiNationalMatchesForMatchday(
  state: CareerState,
  completedMatchday: number,
  rng: () => number = Math.random
): CareerState {
  const nt = state.nationalTeam;
  if (!nt?.activeNationCode) return state;
  const code = nt.activeNationCode;

  const updatedTournaments = nt.activeTournaments.map((ed) => {
    let nextEd: NationalTeamTournamentEdition = {
      ...ed,
      matches: ed.matches.map((m) => {
        if (m.played || m.scheduledMatchday > completedMatchday) return m;
        // User's national team matches remain unplayed until user plays them in LiveMatchView!
        if (m.homeCode === code || m.awayCode === code) return m;
        return simulateAiNationalMatch(m, state, rng);
      }),
    };
    nextEd = advanceNationalTournamentIfReady(nextEd, code);
    return nextEd;
  });

  return {
    ...state,
    nationalTeam: {
      ...nt,
      activeTournaments: updatedTournaments,
    },
  };
}

export function buildNationalTeamMatchSimContext(
  state: CareerState,
  matchId: string
): {
  match: NationalTeamMatch;
  homeClub: Club;
  awayClub: Club;
  fixture: CareerState['fixtures'][number];
  userNationClubId: string;
} | null {
  const nt = state.nationalTeam;
  if (!nt?.activeNationCode) return null;
  let match: NationalTeamMatch | undefined = nt.friendlies.find((m) => m.id === matchId);
  if (!match) {
    for (const ed of nt.activeTournaments) {
      match = ed.matches.find((m) => m.id === matchId);
      if (match) break;
    }
  }
  if (!match) return null;

  const homeClub = buildNationalTeamClubWrapper(state, match.homeCode);
  const awayClub = buildNationalTeamClubWrapper(state, match.awayCode);
  return {
    match,
    homeClub,
    awayClub,
    userNationClubId: `nt-${nt.activeNationCode}`,
    fixture: {
      id: match.id,
      matchday: match.scheduledMatchday,
      homeClubId: homeClub.id,
      awayClubId: awayClub.id,
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      homeShots: 0,
      awayShots: 0,
      homeOnTarget: 0,
      awayOnTarget: 0,
      homePossession: 50,
      events: [],
    },
  };
}

export function commitNationalTeamMatch(
  state: CareerState,
  matchId: string,
  live: LiveMatchState,
  rng: () => number = Math.random
): CareerState {
  const nt = state.nationalTeam;
  if (!nt?.activeNationCode) return state;
  const code = nt.activeNationCode;
  const userNationClubId = `nt-${code}`;

  const penWinnerCode = live.penaltiesWinnerId
    ? live.penaltiesWinnerId.replace(/^nt-/, '')
    : undefined;

  const applyScore = (m: NationalTeamMatch): NationalTeamMatch => ({
    ...m,
    played: true,
    homeGoals: live.homeGoals,
    awayGoals: live.awayGoals,
    extraTime: live.extraTime,
    homePenalties: live.homePenalties,
    awayPenalties: live.awayPenalties,
    penaltiesWinnerCode: penWinnerCode,
    scorers: live.events
      .filter((e) => e.type === 'goal' && e.playerName && e.teamId)
      .map((e) => ({
        teamCode: e.teamId!.replace(/^nt-/, ''),
        playerId: e.playerId,
        playerName: e.playerName!,
        assistPlayerId: e.assistPlayerId ?? null,
        assistName: e.assistName,
        minute: e.minute,
      })),
  });

  const nextFriendlies = nt.friendlies.map((m) => (m.id === matchId ? applyScore(m) : m));

  let trophyWonName: string | undefined;
  let newHistoryEntries = [...nt.history];
  const nextTournaments = nt.activeTournaments.map((ed) => {
    const hasMatch = ed.matches.some((m) => m.id === matchId);
    if (!hasMatch) return ed;
    let updatedEd: NationalTeamTournamentEdition = {
      ...ed,
      matches: ed.matches.map((m) => (m.id === matchId ? applyScore(m) : m)),
    };
    updatedEd = {
      ...updatedEd,
      matches: updatedEd.matches.map((m) => {
        if (m.played || m.scheduledMatchday > state.matchday) return m;
        if (m.homeCode === code || m.awayCode === code) return m;
        return simulateAiNationalMatch(m, state, rng);
      }),
    };
    updatedEd = advanceNationalTournamentIfReady(updatedEd, code);

    // If next knockout AI match was just created for a prior/current matchday, resolve AI half
    updatedEd = {
      ...updatedEd,
      matches: updatedEd.matches.map((m) => {
        if (m.played || m.scheduledMatchday > state.matchday) return m;
        if (m.homeCode === code || m.awayCode === code) return m;
        return simulateAiNationalMatch(m, state, rng);
      }),
    };
    updatedEd = advanceNationalTournamentIfReady(updatedEd, code);

    if (updatedEd.phase === 'completed') {
      const def = getNationalTeamDef(code);
      const userMatches = updatedEd.matches.filter(
        (m) => m.played && (m.homeCode === code || m.awayCode === code)
      );
      let w = 0;
      let d = 0;
      let l = 0;
      let gf = 0;
      let ga = 0;
      for (const m of userMatches) {
        const isH = m.homeCode === code;
        const myG = isH ? m.homeGoals : m.awayGoals;
        const opG = isH ? m.awayGoals : m.homeGoals;
        gf += myG;
        ga += opG;
        if (myG > opG) w++;
        else if (myG < opG) l++;
        else d++;
      }
      const isChampion = updatedEd.championCode === code;
      if (isChampion) trophyWonName = updatedEd.nameEn;

      const alreadyLogged = newHistoryEntries.some(
        (h) => h.season === state.season && h.nationCode === code && h.competitionNameEn === updatedEd.nameEn
      );
      if (!alreadyLogged) {
        newHistoryEntries.unshift({
          season: state.season,
          nationCode: code,
          nationNameEn: def.nameEn,
          nationNameFa: def.nameFa,
          competitionNameEn: updatedEd.nameEn,
          competitionNameFa: updatedEd.nameFa,
          resultLabelEn: isChampion
            ? 'Champions'
            : updatedEd.runnerUpCode === code
              ? 'Runners-Up'
              : 'Participants',
          resultLabelFa: isChampion
            ? 'قهرمان'
            : updatedEd.runnerUpCode === code
              ? 'نایب‌قهرمان'
              : 'حاضر در تورنمنت',
          matchesPlayed: userMatches.length,
          wins: w,
          draws: d,
          losses: l,
          goalsFor: gf,
          goalsAgainst: ga,
          trophyWon: isChampion ? updatedEd.nameEn : undefined,
        });
      }
    }
    return updatedEd;
  });

  // Update national caps, goals & player valuation for called-up squad players across clubs & abroadPlayers
  const starterIds = new Set(
    (live.homeClubId === userNationClubId ? live.homeActiveIds : live.awayActiveIds) ??
      nt.squadPlayerIds.slice(0, 11)
  );
  const subInIds = new Set(
    (live.homeClubId === userNationClubId ? live.homeSubInIds : live.awaySubInIds) ?? []
  );
  const playedIds = new Set([...starterIds, ...subInIds]);

  const goalsByPlayerId = new Map<string, number>();
  const assistsByPlayerId = new Map<string, number>();
  for (const g of live.goalScorerIds) {
    if (g.teamId === userNationClubId && g.playerId) {
      goalsByPlayerId.set(g.playerId, (goalsByPlayerId.get(g.playerId) ?? 0) + 1);
      const assistPid = g.assistPlayerId ?? g.assistId;
      if (assistPid) {
        assistsByPlayerId.set(assistPid, (assistsByPlayerId.get(assistPid) ?? 0) + 1);
      }
    }
  }

  const updatePlayerNtStats = (p: Player): Player => {
    if (!playedIds.has(p.id)) return p;
    const scored = goalsByPlayerId.get(p.id) ?? 0;
    const assisted = assistsByPlayerId.get(p.id) ?? 0;
    const nextHonors =
      trophyWonName && !(p.nationalTeamHonors ?? []).includes(trophyWonName)
        ? [...(p.nationalTeamHonors ?? []), trophyWonName]
        : p.nationalTeamHonors ?? [];
    const valueBump = scored > 0 || assisted > 0 || trophyWonName ? 1.04 : 1.01;
    return {
      ...p,
      nationalTeamCaps: (p.nationalTeamCaps ?? 0) + 1,
      nationalTeamGoals: (p.nationalTeamGoals ?? 0) + scored,
      nationalTeamAssists: (p.nationalTeamAssists ?? 0) + assisted,
      internationalGoals: (p.internationalGoals ?? 0) + scored,
      internationalAssists: (p.internationalAssists ?? 0) + assisted,
      careerGoals: (p.careerGoals ?? 0) + scored,
      careerAssists: (p.careerAssists ?? 0) + assisted,
      nationalTeamHonors: nextHonors,
      value: Math.round((p.value * valueBump) / 100_000) * 100_000,
    };
  };

  const nextClubs = { ...state.clubs };
  for (const club of Object.values(nextClubs)) {
    if (club.squad.some((p) => playedIds.has(p.id))) {
      nextClubs[club.id] = {
        ...club,
        squad: club.squad.map(updatePlayerNtStats),
      };
    }
  }
  const nextAbroadPlayers = (state.abroadPlayers ?? []).map(updatePlayerNtStats);

  // Match W/D/L outcome for NT stats
  const isHomeUser = live.homeClubId === userNationClubId;
  const userGoals = isHomeUser ? live.homeGoals : live.awayGoals;
  const oppGoals = isHomeUser ? live.awayGoals : live.homeGoals;
  const won = userGoals > oppGoals || penWinnerCode === code;
  const drawn = userGoals === oppGoals && !penWinnerCode;
  const lost = !won && !drawn;

  // Match bonus to personal investor balance for international duty
  const matchBonus = won ? 180_000 : drawn ? 95_000 : 50_000;
  const trophyBonus = trophyWonName ? 1_200_000 : 0;
  let nextState: CareerState = ensureStockMarketState(state)
    ? {
        ...state,
        clubs: nextClubs,
        abroadPlayers: nextAbroadPlayers,
        trophiesWon: state.trophiesWon + (trophyWonName ? 1 : 0),
        manager: state.manager
          ? {
              ...state.manager,
              reputation: Math.min(99, state.manager.reputation + (trophyWonName ? 6 : won ? 1 : 0)),
              stats: {
                ...state.manager.stats,
                matchesManaged: state.manager.stats.matchesManaged + 1,
                wins: state.manager.stats.wins + (won ? 1 : 0),
                draws: state.manager.stats.draws + (drawn ? 1 : 0),
                losses: state.manager.stats.losses + (lost ? 1 : 0),
                goalsFor: state.manager.stats.goalsFor + userGoals,
                goalsAgainst: state.manager.stats.goalsAgainst + oppGoals,
                trophies: state.manager.stats.trophies + (trophyWonName ? 1 : 0),
              },
            }
          : state.manager,
        nationalTeam: {
          ...nt,
          campMoraleBonus: Math.max(0, nt.campMoraleBonus - 2),
          campSharpnessBonus: Math.max(0, nt.campSharpnessBonus - 2),
          activeTournaments: nextTournaments,
          friendlies: nextFriendlies,
          history: newHistoryEntries.slice(0, 30),
          stats: {
            matchesManaged: nt.stats.matchesManaged + 1,
            wins: nt.stats.wins + (won ? 1 : 0),
            draws: nt.stats.draws + (drawn ? 1 : 0),
            losses: nt.stats.losses + (lost ? 1 : 0),
            trophies: nt.stats.trophies + (trophyWonName ? 1 : 0),
          },
        },
      }
    : state;

  const market = ensureStockMarketState(nextState);
  nextState = {
    ...nextState,
    stockMarket: {
      ...market,
      personalBalance: market.personalBalance + matchBonus + trophyBonus,
      totalSalaryEarned: market.totalSalaryEarned + matchBonus + trophyBonus,
    },
  };

  return nextState;
}
