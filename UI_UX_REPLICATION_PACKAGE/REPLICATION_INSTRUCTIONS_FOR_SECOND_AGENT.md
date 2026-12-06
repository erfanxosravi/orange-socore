# Replication Instructions for Second Agent — Orange Socor- OS

Ordered technical blueprint to reconstruct this exact UI/UX in another project using the accompanying documentation and `31` reference screenshots.

---

## Step 1: Environment, Fonts & Tailwind v4 Setup
1. Configure **Tailwind CSS v4** with explicit class-based dark mode at line 1–2 of global CSS:
   ```css
   @import "tailwindcss";
   @custom-variant dark (&:where(.dark, .dark *));
   ```
2. Default `<html lang="en" class="dark">` with dark theme-color `#0a0a0a` (switching to `#fafafa` in light mode) and `viewport-fit=cover`.
3. Load the 4 Google Font families (`Barlow Condensed` 600–800, `Plus Jakarta Sans` 400–700, `JetBrains Mono` 500–700, `Vazirmatn` 400–800) and bind `--font-display`, `--font-sans`, `--font-mono`. Override all three variables with `'Vazirmatn'` first under `html[lang='fa'], html[dir='rtl']`.
4. Add custom utility rules from `src/index.css`:
   - `.ltr-nums { direction: ltr; unicode-bidi: isolate; }` (prevents minus/currency reversal in RTL)
   - `.pt-safe`, `.pb-safe`, `.no-scrollbar`
   - `@keyframes sheet-up` (`0.22s cubic-bezier(0.16, 1, 0.3, 1)`) & `@keyframes score-pop` (`0.36s`)
   - `@media (prefers-reduced-motion: reduce)` (`0.01ms` collapse)
   - `.perf-list-item` / `.perf-list-row-sm` (`content-visibility: auto`), `.overflow-anchor-none`, `.gpu-bar` + `.gpu-bar-dir` (RTL flips `transform-origin` to `right center`).

---

## Step 2: Implement Adaptive Performance & App Shell
1. Build the mobile-column shell (`src/App.tsx:1392-1448`):
   - Outer canvas `min-h-dvh bg-neutral-200 dark:bg-black`
   - Centered column `max-w-lg mx-auto min-h-dvh pb-22 flex flex-col bg-neutral-50 dark:bg-neutral-950`
   - Sticky top header (`h-13 pt-safe z-30`), main `<main className="px-3.5 pt-4 flex-1">`, and fixed 5-tab bottom bar (`h-[62px] pb-safe z-30 grid-cols-5`).
2. Add hardware tiering (`high`, `balanced`, `battery-saver`) writing `data-perf-tier` on `<html>`, disabling `.backdrop-blur-md`/`.backdrop-blur-sm` and simplifying shadows on `battery-saver`, and tightening search batch sizes (`30`/`24`/`18`) and live commentary row caps (`64`/`48`/`32`).
3. Maintain `document.body.dataset.state` (`'language' | 'title' | 'match' | 'season_end' | 'playing'`).

---

## Step 3: Build Shared UI Primitives & Procedural SVGs First
Refer to `COMPONENT_LIBRARY.md` and `DESIGN_TOKENS.json`:
1. `ClubCrest` (SVG shield with primary/secondary fill + `#0F172A` nameplate + dynamic font-size shortName).
2. `MiniFlagSvg` + `NationalityBadge` (special geometric SVGs for `ENG`, `SCO`, `JPN`, `SUI`, vertical tribands, horizontal tribands).
3. `PlayerAvatar` (club gradient tint + silhouette SVG + initials) and `getOvrBadgeClass` / `getOvrCircleClass` (90+ Gold, 80-89 Emerald, 70-79 Yellow, <70 Grey).
4. `StyledSelect`, `GoalScorerLine`, `BottomSheetFrame`, `PlayerProfileSheet`, `TransferFilterSheet`, `AudioSettingsPanel`.

---

## Step 4: Implement Gate Screens & 5 Core Hubs in Exact Order
1. **Launch & Onboarding**: `LanguagePickerModal` -> `CareerSetup` (with inline Squad Inspect bottom sheet).
2. **Home (`DashboardView`)**: Hero Match Card -> 3-col Stats Bar -> Snap-Scroll Press Ticker + Story Modal -> Hub Summary Cards.
3. **Squad (`TacticsView` + `LineupSheets` + `RelationshipsHub`)**:
   - Lineup subtab: `grid-cols-[1fr_72px] sm:grid-cols-[1fr_86px]` pitch (`dir="ltr"`, `#111d16`/`#15241b`) + 7-slot bench + tap-to-swap + `450ms` long-press/context-menu -> `PlayerProfileSheet` + 4 `LineupSheets`.
   - Tactics & Medical subtabs.
   - Dressing Room (`RelationshipsHub`): Dual-ring SVG graph (`360x304`), 1-tap focus / 2-tap Pair Detail, 3/MD quota controls.
4. **League (`LeagueHubView`) & Team Drill-Down**: 6 horizontal tabs (`table | fixtures | cup | scorers | international | awards`), MLS two-conference split, 10 continental competitions with dynamic `accentColor`, and recursive `TeamProfileView` (monochrome pitch `#111111`/`#171717` + `#f97316` center dot).
5. **Market (`TransfersView`)**: Scroll-collapsing header (`requestAnimationFrame`), sticky search/position chips, `useDeferredValue` + 4-row skeleton, `Only Available` switch, Deal/List/More segments, inline `±€500K` counters, and Bid Slide-Up Sheet (`±10%` fee, `±€5K` wage, exchange selector, MLS DP compliance).
6. **Club (`ClubView` + Sub-Views + Full Sub-Routes)**: Hub navigation rows -> 10 inline sections + 3 full-route modules (`StockMarketView` w/ sparkline & equity modal, `ClubOwnerView`, `NationalTeamView`).
7. **Live Match (`LiveMatchView`) & `SeasonEndView`**: Fixed-height `72px` scorers box, `48px` alerts bar, `280px` commentary box with `overflow-anchor-none` scroll preservation, `1x/2x/4x` adaptive tick delay, 2-step manual subs modal, floating goal toast (`top-16 z-40`), fixed bottom control bar, and Web Audio crowd/whistle synthesis.

---

## Step 5: RTL Safeguards & Known Visual Quirks
Preserve intentional spatial locks verbatim:
- Lock `dir="ltr"` on: Pitch canvases (`TacticsView`, `TeamProfileView`), Formation picker grid (`LineupSheets`), Live scoreboard columns & goal scorers (`LiveMatchView`), Stat comparison bars (`StatRow`), and `<input type="range">` tracks (`AudioSettingsPanel`).
- Apply `.ltr-nums` to all currency (`€`), percentages, minutes (`45'`), and `W-D-L` records inside Arabic/Persian copy.

**Runtime Quirks Found During Audit (Documented Honest Behavior)**:
- If aiming for **100% bug-for-bug fidelity**: replicate the exact classes; if **hardening during replication**, fix these 4 observed items:
  1. `LiveMatchView.tsx:908-945`: Wrap or tighten the Substitutions bar (`flex-wrap`) so `Auto-Sub Minor Inj.: ON`, `Make Sub`, and `Substitutions 0/5` do not crowd/overlap at `390px` viewport width (`26_live_match.png`).
  2. `DashboardView.tsx:732, 759`: Add `rtl:divide-x-reverse` and reduce font size or compact-format budget (`formatCompactMoney`) so `€145.0M` does not clip to `€145.0...` in `29_dashboard_fa_rtl.png`.
  3. `StockMarketView.tsx:302-324`: Shorten or horizontally scroll the 4 sub-tab labels so `My Stakes (0)` / `Takeovers (0)` do not truncate at `390px` (`21_stock_market.png`).
  4. Attach `Escape` key listeners to the 6 modals that currently lack them (`App.tsx` Inbox/Settings, `DashboardView` Story, `LiveMatchView` Subs/Alerts, `StockMarketView` Trade, `InternationalCompetitionsView` Match Report) and include `.backdrop-blur-xs` in the `battery-saver` CSS override in `src/index.css`.
