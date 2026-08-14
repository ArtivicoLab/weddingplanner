// Single source of truth for the Google Sheet layout. Row 1 of every tab is a
// header written by the app. Records are keyed by `id` (column A) — NEVER by
// row position. Serializers here roundtrip a domain object <-> a flat
// string[] row so the Sheets sync layer stays trivial.

import type {
  AccommodationBooking,
  AislePosition,
  Appointment,
  AttireCategory,
  AttireItem,
  BuyOrRent,
  CalendarEntry,
  Contributor,
  DecorItem,
  DecorStatus,
  DesignStatus,
  EmergencyContact,
  Expense,
  FloorPlanElement,
  FloorPlanElementKind,
  FlowerArrangement,
  GiftReceived,
  Guest,
  IndoorOutdoor,
  MenuCourse,
  MenuItem,
  MoodboardImage,
  Occasion,
  OccasionProfile,
  PackingItem,
  PartyGift,
  PartyGiftStatus,
  Priority,
  PrintStatus,
  RegistryItem,
  RegistryStatus,
  Room,
  RoomShape,
  RsvpStatus,
  ScheduleItem,
  ScheduleKind,
  ShotListItem,
  Speech,
  StationeryItem,
  Task,
  TaskStatus,
  TransportBooking,
  Vendor,
  VendorCandidate,
  VendorQuestion,
  VendorQuestionStatus,
  VendorStatus,
  VenueOption,
  WeddingPartyMember,
  WeddingSide,
  MusicItem,
} from "./types";

export const SPREADSHEET_TITLE = "Wedding Planner";

// Tab names shown to the user in their actual Google Sheet — kept human-
// readable (not internal camelCase collection names) so a buyer who opens
// the raw Sheet recognizes it as the same app they use day to day. See
// TrackerA's CLAUDE.md for why this matters: a mismatch here reads as "the
// sheet tabs don't match what's on the site."
export const TAB = {
  Meta: "Settings",
  // The Wedding screen's profile (couple, date/time, venue, budget, couple
  // details) as human-readable Field/Value rows — its own visible tab, not
  // key/value entries hidden in Meta. Synced through the same dirty-tab
  // machinery as every collection (see sync.ts's WEDDING_PROFILE_FIELDS),
  // but it's a singleton: pull() adopts it into Settings rather than into
  // an IndexedDB collection.
  Wedding: "Wedding",
  Tasks: "Checklist",
  Expenses: "Budget",
  Rooms: "Seating",
  Guests: "Guests",
  Vendors: "Vendors",
  VenueOptions: "Venue Comparison",
  WeddingParty: "Wedding Party",
  AisleOrder: "Aisle Order",
  Contributors: "Contributors",
  Registry: "Registry",
  PartyGifts: "Wedding Party Gifts",
  Stationery: "Stationery",
  Moodboard: "Moodboard",
  Decor: "Decor",
  Flowers: "Flowers",
  Attire: "Attire & Makeup",
  Accommodation: "Accommodation",
  Transportation: "Transportation",
  Schedule: "Itinerary & Activities",
  Music: "Music",
  Speeches: "Speeches",
  Packing: "Packing List",
  ShotList: "Photo & Video Shot List",
  Menu: "Food & Drinks",
  OccasionProfiles: "Pre-Wedding Events",
  GiftsReceived: "Gifts & Thank You",
  Appointments: "Appointments",
  VendorQuestions: "Vendor Questions",
  CalendarEntries: "Extra Entries",
  VendorCandidates: "Vendor Comparison (General)",
  EmergencyContacts: "Emergency Contacts",
  FloorPlanElements: "Floor Plan Elements",
} as const;

export const HEADERS: Record<string, string[]> = {
  // A generic key/value tab — currently used to carry the buyer's Etsy access
  // code across devices, so connecting to the same Sheet elsewhere skips
  // re-entering it. Not part of the normal per-collection sync loop.
  [TAB.Meta]: ["key", "value"],
  // Field/Value rows, one per wedding-profile field, keyed by the human
  // label in col A (see sync.ts's WEDDING_PROFILE_FIELDS for the labels).
  [TAB.Wedding]: ["Field", "Value"],
  [TAB.Tasks]: [
    "id", "task", "priority", "status", "dueDate", "assignedTo", "occasion", "notes",
    "createdAt", "updatedAt",
  ],
  [TAB.Expenses]: ["id", "date", "amount", "category", "occasion", "details", "createdAt", "updatedAt"],
  [TAB.Rooms]: ["id", "name", "shape", "seats", "x", "y", "occasion", "createdAt", "updatedAt"],
  [TAB.Guests]: [
    "id", "name", "receptionRoomId", "receptionSeatIndex", "rehearsalRoomId", "rehearsalSeatIndex",
    "rsvp", "mealPreference", "guestTag", "isChild", "saveTheDateSent", "invitationSent", "invitedTo",
    "phone", "email", "address", "arrivalTime", "arrived", "notes", "createdAt", "updatedAt",
  ],
  [TAB.Vendors]: [
    "id", "category", "name", "phone", "email", "website", "packageNotes", "cost", "totalPaid",
    "status", "rating", "notes", "createdAt", "updatedAt",
  ],
  [TAB.VenueOptions]: [
    "id", "name", "photoUrl", "website", "phone", "email", "address", "capacity", "indoorOutdoor",
    "exclusiveUse", "venueFee", "siteFee", "ceremonyFee", "receptionFee", "setupFee", "cleanupFee",
    "serviceCharge", "foodAndDrinks", "alcohol", "cakeCuttingFee", "isWinner", "notes",
    "createdAt", "updatedAt",
  ],
  [TAB.WeddingParty]: [
    "id", "role", "name", "side", "phone", "email", "duties", "giftIdea", "notes", "guestId",
    "createdAt", "updatedAt",
  ],
  [TAB.AisleOrder]: [
    "id", "order", "roleA", "nameA", "roleB", "nameB", "notes", "createdAt", "updatedAt",
  ],
  [TAB.Contributors]: ["id", "name", "amount", "notes", "createdAt", "updatedAt"],
  [TAB.Registry]: ["id", "item", "store", "price", "purchasedBy", "status", "notes", "createdAt", "updatedAt"],
  [TAB.PartyGifts]: [
    "id", "weddingPartyMemberId", "item", "cost", "status", "notes", "createdAt", "updatedAt",
  ],
  [TAB.Stationery]: [
    "id", "category", "itemName", "quantity", "designStatus", "printStatus", "vendorSource", "dueDate",
    "designCost", "printCostPerUnit", "notes", "amountPaid", "createdAt", "updatedAt",
  ],
  [TAB.Moodboard]: ["id", "imageUrl", "caption", "sortOrder", "createdAt", "updatedAt"],
  [TAB.Decor]: [
    "id", "item", "location", "vendor", "costPerUnit", "quantity", "buyOrRent", "status", "photoUrl",
    "notes", "amountPaid", "createdAt", "updatedAt",
  ],
  [TAB.Flowers]: [
    "id", "item", "florist", "costPerUnit", "quantity", "status", "flowersNeeded", "photoUrl", "notes",
    "amountPaid", "createdAt", "updatedAt",
  ],
  [TAB.Attire]: ["id", "occasion", "forPersonOrRole", "category", "photoUrls", "notes", "createdAt", "updatedAt"],
  [TAB.Accommodation]: [
    "id", "occasion", "guestName", "accommodationName", "roomNumber", "checkInDate", "checkInTime",
    "checkOutDate", "checkOutTime", "notes", "createdAt", "updatedAt",
  ],
  [TAB.Transportation]: [
    "id", "transportFor", "vendorName", "vendorContact", "pickupLocation", "dropoffLocation",
    "pickupDate", "pickupTime", "notes", "cost", "amountPaid", "createdAt", "updatedAt",
  ],
  [TAB.Schedule]: [
    "id", "occasion", "kind", "time", "title", "location", "personInCharge", "notes",
    "createdAt", "updatedAt",
  ],
  [TAB.Music]: ["id", "occasion", "moment", "song", "artist", "notes", "order", "createdAt", "updatedAt"],
  [TAB.Speeches]: ["id", "speaker", "role", "order", "notes", "createdAt", "updatedAt"],
  [TAB.Packing]: ["id", "occasion", "item", "category", "assignedTo", "packed", "createdAt", "updatedAt"],
  [TAB.ShotList]: [
    "id", "shotDescription", "category", "priority", "captured", "createdAt", "updatedAt", "photoUrl",
  ],
  [TAB.Menu]: [
    "id", "occasion", "course", "item", "tastingRating", "amount", "qty", "final", "createdAt", "updatedAt",
  ],
  [TAB.OccasionProfiles]: [
    "id", "occasion", "date", "time", "venue", "theme", "budget", "createdAt", "updatedAt",
  ],
  [TAB.GiftsReceived]: [
    "id", "guestName", "giftDescription", "dateReceived", "thankYouSent", "thankYouSentDate", "notes",
    "createdAt", "updatedAt",
  ],
  [TAB.Appointments]: [
    "id", "vendorId", "title", "date", "time", "location", "notes", "createdAt", "updatedAt",
  ],
  [TAB.VendorQuestions]: [
    "id", "vendorId", "question", "answer", "dateAsked", "status", "createdAt", "updatedAt",
  ],
  [TAB.CalendarEntries]: ["id", "title", "dueDate", "done", "createdAt", "updatedAt"],
  [TAB.VendorCandidates]: [
    "id", "category", "name", "phone", "email", "website", "cost", "rating", "isWinner", "notes",
    "createdAt", "updatedAt",
  ],
  [TAB.EmergencyContacts]: ["id", "name", "role", "phone", "notes", "createdAt", "updatedAt"],
  [TAB.FloorPlanElements]: ["id", "occasion", "kind", "label", "x", "y", "createdAt", "updatedAt"],
};

// ---- primitive (de)serializers ----
const num = (n: number): string => String(n ?? 0);
const pn = (s: string | undefined): number => {
  const v = parseFloat(String(s ?? "").replace(/[^0-9.\-]/g, ""));
  return Number.isFinite(v) ? v : 0;
};
const s = (v: string | undefined): string => (v ?? "").toString();
const bool = (v: boolean): string => (v ? "TRUE" : "FALSE");
const pbool = (v: string | undefined): boolean => s(v).toUpperCase() === "TRUE";
// Defensive against undefined, not just typed as string[]: a record written
// to IndexedDB before a string[] field existed (e.g. AttireItem.photoUrls,
// added after this build had already shipped) has no such property at all
// at runtime, and this serializer runs on raw db.all() reads in sync.ts's
// push path — a second, separate read site from bootstrap.ts's own
// normalizeAttireItem() migration, which only covers the hydrate-on-load
// path. Confirmed live: pushing pre-migration Attire rows during connect()
// crashed here ("undefined is not an object (evaluating 'v.join')"), and
// silently left the connection stuck mid-flight until a manual refresh.
const arr = (v: string[] | undefined): string => (v ?? []).join("|");
const parr = (v: string | undefined): string[] => (s(v) === "" ? [] : s(v).split("|"));

// ---- Checklist: Tasks ----
export function taskToRow(t: Task): string[] {
  return [t.id, t.task, t.priority, t.status, t.dueDate, t.assignedTo, t.occasion, t.notes, t.createdAt, t.updatedAt];
}
export function rowToTask(r: string[]): Task {
  return {
    id: s(r[0]), task: s(r[1]),
    priority: (s(r[2]) || "Medium") as Priority,
    status: (s(r[3]) || "NotStarted") as TaskStatus,
    dueDate: s(r[4]), assignedTo: s(r[5]), occasion: s(r[6]) as Occasion | "", notes: s(r[7]),
    createdAt: s(r[8]), updatedAt: s(r[9]),
  };
}

// ---- Budget: Expenses ----
export function expenseToRow(x: Expense): string[] {
  return [x.id, x.date, num(x.amount), x.category, x.occasion, x.details, x.createdAt, x.updatedAt];
}
export function rowToExpense(r: string[]): Expense {
  return {
    id: s(r[0]), date: s(r[1]), amount: pn(r[2]), category: s(r[3]), occasion: s(r[4]) as Occasion | "",
    details: s(r[5]), createdAt: s(r[6]), updatedAt: s(r[7]),
  };
}

// ---- Seating: Rooms ----
export function roomToRow(rm: Room): string[] {
  return [rm.id, rm.name, rm.shape, num(rm.seats), num(rm.x), num(rm.y), rm.occasion, rm.createdAt, rm.updatedAt];
}
export function rowToRoom(r: string[]): Room {
  return {
    id: s(r[0]), name: s(r[1]),
    shape: (s(r[2]) || "round") as RoomShape,
    seats: pn(r[3]) || 8, x: pn(r[4]), y: pn(r[5]),
    occasion: (s(r[6]) || "Reception") as Room["occasion"],
    createdAt: s(r[7]), updatedAt: s(r[8]),
  };
}

// ---- Guests ----
export function guestToRow(g: Guest): string[] {
  return [
    g.id, g.name, g.receptionRoomId, num(g.receptionSeatIndex), g.rehearsalRoomId, num(g.rehearsalSeatIndex),
    g.rsvp, g.mealPreference, g.guestTag, bool(g.isChild), bool(g.saveTheDateSent), bool(g.invitationSent),
    arr(g.invitedTo), g.phone, g.email, g.address, g.arrivalTime, bool(g.arrived), g.notes,
    g.createdAt, g.updatedAt,
  ];
}
export function rowToGuest(r: string[]): Guest {
  return {
    id: s(r[0]), name: s(r[1]), receptionRoomId: s(r[2]),
    receptionSeatIndex: r[3] === undefined || r[3] === "" ? -1 : pn(r[3]),
    rehearsalRoomId: s(r[4]),
    rehearsalSeatIndex: r[5] === undefined || r[5] === "" ? -1 : pn(r[5]),
    rsvp: (s(r[6]) || "Pending") as RsvpStatus,
    mealPreference: s(r[7]), guestTag: s(r[8]), isChild: pbool(r[9]),
    saveTheDateSent: pbool(r[10]), invitationSent: pbool(r[11]), invitedTo: parr(r[12]) as Occasion[],
    phone: s(r[13]), email: s(r[14]), address: s(r[15]), arrivalTime: s(r[16]), arrived: pbool(r[17]),
    notes: s(r[18]), createdAt: s(r[19]), updatedAt: s(r[20]),
  };
}

// ---- Vendors ----
export function vendorToRow(v: Vendor): string[] {
  return [
    v.id, v.category, v.name, v.phone, v.email, v.website, v.packageNotes, num(v.cost), num(v.totalPaid),
    v.status, num(v.rating), v.notes, v.createdAt, v.updatedAt,
  ];
}
export function rowToVendor(r: string[]): Vendor {
  return {
    id: s(r[0]), category: s(r[1]), name: s(r[2]), phone: s(r[3]), email: s(r[4]), website: s(r[5]),
    packageNotes: s(r[6]), cost: pn(r[7]), totalPaid: pn(r[8]),
    status: (s(r[9]) || "Researching") as VendorStatus,
    rating: pn(r[10]), notes: s(r[11]), createdAt: s(r[12]), updatedAt: s(r[13]),
  };
}

// ---- Venue Comparison ----
export function venueOptionToRow(v: VenueOption): string[] {
  return [
    v.id, v.name, v.photoUrl, v.website, v.phone, v.email, v.address, num(v.capacity), v.indoorOutdoor,
    bool(v.exclusiveUse), num(v.venueFee), num(v.siteFee), num(v.ceremonyFee), num(v.receptionFee),
    num(v.setupFee), num(v.cleanupFee), num(v.serviceCharge), num(v.foodAndDrinks), num(v.alcohol),
    num(v.cakeCuttingFee), bool(v.isWinner), v.notes, v.createdAt, v.updatedAt,
  ];
}
export function rowToVenueOption(r: string[]): VenueOption {
  return {
    id: s(r[0]), name: s(r[1]), photoUrl: s(r[2]), website: s(r[3]), phone: s(r[4]), email: s(r[5]),
    address: s(r[6]), capacity: pn(r[7]), indoorOutdoor: (s(r[8]) || "Indoor") as IndoorOutdoor,
    exclusiveUse: pbool(r[9]), venueFee: pn(r[10]), siteFee: pn(r[11]), ceremonyFee: pn(r[12]),
    receptionFee: pn(r[13]), setupFee: pn(r[14]), cleanupFee: pn(r[15]), serviceCharge: pn(r[16]),
    foodAndDrinks: pn(r[17]), alcohol: pn(r[18]), cakeCuttingFee: pn(r[19]), isWinner: pbool(r[20]),
    notes: s(r[21]), createdAt: s(r[22]), updatedAt: s(r[23]),
  };
}

// ---- Wedding Party ----
export function weddingPartyMemberToRow(w: WeddingPartyMember): string[] {
  return [
    w.id, w.role, w.name, w.side, w.phone, w.email, w.duties, w.giftIdea, w.notes, w.guestId,
    w.createdAt, w.updatedAt,
  ];
}
export function rowToWeddingPartyMember(r: string[]): WeddingPartyMember {
  return {
    id: s(r[0]), role: s(r[1]), name: s(r[2]), side: (s(r[3]) || "Bride") as WeddingSide,
    phone: s(r[4]), email: s(r[5]), duties: s(r[6]), giftIdea: s(r[7]), notes: s(r[8]),
    guestId: s(r[9]), createdAt: s(r[10]), updatedAt: s(r[11]),
  };
}

// ---- Aisle Order ----
export function aislePositionToRow(a: AislePosition): string[] {
  return [a.id, num(a.order), a.roleA, a.nameA, a.roleB, a.nameB, a.notes, a.createdAt, a.updatedAt];
}
export function rowToAislePosition(r: string[]): AislePosition {
  return {
    id: s(r[0]), order: pn(r[1]), roleA: s(r[2]), nameA: s(r[3]), roleB: s(r[4]), nameB: s(r[5]),
    notes: s(r[6]), createdAt: s(r[7]), updatedAt: s(r[8]),
  };
}

// ---- Contributors ----
export function contributorToRow(c: Contributor): string[] {
  return [c.id, c.name, num(c.amount), c.notes, c.createdAt, c.updatedAt];
}
export function rowToContributor(r: string[]): Contributor {
  return { id: s(r[0]), name: s(r[1]), amount: pn(r[2]), notes: s(r[3]), createdAt: s(r[4]), updatedAt: s(r[5]) };
}

// ---- Registry ----
export function registryItemToRow(r: RegistryItem): string[] {
  return [r.id, r.item, r.store, num(r.price), r.purchasedBy, r.status, r.notes, r.createdAt, r.updatedAt];
}
export function rowToRegistryItem(r: string[]): RegistryItem {
  return {
    id: s(r[0]), item: s(r[1]), store: s(r[2]), price: pn(r[3]), purchasedBy: s(r[4]),
    status: (s(r[5]) || "Wanted") as RegistryStatus, notes: s(r[6]), createdAt: s(r[7]), updatedAt: s(r[8]),
  };
}

// ---- Wedding Party Gifts ----
export function partyGiftToRow(g: PartyGift): string[] {
  return [g.id, g.weddingPartyMemberId, g.item, num(g.cost), g.status, g.notes, g.createdAt, g.updatedAt];
}
export function rowToPartyGift(r: string[]): PartyGift {
  return {
    id: s(r[0]), weddingPartyMemberId: s(r[1]), item: s(r[2]), cost: pn(r[3]),
    status: (s(r[4]) || "Idea") as PartyGiftStatus, notes: s(r[5]), createdAt: s(r[6]), updatedAt: s(r[7]),
  };
}

// ---- Stationery ----
export function stationeryItemToRow(x: StationeryItem): string[] {
  return [
    x.id, x.category, x.itemName, num(x.quantity), x.designStatus, x.printStatus, x.vendorSource, x.dueDate,
    num(x.designCost), num(x.printCostPerUnit), x.notes, num(x.amountPaid), x.createdAt, x.updatedAt,
  ];
}
export function rowToStationeryItem(r: string[]): StationeryItem {
  return {
    id: s(r[0]), category: s(r[1]), itemName: s(r[2]), quantity: pn(r[3]),
    designStatus: (s(r[4]) || "NotStarted") as DesignStatus,
    printStatus: (s(r[5]) || "NotOrdered") as PrintStatus,
    vendorSource: s(r[6]), dueDate: s(r[7]), designCost: pn(r[8]), printCostPerUnit: pn(r[9]),
    notes: s(r[10]), amountPaid: pn(r[11]), createdAt: s(r[12]), updatedAt: s(r[13]),
  };
}

// ---- Moodboard ----
export function moodboardImageToRow(m: MoodboardImage): string[] {
  return [m.id, m.imageUrl, m.caption, num(m.sortOrder), m.createdAt, m.updatedAt];
}
export function rowToMoodboardImage(r: string[]): MoodboardImage {
  return { id: s(r[0]), imageUrl: s(r[1]), caption: s(r[2]), sortOrder: pn(r[3]), createdAt: s(r[4]), updatedAt: s(r[5]) };
}

// ---- Decor ----
export function decorItemToRow(d: DecorItem): string[] {
  return [
    d.id, d.item, d.location, d.vendor, num(d.costPerUnit), num(d.quantity), d.buyOrRent, d.status,
    d.photoUrl, d.notes, num(d.amountPaid), d.createdAt, d.updatedAt,
  ];
}
export function rowToDecorItem(r: string[]): DecorItem {
  return {
    id: s(r[0]), item: s(r[1]), location: s(r[2]), vendor: s(r[3]), costPerUnit: pn(r[4]), quantity: pn(r[5]),
    buyOrRent: (s(r[6]) || "Buy") as BuyOrRent, status: (s(r[7]) || "ToBeDecided") as DecorStatus,
    photoUrl: s(r[8]), notes: s(r[9]), amountPaid: pn(r[10]), createdAt: s(r[11]), updatedAt: s(r[12]),
  };
}

// ---- Flowers ----
export function flowerArrangementToRow(f: FlowerArrangement): string[] {
  return [
    f.id, f.item, f.florist, num(f.costPerUnit), num(f.quantity), f.status, f.flowersNeeded, f.photoUrl,
    f.notes, num(f.amountPaid), f.createdAt, f.updatedAt,
  ];
}
export function rowToFlowerArrangement(r: string[]): FlowerArrangement {
  return {
    id: s(r[0]), item: s(r[1]), florist: s(r[2]), costPerUnit: pn(r[3]), quantity: pn(r[4]),
    status: (s(r[5]) || "ToBeDecided") as DecorStatus, flowersNeeded: s(r[6]), photoUrl: s(r[7]),
    notes: s(r[8]), amountPaid: pn(r[9]), createdAt: s(r[10]), updatedAt: s(r[11]),
  };
}

// ---- Attire & Makeup ----
export function attireItemToRow(a: AttireItem): string[] {
  return [a.id, a.occasion, a.forPersonOrRole, a.category, arr(a.photoUrls), a.notes, a.createdAt, a.updatedAt];
}
export function rowToAttireItem(r: string[]): AttireItem {
  return {
    id: s(r[0]), occasion: s(r[1]) as Occasion | "", forPersonOrRole: s(r[2]),
    category: (s(r[3]) || "Attire") as AttireCategory, photoUrls: parr(r[4]), notes: s(r[5]),
    createdAt: s(r[6]), updatedAt: s(r[7]),
  };
}

// ---- Accommodation ----
export function accommodationBookingToRow(a: AccommodationBooking): string[] {
  return [
    a.id, a.occasion, a.guestName, a.accommodationName, a.roomNumber, a.checkInDate, a.checkInTime,
    a.checkOutDate, a.checkOutTime, a.notes, a.createdAt, a.updatedAt,
  ];
}
export function rowToAccommodationBooking(r: string[]): AccommodationBooking {
  return {
    id: s(r[0]), occasion: s(r[1]) as Occasion | "", guestName: s(r[2]), accommodationName: s(r[3]),
    roomNumber: s(r[4]), checkInDate: s(r[5]), checkInTime: s(r[6]), checkOutDate: s(r[7]),
    checkOutTime: s(r[8]), notes: s(r[9]), createdAt: s(r[10]), updatedAt: s(r[11]),
  };
}

// ---- Transportation ----
export function transportBookingToRow(t: TransportBooking): string[] {
  return [
    t.id, t.transportFor, t.vendorName, t.vendorContact, t.pickupLocation, t.dropoffLocation,
    t.pickupDate, t.pickupTime, t.notes, num(t.cost), num(t.amountPaid), t.createdAt, t.updatedAt,
  ];
}
export function rowToTransportBooking(r: string[]): TransportBooking {
  return {
    id: s(r[0]), transportFor: s(r[1]), vendorName: s(r[2]), vendorContact: s(r[3]), pickupLocation: s(r[4]),
    dropoffLocation: s(r[5]), pickupDate: s(r[6]), pickupTime: s(r[7]), notes: s(r[8]),
    cost: pn(r[9]), amountPaid: pn(r[10]), createdAt: s(r[11]), updatedAt: s(r[12]),
  };
}

// ---- Schedule (Itinerary + Activities) ----
export function scheduleItemToRow(x: ScheduleItem): string[] {
  return [x.id, x.occasion, x.kind, x.time, x.title, x.location, x.personInCharge, x.notes, x.createdAt, x.updatedAt];
}
export function rowToScheduleItem(r: string[]): ScheduleItem {
  return {
    id: s(r[0]), occasion: s(r[1]) as Occasion | "", kind: (s(r[2]) || "Itinerary") as ScheduleKind,
    time: s(r[3]), title: s(r[4]), location: s(r[5]), personInCharge: s(r[6]), notes: s(r[7]),
    createdAt: s(r[8]), updatedAt: s(r[9]),
  };
}

// ---- Music ----
export function musicItemToRow(m: MusicItem): string[] {
  return [m.id, m.occasion, m.moment, m.song, m.artist, m.notes, num(m.order), m.createdAt, m.updatedAt];
}
export function rowToMusicItem(r: string[]): MusicItem {
  return {
    id: s(r[0]), occasion: s(r[1]) as Occasion | "", moment: s(r[2]), song: s(r[3]), artist: s(r[4]),
    notes: s(r[5]), order: pn(r[6]), createdAt: s(r[7]), updatedAt: s(r[8]),
  };
}

// ---- Speeches ----
export function speechToRow(sp: Speech): string[] {
  return [sp.id, sp.speaker, sp.role, num(sp.order), sp.notes, sp.createdAt, sp.updatedAt];
}
export function rowToSpeech(r: string[]): Speech {
  return {
    id: s(r[0]), speaker: s(r[1]), role: s(r[2]), order: pn(r[3]), notes: s(r[4]),
    createdAt: s(r[5]), updatedAt: s(r[6]),
  };
}

// ---- Packing List ----
export function packingItemToRow(p: PackingItem): string[] {
  return [p.id, p.occasion, p.item, p.category, p.assignedTo, bool(p.packed), p.createdAt, p.updatedAt];
}
export function rowToPackingItem(r: string[]): PackingItem {
  return {
    id: s(r[0]), occasion: s(r[1]) as Occasion | "", item: s(r[2]), category: s(r[3]), assignedTo: s(r[4]),
    packed: pbool(r[5]), createdAt: s(r[6]), updatedAt: s(r[7]),
  };
}

// ---- Photo & Video Shot List ----
export function shotListItemToRow(x: ShotListItem): string[] {
  return [x.id, x.shotDescription, x.category, x.priority, bool(x.captured), x.createdAt, x.updatedAt, x.photoUrl];
}
export function rowToShotListItem(r: string[]): ShotListItem {
  return {
    id: s(r[0]), shotDescription: s(r[1]), category: s(r[2]), priority: (s(r[3]) || "Medium") as Priority,
    captured: pbool(r[4]), createdAt: s(r[5]), updatedAt: s(r[6]), photoUrl: s(r[7]),
  };
}

// ---- Food & Drinks ----
export function menuItemToRow(m: MenuItem): string[] {
  return [m.id, m.occasion, m.course, m.item, num(m.tastingRating), num(m.amount), num(m.qty), bool(m.final), m.createdAt, m.updatedAt];
}
export function rowToMenuItem(r: string[]): MenuItem {
  return {
    id: s(r[0]), occasion: (s(r[1]) || "Reception") as MenuItem["occasion"],
    course: (s(r[2]) || "MainCourse") as MenuCourse, item: s(r[3]), tastingRating: pn(r[4]),
    amount: pn(r[5]), qty: pn(r[6]), final: pbool(r[7]), createdAt: s(r[8]), updatedAt: s(r[9]),
  };
}

// ---- Pre-Wedding Events (OccasionProfile) ----
export function occasionProfileToRow(o: OccasionProfile): string[] {
  return [o.id, o.occasion, o.date, o.time, o.venue, o.theme, num(o.budget), o.createdAt, o.updatedAt];
}
export function rowToOccasionProfile(r: string[]): OccasionProfile {
  return {
    id: s(r[0]), occasion: (s(r[1]) || "Engagement") as OccasionProfile["occasion"], date: s(r[2]),
    time: s(r[3]), venue: s(r[4]), theme: s(r[5]), budget: pn(r[6]), createdAt: s(r[7]), updatedAt: s(r[8]),
  };
}

// ---- Gifts & Thank You ----
export function giftReceivedToRow(g: GiftReceived): string[] {
  return [g.id, g.guestName, g.giftDescription, g.dateReceived, bool(g.thankYouSent), g.thankYouSentDate, g.notes, g.createdAt, g.updatedAt];
}
export function rowToGiftReceived(r: string[]): GiftReceived {
  return {
    id: s(r[0]), guestName: s(r[1]), giftDescription: s(r[2]), dateReceived: s(r[3]),
    thankYouSent: pbool(r[4]), thankYouSentDate: s(r[5]), notes: s(r[6]), createdAt: s(r[7]), updatedAt: s(r[8]),
  };
}

// ---- Appointments ----
export function appointmentToRow(a: Appointment): string[] {
  return [a.id, a.vendorId, a.title, a.date, a.time, a.location, a.notes, a.createdAt, a.updatedAt];
}
export function rowToAppointment(r: string[]): Appointment {
  return {
    id: s(r[0]), vendorId: s(r[1]), title: s(r[2]), date: s(r[3]), time: s(r[4]), location: s(r[5]),
    notes: s(r[6]), createdAt: s(r[7]), updatedAt: s(r[8]),
  };
}

// ---- Vendor Questions ----
export function vendorQuestionToRow(v: VendorQuestion): string[] {
  return [v.id, v.vendorId, v.question, v.answer, v.dateAsked, v.status, v.createdAt, v.updatedAt];
}
export function rowToVendorQuestion(r: string[]): VendorQuestion {
  return {
    id: s(r[0]), vendorId: s(r[1]), question: s(r[2]), answer: s(r[3]), dateAsked: s(r[4]),
    status: (s(r[5]) || "Open") as VendorQuestionStatus, createdAt: s(r[6]), updatedAt: s(r[7]),
  };
}

// ---- Extra Entries (Calendar) ----
export function calendarEntryToRow(c: CalendarEntry): string[] {
  return [c.id, c.title, c.dueDate, bool(c.done), c.createdAt, c.updatedAt];
}
export function rowToCalendarEntry(r: string[]): CalendarEntry {
  return { id: s(r[0]), title: s(r[1]), dueDate: s(r[2]), done: pbool(r[3]), createdAt: s(r[4]), updatedAt: s(r[5]) };
}

// ---- Vendor Comparison (general) ----
export function vendorCandidateToRow(v: VendorCandidate): string[] {
  return [
    v.id, v.category, v.name, v.phone, v.email, v.website, num(v.cost), num(v.rating), bool(v.isWinner),
    v.notes, v.createdAt, v.updatedAt,
  ];
}
export function rowToVendorCandidate(r: string[]): VendorCandidate {
  return {
    id: s(r[0]), category: s(r[1]), name: s(r[2]), phone: s(r[3]), email: s(r[4]), website: s(r[5]),
    cost: pn(r[6]), rating: pn(r[7]), isWinner: pbool(r[8]), notes: s(r[9]), createdAt: s(r[10]), updatedAt: s(r[11]),
  };
}

// ---- Emergency Contacts ----
export function emergencyContactToRow(e: EmergencyContact): string[] {
  return [e.id, e.name, e.role, e.phone, e.notes, e.createdAt, e.updatedAt];
}
export function rowToEmergencyContact(r: string[]): EmergencyContact {
  return { id: s(r[0]), name: s(r[1]), role: s(r[2]), phone: s(r[3]), notes: s(r[4]), createdAt: s(r[5]), updatedAt: s(r[6]) };
}

// ---- Seating: Floor Plan Elements (non-seating landmarks) ----
export function floorPlanElementToRow(f: FloorPlanElement): string[] {
  return [f.id, f.occasion, f.kind, f.label, num(f.x), num(f.y), f.createdAt, f.updatedAt];
}
export function rowToFloorPlanElement(r: string[]): FloorPlanElement {
  return {
    id: s(r[0]),
    occasion: (s(r[1]) || "Reception") as FloorPlanElement["occasion"],
    kind: (s(r[2]) || "Other") as FloorPlanElementKind,
    label: s(r[3]), x: pn(r[4]), y: pn(r[5]),
    createdAt: s(r[6]), updatedAt: s(r[7]),
  };
}
