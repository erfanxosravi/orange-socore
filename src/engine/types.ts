export type AppLanguage = 'en' | 'fa';

export type Position = 'GK' | 'DEF' | 'MID' | 'FWD';

export type FormationId =
  | '4-3-3'
  | '4-2-3-1'
  | '4-4-2'
  | '3-4-2-1'
  | '3-4-3'
  | '3-4-1-2'
  | '3-5-2'
  | '4-5-1'
  | '5-4-1';

export type Mentality = 'defensive' | 'balanced' | 'attacking';

export type LeagueId =
  | 'premier-league'
  | 'la-liga'
  | 'bundesliga'
  | 'ligue-1'
  | 'liga-portugal'
  | 'super-lig'
  | 'persian-gulf-pro-league'
  | 'mls';

export type RetirementStatus =
  | 'active'
  | 'considering'
  | 'one_more_season'
  | 'retiring_end_of_season';

export type PlayerPersonality = 'driven' | 'loyal' | 'balanced' | 'relaxed';

export type SocialTrait =
  | 'friendly'
  | 'competitive'
  | 'ambitious'
  | 'quiet'
  | 'emotional'
  | 'professional'
  | 'aggressive'
  | 'leadership-oriented'
  | 'introverted'
  | 'extroverted';

export type TacticalStyle =
  | 'possession'
  | 'counter'
  | 'gegenpressing'
  | 'high-press'
  | 'defensive-block'
  | 'direct-play';

export type PlayerInstruction = 'balanced' | 'attack' | 'support' | 'defend' | 'roam';

export type TrainingIntensity = 'light' | 'normal' | 'intense';

export type InjuryType =
  | 'minor-knock'
  | 'muscle-strain'
  | 'hamstring'
  | 'ligament-tear'
  | 'fracture';

export type InjurySeverity = 'minor' | 'moderate' | 'severe';

export type RehabPlan = 'standard' | 'physio-rehab' | 'rush-back';

export interface PlayerInjury {
  type: InjuryType;
  severity: InjurySeverity;
  matchesRemaining: number;
  initialMatches: number;
  rehabPlan: RehabPlan;
  diagnosedMatchday: number;
  diagnosedSeason: number;
  reinjuryRisk: number; // 0..1
}

export interface InjuryHistoryItem {
  season: number;
  matchday: number;
  type: InjuryType;
  severity: InjurySeverity;
  matchesMissed: number;
}

export type RefereeStyle = 'strict' | 'balanced' | 'lenient' | 'card-happy' | 'physical';

export interface RefereeProfile {
  id: string;
  name: string;
  nationality: string;
  style: RefereeStyle;
  strictness: number; // 0.25 .. 0.95
  cardTendency: number; // 0.3 .. 0.95
  penaltyThreshold: number; // 0.3 .. 0.9 (lower = awards penalties easier)
  varReliance: number; // 0.4 .. 0.95
  consistency: number; // 0.55 .. 0.95
  controversyRate: number; // 0.03 .. 0.22
}

export interface RefereeMatchReport {
  refereeId: string;
  refereeName: string;
  refereeStyle: RefereeStyle;
  rating: number; // 4.0 .. 9.8
  yellowCards: number;
  redCards: number;
  penaltiesAwarded: number;
  varChecks: number;
  varOverturns: number;
  controversialCalls: number;
  summaryKey: 'excellent' | 'solid' | 'mixed' | 'controversial';
}

export type DefensiveLineLevel = 'low' | 'medium' | 'high';
export type PressingIntensityLevel = 'low' | 'medium' | 'high';
export type PassingStyleOption = 'short' | 'mixed' | 'direct';
export type TeamWidthOption = 'narrow' | 'balanced' | 'wide';

export type LiveMatchTacticId =
  | 'attacking'
  | 'defensive'
  | 'balanced'
  | 'counter'
  | 'high-press'
  | 'possession';

export interface ClubTacticalSetup {
  style: TacticalStyle;
  mentality: Mentality;
  formation: FormationId;
  instructions: Record<number, PlayerInstruction>; // slot index 0..10
  defensiveLine?: DefensiveLineLevel;
  pressingIntensity?: PressingIntensityLevel;
  passingStyle?: PassingStyleOption;
  teamWidth?: TeamWidthOption;
}

export interface ClubTacticsProfile {
  home: ClubTacticalSetup;
  away: ClubTacticalSetup;
  familiarity: number; // 0..100
  trainingIntensity: TrainingIntensity;
  lastTacticalTrainingMatchday: number;
  aiAdaptationNote?: string;
}

export type FanMood = 'ecstatic' | 'happy' | 'content' | 'restless' | 'protesting';

export interface FanReactionEntry {
  id: string;
  season: number;
  matchday: number;
  delta: number;
  reason: string;
  reasonFa: string;
}

export interface FanState {
  satisfaction: number; // 0..100
  loyalty: number; // 0..100
  supporterBase: number; // global/local fanbase count
  expectationTier: 'title' | 'europe' | 'midtable' | 'survival';
  mood: FanMood;
  protestActive: boolean;
  recentReactions: FanReactionEntry[];
}

export interface RivalryMeeting {
  season: number;
  matchday: number;
  homeClubId: string;
  awayClubId: string;
  homeGoals: number;
  awayGoals: number;
  wasControversial?: boolean;
}

export interface RivalryRecord {
  id: string;
  clubAId: string;
  clubBId: string;
  name: string;
  nameFa: string;
  intensity: number; // 30..100
  isHistorical: boolean;
  clubAWins: number;
  clubBWins: number;
  draws: number;
  clubAGoals: number;
  clubBGoals: number;
  recentMeetings: RivalryMeeting[];
}

export interface ClubReputationState {
  domesticRep: number; // 1..100
  internationalRep: number; // 1..100
  overallRep: number; // 1..100
  clubValuation: number; // EUR
  financialStability: number; // 0..100
  trainingLevel: number; // 1..5
}

export interface ClubAllTimeStatEntry {
  playerName: string;
  position: Position;
  appearances: number;
  goals: number;
  assists: number;
  era: string;
  active?: boolean;
}

export interface HistoricalManagerEntry {
  name: string;
  era: string;
  trophies: number;
  highlight: string;
}

export interface ClubSeasonArchiveEntry {
  season: number;
  rank: number;
  points: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  trophyWon: boolean;
}

export interface ClubRecordsBook {
  biggestWin: { opponentName: string; score: string; margin: number; season: number };
  longestWinStreak: number;
  longestUnbeatenRun: number;
  currentWinStreak: number;
  currentUnbeatenRun: number;
}

export interface ClubHistoryRecord {
  domesticTitles: number;
  internationalTitles: number;
  seasonArchive: ClubSeasonArchiveEntry[];
  allTimeStats: ClubAllTimeStatEntry[];
  managers: HistoricalManagerEntry[];
  records: ClubRecordsBook;
}

export type ScoutingRegion = 'domestic' | 'europe' | 'south-america' | 'africa' | 'global';

export interface YouthProspect {
  id: string;
  name: string;
  age: number; // 15..18
  position: Position;
  role: string;
  nationality: string;
  rating: number; // 54..76
  potential: number; // hidden true ceiling 68..95
  scoutedPotMin: number;
  scoutedPotMax: number;
  personality: PlayerPersonality;
  academyAppearances: number;
  academyGoals: number;
  academyAssists: number;
  joinedSeason: number;
  developmentTrend: 'surging' | 'steady' | 'stalled';
}

export interface YouthAcademyState {
  facilityLevel: number; // 1..5
  coachLevel: number; // 1..5
  scoutingRegion: ScoutingRegion;
  lastScoutMatchday: number;
  youthLeaguePoints: number;
  youthLeaguePlayed: number;
  youthLeagueWins: number;
  prospects: YouthProspect[];
}

export type RelationshipKind = 'friendship' | 'mentorship' | 'conflict';

export type RelationshipStatus =
  | 'best-friends'
  | 'very-good'
  | 'friendly'
  | 'neutral'
  | 'tension'
  | 'bad-relationship'
  | 'serious-conflict';

export type RelationshipCauseTag =
  | 'position-competition'
  | 'training-argument'
  | 'match-disagreement'
  | 'personality-clash'
  | 'playing-time'
  | 'wage-jealousy'
  | 'leadership-clash'
  | 'personal-misunderstanding'
  | 'ambition-gap'
  | 'shared-nationality'
  | 'on-pitch-partnership'
  | 'mentorship-bond'
  | 'victory-bonding'
  | 'injury-support'
  | 'team-building'
  | 'pair-training';

export interface RelationshipHistoryEntry {
  id: string;
  season: number;
  matchday: number;
  delta: number;
  type: 'match' | 'training' | 'action' | 'event' | 'medical';
  summary: string;
  summaryFa: string;
}

export interface PlayerRelationship {
  id: string;
  playerAId: string;
  playerBId: string;
  playerAName: string;
  playerBName: string;
  kind: RelationshipKind;
  strength: number; // 1..100 (kept synced with level for compatibility)
  note: string;
  noteFa: string;
  /** 0..100 canonical relationship score (50 = neutral) */
  level?: number;
  /** 0..100 tactical & passing chemistry between the pair */
  chemistry?: number;
  status?: RelationshipStatus;
  causeTag?: RelationshipCauseTag;
  isMentorship?: boolean;
  sharedMatches?: number;
  pairTrainingSessions?: number;
  lastActionMatchday?: number;
  refusedUntilMatchday?: number;
  history?: RelationshipHistoryEntry[];
}

export type TeamBuildingActivityId = 'dinner' | 'outing' | 'group-games' | 'training-bonding';

export interface PairTrainingEntry {
  playerAId: string;
  playerBId: string;
  sessionsDone: number;
  assignedMatchday: number;
}

export interface RelationshipEventChoice {
  id: string;
  label: string;
  labelFa: string;
  hint: string;
  hintFa: string;
  tone: 'supportive' | 'mediate' | 'firm' | 'captain';
}

export interface RelationshipEventItem {
  id: string;
  kind:
    | 'friendship-bloom'
    | 'training-disagreement'
    | 'apology-offer'
    | 'captain-mediation'
    | 'refuse-cooperate'
    | 'match-understanding'
    | 'injury-visit';
  playerAId: string;
  playerBId: string;
  playerAName: string;
  playerBName: string;
  season: number;
  matchday: number;
  title: string;
  titleFa: string;
  description: string;
  descriptionFa: string;
  choices: RelationshipEventChoice[];
}

export interface RelationshipEventLog {
  id: string;
  season: number;
  matchday: number;
  playerAId?: string;
  playerBId?: string;
  title: string;
  titleFa: string;
  detail: string;
  detailFa: string;
  sentiment: 'positive' | 'negative' | 'neutral';
}

export interface DressingRoomState {
  captainId?: string;
  atmosphereScore: number; // 0..100
  relationships: PlayerRelationship[];
  chemistryBoost: number; // -2 .. +3 OVR match coordination modifier
  activeEvents?: RelationshipEventItem[];
  recentLogs?: RelationshipEventLog[];
  activePairTraining?: PairTrainingEntry[];
  lastTeamBuildingMatchday?: number;
  actionsMatchday?: number;
  actionsUsedThisMatchday?: number;
  lastSupportedInjuredMatchday?: Record<string, number>;
}

export type LoanStatus =
  | 'active'
  | 'completed'
  | 'extended'
  | 'converted-permanent'
  | 'cancelled';

export interface PlayerLoanRegistration {
  loanId: string;
  parentClubId: string;
  parentClubName: string;
  loanClubId: string;
  loanClubName: string;
  startSeason: number;
  startMatchday: number;
  endSeason: number;
  endMatchday: number;
  durationSeasons: number;
  originalContractYears: number;
}

export interface LoanDeal {
  id: string;
  playerId?: string;
  player: Player;
  fromClubId: string;
  fromClubName: string;
  toClubId: string;
  toClubName: string;
  direction: 'in' | 'out';
  seasonsRemaining: number;
  durationSeasons?: number;
  buyOptionFee?: number;
  buyOptionActivated?: boolean;
  loanFee: number;
  startedSeason: number;
  startMatchday?: number;
  endSeason?: number;
  endMatchday?: number;
  status?: LoanStatus;
  wageCoveredPct?: number;
  originalContractYears?: number;
  originalAvailability?: TransferAvailabilityStatus;
  conditions?: string;
  conditionsFa?: string;
  preReturnNotified?: boolean;
  resolvedSeason?: number;
  resolvedMatchday?: number;
  resolutionNote?: string;
  resolutionNoteFa?: string;
}

export interface TransferNewsItem {
  id: string;
  season: number;
  matchday: number;
  playerName: string;
  rating: number;
  position: Position;
  fromClubName: string;
  toClubName: string;
  fee: number;
  type: 'permanent' | 'loan';
}

export type TransferAvailabilityStatus =
  | 'available-transfer'
  | 'available-loan'
  | 'not-for-sale'
  | 'listed-by-request'
  | 'wants-to-leave'
  | 'unhappy';

export type PlayerTransferRequestReason =
  | 'low-playing-time'
  | 'bigger-club'
  | 'poor-performance'
  | 'unhappy'
  | 'homesick'
  | 'manager-disagreement';

export type TransferOfferStatus =
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'countered'
  | 'expired';

export interface NegotiationHistoryEntry {
  round: number;
  actor: 'user' | 'ai';
  fee: number;
  weeklyWage?: number;
  buyOptionFee?: number;
  exchangePlayerName?: string;
  note: string;
  noteFa: string;
  matchday: number;
  season: number;
}

export interface TransferOffer {
  id: string;
  direction: 'incoming' | 'outgoing';
  dealType: 'permanent' | 'loan';
  status: TransferOfferStatus;
  playerId: string;
  playerName: string;
  playerPosition: Position;
  playerRating: number;
  playerAge: number;
  playerNationality: string;
  fromClubId: string;
  fromClubName: string;
  toClubId: string;
  toClubName: string;
  fee: number; // transfer fee or loan fee
  proposedWage: number;
  contractYears: number;
  buyOptionFee?: number;
  exchangePlayerId?: string;
  exchangePlayerName?: string;
  exchangePlayerRating?: number;
  registerAsMlsDp?: boolean;
  counterFee?: number;
  counterBuyOptionFee?: number;
  counterWage?: number;
  createdSeason: number;
  createdMatchday: number;
  expiresMatchday: number;
  resolvedMatchday?: number;
  summaryNote?: string;
  summaryNoteFa?: string;
  history: NegotiationHistoryEntry[];
}

export interface PlayerTransferRequestItem {
  id: string;
  playerId: string;
  playerName: string;
  playerPosition: Position;
  playerRating: number;
  playerNationality: string;
  clubId: string;
  reason: PlayerTransferRequestReason;
  status: 'pending' | 'accepted-listed' | 'negotiated' | 'convinced' | 'rejected';
  headline: string;
  headlineFa: string;
  detail: string;
  detailFa: string;
  createdSeason: number;
  createdMatchday: number;
}

export interface GameNotification {
  id: string;
  category:
    | 'transfer-offer'
    | 'player-request'
    | 'shortlist'
    | 'manager-offer'
    | 'ai-manager'
    | 'injury'
    | 'loan'
    | 'stock-market'
    | 'takeover'
    | 'national-team'
    | 'cup-playoff';
  title: string;
  titleFa: string;
  body: string;
  bodyFa: string;
  season: number;
  matchday: number;
  read: boolean;
  actionTab?:
    | 'transfers'
    | 'tactics'
    | 'club'
    | 'league'
    | 'stock-market'
    | 'owner-hub'
    | 'national-team';
  relatedId?: string;
}

export interface ContractOffer {
  transferFee: number;
  weeklyWage: number;
  contractYears: number; // 1..5
  signingBonus: number;
  releaseClause: number;
  isLoan?: boolean;
  loanDurationSeasons?: number;
  buyOptionFee?: number;
  exchangePlayerId?: string;
}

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
  /** Personality archetype influencing retirement timing & dressing room */
  personality?: PlayerPersonality;
  /** Social personality traits shaping teammate compatibility & conflicts */
  traits?: SocialTrait[];
  /** Cumulative career totals preserved through seasons and into retirement */
  careerAppearances?: number;
  careerGoals?: number;
  careerAssists?: number;
  careerTrophies?: number;
  /** Current retirement decision status */
  retirementStatus?: RetirementStatus;
  /** Season in which the player announced retirement or considering status */
  retirementAnnouncementSeason?: number;
  /** True potential rating ceiling (important for youth & transfers) */
  potential?: number;
  /** Contract years remaining (1..5) */
  contractYears?: number;
  /** Release clause in EUR */
  releaseClause?: number;
  /** Current morale 0..100 */
  morale?: number;
  /** Current fatigue 0..100 (higher = more tired) */
  fatigue?: number;
  /** Match sharpness 0..100 */
  sharpness?: number;
  /** Active injury if currently sidelined */
  injury?: PlayerInjury;
  /** Historical injuries */
  injuryHistory?: InjuryHistoryItem[];
  /** Whether player requested a transfer due to unhappiness or low playing time */
  transferRequested?: boolean;
  /** Whether promoted from the club's youth academy */
  isAcademyGraduate?: boolean;
  /** Red cards collected this season */
  redCards?: number;
  /** Matches suspended after red card */
  suspendedMatches?: number;
  /** Clean sheets recorded this season (primarily GK/DEF) */
  cleanSheets?: number;
  /** Cumulative career clean sheets */
  careerCleanSheets?: number;
  /** Cumulative match rating sum to compute seasonal average rating */
  matchRatingSum?: number;
  /** Seasonal goals in international competitions */
  internationalGoals?: number;
  /** Seasonal assists in international competitions */
  internationalAssists?: number;
  /** Player career awards, trophies, and personal records */
  achievements?: PlayerCareerAchievements;
  /** Transfer availability status on club's transfer list */
  availabilityStatus?: TransferAvailabilityStatus;
  /** Optional manager-set asking price in EUR */
  askingPrice?: number;
  /** Reason if player requested a transfer */
  transferRequestReason?: PlayerTransferRequestReason;
  /** Nationality & International Football Career */
  countryOfBirth?: string;
  secondaryNationality?: string;
  representedNation?: string;
  nationalTeamCaps?: number;
  nationalTeamGoals?: number;
  nationalTeamAssists?: number;
  nationalTeamHonors?: string[];
  internationalCallUp?: boolean;
  /** Active loan registration metadata when temporarily registered at a loan club */
  loanInfo?: PlayerLoanRegistration;
}

export interface PlayerAwardEntry {
  season: number;
  awardId: GlobalAwardId;
  awardName: string;
  awardNameFa: string;
  clubName: string;
}

export interface PlayerCareerAchievements {
  individualAwards: PlayerAwardEntry[];
  goldenBoots: number;
  bestPlayerAwards: number;
  leagueTitles: number;
  championsLeagueTitles: number;
  internationalTrophies: number;
  personalRecords: string[];
  personalRecordsFa: string[];
}

// ─── Personalized Manager Identity ─────────────────────────────────────────────

export type ManagerAvatarId =
  | 'classic-suit'
  | 'tracksuit'
  | 'tactician'
  | 'modern-boss'
  | 'veteran-coach'
  | 'legend';

export interface ManagerCareerHistoryEntry {
  season: number;
  clubId: string;
  clubName: string;
  leagueName: string;
  finalRank: number;
  trophies: string[];
  internationalResult?: string;
  highlight: string;
  highlightFa: string;
}

export interface ManagerCareerStats {
  matchesManaged: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  trophies: number;
  leagueTitles: number;
  continentalTitles: number;
  playerMajorAwards: number;
}

export interface ManagerContractInfo {
  clubId: string;
  clubName: string;
  weeklySalary: number;
  yearsRemaining: number;
  signedSeason: number;
  boardExpectation: string;
  boardExpectationFa: string;
  jobSecurity: number; // 0..100
}

export interface ManagerJobOffer {
  id: string;
  clubId: string;
  clubName: string;
  clubShortName: string;
  primaryColor: string;
  secondaryColor: string;
  leagueId: LeagueId;
  leagueName: string;
  clubReputation: number;
  leagueRank: number;
  squadOvr: number;
  transferBudget: number;
  financialStatus: string;
  financialStatusFa: string;
  boardExpectation: string;
  boardExpectationFa: string;
  proposedSalary: number;
  contractYears: number;
  status: 'pending' | 'negotiated' | 'accepted' | 'rejected' | 'expired';
  reason: string;
  reasonFa: string;
  createdSeason: number;
  createdMatchday: number;
}

export interface ManagerProfile {
  firstName: string;
  lastName: string;
  nationality: string;
  dateOfBirth?: string; // ISO YYYY-MM-DD optional
  avatarId: ManagerAvatarId;
  reputation: number; // 1..100
  joinedSeason: number;
  stats: ManagerCareerStats;
  history: ManagerCareerHistoryEntry[];
  contract?: ManagerContractInfo;
}

// ─── International Club Competitions ───────────────────────────────────────────

export type ConfederationId = 'UEFA' | 'AFC' | 'CONMEBOL' | 'CAF' | 'CONCACAF';

export type InternationalCompetitionId =
  | 'ucl'
  | 'uel'
  | 'uecl'
  | 'usc'
  | 'acle'
  | 'acl2'
  | 'libertadores'
  | 'sudamericana'
  | 'caf-cl'
  | 'concacaf-cc';

export type CompetitionStage =
  | 'league-phase'
  | 'quarter-finals'
  | 'semi-finals'
  | 'final'
  | 'super-cup';

export type CompetitionFormat = 'league-phase' | 'group-stage' | 'knockout-bracket' | 'super-cup';

export interface PenaltyShootoutAttempt {
  teamId: string;
  playerName: string;
  scored: boolean;
  round: number;
}

export interface CompetitionMatchReport {
  homePossession: number;
  awayPossession: number;
  homeShots: number;
  awayShots: number;
  homeOnTarget: number;
  awayOnTarget: number;
  homeXG: number;
  awayXG: number;
  refereeName?: string;
  refereeStyle?: RefereeStyle;
  refereeRating?: number;
  yellowCards?: number;
  redCards?: number;
  homeFormation?: FormationId;
  awayFormation?: FormationId;
  events?: MatchEvent[];
}

export interface CompetitionGroup {
  groupId: 'A' | 'B';
  nameEn: string;
  nameFa: string;
  standings: CompetitionStandingsRow[];
}

export interface InternationalClubSummary {
  id: string;
  name: string;
  shortName: string;
  country: string;
  confederation: ConfederationId;
  primaryColor: string;
  secondaryColor: string;
  ovr: number;
  starPlayerName: string;
  starPlayerPos: Position;
  starPlayerNat: string;
  starPlayerAge: number;
  starPlayerOvr: number;
  isDomesticClub: boolean;
}

export interface CompetitionStandingsRow {
  rank: number;
  clubId: string;
  clubName: string;
  shortName: string;
  country: string;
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
  qualified?: boolean;
}

export interface CompetitionMatch {
  id: string;
  competitionId: InternationalCompetitionId;
  stage: CompetitionStage;
  roundNumber: number; // 1..6 for league/group phase, 7=QF1, 8=QF2, 9=SF1, 10=SF2, 11=Final, 0=Super Cup
  scheduledMatchday: number; // aligned with domestic matchday 1..18 without conflict
  groupId?: 'A' | 'B';
  leg?: 1 | 2;
  tieId?: string;
  homeClubId: string;
  homeClubName: string;
  homeShortName: string;
  homeColor: string;
  awayClubId: string;
  awayClubName: string;
  awayShortName: string;
  awayColor: string;
  played: boolean;
  homeGoals: number;
  awayGoals: number;
  extraTime?: boolean;
  homeEtGoals?: number;
  awayEtGoals?: number;
  homePenalties?: number;
  awayPenalties?: number;
  penaltiesWinnerId?: string;
  penaltyShootout?: PenaltyShootoutAttempt[];
  scorers: {
    clubId: string;
    playerId?: string;
    playerName: string;
    assistId?: string;
    assistPlayerId?: string | null;
    assistName?: string;
    minute: number;
  }[];
  matchReport?: CompetitionMatchReport;
}

export interface CompetitionScorerEntry {
  playerId: string;
  playerName: string;
  clubId: string;
  clubName: string;
  shortName: string;
  nationality: string;
  position?: Position;
  goals: number;
  assists: number;
  appearances?: number;
  avgRating?: number;
}

export interface CompetitionEdition {
  competitionId: InternationalCompetitionId;
  season: number;
  format?: CompetitionFormat;
  phase: 'league-phase' | 'knockout-qf' | 'knockout-sf' | 'final' | 'completed';
  participants: InternationalClubSummary[];
  standings: CompetitionStandingsRow[];
  groups?: CompetitionGroup[];
  matches: CompetitionMatch[];
  topScorers: CompetitionScorerEntry[];
  topAssisters?: CompetitionScorerEntry[];
  playerStats?: CompetitionScorerEntry[];
  championId?: string;
  championName?: string;
  runnerUpId?: string;
  runnerUpName?: string;
  finalScore?: string;
  userParticipating: boolean;
  userStatus?: string;
  userStatusFa?: string;
  userPrizeEarned: number;
}

export interface CompetitionHistoryRecord {
  competitionId: InternationalCompetitionId;
  season: number;
  championName: string;
  championCountry: string;
  runnerUpName: string;
  finalScore: string;
  topScorerName: string;
  topScorerGoals: number;
}

export interface InternationalCompetitionsState {
  season: number;
  editions: Record<InternationalCompetitionId, CompetitionEdition>;
  history: CompetitionHistoryRecord[];
  lastProcessedMatchday: number;
}

// ─── Global Football Awards & Rankings ─────────────────────────────────────────

export type GlobalAwardCategory = 'europe' | 'asia' | 'global';

export type GlobalAwardId =
  | 'ballon-dor'
  | 'european-golden-shoe'
  | 'uefa-poty'
  | 'ucl-pots'
  | 'golden-boy'
  | 'european-golden-boy'
  | 'afc-poty'
  | 'afc-intl-poty'
  | 'best-asian-young'
  | 'fifa-the-best'
  | 'fifa-puskas'
  | 'world-golden-boot'
  | 'best-goalkeeper'
  | 'best-defender'
  | 'best-midfielder'
  | 'best-young-player';

export interface AwardNominee {
  playerId: string;
  playerName: string;
  clubId: string;
  clubName: string;
  shortName: string;
  primaryColor: string;
  nationality: string;
  confederation: ConfederationId;
  position: Position;
  age: number;
  rating: number;
  goals: number;
  assists: number;
  appearances: number;
  cleanSheets: number;
  avgMatchRating: number;
  internationalGoals: number;
  trophiesWonSeason: string[];
  score: number;
  isUserClubPlayer: boolean;
}

export interface AwardResult {
  awardId: GlobalAwardId;
  category: GlobalAwardCategory;
  winner: AwardNominee;
  finalists: AwardNominee[]; // top 3
  nominees: AwardNominee[]; // top 5
}

export interface GlobalRankingsSnapshot {
  season: number;
  world: AwardNominee[];
  europe: AwardNominee[];
  asia: AwardNominee[];
  africa: AwardNominee[];
  southAmerica: AwardNominee[];
  northAmerica: AwardNominee[];
  young: AwardNominee[];
  byPosition: Record<Position, AwardNominee[]>;
}

export interface AwardNewsNotification {
  id: string;
  season: number;
  awardId: GlobalAwardId;
  headline: string;
  headlineFa: string;
  detail: string;
  detailFa: string;
  isUserClub: boolean;
}

export interface AwardCeremonyEdition {
  season: number;
  awards: AwardResult[];
  rankings: GlobalRankingsSnapshot;
  news: AwardNewsNotification[];
}

export interface GlobalAwardsState {
  currentRankings: GlobalRankingsSnapshot;
  latestCeremony?: AwardCeremonyEdition;
  ceremonyHistory: AwardCeremonyEdition[];
  news: AwardNewsNotification[];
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
  /** Advanced tactical setup (style, home/away presets, instructions, familiarity) */
  tactics?: ClubTacticsProfile;
  /** MLS Designated Player slot IDs (max 3 per MLS club) */
  mlsDesignatedPlayerIds?: string[];
  /** Optional conference assignment for MLS clubs */
  conference?: 'east' | 'west';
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
  refereeReport?: RefereeMatchReport;
}

export type MatchEventType =
  | 'kickoff'
  | 'goal'
  | 'save'
  | 'miss'
  | 'woodwork'
  | 'yellow'
  | 'red'
  | 'var'
  | 'offside'
  | 'handball'
  | 'injury'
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
  | 'penalty-save'
  | 'var-goal-overturned'
  | 'var-penalty-awarded'
  | 'var-penalty-cancelled'
  | 'var-red-card'
  | 'second-yellow'
  | 'dangerous-tackle'
  | 'professional-foul';

export type GoalOrigin =
  | 'open-play'
  | 'penalty'
  | 'direct-freekick'
  | 'solo'
  | 'rebound'
  | 'own-goal';

export interface MatchEvent {
  minute: number;
  type: MatchEventType;
  teamId?: string;
  playerId?: string;
  playerName?: string;
  assistPlayerId?: string | null;
  assistName?: string;
  goalOrigin?: GoalOrigin;
  gkName?: string;
  subOutName?: string;
  scoreHome?: number;
  scoreAway?: number;
  variant?: number;
  situationTag?: CommentarySituationTag;
  injuryType?: InjuryType;
  isControversial?: boolean;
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
  goalScorerIds: {
    teamId: string;
    playerId: string;
    assistId?: string;
    assistPlayerId?: string | null;
    assistName?: string;
  }[];
  yellowCardIds: string[];
  redCardIds?: string[];
  injuredPlayers?: { teamId: string; playerId: string; type: InjuryType; severity: InjurySeverity }[];
  referee?: RefereeProfile;
  refereeReport?: RefereeMatchReport;
  isDerby?: boolean;
  rivalryName?: string;
  homeTacticalStyle?: TacticalStyle;
  awayTacticalStyle?: TacticalStyle;
  aiAdaptationNote?: string;
  /** In-match lineup, bench & automatic substitution tracking */
  homeActiveIds?: string[];
  awayActiveIds?: string[];
  homeBenchIds?: string[];
  awayBenchIds?: string[];
  homeSubInIds?: string[];
  awaySubInIds?: string[];
  homeSubOutIds?: string[];
  awaySubOutIds?: string[];
  homeSubsUsed?: number;
  awaySubsUsed?: number;
  maxSubs?: number;
  autoSubMinorInjuries?: boolean;
  homeEffectiveFormation?: FormationId;
  awayEffectiveFormation?: FormationId;
  matchAlerts?: { id: string; minute: number; teamId: string; kind: 'injury' | 'sub' | 'tactics'; text: string; textFa: string }[];
  /** Knockout / Final Extra Time & Penalty Shootout Support */
  mustHaveWinner?: boolean;
  extraTime?: boolean;
  aggregateHomeBase?: number;
  aggregateAwayBase?: number;
  homePenalties?: number;
  awayPenalties?: number;
  penaltiesWinnerId?: string;
  penaltyShootout?: PenaltyShootoutAttempt[];
  competitionContext?: {
    competitionId: InternationalCompetitionId;
    competitionNameEn: string;
    competitionNameFa: string;
    shortCode: string;
    accentColor: string;
    stage: CompetitionStage;
    leg?: 1 | 2;
    isFinal?: boolean;
    matchId: string;
  };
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
  sellerClubId?: string;
  sellerClubName: string;
  askingPrice: number;
  demandLevel?: 'normal' | 'rising' | 'hot';
  competingClubs?: string[];
  loanAvailable?: boolean;
  loanFee?: number;
  buyOptionFee?: number;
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
  /** System 2: Complete Club History & Legacy per club */
  clubHistories?: Record<string, ClubHistoryRecord>;
  /** System 3: Fan Satisfaction & Supporter Culture per club */
  fans?: Record<string, FanState>;
  /** System 4: Rivalry & Derby records */
  rivalries?: RivalryRecord[];
  /** System 5: Loans, Loan History & AI Transfer News */
  activeLoans?: LoanDeal[];
  loanHistory?: LoanDeal[];
  transferNews?: TransferNewsItem[];
  /** System 6: Dynamic Club Reputation & Valuation per club */
  clubReputations?: Record<string, ClubReputationState>;
  /** System 8: Youth Academy state for user club */
  youthAcademy?: YouthAcademyState;
  /** System 10: Dressing Room & Player Relationships for user club */
  dressingRoom?: DressingRoomState;
  /** Personalized Manager Identity & Career Record */
  manager?: ManagerProfile;
  /** Official-style International Club Competitions across UEFA, AFC, CONMEBOL, CAF, CONCACAF */
  internationalCompetitions?: InternationalCompetitionsState;
  /** Global Football Awards Ceremonies, History, News & World Player Rankings */
  globalAwards?: GlobalAwardsState;
  /** Advanced Transfer Requests, Counteroffers & History */
  transferOffers?: TransferOffer[];
  transferHistoryLog?: TransferOffer[];
  /** Player-Initiated Transfer Requests */
  playerTransferRequests?: PlayerTransferRequestItem[];
  /** Followed / Shortlisted Player IDs */
  shortlistPlayerIds?: string[];
  /** AI Club Managerial Approaches */
  managerOffers?: ManagerJobOffer[];
  /** Unread & Historical Career Notifications */
  notifications?: GameNotification[];
  /** All Leagues' Season Fixtures for Full World Simulation & Club Switching */
  leagueFixtures?: Partial<Record<LeagueId, Fixture[]>>;
  /** Squad & Matchday Automation Preferences */
  autoLineupEnabled?: boolean;
  squadRotationEnabled?: boolean;
  autoSubMinorInjuries?: boolean;
  /** Playable Domestic Knockout Cups (Hazfi Cup, US Open Cup, FA Cup, etc.) */
  domesticCups?: Partial<Record<LeagueId, DomesticCupEdition>>;
  /** MLS Cup Playoffs bracket & progress */
  mlsPlayoffs?: MlsPlayoffsState;
  /** Notable abroad/unattached global stars (Taremi, Azmoun, etc.) available for NT call-up & transfers */
  abroadPlayers?: Player[];
  /** Club Stock Market, Personal Investor Wealth, & Club Ownership / Takeover Control */
  stockMarket?: StockMarketState;
  /** International National Team Management & Playable Tournaments */
  nationalTeam?: NationalTeamState;
}

// ─── Domestic Cups & MLS Playoffs ──────────────────────────────────────────────

export type DomesticCupStage = 'quarter-finals' | 'semi-finals' | 'final';

export interface DomesticCupMatch {
  id: string;
  leagueId: LeagueId;
  cupNameEn: string;
  cupNameFa: string;
  season: number;
  stage: DomesticCupStage;
  scheduledMatchday: number;
  homeClubId: string;
  awayClubId: string;
  played: boolean;
  homeGoals: number;
  awayGoals: number;
  winnerClubId?: string;
  penaltiesWinnerId?: string;
  homePenalties?: number;
  awayPenalties?: number;
  scorers: {
    clubId: string;
    playerId?: string;
    playerName: string;
    assistPlayerId?: string | null;
    assistName?: string;
    minute: number;
  }[];
}

export interface DomesticCupEdition {
  leagueId: LeagueId;
  cupNameEn: string;
  cupNameFa: string;
  season: number;
  phase: 'quarter-finals' | 'semi-finals' | 'final' | 'completed';
  matches: DomesticCupMatch[];
  championClubId?: string;
  championName?: string;
  runnerUpName?: string;
  finalScore?: string;
}

export type MlsPlayoffStage = 'conference-semis' | 'conference-finals' | 'mls-cup-final';

export interface MlsPlayoffMatch {
  id: string;
  season: number;
  conference: 'east' | 'west' | 'final';
  stage: MlsPlayoffStage;
  homeClubId: string;
  awayClubId: string;
  homeSeed: number;
  awaySeed: number;
  played: boolean;
  homeGoals: number;
  awayGoals: number;
  winnerClubId?: string;
  homePenalties?: number;
  awayPenalties?: number;
  penaltiesWinnerId?: string;
  scorers: {
    clubId: string;
    playerId?: string;
    playerName: string;
    assistPlayerId?: string | null;
    assistName?: string;
    minute: number;
  }[];
}

export interface MlsPlayoffsState {
  season: number;
  phase: 'pending' | 'conference-semis' | 'conference-finals' | 'mls-cup-final' | 'completed';
  eastSeeds: { clubId: string; seed: number; points: number }[];
  westSeeds: { clubId: string; seed: number; points: number }[];
  matches: MlsPlayoffMatch[];
  championClubId?: string;
  championName?: string;
  runnerUpName?: string;
  supportersShieldClubId?: string;
  supportersShieldName?: string;
  userEliminated?: boolean;
}

// ─── Club Stock Market & Ownership System ──────────────────────────────────────

export type OwnershipTier = 'none' | 'minority' | 'major' | 'co-owner' | 'majority';

export type StockTrendDirection = 'surging' | 'rising' | 'stable' | 'falling' | 'volatile';

export interface StockPricePoint {
  season: number;
  matchday: number;
  pricePerShare: number;
  valuation: number;
  reason: string;
  reasonFa: string;
}

export interface StockTransaction {
  id: string;
  season: number;
  matchday: number;
  clubId: string;
  clubName: string;
  type: 'buy' | 'sell' | 'takeover' | 'dividend' | 'capital-injection';
  sharesPct: number;
  pricePerPct: number;
  totalAmount: number;
  note: string;
  noteFa: string;
}

export type ClubDirectorRole = 'sporting' | 'commercial' | 'academy';
export type ClubStrategicDirection = 'win-now' | 'sustainable-growth' | 'youth-first' | 'global-brand';

export interface ClubDirectorStaff {
  role: ClubDirectorRole;
  name: string;
  rating: number; // 65..95
  weeklySalary: number;
  specialtyEn: string;
  specialtyFa: string;
}

export interface ClubOwnershipControlState {
  clubId: string;
  aiManagerName: string;
  aiManagerRating: number;
  aiManagerSalary: number;
  /** true when user acts as Club Owner AND Field Manager simultaneously */
  userIsHeadCoach: boolean;
  strategicDirection: ClubStrategicDirection;
  approvedTransferBudgetPct: number; // 50..160
  totalPersonalCapitalInjected: number;
  stadiumLevel?: number; // 1..5
  trainingLevel?: number; // 1..5
  academyLevel?: number; // 1..5
  sponsorName?: string;
  sponsorWeeklyBonus?: number;
  directors: Partial<Record<ClubDirectorRole, ClubDirectorStaff>>;
}

export interface ClubStockProfile {
  clubId: string;
  leagueId: LeagueId;
  totalShares: number; // Always 10000 shares (100 shares = 1%)
  sharePrice: number; // EUR per 1 share
  previousSharePrice: number;
  valuation: number; // sharePrice * totalShares
  debt: number; // EUR
  dividendYieldAnnual: number; // 0.01 .. 0.055
  demandIndex: number; // 0..100
  volatility: number; // 0.04..0.28
  trend: StockTrendDirection;
  votingStructure: 'one-share-one-vote' | 'dual-class-founder';
  /** Ownership percentages summing to 100 */
  majorityOwnerName: string;
  majorityOwnerPct: number;
  institutionalInvestorsPct: number;
  publicFloatPct: number;
  userPct: number;
  avgPurchasePricePerPct: number;
  priceHistory: StockPricePoint[];
  lastDriverSummary: string;
  lastDriverSummaryFa: string;
}

export interface TakeoverNegotiation {
  id: string;
  clubId: string;
  clubName: string;
  targetTotalUserPct: number; // e.g. 51 or 60
  additionalPctNeeded: number;
  sellerType: 'institutional' | 'majority-owner';
  sellerName: string;
  baseAskingAmount: number;
  currentDemandAmount: number;
  userOfferAmount: number;
  assumedDebt: number;
  competingBidderPresent: boolean;
  shareholderResistance: number; // 0..100
  round: number;
  maxRounds: number;
  status: 'active' | 'countered' | 'agreed-pending-confirm' | 'rejected' | 'completed' | 'withdrawn';
  agreementSummaryEn: string;
  agreementSummaryFa: string;
  history: {
    round: number;
    actor: 'user' | 'board';
    amount: number;
    noteEn: string;
    noteFa: string;
  }[];
}

export interface StockMarketState {
  personalBalance: number;
  totalSalaryEarned: number;
  totalDividendsEarned: number;
  realizedTradingProfit: number;
  stocks: Record<string, ClubStockProfile>;
  transactions: StockTransaction[];
  takeovers: TakeoverNegotiation[];
  ownerControls: Record<string, ClubOwnershipControlState>;
  lastUpdatedMatchday: number;
  lastUpdatedSeason: number;
}

// ─── International National Team Management ────────────────────────────────────

export type NationalCompetitionId =
  | 'world-cup'
  | 'world-cup-qualifiers'
  | 'euro'
  | 'euro-qualifiers'
  | 'nations-league'
  | 'asian-cup'
  | 'afc-qualifiers'
  | 'copa-america'
  | 'afcon'
  | 'gold-cup'
  | 'ofc-nations'
  | 'friendly';

export type NationalConfederationId = ConfederationId | 'OFC';

export interface NationalTeamDef {
  code: string;
  nameEn: string;
  nameFa: string;
  confederation: NationalConfederationId;
  primaryColor: string;
  secondaryColor: string;
  baseStrength: number; // 58..94
  worldRanking: number;
  expectationEn: string;
  expectationFa: string;
  baseSalaryWeekly: number;
}

export interface NationalTeamJobOffer {
  id: string;
  nationCode: string;
  nationNameEn: string;
  nationNameFa: string;
  confederation: NationalConfederationId;
  worldRanking: number;
  teamStrength: number;
  proposedWeeklySalary: number;
  contractYears: number;
  expectationEn: string;
  expectationFa: string;
  reasonEn: string;
  reasonFa: string;
  status: 'pending' | 'negotiated' | 'accepted' | 'rejected' | 'expired';
  createdSeason: number;
  createdMatchday: number;
}

export interface NationalTeamMatch {
  id: string;
  competitionId: NationalCompetitionId;
  competitionNameEn: string;
  competitionNameFa: string;
  stage: 'qualifiers' | 'group-stage' | 'quarter-finals' | 'semi-finals' | 'final' | 'friendly';
  roundNumber: number;
  scheduledMatchday: number; // domestic matchday alignment (3, 7, 11, 15, or 18)
  groupId?: 'A' | 'B' | 'C' | 'D';
  homeCode: string;
  awayCode: string;
  played: boolean;
  homeGoals: number;
  awayGoals: number;
  extraTime?: boolean;
  homePenalties?: number;
  awayPenalties?: number;
  penaltiesWinnerCode?: string;
  scorers: {
    teamCode: string;
    playerId?: string;
    playerName: string;
    assistPlayerId?: string | null;
    assistName?: string;
    minute: number;
  }[];
  mustHaveWinner?: boolean;
}

export interface NationalTeamStandingsRow {
  rank: number;
  code: string;
  nameEn: string;
  nameFa: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;
  qualified?: boolean;
}

export interface NationalTeamGroup {
  groupId: 'A' | 'B' | 'C' | 'D';
  standings: NationalTeamStandingsRow[];
}

export interface NationalTeamTournamentEdition {
  id: string;
  competitionId: NationalCompetitionId;
  nameEn: string;
  nameFa: string;
  season: number;
  confederation: NationalConfederationId | 'FIFA';
  phase: 'group-stage' | 'knockout-qf' | 'knockout-sf' | 'final' | 'completed';
  participants: string[];
  groups: NationalTeamGroup[];
  matches: NationalTeamMatch[];
  championCode?: string;
  runnerUpCode?: string;
  finalScore?: string;
  userParticipating: boolean;
}

export interface NationalTeamHistoryRecord {
  season: number;
  nationCode: string;
  nationNameEn: string;
  nationNameFa: string;
  competitionNameEn: string;
  competitionNameFa: string;
  resultLabelEn: string;
  resultLabelFa: string;
  matchesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  trophyWon?: string;
}

export interface NationalTeamState {
  activeNationCode?: string;
  contractWeeklySalary: number;
  contractYearsRemaining: number;
  /** Optional user override when managing a club and/or national team */
  squadPlayerIds: string[]; // up to 23 player IDs (ordered: 0..10 Starting XI, 11..22 Bench)
  formation: FormationId;
  mentality: Mentality;
  tacticalStyle: TacticalStyle;
  campMoraleBonus: number; // 0..12
  campSharpnessBonus: number; // 0..12
  lastCampMatchday: number;
  jobOffers: NationalTeamJobOffer[];
  activeTournaments: NationalTeamTournamentEdition[];
  friendlies: NationalTeamMatch[];
  history: NationalTeamHistoryRecord[];
  stats: {
    matchesManaged: number;
    wins: number;
    draws: number;
    losses: number;
    trophies: number;
  };
}

export interface AudioSettings {
  muted: boolean;
  crowd: number;
  referee: number;
  players: number;
  sfx: number;
}

export type MatchSpeedPreset = 'slow' | 'normal' | 'fast' | 'custom';
export type MatchSpeedMultiplier = 1 | 1.25 | 1.5 | 1.75 | 2 | 4;

export interface MatchSpeedSettings {
  preset: MatchSpeedPreset;
  customMsPerMinute: number;
  multiplier?: MatchSpeedMultiplier;
}
