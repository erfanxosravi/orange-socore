# Orange Socor / Orange Socor- OS — Complete Technical & Design Documentation

> **Audit Scope & Methodology**: Read-only ground-truth audit of the entire codebase (`71,979` lines across `80` inspected files). Every identifier, formula, constant, color token, component name, and file path below was verified directly from source code. Where a requested concept or mechanic does not exist in code, it is explicitly marked **`Not found / unclear`** or **`Missing`**.

---

## Audited Files & Planned Outline

### Files Read & Audited (`80` files, `71,979` lines)

| Group | Files & Verified Line Counts |
| :--- | :--- |
| **Root & Config (`8` files)** | `index.html` (`31`), `metadata.json` (`6`), `package.json` (`36`), `tsconfig.json` (`28`), `vite.config.ts` (`85`), `src/main.tsx` (`5`), `src/index.css` (`158`), `src/App.tsx` (`2,048`) |
| **Static Spec Artifact (`1` file)** | `public/assets/aistudio/code_artifact_befc4747.md` (`1,142` — Persian 6-league 2026–2027 design spec draft, non-runtime) |
| **Engine Modules (`37` files in `src/engine/`)** | `types.ts` (`1,907`), `data.ts` (`3,619`), `formations.ts` (`763`), `matchSim.ts` (`1,650`), `season.ts` (`2,482`), `storage.ts` (`493`), `tacticsEngine.ts` (`665`), `injuriesAndMorale.ts` (`400`), `harmony.ts` (`186`), `relationshipsEngine.ts` (`2,429`), `transfersEngine.ts` (`1,641`), `transferRequests.ts` (`1,896`), `mlsAndCups.ts` (`1,084`), `internationalCompetitions.ts` (`3,199`), `nationalTeamEngine.ts` (`1,416`), `nationality.ts` (`458`), `awardsEngine.ts` (`1,127`), `hallOfFame.ts` (`2,628`), `retirement.ts` (`1,171`), `clubOps.ts` (`473`), `sponsors.ts` (`385`), `clubGrowth.ts` (`251`), `clubHistory.ts` (`337`), `fansAndRivals.ts` (`378`), `managerEngine.ts` (`867`), `teamProfiles.ts` (`1,342`), `stockMarketEngine.ts` (`1,615`), `youthAcademy.ts` (`529`), `referees.ts` (`416`), `schedule.ts` (`80`), `commentary.ts` (`793`), `commentarySync.ts` (`393`), `audioEngine.ts` (`1,068`), `stadiumAudioLogic.ts` (`583`), `performance.ts` (`285`), `i18n.ts` (`3,194`), `engine.test.ts` (`4,075`) |
| **UI Components (`34` files in `src/components/`)** | `LanguagePickerModal.tsx` (`80`), `LanguageContext.tsx` (`42`), `CareerSetup.tsx` (`519`), `DashboardView.tsx` (`1,274`), `TacticsView.tsx` (`1,452`), `LineupSheets.tsx` (`522`), `RelationshipsHub.tsx` (`1,373`), `LeagueHubView.tsx` (`446`), `StandingsView.tsx` (`291`), `FixturesView.tsx` (`186`), `InternationalCompetitionsView.tsx` (`1,370`), `AwardsHubView.tsx` (`465`), `TeamProfileView.tsx` (`1,138`), `TransfersView.tsx` (`3,269`), `TransferFilterSheet.tsx` (`471`), `PlayerProfileSheet.tsx` (`683`), `ClubView.tsx` (`1,122`), `FinancesView.tsx` (`148`), `ClubGrowthView.tsx` (`179`), `ClubSponsorsView.tsx` (`366`), `FansRivalriesView.tsx` (`280`), `ClubHallOfFameView.tsx` (`345`), `ClubHistoryLegacyView.tsx` (`278`), `YouthAcademyView.tsx` (`315`), `ManagerProfileView.tsx` (`603`), `StockMarketView.tsx` (`859`), `ClubOwnerView.tsx` (`578`), `NationalTeamView.tsx` (`843`), `LiveMatchView.tsx` (`1,689`), `SeasonEndView.tsx` (`394`), `AudioSettingsPanel.tsx` (`207`), `ClubCrest.tsx` (`63`), `NationalityBadge.tsx` (`140`), `playerUi.tsx` (`172`) |

### Planned Documentation Outline
- **Part A — Overview**: Concept, genre, target platform, tech stack, language/RTL support, directory/file structure, and complete Feature Inventory Table.
- **Part B — Game Content & Data**: All 8 leagues, 80 clubs, domestic cups, MLS playoffs, 10 continental competitions, 36 national teams & tournaments, complete Player schema/formulas/progression/injuries/morale, storage loading, duplicate-name audit, managers, staff/directors, referees, and sponsors.
- **Part C — Game Systems (Logic & Formulas)**: Match engine & live flow, tactics/harmony/home advantage/fatigue, season calendar & rollover, transfer market & AI club activity, finances & commercial ops, club stock market & ownership takeovers, national team management, manager career & board verdicts, youth academy/dressing room/awards, and AI systems.
- **Part D — UI & UX, Screen by Screen**: Top-to-bottom breakdown of every screen, tab, sheet, modal, navigation flow map, theming/RTL handling, and observed UX flaws.
- **Part E — Technical Architecture**: State lifecycle, `localStorage` persistence & `migrateCareerState`, adaptive performance tiers, key symbols, and verified catalog of bugs, dead code, duplication, hardcoded strings, and unfinished features.
- **Part F — Summary**: Strengths, weaknesses, and prioritized improvement roadmap.

---

## Part A: Overview

### 1. Game Concept & Genre
- **Title / Branding**: Branded **`Orange Socor`** in `metadata.json` (`orange_socor_*` `localStorage` keys), while `index.html`, `i18n.ts`, `LanguagePickerModal.tsx`, and `src/App.tsx` display **`Orange Socor- OS`** (EN: `"Orange Socor- OS — Football Career Manager"`, FA: `"Orange Socor- OS — شبیه‌ساز مربیگری فوتبال"`).
- **Genre**: Single-player, client-side **Football (Soccer) Career & Club Ownership Management Simulation**.
- **Core Loop**: Choose one of 80 clubs across 8 global leagues (with customizable manager identity), manage starting XI, formations, slot roles, training, dressing-room relationships, finances, stadium/commercial/academy growth, multi-round transfer negotiations, play or fast-forward live minute-by-minute matches (domestic league, domestic cups, continental competitions, MLS playoffs, and national team tournaments), invest personal manager salary into the Club Stock Market, execute majority takeovers to unlock the Club Owner Hub, and progress across multi-season careers.

### 2. Target Platform & Viewport Model
- **Primary Target**: Mobile-first responsive Web SPA (`max-w-lg` centered shell inside `bg-neutral-200 dark:bg-black`, `viewport-fit=cover`, `mobile-web-app-capable`, `apple-mobile-web-app-capable`, `pt-safe`/`pb-safe` safe-area CSS utilities in `src/index.css`).
- **Desktop Compatibility**: Renders as a centered `512px`-max mobile-column card on desktop screens with mouse/keyboard support; no dedicated multi-column desktop layout exists.
- **Offline / Execution Model**: 100% client-side in browser memory + `localStorage`. Zero backend API calls, zero WebSocket/multiplayer connections, zero external assets besides Google Fonts (`Barlow Condensed`, `JetBrains Mono`, `Plus Jakarta Sans`, `Vazirmatn`) and inline SVG crests/flags.

### 3. Tech Stack & Build Configuration

| Layer | Package / Tool | Version / Configuration | Notes |
| :--- | :--- | :--- | :--- |
| **Runtime UI** | `react`, `react-dom` | `^19.0.1` | Functional components, `React.lazy` + `Suspense`, `useMemo` |
| **Language** | `typescript` | `^7.0.2` (devDep) | `tsconfig.json`: `target: ES2022`, `moduleResolution: bundler`, `noEmit: true` |
| **Bundler** | `vite`, `@vitejs/plugin-react` | `^8.3.0`, `^6.1.1` | Custom `inlineBundlePlugin()` in `vite.config.ts` inlines JS/CSS into `dist/index.html` |
| **Styling** | `tailwindcss`, `@tailwindcss/vite`, `autoprefixer` | `^4.3.3`, `^4.3.3`, `^10.4.21` | Tailwind CSS v4 `@import "tailwindcss";` + `@custom-variant dark (&:where(.dark, .dark *));` |
| **Icons** | `lucide-react` | `^0.546.0` | UI icons (`Home`, `Shield`, `Trophy`, `ArrowLeftRight`, `Briefcase`, etc.) |
| **Animations** | CSS Keyframes & Transitions | `src/index.css` | All animations in UI use CSS classes (`animate-sheet-up`, `animate-score-pop`, `animate-pulse`, Tailwind transitions) |
| **Audio** | Browser Web Audio API (`AudioContext`) | Procedural synthesizer | 100% synthesized crowd/whistle/sfx in `src/engine/audioEngine.ts` (zero MP3/WAV files) |
| **Tests** | `tsx` (`node --test`) | `^4.21.0` | Automated suite in `src/engine/engine.test.ts` (runnable via `npx tsx --test src/engine/engine.test.ts`; no `"test"` script in `package.json`) |
| **Unused Dependencies** | `@google/genai`, `express`, `dotenv`, `motion`, `@types/express` | `^2.4.0`, `^4.21.2`, `^17.2.3`, `^12.23.24`, `^4.17.21` | **Verified 0 imports** across `src/`; no `server.ts` exists (`package.json` `"clean"` removes `server.js`, no `"start"` script defined) |

### 4. Supported Languages & RTL Support
- **Languages**: English (`en`, LTR, fonts `Plus Jakarta Sans` + `Barlow Condensed` + `JetBrains Mono`) and Persian (`fa`, RTL, font `Vazirmatn` enforced across all selectors in `src/index.css` when `html[dir="rtl"]` and `[dir="rtl"] .font-mono-num`).
- **Translation Coverage**: `src/engine/i18n.ts` defines **`1,295` English keys and `1,295` Persian keys** (`TRANSLATIONS.en` / `TRANSLATIONS.fa`) plus helper translators (`translateLeagueName`, `translateCountryName`, `translateObjective`, `translateTransferNote`, etc.). Several components also use inline `lang === 'fa' ? ... : ...` checks for dynamic bilingual domain data (`nameEn`/`nameFa`, `noteEn`/`noteFa`, etc.).
- **First-Launch Selection**: Shown via `LanguagePickerModal.tsx` unless `?lang=en|fa` query param, `?autostart=1`, or `orange_socor_lang_v1` in `localStorage` is already present.

### 5. Project & File Structure

```text
/
├── index.html                        # Entry HTML, Google Fonts, inline SVG icon, dark class default
├── metadata.json                     # App manifest ("Orange Socor", MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API)
├── package.json                      # Scripts: dev, build, preview, clean, lint
├── tsconfig.json                     # TypeScript ES2022 + Vite bundler config
├── vite.config.ts                    # Vite 8 + Tailwind v4 + custom single-file inlineBundlePlugin
├── public/assets/aistudio/
│   └── code_artifact_befc4747.md     # Non-runtime Persian design draft spec
└── src/
    ├── main.tsx                      # React 19 root mount
    ├── index.css                     # Tailwind v4 @theme fonts, safe-area vars, low-tier blur disable, sheet-up anim
    ├── App.tsx                       # Root shell, state holder, header/nav, Inbox/Settings modals, handler wiring
    ├── components/ (34 TSX files)    # Setup, 5 main tabs, 3 club sub-routes, matchday, sheets, modals
    └── engine/ (37 TS files)         # Pure TypeScript simulation, data blueprints, storage, audio, i18n, tests
```

### 6. Complete Feature Inventory Table

| Feature | Status | Implementing File(s) | Notes |
| :--- | :--- | :--- | :--- |
| **Language Picker & Full EN/FA Localization + RTL** | **Complete** | `LanguagePickerModal.tsx`, `LanguageContext.tsx`, `i18n.ts`, `index.css` | 1,295 EN/FA keys; minor untranslated literals remain (see Part E) |
| **Dark / Light Theme Switching** | **Complete** | `App.tsx`, `storage.ts`, `index.css` | Syncs `html.dark` + `<meta name="theme-color">` + `orange_socor_theme_v1` |
| **Career Setup & Manager Identity Creation** | **Complete** | `CareerSetup.tsx`, `managerEngine.ts`, `data.ts` | League/club picker, manager name/DOB/nationality/avatar, continue save |
| **8 Leagues / 80 Clubs / 1,682 Squad Players** | **Complete** | `data.ts`, `mlsAndCups.ts` | Double round-robin 18-MD leagues; 12 duplicate player names exist |
| **Squad Lineup, Drag-Swap & Auto-Pick / Auto-Rotation** | **Complete** | `TacticsView.tsx`, `LineupSheets.tsx`, `formations.ts`, `season.ts` | 9 formations, slot suitability/out-of-position math, captain, shirt numbers |
| **Tactics, Mentality, Slot Instructions & Pre-Match Training** | **Complete** | `TacticsView.tsx`, `tacticsEngine.ts` | 5 mentalities, 7 styles, 4-slider setup, 10 slot instructions, once-per-MD session |
| **Medical & Rehabilitation Center** | **Complete** | `TacticsView.tsx`, `injuriesAndMorale.ts` | Injury severity/recovery, `standard` / `accelerated` / `conservative` rehab |
| **Dressing Room, Pairwise Relationships & Team Building** | **Complete** | `RelationshipsHub.tsx`, `relationshipsEngine.ts`, `harmony.ts` | Pair affinity, 10 social traits, pair actions (3/MD cap), 4 activities, dilemma events |
| **Live Minute-by-Minute Match Engine + Controls** | **Complete** | `LiveMatchView.tsx`, `matchSim.ts`, `referees.ts`, `commentary.ts` | Pause/resume, 1x/2x/4x/Sim-to-End, live subs (max 5), tactical tweaks, ET & PKs |
| **Broadcast Text Commentary (EN/FA)** | **Complete** | `commentary.ts`, `LiveMatchView.tsx` | Context-aware goal/var/card/injury/halftime/fulltime lines |
| **Voice / Spoken TTS Commentary Queue** | **Dead / Missing UI** | `commentary.ts` (`buildSpokenCommentaryLine`), `commentarySync.ts` | Implemented & tested in engine, zero UI calls; `isCommentaryActive` hardcoded `false` |
| **Procedural Web Audio Stadium & Match SFX** | **Complete** | `audioEngine.ts`, `stadiumAudioLogic.ts`, `AudioSettingsPanel.tsx` | Crowd roar, whistle, goal horn, woodwork, crowd mood/derby intensity; 4 sliders |
| **Domestic Knockouts (8 League Cups)** | **Complete** | `mlsAndCups.ts`, `LeagueHubView.tsx`, `App.tsx` | 8-team QF/SF/Final on MD 6, 12, 17 with ET/PKs and champion bonus |
| **MLS Rules (Conferences, Playoffs, Salary Cap, DPs, Intl Slots)** | **Complete** | `mlsAndCups.ts`, `StandingsView.tsx`, `TransfersView.tsx`, `App.tsx` | €1.75M/wk cap, 3 DPs, 28 max squad, 10–14 intl slots, post-MD18 Playoffs |
| **Promotion & Relegation** | **Missing** | `data.ts`, `season.ts` | Single-tier 10-club closed leagues; no promotion/relegation between divisions |
| **Continental Club Competitions (10 Cups + 48 Non-UEFA Clubs)** | **Complete** | `internationalCompetitions.ts`, `InternationalCompetitionsView.tsx` | UCL/UEL/UECL/USC, ACLE/ACL2, Libertadores/Sudamericana, CAF CL, CONCACAF CC |
| **Transfer Market, World Search, Negotiations, Loans & Requests** | **Complete** | `TransfersView.tsx`, `TransferFilterSheet.tsx`, `transferRequests.ts`, `transfersEngine.ts` | 4-round outgoing/incoming offers, loans w/ buy option & recall, shortlist, AI market |
| **Fixed Transfer Windows (Open/Closed Periods)** | **Missing** | `transferRequests.ts`, `TransfersView.tsx` | Market & bids remain open on every matchday (MD 1–18) |
| **Finances, Tickets, Sponsors, Commercial & Stadium Events** | **Complete** | `FinancesView.tsx`, `ClubSponsorsView.tsx`, `clubOps.ts`, `sponsors.ts` | Gate forecast, TV/result split, 12 retail sponsors, 4 events, 4 ticket tiers |
| **Club Growth, Valuation, Reputation & Youth Academy** | **Complete** | `ClubGrowthView.tsx`, `YouthAcademyView.tsx`, `clubGrowth.ts`, `youthAcademy.ts` | Training Lv1–5, Youth Facility/Coach Lv1–5, 5 scout regions, U18 league, promotion |
| **Fans, Protest State & Historical Rivalries / Derbies** | **Complete** | `FansRivalriesView.tsx`, `fansAndRivals.ts` | 5 fan moods, attendance multiplier, protest threshold `<28`, derby stats & streaks |
| **Hall of Fame, Shirt Retirement & Club History** | **Complete** | `ClubHallOfFameView.tsx`, `ClubHistoryLegacyView.tsx`, `hallOfFame.ts`, `clubHistory.ts` | Inductees, retired #s locked on signing, streaks, season archive |
| **Manager Profile, Career History & Club Job Offers** | **Complete** | `ManagerProfileView.tsx`, `managerEngine.ts`, `App.tsx` | 6 avatars, rep/job security, contract extension, switching to another club via offers |
| **Board Verdict Sacking / Firing Consequence** | **Partial** | `season.ts` (`evaluateBoardVerdict`), `SeasonEndView.tsx` | Displays `'SACKED'` badge & reduced prize + final notice copy, does **not** remove manager |
| **Club Stock Market & Majority Takeovers** | **Complete** | `StockMarketView.tsx`, `stockMarketEngine.ts` | Personal salary balance, buy/sell % across 80 clubs, dividends, 4-round takeovers |
| **Club Owner Hub (Post-Takeover Management)** | **Complete** | `ClubOwnerView.tsx`, `stockMarketEngine.ts` | Coach hire/fire/self-manage, 3 directors, strategy, debt, capital injection, Lv5 infra |
| **National Team Management (36 Nations & Tournaments)** | **Complete** | `NationalTeamView.tsx`, `nationalTeamEngine.ts`, `nationality.ts` | Offers, 18–26 call-ups, camps, friendlies, World Cup/Continental/Qualifiers |
| **Global Awards & Player Rankings (16 Awards)** | **Complete** | `AwardsHubView.tsx`, `awardsEngine.ts` | Ceremony after MD18 (Ballon d'Or, Golden Shoe, AFC POTY, Best XI roles, etc.) |
| **Notifications Inbox** | **Complete** | `App.tsx` | Unread counter badge, categorized alerts, tap-to-navigate, mark-all-read |
| **Press Conferences / Media Interviews** | **Missing** | — | No press conference Q&A or pre/post-match journalist system exists |
| **Adaptive Mobile Performance Tiering & Autosave** | **Complete** | `performance.ts`, `storage.ts`, `App.tsx` | `high`/`balanced`/`battery-saver` hardware detection, frame monitor, debounced idle `localStorage` save |

---

## Part B: Game Content and Data

### 1. Leagues & Domestic Competitions (`src/engine/data.ts`, `src/engine/schedule.ts`, `src/engine/mlsAndCups.ts`)
- **Total**: **`8` playable domestic leagues**, **`80` clubs** (`10` clubs each), **`1,682` initial squad players** (`21` per club for 78 clubs; `22` players for Arsenal and Manchester United).
- **League Schedule Format**: Every league uses `generateDoubleRoundRobin(clubs)` (`src/engine/schedule.ts`): standard circle algorithm producing **`18` matchdays** (`9` home, `9` away per club; `5` fixtures/MD; `90` total fixtures/season/league).
- **Promotion & Relegation**: **Missing / Not implemented**. Each league is a standalone 10-club top flight; bottom teams never relegate and no second divisions exist.
- **League Metadata Table**:

| League ID | Name | Country | Tier Label | Champion Prize | TV / Match | Avg OVR (Range) | Domestic Cup (8-Team QF/SF/F) |
| :--- | :--- | :--- | :--- | ---: | ---: | :---: | :--- |
| `premier-league` | Premier League | England | Top Flight | €45,000,000 | €2,600,000 | `81.51` (`74–91`) | FA Cup |
| `la-liga` | La Liga | Spain | Top Flight | €38,000,000 | €2,200,000 | `79.94` (`72–92`) | Copa del Rey |
| `bundesliga` | Bundesliga | Germany | Top Flight | €34,000,000 | €1,900,000 | `78.83` (`72–91`) | DFB-Pokal |
| `ligue-1` | Ligue 1 | France | Top Flight | €28,000,000 | €1,450,000 | `78.38` (`71–88`) | Coupe de France |
| `liga-portugal` | Liga Portugal | Portugal | Primeira | €16,000,000 | €720,000 | `75.93` (`70–86`) | Taça de Portugal |
| `super-lig` | Süper Lig | Turkey | Top Flight | €15,000,000 | €680,000 | `75.80` (`69–87`) | Turkish Cup |
| `persian-gulf-pro-league` | Persian Gulf Pro League | Iran | Top Flight | €12,500,000 | €540,000 | `72.88` (`68–80`) | Hazfi Cup |
| `mls` | Major League Soccer | USA | Top Flight | €18,000,000 | €880,000 | `74.82` (`69–88`) | U.S. Open Cup |

- **Domestic Knockout Cups**: 8 clubs randomly drawn per league (user's club always included), single-leg knockout with extra time + penalties (`mustHaveWinner: true`): Quarter-Finals on **MD 6**, Semi-Finals on **MD 12**, Final on **MD 17**. Champion receives **€4,500,000** prize money (code in `mlsAndCups.ts` `applyUserDomesticCupMatchResult`).

### 2. MLS-Specific Rules (`src/engine/mlsAndCups.ts`)
- **Conferences**: `10` clubs split into **Eastern** (`mia`, `clb`, `cin`, `nycfc`, `atl`) and **Western** (`lafc`, `lag`, `sea`, `rsl`, `por`) conferences, tracked alongside overall **Supporters' Shield** standings. Tiebreaker order for MLS conference tables (`computeMlsConferenceTables`): Points → Wins → Goal Difference → Goals For.
- **Salary Cap**: `MLS_WEEKLY_SALARY_CAP = €1,750,000 / week` excluding Designated Players.
- **Designated Players (DPs)**: `MLS_MAX_DESIGNATED_PLAYERS = 3` per club. Defaults to top 3 highest-rated players; user can toggle DP status manually on owned players or upon signing (`registerAsMlsDp` or auto-assigned if `wage > €75,000`).
- **Roster & International Slots**:
  - `MLS_MAX_ROSTER_SIZE = 28`.
  - Domestic players: `USA` or `CAN` (`nationality` or `representedNation`).
  - International Slots (`MLS_DEFAULT_INTL_SLOTS`, min 8): `14` (`mia`), `12` (`lafc`, `lag`, `por`), `11` (`cin`, `atl`, `rsl`), `10` (`clb`, `nycfc`, `sea`). Transfers violating roster cap, intl slots, or weekly salary cap are blocked by `checkMlsIncomingSigningCompliance`.
- **MLS Cup Playoffs (`createMlsPlayoffsBracket`)**: Triggered after **MD 18** (`regularSeasonEnded`) if playing in `mls`. Top **4** clubs from East & West enter single-elimination knockout:
  1. Conference Semifinals (East #1 vs #4, #2 vs #3; West #1 vs #4, #2 vs #3)
  2. Conference Finals (higher seed hosts)
  3. MLS Cup Final (East winner vs West winner; champion earns **€6,500,000** prize money & `+1` trophy; pauses `seasonComplete` until eliminated or champion crowned).

### 3. Complete 80-Club Directory (`CLUB_BLUEPRINTS` in `src/engine/data.ts`)

<details>
<summary>All 80 Playable Clubs Across 8 Leagues (Click to expand full reference table)</summary>

| League | ID | Club Name | Short | OVR | Budget (€) | Target Rank | Bonus (€) | Default Form. | Squad | Stadium |
| :--- | :--- | :--- | :--- | :---: | ---: | :---: | ---: | :---: | :---: | :--- |
| PL | `ars` | Arsenal | ARS | 87 | 145,000,000 | Top 1 | 22,000,000 | 4-3-3 | 22 | Emirates Stadium |
| PL | `liv` | Liverpool | LIV | 86 | 140,000,000 | Top 2 | 20,000,000 | 4-2-3-1 | 21 | Anfield |
| PL | `mci` | Manchester City | MCI | 85 | 148,000,000 | Top 1 | 22,000,000 | 4-3-3 | 21 | Etihad Stadium |
| PL | `che` | Chelsea | CHE | 84 | 120,000,000 | Top 4 | 15,000,000 | 4-2-3-1 | 21 | Stamford Bridge |
| PL | `mun` | Manchester United | MUN | 83 | 112,000,000 | Top 4 | 14,000,000 | 3-4-2-1 | 22 | Old Trafford |
| PL | `tot` | Tottenham Hotspur | TOT | 83 | 98,000,000 | Top 4 | 13,000,000 | 4-2-3-1 | 21 | Tottenham Hotspur Stadium |
| PL | `new` | Newcastle United | NEW | 82 | 92,000,000 | Top 6 | 11,000,000 | 4-3-3 | 21 | St. James' Park |
| PL | `avl` | Aston Villa | AVL | 81 | 86,000,000 | Top 6 | 10,500,000 | 4-2-3-1 | 21 | Villa Park |
| PL | `bha` | Brighton & Hove Albion | BHA | 81 | 64,000,000 | Top 7 | 9,000,000 | 4-2-3-1 | 21 | Amex Stadium |
| PL | `nfo` | Nottingham Forest | NFO | 80 | 58,000,000 | Top 8 | 8,500,000 | 4-2-3-1 | 21 | City Ground |
| LaLiga | `rma` | Real Madrid | RMA | 88 | 145,000,000 | Top 1 | 20,000,000 | 4-3-3 | 21 | Santiago Bernabéu |
| LaLiga | `fcb` | FC Barcelona | BAR | 86 | 118,000,000 | Top 2 | 17,000,000 | 4-2-3-1 | 21 | Spotify Camp Nou |
| LaLiga | `atm` | Atlético Madrid | ATM | 83 | 86,000,000 | Top 3 | 13,000,000 | 4-4-2 | 21 | Riyadh Air Metropolitano |
| LaLiga | `ath` | Athletic Bilbao | ATH | 82 | 54,000,000 | Top 4 | 10,000,000 | 4-2-3-1 | 21 | San Mamés |
| LaLiga | `rso` | Real Sociedad | RSO | 81 | 48,000,000 | Top 5 | 9,000,000 | 4-3-3 | 21 | Reale Arena |
| LaLiga | `vil` | Villarreal | VIL | 80 | 46,000,000 | Top 5 | 9,000,000 | 4-4-2 | 21 | Estadio de la Cerámica |
| LaLiga | `bet` | Real Betis | BET | 80 | 40,000,000 | Top 6 | 8,000,000 | 4-2-3-1 | 21 | Benito Villamarín |
| LaLiga | `sev` | Sevilla | SEV | 79 | 36,000,000 | Top 7 | 7,000,000 | 4-3-3 | 21 | Ramón Sánchez-Pizjuán |
| LaLiga | `val` | Valencia | VAL | 79 | 34,000,000 | Top 7 | 6,800,000 | 4-2-3-1 | 21 | Mestalla |
| LaLiga | `cel` | Celta Vigo | CEL | 79 | 30,000,000 | Top 8 | 6,500,000 | 3-4-3 | 21 | Abanca-Balaídos |
| Bund. | `fcbm` | Bayern Munich | BAY | 86 | 132,000,000 | Top 1 | 18,000,000 | 4-2-3-1 | 21 | Allianz Arena |
| Bund. | `b04` | Bayer Leverkusen | B04 | 82 | 82,000,000 | Top 2 | 14,000,000 | 3-4-2-1 | 21 | BayArena |
| Bund. | `bvb` | Borussia Dortmund | BVB | 82 | 78,000,000 | Top 3 | 12,000,000 | 4-2-3-1 | 21 | Signal Iduna Park |
| Bund. | `rbl` | RB Leipzig | RBL | 81 | 70,000,000 | Top 4 | 11,000,000 | 4-4-2 | 21 | Red Bull Arena |
| Bund. | `vfb` | VfB Stuttgart | VFB | 81 | 52,000,000 | Top 5 | 9,000,000 | 4-2-3-1 | 21 | MHPArena |
| Bund. | `sge` | Eintracht Frankfurt | SGE | 79 | 48,000,000 | Top 6 | 8,500,000 | 4-2-3-1 | 21 | Deutsche Bank Park |
| Bund. | `scf` | SC Freiburg | SCF | 79 | 38,000,000 | Top 7 | 7,000,000 | 4-2-3-1 | 21 | Europa-Park Stadion |
| Bund. | `bmg` | Borussia Mönchengladbach | BMG | 79 | 36,000,000 | Top 7 | 6,800,000 | 4-2-3-1 | 21 | Borussia-Park |
| Bund. | `tsg` | TSG Hoffenheim | TSG | 78 | 34,000,000 | Top 8 | 6,500,000 | 3-4-1-2 | 21 | PreZero Arena |
| Bund. | `m05` | Mainz 05 | M05 | 78 | 30,000,000 | Top 8 | 6,000,000 | 3-4-2-1 | 21 | MEWA Arena |
| L1 | `psg` | Paris Saint-Germain | PSG | 86 | 138,000,000 | Top 1 | 16,000,000 | 4-3-3 | 21 | Parc des Princes |
| L1 | `om` | Olympique de Marseille | OM | 81 | 60,000,000 | Top 3 | 10,000,000 | 4-2-3-1 | 21 | Orange Vélodrome |
| L1 | `asm` | AS Monaco | ASM | 81 | 64,000,000 | Top 3 | 10,000,000 | 4-2-3-1 | 21 | Stade Louis II |
| L1 | `ol` | Olympique Lyonnais | OL | 80 | 48,000,000 | Top 5 | 8,000,000 | 4-3-3 | 21 | Groupama Stadium |
| L1 | `losc` | Lille OSC | LOSC | 80 | 50,000,000 | Top 4 | 8,500,000 | 4-2-3-1 | 21 | Stade Pierre-Mauroy |
| L1 | `ogcn` | OGC Nice | OGCN | 79 | 44,000,000 | Top 5 | 7,500,000 | 3-4-3 | 21 | Allianz Riviera |
| L1 | `rcl` | RC Lens | RCL | 79 | 38,000,000 | Top 6 | 6,800,000 | 3-4-1-2 | 21 | Stade Bollaert-Delelis |
| L1 | `srfc` | Stade Rennais | SRFC | 79 | 40,000,000 | Top 6 | 6,800,000 | 4-3-3 | 21 | Roazhon Park |
| L1 | `rcs` | RC Strasbourg | RCS | 78 | 32,000,000 | Top 7 | 5,800,000 | 4-2-3-1 | 21 | Stade de la Meinau |
| L1 | `sb29` | Stade Brestois | SB29 | 78 | 26,000,000 | Top 8 | 5,200,000 | 4-3-3 | 21 | Stade Francis-Le Blé |
| Port. | `scp` | Sporting CP | SCP | 82 | 44,000,000 | Top 1 | 8,000,000 | 3-4-3 | 21 | Estádio José Alvalade |
| Port. | `slb` | SL Benfica | SLB | 82 | 48,000,000 | Top 2 | 8,000,000 | 4-2-3-1 | 21 | Estádio da Luz |
| Port. | `fcp` | FC Porto | FCP | 81 | 42,000,000 | Top 2 | 7,500,000 | 4-2-3-1 | 21 | Estádio do Dragão |
| Port. | `scb` | SC Braga | SCB | 78 | 24,000,000 | Top 4 | 5,000,000 | 4-2-3-1 | 21 | Estádio Municipal de Braga |
| Port. | `vsc` | Vitória de Guimarães | VSC | 77 | 15,000,000 | Top 5 | 3,800,000 | 4-3-3 | 21 | Estádio D. Afonso Henriques |
| Port. | `fam` | FC Famalicão | FAM | 76 | 12,000,000 | Top 6 | 3,200,000 | 4-2-3-1 | 21 | Estádio Municipal de Famalicão |
| Port. | `gil` | Gil Vicente | GIL | 75 | 9,500,000 | Top 7 | 2,800,000 | 4-3-3 | 21 | Estádio Cidade de Barcelos |
| Port. | `mor` | Moreirense | MOR | 75 | 10,000,000 | Top 7 | 2,900,000 | 4-2-3-1 | 21 | Parque Joaquim de Almeida Freitas |
| Port. | `rio` | Rio Ave | RIO | 75 | 9,000,000 | Top 8 | 2,700,000 | 3-4-3 | 21 | Estádio dos Arcos |
| Port. | `estp` | Estoril Praia | EST | 75 | 8,800,000 | Top 8 | 2,600,000 | 4-3-3 | 21 | Estádio António Coimbra da Mota |
| Turkey | `gs` | Galatasaray | GS | 81 | 48,000,000 | Top 1 | 7,500,000 | 4-2-3-1 | 21 | RAMS Park |
| Turkey | `fb` | Fenerbahçe | FB | 80 | 46,000,000 | Top 2 | 7,000,000 | 4-2-3-1 | 21 | Ülker Stadium |
| Turkey | `bjk` | Beşiktaş | BJK | 80 | 32,000,000 | Top 3 | 5,500,000 | 4-2-3-1 | 21 | Tüpraş Stadium |
| Turkey | `ts` | Trabzonspor | TS | 78 | 24,000,000 | Top 4 | 4,500,000 | 4-2-3-1 | 21 | Papara Park |
| Turkey | `ibfk` | İstanbul Başakşehir | IBFK | 76 | 18,000,000 | Top 5 | 3,600,000 | 4-3-3 | 21 | Başakşehir Fatih Terim |
| Turkey | `sam` | Samsunspor | SAM | 75 | 14,000,000 | Top 6 | 3,200,000 | 4-2-3-1 | 21 | Samsun 19 Mayıs Stadium |
| Turkey | `goz` | Göztepe | GOZ | 75 | 13,000,000 | Top 7 | 3,000,000 | 3-4-1-2 | 21 | Gürsel Aksel Stadium |
| Turkey | `kon` | Konyaspor | KON | 75 | 11,000,000 | Top 7 | 2,800,000 | 4-2-3-1 | 21 | Medaş Konya Büyükşehir |
| Turkey | `ala` | Alanyaspor | ALA | 75 | 10,500,000 | Top 8 | 2,600,000 | 4-2-3-1 | 21 | GAİN Park Stadyumu |
| Turkey | `riz` | Çaykur Rizespor | RIZ | 75 | 11,500,000 | Top 8 | 2,700,000 | 4-2-3-1 | 21 | Çaykur Didi Stadium |
| PGPL | `prs` | Persepolis FC | PRS | 76 | 14,000,000 | Top 1 | 4,800,000 | 4-4-2 | 21 | Azadi Stadium |
| PGPL | `tra` | Tractor SC | TRA | 76 | 13,500,000 | Top 1 | 4,500,000 | 4-3-3 | 21 | Yadegar-e Emam Stadium |
| PGPL | `sep` | Sepahan SC | SEP | 75 | 12,800,000 | Top 2 | 3,800,000 | 4-3-3 | 21 | Naghsh-e Jahan Stadium |
| PGPL | `est` | Esteghlal FC | EST | 75 | 13,000,000 | Top 2 | 4,000,000 | 4-4-2 | 21 | Azadi Stadium |
| PGPL | `fol` | Foolad Khuzestan | FOL | 73 | 9,200,000 | Top 4 | 2,800,000 | 4-4-2 | 21 | Foolad Arena |
| PGPL | `gol` | Gol Gohar Sirjan | GOL | 73 | 8,800,000 | Top 5 | 2,500,000 | 4-3-3 | 21 | Shahid Soleimani Stadium |
| PGPL | `mal` | Malavan Bandar Anzali | MAL | 72 | 7,200,000 | Top 6 | 2,100,000 | 4-5-1 | 21 | Takhti Anzali |
| PGPL | `zob` | Zob Ahan Isfahan | ZOB | 72 | 7,400,000 | Top 7 | 2,000,000 | 4-4-2 | 21 | Fooladshahr Stadium |
| PGPL | `alu` | Aluminium Arak | ALU | 71 | 6,500,000 | Top 8 | 1,800,000 | 5-4-1 | 21 | Imam Khomeini Arak |
| PGPL | `nas` | Nassaji Mazandaran | NAS | 70 | 6,200,000 | Top 8 | 1,700,000 | 4-4-2 | 21 | Vatani Stadium |
| MLS | `mia` | Inter Miami CF (East) | MIA | 80 | 28,000,000 | Top 1 | 7,500,000 | 4-3-3 | 21 | Chase Stadium |
| MLS | `clb` | Columbus Crew (East) | CLB | 77 | 20,000,000 | Top 2 | 5,200,000 | 3-5-2 | 21 | Lower.com Field |
| MLS | `cin` | FC Cincinnati (East) | CIN | 76 | 19,000,000 | Top 3 | 4,800,000 | 3-5-2 | 21 | TQL Stadium |
| MLS | `nycfc` | New York City FC (East) | NYC | 75 | 17,500,000 | Top 5 | 3,600,000 | 4-3-3 | 21 | Yankee Stadium |
| MLS | `atl` | Atlanta United (East) | ATL | 75 | 18,500,000 | Top 5 | 3,800,000 | 4-3-3 | 21 | Mercedes-Benz Stadium |
| MLS | `lafc` | Los Angeles FC (West) | LAFC | 78 | 23,000,000 | Top 2 | 6,200,000 | 4-3-3 | 21 | BMO Stadium |
| MLS | `lag` | LA Galaxy (West) | LAG | 77 | 21,500,000 | Top 2 | 5,500,000 | 4-3-3 | 21 | Dignity Health Sports Park |
| MLS | `sea` | Seattle Sounders FC (West) | SEA | 76 | 18,000,000 | Top 4 | 4,200,000 | 4-4-2 | 21 | Lumen Field |
| MLS | `rsl` | Real Salt Lake (West) | RSL | 74 | 14,500,000 | Top 6 | 3,100,000 | 4-4-2 | 21 | America First Field |
| MLS | `por` | Portland Timbers (West) | POR | 74 | 14,000,000 | Top 7 | 2,900,000 | 4-3-3 | 21 | Providence Park |

</details>

### 4. Continental & International Club Competitions (`src/engine/internationalCompetitions.ts`)
- **`10` Competitions** grouped into 3 UI regions (`europe`, `asia`, `americas-africa`), plus **`48` non-UEFA synthetic partner clubs** (`GLOBAL_NON_UEFA_CLUBS`: `16` AFC, `16` CONMEBOL, `8` CAF, `8` CONCACAF — each with OVR & a real-world named star player for Awards/Scorer rankings):

| ID | Short | Competition | Confed. | Format | Participation (€) | Win (€) | QF / SF / RU / Winner (€) |
| :--- | :---: | :--- | :---: | :--- | ---: | ---: | :--- |
| `ucl` | `UCL` | UEFA Champions League | UEFA | `league-phase` | 15,500,000 | 2,200,000 | 10.5M / 12.5M / 15.5M / **22.0M** |
| `uel` | `UEL` | UEFA Europa League | UEFA | `league-phase` | 5,200,000 | 750,000 | 2.8M / 4.2M / 5.5M / **9.5M** |
| `uecl` | `UECL` | UEFA Conference League | UEFA | `league-phase` | 3,100,000 | 450,000 | 1.4M / 2.3M / 3.2M / **5.6M** |
| `usc` | `USC` | UEFA Super Cup | UEFA | `super-cup` (1 match) | 3,500,000 | 0 | 0 / 0 / 1.5M / **5.0M** |
| `acle` | `ACLE` | AFC Champions League Elite | AFC | `group-stage` | 4,500,000 | 550,000 | 1.8M / 2.8M / 4.5M / **10.0M** |
| `acl2` | `ACL2` | AFC Champions League Two | AFC | `group-stage` | 1,500,000 | 220,000 | 0.65M / 1.1M / 1.8M / **3.2M** |
| `libertadores` | `LIB` | Copa Libertadores | CONMEBOL | `group-stage` | 6,000,000 | 800,000 | 2.5M / 4.0M / 7.0M / **18.0M** |
| `sudamericana` | `SUD` | Copa Sudamericana | CONMEBOL | `group-stage` | 2,200,000 | 300,000 | 1.0M / 1.6M / 2.4M / **6.0M** |
| `caf-cl` | `CAF` | CAF Champions League | CAF | `group-stage` | 1,800,000 | 260,000 | 0.9M / 1.4M / 2.2M / **4.0M** |
| `concacaf-cc` | `CCC` | CONCACAF Champions Cup | CONCACAF | `knockout-bracket` | 2,000,000 | 300,000 | 1.0M / 1.75M / 2.5M / **5.0M** |

### 5. Player Database, Schema, Formulas & Progression
- **Where Data Lives & How It Is Loaded**:
  - Static blueprints live inside TypeScript arrays (`CLUB_BLUEPRINTS`, `ABROAD_PLAYER_BLUEPRINTS`, `FREE_AGENT_NAMES`) in `src/engine/data.ts` and `src/engine/season.ts` — there are **no external `.json` or SQL databases**.
  - On `createNewCareer`, `buildAllClubs()` hydrates all `80` clubs (`1,682` players), runs `autoPickLineup`, `assignSquadShirtNumbers`, `ensurePlayerNationalityProfile`, `ensurePlayerCondition`, `ensurePlayerCareerProfile`, and `ensurePlayerAchievements`, plus `buildInitialAbroadPlayers()` (`14` Iranian/Asian abroad stars such as Taremi, Azmoun, Kubo, Mitoma, Al-Dawsari).
  - **Duplicate Player Names Audit**: A programmatic check of `buildAllClubs()` shows **12 player names still appear across multiple clubs**: `Enzo Moreau` (`9` clubs: ATM, RSO, B04, BVB, RBL, SGE, OL, SCP, GS), `Kieran Walsh` (`3` clubs: B04, BVB, SGE), `Gabriel Jesus` (ARS & BAR), `Elliot Anderson` (MCI & NFO), `Antony` (BET & POR), `Cucho Hernández` (BET & CLB), `Lucas Bennett` (VAL & SCP), `Baptiste Santamaria` (OGCN & SRFC), `Manu Silva` (SLB & VSC), `Amir Hadžiahmetović` (BJK & RIZ), `Berkay Özcan` (IBFK & RIZ), and `Serdar Dursun` (ALA & PRS). They have distinct generated IDs (`{clubId}-{index}`) so club deduplication allows them across clubs.
- **`Player` Fields (`src/engine/types.ts`)**:
  - Core: `id`, `name`, `position` (`GK`/`DEF`/`MID`/`FWD`), `role` (`GK`, `CB`, `LB`, `RB`, `LWB`, `RWB`, `CDM`, `CM`, `CAM`, `LM`, `RM`, `LW`, `RW`, `ST`, `CF`), `age`, `rating` (OVR), `potential`, `peakRating`, `value`, `wage`, `shirtNumber`, `isCaptain`.
  - Season & Career Stats: `goals`, `assists`, `appearances`, `yellowCards`, `redCards`, `suspendedMatches`, `cleanSheets`, `matchRatingSum`, `careerAppearances`, `careerGoals`, `careerAssists`, `careerTrophies`, `achievements`.
  - Nationality & International: `nationality`, `secondaryNationality`, `representedNation`, `internationalCaps`, `internationalGoals`, `internationalAssists`, `internationalCallUp`, `lastInternationalMatchday`.
  - Condition & Mental: `morale` (0–100), `fatigue` (0–100), `sharpness` (0–100), `fitness`, `ambition`, `motivation`, `personality` (`driven`/`loyal`/`balanced`/`relaxed`), `traits` (2 `SocialTrait`s), `injury`, `rehabPlan`, `retirementStatus`, `lastPlayedMatchday`, `benchStreak`.
  - Transfer & Contract: `contractYears` (1–5), `monthsAtClub`, `transferRequested`, `availabilityStatus`, `askingPrice`, `loanInfo`.
- **Important Note on Player Attributes**: Individual technical/physical attribute bars (Pace, Shooting, Passing, Dribbling, Defending, Physical) are **NOT stored on `Player`**. In `matchSim.ts`, `getAssisterSelectionWeight` computes proxy creativity (`passing`, `dribbling`) strictly from `player.rating + role/position offset`.
- **Market Value & Wage Formulas (`src/engine/data.ts:72-88`)**:
  ```text
  ratingFactor = max(1, rating - 60)^2.35 * 42,000
  ageMult = age<=21 ? 1.28 : age<=24 ? 1.18 : age<=28 ? 1.04 : age<=31 ? 0.78 : 0.48
  playerValue = round_nearest_100k( max(450_000, ratingFactor * ageMult) )

  weeklyWage = max(8_000, round_nearest_1k( max(1, rating - 58)^2.1 * 180 ))
  ```
- **Progression, Aging & Longevity (`src/engine/season.ts:1982-2055`, `retirement.ts`)**:
  - `trainingBoost` = training facility bonus (`+0.12` if Lv≥4, `+0.05` if Lv≥2) + academy (`+0.035/lv` above Lv1) + sporting/academy directors (`+0.03` each) + dressing-room harmony (`+0.12` if ≥80, `+0.06` if ≥70) + winning culture (rank 1 `+0.14` / top3 `+0.08` / 4-win streak `+0.06` / morale ≥76 `+0.05`).
  - `strongGrowthCulture` (`trainingBoost >= 0.22`) can also raise `potential` by `+1` (up to `94`) for players `<=24` (`35%` chance).
  - Yearly `delta` by `nextAge`:
    - `<=21`: if `rating < cap`, `75%+trainingBoost` (cap `96%`) chance of `+1` or `+2` (`38%`, or `54%` with strong culture).
    - `22–25`: if `rating < cap`, `48%+trainingBoost` (cap `92%`) chance of `+1` (or `+2` `28%` with strong culture).
    - `26–29`: `min(55%, 18%+trainingBoost)` chance of `+1`; `12%` (`2%` with strong culture) chance of `-1`.
    - `30–33`: `18%` (high longevity/strong culture) or `45%` chance of `-1`.
    - `34+`: if `fitness>=86 && personality==='driven'`, `55%` chance `-1`; else `55–75%` chance `-2`, otherwise `-1`.
  - OVR clamped to `[60, 94]`. Winning-streak mid-season bonus: every 3rd consecutive win lifts 1 starter (`age <= 26`, `< cap`) by `+1` OVR (`season.ts:1247`).
- **Injuries, Sharpness, Fatigue & Morale (`src/engine/injuriesAndMorale.ts`)**:
  - **Condition Modifier** (`getPlayerConditionModifier`, clamped `-7..+2.5`):
    ```text
    moraleMod   = (morale - 70) * 0.08
    fatigueMod  = fatigue > 45 ? -((fatigue - 45) * 0.14) : (25 - fatigue) * 0.03
    sharpMod    = (sharpness - 78) * 0.04
    injuredPen  = player.injury ? -14 : 0
    ```
  - **In-Match Injury**: Base `0.0045` per active minute + fatigue penalty (`+0.008` if `fatigue>=70`, `+0.003` if `>=52`) − fitness mitigation (`(fitness-75)*0.0001`). Severity roll: `<0.58` minor (`1–2` MD), `<0.90` moderate (`2–4` MD), else severe (`4–7` MD).

### 6. Managers, Staff/Directors, National Teams & Referees
- **Manager Profile (`managerEngine.ts`)**: `6` avatars (`classic-suit`, `tracksuit`, `tactician`, `modern-boss`, `veteran-coach`, `legend`), `18` manager nationalities (`MANAGER_NATIONALITIES`), default profile `"Alex Mercer"` (`ENG`, reputation `64`, 3-year contract, weekly salary `max(18_000, round_1k(club.baseOvr*650 + rep*350 - 22_000))`, initial job security `78`).
- **Owner Hub Staff & Directors (`stockMarketEngine.ts`)**:
  - `6` AI Head Coach candidates (OVR `73–85`, salary `€28K–€82K/wk`).
  - `6` Directors (`2` per role: `sporting`, `commercial`, `academy`, each with specialty & weekly fee).
- **National Teams & Federations (`nationalTeamEngine.ts`)**:
  - **`36` National Teams** across **`6` Confederations**: AFC (`8`: IRN, JPN, KOR, AUS, KSA, UZB, QAT, IRQ), UEFA (`12`: FRA, ESP, ENG, GER, POR, NED, ITA, BEL, CRO, TUR, NOR, SUI), CONMEBOL (`5`: ARG, BRA, URU, COL, ECU), CONCACAF (`4`: USA, MEX, CAN, CRC), CAF (`6`: MAR, SEN, NGA, EGY, CIV, ALG), OFC (`1`: NZL).
  - Squads pull real matching players from all 80 clubs (`nationality` or `representedNation` or `secondaryNationality`); if fewer than 18 exist for a nation/position, deterministic synthetic international players (`buildSyntheticNationalPlayers`) fill up to 22–26 players.
  - **Tournament Cycle**: Even seasons (`season % 2 === 0`): **FIFA World Cup** + UEFA Nations League (UEFA) or World Cup Qualifiers. Odd seasons: **Continental Championship** (Asian Cup, EURO, Copa América, AFCON, Gold Cup, OFC Nations) + EURO/AFC/WC Qualifiers. All formatted as 8 teams (2 groups of 4, MDs 3/7/11) → Semis (MD 14) → Final (MD 17).
- **Referees (`referees.ts`)**: **`12` real-inspired referee profiles** (`Michael Oliver`, `Anthony Taylor`, `Mateu Soriano`, `Jesús Gil`, `Felix Zwayer`, `Daniel Siebert`, `Clément Turpin`, `François Letexier`, `Szymon Marciniak`, `Daniele Orsato`, `Artur Soares Dias`, `Halil Umut Meler`), each with `style` (`balanced`/`physical`/`strict`/`card-happy`/`lenient`), `strictness`, `cardTendency`, `penaltyThreshold`, `varReliance`, `consistency`, `controversyRate`.
- **Sponsors (`sponsors.ts` & `stockMarketEngine.ts`)**: **`12` real-world inspired retail sponsors** (`Fly Emirates`, `Qatar Airways`, `Etihad Airways`, `Rakuten`, `TeamViewer`, `Standard Chartered`, `Spotify`, `Snapp!`, `Digikala`, `Hamrah-e Aval`, `THY Turkish Airlines`, `Red Bull Global`) + **`4` Owner Hub partner packages** (`Apex Global Energy`, `Helios FinTech Bank`, `Titan Cloud Systems`, `Orion Luxury Mobility`).


---

## Part C: Game Systems (Logic & Formulas)

### 1. Match Engine (`src/engine/matchSim.ts`, `tacticsEngine.ts`, `formations.ts`, `referees.ts`, `commentary.ts`)

#### A. Live Match Initialization (`createLiveMatch`)
1. **Referee Assignment (`assignMatchReferee`)**: Picks deterministically/randomly from `REFEREE_POOL` (`12` referees), weighting stricter/experienced officials (`strictness >= 0.65`) for derby clashes.
2. **Tactical Matchup Calculation (`computeTacticalMatchupModifiers`)**:
   - Compares Home vs Away `TacticalStyle` (rock-paper-scissors style bonuses), `PassingStyleOption`, `DefensiveLineLevel`, `PressingIntensityLevel`, `TeamWidthOption`, and `familiarity` (`0..100`).
   - Also applies **AI Tactical Adaptation**: if an AI club plays against the user's club (`aiAdaptationNote`), the AI tweaks its style/mentality relative to relative OVR strength (`tacticsEngine.ts`).
3. **Possession Baseline (`homePossession`, clamped `30..70`)**:
   ```text
   midDiff = (homeMidfield + homeTacticalBonus.midfield) - (awayMidfield + awayTacticalBonus.midfield)
   homePossession = clamp(30, 70,
     round(50 + midDiff * 0.8 + homeMentality.possessionBonus - awayMentality.possessionBonus
           + (homeTacticalBonus.possession - awayTacticalBonus.possession) * 0.55 + 2)
   )
   ```
   *(Notice the `+2` home possession bias.)*
4. **Lineups & Benches**: Starters = `squad[0..10]` (`homeActiveIds`/`awayActiveIds`), Bench = up to `9` available players from `squad[11..]` (`isPlayerAvailableForSelection`: not injured and `suspendedMatches === 0`). `maxSubs = 5`.

#### B. Mentality & Condition Modifiers
- **Mentalities (`getMentalityModifiers` in `formations.ts`)**:
  - `ultra-defensive`, `defensive`, `balanced`, `attacking`, `all-out` adjust `attackFactor`, `defenseFactor`, and `possessionBonus`.
- **Chemistry / Harmony (`src/engine/harmony.ts`)**:
  - Individual player chemistry bonus based on `monthsAtClub`: `<1m` = `0`, `1–5.9m` = `+1`, `6–11.9m` = `+2`, `12–23.9m` = `+3`, `24m+` = `+4` OVR.
  - Club `harmonyScore` (`15..100`) maps piecewise linearly from Starter `avgMonths` (`0m → 15%`, `1m → 40%`, `6m → 70%`, `12m → 90%`, `24m+ → 100%`). Passed into `MatchSimContext` as `homeChemistryBoost` / `awayChemistryBoost` along with `passingCoordBonus` and `disciplineRiskMod` from `getPairwiseMatchEffects` (`relationshipsEngine.ts`).
- **Home Advantage**: Built directly into effective attack/defense comparisons as **`+2.2` OVR** on home attack and **`+1.8` OVR** on home defense (`matchSim.ts:715-716`).

#### C. Minute-by-Minute Simulation Loop (`stepLiveMatch`, minutes `1..90` or `1..120`)
Every tick advances `minute += 1`:
1. **Effective Attack & Defense**:
   ```text
   effHomeAtk = homeRates.attack + matchup.homeBonus.attack + avgCondDelta*0.45 + homeChem*0.55 + derbyBoost - homeReds*4.2
   effHomeDef = homeRates.defense + matchup.homeBonus.defense + avgCondDelta*0.45 + homeChem*0.45 - homeReds*4.5
   (derbyBoost = 0.9 if rivalry match else 0; same structure for away)
   ```
2. **Chance Generation Probability per Minute**:
   ```text
   homeAttackEdge = (effHomeAtk + 2.2 - effAwayDef) * 0.015
   awayAttackEdge = (effAwayAtk - (effHomeDef + 1.8)) * 0.015

   homeChanceProb = clamp(0.05, 0.25, ((0.125 + homeAttackEdge) * homeMent.attackFactor) / awayMent.defenseFactor)
   awayChanceProb = clamp(0.04, 0.23, ((0.110 + awayAttackEdge) * awayMent.attackFactor) / homeMent.defenseFactor)
   ```
3. **Attack Resolution (`evaluateAttackChance`)**:
   - `8.5%` chance → **Offside** (`offside` event, stops attack).
   - Otherwise **Shot++**, xG added (`0.06 + rng()*0.16` Home; `0.05 + rng()*0.15` Away).
   - **Goal Threshold**:
     ```text
     baseGoalTh = (isHome ? 0.11 : 0.105) + passingCoordBonus * 0.18
     goalThreshold = clamp(0.05, 0.24, baseGoalTh + atkEdge * 0.65)
     ```
   - Outcome roll `r ∈ [0, 1)`:
     - `r < goalThreshold`: **VAR Goal Check** (`evaluateGoalVarCheck`). If overturned → `var` event (`var-goal-overturned`), no goal. Else **Goal** (`onTarget++`, updates score, computes `situationTag` like equalizer/go-ahead/comeback/late-winner, updates `goalScorerIds`).
     - `r < goalThreshold + 0.34`: **GK Save** (`onTarget++`, `45%` chance triggers follow-up `corner` event).
     - `r < goalThreshold + 0.41`: **Woodwork** hit.
     - Else (`26%` conditional): **Miss**.
4. **Scorer & Assister Selection (`pickWeightedScorer` & `selectGoalAssister`)**:
   - **Scorer weights**: `GK = 0.02`, `FWD = 6.5 + (rating - 70)*0.12`, `MID = 2.8 + (rating - 70)*0.06`, `DEF = 0.7`.
   - **Unassisted origins**: Direct free kick (`4.5%`, or `16%` if free kick within last 2 mins), Rebound (`6%`, or `18%` after recent save/woodwork), Solo run (`7.5%` + `2.5%` if creator/OVR≥85), Own goal (`1.5%`), scaled down by `1 - passingCoordBonus * 0.9`.
   - **Open-play Assister weights (`getAssisterSelectionWeight`)**:
     - Role base weight: Primary creators (`CAM`, `AM`, `LW`, `RW`, `LM`, `RM`, etc.) = `5.2`; Secondary (`CM`, `LB`, `RB`, `WB`, etc.) = `3.8`; Forwards = `2.4`; `CDM` = `2.1`; `CB` = `0.65`; `GK` = `0.03`.
     - Multiplied by derived `creativity` multiplier (`0.45..1.85` from rating+role proxy passing/dribbling), `formMult` (`0.72..1.45` from morale/sharpness/season G+A), and recent-touch multiplier (`2.6x` if active in prior 1 min, `1.9x` if within 4 mins).
5. **Penalty Box Incidents, Fouls, Cards & Injuries**:
   - **Box Incident**: `1.1%` (`1.5%` in derbies) per minute (mins `11..117`, excl `90`, `105`). Evaluates `handball` (34%) or `foul` (66%) via `evaluatePenaltyIncident`. Awarded penalties convert using shooter OVR vs GK OVR + `selectGoalAssister(..., goalOrigin: 'penalty')`.
   - **Fouls & Discipline**: Standard foul check scaled by referee `strictness` & `cardTendency` plus `disciplineRiskMod` (from dressing-room conflicts!). Can produce `yellow` (2nd yellow → `red`), straight `red` (removing player from `activeIds`), or `freekick`.
   - **Injuries & Auto-Subs**: Per-minute injury roll via `rollInMatchInjury`. Severe/moderate injuries force substitution if subs remain (`pickBestMatchSubstitute`) or drop team down a player; minor injuries either auto-sub (if `autoSubMinorInjuries` enabled) or emit an interactive `matchAlert` prompting the user in `LiveMatchView`.
   - **AI Substitutions**: AI evaluates tired/booked/underperforming starters during minutes `55–85` and performs up to 5 tactical/freshness substitutions.
6. **Full-Time, Extra Time & Penalties**:
   - At `90'`: if `mustHaveWinner && isTieLevelAtFullTime` (cup/playoff/two-legged aggregate tie), sets `extraTime = true` (`91'–120'`).
   - At `120'` (or `90'` non-ET): if still tied and `mustHaveWinner`, runs `resolvePenaltyShootout` (best-of-5 + sudden death up to 12 rounds; conversion prob `clamp(0.62, 0.88, 0.76 + (shooter.rating - gk.rating) * 0.004)`).

#### D. Commentary System (`src/engine/commentary.ts`, `commentarySync.ts`)
- **Active**: `buildBroadcastCommentaryLine` formats bilingual (`en`/`fa`) match events across `kickoff`, `goal`, `var`, `save`, `woodwork`, `miss`, `offside`, `corner`, `freekick`, `yellow`, `red`, `penalty`, `handball`, `injury`, `substitution`, `halftime`, `fulltime`.
- **Dead Code**: `buildSpokenCommentaryLine` (`commentary.ts`) and `CommentaryQueueManager` / `shouldSpeakEventAtSpeed` (`commentarySync.ts`) are exported & unit-tested but never connected to UI (`LiveMatchView` passes `isCommentaryActive: false, audioMutedOrSilent: true` to `getAdaptiveTickDelayMs`).

---

### 2. Season Flow, Calendar & Rollover (`src/engine/season.ts`)

#### A. Calendar & Matchday Structure (`18` Regular Matchdays + Postseason)
- **Domestic League**: Matchdays `1..18` (2 legs against every other club in the 10-team league).
- **Transfer Windows**: **Always open** — no winter/summer window lock exists (`submitOutgoingTransferOffer` and `buyMarketPlayer` work on any MD `1..18`).
- **Synchronized World Calendar on `commitMatchday`**:
  - Simulates user's league (`fx.matchday === md`) AND all other **7 leagues** (`leagueFixtures`) simultaneously.
  - **MD 5, 11, 16**: International Break Windows (`simulateInternationalWindow`) update caps/goals/call-ups.
  - **MD 6, 12, 17**: Playable Domestic Cup rounds (QF, SF, Final).
  - **MD 9**: Half-season `recalculateStockMarketPrices('half-season')` + half-season shareholder dividends.
  - **MD 18 (`regularSeasonEnded`)**:
    - Triggers **Annual Global Awards Ceremony** (`runAnnualAwardsCeremony`).
    - Triggers **Season-End Stock Market Recalculation** + dividends.
    - If `leagueId === 'mls'`, spawns **MLS Cup Playoffs** bracket (`seasonComplete` stays `false` until user is eliminated or wins MLS Cup).
  - **Every Even Matchday (`md % 2 === 0`)**: AI transfer activity (`simulateAiTransferActivity`), AI manager movements (`simulateAiManagerMovements`), national team camps/AI matches, loan/transfer request/offer ticks.

#### B. Season Rollover (`advanceToNewSeason`, `src/engine/season.ts:1903-2352`)

| State Area | Reset at Season Rollover | Persists / Advances |
| :--- | :--- | :--- |
| **Season / MD** | `matchday = 1`, `seasonComplete = false`, `lastMatchdayResults = []`, `mlsPlayoffs = undefined` | `season += 1`, `history` appends `SeasonHistoryEntry`, `trophiesWon` |
| **Players** | `goals`, `assists`, `appearances`, `yellowCards`, `redCards`, `suspendedMatches`, `cleanSheets`, `matchRatingSum`, `internationalGoals`, `internationalAssists`, `internationalCallUp`, `injury` cleared; `fatigue = 12`, `sharpness = 82` | `age += 1`, `rating` (+development/decline), `peakRating`, `potential`, `contractYears = max(1, contractYears - 1)`, `monthsAtClub += 3`, `career*` stats, `achievements` |
| **Clubs & Lineups** | `tactics.lastTacticalTrainingMatchday = 0`; `autoPickLineup` updates `baseOvr` | `budget` (+ prize money + sponsor objective bonus), `squad` (post-loan return & retirements), `tactics` |
| **Schedule & Market** | Fresh double round-robin `fixtures` & `leagueFixtures`; fresh weekly `transferMarket`; pending/countered `transferOffers` marked `'expired'` | `transferHistoryLog`, `transferNews`, `shortlistPlayerIds`, `activeLoans` (remaining multi-year), `loanHistory` |
| **Club Ops & Youth** | `clubManagement.lastEventMatchday = 0` | `stadiumLevel`, `merchLevel`, `hospitalityLevel`, `activeSponsor.seasonsRemaining -= 1`, `youthAcademy` advances age/OVR & promotes intake |
| **World & Career** | New `domesticCups`; new `nationalTeam.activeTournaments` & `friendlies = []` | `hallOfFame`, `retiredNumbers`, `clubHistories`, `clubReputations`, `fans`, `rivalries`, `manager` (+job offers), `stockMarket`, `globalAwards`, `internationalCompetitions` |

---

### 3. Transfer Market & AI Transfers (`src/engine/transferRequests.ts`, `transfersEngine.ts`)

#### A. World Search & Availability Statuses (`searchAllWorldPlayers`)
Scans 3 pools in order: all 79 AI clubs (`userClub` optionally included), external `transferMarket` targets (excl. duplicates), and `abroadPlayers` (`14` curated stars). Filters by text query (matches name, club, shortName, league, role, country code, localized country name), position, role, nationality, league, club, OVR range, age range, value range, contract length (`expiring <=1y`, `mid 2–3y`, `long 4+y`, `free-abroad`), loan eligibility, and 7 availability states (`available-transfer`, `available-loan`, `wants-to-leave`, `unhappy`, `listed-by-request`, `not-for-sale`, `shortlist`).

#### B. Asking Price & Loan Fee Formulas (`estimateClubAskingPrice`)
```text
contractMult = contractYears <= 1 ? 0.78 : contractYears === 2 ? 0.94 : 1.08
ageMult      = age <= 22 ? 1.20 : age <= 27 ? 1.08 : age >= 32 ? 0.68 : 0.96
statusMult   = available-transfer/listed-by-request ? 0.88 : wants-to-leave/unhappy ? 0.85 : available-loan ? 0.98 : 1.16
financeMult  = sellerClub && sellerClub.budget < 12M ? 0.88 : 1.0
repMult      = 0.90 + (sellerRep / 100) * 0.22
askingPrice  = max(400_000, round_100k(player.value * contractMult * ageMult * statusMult * financeMult * repMult))

loanFee      = max(300_000, round_100k(askingPrice * 0.14))
buyOptionFee = round_100k(askingPrice * 0.95)
```

#### C. Outgoing Negotiations (`submitOutgoingTransferOffer`, `respondToOutgoingCounteroffer`)
- **Validation**: No duplicate active outgoing bid for same player; player not currently on loan; user squad `16–28` (or includes player exchange); `fee <= userClub.budget`; passes `checkMlsIncomingSigningCompliance` if MLS.
- **Immediate Decision Thresholds**:
  - `exchangeValue = calculatePlayerValue(exchange.rating, exchange.age) * 0.90`
  - `effectiveOfferValue = fee + exchangeValue` (permanent) or `fee` (loan)
  - `requiredThreshold = askingPrice * 0.96` (permanent) or `loanAsk * 0.95` (loan)
  - `playerWantsTopRep = player.rating >= userRep + 11 && proposedWage < player.wage * 1.35`
  - Seller squad `<= 16` without exchange → **Rejected**.
  - `effectiveOfferValue < requiredThreshold * 0.62` → **Flatly Rejected**.
  - `effectiveOfferValue >= requiredThreshold && !playerWantsTopRep` → **Accepted** immediately (`finalizeAcceptedTransferOffer`).
  - Otherwise → **Countered** (max **4 rounds**, expires `md + 3`). Counter demand sets `counterFee = max(fee + 400k, round_100k(askingPrice - exchangeValue * 0.92))` and/or `1.35x` player wage demand.
- **Direct Sell / Quick Buy**:
  - `sellSquadPlayer` (legacy direct release/sale if user sells without incoming offer): fee = `round_100k(player.value * 0.92)`, min squad `16`, applies departure morale hit to friends (`applyDepartureMoraleImpact`) & `-6` fan reaction for key/long-serving players.
  - `buyMarketPlayer`: still wired to `"Buy €..."` shortcut button in `TransfersView` market cards for instant signing from `transferMarket`.

#### D. Incoming AI Offers, Player Requests & Loans
- **Transfer Requests (`updateSquadTransferRequests`)**: Unhappy (`morale < 52`) or benched players can submit `PlayerTransferRequest` (`'pending'`), suppressed during winning streaks. Manager can resolve via **Promise Playtime**, **Raise Wage / Reassure**, **Approve Transfer List**, or **Reject** (`resolvePlayerTransferRequest`).
- **Incoming Offers**: AI clubs bid for user players marked `available-transfer`, `available-loan`, or `transferRequested`; user can **Accept**, **Reject**, or **Counter** via `respondToIncomingOffer`.
- **Loans (`transfersEngine.ts`)**: `1–3` seasons; supports user recalling loaned-out players (`recallLoanedOutPlayer`), extending loan (`extendLoanDeal`), or exercising `buyOptionFee` (`exerciseLoanBuyOption`). `resolveLoansAtSeasonEnd` returns players whose `endSeason <= state.season` back to parent club with restored `contractYears`.

#### E. AI Club Transfers (`simulateAiTransferActivity`)
Runs every **even matchday**:
- Shuffles AI clubs with `< 26` players & `budget >= €2.5M`; selects up to **3 active buyers**.
- Diagnoses positional deficit vs targets `{ GK: 2, DEF: 6, MID: 6, FWD: 4 }` plus injury/aging risk (`>=32` or retiring).
- Max spend = `budget * 0.68` (if `baseOvr>=82 && budget>=28M`) else `budget * 0.55`.
- Checks `transferMarket` first (excluding user club), then surplus (`idx >= 13`) or unhappy (`morale < 55` / `transferRequested`) AI players at other AI clubs with `squad.length > 18` at `0.92x–1.05x` value. Logs every deal into `transferNews` & `transferHistoryLog`.

---

### 4. Finances, Commercial Ops & Club Valuation (`src/engine/clubOps.ts`, `clubGrowth.ts`, `sponsors.ts`, `season.ts`)

Every user matchday (`commitMatchday`), `userClub.budget` updates:
```text
newBalance = oldBudget + gateIncome + tvAndResultBonus + commercialRevenue - weeklyWages
```
1. **Gate / Ticket Revenue (Home Matches Only, `estimateMatchdayTicketForecast`)**:
   - `capacity = round_500(baseCapacity * (1 + (stadiumLevel - 1) * 0.22))`, where `baseCapacity = 24,000 + max(0, baseOvr - 70) * 2,800`.
   - `demand = clamp(38, 99, 62 + max(0, baseOvr - 75)*1.1 + (derby?24 : oppRank<=3?20 : oppRank<=5?10 : 0) + (userRank<=3?8:0) - (protestActive?18:0))`.
   - `priceElasticity`: `budget` (`€28`, `1.18x`), `standard` (`€45`, `0.98x`), `premium` (`€65`, `0.82x`), `vip` (`€88`, `0.63x`).
   - `fillRate = clamp(0.36, 1.0, ((demand/100)*elasticity + (stadiumLevel-1)*0.02) * getFanAttendanceMultiplier(fan))` (fan mult: protest `0.72`, satisfied ≥85 `1.14`, ≥70 `1.05`, ≥50 `0.97`, else `0.85`).
   - `projectedGateIncome = round_10k(round(capacity * fillRate) * ticketPrice * 1.25 * (1 + (hospitalityLevel - 1) * 0.14))`.
2. **TV & Result Bonus**:
   - `leagueDef.tvPerMatch * (won ? 1.35 : drew ? 1.05 : 0.85)`.
3. **Commercial Breakdown (`getWeeklyCommercialBreakdown`)**:
   - `scale = max(0.55, tvPerMatch / 1,800,000) * (0.8 + (baseOvr - 70) * 0.025)`
   - `merchIncome = round_10k(420_000 * scale * (1 + (merchLevel - 1) * 0.45))`
   - `hospitalityIncome = round_10k(340_000 * scale * (1 + (hospitalityLevel - 1) * 0.42) * (1 + (stadiumLevel - 1) * 0.12))`
   - `commercialRevenue = activeSponsor.weeklyBase + merchIncome + hospitalityIncome + (won ? activeSponsor.winBonus : 0)`
4. **Upgrade Costs**:
   - **Stadium (Lv1–5)**: `7,500,000 * 1.45^(lv-1) * max(0.55, (baseOvr - 62) / 22)`
   - **Merch / Hospitality (Lv1–5)**: `(2.4M or 3.2M) * 1.48^(lv-1) * max(0.55, (baseOvr - 62) / 22)`
   - **Training Complex (Lv1–5)**: `4,200,000 * 1.55^(lv-1) * max(0.60, (baseOvr - 64) / 20)`
   - **Youth Facility / Coach (Lv1–5)**: `(3.4M or 2.2M) * 1.50^(lv-1) * max(0.55, (baseOvr - 64) / 20)`
   - **Stadium Events (`4` events)**: Net profit = `round_10k(baseRevenue * (0.72 + max(0, baseOvr-70)*0.032) * (1 + (stadiumLevel-1)*0.25)) - upfrontCost`.
5. **Club Valuation & Financial Stability (`calculateClubValuation`, `calculateFinancialStability`)**:
   ```text
   valuation = round_1M(
     sum(player.value)
     + (stadiumCap * 2,400 + (stadiumLevel - 1) * 24M)
     + (trainingLevel * 12M + academyLevel * 10M)
     + round((overallRep / 10)^2.35 * 1.65M)
     + max(0, club.budget)
   )
   stability: runwayRatio = budget / max(1, weeklyWages * 18) -> 96 (>=3.5), 86 (>=2.0), 75 (>=1.1), 60 (>=0.5), 44 (>=0.15), 28 (<0.15)
   ```

---

### 5. Club Stock Market & Ownership (`src/engine/stockMarketEngine.ts`)
- **Capital Separation**: Manager earns personal salary into `stockMarket.personalBalance` every matchday (`accrueManagerSalaryToPersonalBalance`), strictly separate from `club.budget`. Starting personal balance is calculated on initialization (seeded by club tier).
- **Share Structure**: Each of the `80` clubs issues `TOTAL_CLUB_SHARES = 10,000,000` (`SHARES_PER_PERCENT = 100,000` shares per `1%`), split across `majorityOwnerPct` + `institutionalInvestorsPct` + `publicFloatPct` + `userPct` (`= 100.0%`). Voting structure is either `'one-share-one-vote'` (control at **50.0%+**) or `'dual-class-founder'` (control at **51.0%+**).
- **Buying & Selling Public Float**:
  - `buyClubShares`: Requires `pctToBuy <= profile.publicFloatPct` and `cost <= personalBalance`. Raises `demandIndex` and nudges `sharePrice` up (`min(0.035, cleanPct * 0.0025)`).
  - `sellClubShares`: Lowers `demandIndex` and nudges `sharePrice` down (`min(0.03, cleanPct * 0.002)`), records `realizedTradingProfit`.
- **Dynamic Price Recalculation (`recalculateStockMarketPrices`)**:
  - Triggers automatically at **MD 9** (`half-season`), **MD 18** (`season-end`), and on **major events** (marquee signings, big sales, training/stadium upgrades, continental titles, severe/moderate injuries, tight cash `<€2.5M`, completed takeovers).
  - Half/season-end formula:
    ```text
    rankFactor      = (5.5 - leagueRank) * 0.015       // +6.75% (1st) to -6.75% (10th)
    debtDrag        = debtRatio > 0.25 ? -(debtRatio - 0.2) * 0.22 : +0.012
    budgetHealth    = budget > 45M ? +0.02 : budget < 4M ? -0.04 : 0
    sentimentFactor = ((fanSat - 60)/100)*0.05 + (protest ? -0.07 : 0) + ((rep - 74)/100)*0.025
    demandFactor    = ((demandIndex - 50)/100)*0.04
    infraFactor     = ownerControls bonus (infra levels + global-brand + commercial director)
    shock           = (rng() - 0.51) * volatility * 0.9
    clampedDelta    = clamp(-0.22, +0.26, sumFactors)
    ```
  - **Dividends**: Paid at MD 9 & MD 18 if user holds shares (`userPct > 0`) AND `club.budget >= €5M && leagueRank <= 7`: `round(holdingValue * (dividendYieldAnnual / 2))` credited to `personalBalance`.
- **Takeovers (`initiateTakeoverNegotiation` → `submitTakeoverOffer` → `confirmTakeoverDeal`)**:
  - Allows targeting `25%–90%` total ownership by negotiating with institutional investors or the majority owner (`4` max rounds, control premium `1.28x` for `>=51%` or `1.15x`, dual-class premium `1.12x`, rival bidder `+9%`).
  - Acceptance threshold: `currentDemandAmount * (0.91 + shareholderResistance * 0.0007)`. Below `0.62 * baseAskingAmount` rejects immediately.
  - Confirming unlocks **`ClubOwnerView`** (`owner-hub`): hire/dismiss AI coaches (or toggle `userIsHeadCoach`), hire/dismiss Sporting/Commercial/Academy directors, set `ClubStrategicDirection` (`win-now`, `youth-first`, `financial-discipline`, `global-brand`, `balanced`), set transfer/wage budget caps, inject personal capital into `club.budget`, repay club debt, invest in infrastructure (Lv1–5), and approve exclusive owner sponsor packages.

---

### 6. National Team Management (`src/engine/nationalTeamEngine.ts`, `nationality.ts`)
- **Job Offers**: Generated at career start and annually/periodically (`generateNationalTeamJobOffers`), weighted by manager reputation and `manager.nationality`. Supports **Accept**, **Negotiate Salary**, and **Reject**.
- **Squad Management (`18–26` players)**: Calls up eligible club players matching nation (`nationality`, `representedNation`, or `secondaryNationality`) plus deterministic synthetic internationals when pool `< 18`. Allows manual call-up, removal, and starter/bench swapping.
- **Training Camps & Friendlies**:
  - `runNationalTeamTrainingCamp`: Once per matchday cooldown; boosts `campMoraleBonus` & `campSharpnessBonus`.
  - `scheduleNationalTeamFriendly`: Arranges exhibition match against any other `NATIONAL_TEAMS` opponent on upcoming matchday.
- **Competitions & Match Execution**: User can play any scheduled tournament or friendly match directly in `LiveMatchView` (`isClubMatch: false`). Tournament stages automatically advance from Group Stage → Semis → Final, tracking caps, goals, assists, trophies, and contract years remaining.

---

### 7. Manager Career, Board Verdicts & Job Offers (`src/engine/managerEngine.ts`, `season.ts`)
- **Stats & Reputation**: Tracks `matchesManaged`, `wins`, `draws`, `losses`, `goalsFor`, `goalsAgainst`, `trophies`, `leagueTitles`, `continentalTitles`, `playerMajorAwards`, and per-season `ManagerCareerHistoryEntry[]`.
- **Job Security (`0..100`)**: Updated each matchday in `recordManagerMatchResult` based on W/D/L, derby win/loss, and current rank vs `club.objective.targetMaxRank`.
- **Board Verdict (`evaluateBoardVerdict`, `season.ts:1851`)**:
  - `finalRank <= target` → **`PASSED`** (`basePrize + club.objective.prizeBonus`).
  - `finalRank <= target + 2` → **`WARNING`** (`basePrize`, where `basePrize = round_100k(championPrize * max(0.25, (11 - finalRank)/10))`).
  - `finalRank > target + 2` → **`SACKED`** (`round(basePrize * 0.7)`). *Critical note*: Despite returning `'SACKED'`, the summary says *"final notice unless you turn things around immediately"* and **does not terminate the contract or force the manager out of the club**.
- **Club Job Offers (`generateManagerJobOffers`, `acceptManagerJobOffer`)**: Generates offers from clubs across all 8 leagues based on manager reputation/history. Accepting an offer switches `state.userClubId` and `state.leagueId`, resets `clubManagement` / `dressingRoom` / `youthAcademy` to the new club, and preserves personal wealth, stock portfolio, manager stats, and history!

---

### 8. Youth Academy, Dressing Room, Awards & Missing Systems

- **Youth Academy (`src/engine/youthAcademy.ts`)**:
  - Starts with 4 domestic prospects (ages `15–18`, OVR `54–73`, Potential `70–95`).
  - 5 Scouting Regions (`domestic` €450K, `europe` €900K, `south-america` €1.25M, `africa` €1.1M, `global` €1.55M); better `coachLevel` narrows scouted potential uncertainty (`spread = max(2, 8 - coachLevel)`).
  - Every matchday `simulateYouthMatchday` simulates U18 fixtures (updating `youthLeaguePoints/Wins`, prospect goals/assists/appearances, and incremental youth growth). Prospects can be **Promoted** to the senior squad at any time (`promoteYouthProspect`).
- **Dressing Room & Relationships (`src/engine/relationshipsEngine.ts`)**:
  - Builds pairwise graph `PlayerRelationship` for key squad pairs with deterministic `2` `SocialTrait`s each (`ensurePlayerTraits`) and compatibility score (`0–100`, `+12` same nationality, `+18` friendly/extroverted, `-22` aggressive/emotional clash).
  - Status tiers: `best-friends` (`>=88`), `very-good` (`>=74`), `friendly` (`>=60`), `neutral` (`>=43`), `tension` (`>=30`), `bad-relationship` (`>=16`), `serious-conflict` (`<16`).
  - **Limits & Actions**: `MAX_PAIR_ACTIONS_PER_MATCHDAY = 3` (Private Manager Talk, Arrange Pair Meeting, Assign Pair Training, Leadership/Captain Mediation), `4` Team-Building Activities (`dinner` €80K, `outing` €120K, `group-games` €50K, `training-bonding` free), Support Injured Teammate (`>=` cooldown), and interactive Dressing-Room Dilemma Events (`resolveRelationshipEventChoice`).
- **Global Awards (`src/engine/awardsEngine.ts`)**: Computes live season rankings (`computeGlobalRankings`) across all `80` clubs + `48` `GLOBAL_NON_UEFA_CLUBS` stars and executes `16` awards after MD 18 (European: Ballon d'Or, Golden Shoe, UEFA POTY, UCL POTS, Golden Boy, European Golden Boy; Asian: AFC POTY, AFC Intl POTY, Best Asian Young; Global: FIFA The Best, Puskás, World Golden Boot, Best GK/DEF/MID/Young).
- **Press Conferences / Media Interviews**: **Missing (`Not found`)**. News exists only as `TransferNewsItem[]` and `notifications` (`GameNotification[]`).

---

### 9. AI Systems Summary
- **AI Lineups**: On matchdays/sales affecting starters, AI runs `autoPickLineup(squad, formation)` (`formations.ts`).
- **AI In-Match Tactics & Subs**: `computeTacticalMatchupModifiers` (`tacticsEngine.ts`) adapts AI tactical style against the user; `stepLiveMatch` (`matchSim.ts`) makes up to 5 AI substitutions between mins 55–85 based on fatigue, yellow cards, and low performance.
- **AI Transfers**: `simulateAiTransferActivity` (`transfersEngine.ts`) picks up to 3 AI clubs every even matchday to buy from `transferMarket` or surplus/unhappy AI squads based on positional urgency.
- **AI Manager Carousel**: `simulateAiManagerMovements` (`managerEngine.ts`) periodically shuffles AI coaches across clubs for realism.
- **AI Club Finances**: AI clubs update `budget` on completed transfers and `clubReputations` / `fans` / `stockMarket` share prices after matchdays, **but do not run full weekly wage/ticket/sponsor ledgers** (`commitMatchday` computes weekly gate/TV/commercial/wages strictly for `state.userClubId`).


---

## Part D: UI and UX, Screen by Screen

### 1. Design System, Colors, Typography & Animations
- **Container & Surface Tokens**:
  - Outer background: `bg-neutral-200 dark:bg-black`. Centered mobile column: `max-w-lg mx-auto min-h-dvh bg-neutral-50 text-neutral-950 dark:bg-neutral-950 dark:text-white pb-22`.
  - Cards: `rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900`.
  - Modals / Bottom Sheets: `rounded-t-3xl sm:rounded-3xl bg-white dark:bg-neutral-900 animate-sheet-up` (`0.22s cubic-bezier(0.22, 1, 0.36, 1)`) over `bg-black/60 backdrop-blur-xs` (or `backdrop-blur-md` on sticky bars).
- **Accent & Semantic Palette**:
  - Primary Brand Accent: Orange (`bg-orange-500 hover:bg-orange-400`, `text-orange-600 dark:text-orange-400`).
  - Secondary Status Colors: Emerald/Green (`emerald-500/600` for wins/fit/positive cash), Amber (`amber-500` for warnings/yellow cards/awards), Rose (`rose-500/600` for losses/injuries/red cards/sacked/reset), Sky (`sky-500` for loans/national team), Indigo/Purple (`indigo-500` for sponsors/commercial).
- **Typography (`index.html` & `src/index.css`)**:
  - `--font-sans`: `'Plus Jakarta Sans'` (EN) / `'Vazirmatn'` (FA RTL global override).
  - `--font-display`: `'Barlow Condensed'` (used via `.font-display` for big numeric/club titles).
  - `--font-mono`: `'JetBrains Mono'` (used via `.font-mono-num` + `.ltr-nums` so numbers stay LTR even inside RTL layouts).
- **Icons & Crests**: `lucide-react` strokes (`w-4 h-4` or `w-[19px] h-[19px]`); custom inline SVG shields in `ClubCrest.tsx` (`sm`/`md`/`lg`/`xl`), SVG country flags in `NationalityBadge.tsx`, pitch SVG/CSS markings in `TacticsView.tsx`.

---

### 2. Navigation Architecture & Flow Map

```text
[First Visit: no stored lang]
       │
       ▼
LanguagePickerModal (en / fa) ──► CareerSetup
                                     ├──► [Continue Saved Career] ──► Dashboard / SeasonEndView
                                     └──► [League List] ──► [Club List] ──► [Club Preview Sheet] ──► New Career
                                                                                                           │
┌──────────────────────────────────────────────────────────────────────────────────────────────────────────┘
▼
Persistent Shell (Sticky Header + Main Content + 5-Tab Fixed Bottom Bar)
  Header: [ClubCrest + Club Name] ........................ [Bell (Inbox Modal)] [Settings (Settings Modal -> Audio Subview)]
  Bottom Bar (hidden during LiveMatchView):
    1. Home       (dashboard)  ──► DashboardView ──► Play Match ──► LiveMatchView ──► SeasonEndView (at MD18+)
    2. Squad      (tactics)    ──► TacticsView [Lineup | Tactics | Medical | Room (RelationshipsHub)]
                                      ├── LineupSheets (Swap Picker, Formation Picker, Captains, Shirt Numbers)
                                      └── PlayerProfileSheet (Inspect / Rehab / Set Availability / Induct HoF)
    3. League     (league)     ──► LeagueHubView [Table | Fixtures | Intl | Cups | Awards]
                                      ├── TeamProfileView (via Standings row tap)
                                      ├── StandingsView / FixturesView
                                      ├── InternationalCompetitionsView (Europe / Asia / Americas & Africa)
                                      └── AwardsHubView (Season Ceremony & Live Global Rankings)
    4. Market     (transfers)  ──► TransfersView [World Search | Squad | Negotiations | Loans | History | News | Jobs]
                                      ├── TransferFilterSheet (Pos, Role, League, Club, Nat, OVR, Age, Value, Contract, Sort)
                                      └── PlayerProfileSheet & Outgoing/Incoming Offer Negotiation Modals
    5. Club       (club)       ──► ClubView (Overview Cards + Collapsible/Subpage Menu)
                                      ├── FinancesView, ClubGrowthView, ClubSponsorsView, FansRivalriesView
                                      ├── ClubHallOfFameView, ClubHistoryLegacyView, YouthAcademyView, ManagerProfileView
                                      └── Full Sub-Routes (keep "Club" bottom tab active):
                                            ├── StockMarketView ('stock-market') ◄──► ClubOwnerView ('owner-hub')
                                            └── NationalTeamView ('national-team')
```

---

### 3. Screen-by-Screen & Modal Audit

#### Screen 1: `LanguagePickerModal` (`src/components/LanguagePickerModal.tsx`)
- **Purpose & Entry**: Shown on initial load when `needsLanguagePick === true` (`App.tsx`). Sets `document.body.dataset.state = 'language'`.
- **Layout & Controls**: Full-screen centered card (`max-w-sm`) with Globe badge, bilingual title (`Choose Language / انتخاب زبان`), two large (`min-h-[56px]`) option cards for **English (LTR)** and **فارسی (RTL)** showing native labels & subtitles.
- **Action**: Clicking either option calls `handleSelectInitialLanguage`, saves to `orange_socor_lang_v1`, sets `html[dir]`, and transitions to `CareerSetup`.

#### Screen 2: `CareerSetup` (`src/components/CareerSetup.tsx`)
- **Purpose & Entry**: Title/career creation screen (`!career`). Sets `document.body.dataset.state = 'title'`.
- **Layout Top-to-Bottom**:
  1. Sticky top header: Trophy icon + app name (`t('app.name')`), Language toggle pill (`EN`/`FA`), Dark/Light theme button (`Sun`/`Moon`).
  2. **Continue Saved Career CTA Card** (if `localStorage` save exists): Solid orange banner showing `Season S · MD X` + saved club name + Play icon.
  3. Welcome heading & live DB summary (`8 leagues · 80 clubs`).
  4. **Manager Identity Card**: First Name & Last Name inputs (`maxLength={28}`, inline red `role="alert"` validation if empty), Nationality `<StyledSelect>` (`18` presets), optional Date of Birth text input.
  5. **League Selector List**: Cards for all 8 leagues (shows country, club count, avg OVR badge, champion prize).
  6. **Club Selector Grid/List** (after picking a league): Back button + 10 clubs sorted by OVR, showing Crest, Club Name, Budget, Base OVR badge (`getOvrBadgeClass`), and Board Objective.
- **Modals**: Tapping a club opens a **Club Preview Bottom Sheet** showing stadium name, formation, top 3 star players, budget, board target, and **"Start Career as Manager"** button (or ESC/backdrop close).
- **Empty/Error States**: Missing first/last name clears modal and focuses alert banner (`t('mgr.nameRequired')`).

#### Screen 3: Persistent App Shell, Header Modals & Audio Settings (`src/App.tsx`, `AudioSettingsPanel.tsx`)
- **Top Header (`h-13 sticky`)**: ClubCrest + `userClub.name` on start; on end, either Live Match short badge (`UCL` / `HAZFI` / `MD X LIVE`) or **Notifications Bell** (with unread count badge capped at `9+`) and **Settings Gear**.
- **Bottom Nav (`h-[62px] fixed`)**: 5 equal columns (`Home`, `Squad`, `League`, `Market`, `Club`) with orange notification dot on `Market` (pending offers/requests) and `Club` (pending manager job offers). Hidden during `LiveMatchView`.
- **Notifications Inbox Modal**: Bottom-sheet/dialog listing pending transfer alert banner (`navigates -> transfers`), pending job offer banner (`navigates -> club`), and up to `12` recent `notifications` with `"Mark all read"`, unread orange dot, season/MD stamp, and tap-to-navigate (`actionTab`). Empty state renders `t('header.noNotifications')`.
- **Settings & Preferences Modal (`main` & `audio` subviews)**:
  - `main`: 4 list rows — Language switch, Dark/Light appearance toggle, Match Audio summary row (`-> audio` subview), and **Start New Career** destructive flow (expands inline red confirmation with Keep Playing / Confirm Reset).
  - `audio` (`AudioSettingsPanel.tsx`): Master sound ON/Muted toggle card, Preview Sound button, Reset Defaults button, and **4 range sliders** (`crowd`, `referee`, `players`, `sfx`, `0–100%`, forced `dir="ltr"`). *Bug*: File comment states `"6 Independent Audio Channel Sliders"` though only 4 exist.

#### Screen 4: Home — `DashboardView` (`src/components/DashboardView.tsx`)
- **Purpose & Entry**: Default `dashboard` tab (`Home`). Mission-control hub for next fixture and club vitals.
- **Layout Top-to-Bottom**:
  1. **Hero Match Card**: Contextual priority card — checks playable **National Team Match** → **MLS Cup Playoff** → **Domestic Cup** → **International Competition** → **Next Domestic League Match**, OR **Season Complete** banner (`Open Season Summary`). Shows competition/rivalry badge, Home vs Away crests & OVRs, stadium/venue & referee hint, and large **"Play Match"** orange CTA + secondary **"Edit Lineup / Tactics"** shortcut.
  2. **Club Vitals Strip**: 4 quick-stat tiles (League Rank & Points, Form last 5 W/D/L dots, Transfer Budget + Weekly Wage bill, Starting XI Chemistry % + Dressing Room Atmosphere).
  3. **Board Objective & Fan Mood Card**: Current rank vs `targetMaxRank`, fan satisfaction meter & protest warning if `protestActive`, sponsor weekly base info.
  4. **Squad Leaders & Alerts Preview**: Top Scorer, Top Assister, Highest Rated (NOTE: static non-tappable rows!), plus unread transfer requests / injury alerts with quick navigation buttons.
  5. **Recent Results / World Ticker**: Last matchday results & recent transfer headlines.
- **Empty/Error States**: Handles `seasonComplete`, injured/suspended starter warning banner before kickoff.

#### Screen 5: Squad — `TacticsView`, `LineupSheets` & `RelationshipsHub` (`TacticsView.tsx`, `LineupSheets.tsx`, `RelationshipsHub.tsx`)
- **Purpose & Entry**: Bottom tab `Squad` (`tactics`). Manages lineup, tactics, rehab, and dressing room.
- **Sub-Tab Bar (`4` tabs)**: `Lineup`, `Tactics`, `Medical`, `Room`.
- **`Lineup` Tab**:
  - Interactive **2D Football Pitch** showing 11 positioned slot nodes (`FormationId`: `4-3-3`, `4-4-2`, `3-5-2`, `4-5-1`, `4-2-3-1`, `3-4-2-1`, `3-4-3`, `3-4-1-2`, `5-4-1`), each displaying shirt #, surname, position/role suitability color (`emerald`/`amber`/`rose`), fatigue bar, injury/suspension icon, captain `C` armband, or slot instruction badge.
  - Controls bar above/below pitch: Formation selector button (opens Formation Sheet), **Auto Pick XI** button, Automation toggles (`Auto-Lineup`, `Squad Rotation`, `Auto-Sub Minor Injuries`), **Bench (`12..20`) & Reserves (`21+`)** rows, and **Team Chemistry / Harmony** summary card.
  - Tap any player node/row to **swap positions** (tap-to-select + tap-target) or open **Slot Action / PlayerProfileSheet** (`Set Captain`, `Assign Slot Instruction`, `Set Availability`, `Inspect`).
  - `LineupSheets.tsx`: Modal sheets for Formation Picker (with suitability score preview), Substitute/Swap Selector, Captaincy & Shirt Number Manager, and Slot Instruction Picker (`10` instructions).
- **`Tactics` Tab**:
  - `TacticalStyle` presets (`7` styles with tactical matchup hint), `Mentality` 5-step selector (`ultra-defensive` → `all-out`), 4 tactical setup controls (`PassingStyleOption`, `DefensiveLineLevel`, `PressingIntensityLevel`, `TeamWidthOption`), `TrainingIntensity` (`light`/`balanced`/`intense`), Familiarity progress bar (`0–100%`), and **"Run Tactical Training Session"** button (once per matchday cooldown; boosts familiarity/sharpness at small fatigue cost).
- **`Medical` Tab**:
  - Lists all injured/fatigued players, injury severity (`minor`/`moderate`/`severe`) & remaining matchdays, `RehabPlan` selector (`standard`, `accelerated`, `conservative`), and **"Send Teammate Support"** quick morale/recovery action.
- **`Room` Tab (`RelationshipsHub.tsx`)**:
  - Dressing-room Atmosphere gauge (`0–100`), remaining pair actions badge (`0–3` used this MD), pending **Dressing Room Dilemma Events** with choice buttons, filterable **Player Pairwise Relationships** list (showing 2 social traits per player, compatibility score, bond status, pair actions: `Talk`, `Meeting`, `Pair Training`, `Captain Mediation`), and **Team Building Activities** (`4` cards with cost & morale/bond gain).

#### Screen 6: League — `LeagueHubView` & Sub-Views (`LeagueHubView.tsx`, `StandingsView.tsx`, `FixturesView.tsx`, `InternationalCompetitionsView.tsx`, `AwardsHubView.tsx`, `TeamProfileView.tsx`)
- **Purpose & Entry**: Bottom tab `League` (`league`). World competitions & rankings.
- **Top Sub-Tab Bar (`5` tabs)**: `Table`, `Fixtures`, `Intl`, `Cups`, `Awards`.
- **`Table` (`StandingsView.tsx`)**:
  - **League Switcher Dropdown** (inspect any of the 8 leagues), **MLS Conference Toggle** (Overall / East / West when viewing MLS), Standings Table (`#`, Club Crest + Name, `P`, `W`, `D`, `L`, `GD`, `Pts`, 5-match Form dots, UCL/UEL qualification borders), and **Top Scorers & Top Assists** leaderboards below.
  - *Verified UX Bug*: Clicking a club row opens `TeamProfileView` correctly, **but clicking a player in Top Scorers / Top Assists in `StandingsView` calls `onSelectClub(entry.clubId)` instead of opening `PlayerProfileSheet`!**
- **`Fixtures` (`FixturesView.tsx`)**: Matchday selector (`MD 1..18`), match cards with scores, shots, possession, scorers, and referee info.
- **`Intl` (`InternationalCompetitionsView.tsx`)**:
  - Region tabs (`Europe`, `Asia`, `Americas & Africa`) covering all `10` continental editions. Displays current league-phase / group tables, knockout brackets, match rows with **Play Match** / **Simulate** buttons (user fixtures), and Competition Stats tab. *UX Bug*: Stats rows in `InternationalCompetitionsView` are static (non-tappable) and `"Player"` column header is hardcoded in English; group match rows lack `dir="ltr"` while detail modal uses `dir="ltr"`.
- **`Cups`**: Domestic Cups view (`DOMESTIC_CUP_META` — 8-team QF/SF/Final bracket across all 8 leagues) + **MLS Cup Playoffs** bracket view (East/West Semis, Finals, MLS Cup Final) with **Play Match** CTAs when user is active.
- **`Awards` (`AwardsHubView.tsx`)**: Live **Global Rankings** top lists (Ballon d'Or race, Golden Boot, Best Young, Asian POTY) + archived **Annual Ceremony** winners (`16` awards). Tapping a domestic player opens `PlayerProfileSheet`.
- **`TeamProfileView`**: Drill-down overlay from `StandingsView` showing any of the 80 clubs: Tabs for `Overview` (crest, OVR, budget, rival, league rank, top stars — static non-tappable leader cards), `Squad` (tappable players -> `PlayerProfileSheet`), `Fixtures`, and `Club Info`.

#### Screen 7: Market — `TransfersView`, `TransferFilterSheet` & `PlayerProfileSheet` (`TransfersView.tsx`, `TransferFilterSheet.tsx`, `PlayerProfileSheet.tsx`)
- **Purpose & Entry**: Bottom tab `Market` (`transfers`).
- **Top Sub-Tabs (`7` tabs)**: `Market (World Search)`, `Squad`, `Negotiations`, `Loans`, `History`, `News`, `Jobs`.
- **`Market` Tab**:
  - Header showing club `budget`, MLS compliance pills (`Salary Cap`, `DPs`, `Intl Slots`, `Roster`) when user is an MLS club.
  - Search input + quick filter chips + **"All Filters"** button (opens `TransferFilterSheet` bottom sheet with sliders/selects for Position, Role, League, Club, Nationality, OVR range, Age range, Value cap, Contract length, Loan status, Availability, Shortlist, and Sort).
  - Infinite/batched list (`initialSearchBatchSize` & `searchBatchStep` per `perfBudget`) showing player cards with OVR badge, club/nation, contract years, asking price, availability tag, Shortlist star button, **"Negotiate / Offer"** button, and quick **`"Buy €..."`** instant-sign button (when matched in `transferMarket`).
- **`Squad` Tab**: Sell/Loan Out actions, Availability status dropdown (`not-for-sale`, `available-transfer`, `available-loan`, `wants-to-leave`), MLS Designated Player toggle button, and pending **Player Transfer Requests** resolve cards.
- **`Negotiations` Tab**: Incoming AI bids (Accept/Reject/Counter), Outgoing user offers (Accept Counter / Revise Fee-Wage / Withdraw, showing 4-round chat/history log).
- **`Loans` Tab**: Active incoming/outgoing loans (`Recall`, `Extend`, `Exercise Buy Option`) + completed `loanHistory`.
- **`History` / `News` / `Jobs`**: Completed transfer ledger, global transfer ticker, and available Manager Job Offers (`Accept`, `Negotiate Salary`, `Reject`).
- **Modals**: **Offer Builder Modal** (Permanent vs Loan toggle, Fee slider/input, Wage, Contract/Loan Duration, Buy Option, Optional Player Exchange picker, MLS DP registration checkbox) & `PlayerProfileSheet` (tabs for Bio/Stats/Career/Achievements/Actions).

#### Screen 8: Club Hub & Full Sub-Routes (`ClubView.tsx` + 10 specialized views)
- **Purpose & Entry**: Bottom tab `Club` (`club`). Top summary header + grid menu navigating inside `ClubView` (`overview` / sub-sections) or pushing full sub-routes (`stock-market`, `owner-hub`, `national-team`) while keeping the `Club` bottom-nav tab highlighted.
- **Sub-Views Inside `ClubView`**:
  1. `FinancesView`: Current balance, weekly wages, ticket price tier selector (`budget`/`standard`/`premium`/`vip`), projected gate forecast card, weekly commercial breakdown, and scrollable `FinanceRecord` ledger.
  2. `ClubGrowthView`: Training Complex upgrade card (Lv1–5, cost, effect), Reputation bars (Domestic / International / Overall), Club Valuation & Financial Stability gauge.
  3. `ClubSponsorsView`: Active Sponsor contract card (base/wk, win bonus, rank objective + progress), 4 Sponsor Offers to negotiate/switch, Merch & Hospitality Lv1–5 upgrades, and `4` Hostable Stadium Events (once/MD).
  4. `FansRivalriesView`: Fan Satisfaction meter (`0–100`), Mood label, Supporter Base count, Protest alert banner, recent reaction log, and Club Rivalries H2H W-D-L records & streaks.
  5. `ClubHallOfFameView`: Club Hall of Fame inductees, eligible squad legends (`Induct`), and Retired Shirt Numbers panel (`Retire #`).
  6. `ClubHistoryLegacyView`: All-time club records (best streak, biggest win, league/cup trophies) + Season-by-Season history archive table.
  7. `YouthAcademyView`: Facility Lv1–5 & Coach Lv1–5 upgrades, `5` Scouting Regions (`Scout` CTA, cooldown per MD), U18 Youth League standings summary, and Academy Prospects list (`Promote to Senior Squad` CTA).
  8. `ManagerProfileView`: Editable manager profile (`firstName`, `lastName`, `nationality`, `dateOfBirth`, `6` avatar cards), Reputation & Job Security meters, Contract Info (`Extend Contract` CTA), Career Totals & Season History, and pending Club Job Offers.
- **Full Sub-Route 1 — `StockMarketView` (`activeTab === 'stock-market'`)**:
  - Personal Capital balance, Total Portfolio Value, Unrealized/Realized P/L, Total Dividends Earned, Takeover Hub button.
  - Filterable/searchable 80-club stock ticker cards (Share Price, Trend arrow/badge, Your %, Public Float %, Debt ratio, Voting Type).
  - Tap club → **Stock Trade & Takeover Bottom Sheet**: Price history sparkline/log, Buy/Sell % buttons, and **Launch Takeover Bid** (4-round negotiation modal → Final Confirm → unlocks `ClubOwnerView`).
- **Full Sub-Route 2 — `ClubOwnerView` (`activeTab === 'owner-hub'`)**:
  - Shown for clubs where user holds controlling ownership (`50%+` OROV or `51%+` dual-class). Switcher across owned clubs.
  - Sections: Coaching Staff (`Appoint AI Coach`, `Step In as Head Coach` toggle, `Dismiss Coach` paying 6x severance), 3 Directors (`sporting`, `commercial`, `academy` Hire/Dismiss), Strategic Direction & Transfer/Wage Cap controls, Personal Capital Injection & Debt Repayment, Lv1–5 Owner Infrastructure investments, and Exclusive Partner Sponsor approvals.
- **Full Sub-Route 3 — `NationalTeamView` (`activeTab === 'national-team'`)**:
  - When unemployed: list of incoming **Federation Job Offers** (`Accept`, `Negotiate`, `Reject`).
  - When hired (`activeNationCode`): Nation banner (crest colors, FIFA ranking, Board Expectation, contract years, `Resign` button), **4 Sub-Tabs**: `Overview` (Next match Play CTA, Training Camp CTA, Schedule Friendly picker), `Squad` (`18–26` players, Swap/Call-Up/Remove modals), `Tactics` (formation & style — *Bug*: raw `st.replace('-', ' ')` English text & unlocalized labels), and `Tournaments` (seasonal 8-team Group Tables, Semis, Final).

#### Screen 9: `LiveMatchView` (`src/components/LiveMatchView.tsx`)
- **Purpose & Entry**: Mounted fullscreen (hiding bottom bar, `body.dataset.state = 'match'`) when playing Domestic League, Domestic Cup, Continental, MLS Playoff, or National Team match.
- **Layout Top-to-Bottom**:
  1. **Broadcast Scoreboard Card**: Competition pill, Clock (`00'`–`90'`/`120'`, HT/ET/PK badges), Home & Away Crests, Scoreline (with aggregate score if 2-legged), Penalty shootout dots when active, Referee & Rivalry banner.
  2. **Match Controls Bar**: **Play / Pause**, Speed Selector (`1x`, `2x`, `4x`), **Skip / Sim to Full-Time** button, Quick Audio Mute/Panel toggle.
  3. **In-Match Tactical Strip**: Mentality switcher & **Substitutions (`0/5`)** drawer trigger + interactive **Minor Injury Prompt Banner** (`autoSub` prompt if not auto-handled).
  4. **Stats & Commentary Feed**: Live Bars (Possession %, Shots, On Target, xG) + scrollable event ticker (capped at `perfBudget.maxLiveCommentaryRows`) with Goal/Card/VAR/Sub icons.
  5. **Post-Match Full-Time Modal/Summary**: Scorers, MOM/key stats, referee report summary, and **"Continue"** button calling `resolvePostMatchTransition`.

#### Screen 10: `SeasonEndView` (`src/components/SeasonEndView.tsx`)
- **Purpose & Entry**: Triggered automatically after completing MD 18 (or MLS Cup Playoffs) when no playable international matches remain (`openSeasonEnd`), or via Dashboard `"Open Season Summary"` card (`body.dataset.state = 'season_end'`).
- **Layout**: Club Crest + Season/Manager header, 4 key metrics (`Points`, `W-D-L`, `GD`, `Total Prize + Sponsor Bonus`), League Champion, Golden Boot, Sponsor target result, **Board Verdict card** (`PASSED` orange / `WARNING` amber / `SACKED` rose), Retiring/Veteran decision list, Expiring/Active Loans list, Continental & Domestic Cup summary, Global Awards highlights (tap → `Awards`), Pending International match alert (if any), and **"Start Season N+1"** CTA (`advanceToNewSeason`) + `"Back to League Table"`.

---

### 4. Language, Theme Switching & RTL Handling
- **Theme**: `App.tsx` adds/removes `.dark` on `<html>`, updates `<meta name="theme-color">` (`#0a0a0a` / `#fafafa`), persists to `orange_socor_theme_v1`. Uses `@custom-variant dark (&:where(.dark, .dark *));` in `src/index.css`.
- **Language & RTL**: `App.tsx` updates `document.documentElement.lang` (`'en'`/`'fa'`), `dir` (`'ltr'`/`'rtl'`), `document.title`, and persists to `orange_socor_lang_v1`. `src/index.css` switches `--font-sans` to `'Vazirmatn'` under `html[dir="rtl"]` and provides `.ltr-nums { direction: ltr; unicode-bidi: isolate; }` for scores/currencies/dates. Icons like `ChevronRight`/`ArrowLeft` explicitly rotate `rotate-180` in several components when `language === 'fa'`.

---

### 5. Known UX & Accessibility Problems Observed
1. **Non-Tappable Player Names in Key Leaderboards**:
   - `StandingsView.tsx`: Tapping players in Top Scorers / Top Assists navigates to `TeamProfileView` (`onSelectClub`) instead of inspecting the player (`PlayerProfileSheet`).
   - `DashboardView.tsx`, `TeamProfileView.tsx` (Overview leaders), and `InternationalCompetitionsView.tsx` (Stats lists) render player rows as static `<div>`s rather than interactive buttons.
2. **Sacking Has No Gameplay Consequence**: `evaluateBoardVerdict` can display `SACKED` in red on `SeasonEndView`, yet `"Start Season N+1"` immediately continues managing the exact same club with zero termination or forced job hunt.
3. **Sub-44px Touch Targets**: Multiple secondary controls fall well below mobile `44px` accessibility targets (`min-h-[28px]` on `LiveMatchView` bench/alert pills; `h-8` / `min-h-[30px]` / `min-h-[32px]` in `StockMarketView`, `ClubOwnerView`, `TransfersView`, `NationalTeamView`).
4. **Hardcoded / Untranslated Strings in Persian Mode**:
   - `aria-label="Close"` in English across `StockMarketView.tsx:549`, `InternationalCompetitionsView.tsx:1120`, `LiveMatchView.tsx:1413,1503`, `DashboardView.tsx:1244`, `App.tsx:1794,1911`.
   - Raw English headers/enums: `"Player"` (`InternationalCompetitionsView.tsx:1022`), `"OVR"`, `"P · pts"`, `"vs"`, `"FT"`, `"caps / G / A"`, raw `st.replace('-', ' ')`, and `"S{ed.season} · {ed.phase}"` (`NationalTeamView.tsx`), raw `tk.status` (`StockMarketView.tsx:384`), raw uppercase `role` (`ClubOwnerView.tsx:413`), `"Buy €..."` (`TransfersView.tsx`).
5. **RTL Scoreline Order Inconsistency**: `InternationalCompetitionsView.tsx` puts `dir="ltr"` on the Match Detail modal scoreline, but `renderMatchRow` omits `dir="ltr"`, causing Home and Away crests/scores to flip visually in Persian RTL vs the modal.
6. **Battery-Saver Backdrop-Blur CSS Gap**: `src/index.css:148-152` disables `.backdrop-blur-md` and `.backdrop-blur-sm` under `html[data-perf-tier='battery-saver']`, **but does not override `backdrop-blur-xs`** used by modals in `App.tsx`, `TransfersView.tsx`, `StockMarketView.tsx`, `LineupSheets.tsx`, and `TransferFilterSheet.tsx`.
7. **Always-Open Transfer Window Clutter**: Because there is no transfer window lock/calendar, the user and AI can buy/sell players on MD 17 or MD 18 right before season rollover, diminishing squad-planning tension.

---

## Part E: Technical

### 1. Architecture & Build Pipeline
- **Application Model**: 100% client-side Single-Page Application (SPA) built with **React 19** + **TypeScript 7** (`vite --port=3000 --host=0.0.0.0`). There is **no backend server, REST API, WebSocket, or external database** in the running app.
- **Entry Chain**:
  1. `index.html` mounts `<div id="root">` and loads `/src/main.tsx` plus Google Fonts (`Barlow Condensed`, `JetBrains Mono`, `Plus Jakarta Sans`, `Vazirmatn`).
  2. `src/main.tsx` wraps `<App />` in `<StrictMode>` and `<LanguageProvider>` (`src/components/LanguageContext.tsx`).
  3. `src/App.tsx` owns the top-level shell, navigation router (`activeTab`, `leagueSubTab`, `inLiveMatch`, `showSeasonEnd`), overlays (Inbox, Settings, Audio), and the entire career domain state.
- **Single-File Production Build (`vite.config.ts`)**:
  - Uses `@vitejs/plugin-react` and `@tailwindcss/vite`.
  - Runs custom post-bundle plugin `inline-singlefile-html` (`vite.config.ts:30-67`), which replaces `<link href="*.css">` with inline `<style>` tags and `<script src="*.js">` with inline `<script type="module">` inside `dist/index.html`, then deletes emitted JS/CSS chunks so the production output is a single self-contained HTML artifact.
  - Also includes `copy-unbundled-src-assets` (`vite.config.ts:15-29`) copying `src/assets` to `dist/src/assets` if present (currently no `src/assets` directory exists).
- **Bundle Splitting & Preloading (`src/App.tsx:35-61, 362-373`)**:
  - 10 feature modules are code-split via `React.lazy()` and wrapped in `<Suspense fallback={<TabSuspenseFallback />}>`: `AudioSettingsPanel`, `ClubView`, `LeagueHubView`, `LiveMatchView`, `SeasonEndView`, `TacticsView`, `TransfersView`, `StockMarketView`, `ClubOwnerView`, and `NationalTeamView`.
  - After entering a career, `scheduleIdleWork` (`perfBudget.idlePreloadDelayMs`: `250ms` / `450ms` / `900ms`) sequentially imports `TacticsView`, `TransfersView`, `LeagueHubView`, `ClubView`, `StockMarketView`, `ClubOwnerView`, and `NationalTeamView` into Vite's chunk cache during browser idle time.

### 2. State Management & Data Flow
- **Central State Container (`src/App.tsx:252-290`)**:
  - Domain state lives in a single `career: CareerState | null` React `useState` hook inside `App.tsx`, alongside UI-only flags (`savedCareer`, `activeTab`, `leagueSubTab`, `inLiveMatch`, `liveMatchTarget`, `showSeasonEnd`, `showInboxModal`, `showSettingsModal`, `settingsSubView`, `confirmCareerReset`, `perfTier`, `theme`, `audioSettings`, `language`, `needsLanguagePick`).
  - Only localization (`language`, `isRtl`, `setLanguage`, `t`) uses React Context (`src/components/LanguageContext.tsx`). All other components receive slices and callback closures via props.
- **Pure Functional Engine Transitions**:
  - Every engine mutation (`src/engine/*.ts`) accepts `CareerState` and parameters, computes updated objects/arrays immutably (or on shallow-cloned copies), and returns either a new `CareerState` or `{ state, ...result }`, which `App.tsx` passes to `setCareer(...)`.
  - Effects run via Web Audio API synthesis (`src/engine/audioEngine.ts`), decoupled from React render loops except through `LiveMatchView` event callbacks and toggle buttons.

### 3. Save / Load System, Versioning & Migration (`src/engine/storage.ts`)
- **`localStorage` Keys (`storage.ts:38-42`)**:

| Key | Type | Purpose | Default / Behavior |
| :--- | :--- | :--- | :--- |
| `orange_socor_career_v1` | `CareerState` JSON | Full career snapshot (`version: 1`) | `null` (`CareerSetup` shown) |
| `orange_socor_theme_v1` | `'dark' \| 'light'` | UI color theme | `'dark'` (`saveTheme` / `loadTheme`) |
| `orange_socor_audio_v1` | `AudioSettings` JSON | `{ crowd, referee, players, sfx, muted }` | `DEFAULT_AUDIO_SETTINGS` |
| `orange_socor_lang_v1` | `'en' \| 'fa'` | UI language & RTL mode | `null` → triggers `LanguagePickerModal` |
| `orange_socor_speed_v1` | `MatchSpeedSettings` JSON | Live match playback speed (`1` / `2` / `4`) | `{ multiplier: 1, ... }` (read/written by `LiveMatchView.tsx:188, 446`) |

- **Debounced & Idle-Scheduled Persistence (`storage.ts:52-127`, `App.tsx:356-380`)**:
  - Every `career` change triggers `scheduleSaveCareer(career, perfBudget.saveDebounceMs)` (`320ms` high, `450ms` balanced, `650ms` battery-saver).
  - After the debounce timeout expires, serialization (`JSON.stringify`) and `localStorage.setItem` execute inside `requestIdleCallback(..., { timeout: 1200 })` (falling back to immediate flush if unsupported).
  - `registerLifecycleSaveFlush()` binds `window` `pagehide` and `document` `visibilitychange` (`document.hidden`) to `flushPendingCareerSave()`, ensuring pending saves are written synchronously when backgrounding or closing a mobile tab.
  - All `localStorage` calls wrap `try/catch` and silently swallow quota/private-browsing failures.
- **Schema Versioning & Migration (`loadCareer` / `migrateCareerState`, `storage.ts:129-408`)**:
  - `loadCareer()` checks `parsed && parsed.version === 1 && parsed.userClubId && parsed.clubs`. Any other version number returns `null` (there is no `v1 → v2` upgrader; all expansions stay on `version: 1`).
  - `migrateCareerState()` performs comprehensive defensive backfilling on `v1` saves:
    1. Merges any newly added expansion clubs from `buildAllClubs()` and ensures MLS conferences/DPs (`ensureAllMlsClubsHaveConferencesAndDps`).
    2. Seeds `hallOfFame` & `retiredNumbers`, deduplicates squad players (`deduplicateSquadPlayers`), normalizes player condition/nationality/career/achievements, and assigns non-conflicting shirt numbers (`assignSquadShirtNumbers`).
    3. Backfills `club.tactics`, `transferMarket` player fields, `clubManagement` + `activeSponsor`, `trophiesWon`, `retirementNotifications`, `retiredPlayers`, `clubHistories`, `fans`, `rivalries`, `clubReputations`, `dressingRoom`, `manager` + contract, `youthAcademy`, `abroadPlayers`, `domesticCups`, `stockMarket` (`ensureStockMarketState`), `nationalTeam` (+ initial federation offers), `internationalCompetitions` (+ `groups`/`topAssisters`/`playerStats`), `globalAwards`, and `leagueFixtures` for all 8 leagues.
    4. **Self-healing loan repair (`storage.ts:212-293`)**: Rebuilds `loanInfo`, strips any leftover duplicate copy from `fromClub.squad`, and inserts/updates the loaned player inside `toClub.squad` if older saves had omitted them.

### 4. Adaptive Performance System (`src/engine/performance.ts`, `src/index.css`)
- **Hardware Tier Classification (`performance.ts:31-135`)**:
  - Reads `navigator.hardwareConcurrency` (fallback `4`), `navigator.deviceMemory` (fallback `4`), `(pointer: coarse)`, `(prefers-reduced-motion: reduce)`, and `navigator.connection.saveData`:
  - **`battery-saver`**: `saveData || prefersReducedMotion || cores <= 2 || ram <= 2GB` → `useBackdropBlur: false`, `simplifyShadows: true`, `initialSearchBatchSize: 18`, `maxLiveCommentaryRows: 32`, `idlePreloadDelayMs: 900`, `saveDebounceMs: 650`, `enableFrameMonitor: true`.
  - **`balanced`**: `isCoarsePointer || cores <= 6 || ram <= 4GB` → `useBackdropBlur: false`, `simplifyShadows: false`, batch `24`, commentary `48`, preload `450ms`, debounce `450ms`, `enableFrameMonitor: true`.
  - **`high`**: everything else → `useBackdropBlur: true`, batch `30`, commentary `64`, preload `250ms`, debounce `320ms`, `enableFrameMonitor: false`.
- **Runtime Frame-Drop Downgrade (`startAdaptiveFrameMonitor`, `performance.ts:197-285`)**:
  - When `tier !== 'battery-saver'`, samples 45 `requestAnimationFrame` deltas every 8s while visible; if `avgFps < 40 || p95FrameMs > 36`, automatically sets `tier = 'battery-saver'`, writes `html[data-perf-tier="battery-saver"]`, and swaps `perfBudget`.
- **CSS Containment**: Uses `.perf-list-item` (`content-visibility: auto; contain-intrinsic-size: auto 76px`), `.perf-list-row-sm` (`56px`), `.perf-card` (`contain: layout style`), `.perf-svg` (`contain: layout style paint`), and GPU-composited progress bars (`.gpu-bar` / `.gpu-bar-dir`).
- **Performance Concerns Observed**:
  - **Monolithic `localStorage` Serialization**: A multi-season `CareerState` holds 80 clubs (~1,680+ players), 8×90 league fixtures, 8 domestic cups, 10 continental competitions with full match events, 80-club stock `priceHistory` arrays, and club/transfer/international history logs. Serializing and copying the entire tree synchronously on every click risks hitting browser `localStorage` ~5 MB quota in very long careers (`transactions`, `priceHistory`, `notifications`, and `transferHistoryLog` are capped/trimmed in places, e.g. 8–60 items, while `career.history` / `clubHistories` / `internationalCompetitions.history` grow per season).
  - **Unmemoized Heavy Components & Large Prop Surface**: `src/App.tsx` (2,049 lines) passes fresh inline callbacks to giant views like `TransfersView` (3,270 lines) and `DashboardView` (1,288 lines) without `React.memo` boundaries on top-level tabs.

### 5. Core Data Models & File Architecture

#### Key TypeScript Interfaces (`src/engine/types.ts`)
- **`CareerState`**: Root persistent save (`version: 1`, `leagueId`, `userClubId`, `season`, `matchday`, `clubs`, `fixtures`, `leagueFixtures`, `transferMarket`, `abroadPlayers`, `transferOffers`, `transferHistoryLog`, `playerTransferRequests`, `shortlistPlayerIds`, `history`, `trophiesWon`, `retiredPlayers`, `retirementNotifications`, `hallOfFame`, `retiredNumbers`, `clubManagement`, `clubHistories`, `fans`, `rivalries`, `activeLoans`, `loanHistory`, `transferNews`, `youthAcademy`, `clubReputations`, `dressingRoom`, `manager`, `managerOffers`, `notifications`, `internationalCompetitions`, `domesticCups`, `globalAwards`, `stockMarket`, `nationalTeam`, tactical automation booleans).
- **`Club`**: `{ id, name, shortName, leagueId, primaryColor, secondaryColor, stadium, reputation, budget, attack, midfield, defense, played, won, drawn, lost, goalsFor, goalsAgainst, points, objective, squad: Player[], tactics: ClubTactics, mlsConference?, designatedPlayerIds? }`.
- **`Player`**: `{ id, name, position ('GK'|'DEF'|'MID'|'FWD'), role, age, rating, potential, value, wage, contractYears, goals, assists, appearances, yellowCards, nationality, shirtNumber, availabilityStatus, matchCondition?, stamina?, fitness?, form?, morale?, sharpness?, injury?, discipline?, careerStats?, achievements?, loanInfo?, isDesignatedPlayer?, isClubLegend?, retirementForecast? }`.
- **`LiveMatchState` (`src/engine/matchSim.ts`)**: Mutable-tick simulation object tracking `minute`, `half`, `addedTime`, `homeGoals`, `awayGoals`, `homeShots`, `awayShots`, `homeOnTarget`, `awayOnTarget`, `homePossession`, `homeXG`, `awayXG`, `events: MatchEvent[]`, `homeSubstitutionsUsed`, `awaySubstitutionsUsed`, `homeStaminaByPlayer`, `awayStaminaByPlayer`, `penaltyShootout`, `refereeReport`, `minorInjuryPrompt`.

#### Complete Directory & Key Responsibility Reference
- **`src/App.tsx`** (2,049 lines): Root router, modal container (Inbox/Settings), lifecycle save orchestration, all top-level state mutation callbacks.
- **Core Simulation & Calendar**: `matchSim.ts`, `season.ts`, `schedule.ts`, `formations.ts`, `tacticsEngine.ts`, `harmony.ts`, `referees.ts`, `injuriesAndMorale.ts`, `commentary.ts`, `audioEngine.ts`, `stadiumAudioLogic.ts`.
- **Database & Identity**: `data.ts`, `types.ts`, `nationality.ts`, `teamProfiles.ts`, `hallOfFame.ts`, `clubHistory.ts`, `i18n.ts`.
- **Transfers & Progression**: `transfersEngine.ts`, `transferRequests.ts`, `retirement.ts`, `youthAcademy.ts`, `managerEngine.ts`, `awardsEngine.ts`.
- **Club, Economy & Ownership**: `clubOps.ts`, `clubGrowth.ts`, `sponsors.ts`, `fansAndRivals.ts`, `relationshipsEngine.ts`, `stockMarketEngine.ts`.
- **Cups, Continental & National Teams**: `mlsAndCups.ts`, `internationalCompetitions.ts`, `nationalTeamEngine.ts`.
- **UI Layer (`src/components/`)**: `DashboardView.tsx`, `TacticsView.tsx`, `LineupSheets.tsx`, `RelationshipsHub.tsx`, `LeagueHubView.tsx`, `StandingsView.tsx`, `FixturesView.tsx`, `InternationalCompetitionsView.tsx`, `AwardsHubView.tsx`, `TeamProfileView.tsx`, `TransfersView.tsx` (3,270 lines), `TransferFilterSheet.tsx`, `PlayerProfileSheet.tsx`, `ClubView.tsx`, `FinancesView.tsx`, `ClubGrowthView.tsx`, `ClubSponsorsView.tsx`, `ClubHistoryLegacyView.tsx`, `ClubHallOfFameView.tsx`, `FansRivalriesView.tsx`, `YouthAcademyView.tsx`, `ManagerProfileView.tsx`, `StockMarketView.tsx`, `ClubOwnerView.tsx`, `NationalTeamView.tsx`, `LiveMatchView.tsx`, `SeasonEndView.tsx`, `CareerSetup.tsx`, `AudioSettingsPanel.tsx`, `LanguagePickerModal.tsx`, `LanguageContext.tsx`, `ClubCrest.tsx`, `NationalityBadge.tsx`, `playerUi.tsx`.
- **Tests (`src/engine/engine.test.ts`)**: 4,296-line comprehensive Node/TSX verification suite (not shipped in Vite bundle).

---

### 6. Exhaustive Catalog of Known Bugs, Dead Code, Duplications & Unfinished Features

#### A. Verified Bugs & Regressions
1. **12 Duplicate Player Names Across Different Clubs (`src/engine/data.ts`)**:
   - While `deduplicateSquadPlayers` (`src/engine/formations.ts`) prevents duplicate players within a *single* club's lineup, `CLUB_BLUEPRINTS` defines **12 identical player names registered on two or more different clubs simultaneously**, creating clone records across the world:
     - `Enzo Moreau` (9 clubs: `psg`, `oma`, `lyl`, `mon`, `nic`, `ren`, `bre`, `lan`, `rei`)
     - `Kieran Walsh` (3 clubs: `cry`, `bre` [PL], `brn`)
     - `Gabriel Jesus` (`ars`, `pal`), `Elliot Anderson` (`nfo`, `new`), `Antony` (`utd`, `bet`), `Cucho Hernández` (`bet`, `coc`), `Lucas Bennett` (`wol`, `bri`), `Baptiste Santamaria` (`ren`, `val`), `Manu Silva` (`ben`, `gui`), `Amir Hadžiahmetović` (`bes`, `kas`), `Berkay Özcan` (`bas`, `riz`), `Serdar Dursun` (`fen`, `per`).
2. **`SACKED` Board Verdict Does Not Fire the Manager (`src/engine/season.ts:1873-1940`, `src/components/SeasonEndView.tsx`)**:
   - `evaluateBoardVerdict` can return `verdict: 'SACKED'`, which displays in red on `SeasonEndView`, yet `advanceToNewSeason` keeps `userClubId` unchanged and prints *"Board issued a final notice"*. No termination flow or forced club switch occurs.
3. **Top Scorers / Assists Rows Mis-Routed (`src/components/StandingsView.tsx:233-286`)**:
   - Clicking a player in the League Top Scorers or Top Assists leaderboard fires `onSelectClub?.(entry.clubId)` (opening `TeamProfileView`) instead of inspecting the player via `PlayerProfileSheet`.
4. **Non-Tappable Player Lists Elsewhere**:
   - `DashboardView.tsx` (League Leaders section), `TeamProfileView.tsx` (Overview leaders), and `InternationalCompetitionsView.tsx` (Stats sub-tabs) render players as static `<div>` cards rather than clickable inspection rows.
5. **`[data-perf-tier='battery-saver']` Misses `backdrop-blur-xs` (`src/index.css:148-152`)**:
   - The battery-saver CSS rule disables `.backdrop-blur-md` and `.backdrop-blur-sm`, **omitting `.backdrop-blur-xs`** actually used by modal backdrops in `src/App.tsx:1766, 1877`, `DashboardView.tsx:1229`, `CareerSetup.tsx:390`, `TransfersView.tsx:2972`, and `TransferFilterSheet.tsx:127`.
6. **Hardcoded / Missing Localization & RTL Inconsistencies**:
   - Hardcoded English `aria-label="Close"` in `App.tsx:1794, 1911`, `DashboardView.tsx:1244`, `StockMarketView.tsx:549`, `InternationalCompetitionsView.tsx:1120`, and `LiveMatchView.tsx:1413, 1503`.
   - Hardcoded English labels in Persian UI: `"Player"` header (`InternationalCompetitionsView.tsx:1022`), `"OVR"`, `"P · pts"`, `"vs"`, `"FT"`, `"caps / G / A"`, raw `st.replace('-', ' ')`, `"S{ed.season} · {ed.phase}"` (`NationalTeamView.tsx:195, 377, 405, 411, 494-495`), raw `tk.status` (`StockMarketView.tsx:384`), raw uppercase `role` (`ClubOwnerView.tsx:413`), `"Buy €..."` (`TransfersView.tsx`).
   - `InternationalCompetitionsView.tsx`: Detail modal sets `dir="ltr"` on the scoreline while `renderMatchRow` omits `dir="ltr"`, flipping Home/Away order in Persian RTL.
7. **Branding Inconsistency Across Files**:
   - `index.html:10, 16, 18`, `App.tsx:324-325`, `i18n.ts:14, 1411`, and `LanguagePickerModal.tsx:24` use **`"Orange Socor- OS"`**, whereas `metadata.json:2` uses **`"Orange Socor"`** and `storage.ts:38` uses `orange_socor_*`.
8. **Misleading Comment in `AudioSettingsPanel.tsx:153`**:
   - Reads `{/* 6 Independent Audio Channel Sliders */}` above **4** channels (`crowd`, `referee`, `players`, `sfx`).

#### B. Dead Code & Unused Modules / Dependencies
1. **Unwired Spoken Commentary & TTS Sync (`src/engine/commentary.ts:682`, `src/engine/commentarySync.ts:183-280`)**:
   - `buildSpokenCommentaryLine`, `shouldSpeakEventAtSpeed`, `estimateSpeechDurationMs`, and `CommentaryQueueManager` have **zero runtime callers** outside `engine.test.ts`. `LiveMatchView.tsx` explicitly hardcodes `isCommentaryActive: false, audioMutedOrSilent: true` into `getAdaptiveTickDelayMs` instead of driving Web Speech / TTS queues.
2. **Dead Legacy World-Bid Branch in `TransfersView.tsx:790-838`**:
   - `handleSubmitWorldBid` returns early at lines `806-820` whenever `onSubmitOutgoingOffer` is provided. Because `src/App.tsx:1630` unconditionally passes `onSubmitOutgoingOffer`, lines `822-838` (`if (requestTarget.marketTargetId && onNegotiateTransfer)`) are unreachable via the bid modal (`negotiateMarketTransfer` only remains alive if triggered elsewhere or via unit tests; instant `"Buy €..."` calls `onBuyPlayer` / `buyMarketPlayer`).
3. **Unused NPM Dependencies (`package.json:13-24`)**:
   - `@google/genai`, `express`, `dotenv`, `motion`, and `@types/express` have **zero imports** in `src/`.
4. **Orphaned Repo Artifacts & Config**:
   - `public/assets/aistudio/code_artifact_befc4747.md` (1,142-line Persian Markdown doc from an earlier 6-league/60-club draft) sits inside `public/` and ships unused in production assets.
   - `vite.config.ts:15-29` attempts to copy `src/assets` (which does not exist). `package.json:10` cleans `server.js` (also nonexistent; no `"start"` script).

#### C. Duplicated Logic & Hardcoded Values
- **Dual Transfer Pipelines**: Legacy instant/3-step `transfersEngine.ts` (`buyMarketPlayer`, `negotiateMarketTransfer`, `sellSquadPlayer`) coexists alongside the newer `transferRequests.ts` inbox/offer-negotiation workflow (`submitOutgoingTransferOffer`, `respondToOutgoingCounterOffer`, `negotiateTransferOffer`), plus dual fallback player builders (`buildFallbackPlayerFromOffer` / `buildFallbackPlayerFromRequest` in `TransfersView.tsx:474-516`).
- **Dual Currency Formatters**: `formatMoney` and `formatCompactMoney` (`src/engine/season.ts`).
- **Hardcoded `?autostart=1` Quick Boot (`src/App.tsx:268-274`)**: Hardcodes `'premier-league'` and `'ars'` whenever `?autostart=1` is passed without an existing save.
- **Hardcoded `00:00` Fixture Kickoffs & 1-Matchday-Per-Week Progression**: All leagues fixed at `10` clubs (`18` matchdays); only the user's club runs full weekly financial ledger deductions.

#### D. Unfinished / Partial Mechanics
1. **Always-Open Transfer Window**: Transfers and loans remain open on all matchdays (`1–18`) with no open/closed window dates or deadline-day lockouts.
2. **No Promotion or Relegation**: Finishing bottom of any 10-team league has zero league tier change (`legendRel` color is cosmetic/status-only).
3. **Zero AI Operating Economics**: AI clubs buy/sell players and draw prize/takeover cash, but do not run weekly wage/ticket/sponsor/upkeep accounting.
4. **No Press Conferences / Media Interviews**: Only passive Inbox alerts and Transfer News ticker items exist.
5. **No Graphical Pitch Ball/Player Animation**: `LiveMatchView` renders scoreboards, stat bars, and a text commentary feed rather than a 2D/SVG match visualizer.

---

## Part F: Summary

### Strengths
1. **Remarkably Deep Single-Player Feature Breadth**: Combines 8 global leagues (80 clubs), 8 domestic cups, 10 continental competitions (151 total clubs), full national team management (36 nations, seasonal tournaments), an 80-club stock market with corporate takeovers & owner/director/staff controls, a 2D interactive tactical SVG pitch with pair-chemistry calculation, youth academy scouting, dressing room harmony/rituals, and seasonal global/club awards in one offline-ready SPA.
2. **Real Procedural Match & Audio Engine**: Event-driven minute simulation accounts for zonal tactics, player stamina, pair links, home advantage, rivalry heat, referee strictness, VAR, red-card drops, extra time, and penalty shootouts, backed by zero-asset Web Audio crowd/whistle synthesis.
3. **Strong Persistence & Mobile Engineering**: Debounced + `requestIdleCallback` + `pagehide` flush prevents lost progress, `migrateCareerState` repairs older saves (including broken loan states), and `performance.ts` scales batch sizes/animations dynamically by device hardware and live FPS.
4. **Comprehensive Bilingual Architecture**: Complete English/Persian (`fa`) localization with `Vazirmatn` typography, RTL layout mirroring, and `.ltr-nums` isolation across most screens.
5. **High Automated Engine Test Coverage**: `src/engine/engine.test.ts` contains 4,296 lines asserting match fairness, economy invariants, transfers, loans, MLS rules, cups, national teams, and stock market logic.

### Weaknesses
1. **Monolithic UI & State Bottlenecks**: `TransfersView.tsx` (3,270 lines) and `App.tsx` (2,049 lines) carry sprawling responsibilities without memoization, while serializing the full `CareerState` into `localStorage` risks quota bloat over multi-season saves.
2. **Disconnected Consequence Loops**: Sacking (`SACKED`) has no actual firing gameplay consequence, relegation bands don't relegate, and transfer windows never close.
3. **Database Duplication & Asymmetric Simulation**: 12 players are cloned across different clubs, non-UEFA/non-playable leagues rely on minimal star proxies (`abroadPlayers`), and AI clubs bypass weekly operating budgets.
4. **Inconsistent Player Inspection & Minor Polish Gaps**: Several leaderboards aren't tappable (or jump to Club instead of Player), ~15–20 hardcoded English strings/enums leak into Persian mode, multiple secondary pills are `<44px` tall, and unused commentary/package artifacts clutter the workspace.

### Prioritized Improvement Roadmap

#### P0 — Critical Bugs & Broken Promises
1. **Deduplicate the 12 Cloned Players in `src/engine/data.ts`**: Rename or replace the overlapping generated names (`Enzo Moreau`, `Kieran Walsh`, `Lucas Bennett`, etc.) and resolve shared real-world loan/duplicate entries (`Gabriel Jesus`, `Antony`, `Elliot Anderson`, etc.) so every player ID & name is globally unique.
2. **Make `SACKED` Actually Fire the Manager (`src/engine/season.ts`, `src/App.tsx`, `src/components/SeasonEndView.tsx`)**: On `verdict === 'SACKED'`, lock continuation at the current club, clear `activeSponsor`/`clubManagement` tie-in or generate immediate emergency Job Offers from lower-rep clubs (or force selecting a new club / continuing strictly as Club Owner if controlling shareholder).
3. **Fix Player Inspection Navigation (`src/components/StandingsView.tsx`, `DashboardView.tsx`, `TeamProfileView.tsx`, `InternationalCompetitionsView.tsx`)**: Wire Top Scorers/Assists and award/leader rows directly to `PlayerProfileSheet` (moving Club jump to the club sub-label or profile sheet header).

#### P1 — Core Gameplay Completeness
4. **Implement Transfer Windows & Deadline Lockouts (`src/engine/season.ts`, `src/engine/transferRequests.ts`, `src/components/TransfersView.tsx`)**: Open transfers only during pre-season (`MD 1–3`) and mid-season winter window (`MD 9–11`), preserving contract renewals/shortlist scouting year-round.
5. **Unify the Dual Transfer Pipelines**: Consolidate `transfersEngine.ts` (`buyMarketPlayer`, `negotiateMarketTransfer`) and `transferRequests.ts` into a single negotiation & scout-market system, eliminating dead modal branches (`TransfersView.tsx:822-838`) and fallback player builders.
6. **Add Real Promotion/Relegation or Second-Division Tiers**: Either link cross-tier leagues / regional relegation playoffs or update `StandingsView` legends so non-playoff leagues do not advertise false relegation drops.
7. **Complete Localization & RTL Consistency**: Translate remaining `aria-label="Close"`, raw enums (`status`, `role`, `phase`, `st.replace`), `"Buy €..."`, and `"OVR"`, and wrap all match scorelines in `dir="ltr"`.

#### P2 — Architecture, Performance & Cleanup
8. **Modularize `TransfersView.tsx` (3,270 lines) & `App.tsx` (2,049 lines)**: Split `TransfersView` by tab (`MarketSearchTab`, `NegotiationsTab`, `LoansTab`, `JobOffersTab`, `BidModal`), extract career actions out of `App.tsx` into domain hooks/reducers, and wrap heavy tab views in `React.memo`.
9. **Prune & Cap Long-Running Save Data (`src/engine/storage.ts`)**: Enforce retention caps on `clubHistories`, `internationalCompetitions.history`, `stockMarket.transactions`, and `transferHistoryLog`, plus add an export/import JSON backup option alongside `localStorage`.
10. **Fix Battery-Saver CSS & Dead Code Cleanup**: Add `.backdrop-blur-xs` to `html[data-perf-tier='battery-saver']` in `src/index.css:148`, remove unused packages (`@google/genai`, `express`, `dotenv`, `motion`, `@types/express`) and `public/assets/aistudio/code_artifact_befc4747.md`, and standardize `"Orange Socor- OS"` vs `"Orange Socor"`.

#### P3 — Experience & Immersion Polish
11. **Wire or Remove Dead TTS Commentary Sync (`commentarySync.ts`)**: Either connect `CommentaryQueueManager` + `buildSpokenCommentaryLine` to optional Web Speech API narration in `LiveMatchView`, or remove the dead helpers.
12. **Upgrade Mobile Hit Targets & Add 2D Pitch Event Visualizer**: Ensure all secondary action pills reach `min-h-[44px]` and optionally layer a compact 2D ball-zone / momentum radar onto `LiveMatchView`.
