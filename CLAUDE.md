# CLAUDE.md — Wedding Planner

Guidance for any AI agent (or human) working in this repo. Read this first.

## Origin — forked from TrackerF (Event Planner), 2026-07-28
Wedding Planner is a sibling PWA in the same family as TrackerA (Life Planner, the
original/reference build), TrackerB (Ultimate Budget), TrackerC (Social Planner),
TrackerD (Habit Tracker), TrackerE (Task Center), TrackerF (Event Planner), and
TrackerG (a spreadsheet-cheatsheet app, unrelated in domain). It was built directly
from TrackerF's **already-fixed** sync/auth/access-gate code — ported at the fix,
not the bug — the same way TrackerF was itself ported from TrackerA. **TrackerA's
own CLAUDE.md is still the canonical incident log for the underlying Sheets sync
architecture** (token caching, reauth/retry, push-before-pull, dirty-tracking
persistence, popup/timeout handling, per-tab write isolation, etc.); **TrackerF's
own TODO.md is the incident log for the fixes/polish that happened AT the Event
Planner stage**, before this fork (a11y pass, design-system compliance pass, dead
code removal, etc.) — this file doesn't repeat either history since Wedding Planner
inherited the fixes, not the bugs. If you're touching `sync.ts`/`google/auth.ts`/
`google/sheets.ts`, read TrackerA's CLAUDE.md first for the *why* behind patterns
here that might otherwise look like over-engineering.

**The domain fork is much bigger than TrackerF's own fork from TrackerA.** TrackerF
narrowed Life Planner's habits/meals/fitness scope to events/tasks/expenses but kept
the same *shape*: a planner managing many independent records (many events, each
with its own tasks/expenses/guests). Wedding Planner instead narrows to **one couple
planning their own single wedding** — there is no event list, no per-record "which
event does this belong to" concept anywhere. Every collection that had an `eventId`
foreign key in TrackerF (Task, Expense, Room, Guest) had it removed entirely; the
handful of fields that used to live on an `EventItem` (name, date, venue, budget)
now live directly on the `Settings` singleton as the app's one wedding profile — see
"Data model" below.

## The source spec: a 33-tab wedding-planning Etsy spreadsheet
Unlike TrackerF (built from an "Event Scheduler" listing), Wedding Planner clones a
different, much larger Etsy listing: a Google Sheet wedding planner with **33 tabs
across 8 categories** (Get Started, Budget & Vendors, Guest Management, Wedding
Planning, Decor & Aesthetics, Wedding Logistics, Wedding Stationery, Entertainment,
Overview, Pre-Wedding, Post-Wedding). This was originally too much to build in one
pass, so the build was **explicitly phased** across several sessions — Phase 1
(Core planner) first, then Phases 2–7 — a deliberate, tracked decision, not scope
creep. **As of this session, every phase is built** — see `TODO.md`'s "Status"
section for the full breakdown and its "Deferred by deliberate choice" section for
the small number of things left out on purpose (not oversights).

## Git — never auto-commit or push
Same rule as every sibling app. Do not run `git commit`, `git push`, or `git add`
toward a commit unless the user explicitly asks for it **in that same turn**. This
repo may be edited by more than one agent session at once — an unprompted commit can
silently sweep up and push another session's in-progress, unreviewed changes
together with yours. Build, typecheck, and test freely; leave the working tree
uncommitted for the user to review and push themselves. Being asked to commit once
does not carry over to later turns — ask again each time. **This repo was
deliberately created without `git init`** (mirroring TrackerF's own precedent at its
start) — `git init` is the owner's own call, not something to do unprompted.

## Version number — always real and visible
Same rule as every sibling app: never hardcode a version string. Version comes from
`src/lib/config.ts`'s `APP_VERSION` (from `package.json`, baked in via
`__APP_VERSION__` in `vite.config.ts`) and `BUILD_SHA` (CI's `VITE_COMMIT_SHA`, else
local git HEAD via `__LOCAL_COMMIT_SHA__`). Shown in the Settings screen footer —
must stay wired to these, never a literal string.

## What this is
A **static, phone-first PWA** for a couple planning their own single wedding —
essentially the full scope of the 33-tab source spec: a wedding + couple profile,
a smart calendar (checklist due dates, appointments, ad-hoc reminders), a wedding
checklist, a budget (+ contributors, vendor payment progress), a vendor tracker
(+ appointments, vendor Q&A), a side-by-side venue comparison tool, a guest list
(RSVP/meal/tags), independent Reception and Rehearsal seating charts, a wedding
party tracker (+ aisle order, party gifts), a gift registry, a stationery tracker,
a save-the-date card preview, a moodboard, decor/flower/attire trackers,
accommodation and transportation logs, an itinerary & activities schedule, a music
playlist, a packing list, a photo/video shot list, a food & drinks menu planner, a
printable Wedding Day Guide, three pre-wedding sub-event planners (Engagement/
Bridal Shower/Bachelor(ette)), a honeymoon planner, and a post-wedding gifts &
thank-you log. See `TODO.md` for the handful of things deliberately left out. It is
the *interface*; the user's own **Google Sheet is the database** (optional — the
app is fully usable, offline-first, without ever connecting Google, exactly like
every sibling app).

**Not connected yet as of this build** — see `src/lib/config.ts`; no `.env` exists
yet (no `VITE_GOOGLE_CLIENT_ID`, no `VITE_ACCESS_CODES`). To connect, follow the
same steps TrackerF's CLAUDE.md documents in its "THE DATABASE IS THE USER'S GOOGLE
SHEET" section (OAuth client creation, `.env`, declaring the `drive.file` scope on
the consent screen's Data Access page — a real, previously-confirmed gotcha, see
TrackerA's CLAUDE.md for the full incident write-up).

**Product principles (do not violate), same as every sibling app:**
1. No backend of ours — static hosting only. No server code.
2. User data lives in the user's Google Drive via Sheets API (`drive.file` scope only).
3. Offline-first: everything works from the IndexedDB cache; sync when online.
4. Phone-first, designed at ~390px — but dashboard-first, so desktop (≥900px,
   sidebar layout) must also look great.
5. Zero friction for buyers: the app opens straight to the Dashboard (no onboarding
   gate) and shows sample data (demo mode) on first run so it looks alive.

## Design: "First Love" (light) / "Old Flame" (dark) — reused as-is from TrackerF
TrackerF's own CLAUDE.md documents three design passes it took to land on this
theme, ending with a full port from an owner-supplied HTML/CSS mockup. Wedding
Planner reuses that system **unchanged** — same tokens, same shapes, same "no
literal hearts" rule — rather than reinterpreting it again, for two reasons: (1) the
theme was already purpose-built around weddings (blush/lilac palette, serif display
face, dual pink-contact + lavender-bloom shadow, the pink→lavender gradient
signature), so a domain fork this time doesn't call for a new visual identity the
way "Event Planner → romance-forward theme" did; (2) the marketing screenshots for
THIS app's source spec (a spreadsheet template — grid layout, gold script
"Save the Date" cards, pastel table headers) are, per the same rule TrackerF's own
CLAUDE.md states, a **feature/data reference**, not a visual spec to clone — treat
them the same way TrackerF treated its own Etsy source: mine them for what to track,
not what to draw. If a future phase wants a genuinely new visual pass (e.g. a
literal Save-the-Date card generator in Phase 2), that's a deliberate design
decision to make explicitly then, not an accident of copying the mockup's look.

Read TrackerF's CLAUDE.md "Design" section for the full palette/shadow/gradient/
typography spec — `tokens.css`/`base.css` were copied byte-for-byte at fork time and
should be treated as that same source of truth here too.

## Access-code gate — soft by design, throttled from day one
`src/lib/access.ts` is ported directly from TrackerF's (in turn TrackerA's)
already-fixed version — see TrackerA's CLAUDE.md for the full incident history.
`tryUnlock()`'s escalating lockout shipped correct from the start here, never
bypassed. **`stores/bootstrap.ts`'s `activate(code)` must always go through
`tryUnlock()`, never call `isValidAccessCode()` directly.**

## Tech stack (fixed — do not substitute)
- Vite + React 18 + TypeScript, SPA, hash router (no react-router), deploys as
  static files.
- Hand-written CSS with design tokens (`src/styles/tokens.css` + `base.css`). No
  Tailwind, no UI kit.
- **Zustand** for state (one store per collection, via the `createCrud` factory in
  `src/stores/crud.ts`). **date-fns** for dates (all date math goes through
  `src/lib/dates.ts`). **idb** for IndexedDB. **lucide-react** for icons.
- Google: raw REST + Google Identity Services (no gapi client).
- Vitest for the pure logic (`calendarLayout`, `schema`, `seating`).
- Dev server fixed at **port 5522**, `strictPort` (siblings: A=5508, B=5510,
  C=5512, D=5514, E=5516, F=5518, G=5520) — see `vite.config.ts`.

## Data model — the core fork-specific change
Every collection that referenced an `eventId` in TrackerF lost that field entirely.
The handful of fields that used to live on TrackerF's `EventItem` now live directly
on the `Settings` singleton (`src/lib/types.ts`) as the app's one wedding profile:
`partner1Name`, `partner2Name`, `weddingDate`, `weddingTime`, `venueName`,
`venueAddress`, `totalBudget` — edited on the **Wedding** screen
(`src/features/wedding/WeddingScreen.tsx`), not Settings itself (Settings keeps
Preferences/Setup-lists/Sync/Danger Zone, same role as every sibling app).

- **`Task`** (renamed from TrackerF's `EventTask`) and **`Expense`**: no `eventId`;
  both gained `occasion: Occasion | ""` (`""` = general/unscoped). `Occasion` is a
  shared union (`Engagement | BridalShower | Bachelorette | Rehearsal | Reception |
  Wedding | Honeymoon`) — introduced now, even though Phase 1 only really exercises
  Reception/Rehearsal (Seating) and lets Tasks/Expenses tag any value including `""`,
  so Phase 6 (the three pre-wedding sub-event planners) and Phase 7 (Honeymoon)
  don't need a schema migration later. See TODO.md.
- **`Guest`**: no `eventId`. Seating occupancy is **dual**, not single — Reception
  and Rehearsal are two independent seating charts per the source spec, so instead
  of TrackerF's one `roomId`/`seatIndex` pair, `Guest` carries
  `receptionRoomId`/`receptionSeatIndex` AND `rehearsalRoomId`/`rehearsalSeatIndex`.
  Guest remains the sole source of truth for occupancy (TrackerF's documented
  invariant — no separate "seat" entity to keep in sync), just doubled. Guest also
  gained `rsvp`, `mealPreference`, `guestTag`, `isChild`, `saveTheDateSent`,
  `invitationSent`, `invitedTo: Occasion[]`, `phone`, `email`, `address`.
- **`Room`**: no `eventId`; gained `occasion: "Reception" | "Rehearsal"`.
  `lib/seating.ts`'s pure seat-geometry math is completely untouched by any of
  this — it never depended on eventId or occasion, just shape + seat count.
- **Three brand-new collections** (didn't exist in TrackerF): `Vendor`
  (`src/features/vendors/`), `VenueOption` (`src/features/venues/` — Venue
  Comparison, a **pre-decision side-by-side tool**, distinct from `Vendor` which
  tracks an actually-booked vendor), and `WeddingPartyMember`
  (`src/features/weddingParty/`) — the source spec tracks "Wedding Party" and
  "Wedding Party Gifts" as separate tabs from the general Guest List, implying
  bridal party members are their own entity with duties/gift-idea fields, not just
  a tag on a guest.

## Nav — "More" hub adopted from day one (ported from TrackerA)
TrackerF deliberately avoided TrackerA's "More" hub / pinned-tab-bar pattern because
its 7 destinations still fit directly in a tab bar. That reasoning doesn't carry
over here: Phase 1 alone already has ~10 primary destinations (Dashboard, Calendar,
Wedding, Checklist, Budget, Vendors, Venue Comparison, Guests, Seating, Wedding
Party), and the 33-tab source spec makes it certain — not speculative — that this
keeps growing across phases. So the "More" hub was ported from TrackerA
**pre-emptively**, at fork time: `src/features/more/MoreScreen.tsx`, `nav.tsx`'s
`TAB_BAR_ROUTES`/`MORE_HUB_ITEMS` split. Desktop `Sidebar.tsx` shows every
destination (grouped by section); mobile `TabBar.tsx` pins Dashboard/Checklist/
Budget/Guests + a "More" tile for everything else. When a later phase adds new
screens, add them to `nav.tsx`'s `NAV` list and decide whether they belong in the
4 pinned tab-bar slots or the More hub — don't grow the pinned set casually, that's
exactly the crowding TrackerA's pattern exists to avoid.

## Architecture map
This app has **32 IndexedDB collections / Sheet tabs** and **~35 nav
destinations**. The map below groups `features/` by the same 10 categories
`nav.tsx` uses rather than listing all ~37 screen folders flat.
```
src/
  lib/
    types.ts          EVERY domain type lives here: Task, Expense, Room, Guest,
                       Vendor, VenueOption, WeddingPartyMember, AislePosition,
                       Contributor, RegistryItem, PartyGift, StationeryItem,
                       MoodboardImage, DecorItem, FlowerArrangement, AttireItem,
                       AccommodationBooking, TransportBooking, ScheduleItem,
                       MusicItem, PackingItem, ShotListItem, MenuItem,
                       OccasionProfile, GiftReceived, Appointment, VendorQuestion,
                       CalendarEntry, VendorCandidate, EmergencyContact, Speech,
                       FloorPlanElement, the shared Occasion union, Priority,
                       TaskStatus, Settings (incl. the wedding + couple profile)
                       + every DEFAULT_*/status-union export. Read this file
                       FIRST before touching any screen — every field name you
                       need is here, and every collection's doc comment explains
                       its relationship to sibling collections (what's shared via
                       an `occasion` tag, what's a genuine FK, what's free text).
    schema.ts          SINGLE SOURCE OF TRUTH for Sheet tabs/columns + row
                       (de)serializers — one `TAB.X`/`HEADERS[...]`/`xToRow`/
                       `rowToX` group per collection in types.ts, same order.
    dates.ts           ALL date math (plain ISO yyyy-mm-dd; times are separate "HH:mm" fields)
    calendarLayout.ts  generic multi-day date-range lane-packing algorithm — kept
                       from TrackerF but still UNUSED (Calendar uses single-day
                       markers); available via its `DateRanged` generic if a
                       future pass wants multi-day bars again.
    seating.ts          pure seat-geometry math for the Seating floor plan (no
                       DOM, no eventId/occasion dependency) — unchanged from TrackerF.
                       `FloorPlanElement` (venue landmarks — Dance Floor, DJ Booth,
                       Bar, etc.) reuses `Room`'s own x/y-percentage drag positioning
                       directly in SeatingScreen.tsx rather than through this file —
                       it has no seats, so none of this module's geometry applies.
    id.ts               newId() (nanoid) / nowIso()
    db.ts               IndexedDB: one object store per collection (see
                       `ALL_COLLECTIONS` for the authoritative list — 32 as of
                       this build) + the shared "kv" store for Settings.
                       `DB_VERSION` is at 7; bump it and extend the `upgrade()`
                       loop's collection list whenever a new store is added.
    sync.ts             Sheets pull / push-all / debounced flush / connect —
                       rewired to all 32 collections via `SYNC_TABS`/
                       `COLLECTION_TAB`/`tabValues()`'s switch/`pull()`'s parse
                       list. `TAB_RENAMES` is intentionally empty (Wedding
                       Planner's first shipped tab-name scheme).
    google/
      auth.ts           GIS token client (drive.file scope ONLY)
      sheets.ts         REST wrapper: create / batchGet / writeTab (clear+update)
    ui.ts               category/priority/task-status/vendor-status/RSVP colors,
                       money/pct formatters, venueOptionTotal()
    sample.ts           first-run sample data: one wedding's worth of every
                       collection — see its `Seed` interface for the full list
    access.ts           Etsy access-code gate + brute-force throttle
    demo.ts             demo-mode flag (memory-only sample data, never persisted)
    config.ts           DB_NAME/VERSION, APP_VERSION/BUILD_SHA
  stores/                one `useX.ts` zustand store per collection, ALL via the
                       generic `createCrud` factory in `crud.ts` (a one-liner
                       each — see any of them, e.g. `useRegistry.ts`, for the
                       template) — 28 total, matching `db.ts`'s `ALL_COLLECTIONS`.
                       Plus: useSettings, useSync, useConfirm, useToast,
                       useInstall, useLiveFeed (shared rotating-feed pool behind
                       LiveTicker/Sidebar), useLiveTicker, useCoachTour,
                       bootstrap.ts (hydrate + seed + reset — every function in
                       here touches all 28 collection stores, so it's the
                       longest file in the app; that's expected, not a smell).
  components/            ProgressRing, Charts (Donut/Bars/GroupedBars/StatusBar),
                       BottomSheet, Chip, Segmented, Checkbox, Toggle, EmptyState,
                       CountUp, TabBar, Sidebar, Header, LockGatedButton,
                       DemoBanner, ReconnectBanner, UpdatePrompt, ConfirmDialog.tsx,
                       Toast.tsx, LiveTicker, CoachTour, PageTourButton, icons.tsx
                       (every screen's icon lives here — search by `IconX` name
                       before assuming a new icon needs adding)
  features/              one folder per screen, each a `*Screen.tsx` (+ a
                       `*Sheet.tsx` add/edit BottomSheet for anything with real
                       CRUD) following the SAME established pattern throughout —
                       `VendorsScreen.tsx`/`VendorSheet.tsx` is the cleanest
                       reference template. Grouped here by nav category
                       (`nav.tsx`'s `NAV` groups):
    Overview:            dashboard/, calendar/ (+ Appointments/Extra-Entries
                       overlay), wedding/ (profile + Couple Profile), weddingdayguide/
                       (printable summary, read-only, composes many stores + an
                       inline-editable Emergency Contacts section)
    Budget & Vendors:    budget/ (+ Contributors, Payment Progress by Vendor),
                       vendors/, venues/ (Venue Comparison — venue-specific, rich
                       fee breakdown), vendorComparison/ (general Vendor
                       Comparison — any category, "mark winner" pre-fills a new
                       Vendor), appointments/, vendorQuestions/
    Guest Management:    guests/, seating/ (+ FloorPlanElement — draggable venue
                       landmarks like Dance Floor/DJ Booth/Bar rendered on the same
                       canvas as Room guest tables, no seats of their own),
                       weddingParty/ (+ Aisle Order), registry/, partyGifts/
    Planning:            tasks/ (Checklist), schedule/ (Itinerary & Activities —
                       ONE collection, `ScheduleItem`, with a `kind` split
                       instead of two near-identical tabs), packing/, shotlist/,
                       menu/ (Food & Drinks)
    Decor & Aesthetics:  moodboard/, decor/, flowers/, attire/
    Logistics:           accommodation/, transportation/
    Stationery:          stationery/, savethedate/ (card-preview UI, no new
                       collection — reads the Wedding profile + Guest.saveTheDateSent)
    Entertainment:       music/, speeches/ (Speeches & Readings — a `Speech`
                       covers both toasts and ceremony readings, same shape;
                       reorder via the same swap-adjacent-`order` pattern as
                       Wedding Party's Aisle Order)
    Pre-Wedding:         preWedding/ — EngagementScreen/BridalShowerScreen/
                       BacheloretteScreen are thin wrappers around one shared
                       internal `OccasionPlannerScreen` component, each hardcoding
                       its own `Occasion` value; composes `OccasionProfile` +
                       filtered Task/Expense/Guest views, no per-planner schema
    Post-Wedding:        honeymoon/ (same composed-view approach, reuses Expense/
                       PackingItem/AccommodationBooking tagged `occasion:
                       "Honeymoon"`), giftsReceived/
    (no group):           more/ (mobile "More" hub), settings/, privacy/
  nav.tsx                 SINGLE nav config: `NAV` (grouped, ~33 items across 10
                       groups), `ALL_NAV_ITEMS`, `TAB_BAR_ROUTES` (4 pinned mobile
                       destinations) / `MORE_HUB_ITEMS` (everything else)
  router.ts               tiny hash router (`Route` union lists every route)
  App.tsx                 shell: Sidebar (desktop) + Header + <main> + TabBar
                       (mobile) — one `{route === "x" && <XScreen />}` line per
                       destination; this file is the authoritative map of
                       route-id -> component file path/export name
tests/                    calendarLayout / schema / seating
```

## Google Sheet as database
- `schema.ts` defines every tab + column order. Row 1 is an app-written header.
- Records keyed by `id` (col A, nanoid) — NEVER by row position. Tolerate extra
  user columns, reordered/blank rows.
- Tabs (`schema.ts`'s `TAB`): **32 synced data tabs + Meta** — every collection in
  `db.ts`'s `ALL_COLLECTIONS` has a 1:1 tab. Don't hand-enumerate them here; `TAB`
  in `schema.ts` is the single source of truth and it WILL grow again.
- Setup lists (`Settings.helpers`, `expenseCategories`, `vendorCategories`,
  `guestTags`, `mealOptions`, `partyRoles`) are **local-only, per device** — same
  deliberate simplification TrackerF/TrackerA made for their own Setup lists; only
  the actual collection rows (which reference those lists by plain string, not id)
  are shared via the Sheet. No new Setup lists were added for the Phase 2-7
  collections — screens with a picklist-shaped field but no matching Setup list
  (e.g. `DecorItem.status`, `AttireItem.category`) use a hardcoded fixed union from
  `types.ts` instead (not user-editable); that was a deliberate scope call to avoid
  growing `SettingsScreen.tsx` for every new collection, not an oversight.
- Sync (`sync.ts`) is a direct port of TrackerF's (in turn TrackerA's) fixed sync
  engine — pull = batchGet all tabs → replace IndexedDB + stores; push is per-tab
  dirty tracking, a serialized push chain, push-before-pull on reconnect,
  `markDisconnected()` first. **Do not "simplify" any of this away** — see
  TrackerA's CLAUDE.md for the individual incident write-ups.

## Data flow for a mutation
store action → update in-memory state → `db.put(...)` (IndexedDB) → `useSync.touch(collection)`
→ if connected, debounced `pushDirty()` pushes just that tab to Sheets; else flash "Saved".

## Conventions
- Match the surrounding code's style. New screens: `features/<name>/<Name>Screen.tsx`,
  add the `Route` to `router.ts`, an entry to `nav.tsx`'s `ALL_NAV_ITEMS` (and decide
  pinned-tab-bar vs. More-hub placement), and a case in `App.tsx`.
- New persisted collection: add to `types.ts`, `schema.ts` (headers + serializers —
  new fields always APPENDED at the end of a tab's header row, never inserted
  mid-row, so an already-synced real Sheet's existing columns keep their meaning),
  `db.ts` (object store + `ALL_COLLECTIONS`, bump `DB_VERSION`), a store (via
  `createCrud` in `crud.ts` unless it needs bespoke logic), `bootstrap.ts`
  (load + seed + reset), and `sync.ts` (`tabValues`/`COLLECTION_TAB`/`pull`).
- Icons: import from `components/icons.tsx`.
- Money via `ui.ts`'s `money()`. Colors via `categoryColor()`/`guestTagColor()`/
  `PRIORITY_COLOR`/`TASK_STATUS_COLOR`/`VENDOR_STATUS_COLOR`/`RSVP_COLOR`.
- Occasion-taggable records (`Task`, `Expense`) use `""` for "general/unscoped", not
  a separate boolean — filter UIs should offer a "General" option alongside
  `OCCASIONS`/`OCCASION_LABEL`.
- **Never use the native `window.confirm()`/`window.alert()`** — use
  `confirmDialog()` (`src/stores/useConfirm.ts`) and `useToast`
  (`src/stores/useToast.ts`).

## Commands
```
npm install
npm run dev        # dev server on port 5522 (fixed — see vite.config.ts)
npm test           # vitest — keep green before finishing a phase
npm run build      # static output in dist/
npx tsc --noEmit   # typecheck (must be clean)
```

## Quality gates before calling a phase done
1. `npm test` green (calendarLayout, schema, seating). 2. `tsc --noEmit` clean.
3. `npm run build` succeeds. 4. No emojis in UI, no SVG/library charts.

## Status / roadmap
**Everything is built.** All 33 tabs of the primary source spec, plus every
closeable gap found against THREE further independent reference products (a
second 26-tab spreadsheet, a third Canva-template printable binder, and a
fourth, another Canva-style printable binder), are implemented and green
(`tsc`/`npm test`/`npm run build`). See `TODO.md`'s "Status" section for the
full breakdown by original phase, and its "Deferred by deliberate choice"
section for the handful of things NOT built on purpose (a "Priorities" tab
whose shape was never clear from the available reference, multi-installment
vendor payment schedules — now flagged three times, worth prioritizing next,
auto-seating linked guests together, Ceremony seating's different geometry,
Destination Maps, and static "Conversation Starter" content) — read that
section before assuming any of those are simple oversights to fix blindly.

Google Sheets sync code is complete but the app is **not connected yet** — no
`.env`. Connecting is the top-priority open task, same as every sibling app was
at this stage. The other real open item is **bundle size** — `npm run build` now
warns past the 500KB chunk threshold with ~33 screens in one SPA bundle; a
route-level code-splitting pass (see TODO.md's "Known rough edges") is worth
doing before this goes in front of real users on slow connections.
