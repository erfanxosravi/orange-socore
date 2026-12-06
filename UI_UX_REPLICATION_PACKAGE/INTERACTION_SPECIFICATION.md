# Interaction Specification — Orange Socor- OS

Exact gestures, state machines, timers, animations, form interactions, scroll mechanics, and keyboard behaviors extracted from source code.

---

## 1. Pitch & Squad Interactive Swapping (`src/components/TacticsView.tsx`)

### 1.1 Tap-to-Swap (`selectedIndex`)
- **State**: `selectedIndex: number | null` tracks the squad array index (`0–10` = Starting XI slots, `11–17` = Bench, `18+` = Reserves in `UnavailableSquadSheet`).
- **First Tap**: Sets `selectedIndex = idx`; highlights source node with `ring-2 ring-orange-400 scale-110` on the pitch (`TacticsView.tsx:690-693`) or orange border highlight on the bench strip. Displays a contextual swap banner with source player name & Cancel (`X`) button (`TacticsView.tsx:467-490`).
- **Second Tap**:
  - Tapping the same index clears selection (`selectedIndex = null`).
  - Tapping another index invokes `swapSquadPlayers(club, selectedIndex, targetIndex)`, updates `club.squad` via `onUpdateClub`, clears `selectedIndex`, and immediately recalculates `computeTeamLineRatings` + chemistry badges (`getSlotPositionFit`).
- **Visual Fit Feedback**: Pitch slots display a live out-of-position warning ring/badge (`fit.multiplier < 1`) when a player is placed in an incompatible role (`TacticsView.tsx:700-740`).

### 1.2 Long-Press & Right-Click Player Inspection
- **Gesture Handlers (`TacticsView.tsx:225-248`)**:
  - `onPointerDown`: Starts a **`450ms`** timer (`longPressTimerRef`) on pointer contact; stores `longPressFiredRef.current = false`. If `450ms` elapses before `onPointerUp`/`onPointerCancel`/`onPointerLeave`, triggers `openPlayerProfile(player)` (`PlayerProfileSheet`) and sets `longPressFiredRef.current = true` so the subsequent click is suppressed.
  - `onContextMenu`: Calls `e.preventDefault()` and immediately opens `PlayerProfileSheet` for desktop/mouse right-click users.
  - Short click (`!longPressFiredRef.current`): Executes standard Tap-to-Swap logic.

---

## 2. Live Match Simulation & Tick Pacing (`src/components/LiveMatchView.tsx`, `src/engine/commentarySync.ts`)

### 2.1 Play Loop & Adaptive Speed
- **Speed Multipliers (`src/engine/commentarySync.ts`)**: Cycles `1.00x` -> `2.00x` -> `4.00x` via `handleToggleSpeed` (`LiveMatchView.tsx:1553-1564`), persisted in `orange_socor_match_speed_v1`.
- **Tick Timer**: `useEffect` schedules `window.setTimeout` using `getAdaptiveTickDelayMs(speedMultiplier, lastEventType)` which slows down briefly on major events (`goal`, `red-card`, `var`, `penalty`) so users can read the commentary before subsequent minutes tick past.
- **Pre-Match Gate**: For non-domestic league matches (`competitionContext` defined: UCL/UEL/Cup/Playoff/National Team), `showPreMatch` initializes `true`, blocking auto-kickoff until the user taps `Kick Off Match` (`handleStartFromPreMatch` sets `showPreMatch = false` and `playing = true`, also initializing Web Audio `stadiumAudio`).
- **Full-Time Skip (`handleSkip`)**: Immediately runs `simulateRemainingMatch(...)` to jump straight to FT (including Extra Time + Penalty Shootout if `mustHaveWinner && tied`), unlocks the Full-Time Summary Card, Breakdown tabs, and Referee Report (`LiveMatchView.tsx:1215-1381`).

### 2.2 Live Tactical Shouts & AI Adaptation
- **6 Tactic Buttons (`LIVE_MATCH_TACTICS`)**: `attacking`, `defensive`, `balanced`, `counter`, `high-press`, `possession`. Disabled when `match.finished === true`.
- Clicking any button calls `applyLiveTacticToClub`, updates active pill (`bg-orange-500 text-white`), triggers subtle AI counter-adaptation check (`selectAiAdaptedStyle`), and displays an orange `aiReactionNote` below the buttons (`LiveMatchView.tsx:1124-1128`).

### 2.3 Two-Step Manual Substitution Drawer
- Triggered from `Make Sub` (`showSubsDrawer` modal, disabled when `finished` or `userSubsUsed >= maxSubs` [5]).
- **Step 1 (`!selectedSubOutId`)**: Displays 2-column grid of active XI (`userActivePlayers`); clicking a player sets `selectedSubOutId`.
- **Step 2 (`selectedSubOutId` set)**: Displays selected outgoing player + `Cancel` toggle + 2-column grid of bench players (`userBenchPlayers`). Clicking a bench player calls `applyManualSubstitution`, increments `userSubsUsed`, injects a substitution match event, and closes the drawer.

### 2.4 Commentary Feed Scroll Anchoring & Toast
- Commentary container uses `overflow-anchor-none perf-scroll h-[280px] overflow-y-auto` (`LiveMatchView.tsx:1189`).
- `useLayoutEffect` inspects `feedScrollRef.current.scrollTop`: if user is scrolled at top (`< 8px`), keeps top anchored to newest event; if user scrolled down to read older events, adjusts `scrollTop` proportionally to preserve reading position as new rows prepend!
- **Floating Goal Toast**: Fixed banner (`top-16 z-40 pointer-events-none`) auto-dismisses after timer when a goal is scored.

---

## 3. Transfers Search, Filters & Multi-Round Negotiations (`src/components/TransfersView.tsx`, `src/components/TransferFilterSheet.tsx`)

### 3.1 Deferred Search & Scroll-Collapsing Header
- Text input updates `query` immediately while filtering runs against `useDeferredValue(query)` inside `startTransition(...)`, showing 4 pulse skeleton rows while `isPendingTransition || query !== deferredQuery` (`TransfersView.tsx:1004-1005, 1481-1495`).
- Batched pagination: Renders `initialSearchBatchSize` (`18`/`24`/`30` per `performance.ts` tier) + `"Show more"` button adding `searchBatchStep`.
- On `mainTab === 'search'`, a `requestAnimationFrame` window scroll listener (`lines 227-252`) collapses the top Budget/Harmony/4-Tab header (`max-h-0 opacity-0 -mt-3`) when scrolling down (`delta > 8 && y > 76`) and restores it when scrolling up (`delta < -10`) or near top (`y < 24`), keeping the Search + Position chips sticky at `top-13 z-20`.

### 3.2 Bid & Counter-Offer Steppers
- **Bid Slide-Up Sheet (`TransfersView.tsx:2970-3225`)**: Toggle between `Permanent` and `Loan`; fee stepper adjusts ±10% rounded to `€100K` (`Math.max(200_000, ...)`), wage stepper ±`€5K` (`Math.max(10_000, ...)`), contract length (`1Y–5Y`) or loan duration (`1S–2S`), optional player exchange `StyledSelect`, MLS DP checkbox (only for MLS clubs), and `includeBuyClause` checkbox. Primary CTA disabled if `userClub.budget < bidFee`.
- **Inline Offer Counter-Offer (`dealsSub === 'incoming' | 'outgoing'`)**: Clicking `Counter Offer` expands an inline bar on that card with `±€500K` fee stepper (`min 300_000`) and `Send Counter` CTA (`TransfersView.tsx:1792-1833, 2010-2051`). Cards also feature collapsible `Negotiation History` accordion (`expandedHistoryIds`).

---

## 4. Interactive SVG Graph, Sliders, Stepper & Destructive Safety Flows

- **Relationships SVG Network (`RelationshipsHub.tsx:988-1103`)**:
  - **1-Tap Focus**: Clicking a player node sets `networkFocusId`, dims unrelated edges, and filters edges to that player.
  - **2-Tap Pair Inspection**: Clicking a *second* node while another is focused immediately opens the inline Pair Detail view (`selectedPairIds = [focusId, clickedId]`), where users can trigger `Talk to Player` (3 tones), `Arrange Meeting` (3 approaches), `Assign Pair Training`, or `Captain/Leader Intervention` (subject to `3` actions per matchday quota). Clicking an edge line directly opens that pair too.
- **Range Sliders (`TacticsView`, `AudioSettingsPanel`, `ClubView`, `StockMarketView`)**: All wrap sliders with `dir="ltr"` containers so `min -> max` progression is consistently left-to-right even in RTL mode.
- **Two-Step Destructive Career Reset (`App.tsx:2002-2038`)**: Clicking `"Start New Career / Reset Save"` opens an inline rose confirmation card (`"Keep Playing"` vs `"Yes, Reset Save"`), preventing accidental progress loss without using browser `window.confirm()`.
- **Keyboard & Touch Rules**:
  - `src/index.css:20, 24-26`: `-webkit-tap-highlight-color: transparent`, `overscroll-behavior-y: contain`, `touch-action: manipulation` on `button, a, select, input`.
  - Clickable player/offer `<article>`/`<div>` cards implement `tabIndex={0}`, `role="button"`, and `handleCardKeyDown` (`Enter`/`Space`, ignoring keypresses originating from inner `<button>`/`<select>`).
  - **Modal Escape Support**: Present in `CareerSetup` squad inspect sheet, `LineupSheets`, `PlayerProfileSheet`, `TransferFilterSheet`, and `TransfersView` Bid sheet; **absent** on `App.tsx` Inbox & Settings modals, `DashboardView` News modal, `LiveMatchView` Subs & Alerts modals, `InternationalCompetitionsView` match modal, and `StockMarketView` trade modal.
