# Source Reference Index — Orange Socor- OS

Verified line counts, byte sizes (via `wc -l -c`), and key UI/simulation line ranges across all project files (`84` files total).

---

## 1. Entry, Config & Styling Files

| File Path | Lines | Bytes | Key UI / Config Contents & Line Ranges |
| :--- | ---: | ---: | :--- |
| `/.env.example` | 1 | 16 | Empty/template environment placeholder |
| `/.gitignore` | 8 | 73 | Standard Node/Vite ignore patterns |
| `/bun.lock` | 617 | 68,434 | Resolved dependency lockfile |
| `/index.html` | 31 | 2,274 | `<html lang="en" class="dark">` (`L2`), `#0a0a0a` theme-color (`L6`), SVG data URI favicon (`L11-15`), Google Fonts 4 families (`L24`), body dark surface (`L26`) |
| `/metadata.json` | 6 | 343 | App manifest `"name": "Orange Socor"` |
| `/package.json` | 36 | 887 | React `^19.0.1`, Vite `^8.3.0`, Tailwind v4 `^4.3.3`, `lucide-react ^0.546.0`; unused `@google/genai`, `express`, `dotenv`, `motion` |
| `/tsconfig.json` | 28 | 561 | ES2022, `moduleResolution: bundler`, `noEmit: true` |
| `/vite.config.ts` | 85 | 3,278 | Vite 8 + `@tailwindcss/vite` + single-file HTML inliner `inlineBundlePlugin()` |
| `/src/main.tsx` | 5 | 159 | `createRoot` mounting `<App />` and `./index.css` |
| `/src/index.css` | 158 | 3,204 | `@import "tailwindcss"` + `@custom-variant dark` (`L1-2`), font variables + RTL Vazirmatn (`L5-16`), `.ltr-nums`/safe-areas (`L38-62`), `sheet-up`/`score-pop` (`L64-119`), `.perf-*`/GPU bars/battery-saver blur disable (`L87-157`) |
| `/src/App.tsx` | 2,048 | 82,296 | Performance tier init (`L254-259`), theme/RTL/body-state effects (`L302-344`), lazy views (`L35-62`), sticky header (`L1395-1445`), router `<main>` (`L1448-1706`), bottom nav (`L1709-1760`), Inbox Modal (`L1764-1872`), Settings Modal (`L1875-2043`) |
| `/docs/GAME_FULL_DOCUMENTATION.md` | 935 | 118,117 | Existing game audit & mechanics documentation |
| `/public/assets/aistudio/code_artifact_befc4747.md` | 1,142 | — | Non-runtime Persian 6-league design draft artifact |

---

## 2. UI Component Modules (`src/components/`, `34` files)

| File Path | Lines | Bytes | Key Exports & Verified Line Markers |
| :--- | ---: | ---: | :--- |
| `/src/components/AudioSettingsPanel.tsx` | 207 | 7,315 | `AudioSettingsPanel` (`L60-207`), `CHANNELS` 4-channel array (`L33-58`), range sliders `dir="ltr"` (`L188-200`) |
| `/src/components/AwardsHubView.tsx` | 465 | 20,726 | `AwardsHubView` (`L37-465`), `HubSubTab = 'awards' \| 'rankings' \| 'news'` (`L23`) |
| `/src/components/CareerSetup.tsx` | 519 | 23,270 | `CareerSetup` (`L44-519`), `Escape` listener (`L94`), Squad Preview Modal (`L388-516`) |
| `/src/components/ClubCrest.tsx` | 63 | 1,502 | `ClubCrest` memoized shield SVG `viewBox="0 0 40 44"` (`L10-63`) |
| `/src/components/ClubGrowthView.tsx` | 179 | 7,996 | `ClubGrowthView` (`L17-179`) — Valuation, Reputation, Training Lv1–5 |
| `/src/components/ClubHallOfFameView.tsx` | 345 | 16,950 | `ClubHallOfFameView` (`L14-345`) — Legends, Retired Numbers |
| `/src/components/ClubHistoryLegacyView.tsx` | 278 | 12,907 | `ClubHistoryLegacyView` (`L20-278`), `LeaderTab = 'goals' \| 'assists' \| 'appearances'` (`L18`) |
| `/src/components/ClubOwnerView.tsx` | 578 | 27,154 | `ClubOwnerView` (`L57-578`) — Majority-owned boardroom controls |
| `/src/components/ClubSponsorsView.tsx` | 366 | 17,257 | `ClubSponsorsView` (`L31-366`) — Active sponsor & 12 brand offers |
| `/src/components/ClubView.tsx` | 1,122 | 50,181 | `ClubView` (`L153-1122`), `ClubSection` 11 states (`L94-105`), lazy subviews (`L65-88`), inline Stadium (`L660-780`) & Events (`L785-960`) |
| `/src/components/DashboardView.tsx` | 1,274 | 55,951 | `DashboardView` (`L93-1274`), `NavTab` (`L61`), `LeagueSubTab` (`L70`), 3-col Stats (`L731-789`), News Modal (`L1227-1272`) |
| `/src/components/FansRivalriesView.tsx` | 280 | 13,378 | `FansRivalriesView` (`L12-280`) — Sentiment, Protest alert, Rivalries |
| `/src/components/FinancesView.tsx` | 148 | 6,694 | `FinancesView` (`L14-148`), `FinanceFilter = 'all' \| 'income' \| 'expense'` (`L12`) |
| `/src/components/FixturesView.tsx` | 186 | 8,317 | `FixturesView` (`L13-186`) — Matchday fixture list + `Prev/Next` stepper |
| `/src/components/InternationalCompetitionsView.tsx` | 1,370 | 62,665 | `InternationalCompetitionsView` (`L49-1370`), `RegionTab`/`DetailTab`/`StatsSubTab` (`L44-47`), Match Report Modal (`L1095-1280`) |
| `/src/components/LanguageContext.tsx` | 42 | 1,134 | `LanguageProvider`, `useLanguage` (`L1-42`) |
| `/src/components/LanguagePickerModal.tsx` | 80 | 3,947 | `LanguagePickerModal` (`L9-80`), FA inline Vazirmatn style (`L56`) |
| `/src/components/LeagueHubView.tsx` | 446 | 21,991 | `LeagueHubView` (`L45-446`), lazy tabs (`L14-27`), inline Cup/MLS Playoffs (`L185-355`) & Scorers (`L356-430`) |
| `/src/components/LineupSheets.tsx` | 522 | 19,150 | `BottomSheetFrame` (`L27-78`, Esc `L39`), `FormationPickerSheet` (`L88-138`), `HarmonyDetailsSheet` (`L154-247`), `AutomationSettingsSheet` (`L262-350`), `UnavailableSquadSheet` (`L368-522`) |
| `/src/components/LiveMatchView.tsx` | 1,689 | 72,441 | `LiveMatchView` (`L102-1591`), Goal Toast (`L615-651`), Pre-Match (`L653-790`), Sub bar (`L908-945`), Subs Modal (`L1386-1483`), Alerts Modal (`L1486-1523`), Fixed Controls (`L1526-1588`), `CommentaryRow` (`L1600`), `StatRow` (`L1672`) |
| `/src/components/ManagerProfileView.tsx` | 603 | 27,805 | `ManagerProfileView` (`L41-603`) — Biography, avatars, board security, offers |
| `/src/components/NationalTeamView.tsx` | 843 | 40,256 | `NationalTeamView` (`L64-843`), `NtTab = 'matches' \| 'squad' \| 'tactics' \| 'history'` (`L53`) |
| `/src/components/NationalityBadge.tsx` | 140 | 4,638 | `MiniFlagSvg` (`L15-101`), `NationalityBadge` (`L103-140`) |
| `/src/components/PlayerProfileSheet.tsx` | 683 | 31,384 | `PlayerProfileSheet` (`L49-683`), `Escape` (`L71`), sections covering OVR, traits, negotiation, fitness, career & honors |
| `/src/components/RelationshipsHub.tsx` | 1,373 | 61,249 | `RelationshipsHub` (`L131-1373`), edge colors (`L108-122`), SVG Network (`L988-1103`) |
| `/src/components/SeasonEndView.tsx` | 394 | 17,962 | `SeasonEndView` (`L31-394`) — Season outcome, board verdict, progression CTA |
| `/src/components/StandingsView.tsx` | 291 | 12,982 | `StandingsView` (`L18-291`) — Full/compact table + MLS East/West conferences |
| `/src/components/StockMarketView.tsx` | 859 | 38,569 | `StockMarketView` (`L43-859`), `MarketFilterTab` (`L41`), Sparkline (`L180`), Modal (`L517`) |
| `/src/components/TacticsView.tsx` | 1,452 | 63,560 | `TacticsView` (`L137-1452`), `SquadSubTab` (`L71`), Long-press (`L225-248`), Pitch SVG (`L571-650`) |
| `/src/components/TeamProfileView.tsx` | 1,138 | 53,412 | `TeamProfileView` (`L36-1138`), `ProfileTab = 'overview' \| 'squad' \| 'stats' \| 'club'` (`L27`), Pitch SVG (`L455`) |
| `/src/components/TransferFilterSheet.tsx` | 471 | 18,034 | `TransferFilterSheet` (`L86-471`), `Escape` (`L101`), 10 filter dropdowns |
| `/src/components/TransfersView.tsx` | 3,269 | 154,820 | `TransfersView` (`L125-3269`), 4 tabs (`L118-121`), RAF header collapse (`L227-252`), Bid Sheet (`L2970-3225`, Esc `L257`) |
| `/src/components/YouthAcademyView.tsx` | 315 | 14,936 | `YouthAcademyView` (`L19-315`) — Facility/coach upgrades, scouting, promotion |
| `/src/components/playerUi.tsx` | 172 | 5,609 | `getOvrBadgeClass` (`L11-22`), `getOvrCircleClass` (`L31-42`), `PlayerAvatar` (`L58-96`), `StyledSelect` (`L102-120`), `GoalScorerLine` (`L143-171`) |

---

## 3. Simulation, Data & Engine Modules (`src/engine/`, `37` files)

| File Path | Lines | Bytes | UI-Relevant Responsibility |
| :--- | ---: | ---: | :--- |
| `/src/engine/audioEngine.ts` | 1,068 | 36,134 | Web Audio API stadium ambience & event synthesizer (`stadiumAudio`) |
| `/src/engine/awardsEngine.ts` | 1,127 | 36,950 | 16 global awards & rankings calculation |
| `/src/engine/clubGrowth.ts` | 251 | 9,130 | Club valuation, reputation tiers, training facility progression |
| `/src/engine/clubHistory.ts` | 337 | 11,207 | Streaks, seasonal history archive, all-time record holders |
| `/src/engine/clubOps.ts` | 473 | 14,797 | Stadium levels, ticket pricing options, commercial & 4 stadium events |
| `/src/engine/commentary.ts` | 793 | 36,748 | EN/FA live match broadcast & spoken commentary templates |
| `/src/engine/commentarySync.ts` | 393 | 12,894 | Adaptive speed (`1x`/`2x`/`4x`), event-aware delay; TTS queue bypassed by UI |
| `/src/engine/data.ts` | 3,619 | 139,045 | 8 leagues, 80 clubs (colors, crests), 1,682 initial squad players |
| `/src/engine/engine.test.ts` | 4,075 | 165,544 | `node --test` simulation verification suite |
| `/src/engine/fansAndRivals.ts` | 378 | 17,415 | 5 fan mood tiers, protest rules, derby definitions |
| `/src/engine/formations.ts` | 763 | 27,656 | 9 formations (`x`,`y` pitch coordinates), slot suitability, auto-pick |
| `/src/engine/hallOfFame.ts` | 2,628 | 66,895 | Hall of Fame eligibility, induction, shirt retirement |
| `/src/engine/harmony.ts` | 186 | 4,926 | Squad harmony & per-player time-at-club chemistry bonus |
| `/src/engine/i18n.ts` | 3,194 | 156,200 | 1,295 EN + 1,295 FA keys + domain helper translators |
| `/src/engine/injuriesAndMorale.ts` | 400 | 13,077 | Injury types (`getInjuryMeta`), rehab, captaincy, condition updates |
| `/src/engine/internationalCompetitions.ts` | 3,199 | 102,484 | 10 continental competitions (`accentColor` hex tokens) + 48 global clubs |
| `/src/engine/managerEngine.ts` | 867 | 31,313 | `MANAGER_AVATARS` (`L30-85`), `MANAGER_NATIONALITIES`, offers, contract extensions |
| `/src/engine/matchSim.ts` | 1,650 | 53,795 | Minute-by-minute match simulator, ET/PKs, manual subs, live tactics |
| `/src/engine/mlsAndCups.ts` | 1,084 | 35,449 | 8 Domestic Cups metadata, MLS salary cap/DP/intl slots & playoffs |
| `/src/engine/nationalTeamEngine.ts` | 1,416 | 57,409 | 36 national teams, call-ups, tournaments, friendlies |
| `/src/engine/nationality.ts` | 458 | 21,857 | `ALL_COUNTRY_CODES` & triband/cross flag palettes (`getCountryInfo`) |
| `/src/engine/performance.ts` | 285 | 7,682 | 3 hardware performance tiers & dynamic frame-drop budget scaling |
| `/src/engine/referees.ts` | 416 | 11,684 | Referee strictness/VAR metadata (`getRefereeStyleMeta`) |
| `/src/engine/relationshipsEngine.ts` | 2,429 | 89,638 | `SOCIAL_TRAIT_META`, pairwise affinity graph, dilemmas, quota rules |
| `/src/engine/retirement.ts` | 1,171 | 35,755 | Player aging, peak OVR, retirement & career totals |
| `/src/engine/schedule.ts` | 80 | 2,216 | 18-MD double round-robin circle scheduler |
| `/src/engine/season.ts` | 2,482 | 87,560 | Career initialization, standings, matchday resolution, season rollover |
| `/src/engine/sponsors.ts` | 385 | 10,964 | `REAL_SPONSOR_BRANDS` 12 brands w/ hex colors & unlock gates (`L29-210`) |
| `/src/engine/stadiumAudioLogic.ts` | 583 | 19,692 | `DEFAULT_AUDIO_SETTINGS`, crowd excitement curves & event cues |
| `/src/engine/stockMarketEngine.ts` | 1,615 | 58,368 | Club equity pricing, share trades, 4-round takeovers, owner operations |
| `/src/engine/storage.ts` | 493 | 16,850 | `localStorage` persistence (`orange_socor_*`) & idle save scheduling |
| `/src/engine/tacticsEngine.ts` | 665 | 20,604 | `LIVE_MATCH_TACTICS` 6 shouts, tactical training, AI adaptation |
| `/src/engine/teamProfiles.ts` | 1,342 | 46,837 | Club profiles, tactical history & squad inspection builders |
| `/src/engine/transferRequests.ts` | 1,896 | 73,321 | World player search, sorting, 4-round outgoing/incoming negotiations |
| `/src/engine/transfersEngine.ts` | 1,641 | 59,859 | Market generation, loans, recalls, buy options, AI transfers |
| `/src/engine/types.ts` | 1,907 | 48,781 | All TypeScript interfaces & enums across UI and engine |
| `/src/engine/youthAcademy.ts` | 529 | 16,329 | 5 scouting regions, youth prospect generation, U18 promotion |
