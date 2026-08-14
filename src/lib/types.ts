// Domain types — mirror the Google Sheet schema (see schema.ts).

// Six-level scale (not the usual five) to match the reference product's own
// Priority legend: Very High, High, Medium, Low, Very Low, On Hold.
export type Priority = "VeryHigh" | "High" | "Medium" | "Low" | "VeryLow" | "OnHold";
export const PRIORITIES: Priority[] = ["VeryHigh", "High", "Medium", "Low", "VeryLow", "OnHold"];

export type TaskStatus = "NotStarted" | "InProgress" | "Review" | "OnHold" | "Cancelled" | "Complete";
export const TASK_STATUSES: TaskStatus[] = [
  "NotStarted",
  "InProgress",
  "Review",
  "OnHold",
  "Cancelled",
  "Complete",
];

/**
 * Which occasion around the wedding a Task/Expense/Room/Guest invite belongs
 * to. Phase 1 only exercises "Reception"/"Rehearsal" (Seating) and lets Tasks/
 * Expenses optionally tag any value including "" (general, no occasion) —
 * the full set exists now so Phase 6 (Engagement/Bridal Shower/Bachelorette
 * planners) and Phase 7 (Honeymoon) don't need a schema migration later, see
 * TODO.md.
 */
export type Occasion =
  | "Engagement"
  | "BridalShower"
  | "Bachelorette"
  | "Rehearsal"
  | "Reception"
  | "Wedding"
  | "Honeymoon";
export const OCCASIONS: Occasion[] = [
  "Engagement",
  "BridalShower",
  "Bachelorette",
  "Rehearsal",
  "Reception",
  "Wedding",
  "Honeymoon",
];
export const OCCASION_LABEL: Record<Occasion, string> = {
  Engagement: "Engagement",
  BridalShower: "Bridal Shower",
  Bachelorette: "Bachelor(ette)",
  Rehearsal: "Rehearsal",
  Reception: "Reception",
  Wedding: "Wedding Day",
  Honeymoon: "Honeymoon",
};

/** A checklist item (Wedding Checklist). `occasion` "" = general, not tied to a specific occasion. */
export interface Task {
  id: string;
  task: string;
  priority: Priority;
  status: TaskStatus;
  dueDate: string; // ISO yyyy-mm-dd, "" allowed
  assignedTo: string;
  occasion: Occasion | "";
  notes: string;
  createdAt: string;
  updatedAt: string;
}

/** A single expense line (Wedding Budget). `occasion` "" = general. */
export interface Expense {
  id: string;
  date: string; // ISO yyyy-mm-dd
  amount: number;
  category: string; // "" allowed, picklist lives in Settings.expenseCategories
  occasion: Occasion | "";
  details: string;
  createdAt: string;
  updatedAt: string;
}

export type RoomShape = "round" | "square" | "rectangle";

/**
 * A room (a table/pod of seats) on the wedding's Seating Chart. Seats around
 * it are computed, not stored — see lib/seating.ts's seatPositions(shape,
 * seats). `x`/`y` are percentages (0..100) of the seating canvas.
 * `occasion` splits rooms into two independent seating charts — Reception
 * and Rehearsal — since the reference product tracks them as separate tabs.
 */
export interface Room {
  id: string;
  name: string; // "Table 1", "Head Table"
  shape: RoomShape;
  seats: number; // total seat count
  x: number; // 0..100, canvas position
  y: number; // 0..100, canvas position
  occasion: "Reception" | "Rehearsal";
  createdAt: string;
  updatedAt: string;
}

/**
 * A non-seating landmark on the Seating floor plan — the Dance Floor, DJ
 * Booth, Bar, Cake Table, Buffet, Welcome/Gift Table, Entrance, restrooms,
 * fire exits, outlets. A sixth reference product's "Example Floor Plan"
 * showed a real venue layout annotated with these alongside numbered guest
 * tables — something `Room` can't express since a Room always has seats.
 * Positioned the same way a `Room` is (x/y percentages of the seating
 * canvas) and split by `occasion` the same way, but carries no seats/guests
 * — purely a visual landmark, drag-to-reposition only, see TODO.md.
 */
export type FloorPlanElementKind =
  | "DanceFloor"
  | "DjBooth"
  | "Bar"
  | "CakeTable"
  | "BuffetTable"
  | "WelcomeTable"
  | "GiftTable"
  | "Entrance"
  | "Restroom"
  | "FireExit"
  | "Outlet"
  | "Other";
export const FLOOR_PLAN_ELEMENT_KINDS: FloorPlanElementKind[] = [
  "DanceFloor",
  "DjBooth",
  "Bar",
  "CakeTable",
  "BuffetTable",
  "WelcomeTable",
  "GiftTable",
  "Entrance",
  "Restroom",
  "FireExit",
  "Outlet",
  "Other",
];
export const FLOOR_PLAN_ELEMENT_LABEL: Record<FloorPlanElementKind, string> = {
  DanceFloor: "Dance Floor",
  DjBooth: "DJ Booth",
  Bar: "Bar",
  CakeTable: "Cake Table",
  BuffetTable: "Buffet Table",
  WelcomeTable: "Welcome Table",
  GiftTable: "Gift Table",
  Entrance: "Entrance",
  Restroom: "Restroom",
  FireExit: "Fire Exit",
  Outlet: "Outlet",
  Other: "Other",
};

export interface FloorPlanElement {
  id: string;
  occasion: "Reception" | "Rehearsal";
  kind: FloorPlanElementKind;
  label: string; // custom text — only shown/used when kind === "Other"
  x: number; // 0..100, canvas position
  y: number; // 0..100, canvas position
  createdAt: string;
  updatedAt: string;
}

export type RsvpStatus = "Pending" | "Yes" | "No";

/**
 * A guest. The guest record is the ONLY source of truth for seat occupancy —
 * there is no separate "seat" entity to keep in sync. Reception and
 * Rehearsal are independent seating charts, so occupancy is tracked as two
 * separate pairs: `receptionRoomId`/`receptionSeatIndex` and
 * `rehearsalRoomId`/`rehearsalSeatIndex`. "" roomId = unseated for that
 * occasion; seatIndex is meaningless while its roomId is "".
 */
export interface Guest {
  id: string;
  name: string;
  receptionRoomId: string; // "" = unseated
  receptionSeatIndex: number;
  rehearsalRoomId: string; // "" = unseated
  rehearsalSeatIndex: number;
  rsvp: RsvpStatus;
  mealPreference: string;
  guestTag: string; // side/relation, from Settings.guestTags
  isChild: boolean;
  saveTheDateSent: boolean;
  invitationSent: boolean;
  invitedTo: Occasion[]; // which occasions this guest is invited to
  phone: string;
  email: string;
  address: string;
  arrivalTime: string; // "HH:mm", "" = not set
  // Whether this guest has actually checked in, distinct from `arrivalTime`
  // (their scheduled/expected time). Toggled by hand — the app has no way to
  // detect a real-world arrival on its own.
  arrived: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type VendorStatus = "Researching" | "Contacted" | "Booked" | "Confirmed" | "Declined";
export const VENDOR_STATUSES: VendorStatus[] = ["Researching", "Contacted", "Booked", "Confirmed", "Declined"];

/** A vendor being tracked or booked for the wedding (Vendor Selection). */
export interface Vendor {
  id: string;
  category: string; // from Settings.vendorCategories
  name: string;
  phone: string;
  email: string;
  website: string;
  packageNotes: string;
  cost: number; // contract price
  totalPaid: number; // running total paid so far; remaining = cost - totalPaid
  status: VendorStatus;
  rating: number; // 0..5, 0 = not rated
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type IndoorOutdoor = "Indoor" | "Outdoor" | "Both";

/**
 * A candidate venue being compared before booking (Venue Comparison) —
 * distinct from `Vendor`: this is a pre-decision side-by-side tool, not a
 * booked vendor. Marking `isWinner` copies name/address into the Settings
 * wedding-profile venue fields (see stores/useVenueOptions.ts).
 */
export interface VenueOption {
  id: string;
  name: string;
  photoUrl: string;
  website: string;
  phone: string;
  email: string;
  address: string;
  capacity: number;
  indoorOutdoor: IndoorOutdoor;
  exclusiveUse: boolean;
  venueFee: number;
  siteFee: number;
  ceremonyFee: number;
  receptionFee: number;
  setupFee: number;
  cleanupFee: number;
  serviceCharge: number;
  foodAndDrinks: number;
  alcohol: number;
  cakeCuttingFee: number;
  isWinner: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type WeddingSide = "Bride" | "Groom";

/** A member of the wedding party (Wedding Party) — own collection, distinct
    from the general Guest List, since it carries duties/gift-idea fields the
    reference product tracks on a separate tab. `guestId` links this record to
    the SAME person's Guest record (empty = not linked, e.g. someone not yet
    added as a guest) — a wedding party member still needs an RSVP and an
    actual seat like anyone else, and without this link that would live on a
    second, disconnected "copy" of the same person instead of the one real
    Guest record the rest of the app (Seating, RSVP tracking) already
    manages. name/phone/email stay on this record too (not just derived from
    the guest) so a member can exist before they're added as a guest, or
    never be one at all (e.g. an officiant); when linked, the picker in
    WeddingPartySheet fills them in from the guest as a starting point, not a
    permanent mirror. */
export interface WeddingPartyMember {
  id: string;
  role: string; // from Settings.partyRoles
  name: string;
  side: WeddingSide;
  phone: string;
  email: string;
  duties: string;
  giftIdea: string;
  notes: string;
  guestId: string;
  createdAt: string;
  updatedAt: string;
}

/** One position in the ceremony processional (Aisle Order) — a sub-feature of
    Wedding Party in the source spec, not a separate top-level tab. Walks as a
    pair (e.g. a bridesmaid + groomsman), so each entry carries two role/name
    slots; either side can be left blank for a solo walker (e.g. the
    Officiant). `order` is the position in the walking sequence, 1-based —
    reordering just swaps `order` values, no separate list-position concept. */
export interface AislePosition {
  id: string;
  order: number;
  roleA: string;
  nameA: string;
  roleB: string;
  nameB: string;
  notes: string; // "anyone else?" — free text for anyone not already tracked
  createdAt: string;
  updatedAt: string;
}

/** Someone contributing money toward the wedding (the couple themselves,
    parents, etc.) and how much — feeds the Budget screen's Contributors
    chart, distinct from Vendor.totalPaid (money going OUT to vendors) since
    this tracks money coming IN toward the total budget. */
export interface Contributor {
  id: string;
  name: string;
  amount: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

// ==================== Phase 2 — Guest Management (rest) + Stationery ====================

export type RegistryStatus = "Wanted" | "Reserved" | "Purchased";
export const REGISTRY_STATUSES: RegistryStatus[] = ["Wanted", "Reserved", "Purchased"];

/** A gift the couple wants (Wedding Registry — a pre-wedding wish list),
    distinct from `GiftReceived` (Phase 7's post-wedding received-gifts log). */
export interface RegistryItem {
  id: string;
  item: string;
  store: string; // store/link, free text (may be a URL)
  price: number;
  purchasedBy: string; // guest name, free text — not a Guest FK
  status: RegistryStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type PartyGiftStatus = "Idea" | "Ordered" | "Given";
export const PARTY_GIFT_STATUSES: PartyGiftStatus[] = ["Idea", "Ordered", "Given"];

/** A gift for a wedding party member (Wedding Party Gifts) — distinct from
    `WeddingPartyMember.giftIdea` (a single free-text note): this is a real
    trackable gift with cost/status, and a member can have more than one. */
export interface PartyGift {
  id: string;
  weddingPartyMemberId: string; // FK into WeddingPartyMember
  item: string;
  cost: number;
  status: PartyGiftStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type DesignStatus = "NotStarted" | "InProgress" | "Completed";
export const DESIGN_STATUSES: DesignStatus[] = ["NotStarted", "InProgress", "Completed"];
export type PrintStatus = "NotNeeded" | "NotOrdered" | "Ordered" | "Printed";
export const PRINT_STATUSES: PrintStatus[] = ["NotNeeded", "NotOrdered", "Ordered", "Printed"];

/** A stationery item (Stationery Tracker) — save-the-dates, invitations,
    thank-you notes, etc., tracked through design and print separately. */
export interface StationeryItem {
  id: string;
  category: string; // free text, e.g. "Before the Wedding"
  itemName: string;
  quantity: number;
  designStatus: DesignStatus;
  printStatus: PrintStatus;
  vendorSource: string;
  dueDate: string; // ISO yyyy-mm-dd, "" allowed
  designCost: number;
  printCostPerUnit: number;
  notes: string;
  amountPaid: number; // toward designCost + printCostPerUnit * quantity —
  // same "real money out the door regardless of status" treatment as
  // Vendor.totalPaid/DecorItem.amountPaid, see totalStationeryPaid's doc
  // comment (lib/ui.ts)
  createdAt: string;
  updatedAt: string;
}

// ==================== Phase 3 — Decor & Aesthetics ====================

/** An inspiration image on the Moodboard. `imageUrl` is a plain string either
    way, but it's populated one of two ways: a pasted external link, or a
    device photo uploaded to the couple's own Google Drive (see
    components/ImageUrlField.tsx + lib/google/drive.ts) — this static,
    no-backend app has nowhere else to put the actual image bytes. */
export interface MoodboardImage {
  id: string;
  imageUrl: string;
  caption: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export type DecorStatus = "ToBeDecided" | "Confirmed" | "Cancelled";
export const DECOR_STATUSES: DecorStatus[] = ["ToBeDecided", "Confirmed", "Cancelled"];
export type BuyOrRent = "Buy" | "Rent" | "Borrow";

/** A decor item (Decor Inventory) — a table centerpiece, hanging lanterns, etc. */
export interface DecorItem {
  id: string;
  item: string;
  location: string; // free text, e.g. "Ceremony Venue", "Reception Venue"
  vendor: string;
  costPerUnit: number;
  quantity: number;
  buyOrRent: BuyOrRent;
  status: DecorStatus;
  photoUrl: string;
  notes: string;
  amountPaid: number; // toward costPerUnit * quantity — same "real money out
  // the door regardless of status" treatment as Vendor.totalPaid, see
  // totalDecorPaid's doc comment (lib/ui.ts)
  createdAt: string;
  updatedAt: string;
}

/** A flower arrangement (Flower Arrangement) — bouquets, centerpieces, etc. */
export interface FlowerArrangement {
  id: string;
  item: string;
  florist: string;
  costPerUnit: number;
  quantity: number;
  status: DecorStatus;
  flowersNeeded: string; // free text, e.g. "Roses, Peonies"
  photoUrl: string;
  notes: string;
  amountPaid: number; // toward costPerUnit * quantity — same "real money out
  // the door regardless of status" treatment as Vendor.totalPaid/DecorItem.amountPaid,
  // see totalFlowerPaid's doc comment (lib/ui.ts)
  createdAt: string;
  updatedAt: string;
}

export type AttireCategory = "Attire" | "Hair" | "Makeup" | "Shoes & Accessories" | "Nails" | "Grooming";
export const ATTIRE_CATEGORIES: AttireCategory[] = ["Attire", "Hair", "Makeup", "Shoes & Accessories", "Nails", "Grooming"];

/** An attire/beauty item (Attire & Makeup) — an outfit, hair trial, etc. for
    a specific person/role at a specific occasion. */
export interface AttireItem {
  id: string;
  occasion: Occasion | "";
  forPersonOrRole: string; // free text — a name or a WeddingPartyMember role
  category: AttireCategory;
  photoUrls: string[]; // multiple design/inspo photos per item, not just one
  notes: string;
  createdAt: string;
  updatedAt: string;
}

// ==================== Phase 4 — Logistics + Entertainment (+ Phase 7 Honeymoon reuse) ====================

/** A hotel/room booking (Accommodation). `occasion` lets this same
    collection cover both the wedding's own guest room block (occasion:
    "Wedding" or "") and Phase 7's Honeymoon accommodation (occasion:
    "Honeymoon") instead of duplicating the shape — see TODO.md. */
export interface AccommodationBooking {
  id: string;
  occasion: Occasion | "";
  guestName: string; // free text — not a Guest FK
  accommodationName: string;
  roomNumber: string;
  checkInDate: string;
  checkInTime: string;
  checkOutDate: string;
  checkOutTime: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

/** A transportation booking (Transportation) — a shuttle, car service, etc. */
export interface TransportBooking {
  id: string;
  transportFor: string; // free text — "Bride & Groom", "Guests", a vendor name
  vendorName: string;
  vendorContact: string;
  pickupLocation: string;
  dropoffLocation: string;
  pickupDate: string;
  pickupTime: string;
  cost: number; // flat fee for this booking, no per-unit quantity like Decor/Flowers
  amountPaid: number; // toward cost — same "real money out the door regardless
  // of status" treatment as Vendor.totalPaid/DecorItem.amountPaid, see totalTransportPaid's doc
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type ScheduleKind = "Itinerary" | "Activity";

/**
 * A single scheduled moment — merges what the source spec tracks as two
 * separate tabs, Wedding Itinerary (the day-of run-of-show) and Wedding
 * Activities (guest entertainment), into one collection with a `kind` split,
 * since both are just "a thing happening at a time/place" (see TODO.md's
 * Phase 4 note). `occasion` also makes this the schedule collection for
 * Phase 6's sub-event planners (an Engagement party's own mini-itinerary).
 */
export interface ScheduleItem {
  id: string;
  occasion: Occasion | "";
  kind: ScheduleKind;
  time: string; // "HH:mm", "" allowed
  title: string; // the itinerary event name, or the activity name
  location: string;
  personInCharge: string; // free text, e.g. "Maid of Honor", "Caterer"
  notes: string;
  createdAt: string;
  updatedAt: string;
}

/** A song (Music Playlist) for a specific ceremony/reception moment. */
export interface MusicItem {
  id: string;
  occasion: Occasion | "";
  moment: string; // free text, e.g. "Processional", "First Dance"
  song: string;
  artist: string;
  notes: string;
  order: number; // play-order position, 1-based — same swap-adjacent
  // reorder pattern as Speech.order / Wedding Party's Aisle Order; drives
  // the Music screen's within-occasion sequence AND the Dashboard
  // soundtrack credits roll
  createdAt: string;
  updatedAt: string;
}

/** A toast/speech (Wedding Speeches) — who's speaking, in what order, with
    draft notes. Distinct from `WeddingPartyMember` (a real person tracked
    once) since a speaker here is often just a role ("Mother of the Bride")
    and the same person can give more than one speech across occasions. */
export interface Speech {
  id: string;
  speaker: string; // free text — a name or a role like "Best Man"
  role: string; // free text, e.g. "Best Man", "Maid of Honor", "MC"
  order: number; // position in the run-of-show, 1-based
  notes: string; // draft / outline / talking points
  createdAt: string;
  updatedAt: string;
}

// ==================== Phase 5 — Planning (rest) + Budget & Vendors (rest) ====================

/**
 * A packing-list item. `occasion` makes this shared between the wedding
 * day's own packing list and Phase 7's Honeymoon packing list (occasion:
 * "Honeymoon") instead of a second near-identical collection.
 */
export interface PackingItem {
  id: string;
  occasion: Occasion | "";
  item: string;
  category: string; // free text, e.g. "Bride Suite", "Ceremony"
  assignedTo: string;
  packed: boolean;
  createdAt: string;
  updatedAt: string;
}

/** A shot to capture (Photo & Video Shot List). */
export interface ShotListItem {
  id: string;
  shotDescription: string;
  category: string; // free text, e.g. "Getting Ready", "Ceremony", "Reception"
  priority: Priority;
  captured: boolean;
  photoUrl: string; // "" = no reference photo — an inspiration shot pasted in as an external link
  createdAt: string;
  updatedAt: string;
}

export type MenuCourse = "Appetizer" | "MainCourse" | "Dessert" | "Beverage";
export const MENU_COURSES: MenuCourse[] = ["Appetizer", "MainCourse", "Dessert", "Beverage"];

/** A menu item (Food & Drinks), scoped to Reception or Rehearsal. */
export interface MenuItem {
  id: string;
  occasion: "Reception" | "Rehearsal";
  course: MenuCourse;
  item: string;
  tastingRating: number; // 0..5, 0 = not rated — same convention as Vendor.rating
  amount: number; // cost per unit
  qty: number;
  final: boolean; // whether this item made the final menu cut
  createdAt: string;
  updatedAt: string;
}

// ==================== Phase 6 — Pre-Wedding sub-event planners ====================

/**
 * The date/venue/theme/budget for a sub-event that isn't the wedding itself
 * (Engagement, Bridal Shower, Bachelor(ette), and — reused in Phase 7 rather
 * than adding a separate Settings field — Honeymoon) — the single global
 * `Settings` wedding-profile fields only cover the wedding itself, so each
 * sub-event needs its own small profile. Tasks/Expenses/Guests/ScheduleItems
 * for that sub-event are the existing collections filtered by `occasion`,
 * not duplicated here — this collection is ONLY the per-occasion overview
 * fields (and for Honeymoon, `venue`/`theme` just go unused).
 */
export interface OccasionProfile {
  id: string;
  occasion: "Engagement" | "BridalShower" | "Bachelorette" | "Honeymoon";
  date: string;
  time: string;
  venue: string;
  theme: string;
  budget: number;
  createdAt: string;
  updatedAt: string;
}

// ==================== Phase 7 — Post-Wedding ====================

/** A gift actually received (Gifts and Thank You) — distinct from
    `RegistryItem` (the pre-wedding wish list): this is the real post-wedding
    log of what came in and whether a thank-you has gone out. */
export interface GiftReceived {
  id: string;
  guestName: string; // free text — not a Guest FK
  giftDescription: string;
  dateReceived: string;
  thankYouSent: boolean;
  thankYouSentDate: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

// ==================== From the second (26-tab) reference product ====================

/** A dated vendor appointment (Appointment Tracker) — a dress fitting, menu
    tasting, venue walkthrough — distinct from `Task`, which has no specific
    per-vendor linkage or time-of-day framing. */
export interface Appointment {
  id: string;
  vendorId: string; // FK into Vendor, "" = not tied to a specific vendor
  title: string;
  date: string;
  time: string;
  location: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type VendorQuestionStatus = "Open" | "Answered";
export const VENDOR_QUESTION_STATUSES: VendorQuestionStatus[] = ["Open", "Answered"];

/** A question asked of a vendor (Vendor Questions), with the vendor's answer
    logged once it comes back. */
export interface VendorQuestion {
  id: string;
  vendorId: string; // FK into Vendor
  question: string;
  answer: string;
  dateAsked: string;
  status: VendorQuestionStatus;
  createdAt: string;
  updatedAt: string;
}

/** An ad-hoc personal reminder unrelated to wedding planning (Extra Entries)
    that still shows up on the Calendar alongside Tasks — e.g. "Dentist
    Appointment," "Grocery Run." */
export interface CalendarEntry {
  id: string;
  title: string;
  dueDate: string;
  done: boolean;
  createdAt: string;
  updatedAt: string;
}

// ==================== From a third reference product (a Canva printable binder) ====================

/**
 * A candidate being compared before picking a vendor, generalized beyond
 * `VenueOption` (which stays venue-specific, with its rich fee breakdown) to
 * ANY vendor category — dress shops, photographers, caterers, florists,
 * bakers, hair/makeup artists, entertainment, officiants, stationers, etc.
 * This is the simpler multi-candidate compare view TODO.md's "Deferred by
 * deliberate choice" section called for, once it was flagged a third time by
 * an independent source. `isWinner` doesn't rewrite anything automatically
 * the way `VenueOption.isWinner` does (there's no single global "the
 * caterer" field on Settings the way there is for the venue) — marking a
 * winner here is a one-time action that pre-fills a new `Vendor` record via
 * the Vendor Comparison screen, not a live sync.
 */
export interface VendorCandidate {
  id: string;
  category: string; // free text — suggests from Settings.vendorCategories but not restricted to it
  name: string;
  phone: string;
  email: string;
  website: string;
  cost: number;
  rating: number; // 0..5, 0 = not rated — same convention as Vendor.rating
  isWinner: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

/** A person to call in an emergency or for a quick day-of question — distinct
    from `Vendor` (business contacts) since this is personal contacts (family,
    wedding party leads) plus any vendor worth a one-tap call, curated
    separately rather than derived. Shown on the Wedding Day Guide. */
export interface EmergencyContact {
  id: string;
  name: string;
  role: string; // free text, e.g. "Maid of Honor", "Venue Coordinator", "Mother of the Bride"
  phone: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Settings {
  name: string; // what to call the user in greetings ("" = not set yet)
  currency: string;
  weekStart: 0 | 1; // 0 = Sunday, 1 = Monday
  theme: "auto" | "light" | "dark";
  // ---- Wedding profile (Quick Setup) ----
  partner1Name: string;
  partner2Name: string;
  weddingDate: string; // ISO yyyy-mm-dd, "" = not set
  weddingTime: string; // "HH:mm", "" = not set
  // When the proposal happened — the start of the countdown's proposal→wedding
  // "journey" progress wire (WeddingCountdown). "" = not set (wire shows no
  // fill/percent, side labels only).
  proposalDate: string; // ISO yyyy-mm-dd, "" = not set
  venueName: string;
  venueAddress: string;
  totalBudget: number;
  // ---- Couple profile (About the couple — printable-summary "Couple Profile" page) ----
  partner1Nickname: string;
  partner1Age: string; // free text, not computed — "" = not set
  partner1Occupation: string;
  partner1Hometown: string;
  partner1Email: string;
  partner1Phone: string;
  partner1Culture: string; // culture/religion, free text
  partner2Nickname: string;
  partner2Age: string;
  partner2Occupation: string;
  partner2Hometown: string;
  partner2Email: string;
  partner2Phone: string;
  partner2Culture: string;
  howWeMet: string; // shared story, one field for both partners
  // ---- Setup lists (all user-editable: add/rename/remove), see SettingsScreen ----
  helpers: string[]; // people helping plan — feeds Task "Assigned To"
  expenseCategories: string[]; // Budget's category picklist (Venue, Catering, ...)
  vendorCategories: string[]; // Vendor Selection's category picklist
  guestTags: string[]; // Guest List's side/relation picklist
  mealOptions: string[]; // Guest List's meal preference picklist
  partyRoles: string[]; // Wedding Party's role picklist
  accessCode: string; // Etsy purchase code the buyer entered ("" = not activated)
  activated: boolean; // true once a valid accessCode was entered — unlocks Google Sheets connect
  // Which Google account the Sheets connection last WORKED with ("" = never
  // connected). Someone with several Google accounts otherwise ends up
  // guessing at the account picker on every reauth — this is surfaced on the
  // sync pill, Sidebar footer, and Settings so the right email is always one
  // glance away. Recorded only after a successful sheet operation (never from
  // a failed/wrong-account attempt), local-only like every per-device field.
  googleAccountEmail: string;
}

export const DEFAULT_EXPENSE_CATEGORIES = [
  "Venue",
  "Catering",
  "Decor",
  "Entertainment",
  "Photography",
  "Attire",
  "Invitations",
  "Favors",
  "Miscellaneous",
];

export const DEFAULT_VENDOR_CATEGORIES = [
  "Venue",
  "Catering",
  "Photography",
  "Videography",
  "Florist",
  "DJ / Band",
  "Officiant",
  "Cake",
  "Hair & Makeup",
  "Transportation",
];

export const DEFAULT_GUEST_TAGS = [
  "Bride Family",
  "Bride Friend",
  "Bride Work",
  "Groom Family",
  "Groom Friend",
  "Groom Work",
  "Couple Friend",
];

export const DEFAULT_MEAL_OPTIONS = ["Meat", "Vegetarian", "Vegan", "Gluten Free", "Nut Free", "No Dairy"];

export const DEFAULT_PARTY_ROLES = [
  "Maid of Honor",
  "Best Man",
  "Bridesmaid",
  "Groomsman",
  "Officiant",
  "Flower Girl",
  "Ring Bearer",
  "Parent of the Bride",
  "Parent of the Groom",
];
