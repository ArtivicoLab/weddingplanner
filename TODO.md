# TODO / Roadmap

## Status, 2026-07-28
**All 33 tabs of the primary source spec, plus every closeable gap found across
SEVEN further independent reference products (two of them — a fifth and, in
most respects, a sixth — found no new schema-level gaps), are now built.**
`npx tsc --noEmit`, `npm test` (32/32), and `npm run build` are all green.
This covers what was originally scoped as Phase 1 (Core planner) through Phase
7 (Post-Wedding), plus general Vendor Comparison, Emergency Contacts, Speeches
& Readings, and Floor Plan Elements — see CLAUDE.md's "Data model" section for
the full architecture, and git history / session notes for the incremental
build order if that ever matters.

## Full-app audit and grade, 2026-07-28
A full test-and-grade pass: `npx tsc --noEmit`, `npm test` (32/32), `npm run build`,
plus a 6-dimension audit (schema wiring end-to-end, screen-by-screen CRUD
correctness across every `features/` folder, routing/nav completeness, sync
architecture invariants + a full read of `sample.ts`, and test/accessibility
coverage) with every finding independently re-verified against the real code
before being trusted. Two real bugs were caught and fixed BEFORE the audit even
started (a broken build from an in-progress hand-edit — see below), and the
audit itself surfaced 6 further findings, all 6 confirmed real, 6 of 6 fixed or
contained this same pass.

**Grade: B+ / A-** at the time of the audit; **Coach Tour content gap closed
the same day** (see "Coach Tour content pass" below) — the remaining item
holding this back from a straight A is now just the thin test coverage (7 of
32 collections have a round-trip test). Feature completeness and architectural
consistency were already excellent — the schema-wiring audit (the highest-risk
category: a field reordered between `HEADERS` and its serializer silently
corrupts Sheet data) found no new problems beyond the one already caught.

**Found and fixed this pass:**
1. **(Build-breaking, caught before the audit ran)** `sample.ts`'s reception
   seating grid had been reworked into a `headTable` + `guestTables[]` array
   (a 500-guest, 7x6-grid floor plan) but the guest-seeding code below it still
   referenced the old, now-deleted `familyTable`/`friendsTable`/`table4`
   consts — `npx tsc --noEmit` failed outright. Fixed by pointing those guests
   at `guestTables[0]`/`guestTables[1]`/`guestTables[2]`.
2. **`FloorPlanElementSheet`'s "Delete landmark" had no `confirmDialog()`** —
   unlike every other destructive action in the app, including `Room`'s own
   delete in the same file. A mis-tap permanently deleted a landmark with zero
   confirmation. Fixed: now goes through `confirmDialog()` first, same pattern
   as `deleteRoom()`.
3. **New landmarks all stacked at the exact same `(50, 50)` canvas position**
   instead of cascading like new `Room`s do (`nextRoomPosition`) — adding a
   second landmark perfectly overlapped the first with no visual sign a second
   one existed. Fixed: added `nextElementPosition()`, the same cascading idea
   as `nextRoomPosition`.
4. **Coach Tour is a silent no-op on the majority of the app's screens.**
   `CoachTour.tsx`'s `STEPS` array only has entries for `budget`, `calendar`,
   `dashboard` (implicit), `guests`, `seating`, `settings`, `tasks`, `vendors`,
   `venues`, and `weddingparty` — 26 other routes have zero steps: `accommodation`,
   `appointments`, `attire`, `bachelorette`, `bridalshower`, `decor`,
   `engagement`, `flowers`, `giftsreceived`, `honeymoon`, `itinerary`, `menu`,
   `moodboard`, `music`, `packing`, `partygifts`, `registry`, `savethedate`,
   `shotlist`, `speeches`, `stationery`, `transportation`, `vendorcomparison`,
   `vendorquestions`, `wedding`, `weddingdayguide`. Every one of the 23 of
   those with a `PageTourButton` opened a tour that computed zero steps and
   immediately closed itself — a real, confirmed instance of exactly the bug
   CLAUDE.md's own Coach Tour section warns about ("a `data-tour` attribute
   AND a matching STEPS entry — one without the other is a real, confirmed
   bug"), just at the scale of a whole screen having neither. Contained same
   pass: added `routeHasTourSteps(route)` (exported from `CoachTour.tsx`) and
   wired it into all THREE places a tour can be opened — `PageTourButton` now
   renders nothing on a contentless route, `Header.tsx`'s compass icon and
   `Sidebar.tsx`'s "Coach Tour: X" item are `disabled` with a "No tour
   available for this page yet" title. **Fully fixed later the same day** —
   see "Coach Tour content pass, 2026-07-28" below: all 26 routes now have
   real, authored `STEPS` content, so the disabled/hidden state from this fix
   should no longer ever trigger in normal use (it stays in place as a safety
   net for any future screen that ships a `PageTourButton` before its tour
   copy is written).
5. **Two guests (Sophia Wilson, Grace Kim) were pre-seated at a reception table
   despite `rsvp: "Pending"` and `invitationSent: false`** — internally
   contradictory demo data (a seat reserved for someone not even invited yet),
   inconsistent with every other Pending/uninvited guest in the same file
   (all left unseated). Fixed: unseated both, matching the pattern.
6. **Demo-mode sample data never tagged a single Task/Expense/Guest with the
   `Engagement`/`BridalShower`/`Bachelorette` occasions, and seeded no
   `OccasionProfile` for `Honeymoon` at all** — so 4 of the app's screens
   (Engagement, Bridal Shower, Bachelorette, Honeymoon planners) rendered
   almost entirely empty in demo mode, undercutting product principle 5
   ("shows sample data... so it looks alive"). Fixed: added 3 tasks, 4
   expenses, a Honeymoon `OccasionProfile`, a Honeymoon `AccommodationBooking`,
   2 Honeymoon `PackingItem`s, and widened several existing guests'
   `invitedTo` arrays (Sarah Williams now invited to all three sub-events as
   Maid of Honor; a few bride/groom-side family and friends to Engagement
   and/or Bridal Shower/Bachelorette) so all four screens now show real data.

**Confirmed correct, not a gap (the audit checked and found nothing wrong):**
routing/nav (every `router.ts` route has a matching `App.tsx` case and a
`nav.tsx`/`MoreScreen.tsx` entry — no dead or orphaned routes), sync
architecture invariants (`allowInteractive` has no default anywhere, the
`serialized()` push chain, `markDisconnected()` ordering, dirty-tab
persistence — all still exactly as CLAUDE.md documents), and end-to-end
collection wiring for all 32 collections (types.ts ↔ schema.ts field order ↔
db.ts ↔ sync.ts ↔ bootstrap.ts ↔ sample.ts) beyond the one bug already caught.

**Real follow-up work, not done this pass (scope was bigger than "fix in
place" — tracked here per the audit's own instructions):**
- ~~Author real Coach Tour `STEPS` content for the 26 routes listed in item 4
  above.~~ **Done same day** — see "Coach Tour content pass, 2026-07-28" below.
- **Round-trip test coverage is thin: only 7 of 32 collections** (`Task`,
  `Expense`, `Room`, `Guest`, `Vendor`, `VenueOption`, `WeddingPartyMember`)
  have a `schema.test.ts` round-trip case. The other 25 — `AislePosition`,
  `Contributor`, `RegistryItem`, `PartyGift`, `StationeryItem`,
  `MoodboardImage`, `DecorItem`, `FlowerArrangement`, `AttireItem`,
  `AccommodationBooking`, `TransportBooking`, `ScheduleItem`, `MusicItem`,
  `Speech`, `PackingItem`, `ShotListItem`, `MenuItem`, `OccasionProfile`,
  `GiftReceived`, `Appointment`, `VendorQuestion`, `CalendarEntry`,
  `VendorCandidate`, `EmergencyContact`, `FloorPlanElement` — have zero
  regression coverage guarding CLAUDE.md's "always append, never insert"
  column-order discipline. Manually verified all 25 are currently
  index-aligned correctly (not a live bug today), but the next mid-row column
  insertion mistake would ship silently. Highest-value to add first (most
  non-string fields, easiest place for an index slip to hide):
  `MenuItem`, `StationeryItem`, `VendorCandidate`, `ShotListItem`.
- **Printable per-table seating-chart cards** — already tracked above under
  "Deferred by deliberate choice."

## Coach Tour content pass, 2026-07-28
Closed the "Real follow-up work" item from the audit above the same day: authored
real `STEPS` entries in `src/components/CoachTour.tsx` for all 26 routes that had
none (`accommodation`, `appointments`, `attire`, `bachelorette`, `bridalshower`,
`decor`, `engagement`, `flowers`, `giftsreceived`, `honeymoon`, `itinerary`,
`menu`, `moodboard`, `music`, `packing`, `partygifts`, `registry`, `savethedate`,
`shotlist`, `speeches`, `stationery`, `transportation`, `vendorcomparison`,
`vendorquestions`, `wedding`, `weddingdayguide`). `STEPS` grew from 52 to 132
entries. `npx tsc --noEmit`, `npm test` (32/32), and `npm run build` all stayed
green throughout.

- **14 of those routes already had `data-tour` markup** on their screens
  (`accommodation`, `appointments`, `attire`, `decor`, `flowers`, `itinerary`,
  `moodboard`, `music`, `partygifts`, `registry`, `savethedate`, `stationery`,
  `transportation`, `vendorquestions`) — only `STEPS` content needed writing,
  no screen files touched.
- **The other 12 routes had zero `data-tour` attributes at all** — Engagement/
  BridalShower/Bachelorette (one shared `OccasionPlannerScreen.tsx`, tagged
  `occ-profile`/`occ-guests`/`occ-tasks`/`occ-expenses` and given three
  independent, occasion-flavored `STEPS` groups since each route opens its own
  tour off the same underlying component), `giftsReceived`, `honeymoon`,
  `menu`, `packing`, `shotlist`, `speeches`, `vendorComparison`, `wedding`, and
  `weddingdayguide` (`WeddingDayGuideScreen.tsx` — the printable day-of
  summary) all got 2-4 new `data-tour` attributes added to real, already-
  existing elements (a stats row, the add button, a filter, the main list),
  plus matching `STEPS` content.
- `MenuScreen.tsx` picked up an extra `data-tour="menu-stats"` (a "Final Menu
  Cost" stat) beyond what was originally scoped — added its matching step too
  rather than leaving an orphaned attribute, the same class of mismatch this
  whole pass exists to close.
- **A genuine concurrent-edit collision, caught and resolved**: while this
  authoring work was running, `CoachTour.tsx` was independently edited
  elsewhere with its own near-identical `STEPS` content for `menu`, `shotlist`,
  and the three occasion-planner routes (matching target keys and near-
  identical copy). Deduped down to one copy of each before integrating —
  `routeHasTourSteps()`'s per-route filter doesn't dedupe by `target`, so
  leaving both would have shown some steps twice in a row mid-tour. Verified
  with a scripted duplicate-key scan post-integration: zero unintended
  duplicates remain (the one intentional exception, `tasks-list` appearing
  twice under `route: "tasks"` with two different messages about the same
  element, predates this pass and is original, deliberate design).
- `PageTourButton`/`Header.tsx`/`Sidebar.tsx`'s `routeHasTourSteps()` gating
  (added in the full-app audit above) stays in place as a safety net — it now
  simply never triggers in normal use since every real route has content, but
  will still correctly hide/disable the trigger for any future screen that
  ships a `PageTourButton` before its tour copy is written, rather than
  silently doing nothing again.

What's covered, by original phase grouping (all built):
- **Phase 1 — Core planner**: Wedding profile (+ full Couple Profile), Dashboard,
  Calendar (+ Appointments/Extra Entries overlay), Checklist, Budget (+
  Contributors, Payment Progress by Vendor), Vendors, Venue Comparison, Guest List,
  Reception/Rehearsal Seating, Wedding Party (+ Aisle Order).
- **Phase 2**: Registry, Wedding Party Gifts, Stationery, Save the Date.
- **Phase 3**: Moodboard, Decor, Flowers, Attire & Makeup.
- **Phase 4**: Accommodation, Transportation, Music, Itinerary & Activities
  (merged into one `ScheduleItem` collection with a `kind` split, per the original
  plan — see `src/lib/types.ts`'s doc comment on `ScheduleItem`).
- **Phase 5**: Packing List, Photo & Video Shot List, Food & Drinks, Wedding Day
  Guide (a printable, `window.print()`-styled compiled summary: Couple, Key
  Contacts, Wedding Party, Aisle Order, Itinerary, and a Reception seating
  summary).
- **Phase 6**: Engagement/Bridal Shower/Bachelor(ette) planners — each a thin
  wrapper around a shared internal `OccasionPlannerScreen` component
  (`src/features/preWedding/`), composing a per-occasion `OccasionProfile` +
  filtered Task/Expense/Guest views, exactly as originally planned (no duplicated
  schemas).
- **Phase 7**: Honeymoon (reuses `Expense`/`PackingItem`/`AccommodationBooking`
  tagged `occasion: "Honeymoon"`, plus its own `OccasionProfile` row), Gifts &
  Thank You.
- **From the second (26-tab) reference product**: Appointments, Vendor Questions,
  Contributors + vendor payment tracking, richer Couple Profile.
- **From the third (Canva binder) reference product**: general Vendor Comparison
  (`VendorCandidate`, `src/features/vendorComparison/` — compares candidates in
  ANY category, not just venues; "mark as winner" pre-fills a new `Vendor` record
  rather than rewriting a single global field the way Venue Comparison's winner
  does), and Emergency Contacts (a small inline-editable section on the Wedding
  Day Guide, no separate nav destination).
- **From a fourth (another Canva-style binder) reference product**: Speeches
  (`Speech`, `src/features/speeches/` — who's toasting, in what order, with
  draft notes; reorder via the same swap-adjacent-`order` pattern as Aisle
  Order), `DecorItem.buyOrRent` widened to add "Borrow" (was Buy/Rent only),
  and `ShotListItem` gained an optional `photoUrl` (an inspiration-photo link
  per shot, shown as a thumbnail on `ShotListScreen.tsx`).
- **From a sixth reference product** (a labeled venue floor plan diagram):
  Floor Plan Elements (`FloorPlanElement`, rendered on `SeatingScreen.tsx`'s
  existing canvas — Dance Floor, DJ Booth, Bar, Cake Table, Buffet, Welcome
  Table, Entrance, Restroom, Fire Exit, Outlet, Other — draggable venue
  landmarks alongside `Room` guest tables, no seats of their own).

See the "Coverage check" history further down for what came from where.

## Deferred by deliberate choice, not oversight
Items explicitly NOT built because building them would have meant guessing at a
shape rather than following a clear spec — noted here so a future session doesn't
have to re-discover why they're missing:
- **"Priorities."** A "Getting Started" tab in the second (26-tab) reference
  product — its exact data shape was never clear from the available screenshots
  (likely a ranked list of what matters most: budget/guest count/venue/etc.,
  informing downstream budget-allocation decisions). Get a clearer reference (an
  actual screenshot of that tab) before building it — don't guess a schema from a
  title alone.
- **Multi-installment vendor payment schedules.** `Vendor.totalPaid` is one running
  number, not a dated list of individual payments (deposit, second payment, final
  balance, each with its own due date). If payment-due reminders matter later,
  this needs a real `payments: {date, amount, note}[]` shape (or a `VendorPayment`
  collection) — flagged by THREE independent reference products now (a "Payment
  Tracker" with Type/Total/Deposit/Final/Due columns showed up again in a fourth
  reference product), so probably worth prioritizing whenever this area gets
  revisited next. `Vendor` already has real data in every connected user's Sheet
  once this app is live — treat this as schema-evolution work (additive columns,
  see CLAUDE.md's "always append, never insert" convention), not a rewrite.
- **Ceremony seating** (rows of chairs + an aisle, as opposed to reception/
  rehearsal banquet tables) — a fourth reference product's "Ceremony Floor Plan"
  is a genuinely different visual paradigm from the round/square/rectangle TABLE
  model `lib/seating.ts`/`Room`/`SeatingScreen.tsx` are built around. Don't force
  ceremony seating into that model — if this matters later, it's a separate
  seat-geometry function (a grid of rows, not a table shape) and probably a
  separate screen, not a third `Room.occasion` value.
- **"Conversation Starter for Couple"** (a fourth reference product's bonus item)
  — pre-written discussion prompts for the couple. This is static editorial
  content, not planner data with a schema — out of scope for this app entirely,
  not just deferred. If it ever gets added, it belongs as a content page (like a
  help/FAQ screen), not a new collection.
- **"Seat linked/anchor guests together"** on Seating — auto-seating couples/
  families as a block. Nothing in `Guest`/`Room` tracks a "seat these guests
  together" relationship; would need a `linkedGuestIds`/`groupId` field on `Guest`
  plus a Seating UI affordance. Not built.
- **Destination Maps** (a third reference product's Day-of Wedding Binder item) —
  literal map images/directions for a destination wedding. Skipped outright, not
  just deferred: this is a static, no-backend app with no image/map hosting
  capability, and there's no existing precedent elsewhere in the app to extend.
- **"Roles & Responsibilities" / per-person timeline views** (Bride's Timeline,
  Family's Timeline, Guests' Timeline, etc. — also from the third reference
  product). These are all groupings/filtered views of data that already exists
  (`ScheduleItem.personInCharge`, `WeddingPartyMember.duties`) — not missing data,
  just a display mode the Itinerary & Activities screen doesn't currently offer
  (group-by-person instead of group-by-kind/occasion). Worth adding as a view
  toggle on `ScheduleScreen.tsx` if it turns out to matter, not a new collection.
- **"Countdown Checklist by Month"** grouping on the Checklist screen — bucketing
  tasks by "12+ months before," "10-12 months before," etc. (computed from
  `Task.dueDate` vs. `Settings.weddingDate`, not new data) instead of (or in
  addition to) the current Needs-attention/Coming-up/Scheduled triage. Same
  category as the item above: a display-mode idea, not a gap.
- **Printable per-table seating-chart cards** (a sixth reference product's
  round-table guest-name diagram) — a static, print-styled view listing each
  table's seated guests in order, one card per table, in the same
  `@media print` spirit as `WeddingDayGuideScreen.tsx`. No new data needed
  (`Room` + `Guest.receptionSeatIndex`/`rehearsalSeatIndex` already have
  everything); this is a display/print mode for `SeatingScreen.tsx`, not a gap.

## Known rough edges (from the Phase 2-7 build, not blocking)
- **Bundle size**: `npm run build` now warns about a >500KB JS chunk (up from
  ~385KB before this build). With ~33 screens now in one SPA bundle, this is
  expected, not a regression — but worth a code-splitting pass (route-level
  `React.lazy()` + dynamic `import()`, see Vite's own guidance in the build
  warning) before this ships to real users on slow connections. Not done here to
  keep this build's diff about features, not a performance refactor.
- **Pre-Wedding planners and Honeymoon don't pre-fill occasion on add.**
  `TaskSheet.tsx`/`ExpenseSheet.tsx` don't currently accept a `defaultOccasion`
  prop, so the Engagement/Bridal Shower/Bachelorette/Honeymoon screens show
  filtered read-mostly views of Tasks/Expenses with a link out to the main
  Checklist/Budget screens to add new ones, rather than a pre-scoped add button.
  Adding that prop to both sheets (mirroring `GuestSheet`'s `defaultEventId`
  pattern from the old Event Planner) would close this — small, contained,
  deliberately deferred to keep this build's screen count from growing further.
- **Accommodation/Packing List screens filter OUT Honeymoon-tagged rows by
  default** (their primary view is the wedding's own room block/packing list),
  while the Honeymoon screen reads the same two stores filtered to ONLY
  Honeymoon-tagged rows. This is by design (see `types.ts`'s doc comments on
  `AccommodationBooking`/`PackingItem`), not a bug — just worth knowing both
  screens read from the same IndexedDB store with opposite filters.

## Known limitations (by design, not bugs)
- The access-code gate is a soft, client-side UX gate, not real license
  enforcement — see CLAUDE.md's "Access-code gate" section.
- Setup lists (helpers, expense/vendor categories, guest tags, meal options,
  party roles) are per-device; only the actual data rows are shared via the Sheet.
- Google Sheets sync is fully implemented but not connected — no `.env` yet (see
  CLAUDE.md's "What this is" section for the connection steps).
- Every photo-URL field (Moodboard, Decor, Flowers, Attire, Shot List, Venue
  Comparison) accepts a pasted external URL OR a device photo uploaded straight
  to the couple's own connected Google Drive (client-side resized/compressed
  first, capped at 5MB after compression) — see `components/ImageUrlField.tsx`
  and `lib/google/drive.ts`. The device-upload option only appears once Google
  is connected; a plain URL always works either way. This is still a static,
  no-backend app — Drive (not our own server, not the Sheet cell) is where the
  image bytes actually live.

## Coverage-check history (why the roadmap looked the way it did along the way)
Kept for context — later sessions can skip this if the "Status" section above
already answers their question.

**First pass, 2026-07-28** — audited the primary 33-tab/8-category source spec
against the initial Phase 1 build. One gap found and fixed: Food & Drinks had been
dropped from the original phase plan entirely.

**Second pass, 2026-07-28** — a further batch of source screenshots (Wedding Day
Binder, a second Wedding Party panel, Itinerary/Activities/Music, Pre-Wedding
Celebrations) confirmed everything was already roadmapped except **Aisle Order**
(a Wedding Party sub-feature, not a separate tab), built immediately since Wedding
Party had already shipped.

**Third pass, 2026-07-28** — a second, independent Etsy wedding-planner product
(26 tabs, different category boundaries) was checked for gaps. Closed immediately
(small, touched already-shipped screens): a richer Couple Profile, and
Vendor/Contributor payment tracking. Roadmapped at the time, now built in this
session: Appointment Tracker, Vendor Questions, Extra Entries/Calendar filtering.
Still deferred (see "Deferred by deliberate choice" above): generalized Vendor
Comparison, "Priorities."

**Fourth pass, 2026-07-28 — "finish the roadmap"**: everything remaining from
Phases 2-7 (19 more collections, ~22 more screens) built in one session, using 3
parallel batches against a data layer (types/schema/db/stores/sync/bootstrap/nav/
router/App wiring) built and verified once up front to keep all 3 batches
conflict-free. Also fixed a real design-system violation caught along the way:
`IconWedding` was a literal `Heart` icon, contradicting this app family's own "no
literal hearts anywhere in the UI" rule (see CLAUDE.md's Design section) — swapped
for `Sparkles`.

**Fifth pass, 2026-07-28** — a THIRD, entirely different reference product (a
Canva-template printable/digital wedding binder, not a Google Sheet — different
medium, still useful to mine for feature gaps per the established pattern) was
checked. Most of its content mapped cleanly onto what was already built. Two
genuine gaps closed immediately: generalized Vendor Comparison (flagged a THIRD
time across three independent sources — no longer defensible to defer, so this
time it was built rather than re-deferred) and Emergency Contacts / "Who to
Call." Everything else from this pass was either already covered (Ceremony
Entrance = Aisle Order, Vendor Q&A = `VendorQuestion`, Gift List = Registry) or
turned out to be a display-mode idea rather than missing data (Roles &
Responsibilities, per-person timelines, Countdown-by-month) — see "Deferred by
deliberate choice" above. One item skipped outright: Destination Maps (no
image/map hosting in a static app).

**Sixth pass, 2026-07-28** — a FOURTH reference product (another Canva-style
printable/digital "Wedding Day Binder," 130+ pages) was checked. The large
majority of its ~40 named pages were already covered (Who to Call = Emergency
Contacts, Vendor/Wedding Party contacts = existing phone fields, Set-up
Schedule/every Timeline variant = `ScheduleItem` filtered views, Bridal/Groom
Suite + Emergency Kit checklists = `PackingItem` categories, Videographer Shot
List = `ShotListItem` categories, Ceremony Entrance = Aisle Order, Guide
Questions to Vendor = `VendorQuestion`). Three real, small gaps closed: **Wedding
Speeches** (new `Speech` collection + screen — flagged clearly enough, with a
specific MC/Best Man/Maid of Honor/parents structure, to build with confidence
rather than guess), `DecorItem.buyOrRent` widened to include "Borrow" (the
reference explicitly splits decor into Borrowed/Rentals/Bought, a third state
the existing Buy/Rent union couldn't represent), and an optional `photoUrl` on
`ShotListItem` (inspiration reference photos per shot). Two items newly flagged
as deferred: Ceremony seating (a fundamentally different geometry than the
existing table-based Seating model — don't force it in) and "Conversation
Starter for Couple" (static editorial content, not planner data — out of scope,
not just deferred). The vendor-payment-schedule gap was reinforced a third time
(a literal "Payment Tracker" with Deposit/Final/Due columns) — still deferred,
but climbing the priority list fast.

**Seventh pass, 2026-07-28** — a FIFTH reference product (a single-page, simple
printable "Wedding Planner" — one A4 sheet, not a multi-tab spreadsheet or
binder) was checked. **No new gaps** — every field on it already maps onto an
existing collection: Guest List counts (Total/Accepts/Declines/Pending) =
Guest RSVP stats, Venue/Vendors (Planner, Caterer, Florist, Photographer, DJ,
Videographer, Stationery) = `Vendor` rows by category, Ceremony
Officiant/Music = `Vendor`(Officiant)/`MusicItem`, Reception Menu/Bar/Cake =
`MenuItem`, Dress = `AttireItem` (or a `Vendor` row, category "Dress"),
Flowers = `FlowerArrangement`, Timeline = `ScheduleItem`, Checklist = `Task`.
One nuance worth recording: the reference's **Ceremony "Readings"** field
(someone reading a passage/poem during the ceremony) maps cleanly onto the
`Speech` collection built in the previous pass — a reading is structurally
identical to a toast (speaker + role + notes). Closed with a one-line change
rather than new schema: added "Officiant" and "Reading" to `SpeechSheet.tsx`'s
role suggestions, and renamed the screen's heading to "Speeches & Readings" so
this dual purpose is visible rather than assumed. This pass is a good sign the
app's generic collections (`Vendor`, `AttireItem`, `ScheduleItem`, `Speech`)
have enough real-world coverage that a genuinely new, simple reference product
no longer surfaces new gaps — five independent sources checked, coverage is
converging.

**Eighth pass, 2026-07-28** — a SIXTH batch was checked, three unrelated items
at once: a "PlanRightCo" digital wedding notebook product page (Transport/
Outfit/Decoration/Expenses tracking pages plus dozens of generic blank
note-paper styles), a round-table guest-name seating chart diagram (8 numbered
tables, 4 name slots per side), and a labeled "Example Floor Plan" showing a
real venue layout (numbered guest tables 1-12 alongside Buffet Tables, DJ
Booth, Dance Floor, Cake Table, Bar, Welcome Table, a "Seating Chart" sign, a
Guests-Enter arrow, Fire Exit, Outlets, and Bathrooms).

- **PlanRightCo's tracking pages**: all already covered — Hotels & Transport =
  `AccommodationBooking`/`TransportBooking`, Bridal Shower Budget/Timeline =
  `OccasionProfile`(BridalShower) + `Expense`/`Task`/`ScheduleItem` filtered by
  occasion, "Outfit Menu" (Dress Comparison + Groom's Attire) = `VendorCandidate`
  (category "Dress" — the general Vendor Comparison tool built in the third
  pass already covers side-by-side dress-option comparison) + `AttireItem`,
  Decoration = `DecorItem`, "Honeymoon Vendor"/"Vendor Contact List" = `Vendor`
  (category is free text suggested from `Settings.vendorCategories`, not a
  hard-coded union, so "Travel Agent" needs no schema change). The dozens of
  generic blank note-paper styles (lined/dotted/grid/Cornell/etc.) are pure
  digital-notebook stationery, not planner data — out of scope for a structured
  app the same way "Conversation Starter" was ruled out in the fourth pass.
- **Round-table seating diagram**: no new gap — this is a print/reference
  LAYOUT of data that already exists in full (`Room` shape "rectangle" or
  "round" + `Guest.receptionSeatIndex`/`rehearsalSeatIndex`). Confirms the
  existing model, doesn't extend it. A literal printable per-table guest-name
  card view (vs. the current interactive drag-drop canvas) would be a nice
  polish someday — noted below, not built now, since `WeddingDayGuideScreen.tsx`
  already covers the "printable summary" need in general.
- **Example Floor Plan — the one real, closed gap**: the labeled venue layout
  annotates things that are NOT guest tables and that `Room` structurally
  can't express (a `Room` always has seats) — Dance Floor, DJ Booth, Bar, Cake
  Table, Buffet Table, Welcome Table, an entrance, restrooms, a fire exit,
  outlets. **Closed**, not deferred: added a new `FloorPlanElement` collection
  (`src/lib/types.ts`) — `occasion` (Reception/Rehearsal, same split as
  `Room`), a fixed `kind` union (`FLOOR_PLAN_ELEMENT_KINDS`), a free-text
  `label` (used only when `kind === "Other"`), and `x`/`y` canvas percentages
  positioned/dragged exactly like a `Room`. Rendered as a small icon+label
  marker (`.floorplanel` in `base.css`) on the same `SeatingScreen.tsx` canvas
  as `Room`s, in its own pass so it stays visually secondary to tables (no
  shadow, dashed outline) rather than competing with them. New "Add Landmark"
  button opens `FloorPlanElementSheet` (kind picker as a chip grid + label
  field for "Other"). `db.ts` bumped to `DB_VERSION = 7`.

Still not built (added to "Deferred by deliberate choice" above): a literal
printable per-table seating-chart card view. Across all eight coverage-check
passes so far, only two ever surfaced a real, schema-level gap (the fourth —
Speeches — and this eighth — Floor Plan Elements); every other pass confirmed
the existing model rather than extending it — coverage is genuinely
converging, not just going quiet.
