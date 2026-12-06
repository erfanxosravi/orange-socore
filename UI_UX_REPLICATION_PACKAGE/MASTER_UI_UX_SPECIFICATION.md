# Master UI/UX Specification — Orange Socor- OS

> **Audit Basis**: Reverse-engineered directly from source code (`index.html`, `src/index.css`, `src/App.tsx`, 34 TSX modules in `src/components/`, and UI-facing engine modules in `src/engine/`) plus **31 captured live screenshots** in `/UI_UX_REPLICATION_PACKAGE/SCREENSHOTS/`. Zero source files were modified.

---

## 1. Visual Identity & Aesthetic Architecture

- **Product Identity**: Branded **`Orange Socor- OS`** in UI headings (`index.html:16`, `LanguagePickerModal.tsx:24`, `App.tsx:323-325`) and **`Orange Socor`** in `metadata.json`.
- **Spatial Viewport Model**: Strict **mobile-first single-column app shell** (`max-w-lg`, `512px`) centered inside an outer frame canvas (`bg-neutral-200 dark:bg-black`, `src/App.tsx:1392-1393`). On desktop viewports (`1280px+`), the outer area remains blank gutter and the app renders identically at `512px` width without multi-column expansion.
- **High-Contrast Neutral + Orange Signature**:
  - **Dark Mode (Default, `<html class="dark">`)**: `#000000` outer gutter, `#0a0a0a` (`neutral-950`) app background, `#171717` (`neutral-900`) primary card surfaces with crisp `#262626` (`neutral-800`) 1px borders.
  - **Light Mode**: `#e5e5e5` (`neutral-200`) outer gutter, `#fafafa` (`neutral-50`) app background, `#ffffff` primary card surfaces with `#e5e5e5` (`neutral-200`) 1px borders.
  - **Accent Color**: Vibrant orange (`#f97316` / `bg-orange-500`, hover `#fb923c`, icon `#ea580c`) reserved consistently for active nav pills, active tabs, primary action CTAs (`Play Match`, `Make Offer`, `Save`), notification counters, and active toggles.
- **Zero Raster Media Strategy**: Every crest, national flag, player avatar, tactical pitch, sparkline, and social relationship graph is rendered via crisp procedural inline `<svg>` or styled HTML/CSS + `lucide-react` icons (`85` unique icons imported).

---

## 2. Structural Shell & Navigation Pattern

- **Persistent Top Header (`src/App.tsx:1395-1445`)**:
  - `sticky top-0 z-30 pt-safe`, `h-13` (`52px`) inner container.
  - Translucent frosted fill (`bg-white/95 dark:bg-neutral-950/92 backdrop-blur-md`) with `1px` hairline bottom border.
  - Left/Start: `ClubCrest` (`size="sm"`, `28x28px`) + truncated club name in `font-display text-lg font-bold`.
  - Right/End (Standard mode): `Bell` (`44x44px` tap box with `min-w-[16px] h-4` orange circular counter showing `1–9` or `9+`) + `Settings` (`44x44px` tap box).
  - Right/End (Live Match mode): Replaces Bell/Settings with compact competition code or live matchday label (`mdLive`, e.g., `MD 1 · LIVE` or `UCL`).
- **Fixed 5-Tab Bottom Navigation (`src/App.tsx:1709-1760`)**:
  - Fixed centered `max-w-lg`, `h-[62px] + pb-safe`, `grid-cols-5`.
  - Tabs: **Home** (`dashboard`, `Home`), **Squad** (`tactics`, `Shield`), **League** (`league`, `Trophy`), **Market** (`transfers`, `ArrowLeftRight`), **Club** (`club`, `Briefcase`).
  - Active state: Icon sits inside a `w-10 h-7 rounded-full bg-orange-500/14 dark:bg-orange-500/20` pill, text turns `text-orange-500 font-semibold`, plus a `w-1 h-1 rounded-full bg-orange-500` micro-dot beneath the label.
  - Contextual Alert Dots: `6px` (`w-1.5 h-1.5`) orange indicator dot at top-end of the icon pill on **Market** (`marketAlertCount > 0`) and **Club** (`clubOfferCount > 0`).
  - Hidden completely during `inLiveMatch === true`; cleared visually as active when `showSeasonEnd === true`.
  - **Club Sub-Routes**: Navigating to `stock-market`, `owner-hub`, or `national-team` hides `ClubView` and swaps in a dedicated full-height view inside `<main>` with a top-start Back arrow (`<-`), while keeping the `Club` bottom nav icon highlighted.
- **Root State Machine (`document.body.dataset.state`)**:
  1. `language` -> `LanguagePickerModal` (blocks everything on first visit without saved language).
  2. `title` -> `CareerSetup` (New Career setup wizard + Continue Saved Career card).
  3. `match` -> `LiveMatchView` (full-screen matchday view without bottom nav).
  4. `season_end` -> `SeasonEndView` (season summary & board verdict screen).
  5. `playing` -> Standard `<header> + <main> + <nav>` 5-tab shell.

---

## 3. Card, Sheet & Table Design Grammar

- **Standard Card Container**: `rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900`. Divided lists use `divide-y divide-neutral-100 dark:divide-neutral-800/80 overflow-hidden`.
- **Segmented Controls (Sub-tabs)**: Track `p-1 rounded-xl bg-neutral-200/80 dark:bg-neutral-800`; selected tab alternates between two patterns across screens:
  - *Orange Highlight Pill* (`bg-orange-500 text-white shadow-xs`) — used in `TacticsView`, `LeagueHubView`, `TransfersView` main tabs, `StockMarketView`, `NationalTeamView`.
  - *Elevated Surface Pill* (`bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs`) — used in `TransfersView` nested sub-segments (`dealsSub`, `listsSub`, `moreSub`) and `TeamProfileView`.
- **Slide-Up Bottom Sheets**:
  - Backdrop: `fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs` (or `bg-black/60`).
  - Panel: `w-full max-w-lg max-h-[82dvh]–[88dvh] overflow-y-auto rounded-t-3xl border-t px-4 pt-3 pb-6 pb-safe animate-sheet-up shadow-2xl`.
  - Top grabber pill (`w-10 h-1` or `w-10 h-1.5 rounded-full bg-neutral-300 dark:bg-neutral-700 mx-auto`), title in `font-display text-lg font-bold`, and `40x40`–`44x44` X dismiss button.
- **Numeric & Rating Scannability**:
  - All financial figures, minutes, scores, ranks, and percentages use `.font-mono-num` (`font-variant-numeric: tabular-nums`) and `.ltr-nums` (`direction: ltr; unicode-bidi: isolate`) so currency signs (`€`), minus signs, and fractions never invert in Persian RTL.
  - Player ratings share a strict 4-tier semantic palette (`src/components/playerUi.tsx:11-42`): Gold (`90+`), Emerald (`80–89`), Yellow (`70–79`), Neutral grey (`<70`).

---

## 4. Bilingual EN/FA & RTL Adaptation

- Triggered dynamically in `src/App.tsx:318-329` by updating `document.documentElement.lang` (`'en'` | `'fa'`) and `document.documentElement.dir` (`'ltr'` | `'rtl'`).
- **Font Swap**: `src/index.css:11-16` switches `--font-display`, `--font-sans`, and `--font-mono` to prioritize `'Vazirmatn'` whenever `html[lang='fa']` or `html[dir='rtl']` matches.
- **Directional Overrides**:
  - Pitch canvases (`TacticsView.tsx:568`, `TeamProfileView.tsx:452`), formation grid (`LineupSheets.tsx:104`), live scoreboard & goal columns (`LiveMatchView.tsx:813, 950`), match stat bars (`LiveMatchView.tsx:1303`), and `<input type="range">` tracks (`TacticsView.tsx`, `AudioSettingsPanel.tsx:188`, `ClubView.tsx`) explicitly lock `dir="ltr"` so spatial pitch coordinates, team home/away sides, and slider progression stay physically consistent.
  - Navigation chevron & back-arrow Lucide icons apply `language === 'fa' ? 'rotate-180' : ''` or swap `ArrowLeft`/`ArrowRight` in RTL (`DashboardView.tsx:120-121`, `App.tsx:1893, 1995`, `ClubView.tsx:538`).
  - **GPU Progress Bar Direction**: `.gpu-bar-dir` sets `transform-origin: right center` under `html[dir='rtl']` and `left center` under LTR (`src/index.css:138-144`).

---

## 5. Adaptive Performance & Accessibility Safeguards

- **3-Tier Device Profiling (`src/engine/performance.ts`)**:
  - Classifies device at boot into `'high'`, `'balanced'`, or `'battery-saver'`, applies `data-perf-tier` on `<html>`, and steps down dynamically if a 60fps frame monitor detects >25ms dropped frames.
  - `battery-saver` strips `.backdrop-blur-md` / `.backdrop-blur-sm` and reduces `.shadow-xl` / `.shadow-lg` in `src/index.css:148-157`, caps transfer search batches to `18` (`30` on high), and caps rendered live commentary rows to `32` (`64` on high).
- **List Virtualization Substitute**: Uses CSS `.perf-list-item` (`content-visibility: auto; contain-intrinsic-size: auto 76px`) and `.perf-list-row-sm` (`56px`) for long scrollable squad/transfer/standings lists plus `.overflow-anchor-none` on live commentary/scorers feeds.
- **Keyboard & Reduced Motion**:
  - `prefers-reduced-motion: reduce` flattens animations to `0.01ms`.
  - Tap targets consistently enforce `min-h-[44px]` on primary actions; clickable `<article>`/`<div>` cards implement `role="button" tabIndex={0}` with `handleCardKeyDown` (`Enter`/`Space`, ignoring child button events).
  - **Audited Gaps**: `App.tsx` Inbox and Settings modals, `DashboardView` News modal, `LiveMatchView` Subs/Alerts/Audio modals, and `StockMarketView` Equity modal lack `Escape` key listeners (unlike `CareerSetup`, `LineupSheets`, `PlayerProfileSheet`, `TransferFilterSheet`, and `TransfersView` bid modal).
