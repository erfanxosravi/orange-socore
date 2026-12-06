# Component Library — Orange Socor- OS

Catalog of every reusable UI component, primitive, helper renderer, and shared container pattern extracted directly from `src/components/`.

---

## 1. Identity & Micro-Visuals

### 1.1 `ClubCrest` (`src/components/ClubCrest.tsx:10-63`, `React.memo`)
- **Type**: Procedural inline SVG crest shield (`viewBox="0 0 40 44"`).
- **Props**: `{ shortName: string; primaryColor: string; secondaryColor: string; size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' }` (default `'md'`).
- **Dimensions**: `'xs': w-5 h-5 (20px)`, `'sm': w-7 h-7 (28px)`, `'md': w-9 h-9 (36px)`, `'lg': w-12 h-12 (48px)`, `'xl': w-16 h-16 (64px)`.
- **Anatomy**:
  - Shield `<path d="M20 2 L36 7 V21 C36 31.5 28.5 38.8 20 42 C11.5 38.8 4 31.5 4 21 V7 Z">` filled `primaryColor`, stroked `secondaryColor` (`strokeWidth="2.4"`).
  - Right-half gloss `<path>` with `fill={secondaryColor} fillOpacity="0.16"`.
  - Center dark banner `<rect x="6" y="15.5" width="28" height="12" rx="2" fill="#0F172A" fillOpacity="0.72" />`.
  - Abbreviation `<text x="20" y="24.5" textAnchor="middle" fill="#FFFFFF" fontWeight="800" fontFamily="Barlow Condensed, sans-serif" letterSpacing="0.5">` (`fontSize`: `10` if length ≥4, `11.5` if 3, `13` otherwise).
- **Reuse**: `App.tsx`, `CareerSetup`, `DashboardView`, `StandingsView`, `FixturesView`, `TeamProfileView`, `InternationalCompetitionsView`, `StockMarketView`, `ClubOwnerView`, `LiveMatchView`, `SeasonEndView`, `ClubView`, `ClubHistoryLegacyView`, `TransfersView`.

### 1.2 `NationalityBadge` & `MiniFlagSvg` (`src/components/NationalityBadge.tsx:15-140`, `React.memo`)
- **Type**: Procedural inline flag SVG (`viewBox="0 0 24 16"`) + localized nation code or full name pill.
- **Props (`NationalityBadge`)**: `{ nationality: string; secondaryNationality?: string; representedNation?: string; showName?: boolean; showDual?: boolean; compact?: boolean; className?: string }`.
- **Dimensions & Borders**: `w-4 h-3` default (`w-3.5 h-2.5` when `compact=true`), `rounded-[2px] border border-black/15 dark:border-white/15 shrink-0 perf-svg`.
- **Custom SVG Designs**: `ENG` (St. George Cross), `SCO` (Saltire), `JPN` (crimson disc), `SUI` (Swiss Cross), vertical 3-stripe flags (`FRA`, `ITA`, `BEL`, `IRL`, `NGA`, `CIV`, `SEN`, `ROU`, `CMR`, `POR`, `MEX`, `CAN`, `PER`), horizontal 3-band fallback from `getCountryInfo(code).colors`.
- **Typography**: `font-semibold` `text-[11px]` (`text-[10px]` compact) in `text-neutral-600 dark:text-neutral-300`. Dual heritage appends `/` + `w-3 h-2` flag in `text-neutral-400 dark:text-neutral-500`.

### 1.3 `PlayerAvatar` (`src/components/playerUi.tsx:58-96`)
- **Type**: Club-tinted avatar card with bust silhouette SVG + uppercase initials.
- **Props**: `{ name: string; primaryColor?: string; secondaryColor?: string; size?: 'sm' | 'md' | 'lg' }`. Defaults: `#404040` / `#e5e5e5` / `'md'`.
- **Dimensions & Radius**: `'sm': w-9 h-9 text-[11px] rounded-xl`, `'md': w-11 h-11 text-xs rounded-xl`, `'lg': w-12 h-12 text-sm rounded-2xl`.
- **Background & SVG**: Linear gradient `${primaryColor}22` to `${primaryColor}45` (145deg), `border border-neutral-200 dark:border-neutral-700/80`. SVG (`viewBox="0 0 40 40"`) at `opacity-25` with `<circle cx="20" cy="14" r="6.5">` + shoulder `<path>`. Centered `font-display font-bold` initials (`getPlayerInitials`).

### 1.4 Rating Color Helpers (`src/components/playerUi.tsx:11-42`)
- **`getOvrBadgeClass(rating)`**: Used on compact rectangular score pills (`rounded border font-mono-num`).
  - `>= 90`: `bg-amber-400/20 text-amber-800 border-amber-500/45 dark:bg-amber-400/20 dark:text-amber-300 dark:border-amber-400/40`
  - `80-89`: `bg-emerald-500/15 text-emerald-800 border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-400/40`
  - `70-79`: `bg-yellow-400/20 text-yellow-800 border-yellow-500/45 dark:bg-yellow-400/18 dark:text-yellow-300 dark:border-yellow-400/35`
  - `< 70`: `bg-neutral-100 text-neutral-700 border-neutral-300 dark:bg-neutral-800 dark:text-neutral-300 dark:border-neutral-700`
- **`getOvrCircleClass(rating)`**: High-contrast solid discs for pitch nodes, bench tokens, and `UnavailableSquadSheet` avatars.
  - `>= 90`: `bg-amber-400 text-neutral-950 border-amber-200 dark:border-amber-300`
  - `80-89`: `bg-emerald-500 text-white border-emerald-200 dark:border-emerald-300`
  - `70-79`: `bg-yellow-400 text-neutral-950 border-yellow-200 dark:border-yellow-300`
  - `< 70`: `bg-neutral-500 text-white border-neutral-300 dark:bg-neutral-600 dark:border-neutral-400`

### 1.5 `GoalScorerLine` (`src/components/playerUi.tsx:143-171`)
- **Props**: `{ minute: number; scorerName: string; assistName?: string | null; lang?: 'en' | 'fa'; size?: 'xs' | 'sm'; className?: string }`.
- **Visual**: Inline flex row (`flex-wrap gap-x-1 leading-snug`) showing `⚽` + orange monospace minute (`text-orange-600 dark:text-orange-400 font-mono-num ltr-nums`) + bold scorer name (`text-neutral-800 dark:text-neutral-100`) + optional muted assist note (`({assist/پاس گل}: name)` in `text-neutral-400 dark:text-neutral-500`). Used in `LiveMatchView` (scorers box & goal toast), `LeagueHubView` fixtures, and `SeasonEndView`.

---

## 2. Inputs, Controls & Navigation Primitives

### 2.1 `StyledSelect` (`src/components/playerUi.tsx:102-120`)
- **Appearance**: Native `<select>` with `appearance-none`, wrapped in `<div className="relative">`, overlaid with `ChevronDown` (`w-4 h-4 text-neutral-400 absolute end-2.5 top-1/2 -translate-y-1/2`).
- **Styling**: `w-full h-10 ps-3 pe-8 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-medium text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500/60 focus:border-orange-500 cursor-pointer`.
- **Reuse**: `CareerSetup`, `TacticsView`, `TransferFilterSheet`, `TransfersView`, `RelationshipsHub`, `NationalTeamView`, `StockMarketView`, `ClubView`.

### 2.2 `AudioSettingsPanel` (`src/components/AudioSettingsPanel.tsx:60-207`)
- **Props**: `{ settings: AudioSettings; onChange: (next: AudioSettings) => void; onTestSound?: () => void; compact?: boolean }`.
- **Layout**:
  - Top card (`rounded-2xl border p-3.5 space-y-3`): Status icon box (`w-9 h-9 rounded-xl`), active channel summary, Master Mute pill toggle (`min-h-[44px] px-3.5 rounded-xl bg-rose-600` if muted else `bg-orange-500`), plus `Test Sound` (`Play` icon) and `Reset` (`RotateCcw` icon) `min-h-[44px]` buttons.
  - Channel sliders card (`rounded-2xl border divide-y overflow-hidden`): Renders **4** channels from `CHANNELS` array (`crowd`, `referee`, `players`, `sfx` — note inline comment at line 153 states `"6 Independent Audio Channel Sliders"` though code renders 4). Each row displays icon, label, optional hint (`!compact`), right value readout (`muted ? '0%' : '{val}%'` in `text-orange-600 dark:text-orange-400 font-mono-num ltr-nums`), and an `<input type="range" min={0} max={100} step={1} dir="ltr" className="w-full h-2 accent-orange-500 bg-neutral-200 dark:bg-neutral-800" />` wrapped in `min-h-[32px]`.

### 2.3 Shared Segmented Tab Bar Pattern
- **Container**: `grid` or `flex overflow-x-auto no-scrollbar gap-1 p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800` (main Transfers bar uses `rounded-2xl bg-neutral-200/75 dark:bg-neutral-800/90`).
- **Variants**:
  - *Primary Orange Pill*: `bg-orange-500 text-white shadow-xs` (`TacticsView`, `LeagueHubView`, `TransfersView` top tabs, `InternationalCompetitionsView`, `NationalTeamView`, `StockMarketView`).
  - *Contrast Surface Pill*: `bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs` (`TransfersView` sub-segments, `TeamProfileView`, `ClubHistoryLegacyView`, `AwardsHubView`, `FinancesView`).

---

## 3. Bottom Sheets & Modals

### 3.1 `BottomSheetFrame` (`src/components/LineupSheets.tsx:27-78`)
- **Reusable Wrapper**: Powers 4 sheets (`FormationPickerSheet`, `HarmonyDetailsSheet`, `AutomationSettingsSheet`, `UnavailableSquadSheet`).
- **Behavior**: Full-screen scrim `fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs`; `max-w-lg max-h-[82dvh] overflow-y-auto rounded-t-3xl px-4 pt-2.5 pb-6 pb-safe space-y-4 animate-sheet-up shadow-2xl`. Supports click-outside and `Escape` key dismissal. Top grabber handle `w-10 h-1 rounded-full bg-neutral-300 dark:bg-neutral-700 mx-auto`, `h2` (`font-display text-lg font-bold`), `44x44` Close button (`X`).

### 3.2 `PlayerProfileSheet` (`src/components/PlayerProfileSheet.tsx:49-683`)
- **Type**: Full-featured global player inspection bottom sheet (`max-h-[88dvh]`).
- **Props**: `{ player, clubName, leagueName?, clubPrimaryColor?, clubSecondaryColor?, isShortlisted?, isOwnClub?, availabilityStatus?, loanEligible?, activeOffer?, onToggleShortlist?, onMakeOffer?, onRequestLoan?, onViewTalks?, onClose }`.
- **Sections**:
  1. Sticky top header (`PlayerAvatar size="lg"`, `#shirtNumber name`, role chip, club/league, `NationalityBadge showName showDual`, age, Follow `Bookmark` toggle `42x42`, Close `X` `42x42`).
  2. 3-column metrics strip (`OVR/POT` with `getOvrBadgeClass`, `Value`, `Contract Years · Wage/wk`).
  3. Status tag + `SOCIAL_TRAIT_META` chips row.
  4. Conditional Transfer Actions box (only when `!isOwnClub` and offer/loan/transfer actions exist): shows active negotiation status badge + round history + `View Talks`, loan lock, not-for-sale lock, or `Make Offer` + `Request Loan` buttons.
  5. Fitness/Sharpness/Morale 3-column meter + injury/suspension status.
  6. Current Season stats (`Apps`, `Goals`, `Assists`, `Avg Rating`; shows empty prompt when 0/0/0).
  7. Nationality & International Career card (`Caps`, `Intl Goals`, `Birth Country`, `National Honors`).
  8. Career Totals (`border-y` 4-column bar).
  9. Career Trophies & Honours 3x2 grid (`League`, `UCL`, `Intl`, `Best Player`, `Golden Boots`, `Total`).
  10. Individual Awards chronological list + Personal Records box.
- **Reuse**: `TacticsView`, `LineupSheets` (`UnavailableSquadSheet`), `TransfersView`, `LeagueHubView` (`AwardsHubView`), `TeamProfileView`, `NationalTeamView`.

### 3.3 `TransferFilterSheet` (`src/components/TransferFilterSheet.tsx:86-471`)
- **Type**: Fixed bottom sheet (`max-h-[86dvh] flex flex-col`) with sticky header, scrollable form controls (`10` advanced filters via `StyledSelect`: League, Cascading Club, Nationality, Role, Min/Max OVR, Min/Max Age, Availability, Loan Availability, Min/Max Value presets `€500K–€150M`, Contract Status), and sticky footer (`Reset Filters` + orange `Show X Players` CTA). Supports `Escape` key.

### 3.4 `LanguagePickerModal` (`src/components/LanguagePickerModal.tsx:9-80`)
- **Type**: Full-viewport blocking launch dialog (`role="dialog" aria-modal="true"`) rendered on `needsLanguagePick`. Contains orange trophy badge (`w-14 h-14 rounded-2xl`), bilingual title, two full-width `min-h-[72px]` language cards (`EN` LTR and `FA` RTL with explicit `Vazirmatn` font), and footer note.

---

## 4. Reusable Game Row & Screen Components

| Component | File | Purpose | Key Props / State |
| :--- | :--- | :--- | :--- |
| `StandingsView` | `src/components/StandingsView.tsx:18-291` | League table (`full` or `compact` top-4/MLS East+West) + qualification legend | `{ career, mode, onSelectClub? }`, clickable club rows -> `TeamProfileView` |
| `FixturesView` | `src/components/FixturesView.tsx:13-186` | Matchday fixture list with `Prev/Next` chevron stepper & goal scorer pills | `{ career, onSelectClub? }`, clickable club names |
| `RelationshipsHub` | `src/components/RelationshipsHub.tsx:131-1373` | Interactive SVG social graph + Pair filter/list + Team building + Dilemma events + Inline Pair Detail | `selectedPairIds`, `networkFocusId`, `showNeutralEdges`, `filterMode` |
| `CommentaryRow` | `src/components/LiveMatchView.tsx:1600-1663` | Memoized live match feed row with orange/amber highlight borders for goals/red/VAR/subs | `{ event, homeClub, awayClub, lang }` |
| `StatRow` | `src/components/LiveMatchView.tsx:1672-1689` | Split two-color possession/shots/xG comparison bar (`bg-orange-500` vs `bg-neutral-500 dark:bg-neutral-400`) | `{ label, homeVal, awayVal, homePct }` (`dir="ltr"`) |
