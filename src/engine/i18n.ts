import { getOrdinal } from './season';
import type {
  AppLanguage,
  FinanceRecord,
  LeagueId,
  Mentality,
  Position,
  SponsorTier,
  TicketPriceTier,
} from './types';

export const EN_DICT = {
  // Brand & Language Picker
  'app.name': 'Orange Socor- OS',
  'app.tagline': 'Football Career Manager',
  'lang.chooseTitle': 'Choose Your Language',
  'lang.chooseSubtitle': 'Select your preferred interface and live match commentary language. You can change this anytime in Club Preferences.',
  'lang.english': 'English',
  'lang.englishDesc': 'LTR layout · English commentary & menus',
  'lang.persian': 'فارسی (Persian)',
  'lang.persianDesc': 'چیدمان راست‌به‌چپ · گزارش زنده و منوهای فارسی',
  'lang.label': 'Language',
  'lang.switchToFa': 'فارسی',
  'lang.switchToEn': 'EN',
  'lang.switchAria': 'Switch language',

  // Navigation & App Bar
  'nav.home': 'Home',
  'nav.squad': 'Squad',
  'nav.league': 'League',
  'nav.market': 'Market',
  'nav.club': 'Club',
  'nav.mobileAria': 'Mobile navigation',
  'topbar.mdLive': 'MD {md} Live',
  'topbar.verdict': 'Verdict',
  'topbar.playMd': 'Play MD {md}',

  // Theme
  'theme.switchLight': 'Switch to light theme',
  'theme.switchDark': 'Switch to dark theme',
  'theme.dark': 'Dark Mode',
  'theme.light': 'Light Mode',
  'theme.appearance': 'Appearance',

  // Career Setup
  'setup.resumeCareer': 'Resume Career · Season {season} · MD {md}/18',
  'setup.pickClub': 'Pick Your Club',
  'setup.intro': '6 leagues · 60 clubs · 21-man squads · Tap any club to preview & start',
  'setup.leagueAria': 'League selection',
  'setup.clubAria': 'Club selection',
  'setup.leagueClubs': '{league} Clubs',
  'setup.budgetOvr': 'Budget & OVR',
  'setup.ovr': 'OVR',
  'setup.closePreview': 'Close club preview',
  'setup.clubPreviewAria': '{club} preview',
  'setup.squadOvr': 'Squad OVR',
  'setup.budget': 'Budget',
  'setup.squad': 'Squad',
  'setup.boardObjective': 'Board Objective',
  'setup.bonus': 'Bonus {amount}',
  'setup.keyLeaders': 'Key Squad Leaders',
  'setup.ageUnit': '{age}y',
  'setup.startCareer': 'Start Career with {club}',

  // Dashboard
  'dash.seasonComplete': 'Season {season} Complete · {league}',
  'dash.finished': 'Finished {rank} ({pts} pts)',
  'dash.reviewVerdict': 'Review the board verdict, prize payout, and prepare for Season {nextSeason}.',
  'dash.viewVerdict': 'View Season Verdict',
  'dash.seasonMd': 'Season {season} · MD {md} of 18',
  'dash.homeOvr': 'Home · {ovr} OVR',
  'dash.awayOvr': 'Away · {ovr} OVR',
  'dash.vs': 'vs',
  'dash.kickOff': 'Kick Off Matchday {md}',
  'dash.editLineup': 'Edit Lineup ({formation} · {mentality})',
  'dash.shortcutsAria': 'Club overview shortcuts',
  'dash.leaguePosition': 'League Position',
  'dash.ptsShort': '{pts} pts',
  'dash.target': 'Target: {objective}',
  'dash.transferBudget': 'Transfer Budget',
  'dash.tapMarket': 'Tap to open market',
  'dash.startingXI': 'Starting XI',
  'dash.lineBreakdown': 'A {att} · M {mid} · D {def}',
  'dash.recentForm': 'Recent Form',
  'dash.noMatchesYet': 'No matches yet',
  'dash.viewFixtures': 'View fixtures & results',
  'dash.teamHarmony': 'Team Harmony · {tier}',
  'dash.harmonyNext': '{months}m avg · Next: {next}',
  'dash.snapshot': '{league} Snapshot',
  'dash.fullTable': 'Full Table',
  'dash.colClub': 'Club',
  'dash.colP': 'P',
  'dash.colGD': 'GD',
  'dash.colPts': 'Pts',
  'dash.colForm': 'Form',
  'dash.clubTopScorers': 'Club Top Scorers',
  'dash.leagueLeaders': 'League Leaders',
  'dash.goalsShort': '{g} G',
  'dash.assistsShort': '{a} A',
  'dash.recentResults': 'Recent Results',
  'dash.allFixtures': 'All Fixtures',
  'dash.mdShort': 'MD{md}',

  // Tactics
  'tactics.formation': 'Formation',
  'tactics.mentality': 'Mentality',
  'tactics.ovr': 'OVR',
  'tactics.att': 'ATT',
  'tactics.mid': 'MID',
  'tactics.def': 'DEF',
  'tactics.bestXI': 'Best XI',
  'tactics.teamHarmony': 'Team Harmony',
  'tactics.harmonyScore': '{score}% · {tier} (+{bonus} OVR)',
  'tactics.swapLabel': 'Swap:',
  'tactics.cancel': 'Cancel',
  'tactics.cancelSwap': 'Cancel swap',
  'tactics.pitchAria': 'Starting XI Tactical Pitch',
  'tactics.startingXITitle': 'Starting XI ({formation})',
  'tactics.tapTarget': 'Tap target to swap',
  'tactics.tapAny': 'Tap any player to swap',
  'tactics.startingXICount': 'Starting XI (11)',
  'tactics.tapToSwap': 'Tap to swap',
  'tactics.benchCount': 'Bench & Reserves ({count})',
  'tactics.totalCount': '{count} Total',
  'tactics.subSlot': 'SUB {num}',
  'tactics.fit': 'Fit {eff}',
  'tactics.bench': 'Bench',
  'tactics.cancelPlayer': 'Cancel ({name})',
  'tactics.selectSwapAria': 'Select {name} ({slot}) to swap',
  'tactics.pitchSlotAria': 'Pitch slot {slot}: {name}, rating {eff}',
  'tactics.tier1m': '1m+',
  'tactics.tier6m': '6m+',
  'tactics.tier1y': '1y+',
  'tactics.tier2y': '2y+',

  // League Hub, Standings & Fixtures
  'league.seasonObjective': 'Season {season} · Objective: {objective}',
  'league.tabTable': 'Table',
  'league.tabFixtures': 'Fixtures',
  'league.tabScorers': 'Scorers',
  'standings.legendChamp': '1st: Champion',
  'standings.legendCont': '2nd–3rd: Continental',
  'standings.legendRel': '9th–10th: Relegation',
  'standings.tapProfile': 'Tap club for profile',
  'standings.viewProfileAria': 'View {club} profile',
  'standings.apps': '{a}A · {apps} Apps',
  'fixtures.prevMd': 'Previous matchday',
  'fixtures.nextMd': 'Next matchday',
  'fixtures.selectMd': 'Select matchday',
  'fixtures.mdOf18': 'Matchday {md} of 18',
  'fixtures.showingMyClub': 'Showing: My Club Full Schedule (Tap for All)',
  'fixtures.filterMyClub': 'Filter: My Club Schedule Only',
  'fixtures.matchday': 'Matchday {md}',
  'fixtures.fullTime': 'Full Time',
  'fixtures.upcoming': 'Upcoming',
  'fixtures.statsLine': 'Shots {hs}–{as} · On Target {hot}–{aot} · Poss {hp}%–{ap}%',
  'fixtures.scorers': 'Scorers:',

  // Live Match
  'match.header': 'Matchday {md} · {stadium}',
  'match.fullTime90': "FULL TIME · 90'",
  'match.youHome': 'You (Home)',
  'match.home': 'Home',
  'match.youAway': 'You (Away)',
  'match.away': 'Away',
  'match.noisePct': '{pct}% Noise',
  'match.muteAria': 'Mute stadium audio',
  'match.unmuteAria': 'Unmute stadium audio',
  'match.openMixerAria': 'Open matchday audio mixer',
  'match.audio': 'Audio',
  'match.audioMixerAria': 'Matchday Audio Mixer',
  'match.statsAria': 'Live match statistics',
  'match.statsTitle': 'Match Statistics',
  'match.possession': 'Possession',
  'match.totalShots': 'Total Shots',
  'match.shotsOnTarget': 'Shots on Target',
  'match.expectedGoals': 'Expected Goals (xG)',
  'match.commentaryAria': 'Minute-by-minute match events',
  'match.liveCommentary': 'Live Match Events',
  'match.eventsCount': '{count} Events',
  'match.pause': 'Pause',
  'match.resume': 'Resume',
  'match.speed1x': '1x Speed',
  'match.speed3x': '3x Speed',
  'match.speedToggleAria': 'Match speed {speed}x — tap to switch to {next}x',
  'match.skip': 'Skip',
  'match.skipAria': 'Skip to Full Time',
  'match.commitContinue': 'Commit Results & Continue',
  'match.initialMoodAway': 'Hostile {stadium} · Away end loud',
  'match.initialMoodHome': '{stadium} building for kick-off',

  // Transfers
  'transfers.title': 'Transfer Market',
  'transfers.budgetLabel': 'Budget',
  'transfers.harmonyLabel': 'Harmony',
  'transfers.retiredCount': '{count} #s retired',
  'transfers.weeklyRefresh': 'Weekly refresh',
  'transfers.buyTab': 'Buy ({count})',
  'transfers.sellTab': 'Sell ({count})',
  'transfers.searchPlaceholder': 'Search player or club...',
  'transfers.searchAria': 'Search transfer market',
  'transfers.clearSearch': 'Clear search',
  'transfers.dismiss': 'Dismiss message',
  'transfers.noTargets': 'No transfer targets match your filter. Play a matchday to refresh scouts.',
  'transfers.sign': 'Sign',
  'transfers.sell': 'Sell',
  'transfers.signAria': 'Sign {name}',
  'transfers.sellAria': 'Sell {name}',
  'transfers.signedFeedback': 'Signed {name} to {club}.',
  'transfers.soldFeedback': 'Sold {name}. Funds added to budget.',
  'transfers.perWeek': '{amount}/wk',

  // Club Hub & Operations
  'club.hub': 'Club Hub',
  'club.secFinances': 'Finances & Ledger',
  'club.secStadium': 'Stadium & Tickets',
  'club.secSponsors': 'Sponsorships & Merch',
  'club.secEvents': 'Stadium Events',
  'club.secHof': 'Hall of Fame & Shirts',
  'club.secHistory': 'Harmony & History',
  'club.secAudio': 'Matchday Audio',
  'club.budget': 'Budget',
  'club.netWeek': 'Net / Week',
  'club.trophies': 'Trophies',
  'club.titlesCount': '{count} Titles',
  'club.board': 'Board:',
  'club.groupCommercial': 'Commercial & Operations',
  'club.groupLegacy': 'Legacy & Culture',
  'club.groupPreferences': 'Preferences',
  'club.recordsPayroll': '{count} records · Payroll {amount}/wk',
  'club.stadiumSummary': 'Lv.{lv} ({cap} seats) · {tier} €{price}',
  'club.sponsorSummary': '{brand} ({years}y left) · Merch Lv.{lv}',
  'club.eventsSeasonDone': 'Opens in new season',
  'club.eventsOpen': '1 event slot open for MD {md}',
  'club.eventsBooked': 'Booked for MD {md}',
  'club.hofTitle': 'Hall of Fame & Retired Shirts',
  'club.hofSummary': '{legends} Legends · {retired} Retired #s',
  'club.harmonyHistoryTitle': 'Team Harmony & History',
  'club.harmonyHistorySummary': '{score}% Harmony (+{bonus} OVR) · {seasons} Seasons',
  'club.audioMuted': 'Muted',
  'club.audioCrowd': 'Crowd {pct}%',
  'club.startNewCareer': 'Start New Career',
  'club.resetSave': 'Reset Save',
  'club.resetConfirmText': 'Replace your autosaved {club} career and return to club selection?',
  'club.keepPlaying': 'Keep Playing',
  'club.confirmReset': 'Confirm Reset',
  'club.stadiumInfra': 'Stadium Infrastructure',
  'club.lvOf5': 'Lv.{lv}/5',
  'club.seatCapacity': 'Seat Capacity',
  'club.facilityTier': 'Facility Tier',
  'club.expandDesc': 'Expand to {cap} seats (+22% capacity & +25% event payouts).',
  'club.upgradeToLv': 'Upgrade to Lv.{lv} · {cost}',
  'club.maxStadium': 'World-Class Level 5 Stadium completed.',
  'club.ticketPricing': 'Ticket Pricing & Demand',
  'club.nextHome': 'Next Home: MD{md} vs {opp}',
  'club.seasonGateForecast': 'Season Home Gate Forecast',
  'club.matchFactor': 'Match Factor',
  'club.projectedAttendance': 'Projected Attendance',
  'club.projectedHomeGate': 'Projected Home Gate',
  'club.matchweekAvail': 'Matchweek Availability',
  'club.eventsOffseason': 'Off-season — start next season to host',
  'club.eventsBookedNext': 'Booked for MD {md} · Next slot MD {nextMd}',
  'club.hosted': 'Hosted',
  'club.noCost': 'No cost',
  'club.cost': 'Cost {amount}',
  'club.netProfit': 'Net Profit +{amount}',
  'club.host': 'Host',
  'club.hostAria': 'Host {title}',
  'club.harmonyNew': 'New',
  'club.seasonHistory': 'Career Season History',
  'club.trophiesCount': '{count} Trophies',
  'club.noHistory': 'Completed seasons, league finishes, and trophy wins will be recorded here.',
  'club.seasonRank': 'Season {season} · {rank}',
  'club.historyDetail': '{league} · {w}W-{d}D-{l}L · Verdict: {verdict}',
  'club.fbStadiumExpanded': '{stadium} expanded to Lv.{lv} ({cap} seats).',
  'club.fbTicketSet': 'Matchday tickets set to {tier} (€{price}).',
  'club.fbEventHosted': 'Hosted {title}! Net +{amount} added to budget.',
  'club.fbSponsorSigned': 'Signed {seasons}-season deal with {brand} ({bonus} net bonus).',
  'club.fbCommercialUpgraded': '{label} upgraded to Level {lv}.',
  'club.fbInducted': '{name} inducted into the {club} Hall of Fame!',
  'club.fbRetired': 'Shirt #{num} permanently retired at {club}.',

  // Finances
  'fin.summaryAria': 'Financial summary',
  'fin.availableBudget': 'Available Budget',
  'fin.commercialWk': 'Commercial / Wk',
  'fin.weeklyWages': 'Weekly Wages',
  'fin.seasonNetCash': 'Season Net Cash',
  'fin.filterAria': 'Filter financial ledger',
  'fin.all': 'All',
  'fin.income': 'Income',
  'fin.expenses': 'Expenses',
  'fin.ledgerTitle': 'Transaction Ledger',
  'fin.entriesCount': '{count} Entries',
  'fin.empty': 'Matchday receipts, sponsor payouts, wages, and transfers appear here.',

  // Sponsors
  'spon.activePartner': 'Active Shirt Partner · {industry}',
  'spon.yrLeft': '{rem}/{total} yr left',
  'spon.expired': 'Expired',
  'spon.weeklyBase': 'Weekly Base',
  'spon.winBonus': 'Win Bonus',
  'spon.totalComWk': 'Total Com/Wk',
  'spon.seasonGoal': 'Season Goal:',
  'spon.tabDeals': 'Sponsor Deals ({count})',
  'spon.tabFacilities': 'Merch & VIP Boxes',
  'spon.negotiateTerm': 'Negotiate Contract Term',
  'spon.longerDealsHint': 'Longer deals pay higher bonuses',
  'spon.seasonUnit': '{count} Season',
  'spon.seasonsUnit': '{count} Seasons',
  'spon.buyoutWarning': 'Switching early applies a {fee} buyout deducted from signing bonus.',
  'spon.active': 'Active',
  'spon.signTerm': 'Sign {term}Y',
  'spon.signBonus': 'Sign Bonus',
  'spon.weeklyWin': 'Weekly / Win',
  'spon.megastoreTitle': 'Club Megastore & Merch',
  'spon.megastoreDesc': 'Boosts global kit sales and weekly merchandise revenue (+45% per level).',
  'spon.upgradeMerch': 'Upgrade Merch to Lv.{lv} · {cost}',
  'spon.maxMerch': 'Maximum Level 5 Megastore completed.',
  'spon.hospitalityTitle': 'VIP Hospitality & Boxes',
  'spon.hospitalityDesc': 'Increases corporate suite income weekly and lifts matchday gate receipts (+14% per level).',
  'spon.upgradeHosp': 'Upgrade Hospitality to Lv.{lv} · {cost}',
  'spon.maxHosp': 'Maximum Level 5 VIP Hospitality completed.',

  // Hall of Fame
  'hof.retiredTitle': 'Retired Shirt Numbers',
  'hof.lockedCount': '{count} Locked',
  'hof.noRetired': "No numbers retired at {club} yet. Retire a club legend's shirt below to lock it permanently from squad selection.",
  'hof.retired': 'Retired',
  'hof.tabLegends': 'Club Legends ({count})',
  'hof.tabInduct': 'Recognize Squad',
  'hof.peak': '{ovr} Peak',
  'hof.apps': 'Apps',
  'hof.goals': 'Goals',
  'hof.assists': 'Assists',
  'hof.trophies': 'Trophies',
  'hof.permanentlyRetired': 'Shirt #{num} Permanently Retired',
  'hof.retireShirt': 'Retire #{num} Shirt',
  'hof.inductTitle': 'Induct Active Squad Legends',
  'hof.inductDesc': 'Players qualify at 10+ apps, 8+ goal contributions, 12+ months loyalty, or a title campaign.',
  'hof.legend': 'Legend',
  'hof.locked': 'Locked',
  'hof.induct': 'Induct',
  'hof.inductAndRetire': 'Induct & Retire #{num}',

  // Audio Settings
  'audio.masterTitle': 'Stadium Matchday Audio',
  'audio.allMuted': 'All stadium channels muted',
  'audio.activeSummary': 'Active · Crowd {crowd}% · Effects {sfx}%',
  'audio.muted': 'Muted',
  'audio.soundOn': 'Sound On',
  'audio.preview': 'Preview Stadium Atmosphere',
  'audio.reset': 'Reset',
  'audio.resetAria': 'Reset audio defaults',
  'audio.chCrowd': 'Stadium Crowd',
  'audio.chCrowdHint': 'Home & away chants, cheering, goal roars, gasps & booing',
  'audio.chReferee': 'Referee',
  'audio.chRefereeHint': 'Whistles for kick-off, fouls, free kicks, penalties & full-time',
  'audio.chPlayers': 'Player Sounds',
  'audio.chPlayersHint': 'On-pitch shouts, tactical calls, protests & goal celebrations',
  'audio.chSfx': 'Ball & Match Effects',
  'audio.chSfxHint': 'Ball kicks, passes, tackles, goalkeeper saves & woodwork',

  // Team Profile
  'prof.backToLeague': 'Back to League',
  'prof.leagueTable': 'League Table',
  'prof.notFound': 'Club profile could not be loaded.',
  'prof.teamProfile': '{short} · Team Profile',
  'prof.yourClub': 'Your Club',
  'prof.table': 'Table',
  'prof.record': 'Record',
  'prof.played': '{count} played',
  'prof.goals': 'Goals',
  'prof.rep': 'Rep',
  'prof.tabOverview': 'Overview',
  'prof.tabSquad': 'Squad',
  'prof.tabStats': 'Stats',
  'prof.tabClub': 'Club Info',
  'prof.stadium': 'Stadium',
  'prof.financialStatus': 'Financial Status',
  'prof.squadVal': 'Squad {amount}',
  'prof.reputation': 'Club Reputation',
  'prof.manager': 'Manager: {name}',
  'prof.keyPosLeaders': 'Key Positional Leaders',
  'prof.bestByLine': 'Best by Line',
  'prof.bestAtt': 'Best Attacker',
  'prof.bestMid': 'Best Midfielder',
  'prof.bestDef': 'Best Defender',
  'prof.bestGk': 'Best Goalkeeper',
  'prof.highestRated': 'Highest-Rated Players',
  'prof.top5Ovr': 'Top 5 OVR',
  'prof.goalsPlaymaking': 'Goals & Playmaking Leaders',
  'prof.topScorers': 'Top Scorers',
  'prof.mostAssists': 'Most Assists',
  'prof.tacticalIdentity': 'Tactical Identity',
  'prof.playersCount': '{count} Players',
  'prof.subsCount': '{count} Subs',
  'prof.tapInspect': 'Tap player to inspect',
  'prof.subsDepth': 'Substitutes & Depth ({count})',
  'prof.reserves': 'Reserves',
  'prof.squadStrength': 'Squad Strength & Chemistry',
  'prof.avgRating': 'Avg Rating',
  'prof.avgAge': 'Avg Age',
  'prof.chemistry': 'Chemistry',
  'prof.attack': 'Attack',
  'prof.midfield': 'Midfield',
  'prof.defence': 'Defence',
  'prof.seasonMatchStats': 'Season Match Statistics',
  'prof.matchesCount': '{count} Matches',
  'prof.cleanSheets': 'Clean Sheets',
  'prof.avgPoss': 'Avg Possession',
  'prof.goalsPerMatch': 'Goals / Match',
  'prof.concededPerMatch': 'Conceded / Match',
  'prof.shotsPerMatch': 'Shots / Match',
  'prof.harmonyTier': 'Team Harmony Tier',
  'prof.recentForm5': 'Recent Form (Last 5)',
  'prof.noneYet': 'None yet',
  'prof.playMd1': 'Play Matchday 1 to populate recent match scores and form history.',
  'prof.heritage': 'Club Heritage & Leadership',
  'prof.currentManager': 'Current Manager',
  'prof.foundedCity': 'Founded · City',
  'prof.majorTrophies': 'Major Trophies & Titles',
  'prof.totalMajor': '{count} Total',
  'prof.league': 'League',
  'prof.domesticCups': 'Domestic Cups',
  'prof.european': 'European',
  'prof.careerTitlesWon': '+{count} Career League Titles won in this save',
  'prof.bestPerformers': 'Best-Performing Players',
  'prof.legendsHof': 'Club Legends & Hall of Fame',
  'prof.retiredLabel': 'Retired:',
  'prof.noLegends': 'No Hall of Fame legends recorded yet.',
  'prof.shirtRetired': 'Shirt Retired',
  'prof.legendStats': '{apps} Apps · {goals} Goals · {assists} Assists · {trophies} Trophies',

  // Season End
  'seasonEnd.header': 'End of Season {season} · {league}',
  'seasonEnd.finished': '{club} Finished {rank}',
  'seasonEnd.points': 'Points',
  'seasonEnd.record': 'Record',
  'seasonEnd.goalDiff': 'Goal Diff',
  'seasonEnd.totalBonus': 'Total End Bonus',
  'seasonEnd.champion': 'League Champion',
  'seasonEnd.goldenBoot': 'Golden Boot',
  'seasonEnd.goalsParen': '{name} ({goals} goals)',
  'seasonEnd.sponsorMet': 'Sponsor Target Achieved',
  'seasonEnd.sponsorMissed': 'Sponsor Target Missed',
  'seasonEnd.boardVerdict': 'Board Verdict:',
  'seasonEnd.verdictPassed': 'Objective Achieved',
  'seasonEnd.verdictWarning': 'Below Target — Warning',
  'seasonEnd.verdictSacked': 'Final Notice',
  'seasonEnd.startNext': 'Start Season {season} (Age Squad +1 Yr)',
  'seasonEnd.inspectTable': 'Inspect Final Standings',

  // Retirement System
  'retire.sectionTitle': 'Career & Retirement Updates',
  'retire.considering': 'This player is considering retirement.',
  'retire.oneMore': 'The player wants to play one more season.',
  'retire.announced': 'The player has announced his retirement at the end of the season.',
  'retire.tagConsidering': 'Considering Retirement',
  'retire.tagOneMore': 'One More Season',
  'retire.tagRetiring': 'Retiring End of Season',
  'retire.seasonEndTitle': 'Player Retirements & Career Decisions',
  'retire.retiringAfterSeason': 'Retiring at end of Season {season} · Hall of Fame review upon retirement',
  'retire.continuingNextSeason': 'Committed to playing one more season',
  'retire.retiredLegendsTitle': 'Retired Club Players',
  'retire.legendaryBadge': 'Legendary Recognition',
  'retire.retiredAgeSeason': 'Retired at {age} · Season {season}',

  // Match Speed & Commentary Sync
  'match.speedLabel': 'Match Speed',
  'match.speedSlow': 'Slow',
  'match.speedNormal': 'Normal',
  'match.speedFast': 'Fast',
  'match.speedCustom': 'Custom',
  'match.speedSlowHint': 'Relaxed match tempo to follow every play and stadium reaction',
  'match.speedNormalHint': 'Balanced match pacing with natural stadium atmosphere',
  'match.speedFastHint': 'Faster simulation focused on key match highlights',
  'match.speedCustomHint': 'Custom pace ({sec}s per match minute)',
  'match.customSpeedSliderAria': 'Custom match speed',
  'match.customSlower': 'Slower',
  'match.customFaster': 'Faster',
  'match.liveTactics': 'Tactics',
  'match.liveTacticsTitle': 'In-Match Tactical Switch',
  'match.tacticsControlTitle': 'Live Tactics',
  'match.mdVenue': 'Matchday {md} · {stadium}',
  'match.fullTime': "FULL TIME · 90'",
  'ref.summaryExcellent': 'Excellent Control',
  'ref.summarySolid': 'Solid Officiating',
  'ref.summaryMixed': 'Mixed Decisions',
  'ref.summaryControversial': 'Controversial Display',

  // Dashboard Pulse
  'dash.pulseFans': 'Fans',
  'dash.pulseValue': 'Club Value',
  'dash.pulseHealth': 'Medical',
  'dash.pulseFit': 'All Fit',
  'dash.pulseInjured': '{count} Injured',

  // Club Hub Additions
  'club.secGrowth': 'Club Value & Reputation',
  'club.secFans': 'Fans & Rivalries',
  'club.secAcademy': 'Youth Academy',
  'club.growthSummary': '{val} · Rep {rep}/100 · Training Lv.{lv}',
  'club.academySummary': '{count} Prospects · Facilities Lv.{lv}',
  'club.fansSummary': '{sat}% Satisfaction · {rivals} Rivalries',

  // Smart Referee Report
  'ref.reportTitle': 'Referee Match Evaluation',
  'ref.verdictExcellent': 'Excellent Control',
  'ref.verdictSolid': 'Solid Officiating',
  'ref.verdictMixed': 'Mixed Decisions',
  'ref.verdictControversial': 'Controversial Display',
  'ref.yellows': 'Yellows',
  'ref.reds': 'Reds',
  'ref.pens': 'Pens',
  'ref.var': 'VAR',

  // Complete Club History & Legacy
  'hist.trophyCabinet': 'Club Trophy Cabinet',
  'hist.totalHonours': '{count} Major Honours',
  'hist.domesticTitles': 'Domestic',
  'hist.intlTitles': 'International',
  'hist.yourTitles': 'Your Era',
  'hist.recordsBook': 'Club Records Book',
  'hist.biggestWin': 'Biggest Win',
  'hist.winStreak': 'Win Streak',
  'hist.unbeatenRun': 'Unbeaten Run',
  'hist.currentStreak': 'Now {count}',
  'hist.allTimeLeaders': 'All-Time Club Leaders',
  'hist.activeTag': 'Active',
  'hist.historicalManagers': 'Club Managers Archive',
  'hist.clubRecordsValuation': 'Club Valuation & Records',

  // Fan Culture & Rivalries
  'fans.moodEcstatic': 'Ecstatic',
  'fans.moodHappy': 'Happy',
  'fans.moodContent': 'Content',
  'fans.moodRestless': 'Restless',
  'fans.moodProtesting': 'Protesting',
  'fans.expTitle': 'Title',
  'fans.expEurope': 'Europe',
  'fans.expMidtable': 'Mid-Table',
  'fans.expSurvival': 'Survival',
  'fans.protestTitle': 'Supporter Protests Active',
  'fans.protestDesc': 'Fans are protesting poor results or high ticket prices. Win big matches or lower ticket prices to rebuild trust.',
  'fans.cultureTitle': 'Supporter Satisfaction & Loyalty',
  'fans.satisfaction': 'Fan Satisfaction',
  'fans.loyalty': 'Loyalty',
  'fans.supporters': 'Supporters',
  'fans.expectations': 'Expectation',
  'fans.recentReactions': 'Recent Supporter Reactions',
  'fans.noReactionsYet': 'Match outcomes, derbies, transfers, and ticket pricing will trigger supporter reactions here.',
  'rivals.title': 'Historical & Emergent Rivalries',
  'rivals.noneYet': 'No active rivalries yet. Tense title clashes or dramatic thrillers can spark new rivalries.',
  'rivals.historical': 'Historical Derby',
  'rivals.emergent': 'New Rivalry',
  'rivals.intensity': 'Intensity',
  'rivals.wins': 'Wins',
  'rivals.draws': 'Draws',
  'rivals.losses': 'Losses',
  'rivals.goals': 'Goals',
  'rivals.recentMeetings': 'Recent Meetings',

  // Club Growth & Reputation
  'growth.trainingUpgraded': 'Training Complex upgraded to Level {lv}!',
  'growth.valuation': 'Club Valuation',
  'growth.valuationDesc': 'Calculated dynamically from squad market value, stadium, training complex, academy, brand reputation, and cash reserves.',
  'growth.financialStability': 'Financial Stability',
  'growth.reputationProfile': 'Reputation Profile',
  'growth.domesticRep': 'Domestic Reputation',
  'growth.internationalRep': 'International Reputation',
  'growth.overallRep': 'Overall Club Prestige',
  'growth.repImpactHint': 'Higher reputation unlocks Global Elite sponsors, attracts ambitious stars in negotiations, and expands your fanbase.',
  'growth.trainingComplex': 'Training Complex',
  'growth.trainingDesc': 'Accelerates tactical familiarity drills, improves matchday sharpness, and cuts squad fatigue & injury risk.',
  'growth.maxTraining': 'Maximum Level 5 World-Class Training Complex completed.',

  // Youth Academy
  'ya.upgradedFeedback': '{label} upgraded to Level {lv}!',
  'ya.facilities': 'Academy Facilities',
  'ya.coaches': 'Youth Coaches',
  'ya.scoutedFeedback': 'Scouts discovered {count} new prospect(s) in {region}!',
  'ya.promotedFeedback': '{name} promoted to the First Team squad!',
  'ya.trendSurging': 'Surging',
  'ya.trendSteady': 'Steady',
  'ya.trendStalled': 'Stalled',
  'ya.u18Summary': 'U18 Academy League & Facilities',
  'ya.prospectCount': '{count}/10 Prospects',
  'ya.u18Played': 'Played',
  'ya.u18Wins': 'Wins',
  'ya.u18Points': 'Points',
  'ya.facilitiesHint': 'Raises prospect starting rating and potential ceiling',
  'ya.coachesHint': 'Boosts U18 growth rate and narrows scout uncertainty',
  'ya.maxLevel': 'Max Lv.5',
  'ya.scoutingNetwork': 'Regional Youth Scouting',
  'ya.scoutReady': '1 trip available',
  'ya.scoutDoneMd': 'Completed this week',
  'ya.dispatchScouts': 'Scout {region} · {cost}',
  'ya.academyProspects': 'Academy Prospects',
  'ya.squadSpace': 'First Team {count}/28',
  'ya.noProspects': 'No prospects currently enrolled. Dispatch scouts to recruit young talents.',
  'ya.potRange': 'POT {min}–{max}',
  'ya.promote': 'Promote',

  // Squad Tabs: Advanced Tactics, Medical & Dressing Room
  'squad.tabLineup': 'Lineup',
  'squad.tabTactics': 'Tactics',
  'squad.tabMedical': 'Medical',
  'squad.tabRoom': 'Room',
  'tac.trainingDoneFeedback': 'Tactical session completed! Familiarity +{gain}%.',
  'tac.instBalanced': 'Balanced',
  'tac.instAttack': 'Get Forward',
  'tac.instSupport': 'Support',
  'tac.instDefend': 'Stay Back',
  'tac.instRoam': 'Free Roam',
  'tac.intLight': 'Light',
  'tac.intNormal': 'Normal',
  'tac.intIntense': 'Intense',
  'tac.planTitle': 'Home & Away Tactical Style',
  'tac.familiarityTitle': 'Tactical Familiarity',
  'tac.trainingIntensity': 'Training Intensity',
  'tac.intensityHint': 'Higher intensity builds familiarity faster but adds weekly fatigue and injury risk.',
  'tac.sessionCompleted': 'Tactical Session Done This Matchweek',
  'tac.runSession': 'Run Tactical Training Session',
  'tac.playerInstructions': 'Individual Role Instructions',
  'tac.attackingMentality': 'Attacking Mentality',
  'tac.defensiveLine': 'Defensive Line',
  'tac.pressingIntensity': 'Pressing Intensity',
  'tac.passingStyle': 'Passing Style',
  'tac.teamWidth': 'Team Width',
  'tac.levelLow': 'Low',
  'tac.levelMedium': 'Medium',
  'tac.levelHigh': 'High',
  'tac.passShort': 'Short',
  'tac.passMixed': 'Mixed',
  'tac.passDirect': 'Direct',
  'tac.widthNarrow': 'Narrow',
  'tac.widthBalanced': 'Balanced',
  'tac.widthWide': 'Wide',
  'med.rehabUpdated': 'Medical rehabilitation plan updated.',
  'med.suspendedTag': 'Suspended ({count}M)',
  'med.tiredTag': 'Fatigue {pct}%',
  'med.activeInjuries': 'Active Injuries & Rehab',
  'med.cleanBill': 'Clean bill of health — no injured players right now.',
  'med.matchesOut': '{count} match(es) out',
  'med.reinjuryRisk': 'Relapse {pct}%',
  'med.rehabStandard': 'Standard',
  'med.rehabPhysio': 'Physio €0.35M',
  'med.rehabRush': 'Rush Back',
  'med.fitnessMonitor': 'Squad Fatigue & Sharpness',
  'med.fatigueSharp': 'Fatigue · Sharpness',
  'med.fatigueVal': 'Fatigue {pct}%',
  'med.sharpVal': 'Sharp {pct}%',
  'med.injuryLog': 'Season Injury History',
  'room.captain': 'Club Captain',
  'room.atmosphereTitle': 'Dressing Room Atmosphere',
  'room.clubCaptain': 'Select Club Captain',
  'room.relationshipsTitle': 'Squad Relationships',
  'room.noRelations': 'Play matches together to develop mentorships and on-pitch bonds.',
  'room.kindMentorship': 'Mentorship',
  'room.kindFriendship': 'Friendship',
  'room.kindConflict': 'Friction',

  // Intelligent Transfers: Negotiations, Loans & News
  'transfers.loanedOutFeedback': '{name} loaned out to {club} for 1 season.',
  'transfers.recalledFeedback': 'Loaned player recalled to the first-team squad.',
  'transfers.buyOptionFeedback': 'Buy option exercised — player signed permanently!',
  'transfers.loansTab': 'Loans ({count})',
  'transfers.newsTab': 'News',
  'transfers.negotiationTitle': 'Contract & Transfer Negotiation',
  'transfers.permanentDeal': 'Permanent Transfer',
  'transfers.loanDeal': '1-Season Loan',
  'transfers.loanFee': 'Loan Fee',
  'transfers.transferFee': 'Transfer Fee',
  'transfers.weeklyWage': 'Weekly Wage',
  'transfers.contractYears': 'Contract Length',
  'transfers.signingBonus': 'Signing Bonus',
  'transfers.releaseClause': 'Release Clause',
  'transfers.buyOption': 'Optional Buy Fee',
  'transfers.submitOffer': 'Submit Offer ({total} upfront)',
  'transfers.demandHot': 'HOT',
  'transfers.demandRising': 'RISING',
  'transfers.rivalsInterested': 'Interest: {clubs}',
  'transfers.negotiate': 'Negotiate',
  'transfers.transferRequested': 'Transfer Request',
  'transfers.loanOut': 'Loan Out',
  'transfers.activeLoansTitle': 'Active Loan Deals',
  'transfers.noLoans': 'No active loans in or out. Negotiate a loan-in from Market or loan out a bench player.',
  'transfers.loanInFrom': 'Loaned in from {club}',
  'transfers.loanOutTo': 'On loan at {club}',
  'transfers.recall': 'Recall',
  'transfers.triggerBuy': 'Buy · {fee}',
  'transfers.worldNewsTitle': 'League Transfer News',
  'transfers.noNewsYet': 'AI clubs and your completed signings will appear in the transfer feed after matchdays.',
  'transfers.loanTag': 'Loan',
  'transfers.permanentTag': 'Permanent',

  // Standings compact aliases
  'standings.club': 'Club',
  'standings.p': 'P',
  'standings.gd': 'GD',
  'standings.pts': 'Pts',

  // Setup & Club Manager Identity
  'setup.managerIdentityTitle': 'Manager Identity',
  'setup.managerIdentitySub': 'Required before kickoff',
  'club.secManager': 'Manager Profile',
  'mgr.firstName': 'First Name',
  'mgr.lastName': 'Last Name',
  'mgr.firstNamePlaceholder': 'e.g. Alex',
  'mgr.lastNamePlaceholder': 'e.g. Mercer',
  'mgr.nationality': 'Nationality',
  'mgr.dobOptional': 'Date of Birth (Optional)',
  'mgr.appearance': 'Manager Appearance',
  'mgr.nameRequired': 'Please enter both first name and last name.',
  'mgr.savedNotice': 'Manager profile updated.',
  'mgr.headCoachAt': 'Head Coach · {club}',
  'mgr.cancelEdit': 'Cancel',
  'mgr.editProfile': 'Edit Profile',
  'mgr.reputation': 'Reputation',
  'mgr.repShort': 'Rep {rep}',
  'mgr.editDetailsTitle': 'Edit Manager Identity',
  'mgr.saveChanges': 'Save Changes',
  'mgr.careerStats': 'Career Management Stats',
  'mgr.matches': 'Matches',
  'mgr.winRate': 'Win Rate',
  'mgr.goalsForAgainst': 'Goals For / Against',
  'mgr.playerAwards': 'Squad Major Awards',
  'mgr.careerHistory': 'Season-by-Season History',
  'mgr.noHistoryYet': 'Complete Season 1 to record your first managerial season in history.',

  // Dashboard & League Hub International & Awards
  'dash.intlCups': 'World Cups',
  'dash.view10Cups': '10 Global Cups',
  'dash.globalCupsHint': 'UEFA · AFC · World',
  'dash.globalAwards': 'Global Awards',
  'dash.ballonAndRankings': "Ballon d'Or & Ranks",
  'dash.awardsRaceLive': 'Live season race',
  'league.tabWorldCups': 'Cups',
  'league.tabAwards': 'Awards',
  'league.worldCupsHeader': 'International Competitions',
  'league.awardsHeader': 'Global Football Awards',
  'seasonEnd.awardsCeremonyTitle': 'Annual Awards & Continental Cups',
  'seasonEnd.viewAllAwards': 'View Full Ceremony',

  // International Competitions View
  'intl.stageFinal': 'Final',
  'intl.stageSuperCup': 'Super Cup',
  'intl.stageSF': 'Semi-Final',
  'intl.stageQF': 'Quarter-Final',
  'intl.penalties': 'Penalties',
  'intl.regionEurope': 'Europe (UEFA)',
  'intl.regionAsia': 'Asia (AFC)',
  'intl.regionGlobal': 'Americas & Africa',
  'intl.youTag': 'YOU',
  'intl.seasonLabel': 'Season {season}',
  'intl.seasonChampion': 'Season {season} Champion',
  'intl.winnerPrize': 'Winner Prize',
  'intl.yourStatus': 'Your Status',
  'intl.prizeEarned': 'Prize Earned',
  'intl.recordHolder': 'Record Holders',
  'intl.tabTable': 'Table',
  'intl.tabMatches': 'Matches',
  'intl.tabScorers': 'Scorers',
  'intl.tabHistory': 'History',
  'intl.qfSeedNote': 'Top 8 clubs advance to the two-legged Quarter-Finals.',
  'intl.knockoutBracket': 'Knockout Rounds',
  'intl.leaguePhaseFixtures': 'League Phase Results',
  'intl.noScorersYet': 'Top scorers will appear once matches are played.',
  'intl.goalsUnit': 'G',
  'intl.noHistoryYet': 'No historical winners recorded yet.',
  'intl.priorTitleHolder': 'Historic Champion',
  'intl.runnerUp': 'Runner-up',
  'intl.topScorer': 'Top Scorer',

  // Global Awards & Rankings View
  'awd.tabCeremony': 'Awards',
  'awd.tabRankings': 'Rankings',
  'awd.tabNews': 'Award News',
  'awd.liveRaceSeason': 'S{season} Live Race',
  'awd.ceremonySeason': 'S{season} Ceremony',
  'awd.catAll': 'All (16)',
  'awd.catEurope': 'Europe',
  'awd.catAsia': 'Asia',
  'awd.catGlobal': 'Global',
  'awd.projectedLeader': 'Projected Leader',
  'awd.officialWinner': 'Official Winner',
  'awd.topFinalists': 'Top 3 Finalists',
  'awd.hideNominees': 'Hide Nominees',
  'awd.allNominees': 'Top 5 Nominees',
  'awd.noNewsYet': 'Official award ceremony headlines will appear at the end of the season.',
  'rank.world': 'World Top 10',
  'rank.europe': 'Europe',
  'rank.asia': 'Asia',
  'rank.africa': 'Africa',
  'rank.southAmerica': 'South America',
  'rank.northAmerica': 'North America',
  'rank.young': 'Best U21',
  'rank.title': 'Global Player Rankings',

  // Player Career Achievements Sheet
  'plAch.profileBtn': 'Profile',
  'plAch.careerApps': 'Apps',
  'plAch.careerGoals': 'Goals',
  'plAch.careerAssists': 'Assists',
  'plAch.avgRating': 'Avg Rating',
  'plAch.peakOvr': 'Peak OVR',
  'plAch.honoursTitle': 'Career Honours & Trophies',
  'plAch.leagueTitles': 'League Titles',
  'plAch.uclTitles': 'Champions League',
  'plAch.intlTrophies': 'Intl Trophies',
  'plAch.bestPlayer': 'Best Player Awards',
  'plAch.goldenBoots': 'Golden Boots',
  'plAch.totalAwards': 'Total Awards',
  'plAch.awardsHistory': 'Individual Awards Won',
  'plAch.noAwardsYet': 'No major individual awards won yet in this career.',
  'plAch.personalRecords': 'Personal Career Records',
} as const;

export type TranslationKey = keyof typeof EN_DICT;

export const FA_DICT: Record<TranslationKey, string> = {
  // Brand & Language Picker
  'app.name': 'Orange Socor- OS',
  'app.tagline': 'شبیه‌ساز مربیگری فوتبال',
  'lang.chooseTitle': 'زبان خود را انتخاب کنید',
  'lang.chooseSubtitle': 'زبان رابط کاربری و گزارش زنده مسابقات را انتخاب کنید. هر زمان می‌توانید در تنظیمات باشگاه آن را تغییر دهید.',
  'lang.english': 'English (انگلیسی)',
  'lang.englishDesc': 'چیدمان چپ‌به‌راست · منوها و گزارش انگلیسی',
  'lang.persian': 'فارسی',
  'lang.persianDesc': 'چیدمان راست‌به‌چپ · گزارش زنده و منوهای فارسی',
  'lang.label': 'زبان بازی',
  'lang.switchToFa': 'فارسی',
  'lang.switchToEn': 'EN',
  'lang.switchAria': 'تغییر زبان',

  // Navigation & App Bar
  'nav.home': 'خانه',
  'nav.squad': 'ترکیب',
  'nav.league': 'لیگ',
  'nav.market': 'نقل‌وانتقالات',
  'nav.club': 'باشگاه',
  'nav.mobileAria': 'منوی اصلی',
  'topbar.mdLive': 'هفته {md} زنده',
  'topbar.verdict': 'پایان فصل',
  'topbar.playMd': 'بازی هفته {md}',

  // Theme
  'theme.switchLight': 'تغییر به تم روشن',
  'theme.switchDark': 'تغییر به تم تیره',
  'theme.dark': 'حالت تیره',
  'theme.light': 'حالت روشن',
  'theme.appearance': 'نمای ظاهری',

  // Career Setup
  'setup.resumeCareer': 'ادامه کریر · فصل {season} · هفته {md} از ۱۸',
  'setup.pickClub': 'باشگاه خود را انتخاب کنید',
  'setup.intro': '۶ لیگ معتبر · ۶۰ باشگاه واقعی · ترکیب ۲۱ نفره · برای پیش‌نمایش روی هر تیم ضربه بزنید',
  'setup.leagueAria': 'انتخاب لیگ',
  'setup.clubAria': 'انتخاب باشگاه',
  'setup.leagueClubs': 'تیم‌های {league}',
  'setup.budgetOvr': 'بودجه و قدرت',
  'setup.ovr': 'قدرت',
  'setup.closePreview': 'بستن پیش‌نمایش باشگاه',
  'setup.clubPreviewAria': 'پیش‌نمایش {club}',
  'setup.squadOvr': 'قدرت تیم',
  'setup.budget': 'بودجه',
  'setup.squad': 'بازیکنان',
  'setup.boardObjective': 'هدف هیئت‌مدیره',
  'setup.bonus': 'پاداش {amount}',
  'setup.keyLeaders': 'ستاره‌های کلیدی تیم',
  'setup.ageUnit': '{age} سال',
  'setup.startCareer': 'شروع مربیگری در {club}',

  // Dashboard
  'dash.seasonComplete': 'پایان فصل {season} · {league}',
  'dash.finished': 'رتبه {rank} ({pts} امتیاز)',
  'dash.reviewVerdict': 'ارزیابی هیئت‌مدیره و جوایز را بررسی کنید و آماده فصل {nextSeason} شوید.',
  'dash.viewVerdict': 'مشاهده ارزیابی فصل',
  'dash.seasonMd': 'فصل {season} · هفته {md} از ۱۸',
  'dash.homeOvr': 'میزبان · قدرت {ovr}',
  'dash.awayOvr': 'میهمان · قدرت {ovr}',
  'dash.vs': 'مقابل',
  'dash.kickOff': 'شروع مسابقه هفته {md}',
  'dash.editLineup': 'تنظیم ترکیب (\u2066{formation}\u2069 · {mentality})',
  'dash.shortcutsAria': 'میانبرهای وضعیت باشگاه',
  'dash.leaguePosition': 'رتبه در جدول',
  'dash.ptsShort': '{pts} امتیاز',
  'dash.target': 'هدف: {objective}',
  'dash.transferBudget': 'بودجه نقل‌وانتقالات',
  'dash.tapMarket': 'ورود به بازار بازیکنان',
  'dash.startingXI': 'ترکیب اصلی',
  'dash.lineBreakdown': 'حمله {att} · میانی {mid} · دفاع {def}',
  'dash.recentForm': 'فرم اخیر',
  'dash.noMatchesYet': 'هنوز مسابقه‌ای انجام نشده',
  'dash.viewFixtures': 'مشاهده برنامه و نتایج',
  'dash.teamHarmony': 'هماهنگی تیم · {tier}',
  'dash.harmonyNext': 'میانگین {months} ماه · بعدی: {next}',
  'dash.snapshot': 'صدر جدول {league}',
  'dash.fullTable': 'جدول کامل',
  'dash.colClub': 'باشگاه',
  'dash.colP': 'بازی',
  'dash.colGD': 'تفاضل',
  'dash.colPts': 'امتیاز',
  'dash.colForm': 'فرم',
  'dash.clubTopScorers': 'گلزنان برتر باشگاه',
  'dash.leagueLeaders': 'برترین‌های لیگ',
  'dash.goalsShort': '{g} گل',
  'dash.assistsShort': '{a} پاس',
  'dash.recentResults': 'نتایج اخیر',
  'dash.allFixtures': 'همه بازی‌ها',
  'dash.mdShort': 'هـ{md}',

  // Tactics
  'tactics.formation': 'سیستم بازی',
  'tactics.mentality': 'نگرش تاکتیکی',
  'tactics.ovr': 'کل',
  'tactics.att': 'حمله',
  'tactics.mid': 'میانی',
  'tactics.def': 'دفاع',
  'tactics.bestXI': 'بهترین ۱۱',
  'tactics.teamHarmony': 'هماهنگی تیم',
  'tactics.harmonyScore': '{score}% · {tier} (+{bonus} قدرت)',
  'tactics.swapLabel': 'جابه‌جایی:',
  'tactics.cancel': 'انصراف',
  'tactics.cancelSwap': 'لغو جابه‌جایی',
  'tactics.pitchAria': 'زمین تاکتیکی ترکیب اصلی',
  'tactics.startingXITitle': 'ترکیب اصلی (\u2066{formation}\u2069)',
  'tactics.tapTarget': 'بازیکن مقصد را لمس کنید',
  'tactics.tapAny': 'برای جابه‌جایی ضربه بزنید',
  'tactics.startingXICount': 'ترکیب اصلی (۱۱)',
  'tactics.tapToSwap': 'ضربه برای تعویض',
  'tactics.benchCount': 'نیمکت و ذخیره‌ها ({count})',
  'tactics.totalCount': 'مجموع {count} نفر',
  'tactics.subSlot': 'ذخیره {num}',
  'tactics.fit': 'تناسب {eff}',
  'tactics.bench': 'نیمکت',
  'tactics.cancelPlayer': 'انصراف ({name})',
  'tactics.selectSwapAria': 'انتخاب {name} ({slot}) برای جابه‌جایی',
  'tactics.pitchSlotAria': 'پست {slot}: {name}، قدرت {eff}',
  'tactics.tier1m': '+۱ ماه',
  'tactics.tier6m': '+۶ ماه',
  'tactics.tier1y': '+۱ سال',
  'tactics.tier2y': '+۲ سال',

  // League Hub, Standings & Fixtures
  'league.seasonObjective': 'فصل {season} · هدف: {objective}',
  'league.tabTable': 'جدول',
  'league.tabFixtures': 'برنامه بازی‌ها',
  'league.tabScorers': 'گلزنان',
  'standings.legendChamp': 'اول: قهرمان',
  'standings.legendCont': 'دوم تا سوم: سهمیه قاره‌ای',
  'standings.legendRel': 'نهم و دهم: سقوط',
  'standings.tapProfile': 'ضربه برای پروفایل تیم',
  'standings.viewProfileAria': 'مشاهده پروفایل {club}',
  'standings.apps': '{a} پاس · {apps} بازی',
  'fixtures.prevMd': 'هفته قبل',
  'fixtures.nextMd': 'هفته بعد',
  'fixtures.selectMd': 'انتخاب هفته',
  'fixtures.mdOf18': 'هفته {md} از ۱۸',
  'fixtures.showingMyClub': 'نمایش: فقط بازی‌های تیم من (ضربه برای همه)',
  'fixtures.filterMyClub': 'فیلتر: فقط برنامه بازی‌های باشگاه من',
  'fixtures.matchday': 'هفته {md}',
  'fixtures.fullTime': 'پایان بازی',
  'fixtures.upcoming': 'پیش‌رو',
  'fixtures.statsLine': 'شوت {hs}–{as} · در چارچوب {hot}–{aot} · مالکیت {hp}%–{ap}%',
  'fixtures.scorers': 'گلزنان:',

  // Live Match
  'match.header': 'هفته {md} · {stadium}',
  'match.fullTime90': 'پایان بازی · دقیقه ۹۰',
  'match.youHome': 'شما (میزبان)',
  'match.home': 'میزبان',
  'match.youAway': 'شما (میهمان)',
  'match.away': 'میهمان',
  'match.noisePct': 'هیجان {pct}%',
  'match.muteAria': 'قطع صدای ورزشگاه',
  'match.unmuteAria': 'وصل صدای ورزشگاه',
  'match.openMixerAria': 'باز کردن تنظیمات صدای مسابقه',
  'match.audio': 'صدا',
  'match.audioMixerAria': 'میکسر صدای روز مسابقه',
  'match.statsAria': 'آمار زنده مسابقه',
  'match.statsTitle': 'آمار مسابقه',
  'match.possession': 'مالکیت توپ',
  'match.totalShots': 'مجموع شوت‌ها',
  'match.shotsOnTarget': 'شوت در چارچوب',
  'match.expectedGoals': 'امید گل (xG)',
  'match.commentaryAria': 'رویدادهای دقیقه به دقیقه مسابقه',
  'match.liveCommentary': 'اتفاقات زنده مسابقه',
  'match.eventsCount': '{count} رویداد',
  'match.pause': 'توقف',
  'match.resume': 'ادامه',
  'match.speed1x': 'سرعت ۱x',
  'match.speed3x': 'سرعت ۳x',
  'match.speedToggleAria': 'سرعت مسابقه {speed}x — لمس برای تغییر به {next}x',
  'match.skip': 'رد کردن',
  'match.skipAria': 'رفتن به پایان بازی',
  'match.commitContinue': 'ثبت نتیجه و ادامه',
  'match.initialMoodAway': 'جو سنگین در {stadium} · تشویق جایگاه میهمان',
  'match.initialMoodHome': 'ورزشگاه {stadium} آماده سوت آغاز',

  // Transfers
  'transfers.title': 'بازار نقل‌وانتقالات',
  'transfers.budgetLabel': 'بودجه',
  'transfers.harmonyLabel': 'هماهنگی',
  'transfers.retiredCount': '{count} شماره بایگانی',
  'transfers.weeklyRefresh': 'بروزرسانی هفتگی',
  'transfers.buyTab': 'خرید ({count})',
  'transfers.sellTab': 'فروش ({count})',
  'transfers.searchPlaceholder': 'جستجوی بازیکن یا باشگاه...',
  'transfers.searchAria': 'جستجو در بازار نقل‌وانتقالات',
  'transfers.clearSearch': 'پاک کردن جستجو',
  'transfers.dismiss': 'بستن پیام',
  'transfers.noTargets': 'بازیکنی با این فیلتر پیدا نشد. پس از بازی هفته جدید لیست استعدادیابی بروزرسانی می‌شود.',
  'transfers.sign': 'خرید',
  'transfers.sell': 'فروش',
  'transfers.signAria': 'خرید {name}',
  'transfers.sellAria': 'فروش {name}',
  'transfers.signedFeedback': '{name} با موفقیت به {club} پیوست.',
  'transfers.soldFeedback': '{name} فروخته شد و مبلغ به بودجه اضافه گردید.',
  'transfers.perWeek': '{amount} در هفته',

  // Club Hub & Operations
  'club.hub': 'مرکز باشگاه',
  'club.secFinances': 'امور مالی و تراکنش‌ها',
  'club.secStadium': 'ورزشگاه و بلیت‌فروشی',
  'club.secSponsors': 'اسپانسرها و فروش پیراهن',
  'club.secEvents': 'رویدادهای ورزشگاه',
  'club.secHof': 'تالار افتخارات و شماره‌ها',
  'club.secHistory': 'هماهنگی و تاریخچه',
  'club.secAudio': 'صدای روز مسابقه',
  'club.budget': 'بودجه',
  'club.netWeek': 'تراز هفتگی',
  'club.trophies': 'جام‌ها',
  'club.titlesCount': '{count} جام',
  'club.board': 'هیئت‌مدیره:',
  'club.groupCommercial': 'عملیات و درآمدزایی',
  'club.groupLegacy': 'افتخارات و فرهنگ باشگاه',
  'club.groupPreferences': 'تنظیمات برنامه',
  'club.recordsPayroll': '{count} تراکنش · دستمزد \u2066{amount}\u2069/هفته',
  'club.stadiumSummary': 'سطح {lv} ({cap} صندلی) · {tier} \u2066€{price}\u2069',
  'club.sponsorSummary': '{brand} ({years} فصل باقی) · فروشگاه سطح {lv}',
  'club.eventsSeasonDone': 'در فصل جدید باز می‌شود',
  'club.eventsOpen': '۱ نوبت رویداد آزاد برای هفته {md}',
  'club.eventsBooked': 'رزرو شده برای هفته {md}',
  'club.hofTitle': 'تالار افتخارات و پیراهن‌های بایگانی',
  'club.hofSummary': '{legends} اسطوره · {retired} شماره بایگانی',
  'club.harmonyHistoryTitle': 'هماهنگی تیم و تاریخچه فصل‌ها',
  'club.harmonyHistorySummary': 'هماهنگی {score}% (+{bonus} قدرت) · {seasons} فصل',
  'club.audioMuted': 'بی‌صدا',
  'club.audioCrowd': 'تماشاگر {pct}%',
  'club.startNewCareer': 'شروع کریر جدید',
  'club.resetSave': 'حذف ذخیره',
  'club.resetConfirmText': 'آیا ذخیره فعلی باشگاه {club} پاک شود و به صفحه انتخاب تیم برگردید؟',
  'club.keepPlaying': 'ادامه بازی',
  'club.confirmReset': 'تایید و شروع مجدد',
  'club.stadiumInfra': 'زیرساخت ورزشگاه',
  'club.lvOf5': 'سطح {lv} از ۵',
  'club.seatCapacity': 'ظرفیت صندلی',
  'club.facilityTier': 'رده امکانات',
  'club.expandDesc': 'توسعه به {cap} صندلی (+۲۲٪ ظرفیت و +۲۵٪ سود رویدادها).',
  'club.upgradeToLv': 'ارتقا به سطح {lv} · {cost}',
  'club.maxStadium': 'ورزشگاه به حداکثر سطح جهانی (سطح ۵) رسیده است.',
  'club.ticketPricing': 'قیمت بلیت و تقاضا',
  'club.nextHome': 'بازی خانگی بعدی: هفته {md} مقابل {opp}',
  'club.seasonGateForecast': 'پیش‌بینی درآمد بلیت‌فروشی',
  'club.matchFactor': 'عامل جذابیت بازی',
  'club.projectedAttendance': 'تماشاگر پیش‌بینی‌شده',
  'club.projectedHomeGate': 'درآمد بلیت‌فروشی',
  'club.matchweekAvail': 'ظرفیت برگزاری در هفته جاری',
  'club.eventsOffseason': 'پایان فصل — برای برگزاری رویداد فصل جدید را شروع کنید',
  'club.eventsBookedNext': 'در هفته {md} برگزار شد · نوبت بعدی هفته {nextMd}',
  'club.hosted': 'برگزار شده',
  'club.noCost': 'بدون هزینه',
  'club.cost': 'هزینه {amount}',
  'club.netProfit': 'سود خالص +{amount}',
  'club.host': 'برگزاری',
  'club.hostAria': 'برگزاری {title}',
  'club.harmonyNew': 'جدید',
  'club.seasonHistory': 'تاریخچه فصل‌های مربیگری',
  'club.trophiesCount': '{count} جام',
  'club.noHistory': 'فصل‌های پایان‌یافته، رتبه‌های لیگ و جام‌های کسب‌شده اینجا ثبت می‌شوند.',
  'club.seasonRank': 'فصل {season} · رتبه {rank}',
  'club.historyDetail': '{league} · {w} برد - {d} مساوی - {l} باخت · ارزیابی: {verdict}',
  'club.fbStadiumExpanded': 'ورزشگاه {stadium} به سطح {lv} ارتقا یافت ({cap} صندلی).',
  'club.fbTicketSet': 'قیمت بلیت روی بسته {tier} (€{price}) تنظیم شد.',
  'club.fbEventHosted': 'رویداد «{title}» برگزار شد! سود خالص +{amount} به بودجه اضافه گردید.',
  'club.fbSponsorSigned': 'قرارداد {seasons} فصله با {brand} امضا شد (پاداش خالص {bonus}).',
  'club.fbCommercialUpgraded': '{label} به سطح {lv} ارتقا یافت.',
  'club.fbInducted': '{name} وارد تالار افتخارات {club} شد!',
  'club.fbRetired': 'پیراهن شماره {num} برای همیشه در باشگاه {club} بایگانی شد.',

  // Finances
  'fin.summaryAria': 'خلاصه مالی',
  'fin.availableBudget': 'بودجه در دسترس',
  'fin.commercialWk': 'درآمد تجاری هفتگی',
  'fin.weeklyWages': 'دستمزد هفتگی',
  'fin.seasonNetCash': 'تراز نقدی فصل',
  'fin.filterAria': 'فیلتر تراکنش‌ها',
  'fin.all': 'همه',
  'fin.income': 'درآمدها',
  'fin.expenses': 'هزینه‌ها',
  'fin.ledgerTitle': 'دفتر تراکنش‌ها',
  'fin.entriesCount': '{count} مورد',
  'fin.empty': 'درآمد بلیت‌فروشی، اسپانسرها، دستمزدها و نقل‌وانتقالات اینجا نمایش داده می‌شوند.',

  // Sponsors
  'spon.activePartner': 'اسپانسر اصلی پیراهن · {industry}',
  'spon.yrLeft': '{rem} از {total} فصل باقی',
  'spon.expired': 'منقضی شده',
  'spon.weeklyBase': 'پایه هفتگی',
  'spon.winBonus': 'پاداش برد',
  'spon.totalComWk': 'کل تجاری/هفته',
  'spon.seasonGoal': 'هدف فصل:',
  'spon.tabDeals': 'قراردادهای اسپانسر ({count})',
  'spon.tabFacilities': 'فروشگاه و جایگاه VIP',
  'spon.negotiateTerm': 'مدت قرارداد اسپانسری',
  'spon.longerDealsHint': 'قرارداد بلندمدت‌تر پاداش بیشتری دارد',
  'spon.seasonUnit': '{count} فصل',
  'spon.seasonsUnit': '{count} فصل',
  'spon.buyoutWarning': 'تغییر زودهنگام اسپانسر شامل جریمه فسخ {fee} از پاداش امضا است.',
  'spon.active': 'فعال',
  'spon.signTerm': 'امضا {term} فصل',
  'spon.signBonus': 'پاداش امضا',
  'spon.weeklyWin': 'هفتگی / برد',
  'spon.megastoreTitle': 'فروشگاه رسمی و پیراهن',
  'spon.megastoreDesc': 'فروش جهانی پیراهن و درآمد تجاری هفتگی را افزایش می‌دهد (+۴۵٪ در هر سطح).',
  'spon.upgradeMerch': 'ارتقای فروشگاه به سطح {lv} · {cost}',
  'spon.maxMerch': 'فروشگاه رسمی به حداکثر سطح ۵ رسیده است.',
  'spon.hospitalityTitle': 'جایگاه‌های ویژه VIP',
  'spon.hospitalityDesc': 'درآمد سوئیت‌های شرکتی و بلیت‌فروشی خانگی را افزایش می‌دهد (+۱۴٪ در هر سطح).',
  'spon.upgradeHosp': 'ارتقای جایگاه VIP به سطح {lv} · {cost}',
  'spon.maxHosp': 'جایگاه‌های VIP به حداکثر سطح ۵ رسیده است.',

  // Hall of Fame
  'hof.retiredTitle': 'شماره‌های بایگانی‌شده',
  'hof.lockedCount': '{count} قفل‌شده',
  'hof.noRetired': 'هنوز شماره‌ای در باشگاه {club} بایگانی نشده است. می‌توانید پیراهن اسطوره‌های باشگاه را در پایین بایگانی کنید.',
  'hof.retired': 'بایگانی‌شده',
  'hof.tabLegends': 'اسطوره‌های باشگاه ({count})',
  'hof.tabInduct': 'تجلیل از ترکیب فعلی',
  'hof.peak': 'اوج {ovr}',
  'hof.apps': 'بازی',
  'hof.goals': 'گل',
  'hof.assists': 'پاس گل',
  'hof.trophies': 'جام',
  'hof.permanentlyRetired': 'پیراهن شماره {num} برای همیشه بایگانی شد',
  'hof.retireShirt': 'بایگانی شماره {num}',
  'hof.inductTitle': 'ورود بازیکنان فعلی به تالار افتخارات',
  'hof.inductDesc': 'بازیکنان با بیش از ۱۰ بازی، ۸ اثرگذاری روی گل، ۱۲ ماه وفاداری یا قهرمانی واجد شرایط می‌شوند.',
  'hof.legend': 'اسطوره',
  'hof.locked': 'قفل',
  'hof.induct': 'ثبت اسطوره',
  'hof.inductAndRetire': 'ثبت و بایگانی #{num}',

  // Audio Settings
  'audio.masterTitle': 'صدای طبیعی ورزشگاه',
  'audio.allMuted': 'تمام کانال‌های صدای ورزشگاه قطع است',
  'audio.activeSummary': 'فعال · تماشاگر {crowd}% · افکت {sfx}%',
  'audio.muted': 'بی‌صدا',
  'audio.soundOn': 'صدا روشن',
  'audio.preview': 'تست صدای طبیعی ورزشگاه',
  'audio.reset': 'بازنشانی',
  'audio.resetAria': 'بازنشانی تنظیمات صدا',
  'audio.chCrowd': 'تماشاگران ورزشگاه',
  'audio.chCrowdHint': 'شعار میزبان و میهمان، تشویق، هیجان گل، حسرت و سوت اعتراض',
  'audio.chReferee': 'داور',
  'audio.chRefereeHint': 'سوت آغاز، خطا، ضربه آزاد، پنالتی، پایان نیمه و سوت پایان',
  'audio.chPlayers': 'صدای بازیکنان',
  'audio.chPlayersHint': 'فریادها، هماهنگی درون زمین، اعتراض و شادی گل بازیکنان',
  'audio.chSfx': 'توپ و افکت‌های بازی',
  'audio.chSfxHint': 'ضربه به توپ، پاس، تکل، مهار دروازه‌بان و برخورد به تیر دروازه',

  // Team Profile
  'prof.backToLeague': 'بازگشت به لیگ',
  'prof.leagueTable': 'جدول لیگ',
  'prof.notFound': 'پروفایل این باشگاه بارگذاری نشد.',
  'prof.teamProfile': '{short} · پروفایل باشگاه',
  'prof.yourClub': 'باشگاه شما',
  'prof.table': 'رتبه',
  'prof.record': 'کارنامه',
  'prof.played': '{count} بازی',
  'prof.goals': 'گل‌ها',
  'prof.rep': 'اعتبار',
  'prof.tabOverview': 'نمای کلی',
  'prof.tabSquad': 'ترکیب',
  'prof.tabStats': 'آمار',
  'prof.tabClub': 'اطلاعات',
  'prof.stadium': 'ورزشگاه',
  'prof.financialStatus': 'وضعیت مالی',
  'prof.squadVal': 'ارزش تیم {amount}',
  'prof.reputation': 'اعتبار باشگاه',
  'prof.manager': 'سرمربی: {name}',
  'prof.keyPosLeaders': 'بهترین‌های هر خط',
  'prof.bestByLine': 'برترین پست‌ها',
  'prof.bestAtt': 'بهترین مهاجم',
  'prof.bestMid': 'بهترین هافبک',
  'prof.bestDef': 'بهترین مدافع',
  'prof.bestGk': 'بهترین دروازه‌بان',
  'prof.highestRated': 'بازیکنان با بیشترین قدرت',
  'prof.top5Ovr': '۵ بازیکن برتر',
  'prof.goalsPlaymaking': 'آقای گل و پاس گل',
  'prof.topScorers': 'برترین گلزنان',
  'prof.mostAssists': 'بیشترین پاس گل',
  'prof.tacticalIdentity': 'هویت تاکتیکی',
  'prof.playersCount': '{count} بازیکن',
  'prof.subsCount': '{count} ذخیره',
  'prof.tapInspect': 'برای جزئیات ضربه بزنید',
  'prof.subsDepth': 'ذخیره‌ها و عمق ترکیب ({count})',
  'prof.reserves': 'نیمکت',
  'prof.squadStrength': 'قدرت خطوط و هماهنگی',
  'prof.avgRating': 'میانگین قدرت',
  'prof.avgAge': 'میانگین سنی',
  'prof.chemistry': 'هماهنگی',
  'prof.attack': 'خط حمله',
  'prof.midfield': 'خط میانی',
  'prof.defence': 'خط دفاع',
  'prof.seasonMatchStats': 'آمار مسابقات فصل',
  'prof.matchesCount': '{count} بازی',
  'prof.cleanSheets': 'کلین‌شیت',
  'prof.avgPoss': 'میانگین مالکیت',
  'prof.goalsPerMatch': 'گل در هر بازی',
  'prof.concededPerMatch': 'گل خورده / بازی',
  'prof.shotsPerMatch': 'شوت در هر بازی',
  'prof.harmonyTier': 'سطح هماهنگی تیم',
  'prof.recentForm5': 'فرم ۵ بازی اخیر',
  'prof.noneYet': 'ثبت نشده',
  'prof.playMd1': 'پس از انجام هفته اول، نتایج و فرم اخیر تیم اینجا ثبت می‌شود.',
  'prof.heritage': 'تاریخچه و مدیریت باشگاه',
  'prof.currentManager': 'سرمربی فعلی',
  'prof.foundedCity': 'تاسیس · شهر',
  'prof.majorTrophies': 'افتخارات و جام‌های رسمی',
  'prof.totalMajor': 'مجموع {count}',
  'prof.league': 'لیگ داخلی',
  'prof.domesticCups': 'جام حذفی',
  'prof.european': 'اروپایی',
  'prof.careerTitlesWon': '+{count} قهرمانی لیگ در این کریر',
  'prof.bestPerformers': 'آماده‌ترین بازیکنان فصل',
  'prof.legendsHof': 'اسطوره‌ها و تالار افتخارات',
  'prof.retiredLabel': 'بایگانی:',
  'prof.noLegends': 'هنوز اسطوره‌ای ثبت نشده است.',
  'prof.shirtRetired': 'پیراهن بایگانی‌شده',
  'prof.legendStats': '{apps} بازی · {goals} گل · {assists} پاس گل · {trophies} جام',

  // Season End
  'seasonEnd.header': 'پایان فصل {season} · {league}',
  'seasonEnd.finished': '{club} در رتبه {rank} قرار گرفت',
  'seasonEnd.points': 'امتیاز',
  'seasonEnd.record': 'عملکرد',
  'seasonEnd.goalDiff': 'تفاضل گل',
  'seasonEnd.totalBonus': 'مجموع پاداش پایان فصل',
  'seasonEnd.champion': 'قهرمان لیگ',
  'seasonEnd.goldenBoot': 'آقای گل لیگ',
  'seasonEnd.goalsParen': '{name} ({goals} گل)',
  'seasonEnd.sponsorMet': 'هدف اسپانسر محقق شد',
  'seasonEnd.sponsorMissed': 'هدف اسپانسر محقق نشد',
  'seasonEnd.boardVerdict': 'تصمیم هیئت‌مدیره:',
  'seasonEnd.verdictPassed': 'هدف فصل محقق شد',
  'seasonEnd.verdictWarning': 'پایین‌تر از هدف — اخطار',
  'seasonEnd.verdictSacked': 'اخطار نهایی هیئت‌مدیره',
  'seasonEnd.startNext': 'شروع فصل {season} (افزایش ۱ سال سن تیم)',
  'seasonEnd.inspectTable': 'بررسی جدول نهایی',

  // Retirement System
  'retire.sectionTitle': 'اخبار بازنشستگی و آینده بازیکنان',
  'retire.considering': 'این بازیکن در حال بررسی بازنشستگی است.',
  'retire.oneMore': 'این بازیکن می‌خواهد یک فصل دیگر بازی کند.',
  'retire.announced': 'این بازیکن بازنشستگی خود را در پایان فصل اعلام کرده است.',
  'retire.tagConsidering': 'در فکر بازنشستگی',
  'retire.tagOneMore': 'یک فصل دیگر',
  'retire.tagRetiring': 'بازنشستگی پایان فصل',
  'retire.seasonEndTitle': 'بازنشستگی‌ها و تصمیمات پایان فصل',
  'retire.retiringAfterSeason': 'خداحافظی در پایان فصل {season} · بررسی ورود به تالار افتخارات',
  'retire.continuingNextSeason': 'تصمیم به ادامه بازی برای یک فصل دیگر',
  'retire.retiredLegendsTitle': 'بازیکنان بازنشسته‌شده باشگاه',
  'retire.legendaryBadge': 'تقدیر اسطوره‌ای',
  'retire.retiredAgeSeason': 'بازنشستگی در {age} سالگی · فصل {season}',

  // Match Speed & Commentary Sync
  'match.speedLabel': 'سرعت مسابقه',
  'match.speedSlow': 'آهسته',
  'match.speedNormal': 'عادی',
  'match.speedFast': 'سریع',
  'match.speedCustom': 'دلخواه',
  'match.speedSlowHint': 'سرعت آرام برای دنبال کردن دقیق صحنه‌ها و واکنش سکوها',
  'match.speedNormalHint': 'تعادل استاندارد میان جریان بازی و فضای طبیعی ورزشگاه',
  'match.speedFastHint': 'شبیه‌سازی سریع‌تر با تمرکز بر صحنه‌های حساس',
  'match.speedCustomHint': 'سرعت دلخواه ({sec} ثانیه به ازای هر دقیقه بازی)',
  'match.customSpeedSliderAria': 'تنظیم دستی سرعت مسابقه',
  'match.customSlower': 'آهسته‌تر',
  'match.customFaster': 'سریع‌تر',
  'match.liveTactics': 'تاکتیک',
  'match.liveTacticsTitle': 'تغییر تاکتیک حین مسابقه',
  'match.tacticsControlTitle': 'تاکتیک زنده مسابقه',
  'match.mdVenue': 'هفته {md} · {stadium}',
  'match.fullTime': "پایان بازی · ۹۰'",
  'ref.summaryExcellent': 'قضاوت عالی',
  'ref.summarySolid': 'قضاوت مطمئن',
  'ref.summaryMixed': 'تصمیمات دوگانه',
  'ref.summaryControversial': 'قضاوت جنجالی',

  // Dashboard Pulse
  'dash.pulseFans': 'هواداران',
  'dash.pulseValue': 'ارزش باشگاه',
  'dash.pulseHealth': 'پزشکی',
  'dash.pulseFit': 'کاملاً آماده',
  'dash.pulseInjured': '{count} مصدوم',

  // Club Hub Additions
  'club.secGrowth': 'ارزش و اعتبار باشگاه',
  'club.secFans': 'هواداران و دربی‌ها',
  'club.secAcademy': 'آکادمی جوانان',
  'club.growthSummary': '{val} · اعتبار {rep}/۱۰۰ · تمرین سطح {lv}',
  'club.academySummary': '{count} استعداد · امکانات سطح {lv}',
  'club.fansSummary': 'رضایت {sat}% · {rivals} رقابت حساس',

  // Smart Referee Report
  'ref.reportTitle': 'ارزیابی عملکرد داور',
  'ref.verdictExcellent': 'قضاوت عالی',
  'ref.verdictSolid': 'قضاوت مطمئن',
  'ref.verdictMixed': 'تصمیمات دوگانه',
  'ref.verdictControversial': 'قضاوت جنجالی',
  'ref.yellows': 'کارت زرد',
  'ref.reds': 'کارت قرمز',
  'ref.pens': 'پنالتی',
  'ref.var': 'VAR',

  // Complete Club History & Legacy
  'hist.trophyCabinet': 'ویترین افتخارات باشگاه',
  'hist.totalHonours': '{count} جام رسمی',
  'hist.domesticTitles': 'داخلی',
  'hist.intlTitles': 'بین‌المللی',
  'hist.yourTitles': 'دوران شما',
  'hist.recordsBook': 'کتاب رکوردهای باشگاه',
  'hist.biggestWin': 'بهترین برد',
  'hist.winStreak': 'برد پیاپی',
  'hist.unbeatenRun': 'شکست‌ناپذیری',
  'hist.currentStreak': 'فعلی {count}',
  'hist.allTimeLeaders': 'برترین‌های تاریخ باشگاه',
  'hist.activeTag': 'فعال',
  'hist.historicalManagers': 'آرشیو سرمربیان تاریخ',
  'hist.clubRecordsValuation': 'ارزش باشگاه و رکوردها',

  // Fan Culture & Rivalries
  'fans.moodEcstatic': 'سرشار از هیجان',
  'fans.moodHappy': 'راضی و خوشحال',
  'fans.moodContent': 'آرام و امیدوار',
  'fans.moodRestless': 'نگران و منتقد',
  'fans.moodProtesting': 'معترض',
  'fans.expTitle': 'قهرمانی',
  'fans.expEurope': 'سهمیه اروپا',
  'fans.expMidtable': 'میانه جدول',
  'fans.expSurvival': 'بقا در لیگ',
  'fans.protestTitle': 'اعتراض هواداران فعال است',
  'fans.protestDesc': 'هواداران نسبت به نتایج ضعیف یا قیمت بالای بلیت معترض‌اند. با بردهای مهم یا کاهش قیمت بلیت اعتماد را بازگردانید.',
  'fans.cultureTitle': 'رضایت و وفاداری هواداران',
  'fans.satisfaction': 'رضایت هواداران',
  'fans.loyalty': 'وفاداری',
  'fans.supporters': 'جمعیت هوادار',
  'fans.expectations': 'انتظار سکوها',
  'fans.recentReactions': 'واکنش‌های اخیر هواداران',
  'fans.noReactionsYet': 'نتایج بازی‌ها، دربی‌ها، نقل‌وانتقالات و قیمت بلیت واکنش هواداران را اینجا ثبت می‌کند.',
  'rivals.title': 'رقابت‌های سنتی و دربی‌ها',
  'rivals.noneYet': 'هنوز رقابت مستقیمی ثبت نشده است. نبردهای حساس بالای جدول می‌تواند رقابت‌های جدید بسازد.',
  'rivals.historical': 'دربی تاریخی',
  'rivals.emergent': 'رقابت جدید',
  'rivals.intensity': 'حساسیت',
  'rivals.wins': 'برد',
  'rivals.draws': 'مساوی',
  'rivals.losses': 'باخت',
  'rivals.goals': 'گل‌ها',
  'rivals.recentMeetings': 'تقابل‌های اخیر',

  // Club Growth & Reputation
  'growth.trainingUpgraded': 'مجموعه تمرینی به سطح {lv} ارتقا یافت!',
  'growth.valuation': 'ارزش کل باشگاه',
  'growth.valuationDesc': 'محاسبه‌شده بر اساس ارزش بازار بازیکنان، ورزشگاه، مجموعه تمرینی، آکادمی، اعتبار برند و نقدینگی باشگاه.',
  'growth.financialStability': 'ثبات مالی',
  'growth.reputationProfile': 'شاخص اعتبار باشگاه',
  'growth.domesticRep': 'اعتبار داخلی',
  'growth.internationalRep': 'اعتبار بین‌المللی',
  'growth.overallRep': 'اعتبار کلی باشگاه',
  'growth.repImpactHint': 'اعتبار بالاتر اسپانسرهای جهانی را آزاد می‌کند، جذب ستاره‌ها را آسان‌تر می‌سازد و هواداران بیشتری می‌آورد.',
  'growth.trainingComplex': 'مجموعه تمرینی',
  'growth.trainingDesc': 'سرعت آشنایی تاکتیکی را بالا می‌برد، آمادگی مسابقه را تقویت می‌کند و خستگی و ریسک مصدومیت را می‌کاهد.',
  'growth.maxTraining': 'مجموعه تمرینی به حداکثر سطح جهانی (سطح ۵) رسیده است.',

  // Youth Academy
  'ya.upgradedFeedback': '{label} به سطح {lv} ارتقا یافت!',
  'ya.facilities': 'امکانات آکادمی',
  'ya.coaches': 'مربیان پایه',
  'ya.scoutedFeedback': 'استعدادیاب‌ها {count} بازیکن جدید در {region} پیدا کردند!',
  'ya.promotedFeedback': '{name} به تیم اصلی ارتقا یافت!',
  'ya.trendSurging': 'رشد سریع',
  'ya.trendSteady': 'پایدار',
  'ya.trendStalled': 'متوقف',
  'ya.u18Summary': 'لیگ جوانان و امکانات آکادمی',
  'ya.prospectCount': '{count} از ۱۰ استعداد',
  'ya.u18Played': 'بازی',
  'ya.u18Wins': 'برد',
  'ya.u18Points': 'امتیاز',
  'ya.facilitiesHint': 'قدرت اولیه و سقف استعداد بازیکنان پایه را افزایش می‌دهد',
  'ya.coachesHint': 'سرعت رشد در تیم جوانان را بالا می‌برد و دقت استعدادیابی را بهتر می‌کند',
  'ya.maxLevel': 'حداکثر سطح ۵',
  'ya.scoutingNetwork': 'شبکه استعدادیابی منطقه‌ای',
  'ya.scoutReady': '۱ اعزام آزاد',
  'ya.scoutDoneMd': 'این هفته انجام شد',
  'ya.dispatchScouts': 'استعدادیابی {region} · {cost}',
  'ya.academyProspects': 'استعدادهای آکادمی',
  'ya.squadSpace': 'تیم اصلی {count}/۲۸',
  'ya.noProspects': 'بازیکنی در آکادمی نیست. استعدادیاب‌ها را برای جذب استعدادهای جوان اعزام کنید.',
  'ya.potRange': 'پتانسیل {min} تا {max}',
  'ya.promote': 'ارتقا',

  // Squad Tabs: Advanced Tactics, Medical & Dressing Room
  'squad.tabLineup': 'ترکیب',
  'squad.tabTactics': 'تاکتیک',
  'squad.tabMedical': 'پزشکی',
  'squad.tabRoom': 'رختکن',
  'tac.trainingDoneFeedback': 'جلسه تمرینی تاکتیکی انجام شد! آشنایی +{gain}%.',
  'tac.instBalanced': 'متعادل',
  'tac.instAttack': 'نفوذ هجومی',
  'tac.instSupport': 'حمایت',
  'tac.instDefend': 'پوشش دفاعی',
  'tac.instRoam': 'آزاد',
  'tac.intLight': 'سبک',
  'tac.intNormal': 'عادی',
  'tac.intIntense': 'پرفشار',
  'tac.planTitle': 'سبک بازی خانگی و میهمان',
  'tac.familiarityTitle': 'آشنایی تاکتیکی تیم',
  'tac.trainingIntensity': 'شدت تمرینات هفتگی',
  'tac.intensityHint': 'شدت بالاتر آشنایی تاکتیکی را سریع‌تر می‌کند اما خستگی و خطر مصدومیت را افزایش می‌دهد.',
  'tac.sessionCompleted': 'تمرین تاکتیکی این هفته انجام شد',
  'tac.runSession': 'برگزاری جلسه تمرین تاکتیکی',
  'tac.playerInstructions': 'دستورهای فردی بازیکنان',
  'tac.attackingMentality': 'ذهنیت هجومی',
  'tac.defensiveLine': 'خط دفاعی',
  'tac.pressingIntensity': 'شدت پرس',
  'tac.passingStyle': 'سبک پاس‌کاری',
  'tac.teamWidth': 'عرض تیمی',
  'tac.levelLow': 'پایین',
  'tac.levelMedium': 'متوسط',
  'tac.levelHigh': 'بالا',
  'tac.passShort': 'کوتاه',
  'tac.passMixed': 'ترکیبی',
  'tac.passDirect': 'مستقیم',
  'tac.widthNarrow': 'فشرده',
  'tac.widthBalanced': 'متعادل',
  'tac.widthWide': 'عریض',
  'med.rehabUpdated': 'برنامه پزشکی و ریکاوری بروزرسانی شد.',
  'med.suspendedTag': 'محروم ({count} بازی)',
  'med.tiredTag': 'خستگی {pct}%',
  'med.activeInjuries': 'مصدومان فعال و ریکاوری',
  'med.cleanBill': 'وضعیت عالی — هیچ بازیکن مصدومی در ترکیب وجود ندارد.',
  'med.matchesOut': '{count} بازی دوری',
  'med.reinjuryRisk': 'ریسک عود {pct}%',
  'med.rehabStandard': 'استاندارد',
  'med.rehabPhysio': 'فیزیو €0.35M',
  'med.rehabRush': 'بازگشت سریع',
  'med.fitnessMonitor': 'خستگی و آمادگی بازیکنان',
  'med.fatigueSharp': 'خستگی · آمادگی',
  'med.fatigueVal': 'خستگی {pct}%',
  'med.sharpVal': 'آمادگی {pct}%',
  'med.injuryLog': 'سوابق مصدومیت فصل',
  'room.captain': 'کاپیتان باشگاه',
  'room.atmosphereTitle': 'جو و روحیه رختکن',
  'room.clubCaptain': 'انتخاب کاپیتان تیم',
  'room.relationshipsTitle': 'روابط بازیکنان در رختکن',
  'room.noRelations': 'با ادامه مسابقات، دوستی‌ها و مربیگری بازیکنان باتجربه شکل می‌گیرد.',
  'room.kindMentorship': 'منتورینگ',
  'room.kindFriendship': 'دوستی',
  'room.kindConflict': 'تنش',

  // Intelligent Transfers: Negotiations, Loans & News
  'transfers.loanedOutFeedback': '{name} به صورت قرضی برای ۱ فصل به {club} پیوست.',
  'transfers.recalledFeedback': 'بازیکن قرضی به ترکیب تیم اصلی بازگردانده شد.',
  'transfers.buyOptionFeedback': 'بند خرید دائمی فعال شد و بازیکن رسماً به باشگاه پیوست!',
  'transfers.loansTab': 'قرضی ({count})',
  'transfers.newsTab': 'اخبار',
  'transfers.negotiationTitle': 'مذاکره قرارداد و انتقال',
  'transfers.permanentDeal': 'انتقال دائمی',
  'transfers.loanDeal': 'قرضی ۱ فصله',
  'transfers.loanFee': 'مبلغ قرضی',
  'transfers.transferFee': 'مبلغ انتقال',
  'transfers.weeklyWage': 'دستمزد هفتگی',
  'transfers.contractYears': 'مدت قرارداد',
  'transfers.signingBonus': 'پاداش امضا',
  'transfers.releaseClause': 'بند فسخ',
  'transfers.buyOption': 'بند خرید اختیاری',
  'transfers.submitOffer': 'ارسال پیشنهاد (پرداخت اولیه {total})',
  'transfers.demandHot': 'داغ',
  'transfers.demandRising': 'رو به رشد',
  'transfers.rivalsInterested': 'رقبا: {clubs}',
  'transfers.negotiate': 'مذاکره',
  'transfers.transferRequested': 'درخواست جدایی',
  'transfers.loanOut': 'ارسال قرضی',
  'transfers.activeLoansTitle': 'قراردادهای قرضی فعال',
  'transfers.noLoans': 'هنوز انتقال قرضی فعالی وجود ندارد. می‌توانید از بازار بازیکن قرض بگیرید یا بازیکن نیمکت را قرض دهید.',
  'transfers.loanInFrom': 'قرضی از {club}',
  'transfers.loanOutTo': 'قرضی در {club}',
  'transfers.recall': 'بازگرداندن',
  'transfers.triggerBuy': 'خرید · {fee}',
  'transfers.worldNewsTitle': 'اخبار نقل‌وانتقالات لیگ',
  'transfers.noNewsYet': 'انتقالات باشگاه‌های هوش مصنوعی و خریدهای شما پس از مسابقات اینجا نمایش داده می‌شوند.',
  'transfers.loanTag': 'قرضی',
  'transfers.permanentTag': 'دائمی',

  // Standings compact aliases
  'standings.club': 'باشگاه',
  'standings.p': 'بازی',
  'standings.gd': 'تفاضل',
  'standings.pts': 'امتیاز',

  // Setup & Club Manager Identity
  'setup.managerIdentityTitle': 'هویت سرمربی',
  'setup.managerIdentitySub': 'پیش از شروع کریر',
  'club.secManager': 'پروفایل سرمربی',
  'mgr.firstName': 'نام',
  'mgr.lastName': 'نام خانوادگی',
  'mgr.firstNamePlaceholder': 'مثلاً آرش',
  'mgr.lastNamePlaceholder': 'مثلاً راد',
  'mgr.nationality': 'ملیت',
  'mgr.dobOptional': 'تاریخ تولد (اختیاری)',
  'mgr.appearance': 'سبک ظاهر سرمربی',
  'mgr.nameRequired': 'لطفاً نام و نام خانوادگی سرمربی را وارد کنید.',
  'mgr.savedNotice': 'اطلاعات سرمربی ذخیره شد.',
  'mgr.headCoachAt': 'سرمربی · {club}',
  'mgr.cancelEdit': 'انصراف',
  'mgr.editProfile': 'ویرایش پروفایل',
  'mgr.reputation': 'اعتبار مربی',
  'mgr.repShort': 'اعتبار {rep}',
  'mgr.editDetailsTitle': 'ویرایش هویت سرمربی',
  'mgr.saveChanges': 'ذخیره تغییرات',
  'mgr.careerStats': 'آمار دوران مربیگری',
  'mgr.matches': 'مسابقات',
  'mgr.winRate': 'نرخ برد',
  'mgr.goalsForAgainst': 'گل زده / خورده',
  'mgr.playerAwards': 'جوایز بازیکنان تیم',
  'mgr.careerHistory': 'تاریخچه فصل به فصل',
  'mgr.noHistoryYet': 'با پایان فصل اول، نخستین رکورد مربیگری شما اینجا ثبت می‌شود.',

  // Dashboard & League Hub International & Awards
  'dash.intlCups': 'جام‌های قاره‌ای',
  'dash.view10Cups': '۱۰ جام بین‌المللی',
  'dash.globalCupsHint': 'اروپا · آسیا · جهان',
  'dash.globalAwards': 'جوایز جهانی',
  'dash.ballonAndRankings': 'توپ طلا و رنکینگ',
  'dash.awardsRaceLive': 'رقابت زنده فصل',
  'league.tabWorldCups': 'جام‌ها',
  'league.tabAwards': 'جوایز',
  'league.worldCupsHeader': 'رقابت‌های بین‌المللی',
  'league.awardsHeader': 'جوایز جهانی فوتبال',
  'seasonEnd.awardsCeremonyTitle': 'مراسم جوایز سالانه و قهرمانان قاره‌ای',
  'seasonEnd.viewAllAwards': 'مشاهده کامل مراسم',

  // International Competitions View
  'intl.stageFinal': 'فینال',
  'intl.stageSuperCup': 'سوپرکاپ',
  'intl.stageSF': 'نیمه‌نهایی',
  'intl.stageQF': 'یک‌چهارم نهایی',
  'intl.penalties': 'پنالتی',
  'intl.regionEurope': 'اروپا (UEFA)',
  'intl.regionAsia': 'آسیا (AFC)',
  'intl.regionGlobal': 'آمریکا و آفریقا',
  'intl.youTag': 'شما',
  'intl.seasonLabel': 'فصل {season}',
  'intl.seasonChampion': 'قهرمان فصل {season}',
  'intl.winnerPrize': 'جایزه قهرمان',
  'intl.yourStatus': 'وضعیت شما',
  'intl.prizeEarned': 'جایزه کسب‌شده',
  'intl.recordHolder': 'پرافتخارترین',
  'intl.tabTable': 'جدول',
  'intl.tabMatches': 'بازی‌ها',
  'intl.tabScorers': 'گلزنان',
  'intl.tabHistory': 'تاریخچه',
  'intl.qfSeedNote': '۸ تیم برتر به مرحله رفت‌وبرگشت یک‌چهارم نهایی صعود می‌کنند.',
  'intl.knockoutBracket': 'مرحله حذفی',
  'intl.leaguePhaseFixtures': 'نتایج مرحله لیگی',
  'intl.noScorersYet': 'پس از برگزاری بازی‌ها، جدول گلزنان نمایش داده می‌شود.',
  'intl.goalsUnit': 'گل',
  'intl.noHistoryYet': 'هنوز قهرمان تاریخی ثبت نشده است.',
  'intl.priorTitleHolder': 'قهرمان تاریخی',
  'intl.runnerUp': 'نایب‌قهرمان',
  'intl.topScorer': 'آقای گل',

  // Global Awards & Rankings View
  'awd.tabCeremony': 'جوایز',
  'awd.tabRankings': 'رنکینگ',
  'awd.tabNews': 'اخبار جوایز',
  'awd.liveRaceSeason': 'رقابت زنده فصل {season}',
  'awd.ceremonySeason': 'مراسم فصل {season}',
  'awd.catAll': 'همه (۱۶)',
  'awd.catEurope': 'اروپا',
  'awd.catAsia': 'آسیا',
  'awd.catGlobal': 'جهانی',
  'awd.projectedLeader': 'پیشتاز فعلی',
  'awd.officialWinner': 'برنده رسمی',
  'awd.topFinalists': '۳ نامزد نهایی',
  'awd.hideNominees': 'بستن نامزدها',
  'awd.allNominees': '۵ نامزد برتر',
  'awd.noNewsYet': 'اخبار رسمی مراسم جوایز در پایان فصل منتشر می‌شود.',
  'rank.world': '۱۰ برتر جهان',
  'rank.europe': 'اروپا',
  'rank.asia': 'آسیا',
  'rank.africa': 'آفریقا',
  'rank.southAmerica': 'آمریکای جنوبی',
  'rank.northAmerica': 'آمریکای شمالی',
  'rank.young': 'بهترین زیر ۲۱',
  'rank.title': 'رده‌بندی جهانی بازیکنان',

  // Player Career Achievements Sheet
  'plAch.profileBtn': 'پروفایل',
  'plAch.careerApps': 'بازی',
  'plAch.careerGoals': 'گل',
  'plAch.careerAssists': 'پاس گل',
  'plAch.avgRating': 'میانگین نمره',
  'plAch.peakOvr': 'اوج قدرت',
  'plAch.honoursTitle': 'افتخارات و جام‌های دوران حرفه‌ای',
  'plAch.leagueTitles': 'قهرمانی لیگ',
  'plAch.uclTitles': 'لیگ قهرمانان',
  'plAch.intlTrophies': 'جام بین‌المللی',
  'plAch.bestPlayer': 'بهترین بازیکن',
  'plAch.goldenBoots': 'کفش طلا',
  'plAch.totalAwards': 'کل جوایز',
  'plAch.awardsHistory': 'جوایز فردی کسب‌شده',
  'plAch.noAwardsYet': 'هنوز جایزه فردی بزرگی در این کریر ثبت نشده است.',
  'plAch.personalRecords': 'رکوردهای شخصی دوران بازی',
};

export const TRANSLATIONS: Record<AppLanguage, Record<TranslationKey, string>> = {
  en: EN_DICT,
  fa: FA_DICT,
};

export function translate(
  lang: AppLanguage,
  key: TranslationKey,
  params?: Record<string, string | number>
): string {
  const dict = TRANSLATIONS[lang] ?? EN_DICT;
  let template = dict[key] ?? EN_DICT[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      template = template.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return template;
}

const FA_LEAGUE_NAMES: Record<LeagueId, string> = {
  'premier-league': 'لیگ برتر انگلستان',
  'la-liga': 'لالیگا اسپانیا',
  bundesliga: 'بوندس‌لیگا آلمان',
  'ligue-1': 'لیگ ۱ فرانسه',
  'liga-portugal': 'لیگ برتر پرتغال',
  'super-lig': 'سوپرلیگ ترکیه',
};

const FA_COUNTRIES: Record<string, string> = {
  England: 'انگلستان',
  Spain: 'اسپانیا',
  Germany: 'آلمان',
  France: 'فرانسه',
  Portugal: 'پرتغال',
  Turkey: 'ترکیه',
};

export function translateLeagueName(leagueId: LeagueId, fallback: string, lang: AppLanguage): string {
  return lang === 'fa' ? FA_LEAGUE_NAMES[leagueId] ?? fallback : fallback;
}

export function translateCountry(country: string, lang: AppLanguage): string {
  return lang === 'fa' ? FA_COUNTRIES[country] ?? country : country;
}

export function formatRankOrdinal(rank: number, lang: AppLanguage): string {
  if (lang === 'fa') {
    const ordinals = ['اول', 'دوم', 'سوم', 'چهارم', 'پنجم', 'ششم', 'هفتم', 'هشتم', 'نهم', 'دهم'];
    return ordinals[rank - 1] ?? `${rank}م`;
  }
  return `${rank}${getOrdinal(rank)}`;
}

export function formatFormLetter(res: 'W' | 'D' | 'L', lang: AppLanguage): string {
  if (lang === 'fa') {
    return res === 'W' ? 'ب' : res === 'D' ? 'م' : 'ش';
  }
  return res;
}

export function translateMentality(mentality: Mentality, lang: AppLanguage): string {
  if (lang === 'fa') {
    switch (mentality) {
      case 'defensive':
        return 'دفاعی';
      case 'balanced':
        return 'متعادل';
      case 'attacking':
        return 'هجومی';
    }
  }
  switch (mentality) {
    case 'defensive':
      return 'Defensive';
    case 'balanced':
      return 'Balanced';
    case 'attacking':
      return 'Attacking';
  }
}

export function translateMentalityHint(mentality: Mentality, lang: AppLanguage): string {
  if (lang === 'fa') {
    switch (mentality) {
      case 'defensive':
        return 'خط دفاع فشرده و کاهش ریسک ضدحمله';
      case 'balanced':
        return 'تعادل کنترل‌شده در هر سه خط زمین';
      case 'attacking':
        return 'پرس بالا و افزایش تعداد شوت‌ها';
    }
  }
  switch (mentality) {
    case 'defensive':
      return 'Tighter backline, lower counter risk';
    case 'balanced':
      return 'Controlled shape across all thirds';
    case 'attacking':
      return 'Higher press & shot volume';
  }
}

export function translateObjective(label: string, lang: AppLanguage): string {
  if (lang !== 'fa') return label;
  const map: Record<string, string> = {
    'Win the Title': 'قهرمانی در لیگ',
    'Win the League': 'قهرمانی در لیگ',
    'Win League Title': 'قهرمانی در لیگ',
    'Title Challenge': 'رقابت برای قهرمانی',
    'Finish Top 2': 'قرار گرفتن در ۲ تیم برتر',
    'Finish Top 3': 'کسب رتبه سوم یا بهتر',
    'Finish Top 4': 'قرار گرفتن در ۴ تیم برتر',
    'Finish Top 5': 'قرار گرفتن در ۵ تیم برتر',
    'Finish Top 6': 'قرار گرفتن در ۶ تیم برتر',
    'Finish Top 7': 'قرار گرفتن در ۷ تیم برتر',
    'Finish Top 8': 'قرار گرفتن در ۸ تیم برتر',
    'Top Half Finish': 'پایان فصل در نیمه بالایی',
    'Mid-Table Finish': 'رتبه میانه جدول',
    'Avoid Relegation': 'بقا در لیگ و دوری از سقوط',
    'Stay Clear of Drop': 'بقا در لیگ',
    'Continental Spot': 'کسب سهمیه قاره‌ای',
    'European Qualification': 'کسب سهمیه اروپایی',
  };
  if (map[label]) return map[label];
  const topMatch = label.match(/Top\s+(\d+)/i);
  if (topMatch) return `پایان در ${topMatch[1]} تیم برتر`;
  return label;
}

export function translateHarmonyTier(tierLabel: string, lang: AppLanguage): string {
  if (lang !== 'fa') return tierLabel;
  const map: Record<string, string> = {
    'New Squad': 'ترکیب جدید',
    Disjointed: 'ناهمگون',
    Building: 'در حال شکل‌گیری',
    Teamwork: 'کار تیمی خوب',
    'Strong Chemistry': 'هماهنگی بالا',
    Unbreakable: 'هماهنگی فوق‌العاده',
  };
  return map[tierLabel] ?? tierLabel;
}

export function translateHarmonyNext(nextLabel: string, lang: AppLanguage): string {
  if (lang !== 'fa') return nextLabel;
  const map: Record<string, string> = {
    '1 Month Together (+1 OVR)': '۱ ماه هم‌تیمی (+۱ قدرت)',
    '6 Months Together (+2 OVR)': '۶ ماه هم‌تیمی (+۲ قدرت)',
    '1 Year Together (+3 OVR)': '۱ سال هم‌تیمی (+۳ قدرت)',
    '2 Years Together (+4 OVR)': '۲ سال هم‌تیمی (+۴ قدرت)',
    'Peak Team Chemistry (+4 Max)': 'اوج هماهنگی تیم (+۴ حداکثر)',
  };
  return map[nextLabel] ?? nextLabel;
}

export function translateChemShort(months: number, bonus: number, lang: AppLanguage): string {
  if (lang !== 'fa') {
    if (months < 1) return 'New (+0)';
    const unit =
      months >= 12
        ? `${Number.isInteger(months / 12) ? months / 12 : (months / 12).toFixed(1)}y`
        : `${Number.isInteger(months) ? months : months.toFixed(1)}m`;
    return `${unit} (+${bonus})`;
  }
  if (months < 1) return 'جدید (+0)';
  if (months >= 12) {
    const yrs = months / 12;
    const str = Number.isInteger(yrs) ? `${yrs}` : yrs.toFixed(1);
    return `${str} سال (+${bonus})`;
  }
  const mStr = Number.isInteger(months) ? `${months}` : months.toFixed(1);
  return `${mStr} ماه (+${bonus})`;
}

export function translateAtmosphereLabel(label: string, lang: AppLanguage): string {
  if (lang !== 'fa') return label;
  const map: Record<string, string> = {
    'Electric Title Derby': 'دربی سرنوشت‌ساز قهرمانی',
    'Championship Final Atmosphere': 'جو فینال قهرمانی',
    'Fierce Rivalry': 'رقابت سنتی و حساس',
    'High-Stakes Decider': 'نبرد حساس بالای جدول',
    'Packed Fortress': 'ورزشگاه لبریز از تماشاگر',
    'Matchday Crowd': 'فضای پرشور مسابقه',
  };
  return map[label] ?? label;
}

export function translatePosFilter(pos: 'ALL' | Position, lang: AppLanguage): string {
  if (lang !== 'fa') return pos;
  switch (pos) {
    case 'ALL':
      return 'همه';
    case 'GK':
      return 'دروازه‌بان';
    case 'DEF':
      return 'دفاع';
    case 'MID':
      return 'هافبک';
    case 'FWD':
      return 'مهاجم';
  }
}

export function translateFinanceCategory(
  category: FinanceRecord['category'],
  lang: AppLanguage
): string {
  if (lang !== 'fa') return category;
  const map: Record<FinanceRecord['category'], string> = {
    'Matchday Revenue': 'درآمد روز مسابقه',
    'Commercial & Sponsors': 'تجاری و اسپانسرها',
    'Stadium Event': 'رویداد ورزشگاه',
    'Stadium Upgrade': 'توسعه ورزشگاه',
    'Club Upgrade': 'ارتقای امکانات باشگاه',
    Wages: 'دستمزد بازیکنان',
    'Transfer In': 'خرید بازیکن',
    'Transfer Out': 'فروش بازیکن',
    'Prize Money': 'جایزه لیگ',
  };
  return map[category] ?? category;
}

export function translateTicketTier(
  tier: TicketPriceTier,
  lang: AppLanguage
): { label: string; hint: string } {
  if (lang === 'fa') {
    switch (tier) {
      case 'budget':
        return { label: 'اقتصادی', hint: 'ورزشگاه پر و جو پرشورتر' };
      case 'standard':
        return { label: 'استاندارد', hint: 'تعادل میان تماشاگر و درآمد' };
      case 'premium':
        return { label: 'ویژه', hint: 'مناسب بازی‌های حساس و فرم عالی' };
      case 'vip':
        return { label: 'VIP', hint: 'حاشیه سود بالا برای بازی‌های بزرگ' };
    }
  }
  switch (tier) {
    case 'budget':
      return { label: 'Budget', hint: 'Packs seats & keeps fans loud' };
    case 'standard':
      return { label: 'Standard', hint: 'Balanced fill & steady gate' };
    case 'premium':
      return { label: 'Premium', hint: 'Best for strong form & rivals' };
    case 'vip':
      return { label: 'VIP', hint: 'High margin for marquee clashes' };
  }
}

export function translateDemandLabel(
  label: 'Surging' | 'High' | 'Steady' | 'Moderate',
  lang: AppLanguage
): string {
  if (lang !== 'fa') return label;
  const map = {
    Surging: 'فوق‌العاده بالا',
    High: 'زیاد',
    Steady: 'پایدار',
    Moderate: 'متوسط',
  };
  return map[label];
}

export function translateStadiumTier(level: number, fallback: string, lang: AppLanguage): string {
  if (lang !== 'fa') return fallback;
  const names = [
    'ورزشگاه کلاسیک',
    'سکوهای توسعه‌یافته',
    'استادیوم مدرن',
    'آرنای درجه‌یک',
    'دژ جهانی فوتبال',
  ];
  return names[Math.max(0, Math.min(names.length - 1, level - 1))] ?? fallback;
}

export function translateStadiumEvent(
  id: string,
  fallbackTitle: string,
  fallbackSub: string,
  lang: AppLanguage
): { title: string; subtitle: string } {
  if (lang !== 'fa') return { title: fallbackTitle, subtitle: fallbackSub };
  const map: Record<string, { title: string; subtitle: string }> = {
    'charity-cup': {
      title: 'جام خیریه اسطوره‌ها و جوانان',
      subtitle: 'رویداد مردمی بدون هزینه اولیه',
    },
    'fan-expo': {
      title: 'تور ورزشگاه و نمایشگاه هواداران',
      subtitle: 'موزه باشگاه و معرفی اسپانسرها',
    },
    'music-concert': {
      title: 'کنسرت بین‌المللی در ورزشگاه',
      subtitle: 'بلیت‌فروشی کامل کنسرت زنده',
    },
    'summer-trophy': {
      title: 'تورنمنت دعوتی سوپرجام',
      subtitle: 'رقابت چهارروزه با حق پخش تلویزیونی',
    },
  };
  return map[id] ?? { title: fallbackTitle, subtitle: fallbackSub };
}

export function translateSponsorTier(tier: SponsorTier, lang: AppLanguage): string {
  if (lang !== 'fa') return tier;
  switch (tier) {
    case 'Domestic':
      return 'داخلی';
    case 'Continental':
      return 'قاره‌ای';
    case 'Global Elite':
      return 'برند جهانی';
  }
}

export function translateSponsorIndustry(industry: string, lang: AppLanguage): string {
  if (lang !== 'fa') return industry;
  const map: Record<string, string> = {
    'Sportswear & Kits': 'پوشاک ورزشی',
    'E-Commerce & Digital': 'فناوری و تجارت دیجیتال',
    'Energy & Performance': 'نوشیدنی انرژی‌زا و ورزش',
    'Global Banking': 'بانکداری بین‌المللی',
    'Insurance & Finance': 'بیمه و خدمات مالی',
    'Audio & Streaming': 'موسیقی و استریم',
    Telecommunications: 'مخابرات و ارتباطات',
    'Global Sportswear': 'پوشاک ورزشی جهانی',
    'Global Apparel Titan': 'غول پوشاک ورزشی',
    'International Aviation': 'هواپیمایی بین‌المللی',
    'Global Aviation': 'هواپیمایی جهانی',
    'Luxury Aviation': 'هواپیمایی لوکس',
  };
  return map[industry] ?? industry;
}

export function translateFinancialLabel(label: string, lang: AppLanguage): string {
  if (lang !== 'fa') return label;
  const map: Record<string, string> = {
    'Very Wealthy': 'بسیار ثروتمند',
    Wealthy: 'ثروتمند',
    Strong: 'قدرتمند',
    Stable: 'پایدار',
    Modest: 'متوسط',
  };
  return map[label] ?? label;
}

export function translateReputationLabel(label: string, lang: AppLanguage): string {
  if (lang !== 'fa') return label;
  const map: Record<string, string> = {
    'Global Powerhouse': 'غول جهانی',
    'European Giant': 'قدرت اروپایی',
    'Continental Contender': 'مدعی قاره‌ای',
    'Established Top-Flight': 'تیم باسابقه لیگ',
    'Rising Challenger': 'تیم در حال رشد',
  };
  return map[label] ?? label;
}

export function translateManagerLabel(
  manager: string,
  isUserClub: boolean,
  lang: AppLanguage
): string {
  if (isUserClub && lang === 'fa') return 'شما (سرمربی)';
  return manager;
}

export function translateVerdict(verdict: 'PASSED' | 'WARNING' | 'SACKED', lang: AppLanguage): string {
  if (lang !== 'fa') return verdict;
  switch (verdict) {
    case 'PASSED':
      return 'موفق';
    case 'WARNING':
      return 'اخطار';
    case 'SACKED':
      return 'بحرانی';
  }
}

export function translateVenue(venue: 'H' | 'A', lang: AppLanguage): string {
  if (lang !== 'fa') return venue;
  return venue === 'H' ? 'خانه' : 'میهمان';
}
