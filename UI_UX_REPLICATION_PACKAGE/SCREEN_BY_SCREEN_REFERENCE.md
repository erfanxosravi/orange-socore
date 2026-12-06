# Screen-by-Screen Reference — Orange Socor- OS

> Every screen, sub-view, segmented tab, bottom sheet, and modal extracted directly from `src/App.tsx` and `src/components/*.tsx`. Each entry explicitly includes all **20 required fields** (`1.`–`20.`). Screenshot status is marked explicitly (`SCREENSHOT VERIFIED` vs `NOT CAPTURED (source-audited only)`).

---

## Screen 1: Language Picker Gate
**Screenshot Status**: `SCREENSHOT VERIFIED` (`01_language_picker.png`)
1. **Exact screen name**: Language Selection Gate (`Orange Socor- OS`)
2. **Source file path**: `src/components/LanguagePickerModal.tsx` (`L1–81`)
3. **Main component name**: `LanguagePickerModal`
4. **Parent component**: `App` (`src/App.tsx:262, 1344-1350`)
5. **Navigation entry point**: Automatic first-launch gate when `needsLanguagePick === true` (`!loadLanguage()`, no `?lang=`, no `?autostart=1`).
6. **Child components**: Lucide `Trophy`, `Globe`.
7. **Layout structure**: Centered flex viewport (`min-h-dvh w-full max-w-lg mx-auto flex flex-col items-center justify-center px-5 py-8`), single `rounded-3xl` card with centered hero emblem + title + subtitle, vertical `space-y-3` stack of 2 language buttons, footer caption.
8. **Background and surface colors**: Outer `bg-neutral-50 dark:bg-neutral-950`, card `bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800`, trophy box `bg-orange-500 text-white`, language buttons `bg-neutral-50 dark:bg-neutral-800/70 border-neutral-200 dark:border-neutral-700 hover:border-orange-500`.
9. **Width and height behavior**: Full viewport height `min-h-dvh`, `max-w-lg` centered; language cards `w-full min-h-[72px]`.
10. **Padding and margins**: Page `px-5 py-8`, card `p-6 space-y-6`, buttons `p-4`.
11. **Typography**: Title `font-display text-2xl font-bold tracking-tight`; subtitle `text-xs text-neutral-500 dark:text-neutral-400`; English button `font-semibold text-base`; Persian button inline `style={{ fontFamily: "'Vazirmatn', sans-serif" }}` `font-bold text-base`.
12. **Icons and images**: `Trophy` (`w-7 h-7` inside `w-14 h-14 rounded-2xl`), `Globe` (`w-3.5 h-3.5`).
13. **Buttons and interactive elements**: `English` button (`dir="ltr"`, pill `EN`), `فارسی (Persian)` button (`dir="rtl"`, pill `FA`). Both `active:scale-[0.98]`.
14. **Data displayed**: App brand (`Orange Socor- OS`), bilingual instructions, switcher hint.
15. **User interactions**: Single click on EN or FA calls `onSelectLanguage('en' | 'fa')`.
16. **Navigation destinations**: Dismisses gate and transitions to `CareerSetup` (or `DashboardView` if saved career auto-loaded).
17. **Loading states**: None (synchronous).
18. **Empty states**: None.
19. **Error states**: None.
20. **Responsive behavior**: Single-column fluid up to `max-w-lg` (`512px`).

---

## Screen 2: Career Setup & New Career Wizard
**Screenshot Status**: `SCREENSHOT VERIFIED` (`02_career_setup.png`, `03_club_preview_sheet.png`)
1. **Exact screen name**: Career Setup / Onboarding (`Orange Socor- OS`)
2. **Source file path**: `src/components/CareerSetup.tsx` (`L1–520`)
3. **Main component name**: `CareerSetup`
4. **Parent component**: `App` (`src/App.tsx:1353-1365`)
5. **Navigation entry point**: Shown when `!career` (new user or after Career Reset).
6. **Child components**: `ClubCrest`, `StyledSelect`, inline **Club Squad Inspect Modal** (`CareerSetup.tsx:388-516`).
7. **Layout structure**: Sticky top bar (`px-4 h-14`, Trophy badge + title + Language toggle + Theme toggle) -> vertical scrollable form (`max-w-lg mx-auto px-4 pt-5 space-y-5`): conditional Resume Saved Career card -> Manager Identity card (First/Last name, Nationality select, DOB input, 6 Manager Avatar pills) -> League horizontal/grid selector (8 leagues) -> Club 2-column grid (10 clubs) with quick OVR/budget + Info preview trigger -> sticky/bottom `Start Career` CTA. Inspect modal slides up over `bg-black/55`.
8. **Background and surface colors**: Shell `bg-neutral-50 dark:bg-neutral-950`, cards `bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800`, selected league/club `border-orange-500 bg-orange-500/8`, primary CTA `bg-orange-500 hover:bg-orange-400 text-white`.
9. **Width and height behavior**: `min-h-dvh max-w-lg mx-auto`; inspect modal `max-h-[82dvh] overflow-y-auto`.
10. **Padding and margins**: Header `px-4 h-14`; main `px-4 pt-5 pb-10 space-y-5`; cards `p-4`.
11. **Typography**: App brand `font-display text-lg font-bold`; section titles `font-display text-base font-bold`; numeric OVR/budget `font-mono-num ltr-nums`.
12. **Icons and images**: `ClubCrest`, Lucide `Trophy`, `Globe`, `Sun`/`Moon`, `User`, `Wallet`, `Shield`, `Play`, `ArrowRight`/`ArrowLeft`, `ChevronRight`/`ChevronLeft`, `X`.
13. **Buttons and interactive elements**: Language switcher, dark/light switcher, `"Continue Saved Career"` CTA, manager inputs, 6 avatar buttons, 8 league cards, 10 club selection cards, per-club `"Squad"` preview button, `"Start Career"` primary CTA, modal close `X`.
14. **Data displayed**: Saved club summary (name, season, matchday), manager profile fields, 8 league names/tiers, 10 clubs with OVR, transfer budget, objective label, and full 21-22 player squad inside inspect modal (`CareerSetup.tsx:388-516`, supports `Escape` key at `L94`).
15. **User interactions**: Selecting league updates club grid; clicking `Info`/Preview opens inspect bottom sheet; submitting calls `onStartCareer(leagueId, clubId, managerInput)`.
16. **Navigation destinations**: `DashboardView` (`body.dataset.state = 'playing'`).
17. **Loading states**: None (in-memory club catalog).
18. **Empty states**: Save Resume card hidden when `savedCareer === null`.
19. **Error states**: Name input defaults back cleanly via `managerEngine` if blank.
20. **Responsive behavior**: Club cards switch `grid-cols-1 sm:grid-cols-2`; modal slides bottom-anchored (`rounded-t-3xl`).

---

## Screen 3: Persistent Main Shell (Sticky Header, Bottom Bar, Inbox & Settings Modals)
**Screenshot Status**: `SCREENSHOT VERIFIED` (`04_dashboard_dark.png`, `23_notifications_modal.png`, `24_settings_modal.png`, `25_settings_audio_panel.png`)
1. **Exact screen name**: App Shell Frame, Inbox Notifications Modal & Settings Preferences Modal
2. **Source file path**: `src/App.tsx` (`L1390–2048`)
3. **Main component name**: `App` (inline header/nav + modals `L1764–2043`)
4. **Parent component**: Root (`src/main.tsx`)
5. **Navigation entry point**: Always visible when `career !== null` and `!needsLanguagePick` (bottom bar hidden when `inLiveMatch === true`).
6. **Child components**: `ClubCrest`, `AudioSettingsPanel` (inside Settings -> `'audio'`), plus active route view inside `<main>`.
7. **Layout structure**: Outer gutter (`bg-neutral-200 dark:bg-black`) -> `max-w-lg mx-auto min-h-dvh pb-22 flex flex-col`: sticky header (`h-13 pt-safe`) -> `<main className="px-3.5 pt-4 flex-1">` -> fixed bottom `grid-cols-5` bar (`h-[62px] pb-safe`). Modals (`z-50`): bottom sheet on mobile, centered card on `sm:` (`rounded-t-3xl sm:rounded-3xl`).
8. **Background and surface colors**: Shell `bg-neutral-50 dark:bg-neutral-950`, frosted bars `bg-white/95 dark:bg-neutral-950/92 backdrop-blur-md`, Inbox/Settings modal `bg-white dark:bg-neutral-900`, backdrop `bg-black/60 backdrop-blur-xs`.
9. **Width and height behavior**: `max-w-lg` (`512px`) column; Inbox `max-h-[82dvh]`, Settings `max-h-[85dvh]`.
10. **Padding and margins**: Header `px-4 h-13`, `<main>` `px-3.5 pt-4`, modal `p-4 space-y-3`, setting rows `min-h-[54px] px-4 py-3`.
11. **Typography**: Club title `font-display text-lg font-bold truncate`; modal headers `font-display text-lg font-bold`; nav labels `text-[11px]`.
12. **Icons and images**: `ClubCrest size="sm"`, `Bell`, `Settings`, `Home`, `Shield`, `Trophy`, `ArrowLeftRight`, `Briefcase`, `Globe`, `Sun`/`Moon`, `Volume2`/`VolumeX`, `RotateCcw`, `ArrowLeft`, `ChevronRight`, `X`.
13. **Buttons and interactive elements**: Header `Bell` (`9+` badge) & `Settings` (`44x44`), 5 bottom nav buttons (orange active pill + `w-1 h-1` dot + orange alert dots on Market/Club), Inbox notification rows + `"Mark all read"`, Settings Language/Theme/Audio/`Start New Career` rows, two-step confirmation (`Keep Playing` / `Confirm Reset`).
14. **Data displayed**: Club crest & name, unread notification count (`totalInboxAlerts`), pending offers/jobs quick-jump banners, top 12 notifications (`S{season} MD{matchday}`), current language, dark/light theme, audio summary (`Muted` or `Crowd X%`).
15. **User interactions**: Tap notification to mark read & jump to `note.actionTab`; toggle language (`en`/`fa`); toggle theme (`dark`/`light`); drill into Audio settings; two-step career reset. Modals close on backdrop or `X` (**no `Escape` key handler in `App.tsx`**).
16. **Navigation destinations**: Any of 5 bottom tabs, `transfers`/`club` from Inbox banners, `CareerSetup` upon reset.
17. **Loading states**: `TabSuspenseFallback` (2 pulse skeleton blocks inside `<main>`), pulse block while lazy-loading `AudioSettingsPanel`.
18. **Empty states**: `"No notifications"` centered caption when inbox & pending offers/jobs are 0.
19. **Error states**: None.
20. **Responsive behavior**: Modal switches `items-end sm:items-center` and `rounded-t-3xl sm:rounded-3xl`. Note `backdrop-blur-xs` on modal scrims is NOT stripped by the `battery-saver` CSS selector in `src/index.css:148-149`.

---

## Screen 4: Home / Club Dashboard (+ Story Modal)
**Screenshot Status**: `SCREENSHOT VERIFIED` (`04_dashboard_dark.png`, `05_dashboard_light.png`, `29_dashboard_fa_rtl.png`); Headline Story Modal `NOT CAPTURED (source-audited only)`
1. **Exact screen name**: Dashboard (`Home` Tab) & Headline Story Modal
2. **Source file path**: `src/components/DashboardView.tsx` (`L1–1275`; Story Modal `L1227–1272`)
3. **Main component name**: `DashboardView`
4. **Parent component**: `App` (`src/App.tsx:1568-1578`)
5. **Navigation entry point**: Default tab on career start/load; bottom nav `Home`.
6. **Child components**: `ClubCrest`, `HeadlineStoryModal` (inline).
7. **Layout structure**: Vertical `space-y-4`:
   - 1. **Next Match / Playoff / Cup / NT / Season-Complete Hero Card** (`rounded-2xl border p-4 space-y-3`) + optional secondary match alert banners (Intl, Cup, NT).
   - 2. **3-Column Club Statistics Bar** (`grid-cols-3 divide-x rounded-2xl border`): League Rank, Transfer Budget, Squad OVR (`ATT/MID/DEF`).
   - 3. **News & Press Horizontal Ticker / Snap Carousel** (`overflow-x-auto no-scrollbar snap-x`).
   - 4. **Quick Action Hub Cards**: Squad Readiness/Form, Continental Competition card, Finances/Sponsor snapshot, Transfer Alerts/Owner Hub/NT shortcuts.
8. **Background and surface colors**: Primary cards `bg-white dark:bg-neutral-900`; primary kickoff button `bg-orange-500 hover:bg-orange-400 text-white`; secondary alert banners in tinted `emerald-500/8`, `amber-500/8`, `sky-500/8`; budget figure `text-emerald-600 dark:text-emerald-400`.
9. **Width and height behavior**: Full `max-w-lg` column width; primary CTA `min-h-[48px]`; story modal `max-h-[82dvh]`.
10. **Padding and margins**: Cards `p-3.5`/`p-4`, stat cells `px-3 py-3.5`.
11. **Typography**: Stat hero values `font-display text-2xl sm:text-[26px] font-bold tabular-nums`; hero club names `font-display text-base font-bold`; labels `text-[11px]` & `text-xs`.
12. **Icons and images**: `ClubCrest size="md"`, Lucide `Play`, `Flame`, `Trophy`, `Flag`, `Globe`, `Calendar`, `Users`, `Building2`, `Newspaper`, `SlidersHorizontal`, `Heart`, `Crown`, `Award`, `ArrowRight`/`ArrowLeft`, `X`.
13. **Buttons and interactive elements**: Hero `Kick Off` button, secondary alert `Play Match` buttons, 3 clickable stat columns, scrollable news story buttons, navigation shortcut cards, modal backdrop/`X`.
14. **Data displayed**: Next opponent crest/name/rank/home-away/derby tag, current league rank & points, transfer budget, XI OVR & ATT/MID/DEF lines, generated press headlines, continental standing, club valuation/harmony summary.
15. **User interactions**: Tap Kick Off -> enters `LiveMatchView`; tap stat cell -> jumps to `league/table`, `transfers`, or `tactics`; tap news pill -> opens Story Modal (backdrop/`X` dismiss, no `Escape`).
16. **Navigation destinations**: `LiveMatchView`, `SeasonEndView`, `league` (`table`/`cup`/`international`), `transfers`, `tactics`, `club`, `owner-hub`, `national-team`.
17. **Loading states**: None.
18. **Empty states**: Season Complete hero replaces Next Match card after MD18 (`onOpenSeasonEnd`).
19. **Error states**: None.
20. **Responsive behavior**: **RTL & 390px Runtime Observations**: In `DashboardView.tsx:732`, `divide-x` uses left borders in RTL mode (`29_dashboard_fa_rtl.png`), and `truncate` on `DashboardView.tsx:759` clips `€145.0M` to `€145.0...` in 390px 3-column stat bar.

---

## Screen 5: Squad -> Lineup & Pitch (+ 4 `LineupSheets` + `PlayerProfileSheet`)
**Screenshot Status**: `SCREENSHOT VERIFIED` (`06_squad_lineup.png`, `07_formation_picker_sheet.png`, `08_player_profile_sheet.png`); `HarmonyDetailsSheet`, `AutomationSettingsSheet`, `UnavailableSquadSheet` `NOT CAPTURED (source-audited only)`
1. **Exact screen name**: Squad Management — Lineup Pitch & Bottom Sheets
2. **Source file path**: `src/components/TacticsView.tsx` (`L1–860`) + `src/components/LineupSheets.tsx` (`L1–523`) + `src/components/PlayerProfileSheet.tsx` (`L1–684`)
3. **Main component name**: `TacticsView` + `FormationPickerSheet`, `HarmonyDetailsSheet`, `AutomationSettingsSheet`, `UnavailableSquadSheet`, `PlayerProfileSheet`
4. **Parent component**: `App` (`src/App.tsx:1579-1603`)
5. **Navigation entry point**: Bottom nav `Squad` (default `subTab = 'lineup'`).
6. **Child components**: SVG tactical pitch (`TacticsView.tsx:571`), 11 pitch player nodes, 7-slot right-edge bench column, `FormationPickerSheet`, `HarmonyDetailsSheet`, `AutomationSettingsSheet`, `UnavailableSquadSheet`, `PlayerProfileSheet`.
7. **Layout structure**: Top 4-tab bar (`lineup` | `tactics` | `medical` | `dressing-room`) -> Compact Lineup Header card (Formation picker trigger button, Auto-Pick button, Harmony pill button, Automation gear button, Unavailable/Reserves button) -> Conditional Swap Instruction Banner -> `grid grid-cols-[1fr_72px] sm:grid-cols-[1fr_86px]` Hero Split (Left: `dir="ltr"` pitch SVG with 11 absolutely positioned nodes; Right: 7 bench circles stacked vertically).
8. **Background and surface colors**: Pitch stripes `#111d16` / `#15241b`, border `border-neutral-800`; OVR node circles use `getOvrCircleClass` (`#fbbf24` / `#10b981` / `#facc15` / `#737373`); selected swap node `ring-2 ring-orange-400 scale-110`.
9. **Width and height behavior**: Pitch height `h-[460px] sm:h-[520px]`; bench column fixed `72px` (`86px` on `sm:`); sheets `max-h-[82dvh]`–`[88dvh]`.
10. **Padding and margins**: Main cards `p-3`, grid gap `gap-2 sm:gap-2.5`, sheets `px-4 pt-2.5 pb-6 pb-safe`.
11. **Typography**: Player labels on pitch `text-[10px] font-semibold` inside dark capsule; node OVR `font-mono-num text-xs font-bold` + role `text-[8px]`.
12. **Icons and images**: Procedural SVG pitch (`viewBox="0 0 400 500"`), Lucide `Shield`, `Sparkles`, `SlidersHorizontal`, `Heart`, `Ambulance`, `ArrowLeftRight`, `Check`, `Users`, `Info`, `X`, plus `PlayerProfileSheet` icons (`Bookmark`, `Handshake`, `Trophy`, `Crown`, `Medal`, `Star`, `Flag`, `Globe`, `Lock`, `History`, `Award`).
13. **Buttons and interactive elements**: 4 segmented sub-tabs, Formation pill -> `FormationPickerSheet` (9 formations 3x3 grid w/ `"Best Fit"` tag), Harmony pill -> `HarmonyDetailsSheet` (OVR/ATT/MID/DEF + harmony bar + XI pair links + button to jump to `dressing-room`), Automation button -> `AutomationSettingsSheet` (3 toggles), Unavailable button -> `UnavailableSquadSheet` (Injured / Suspended / Reserves + Swap/Info), Auto-Pick XI button, 18 interactive player nodes (tap to swap, 450ms long-press or right-click to open `PlayerProfileSheet`).
14. **Data displayed**: 11 starters coordinates by formation (`formations.ts`), OVR/role/shirt#/fatigue/injured/suspended/captain badges, out-of-position indicators, chemistry score, team line ratings.
15. **User interactions**: Tap-to-swap across pitch, bench, and reserves drawer; 450ms long-press/right-click opens `PlayerProfileSheet`; all 5 bottom sheets support `Escape`, backdrop tap, and `X` close.
16. **Navigation destinations**: Internal sub-tab jump (`HarmonyDetailsSheet` -> `dressing-room`).
17. **Loading states**: None.
18. **Empty states**: `UnavailableSquadSheet` displays centered `Ambulance` + `"All players fit and ready"` when 0 injured/suspended/reserves.
19. **Error states**: Feedback banner if invalid swap attempted.
20. **Responsive behavior**: Pitch forces `dir="ltr"` so formations never mirror in Persian RTL; bench column widens from `72px` to `86px` at `sm:`.

---

## Screen 6: Squad -> Tactics & Pre-Match Training
**Screenshot Status**: `SCREENSHOT VERIFIED` (`09_squad_tactics.png`)
1. **Exact screen name**: Squad Management — Tactics & Slot Instructions
2. **Source file path**: `src/components/TacticsView.tsx` (`L861–1220`)
3. **Main component name**: `TacticsView` (`subTab === 'tactics'`)
4. **Parent component**: `App`
5. **Navigation entry point**: `Squad` -> `Tactics` sub-tab.
6. **Child components**: `StyledSelect`.
7. **Layout structure**: Vertical stack of cards:
   - 1. Tactical Style & Mentality Card (7 styles + 3 mentality pills `defensive | balanced | attacking`).
   - 2. Team Instructions 4-Grid (`defensiveLine`, `pressingIntensity`, `passingStyle`, `teamWidth` segmented pill rows).
   - 3. Pre-Match Tactical Training Session card (`1` session per matchday, style focus + bonus badge + trigger button).
   - 4. Starting XI Per-Slot Instructions list (11 rows, each with player OVR/role + `StyledSelect` for 5 instructions: `balanced | attack | support | defend | roam`).
8. **Background and surface colors**: White / `dark:bg-neutral-900` cards; active buttons `bg-orange-500 text-white`.
9. **Width and height behavior**: Full `max-w-lg` stack; buttons `min-h-[38px]`–`min-h-[44px]`.
10. **Padding and margins**: Cards `p-4 space-y-3`.
11. **Typography**: Section titles `font-display text-base font-bold`; labels `text-xs`; tactical descriptions `text-[11px] text-neutral-500`.
12. **Icons and images**: Lucide `Sliders`, `Flame`, `Shield`, `Scale`, `Dumbbell`, `Sparkles`, `Activity`, `ChevronDown`.
13. **Buttons and interactive elements**: Mentality pills, Style pills, 4 instruction toggle groups, `"Run Session"` CTA, 11 role instruction `<select>` dropdowns.
14. **Data displayed**: Current tactical style summary, chemistry/attack/defense multipliers preview, training readiness/cooldown status per matchday, per-slot role fit.
15. **User interactions**: Immediate state updates via `onUpdateTacticalSetup`, `onUpdateSlotInstruction`, and `onRunTacticalTraining`.
16. **Navigation destinations**: Stays on `tactics` sub-tab.
17. **Loading states**: None.
18. **Empty states**: Training CTA disables with `"Completed for MD X"` after weekly use.
19. **Error states**: Inline status/error pill if training already used this matchday.
20. **Responsive behavior**: 2-col/3-col option grids wrap cleanly inside 390px–512px.

---

## Screen 7: Squad -> Medical & Rehabilitation
**Screenshot Status**: `SCREENSHOT VERIFIED` (`10_squad_medical.png`)
1. **Exact screen name**: Squad Management — Medical & Recovery Center
2. **Source file path**: `src/components/TacticsView.tsx` (`L1221–1453`)
3. **Main component name**: `TacticsView` (`subTab === 'medical'`)
4. **Parent component**: `App`
5. **Navigation entry point**: `Squad` -> `Medical` sub-tab.
6. **Child components**: `NationalityBadge`, `PlayerAvatar`, `PlayerProfileSheet`.
7. **Layout structure**:
   - 1. Weekly Training Intensity Card (`light | normal | intense` 3-column selector showing fatigue/sharpness/injury trade-off hint).
   - 2. Fatigue & Sharpness Monitor list (squad condition bars + injury/suspension risk flags).
   - 3. Injured Players Rehabilitation Card (for each injured player: injury name, matches remaining badge, and 3-option `rehabPlan` selector: `standard | accelerated | conservative`).
8. **Background and surface colors**: Injured alerts use `bg-rose-500/10 text-rose-600 dark:text-rose-400`; high-fatigue rows warn in amber/rose.
9. **Width and height behavior**: Full `max-w-lg` vertical list.
10. **Padding and margins**: Cards `p-4`, player condition rows `px-3.5 py-2.5`.
11. **Typography**: Condition percentages `font-mono-num ltr-nums text-xs font-bold`.
12. **Icons and images**: Lucide `HeartPulse`, `Ambulance`, `Dumbbell`, `AlertTriangle`, `Activity`, `Armchair`.
13. **Buttons and interactive elements**: 3 training intensity buttons, per-injured-player 3 rehab plan buttons, clickable player names -> `PlayerProfileSheet`.
14. **Data displayed**: Squad average fitness %, injury list (`matchesRemaining`, severity), active suspensions, fatigue/sharpness meters.
15. **User interactions**: Clicking intensity or rehab plan calls `onSetTrainingIntensity` / `onSetRehabPlan` immediately.
16. **Navigation destinations**: Opens `PlayerProfileSheet` overlay on player click.
17. **Loading states**: None.
18. **Empty states**: Clean `"No injured players"` state with `Ambulance` icon when medical bay is empty.
19. **Error states**: None.
20. **Responsive behavior**: 3-column intensity buttons and rehab buttons fit narrow `390px` viewports without horizontal overflow.

---

## Screen 8: Squad -> Dressing Room & Relationships Hub (+ Pair Detail)
**Screenshot Status**: `SCREENSHOT VERIFIED` (`11_squad_relationships.png`); Pair Detail Subview `NOT CAPTURED (source-audited only)`
1. **Exact screen name**: Dressing Room & Squad Relationships Hub
2. **Source file path**: `src/components/RelationshipsHub.tsx` (`L1–1374`)
3. **Main component name**: `RelationshipsHub`
4. **Parent component**: `TacticsView` (`subTab === 'dressing-room'`)
5. **Navigation entry point**: `Squad` -> `Dressing Room` tab (or `HarmonyDetailsSheet` button).
6. **Child components**: Interactive Dual-Ring SVG Social Network (`L988–1103`), `StyledSelect`, inline **Pair Detail Subview**.
7. **Layout structure**:
   - **Main View**: Summary Metrics Card (Team Chemistry score, Positive pairs, Conflict pairs, Weekly Pair Actions remaining `0–3`) -> Interactive SVG Relationship Network (`viewBox="0 0 360 304"`, starters inner ring, bench/reserves outer ring, neutral edges toggle) -> Team Captain selector (`onSetCaptain`) -> Active Dilemma Event banner (with 2-3 resolution choice buttons) -> Team Building 4-activity selector -> Custom Pair Inspector (`pickerA` + `pickerB` dropdowns + `"Inspect Pair"`) -> Recommended Actions & Filterable Pair List (`all | conflicts | friendships | neutral`).
   - **Pair Detail View (`selectedPairIds !== null`)**: Header Back button -> Both players' avatars/traits/chemistry score -> 4 Interactive Actions (`Talk to Player` w/ 3 tones, `Arrange Meeting` w/ 3 approaches, `Assign Pair Training`, `Leadership Intervention`) -> Pair Interaction Log history.
8. **Background and surface colors**: Edges colored by status (`#10b981` best-friends, `#14b8a6` close, `#38bdf8` good, `#737373` neutral, `#f59e0b` tense, `#f43f5e` conflict, `#e11d48` serious-conflict); SVG background `bg-neutral-50 dark:bg-neutral-950/60`.
9. **Width and height behavior**: Full `max-w-lg`; SVG `w-full h-auto`.
10. **Padding and margins**: Cards `p-3.5`/`p-4 space-y-3`.
11. **Typography**: Shirt numbers in SVG `font-mono-num text-[8px] font-bold`, player last names `7.2px`.
12. **Icons and images**: Inline SVG network graph, Lucide `HeartHandshake`, `Users`, `Crown`, `Dumbbell`, `MessageSquare`, `Handshake`, `Sparkles`, `AlertTriangle`, `ShieldAlert`, `CheckCircle2`, `History`, `ArrowLeft`, `Zap`.
13. **Buttons and interactive elements**: SVG nodes & lines (1-tap focus, 2-tap opens Pair Detail), Neutral edges checkbox, Team Building CTA, Dilemma choice buttons, Captain selector, Filter pills, Pair rows, Pair Detail action controls.
14. **Data displayed**: Squad harmony tier, XI pitch relationship boost, captaincy effect, social traits, active dilemma narrative, pairwise affinity (`0–100`) & recent interaction notes.
15. **User interactions**: Multi-step pair resolution capped at `MAX_PAIR_ACTIONS_PER_MATCHDAY` (`3`); team building limited once per matchday.
16. **Navigation destinations**: Toggles inline between Hub list/graph and Pair Detail view (`selectedPairIds`).
17. **Loading states**: None.
18. **Empty states**: Empty state message when filtered relationship list (`conflicts` / `friendships`) has 0 matches.
19. **Error states**: Inline feedback banner (`ok` / `err`) if quota exhausted or action invalid.
20. **Responsive behavior**: SVG scales cleanly via `viewBox="0 0 360 304"` across mobile widths.

---

## Screen 9: League Hub (Table, Fixtures, Cup/MLS Playoffs, Top Scorers)
**Screenshot Status**: `SCREENSHOT VERIFIED` (`12_league_table.png`, `13_league_fixtures.png`); Cup/Playoffs & Top Scorers sub-tabs `NOT CAPTURED (source-audited only)`
1. **Exact screen name**: League Hub (`Standings`, `Fixtures`, `Domestic Cup / MLS Playoffs`, `Top Scorers & Assists`)
2. **Source file path**: `src/components/LeagueHubView.tsx` (`L1–447`), `src/components/StandingsView.tsx` (`L1–292`), `src/components/FixturesView.tsx` (`L1–187`)
3. **Main component name**: `LeagueHubView` -> `StandingsView`, `FixturesView`, inline Cup/Scorers
4. **Parent component**: `App` (`activeTab === 'league'`)
5. **Navigation entry point**: Bottom nav `League`, or Dashboard rank/cup/intl links.
6. **Child components**: `ClubCrest`, `GoalScorerLine`, `PlayerProfileSheet` (in LeagueHubView `L58`).
7. **Layout structure**: Header block (`h2` dynamic title by subTab + season objective line) -> Horizontally scrollable 6-tab pill strip (`table | fixtures | cup | scorers | international | awards`) -> Active content card.
   - `StandingsView` (`full` mode): MLS splits into Eastern/Western Conference tables; other leagues render 10-row table with Rank bar colors (Champion amber/emerald, Continental slots, etc.) + Form (`W/D/L`) badges + Qualification Zone Legend.
   - `FixturesView`: Matchday `Prev/Next` chevron bar + 5 fixture rows showing crests, score, live/played tag, and expanded `GoalScorerLine` lists.
   - `cup`: Renders MLS Supporters Shield + MLS Cup Playoffs bracket (Semis/Finals/Cup Final) or Domestic 8-Team Cup (QF/SF/Final on MD 6/12/17) with `"Play"` CTA on user's playable tie.
   - `scorers`: Dual cards for Top Goal Scorers & Top Assists across the league.
8. **Background and surface colors**: User club row highlighted (`bg-orange-500/8 dark:bg-orange-500/12`); active subtab `bg-orange-500 text-white shadow-xs`.
9. **Width and height behavior**: Full `max-w-lg`; subtab buttons `min-h-[44px]`.
10. **Padding and margins**: `space-y-4`, tables `px-3 py-2.5`.
11. **Typography**: Tabular numbers `font-mono-num ltr-nums` for `P / W / D / L / GD / PTS` and fixture scores.
12. **Icons and images**: `ClubCrest size="xs"/"sm"`, Lucide `Trophy`, `Play`, `ChevronLeft`, `ChevronRight`.
13. **Buttons and interactive elements**: 6 horizontal sub-tabs, clickable club rows/names -> `TeamProfileView`, `Prev/Next` matchday switcher in `FixturesView`, Cup/Playoff `"Play Match"` CTAs.
14. **Data displayed**: Ranks, points, GD, recent 5-match form, conference divisions (MLS), cup stages & ET/PK winners, goal/assist leaderboards.
15. **User interactions**: Switch subtabs; step through matchdays `1–18`; tap any club to open `TeamProfileView`; tap Play to enter `LiveMatchView`.
16. **Navigation destinations**: `TeamProfileView`, `LiveMatchView`.
17. **Loading states**: `SubTabFallback` (`h-40 rounded-2xl animate-pulse`) during lazy load.
18. **Empty states**: Pre-qualification MLS Playoffs hint before MD18 (`cup.mlsQualNote`).
19. **Error states**: None.
20. **Responsive behavior**: 6-tab bar uses `overflow-x-auto no-scrollbar` (`text-[11px] sm:text-xs`); standings table uses compact columns to avoid horizontal page overflow at 390px.

---

## Screen 10: International Competitions Hub (+ Match Report Modal)
**Screenshot Status**: `SCREENSHOT VERIFIED` (`14_league_international.png`); Match Report Modal `NOT CAPTURED (source-audited only)`
1. **Exact screen name**: Continental / World Cups Hub & Match Report Modal
2. **Source file path**: `src/components/InternationalCompetitionsView.tsx` (`L1–1371`, Match Modal `L1095–1280`)
3. **Main component name**: `InternationalCompetitionsView`
4. **Parent component**: `LeagueHubView` (`subTab === 'international'`)
5. **Navigation entry point**: `League` -> `World Cups` tab, or Dashboard continental card.
6. **Child components**: `ClubCrest`, `GoalScorerLine`, inline **Match Report Modal**.
7. **Layout structure**: Region Switcher (`europe | asia | americas-africa`, 3 segments) -> Horizontal Competition Cards Selector (e.g. `UCL | UEL | UECL | USC` for Europe; `ACLE | ACL2` for Asia; `LIB | SUD | CAF | CCC` for Americas/Africa) -> User Next Continental Tie Highlight Card (`Play Live` / `Quick Sim` / `Prepare Squad`) -> Competition Hero Info Card (confederation, prize pool, record holder, qualification note) -> 4-tab view (`standings | fixtures | stats | history`).
8. **Background and surface colors**: Uses dynamic inline `accentColor` per competition (`#f97316`, `#ea580c`, `#10b981`, `#f59e0b`, `#fb923c`, `#d97706`) on crest icon containers and active pill accents.
9. **Width and height behavior**: Full `max-w-lg`; match report modal `max-h-[82dvh]`.
10. **Padding and margins**: Cards `p-3.5`/`p-4 space-y-3`.
11. **Typography**: Competition title `font-display text-lg font-bold`; tables `text-xs font-mono-num`.
12. **Icons and images**: `ClubCrest`, Lucide `Globe`, `Trophy`, `Crown`, `Award`, `Calendar`, `Play`, `FastForward`, `Scale`, `Shield`, `History`, `X`.
13. **Buttons and interactive elements**: 3 region pills, 10 competition pills, `Play` live / `FastForward` quick sim / `Prepare Squad`, 4 detail tabs, nested fixture filter (`all | upcoming | played`) & stats filter (`scorers | assists | players`), clickable clubs (`onSelectClub`), clickable played fixtures -> Match Report modal (backdrop/`X` dismiss, no `Escape`).
14. **Data displayed**: 10 continental competitions across 4 formats (`league-phase`, `group-stage`, `knockout-bracket`, `super-cup`), group standings, two-legged aggregate scores, bracket stage progress, prize payouts, past champions history.
15. **User interactions**: Browse regions/tournaments; launch live or quick-simmed continental match; inspect full match events/stats modal; drill into any club profile.
16. **Navigation destinations**: `LiveMatchView` (`kind: 'international'`), `TacticsView` (`Prepare Squad`), `TeamProfileView`.
17. **Loading states**: Handled by parent `Suspense`.
18. **Empty states**: Fallback notes when past history or knockout bracket stages have not started yet.
19. **Error states**: None.
20. **Responsive behavior**: Region/competition strips scroll horizontally with `no-scrollbar` to fit 10 tournaments cleanly on mobile.

---

## Screen 11: Global Awards & Player Rankings Hub
**Screenshot Status**: `SCREENSHOT VERIFIED` (`15_league_awards.png`)
1. **Exact screen name**: World Awards & Player Rankings (`AwardsHubView`)
2. **Source file path**: `src/components/AwardsHubView.tsx` (`L1–466`)
3. **Main component name**: `AwardsHubView`
4. **Parent component**: `LeagueHubView` (`subTab === 'awards'`)
5. **Navigation entry point**: `League` -> `Awards` tab, or `SeasonEndView` `"Awards"` button.
6. **Child components**: `NationalityBadge`, `PlayerProfileSheet` (via `onInspectPlayer` prop in `LeagueHubView`).
7. **Layout structure**: 3-tab sub-switcher (`awards | rankings | news`) ->
   - `awards`: Current/Previous Season Winners Grid (`Ballon d'Or`, `Golden Shoe`, `Golden Glove`, `Best Young Player`, `Best Playmaker`, Regional POTYs, Best Manager, Best XI) + expandable historical winners accordions (`ChevronDown`/`ChevronUp`).
   - `rankings`: Scope filter pills + top-ranked world players list (`OVR`, position, club, score/stats).
   - `news`: Chronological awards press dispatches.
8. **Background and surface colors**: Winner cards feature `amber-500`/`orange-500` trophy badges (`bg-amber-400/15`, `text-amber-600 dark:text-amber-400`).
9. **Width and height behavior**: Full `max-w-lg` list.
10. **Padding and margins**: Cards `p-3.5`/`p-4`, rows `px-3.5 py-2.5`.
11. **Typography**: Winner names `font-semibold text-sm`, award titles `font-display text-base font-bold`, rankings `font-mono-num`.
12. **Icons and images**: Lucide `Trophy`, `Crown`, `Medal`, `Award`, `Sparkles`, `Globe`, `Newspaper`, `ChevronDown`, `ChevronUp`.
13. **Buttons and interactive elements**: 3 segmented tabs, expandable award archive rows, clickable player rows (`onInspectPlayer`).
14. **Data displayed**: 16 seasonal individual/global awards, contenders before MD18, historical winners across seasons, multi-criteria player power rankings.
15. **User interactions**: Switch sub-tabs, expand past award seasons, tap any player to inspect `PlayerProfileSheet`.
16. **Navigation destinations**: Opens `PlayerProfileSheet`.
17. **Loading states**: Handled by parent `Suspense`.
18. **Empty states**: Shows ceremony countdown / live contender race prior to MD18 ceremony completion.
19. **Error states**: None.
20. **Responsive behavior**: Single-column dense cards fit `390px–512px` cleanly.

---

## Screen 12: Club / Team Profile Drill-Down
**Screenshot Status**: `SCREENSHOT VERIFIED` (`16_team_profile.png`)
1. **Exact screen name**: Team Profile View (`TeamProfileView`)
2. **Source file path**: `src/components/TeamProfileView.tsx` (`L1–1139`)
3. **Main component name**: `TeamProfileView`
4. **Parent component**: `LeagueHubView` (`selectedClubId !== null`, `L80-94`)
5. **Navigation entry point**: Tapping any club row in `StandingsView`, `FixturesView`, `InternationalCompetitionsView`, or an opponent in `TeamProfileView`.
6. **Child components**: `ClubCrest`, `NationalityBadge`, `PlayerAvatar`, `PlayerProfileSheet`, SVG Tactical Pitch (`L455`).
7. **Layout structure**: Back bar (`<- Back`) -> Club Hero Banner (Large crest `size="xl"`, club name, league, coach, rank/reputation/valuation badges) -> 4-tab switcher (`overview | squad | stats | club`) ->
   - `overview`: Summary metrics + Monochrome SVG Tactical Formation Pitch (`#111111`/`#171717` + `#f97316` center dot, inspectable XI nodes) + Recent Form.
   - `squad`: Complete position-grouped read-only squad rows (`SquadReadonlyRow`).
   - `stats`: Season W/D/L, GF/GA, top club scorers, upcoming/played club schedule (clickable opponent clubs).
   - `club`: Stadium, reputation tier, manager, financial tier, club rivalries & recent transfer history.
8. **Background and surface colors**: Dark/light standard cards; pitch stripes `#111111` / `#171717`; primary buttons `bg-orange-500`.
9. **Width and height behavior**: Full `max-w-lg`; pitch `aspect-[4/5]`.
10. **Padding and margins**: Cards `p-4`, rows `px-3.5 py-2.5`.
11. **Typography**: Club title `font-display text-xl font-bold`; numeric ratings `font-mono-num`.
12. **Icons and images**: `ClubCrest size="xl"`, monochrome SVG pitch (`viewBox="0 0 400 500"`), Lucide `ArrowLeft`, `Award`, `Shield`, `Trophy`, `Users`.
13. **Buttons and interactive elements**: Top Back button, 4 internal tabs, inspectable XI nodes & squad rows -> `PlayerProfileSheet`, clickable opponent club buttons -> recursive `TeamProfileView`.
14. **Data displayed**: Opponent tactical formation, full 21-22 player roster, club financials/reputation, head-to-head/schedule, rivalries.
15. **User interactions**: Explore any of the 80 clubs; tap player for profile sheet; tap opponent to recursively pivot profiles.
16. **Navigation destinations**: Back to previous League sub-tab; recursive `TeamProfileView`; `PlayerProfileSheet`.
17. **Loading states**: Handled by parent `Suspense`.
18. **Empty states**: Empty state labels if no transfers/honors recorded yet.
19. **Error states**: None.
20. **Responsive behavior**: Pitch forces `dir="ltr"`; `aspect-[4/5]` scales fluidly.

---

## Screen 13: Transfer Market Hub (Search, Deals, Lists, More + Filter & Bid Sheets)
**Screenshot Status**: `SCREENSHOT VERIFIED` (`17_transfers_hub.png`, `18_transfers_filter_or_search.png`); Deals / Lists / More sub-tabs & Bid Slide-Up Sheet `NOT CAPTURED (source-audited only)`
1. **Exact screen name**: Transfers Hub (`Search`, `Deals`, `Lists`, `More`), `TransferFilterSheet`, & Bid Slide-Up Sheet
2. **Source file path**: `src/components/TransfersView.tsx` (`L1–3270`), `src/components/TransferFilterSheet.tsx` (`L1–472`)
3. **Main component name**: `TransfersView` + `TransferFilterSheet` + `PlayerProfileSheet`
4. **Parent component**: `App` (`activeTab === 'transfers'`)
5. **Navigation entry point**: Bottom nav `Market` (`transfers`), Dashboard budget cell/alert card, or Inbox alert banner.
6. **Child components**: `PlayerAvatar`, `NationalityBadge`, `ClubCrest`, `StyledSelect`, `TransferFilterSheet`, `PlayerProfileSheet`, inline **Transfer/Loan Bid Slide-Up Sheet** (`L2970–3225`).
7. **Layout structure**:
   - Collapsible Top Bar (`headerCollapsed` on scroll down in Search): Budget Wallet chip + Squad Harmony meter + Next Market Update label + 4-tab bar (`search | deals | lists | more` w/ badge counters).
   - Optional **MLS Roster Compliance Banner** (Salary cap, DP slots, Intl slots).
   - Dismissible Action Feedback toast (`ok` emerald / `err` rose).
   - **Tab `search`**: Sticky Search Input + Filter Sheet button (`activeFilterCount` badge) + horizontal position chips (`ALL | GK | DEF | MID | FWD`) -> Utility strip (`Only Available` switch + Result count + Sort dropdown + Sort Asc/Desc toggle) -> Infinite-batched card list (`Show more X` CTA).
   - **Tab `deals`**: 3-segment switcher (`requests | incoming | outgoing`) + deal type filter (`all | permanent | loan`) + offer cards with inline Counter-Offer fee stepper (`±€500K`) & collapsible Negotiation History.
   - **Tab `lists`**: 2-segment switcher (`shortlist | transfer-list`), squad management with status `<select>`, asking-price `±€500K` stepper, interested clubs badges, MLS DP toggle, Loan Out / Instant Sell CTAs.
   - **Tab `more`**: 3-segment switcher (`loans | history | jobs`) for active loans (Recall/Extend/Buy Option) + loan history + transfer log + world transfer news + incoming Manager Job Offers (Accept/Negotiate salary & years/Reject).
   - **`TransferFilterSheet`**: Bottom sheet (`max-h-[86dvh]`) with 10 dropdown filters + sticky Reset / Show X Players footer.
   - **Bid Slide-Up Sheet (`requestTarget`)**: Permanent vs Loan switch, Fee (`±10%`), Wage (`±€5K`), Contract (`1Y–5Y`) / Loan (`1S–2S`), Exchange player `<select>`, MLS DP checkbox, Buy Option checkbox, primary Submit button.
8. **Background and surface colors**: White / `dark:bg-neutral-900` cards; `not-for-sale` / `on-loan` cards render dimmed (`opacity-75 bg-neutral-50/60 dark:bg-neutral-900/50`); primary orange `#f97316` CTAs; sky badges for loans.
9. **Width and height behavior**: Full `max-w-lg`; Search sticky header stays `<15%` height (`top-13 z-20`); sheets `max-h-[86dvh]`.
10. **Padding and margins**: Cards `px-3.5 py-3` or `p-3.5`/`p-4`.
11. **Typography**: Player names `font-semibold text-[15px]` (`dir="auto"`); values & fees `font-mono-num ltr-nums`.
12. **Icons and images**: `PlayerAvatar`, `NationalityBadge`, `ClubCrest`, Lucide `Wallet`, `Search`, `SlidersHorizontal`, `Bookmark`, `Lock`, `UserPlus`, `UserMinus`, `Handshake`, `History`, `Newspaper`, `Briefcase`, `AlertCircle`, `RotateCcw`, `Sparkles`, `ArrowUpNarrowWide`, `ArrowDownWideNarrow`, `ChevronUp`, `ChevronDown`, `Check`, `X`.
13. **Buttons and interactive elements**: Search input + clear, Filter Sheet toggle, 5 position chips, Only Available switch, Sort select + direction button, Bookmark button, Request / Request Loan / Instant Sign buttons, Counter steppers, Offer Accept/Reject/Counter/Withdraw buttons, Bid & Filter Sheet controls.
14. **Data displayed**: Global 8-league + abroad/free player pool, club asking/loan/buy-option fees, contract/wage/availability/harmony, negotiation round history, active loan telemetry, MLS cap compliance, competing club job offers.
15. **User interactions**: Deferred query + `startTransition` shows 4-row `animate-pulse` skeleton while filtering; cards clickable for `PlayerProfileSheet`; scroll listener auto-collapses header in `search`; Bid Sheet & `TransferFilterSheet` both support `Escape`.
16. **Navigation destinations**: Opens `PlayerProfileSheet` (its `"View Talks"` button auto-switches to `deals/outgoing`), `TransferFilterSheet`, and Bid Slide-Up Sheet; accepting a manager job switches the active managed club.
17. **Loading states**: 4 pulse skeleton rows while `isPendingTransition || query !== deferredQuery`.
18. **Empty states**: Every sub-tab (`search` with `"Reset Filters"` button, `requests`, `incoming`, `outgoing`, `shortlist`, `loans`, `loanHistory`, `history`, `news`, `jobs`) has dedicated centered empty text.
19. **Error states**: Dismissible rose feedback banner when budget insufficient, squad min (16 players) reached, MLS cap/DP violated, or bid rejected.
20. **Responsive behavior**: Sticky search bar snaps beneath `h-13` header (`top-13`); dense badge rows wrap cleanly at `390px`.

---

## Screen 14: Club Hub & All 10 Inline Club Sections
**Screenshot Status**: `SCREENSHOT VERIFIED` (`19_club_hub.png`, `20_club_finances.png`, `30_club_stadium.png`, `31_club_manager.png`); Inline Sections `sponsors`, `events`, `growth`, `fans`, `academy`, `hall-of-fame`, `history` `NOT CAPTURED (source-audited only)`
1. **Exact screen name**: Club Hub & 10 Sub-Screens (`Manager`, `Finances`, `Stadium & Tickets`, `Sponsors`, `Events & Merch`, `Growth & Facilities`, `Fans & Rivalries`, `Youth Academy`, `Hall of Fame`, `Club History & Legacy`)
2. **Source file path**: `src/components/ClubView.tsx` (`L1–1123`), `ManagerProfileView.tsx` (`L1–604`), `FinancesView.tsx` (`L1–149`), `ClubSponsorsView.tsx` (`L1–367`), `ClubGrowthView.tsx` (`L1–180`), `FansRivalriesView.tsx` (`L1–281`), `YouthAcademyView.tsx` (`L1–316`), `ClubHallOfFameView.tsx` (`L1–346`), `ClubHistoryLegacyView.tsx` (`L1–279`)
3. **Main component name**: `ClubView` (renders `hub` grid or selected lazy/inline `section`)
4. **Parent component**: `App` (`activeTab === 'club'`)
5. **Navigation entry point**: Bottom nav `Club` tab, or back buttons from `StockMarketView`, `ClubOwnerView`, `NationalTeamView`.
6. **Child components**: `ClubCrest`, plus 8 lazy-loaded section views & 2 inline sections (`stadium`, `events`).
7. **Layout structure**:
   - **Hub View (`section === 'hub'`)**: Club Hero Banner (`ClubCrest size="lg"`, name, league, board objective, Budget/Harmony/Valuation strip) -> **Special Full-Route Feature Cards** (`Club Stock Market`, `Club Owner Hub` [if majority shares owned or pending takeover], `National Team Career`) -> Grouped Hub Menu Lists (Management & People / Stadium & Commercial / Legacy & Future) with chevron rows showing live metric subtitles.
   - **Section Wrapper (`section !== 'hub'`)**: Top Back Bar (`<- Club Hub` + section title in `font-display`) -> Optional feedback banner -> Selected section body:
     - `manager` (`ManagerProfileView`): Editable name/DOB/nationality/6 avatars, Board Security bar, current contract extension, club job offers, manager trophy cabinet & career club timeline.
     - `finances` (`FinancesView`): Balance/Weekly Wages/Net Revenue summary + Filter (`all | income | expense`) ledger table.
     - `stadium` (`ClubView` inline): Level 1–5 capacity bar, next home match projected ticket demand & revenue, Stadium Upgrade button, and 4 Ticket Price Tier cards (`budget | standard | premium | vip`).
     - `sponsors` (`ClubSponsorsView`): Active Sponsor Contract card (with brand monogram color badge & target tracker) + Contract Duration selector (`1Y | 2Y | 3Y`) + 12 Sponsor Brand catalog cards (with Min OVR unlock lock state & payout preview).
     - `events` (`ClubView` inline): Merchandising & Hospitality Level 1–5 upgrade cards + 4 Hostable Stadium Events cards (one-time payouts vs hosting cost).
     - `growth` (`ClubGrowthView`): Club Valuation breakdown, Reputation tier breakdown, Training Facility Level 1–5 upgrade card.
     - `fans` (`FansRivalriesView`): Fan Sentiment & Protest status (`<28%` protest warning), attendance multiplier, Club Rivalries H2H win/draw/loss records & current streaks.
     - `academy` (`YouthAcademyView`): Facility & Coach Level 1–5 upgrades, 5 Scouting Regions selector, U18 Youth Prospects list with `Promote to Senior Squad` CTA.
     - `hall-of-fame` (`ClubHallOfFameView`): Inducted Legends list + Eligible Candidates for induction + Retired Shirt Numbers list & `Retire Shirt #` trigger.
     - `history` (`ClubHistoryLegacyView`): Trophy cabinet summary, Longest unbeaten/win streaks, Season-by-season historical table, All-time Club Leaders (`goals | assists | appearances` 3-tab switcher).
8. **Background and surface colors**: Hub rows `bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800`; Sponsor brands use custom hex backgrounds (`#111827` .. `#B48828`); Manager avatars use `MANAGER_AVATARS` dark circles + orange/amber accents.
9. **Width and height behavior**: Full `max-w-lg`; back row `min-h-[44px]`.
10. **Padding and margins**: Cards `p-4`, hub list items `px-4 py-3.5`.
11. **Typography**: Hub titles `font-display text-xl font-bold`, section metrics `font-mono-num ltr-nums`.
12. **Icons and images**: `ClubCrest`, Lucide `Briefcase`, `Wallet`, `Building`, `Ticket`, `Calendar`, `TrendingUp`, `BarChart3`, `Heart`, `GraduationCap`, `Award`, `Crown`, `Flag`, `Users`, `ChevronRight`, `ArrowLeft`, `X`, plus section-specific icons (`Shirt`, `Lock`, `ShoppingBag`, `Target`, `BookOpen`, `Swords`, `ShieldCheck`, `Dumbbell`, `Edit3`, `User`, `Star`, `Sparkles`).
13. **Buttons and interactive elements**: Hub section navigation rows, 3 full-route buttons (`stock-market`, `owner-hub`, `national-team`), interactive upgrade/negotiate/hire/induct/scout/promote buttons inside each section.
14. **Data displayed**: Comprehensive club ops, manager biography, financial ledger, stadium forecast, sponsor tiers, academy pipeline, fan sentiment, rivalries, legends, legacy records.
15. **User interactions**: Clicking any hub row switches `section` state and scrolls to top; clicking back returns to `'hub'`.
16. **Navigation destinations**: Inline section switching; `StockMarketView`, `ClubOwnerView`, `NationalTeamView`.
17. **Loading states**: `ClubSectionFallback` (`h-44 rounded-2xl animate-pulse`) while lazy-loading sections.
18. **Empty states**: Present on Hall of Fame, Financial Ledger filtered empty lists, Youth Prospects, Manager Job Offers, Club History Year 1.
19. **Error states**: Inline dismissible feedback banner at top of `ClubView` when budget/lock prevents upgrade or action.
20. **Responsive behavior**: 2-col metric grids and full-width touch rows (`min-h-[44px]`).

---

## Screen 15: Club Stock Market (+ Trade & Takeover Modal)
**Screenshot Status**: `SCREENSHOT VERIFIED` (`21_stock_market.png`); Equity & Takeover Modal `NOT CAPTURED (source-audited only)`
1. **Exact screen name**: Club Stock Market & Ownership Trading
2. **Source file path**: `src/components/StockMarketView.tsx` (`L1–860`; Trade/Takeover Modal `L515–859`)
3. **Main component name**: `StockMarketView`
4. **Parent component**: `App` (`activeTab === 'stock-market'`)
5. **Navigation entry point**: `Club` Hub `"Stock Market"` card, or `ClubOwnerView` `"Open Stock Market"` CTA.
6. **Child components**: `ClubCrest`, SVG Price Sparkline (`L180–189`), inline **Equity Trade & Takeover Modal**.
7. **Layout structure**: Top Back Bar (`<-` + Title + Owner Hub quick jump button if owning ≥1 club) -> Manager Personal Portfolio Banner (Personal Liquid Cash, Portfolio Value, Weekly Salary & Dividends, Majority Clubs owned) -> 4-tab switcher (`all | holdings | takeovers | ledger`) -> Search & League Filter -> Club Stock Cards (Club crest, share price + % change badge, owned %, public float %, `"Trade / Bid"` action).
8. **Background and surface colors**: Sparklines `#10b981` (rising) / `#f43f5e` (falling); Trade Modal scrim `bg-black/65 backdrop-blur-xs`.
9. **Width and height behavior**: Full `max-w-lg`; modal `max-h-[88dvh]`.
10. **Padding and margins**: Cards `p-3.5`/`p-4`, modal `p-4`.
11. **Typography**: Share prices & percentages `font-mono-num ltr-nums`.
12. **Icons and images**: `ClubCrest`, SVG `<polyline>` sparkline, Lucide `ArrowLeft`, `ArrowUpRight`, `Building2`, `Coins`, `Handshake`, `Search`, `ShieldCheck`, `TrendingDown`, `TrendingUp`, `X`.
13. **Buttons and interactive elements**: Back button, Owner Hub shortcut, 4 segmented tabs, search input, league `<select>`, club rows opening Trade Modal (`1%`–`25%` share percentage selector, `Buy Shares`, `Sell Shares`, `Initiate Takeover` -> 4-round bid controls -> `Confirm Takeover`).
14. **Data displayed**: Real-time share valuation of all 80 clubs, user's personal salary wallet & equity holdings, dividend payouts, active takeover negotiations, ledger history.
15. **User interactions**: Buy/sell fractional club equity using personal manager salary; negotiate majority takeover (`>= 51%`); modal closes via backdrop/`X` (**no `Escape` key handler**).
16. **Navigation destinations**: `ClubView` (Back), `ClubOwnerView` (on Confirm Takeover or shortcut button).
17. **Loading states**: Handled by parent `Suspense`.
18. **Empty states**: Dedicated empty text for 0 holdings, 0 active takeovers, or 0 ledger entries.
19. **Error states**: Inline feedback if personal cash insufficient or takeover bid rejected.
20. **Responsive behavior**: **390px Runtime Observation**: In `21_stock_market.png`, `grid-cols-4` tab labels (`My Stakes (0)`, `Takeovers (0)`) truncate visibly due to tight horizontal width (`StockMarketView.tsx:302-324`).

---

## Screen 16: Club Owner Hub (Boardroom)
**Screenshot Status**: `NOT CAPTURED (source-audited only)`
1. **Exact screen name**: Club Owner Hub (`ClubOwnerView`)
2. **Source file path**: `src/components/ClubOwnerView.tsx` (`L1–579`)
3. **Main component name**: `ClubOwnerView`
4. **Parent component**: `App` (`activeTab === 'owner-hub'`)
5. **Navigation entry point**: `Club` Hub `"Owner Hub"` card, `Dashboard` Owner card, or `StockMarketView`.
6. **Child components**: `ClubCrest`, `StyledSelect`.
7. **Layout structure**: Top Back Bar -> Multi-Owned Club Selector (if user owns >1 club) -> Club Valuation, Debt & Fan Happiness Overview -> Coaching Control (Appoint AI Head Coach / Toggle Owner-Coach Role / Dismiss Coach) -> Boardroom Directors (3 director slots: Sporting, Finance, Commercial — Hire/Dismiss) -> Strategic Direction (`Directions` selector) & Budget Controls -> Debt Repayment, Personal Capital Injection, Level 1–5 Infrastructure Investment, and Pending Sponsor Approval actions.
8. **Background and surface colors**: Dark/light neutral cards with amber/crown (`Crown`) owner badges and violet director accents.
9. **Width and height behavior**: Full `max-w-lg` scroll column.
10. **Padding and margins**: Cards `p-4 space-y-3`.
11. **Typography**: Titles `font-display text-lg font-bold`; financial figures `font-mono-num ltr-nums`.
12. **Icons and images**: `ClubCrest`, Lucide `ArrowLeft`, `Building2`, `Coins`, `Crown`, `Handshake`, `Sliders`, `UserCheck`, `UserMinus`, `Users`, `Wrench`, `X`.
13. **Buttons and interactive elements**: Back button, `"Open Stock Market"` button, Owned Club pills, Coach hire/dismiss/self-manage buttons, Director hire/dismiss buttons, Strategy pills, Capital/Debt/Infra amount steppers & submit CTAs.
14. **Data displayed**: Majority equity %, appointed coach rating & style, hired directors' bonuses, club debt, facility levels, pending sponsor offers.
15. **User interactions**: Manage boardroom finances and staffing across owned clubs using personal and club capital.
16. **Navigation destinations**: `ClubView` (Back), `StockMarketView`.
17. **Loading states**: Handled by parent `Suspense`.
18. **Empty states**: Dedicated prompt + `"Go to Stock Market"` CTA if user owns `0` majority clubs.
19. **Error states**: Inline feedback if personal cash insufficient for capital injection or hiring.
20. **Responsive behavior**: Responsive single-column `max-w-lg` card layout.

---

## Screen 17: National Team Career & Call-Ups
**Screenshot Status**: `SCREENSHOT VERIFIED` (`22_national_team.png`)
1. **Exact screen name**: National Team Management (`NationalTeamView`)
2. **Source file path**: `src/components/NationalTeamView.tsx` (`L1–844`)
3. **Main component name**: `NationalTeamView`
4. **Parent component**: `App` (`activeTab === 'national-team'`)
5. **Navigation entry point**: `Club` Hub `"National Team"` card or Dashboard NT alert card.
6. **Child components**: `NationalityBadge`, `PlayerProfileSheet`, `StyledSelect`.
7. **Layout structure**: Top Back Bar (`<-` + Title) ->
   - **State A (Unemployed Lobby)**: Incoming Federation Job Offers list (`Federation crest/flag`, Rank, Prestige, Salary, `Accept` / `Negotiate` / `Reject`).
   - **State B (Active National Manager)**: Nation Hero Banner (Flag, FIFA Ranking, Morale, Next Tournament stage + `Resign` button) -> 4-tab bar (`matches | squad | tactics | history`):
     - `matches`: Upcoming/Recent international fixtures (`Play Live` CTA), Friendly Scheduler, Training Camp trigger.
     - `squad`: Active 18–26 player Call-Up Roster (swap slots, remove player) + Searchable National Pool to Call Up eligible dual/native players.
     - `tactics`: National Formation & 7 Tactical Styles selector.
     - `history`: Past caps, honors & tournament records.
8. **Background and surface colors**: Emerald & sky federation accents (`bg-emerald-600`, `text-sky-600`), orange active tabs.
9. **Width and height behavior**: Full `max-w-lg`.
10. **Padding and margins**: Cards `p-3.5`/`p-4 space-y-3`.
11. **Typography**: Nation title `font-display text-xl font-bold`; caps/ranks `font-mono-num`.
12. **Icons and images**: `NationalityBadge`, Lucide `ArrowLeft`, `Calendar`, `Flag`, `Flame`, `Play`, `Search`, `Shield`, `Sliders`, `Trophy`, `UserMinus`, `UserPlus`, `X`.
13. **Buttons and interactive elements**: Federation offer Accept/Negotiate/Reject, Resign button, 4 internal tabs, Play Friendly / Run Training Camp / Play Live NT Match, Call-Up / Remove / Swap squad controls, searchable pool input, player rows -> `PlayerProfileSheet`.
14. **Data displayed**: 36 playable nations, federation job offers, active international tournament schedule, national pool players across global clubs.
15. **User interactions**: Negotiate NT contract, call up/swap players, play international matches in `LiveMatchView`, inspect players in `PlayerProfileSheet`.
16. **Navigation destinations**: `LiveMatchView` (`kind: 'national-team'`), `ClubView` (Back), `PlayerProfileSheet`.
17. **Loading states**: Handled by parent `Suspense`.
18. **Empty states**: Empty message in Lobby when manager reputation has not attracted federation offers yet.
19. **Error states**: Inline error banner if camp already run or squad size bounds (`18–26`) reached.
20. **Responsive behavior**: 4-tab strip and 2-col squad grids adapt cleanly inside `390px–512px`.

---

## Screen 18: Live Match Console (+ Pre-Match, Goal Toast, Subs Modal, Alerts Modal, Full-Time)
**Screenshot Status**: `SCREENSHOT VERIFIED` (`26_live_match.png`, `27_live_match_subs.png`, `28_live_match_fulltime.png`); Pre-Match Screen & Alerts Modal `NOT CAPTURED (source-audited only)`
1. **Exact screen name**: Live Matchday Console (`LiveMatchView`)
2. **Source file path**: `src/components/LiveMatchView.tsx` (`L1–1690`)
3. **Main component name**: `LiveMatchView`, `CommentaryRow`, `StatRow`
4. **Parent component**: `App` (`inLiveMatch === true`)
5. **Navigation entry point**: Play Match / Kick Off CTAs in `DashboardView`, `LeagueHubView`, `InternationalCompetitionsView`, `NationalTeamView`, or `SeasonEndView`.
6. **Child components**: `ClubCrest`, `GoalScorerLine`, Floating Goal Toast (`L615–651`), Pre-Match Presentation (`L653–790`), Manual Subs Modal (`L1386–1483`), Sideline Alerts Modal (`L1486–1523`), Fixed Control Bar (`L1526–1588`).
7. **Layout structure**:
   - **Pre-Match Screen** (only for Cups/Intl/Playoffs/NT before kickoff): Competition banner, Club crests + Lineup comparison + Referee info + Kick Off CTA.
   - **Live Console (`pb-24 space-y-4 overflow-anchor-none`)**:
     1. Scorebug Hero Card (`rounded-2xl p-4`): Home Crest/Name vs Center Clock/Big Score (`animate-score-pop` on goal)/ET/Penalties/Progress Bar vs Away Crest/Name -> Substitutions & Auto-Sub Bar (`min-h-[38px]`) -> Reserved Scorers Box (`h-[72px] overflow-y-auto dir="ltr"`) -> Dynamic Stadium Atmosphere Box (`h-10` status + GPU noise bar).
     2. Fixed-Height Sideline Alerts Bar (`h-[48px]`) -> clicking count opens **Sideline Alerts Modal**.
     3. Live Tactical Control Panel (`6` tactic buttons + AI reaction line).
     4. Match Statistics Card (`4` `StatRow` bars: Possession, Total Shots, Shots On Target, Expected Goals).
     5. Minute-by-Minute Commentary Feed (`h-[280px] overflow-y-auto overflow-anchor-none perf-scroll`, newest first).
     6. Full-Time Additions (`match.finished === true`): Referee Report Card (Checks/Overturns/Cards) + `"Finish Matchday"` full-width CTA (`h-12`).
   - **Fixed Bottom Control Bar (`z-30`)**: `Pause/Resume` | `Speed Toggle (1.00x / 2.00x / 4.00x)` | `Skip to FT` (replaced by `Continue` button at FT).
8. **Background and surface colors**: Dark/light cards; Goal toast `bg-neutral-950/95 border-orange-500/50 text-white`; Atmosphere bar amber (`boo`), neutral (`shock`), orange (normal); Stat bars `bg-orange-500` vs `bg-neutral-500 dark:bg-neutral-400`.
9. **Width and height behavior**: Full `max-w-lg`; fixed heights on Scorers (`72px`), Alerts (`48px`), Commentary (`280px`) prevent CLS jumps.
10. **Padding and margins**: Page `pb-24`, cards `p-3.5`/`p-4`, control bar `px-3.5 py-2.5`.
11. **Typography**: Live score `font-display text-4xl font-extrabold tabular-nums`; clock `font-mono-num ltr-nums`.
12. **Icons and images**: `ClubCrest size="md"/"sm"`, `GoalScorerLine`, Lucide `Flame`, `Shield`, `Scale`, `Zap`, `Crosshair`, `Compass`, `Pause`, `Play`, `SkipForward`, `ArrowLeftRight`, `Users`, `AlertCircle`, `CheckCircle2`, `Trophy`, `X`.
13. **Buttons and interactive elements**: 6 Live Tactics buttons, `Make Sub` -> 2-step Subs modal, `Auto-Sub Minor Inj.: ON/OFF`, Alerts modal trigger, Speed toggle, Pause/Play, Skip, Finish Matchday.
14. **Data displayed**: Real-time minute, score, aggregate score (2-leg ties), penalty shootout, crowd mood & noise %, tactical shouts & AI reactions, 4 match stats, max 32/48/64 recent commentary rows, referee fairness report.
15. **User interactions**: Toggle pause/speed/skip; change live tactics mid-match; make up to 5 manual 2-step subs; toggle auto-sub minor injuries. Subs/Alerts modals close via backdrop/`X` (**no `Escape` key handler**).
16. **Navigation destinations**: Exits via `onFinishMatchday` -> `DashboardView` or `SeasonEndView`.
17. **Loading states**: Synchronous state machine ticks.
18. **Empty states**: `"No goals yet"` centered inside `h-[72px]` box before first goal; `"Quiet sideline"` in `h-[48px]` bar before alerts.
19. **Error states**: None.
20. **Responsive behavior**: **390px Runtime Observation**: In `26_live_match.png` and `28_live_match_fulltime.png`, the Substitutions bar (`LiveMatchView.tsx:908-945`) packs 3 `whitespace-nowrap` items into one `flex` row without `flex-wrap`, causing mild horizontal crowding/overlap on `390px` screens. Pitch/scorebug/stat bars force `dir="ltr"`.

---

## Screen 19: Season End Summary & Board Verdict
**Screenshot Status**: `NOT CAPTURED (source-audited only)`
1. **Exact screen name**: Season End Review & Progression (`SeasonEndView`)
2. **Source file path**: `src/components/SeasonEndView.tsx` (`L1–395`)
3. **Main component name**: `SeasonEndView`
4. **Parent component**: `App` (`showSeasonEnd && career.seasonComplete`, `L1560-1567`)
5. **Navigation entry point**: Automatically shown after finishing Matchday 18 domestic league match, or via Dashboard banner.
6. **Child components**: `ClubCrest`.
7. **Layout structure**: Hero Club Summary & League Finish Banner -> Board Verdict Card (`MET` / `OVERACHIEVED` / `FAILED` / `SACKED` notice badge + prize money payout) -> Pending International Final Alert Banner (if an unplayed continental final awaits before starting next season) -> Champion, Continental Qualifiers, Domestic Cup Winner & Top Scorer Highlights -> Season Individual Award Winners Preview -> Action Footer (`Open Awards`, `Back to League Table`, `Start Season X+1` primary orange CTA).
8. **Background and surface colors**: Positive board verdicts `emerald-500/15`, warning/failed `amber-500/15`, sacked notice `rose-500/15`; Start Next Season CTA `bg-orange-500 text-white`.
9. **Width and height behavior**: Full `max-w-lg`; CTA `h-12`.
10. **Padding and margins**: Cards `p-4`, vertical stack `space-y-4`.
11. **Typography**: Hero finish rank `text-2xl sm:text-3xl font-display font-bold`; numbers `font-mono-num ltr-nums`.
12. **Icons and images**: `ClubCrest size="lg"`, Lucide `Trophy`, `Crown`, `Award`, `Briefcase`, `Clock`, `Globe`, `ShieldAlert`, `ArrowRight`.
13. **Buttons and interactive elements**: `"Start Next Season"`, `"Open Awards Hub"`, `"View Final Standings"`, optional `"Play Pending Intl Match"`.
14. **Data displayed**: Final position, W/D/L record, points, board target vs result, prize payout, league champion & runners-up, seasonal MVP/Top Scorer, continental qualification status.
15. **User interactions**: Review season outcome, optionally play remaining continental final or open awards, or advance to Season `N+1`.
16. **Navigation destinations**: `DashboardView` (on Next Season), `LeagueHubView` (`table` or `awards`), `LiveMatchView` (pending international tie).
17. **Loading states**: Synchronous season rollover.
18. **Empty states**: Hidden optional banners (no pending intl match / no club trophy).
19. **Error states**: **Runtime/Logic Note**: Board `'SACKED'` verdict displays final warning copy and reduced prize money (`SeasonEndView`), rather than forcibly terminating career.
20. **Responsive behavior**: Responsive single-column `max-w-lg` card flow.
