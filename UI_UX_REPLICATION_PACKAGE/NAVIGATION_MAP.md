# Navigation Map — Orange Socor- OS

Complete state-driven navigation topology extracted from `src/App.tsx`, `src/components/DashboardView.tsx`, `src/components/TacticsView.tsx`, `src/components/LeagueHubView.tsx`, `src/components/TransfersView.tsx`, `src/components/ClubView.tsx`, and `src/components/TeamProfileView.tsx`. No URL router library (`react-router`) is used; all routing is React state.

---

## 1. Visual Navigation Flowchart

```mermaid
flowchart TD
    Boot([App Boot / index.html]) -->|needsLanguagePick = true| LangModal[LanguagePickerModal]
    LangModal -->|Select EN or FA| CareerCheck{career exists?}
    Boot -->|lang saved or autostart=1| CareerCheck

    CareerCheck -->|!career| Setup[CareerSetup]
    Setup -->|Tap Club Info| SetupSheet[Squad Inspect Sheet]
    Setup -->|Start / Continue Career| Shell

    CareerCheck -->|career loaded| GateCheck{inLiveMatch or seasonComplete?}

    GateCheck -->|inLiveMatch = true| LiveMatch[LiveMatchView]
    LiveMatch -->|Substitutions btn| LiveSubs[Manual Subs Modal]
    LiveMatch -->|Alerts badge > 1| LiveAlerts[Sideline Alerts Modal]
    LiveMatch -->|Finish Matchday| SeasonCheck{seasonComplete?}
    SeasonCheck -->|Yes & showSeasonEnd| SeasonEnd[SeasonEndView]
    SeasonCheck -->|No| Shell

    GateCheck -->|showSeasonEnd && seasonComplete| SeasonEnd
    SeasonEnd -->|Start New Season| Shell
    SeasonEnd -->|Back to Table| TabLeague
    SeasonEnd -->|Open Awards| TabLeagueAwards[League -> awards]

    GateCheck -->|Normal Playing State| Shell[App Shell: Sticky Header + Main + 5-Tab Bottom Bar]

    Shell -->|Bell Icon| InboxModal[Notifications Inbox Modal]
    Shell -->|Settings Icon| SettingsModal[Settings Modal: main / audio]
    SettingsModal -->|Audio Row| AudioPanel[AudioSettingsPanel]

    Shell --> TabDash[Tab 1: DashboardView / home]
    TabDash -->|Tap Story| StoryModal[News Headline Modal]
    TabDash -->|Play Match / Trophy / Playoff / NT| LiveMatch
    TabDash -->|Quick Links| TabTactics & TabLeague & TabTransfers & TabClub

    Shell --> TabTactics[Tab 2: TacticsView / squad]
    TabTactics -->|subTab: lineup| PitchLineup[Interactive Pitch + 4 LineupSheets + PlayerProfileSheet]
    TabTactics -->|subTab: tactics| TacticsCtrl[Mentality / Sliders / Slot Roles / Training]
    TabTactics -->|subTab: medical| MedicalCtrl[Training Intensity & Rehab Center]
    TabTactics -->|subTab: dressing-room| RelHub[RelationshipsHub + SVG Network + Pair Detail]

    Shell --> TabLeague[Tab 3: LeagueHubView / league]
    TabLeague -->|table| Standings[StandingsView]
    TabLeague -->|fixtures| Fixtures[FixturesView]
    TabLeague -->|cup| CupView[Domestic Cup / MLS Playoffs]
    TabLeague -->|scorers| ScorersView[Top Scorers & Assists]
    TabLeague -->|international| IntlView[InternationalCompetitionsView + Match Modal]
    TabLeague -->|awards| AwardsView[AwardsHubView + PlayerProfileSheet]
    Standings -->|Tap Club| TeamProf[TeamProfileView: overview/squad/stats/club]
    Fixtures -->|Tap Club| TeamProf
    IntlView -->|Tap Club| TeamProf
    TeamProf -->|Tap Player| PlayerSheetGlobal[PlayerProfileSheet]

    Shell --> TabTransfers[Tab 4: TransfersView / transfers]
    TabTransfers -->|mainTab: search| TrSearch[World Search + TransferFilterSheet + Bid Sheet]
    TabTransfers -->|mainTab: deals| TrDeals[Requests / Incoming / Outgoing Offers]
    TabTransfers -->|mainTab: lists| TrLists[Shortlist / Squad Transfer List]
    TabTransfers -->|mainTab: more| TrMore[Loans / History / Job Offers]

    Shell --> TabClub[Tab 5: ClubView / club]
    TabClub -->|hub cards| ClubManager[ManagerProfileView]
    TabClub -->|hub cards| ClubFinances[FinancesView]
    TabClub -->|hub cards| ClubStadium[Stadium & Tickets]
    TabClub -->|hub cards| ClubSponsors[ClubSponsorsView]
    TabClub -->|hub cards| ClubEvents[Events & Commercial]
    TabClub -->|hub cards| ClubGrowth[ClubGrowthView]
    TabClub -->|hub cards| ClubFans[FansRivalriesView]
    TabClub -->|hub cards| ClubAcademy[YouthAcademyView]
    TabClub -->|hub cards| ClubHoF[ClubHallOfFameView]
    TabClub -->|hub cards| ClubHistory[ClubHistoryLegacyView]
    TabClub -->|Full-Route Cards| SubStock[StockMarketView + Equity/Takeover Modal]
    TabClub -->|Full-Route Cards| SubOwner[ClubOwnerView]
    TabClub -->|Full-Route Cards| SubNT[NationalTeamView]
```

---

## 2. State Routing & Destination Table

| Navigation Layer | State Key & File | Possible Values | Entry Triggers | Back / Exit Behavior |
| :--- | :--- | :--- | :--- | :--- |
| **Root Language Gate** | `needsLanguagePick` (`App.tsx:262`) | `true \| false` | Initial mount when `orange_socor_lang_v1`, `?lang=`, `?autostart=1` absent | Selecting `EN` or `FA` sets `false` & persists language |
| **Root Career Gate** | `career` (`App.tsx:266`) | `CareerState \| null` | First load (`null`), Reset Career (`null`) | `Start Career` / `Continue Saved Career` sets `CareerState` |
| **Live Match Override** | `inLiveMatch` + `liveMatchTarget` (`App.tsx:280-283`) | `domestic`, `international`, `mls-playoff`, `domestic-cup`, `national-team` | Dashboard hero/alert CTA, League Cup/Intl Play button, NationalTeamView Play button | `onFinishMatchday` resolves result, hides `LiveMatchView`; opens `SeasonEndView` if domestic MD18 just finished |
| **Season End Screen** | `showSeasonEnd` (`App.tsx:284`) | `true \| false` | Finishing MD18 (`resolvePostMatchTransition` sets `seasonComplete=true` -> `setShowSeasonEnd(true)`), Dashboard Season End banner | `Start New Season` advances season & goes to `dashboard`; `Back` navigates to `league/table`; bottom bar tabs also clear `showSeasonEnd` via `handleNavigate` |
| **Primary App Tabs** | `activeTab` (`App.tsx:277`) | `'dashboard' \| 'tactics' \| 'league' \| 'transfers' \| 'club' \| 'stock-market' \| 'owner-hub' \| 'national-team'` | Fixed 5-button bottom nav (`handleNavigate`), Dashboard cards, Notifications links, Club hub special links (`stock-market`, `owner-hub`, `national-team`), LiveMatch prep CTA (`tactics`) | Sub-routes `stock-market`, `owner-hub`, `national-team` render a top-start Back arrow (`onBack={() => handleNavigate('club')}`) |
| **Tactics / Squad Sub-Tabs** | `subTab` (`TacticsView.tsx:161`) | `'lineup' \| 'tactics' \| 'medical' \| 'dressing-room'` | 4-tab segmented bar inside `TacticsView`; `HarmonyDetailsSheet` button jumps to `'dressing-room'` | Switching sub-tab updates local state (scroll preserved) |
| **League Sub-Tabs** | `leagueSubTab` (`App.tsx:278`) | `'table' \| 'fixtures' \| 'cup' \| 'scorers' \| 'international' \| 'awards'` | 6-tab horizontal bar inside `LeagueHubView`; `handleNavigate('league', sub)` from Dashboard / SeasonEndView | Tapping `League` bottom tab increments `leagueResetTick` (closes open `TeamProfileView` & `PlayerProfileSheet`) |
| **League Club Drill-Down** | `selectedClubId` (`LeagueHubView.tsx:57`) | `clubId \| null` | Tap any club in `StandingsView`, `FixturesView`, `InternationalCompetitionsView`, or opponent row in `TeamProfileView` | Top Back arrow (`setSelectedClubId(null)`) or tapping bottom `League` nav tab |
| **Transfer Market Tabs** | `mainTab` (`TransfersView.tsx:150`) + sub states | `search`, `deals` (`requests\|incoming\|outgoing`), `lists` (`shortlist\|transfer-list`), `more` (`loans\|history\|jobs`) | Collapsible 4-tab bar; `"View Deal"` or bid submission jumps to `deals/outgoing`; `PlayerProfileSheet` `"View Talks"` jumps to `deals/outgoing` & expands history | Clicking another main tab resets `counterDraftId` and uncollapses header when leaving `search` |
| **Club Inline Sections** | `section` (`ClubView.tsx:174`) | `'hub' \| 'manager' \| 'finances' \| 'stadium' \| 'sponsors' \| 'events' \| 'growth' \| 'fans' \| 'academy' \| 'hall-of-fame' \| 'history'` | Hub list/grid rows (`setSection(...)` + resets scroll to top `y=0`) | Sticky/top section bar `<- Club Hub` returns to `'hub'` |
| **Header Modals** | `showInboxModal`, `showSettingsModal`, `settingsSubView` (`App.tsx:285-287`) | `Inbox` / `Settings ('main'\|'audio')` | Header `Bell` & `Settings` icon buttons | Backdrop click, `X` button, or tapping an inbox notification item (`actionTab`); `Settings->Audio` has `<-` back to `Settings->Main` |

---

## 3. Navigation Anomalies & Behavioral Quirks

1. **Club Sub-Route Bottom Nav Highlight**: While viewing `'stock-market'`, `'owner-hub'`, or `'national-team'`, the bottom nav `Club` item remains highlighted (`App.tsx:1716-1722`) because all three are logically nested under `Club`. Tapping `Club` returns to `ClubView` (`club`).
2. **Scroll Position Rules**:
   - `LeagueHubView` explicitly calls `window.scrollTo({ top: 0, behavior: 'instant' })` when opening or closing `TeamProfileView` (`LeagueHubView.tsx:77, 88`).
   - `ClubView` scrolls to `0` on entering a section.
   - `TransfersView` intentionally preserves scroll position when opening `PlayerProfileSheet`, `TransferFilterSheet`, or the Bid Slide-Up Sheet (`TransfersView.tsx:2968`), and uses `useScroll`-style RAF scroll listener (`lines 227-252`) to auto-collapse its top wallet/tab bar on downward scroll > `76px` in `search` tab!
3. **Dismissal Inconsistency**: `CareerSetup` inspect modal, `LineupSheets`, `PlayerProfileSheet`, `TransferFilterSheet`, and `TransfersView` Bid Sheet listen for `Escape`; `App.tsx` Inbox/Settings modals, `DashboardView` news modal, `LiveMatchView` subs/alerts modals, `StockMarketView` equity modal, and `InternationalCompetitionsView` match modal do **not** attach `Escape` key listeners.
