export type AppLanguage = 'en' | 'fa';

export type Position = 'GK' | 'DEF' | 'MID' | 'FWD';

export type FormationId = '4-3-3' | '4-4-2' | '3-5-2' | '4-5-1' | '5-4-1';

export type Mentality = 'defensive' | 'balanced' | 'attacking';

export type LeagueId =
  | 'premier-league'
  | 'la-liga'
  | 'bundesliga'
  | 'ligue-1'
  | 'liga-portugal'
  | 'super-lig';

export type RetirementStatus =
  | 'active'
  | 'considering'
  | 'one_more_season'
  | 'retiring_end_of_season';

export type PlayerPersonality = 'driven' | 'loyal' | 'balanced' | 'relaxed';

export interface Player {
  id: string;
  name: string;
  position: Position;
  role: string;
  age: number;
  rating: number;
  value: number; // EUR
  wage: number; // EUR per week
  goals: number;
  assists: number;
  appearances: number;
  yellowCards: number;
  nationality: string;
  /** Consecutive months spent at the current club without being transferred */
  monthsAtClub: number;
  /** Squad shirt number (1..99), unique among active players & never a retired number */
  shirtNumber: number;
  /** Highest career overall rating used to measure decline vs peak performance */
  peakRating?: number;
  /** Physical condition / longevity score (1..100) */
  fitness?: number;
  /** Competitive drive (1..100) */
  ambition?: number;
  /** Current desire to keep playing (1..100) */
  motivation?: number;
  /** Personality archetype influencing retirement timing */
  personality?: PlayerPersonality;
  /** Cumulative career totals preserved through seasons and into retirement */
  careerAppearances?: number;
  careerGoals?: number;
  careerAssists?: number;
  careerTrophies?: number;
  /** Current retirement decision status */
  retirementStatus?: RetirementStatus;
  /** Season in which the player announced retirement or considering status */
  retirementAnnouncementSeason?: number;
}

export interface BoardObjective {
  label: string;
  targetMaxRank: number;
  prizeBonus: number;
}

export interface Club {
  id: string;
  name: string;
  shortName: string;
  leagueId: LeagueId;
  primaryColor: string;
  secondaryColor: string;
  stadium: string;
  budget: number; // EUR
  baseOvr: number;
  objective: BoardObjective;
  formation: FormationId;
  mentality: Mentality;
  /** Ordered array of 21+ players: indices 0..10 are Starting XI matching formation slots, 11.. are Bench */
  squad: Player[];
}

export interface LeagueDef {
  id: LeagueId;
  name: string;
  country: string;
  tierLabel: string;
  championPrize: number;
  tvPerMatch: number;
}

export interface Fixture {
  id: string;
  matchday: number; // 1..18
  homeClubId: string;
  awayClubId: string;
  played: boolean;
  homeGoals: number;
  awayGoals: number;
  homeShots: number;
  awayShots: number;
  homeOnTarget: number;
  awayOnTarget: number;
  homePossession: number;
  events: MatchEvent[];
}

export type MatchEventType =
  | 'kickoff'
  | 'goal'
  | 'save'
  | 'miss'
  | 'woodwork'
  | 'yellow'
  | 'corner'
  | 'freekick'
  | 'penalty'
  | 'substitution'
  | 'tackle'
  | 'pass'
  | 'halftime'
  | 'fulltime';

export type CommentarySituationTag =
  | 'opener'
  | 'equalizer'
  | 'go-ahead'
  | 'late-winner'
  | 'extend'
  | 'penalty-goal'
  | 'penalty-save';

export interface MatchEvent {
  minute: number;
  type: MatchEventType;
  teamId?: string;
  playerId?: string;
  playerName?: string;
  assistName?: string;
  gkName?: string;
  subOutName?: string;
  scoreHome?: number;
  scoreAway?: number;
  variant?: number;
  situationTag?: CommentarySituationTag;
  text: string;
}

export interface LiveMatchState {
  fixtureId: string;
  matchday: number;
  homeClubId: string;
  awayClubId: string;
  minute: number;
  finished: boolean;
  homeGoals: number;
  awayGoals: number;
  homeShots: number;
  awayShots: number;
  homeOnTarget: number;
  awayOnTarget: number;
  homeXG: number;
  awayXG: number;
  homePossession: number;
  events: MatchEvent[];
  goalScorerIds: { teamId: string; playerId: string; assistId?: string }[];
  yellowCardIds: string[];
}

export interface StandingsRow {
  rank: number;
  clubId: string;
  clubName: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;
  form: ('W' | 'D' | 'L')[];
}

export interface TransferTarget {
  id: string;
  player: Player;
  sellerClubName: string;
  askingPrice: number;
}

export type TicketPriceTier = 'budget' | 'standard' | 'premium' | 'vip';

export type SponsorId =
  | 'puma'
  | 'rakuten'
  | 'red-bull'
  | 'standard-chartered'
  | 'allianz'
  | 'spotify'
  | 'telekom'
  | 'adidas'
  | 'nike'
  | 'qatar-airways'
  | 'emirates'
  | 'etihad';

export type SponsorTier = 'Domestic' | 'Continental' | 'Global Elite';

export interface ActiveSponsorContract {
  sponsorId: SponsorId;
  brandName: string;
  contractSeasons: 1 | 2 | 3;
  seasonsRemaining: number;
  weeklyBase: number;
  winBonus: number;
  signingBonus: number;
  objectiveLabel: string;
  targetMaxRank: number;
  objectiveBonus: number;
  signedSeason: number;
}

export interface HallOfFameEntry {
  id: string;
  playerId?: string;
  playerName: string;
  position: Position;
  role: string;
  nationality: string;
  shirtNumber: number;
  retiredNumber: boolean;
  era: string;
  appearances: number;
  goals: number;
  assists: number;
  trophies: number;
  ratingPeak: number;
  memorableMoment: string;
  achievements: string[];
  inductedSeason?: number;
  inductedByUser?: boolean;
  legendaryRecognition?: boolean;
  retiredFromCareer?: boolean;
}

export interface RetirementNotification {
  id: string;
  playerId: string;
  playerName: string;
  clubId: string;
  clubName: string;
  age: number;
  rating: number;
  peakRating: number;
  status: 'considering' | 'one_more_season' | 'retiring_end_of_season';
  performanceRatio: number;
  season: number;
  matchday: number;
}

export interface RetiredPlayerRecord {
  id: string;
  playerName: string;
  clubId: string;
  clubName: string;
  position: Position;
  role: string;
  nationality: string;
  shirtNumber: number;
  retiredAge: number;
  retiredSeason: number;
  peakRating: number;
  finalRating: number;
  careerAppearances: number;
  careerGoals: number;
  careerAssists: number;
  careerTrophies: number;
  hallOfFameInducted: boolean;
  legendaryRecognition: boolean;
}

export interface ClubManagementState {
  stadiumLevel: number; // 1..5
  baseCapacity: number;
  ticketTier: TicketPriceTier;
  lastEventMatchday: number; // 0 if none yet, otherwise last matchday an event was hosted
  eventsHosted: number;
  sponsorId: SponsorId;
  activeSponsor: ActiveSponsorContract;
  merchLevel: number; // 1..5
  hospitalityLevel: number; // 1..5
}

export interface FinanceRecord {
  id: string;
  matchday: number;
  season: number;
  category:
    | 'Matchday Revenue'
    | 'Commercial & Sponsors'
    | 'Stadium Event'
    | 'Stadium Upgrade'
    | 'Club Upgrade'
    | 'Wages'
    | 'Transfer In'
    | 'Transfer Out'
    | 'Prize Money';
  description: string;
  amount: number; // positive = income, negative = expense
}

export interface SeasonHistoryEntry {
  season: number;
  leagueName: string;
  clubName: string;
  finalRank: number;
  points: number;
  won: number;
  drawn: number;
  lost: number;
  championName: string;
  topScorerName: string;
  topScorerGoals: number;
  verdict: 'PASSED' | 'WARNING' | 'SACKED';
}

export interface CareerState {
  version: number;
  season: number;
  matchday: number; // 1..18, or 19 when season finished
  leagueId: LeagueId;
  userClubId: string;
  clubs: Record<string, Club>;
  fixtures: Fixture[];
  transferMarket: TransferTarget[];
  finances: FinanceRecord[];
  history: SeasonHistoryEntry[];
  seasonComplete: boolean;
  lastMatchdayResults: string[]; // fixture IDs of latest completed matchday
  clubManagement: ClubManagementState;
  hallOfFame: Record<string, HallOfFameEntry[]>;
  retiredNumbers: Record<string, number[]>;
  trophiesWon: number;
  retirementNotifications?: RetirementNotification[];
  retiredPlayers?: RetiredPlayerRecord[];
}

export interface AudioSettings {
  muted: boolean;
  crowd: number;
  referee: number;
  players: number;
  sfx: number;
}

export type MatchSpeedPreset = 'slow' | 'normal' | 'fast' | 'custom';

export interface MatchSpeedSettings {
  preset: MatchSpeedPreset;
  customMsPerMinute: number;
}
