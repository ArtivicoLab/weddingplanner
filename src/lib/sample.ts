// First-run / demo sample data — one realistic wedding, roughly 4 months out
// from today, with a full slate of tasks/expenses/vendors/venue options/
// guests/seating/wedding party so every screen has something real to show.
// NOTE: the wedding PROFILE itself (partner names, date, venue, budget) lives
// in Settings, not here — bootstrap.ts (finalized, not touched by this file)
// never swaps Settings for demo mode, only these 7 collections. The ~4-months-
// out date below is used purely to keep this seed's own due dates/venue
// details internally consistent, not wired into Settings.

import { newId, nowIso } from "./id";
import { addDaysISO, todayISO } from "./dates";
import type {
  AccommodationBooking,
  AislePosition,
  Appointment,
  AttireItem,
  CalendarEntry,
  Contributor,
  DecorItem,
  EmergencyContact,
  Expense,
  FloorPlanElement,
  FlowerArrangement,
  GiftReceived,
  Guest,
  MenuItem,
  MoodboardImage,
  MusicItem,
  Occasion,
  OccasionProfile,
  PackingItem,
  PartyGift,
  RegistryItem,
  Room,
  ScheduleItem,
  ShotListItem,
  Speech,
  StationeryItem,
  Task,
  Settings,
  TransportBooking,
  Vendor,
  VendorCandidate,
  VendorQuestion,
  VenueOption,
  WeddingPartyMember,
} from "./types";

export interface Seed {
  tasks: Task[];
  expenses: Expense[];
  rooms: Room[];
  guests: Guest[];
  vendors: Vendor[];
  venueOptions: VenueOption[];
  weddingParty: WeddingPartyMember[];
  aisleOrder: AislePosition[];
  contributors: Contributor[];
  registryItems: RegistryItem[];
  partyGifts: PartyGift[];
  stationeryItems: StationeryItem[];
  moodboardImages: MoodboardImage[];
  decorItems: DecorItem[];
  flowerArrangements: FlowerArrangement[];
  attireItems: AttireItem[];
  accommodationBookings: AccommodationBooking[];
  transportBookings: TransportBooking[];
  scheduleItems: ScheduleItem[];
  musicItems: MusicItem[];
  packingItems: PackingItem[];
  shotListItems: ShotListItem[];
  menuItems: MenuItem[];
  occasionProfiles: OccasionProfile[];
  giftsReceived: GiftReceived[];
  appointments: Appointment[];
  vendorQuestions: VendorQuestion[];
  calendarEntries: CalendarEntry[];
  vendorCandidates: VendorCandidate[];
  emergencyContacts: EmergencyContact[];
  speeches: Speech[];
  floorPlanElements: FloorPlanElement[];
}

// The venue our sample "winner" venue option describes — matched against the
// winning VenueOption's own name/address (see WINNER_VENUE below), the same
// way markWinner() on the real Venue Comparison screen keeps the two in sync.
const WINNER_VENUE_NAME = "The Ivy Garden Estate";
const WINNER_VENUE_ADDRESS = "482 Blossom Lane, Napa, CA";

// The demo wedding profile shown behind the sample data — applied to the
// Settings store in-memory only (see bootstrap.ts's applyDemoProfile), never
// persisted to IndexedDB, same "memory-only" rule the 32 sample collections
// above already follow. Couple names/venue match the sample guest list and
// venue comparison "winner" above so the demo reads as one consistent story.
//
// The date is deliberately always 1-3 days out — NOT the ~4-months-out
// window the tasks/expenses above are scaled around (rewriting that whole
// timeline to cluster near an imminent date was out of scope here) — so the
// dashboard countdown, calendar wedding-day marker, and Wedding Day Guide's
// day-of state stay exercised while testing. Known rough edge: some sample
// tasks/vendor due dates will land after this near date; that's an accepted
// side effect of not touching the rest of the timeline, not a bug to chase.
// It re-derives from today() every time this runs, so it keeps advancing on
// its own with no scheduled job needed. Which of 1/2/3 days is picked is a
// hash of today's own date (not Math.random()) so it's stable across
// re-renders within a day but still varies day to day.
export function buildDemoSettings(): Partial<Settings> {
  const today = todayISO();
  let hash = 0;
  for (let i = 0; i < today.length; i++) hash = (hash * 31 + today.charCodeAt(i)) >>> 0;
  const daysOut = 1 + (hash % 3); // always 1, 2, or 3 days out
  return {
    partner1Name: "Jamie Rivera",
    partner2Name: "Alex Chen",
    weddingDate: addDaysISO(today, daysOut),
    weddingTime: "14:00",
    // ~14 months of planning behind them — puts the countdown's journey
    // wire deep into its fill so the demo shows the % progress state.
    proposalDate: addDaysISO(today, -(420 + (hash % 60))),
    venueName: WINNER_VENUE_NAME,
    venueAddress: WINNER_VENUE_ADDRESS,
    totalBudget: 22000,
  };
}

export function buildSample(): Seed {
  const ts = nowIso();
  const today = todayISO();

  // ---------------- Tasks (Checklist) ----------------
  function task(
    label: string,
    priority: Task["priority"],
    status: Task["status"],
    dueOffset: number,
    assignedTo: string,
    occasion: Occasion | "",
    notes = ""
  ): Task {
    return {
      id: newId(),
      task: label,
      priority,
      status,
      dueDate: addDaysISO(today, dueOffset),
      assignedTo,
      occasion,
      notes,
      createdAt: ts,
      updatedAt: ts,
    };
  }

  const tasks: Task[] = [
    task("Book the venue", "VeryHigh", "Complete", -30, "Both of us", "", "Deposit paid"),
    task("Send save-the-dates", "High", "Complete", -14, "Both of us", "", ""),
    task("Finalize catering menu", "High", "InProgress", 10, "Alex", "Reception"),
    task("Book florist", "Medium", "NotStarted", 20, "Jamie", "Reception"),
    task("Order wedding invitations", "VeryHigh", "InProgress", 5, "Both of us", ""),
    task("Confirm officiant", "High", "NotStarted", 15, "Alex", "Wedding"),
    task("Schedule cake tasting", "Medium", "Review", 8, "Jamie", "Reception"),
    task("Plan rehearsal dinner menu", "Medium", "NotStarted", 90, "Jamie", "Rehearsal"),
    task("Book rehearsal venue", "High", "NotStarted", 95, "Alex", "Rehearsal"),
    task("Finalize guest list", "VeryHigh", "InProgress", -3, "Both of us", "", "Overdue by a few days"),
    task("Order wedding favors", "Low", "NotStarted", 60, "Jamie", "Reception"),
    task("Book hotel room block", "Medium", "NotStarted", 40, "Alex", "Wedding"),
    task("Plan engagement party", "Medium", "Complete", -85, "Both of us", "Engagement", "Casual backyard gathering"),
    task("Book bridal shower venue", "Medium", "Complete", -35, "Both of us", "BridalShower"),
    task("Plan bachelorette weekend", "Medium", "InProgress", -18, "Both of us", "Bachelorette"),
  ];

  // ---------------- Expenses (Budget) ----------------
  function expense(dateOffset: number, amount: number, category: string, occasion: Occasion | "", details: string): Expense {
    return {
      id: newId(),
      date: addDaysISO(today, dateOffset),
      amount,
      category,
      occasion,
      details,
      createdAt: ts,
      updatedAt: ts,
    };
  }

  const expenses: Expense[] = [
    expense(-30, 4200, "Venue", "Reception", "Venue deposit"),
    expense(-25, 1800, "Photography", "Wedding", "Photographer retainer"),
    expense(-20, 950, "Attire", "", "Wedding dress alterations"),
    expense(-14, 300, "Invitations", "", "Save-the-date printing"),
    expense(-10, 2200, "Catering", "Reception", "Catering deposit"),
    expense(-5, 600, "Decor", "Reception", "Floral consultation deposit"),
    expense(5, 450, "Miscellaneous", "Rehearsal", "Rehearsal dinner deposit"),
    expense(10, 380, "Favors", "Reception", "Guest favor samples"),
    expense(-85, 350, "Miscellaneous", "Engagement", "Backyard party supplies"),
    expense(-35, 220, "Miscellaneous", "BridalShower", "Shower decorations"),
    expense(-18, 680, "Miscellaneous", "Bachelorette", "Weekend rental deposit"),
    expense(130, 1800, "Miscellaneous", "Honeymoon", "Flights + resort deposit"),
  ];

  // ---------------- Vendors ----------------
  function vendor(
    category: string,
    name: string,
    status: Vendor["status"],
    cost: number,
    totalPaid: number,
    rating: number,
    phone: string,
    email: string,
    notes = ""
  ): Vendor {
    return {
      id: newId(),
      category,
      name,
      phone,
      email,
      website: `https://${name.toLowerCase().replace(/[^a-z0-9]+/g, "")}.example.com`,
      packageNotes: "",
      cost,
      totalPaid,
      status,
      rating,
      notes,
      createdAt: ts,
      updatedAt: ts,
    };
  }

  const vendors: Vendor[] = [
    // Same name as Settings.venueName/WINNER_VENUE_NAME above, on purpose —
    // Vendor.name is matched against Settings.venueName by plain string (see
    // findVendorByName's doc comment) to show a paid badge on the Wedding
    // page's Venue card, exactly like "mark winner" on Venue Comparison
    // would produce for a real user.
    vendor("Venue", WINNER_VENUE_NAME, "Confirmed", 8500, 8500, 5, "555-0100", "events@ivygardenestate.example", "Full buyout, ceremony + reception"),
    vendor("Photography", "Golden Hour Photography", "Booked", 3200, 800, 5, "555-0101", "hello@goldenhour.example", "Full-day coverage, two shooters"),
    vendor("Catering", "Harvest Table Catering", "Confirmed", 6800, 2200, 4, "555-0102", "events@harvesttable.example", "Plated dinner for 120"),
    vendor("DJ / Band", "The Night Owls", "Contacted", 1500, 0, 0, "555-0103", "booking@nightowls.example"),
    vendor("Florist", "Petal & Stem", "Researching", 0, 0, 0, "555-0104", "info@petalstem.example", "Waiting on a quote"),
  ];

  // ---------------- Venue options (Venue Comparison) ----------------
  function venueOption(
    name: string,
    address: string,
    capacity: number,
    indoorOutdoor: VenueOption["indoorOutdoor"],
    isWinner: boolean,
    fees: Partial<VenueOption>
  ): VenueOption {
    return {
      id: newId(),
      name,
      photoUrl: "",
      website: `https://${name.toLowerCase().replace(/[^a-z0-9]+/g, "")}.example.com`,
      phone: "555-0200",
      email: `events@${name.toLowerCase().replace(/[^a-z0-9]+/g, "")}.example.com`,
      address,
      capacity,
      indoorOutdoor,
      exclusiveUse: isWinner,
      venueFee: 0,
      siteFee: 0,
      ceremonyFee: 0,
      receptionFee: 0,
      setupFee: 0,
      cleanupFee: 0,
      serviceCharge: 0,
      foodAndDrinks: 0,
      alcohol: 0,
      cakeCuttingFee: 0,
      isWinner,
      notes: "",
      createdAt: ts,
      updatedAt: ts,
      ...fees,
    };
  }

  const venueOptions: VenueOption[] = [
    venueOption(WINNER_VENUE_NAME, WINNER_VENUE_ADDRESS, 150, "Both", true, {
      venueFee: 4200,
      siteFee: 500,
      ceremonyFee: 800,
      receptionFee: 1200,
      setupFee: 300,
      cleanupFee: 300,
      serviceCharge: 400,
      foodAndDrinks: 6800,
      alcohol: 2100,
      cakeCuttingFee: 150,
      notes: "Our winner — garden ceremony space plus an indoor reception hall.",
    }),
    venueOption("Lakeside Manor", "12 Harbor Rd, Sonoma, CA", 120, "Indoor", false, {
      venueFee: 5000,
      siteFee: 600,
      ceremonyFee: 900,
      receptionFee: 1400,
      setupFee: 350,
      cleanupFee: 350,
      serviceCharge: 500,
      foodAndDrinks: 7200,
      alcohol: 2400,
      cakeCuttingFee: 150,
      notes: "Beautiful lake view, but booked out most Saturdays next year.",
    }),
    venueOption("Old Mill Barn", "88 Millstone Way, Petaluma, CA", 100, "Outdoor", false, {
      venueFee: 3200,
      siteFee: 400,
      ceremonyFee: 600,
      receptionFee: 900,
      setupFee: 250,
      cleanupFee: 250,
      serviceCharge: 300,
      foodAndDrinks: 5600,
      alcohol: 1800,
      cakeCuttingFee: 100,
      notes: "Rustic and affordable, no backup plan for rain.",
    }),
  ];

  // ---------------- Rooms (Seating: Reception + Rehearsal) ----------------
  function room(name: string, shape: Room["shape"], seats: number, x: number, y: number, occasion: Room["occasion"]): Room {
    return { id: newId(), name, shape, seats, x, y, occasion, createdAt: ts, updatedAt: ts };
  }

  // A 500-guest reception floor: a 10-seat Head Table up front, a small open
  // strip just behind it for the dance floor/DJ/bar/cake table (see
  // floorPlanElements below), then 48 numbered guest tables of 10 seats each
  // on a clean 6-row x 8-col grid filling the rest of the floor. 10 head-
  // table seats + 480 grid seats = 490 total capacity — exactly enough to
  // seat 490 of the wedding's 500 guests, with the last 10 deliberately left
  // unseated (see guests below) so the Guests screen's "Needs a seat" group
  // has a realistic-sized backlog to show, not a token single entry.
  const headTable = room("Head Table", "rectangle", 10, 50, 6, "Reception");
  const guestTables: Room[] = [];
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 8; col++) {
      const t = guestTables.length;
      guestTables.push(
        room(
          `Table ${t + 1}`,
          // A sprinkle of square tables so the floor plan isn't uniform.
          t % 9 === 4 ? "square" : "round",
          10,
          7 + col * 12,
          24 + row * 12,
          "Reception"
        )
      );
    }
  }
  const rehearsalTable = room("Rehearsal Dinner Table", "rectangle", 10, 50, 40, "Rehearsal");

  const rooms: Room[] = [headTable, ...guestTables, rehearsalTable];

  // ---------------- Floor Plan Elements (Seating: venue landmarks) ----------------
  function floorPlanElement(
    kind: FloorPlanElement["kind"],
    x: number,
    y: number,
    occasion: FloorPlanElement["occasion"] = "Reception",
    label = ""
  ): FloorPlanElement {
    return { id: newId(), occasion, kind, label, x, y, createdAt: ts, updatedAt: ts };
  }

  const floorPlanElements: FloorPlanElement[] = [
    // Clustered in the open strip between the Head Table (y 6) and the first
    // row of guest tables (y 24) — clear of every grid x/y value below.
    floorPlanElement("CakeTable", 50, 11),
    floorPlanElement("DjBooth", 15, 16),
    floorPlanElement("DanceFloor", 50, 16),
    floorPlanElement("Bar", 85, 16),
    // Perimeter fixtures, placed off the grid's own coordinates.
    floorPlanElement("WelcomeTable", 3, 95),
    floorPlanElement("Entrance", 50, 99),
    floorPlanElement("BuffetTable", 97, 30),
    floorPlanElement("Restroom", 97, 95),
    floorPlanElement("FireExit", 3, 3),
  ];

  // ---------------- Guests ----------------
  const MEALS = ["Meat", "Vegetarian", "Vegan", "Gluten Free"];
  const TAGS = ["Bride Family", "Bride Friend", "Bride Work", "Groom Family", "Groom Friend", "Groom Work", "Couple Friend"];
  const ALL_OCCASIONS_INVITE: Occasion[] = ["Rehearsal", "Reception", "Wedding"];
  const RECEPTION_ONLY: Occasion[] = ["Reception", "Wedding"];
  // The Maid of Honor and the bride's closest friends/family also show up on
  // the Engagement/Bridal Shower/Bachelorette planner screens (each filters
  // Guest.invitedTo by its own occasion) — without at least a few guests
  // tagged this way those three screens' Guests section looks empty even
  // with a fully populated main guest list.
  const MOH_ALL_CELEBRATIONS: Occasion[] = ["Engagement", "BridalShower", "Bachelorette", "Rehearsal", "Reception", "Wedding"];
  const BRIDE_FRIEND_CELEBRATIONS: Occasion[] = ["BridalShower", "Bachelorette", "Reception", "Wedding"];
  const ENGAGEMENT_PLUS_RECEPTION: Occasion[] = ["Engagement", "Reception", "Wedding"];

  function guest(
    name: string,
    rsvp: Guest["rsvp"],
    mealPreference: string,
    guestTag: string,
    isChild: boolean,
    invitedTo: Occasion[],
    receptionRoomId = "",
    receptionSeatIndex = -1,
    rehearsalRoomId = "",
    rehearsalSeatIndex = -1,
    saveTheDateSent = true,
    invitationSent = true,
    arrivalTime = "",
    notes = ""
  ): Guest {
    return {
      id: newId(),
      name,
      receptionRoomId,
      receptionSeatIndex,
      rehearsalRoomId,
      rehearsalSeatIndex,
      rsvp,
      mealPreference,
      guestTag,
      isChild,
      saveTheDateSent,
      invitationSent,
      invitedTo,
      phone: "",
      email: "",
      address: "",
      arrivalTime,
      arrived: false,
      notes,
      createdAt: ts,
      updatedAt: ts,
    };
  }

  const guests: Guest[] = [
    guest("Jamie Rivera", "Yes", "Vegetarian", "Bride Family", false, ALL_OCCASIONS_INVITE, headTable.id, 0, rehearsalTable.id, 0, true, true, "13:00", "Bride"),
    guest("Alex Chen", "Yes", "Meat", "Groom Family", false, ALL_OCCASIONS_INVITE, headTable.id, 1, rehearsalTable.id, 1, true, true, "13:00", "Groom"),
    guest("Sarah Williams", "Yes", "Meat", "Bride Friend", false, MOH_ALL_CELEBRATIONS, headTable.id, 2, rehearsalTable.id, 2, true, true, "13:00", "Maid of honor"),
    guest("Matthew Davis", "Yes", "Meat", "Groom Friend", false, ALL_OCCASIONS_INVITE, headTable.id, 3, rehearsalTable.id, 3, true, true, "13:00", "Best man"),
    guest("Olivia Taylor", "Yes", "Vegan", "Bride Family", false, BRIDE_FRIEND_CELEBRATIONS, guestTables[0].id, 0, "", -1, true, true, "14:00"),
    guest("John Carter", "Yes", "Meat", "Bride Family", false, ENGAGEMENT_PLUS_RECEPTION, guestTables[0].id, 1, "", -1, true, true, "14:00"),
    guest("Sophia Wilson", "Pending", "Gluten Free", "Bride Family", false, RECEPTION_ONLY, "", -1, "", -1, true, false),
    guest("Michael Smith", "Yes", "Vegetarian", "Groom Family", false, ENGAGEMENT_PLUS_RECEPTION, guestTables[0].id, 3, "", -1, true, true, "14:00", "Allergic to shellfish"),
    guest("Emily Johnson", "Yes", "Meat", "Bride Friend", false, BRIDE_FRIEND_CELEBRATIONS, guestTables[1].id, 0, "", -1, true, true, "14:30"),
    guest("Chris Anderson", "Yes", "Meat", "Groom Friend", false, ENGAGEMENT_PLUS_RECEPTION, guestTables[1].id, 1, "", -1, true, true, "14:30"),
    guest("Priya Patel", "No", "Vegetarian", "Couple Friend", false, RECEPTION_ONLY, "", -1, "", -1, true, true, "", "Can't make it, sending a gift"),
    guest("Marcus Lee", "Yes", "Meat", "Groom Work", false, RECEPTION_ONLY, guestTables[2].id, 0, "", -1, true, true, "14:45"),
    guest("Grace Kim", "Pending", "Vegan", "Bride Work", false, RECEPTION_ONLY, "", -1, "", -1, true, false),
    guest("Noah Rivera", "Yes", "", "Bride Family", true, RECEPTION_ONLY, "", -1, "", -1, true, true, "", "Flower boy, needs a kid's meal"),
    guest("Ava Thompson", "Pending", "", "Groom Family", true, RECEPTION_ONLY, "", -1, "", -1, true, false),
    guest("Daniel Osei", "Yes", "Meat", "Couple Friend", false, RECEPTION_ONLY),
    guest("Ling Zhao", "Pending", "Vegetarian", "Bride Work", false, RECEPTION_ONLY, "", -1, "", -1, true, false),
    guest("Aiden Murphy", "No", "Meat", "Groom Friend", false, RECEPTION_ONLY, "", -1, "", -1, false, false, "", "Declined, work conflict"),
    guest("Freya Larsen", "Yes", "Gluten Free", "Couple Friend", false, RECEPTION_ONLY),
    guest("Omar Farouk", "Pending", "Meat", "Groom Work", false, RECEPTION_ONLY, "", -1, "", -1, true, false),
  ];

  // ---------------- Generated reception guests (fills out 500 total) ----------------
  // The 20 named guests above account for the wedding party, close family,
  // and a few named RSVPs/regrets — but only partly fill the Head Table and
  // the first three guest tables. This block fills every seat they left
  // open (6 at the Head Table, 6/8/8 at Tables 1-3, all 10 at every other
  // table) plus 2 more guests left deliberately unseated, so the 8 named
  // unseated guests above become 10 unseated total, and the wedding lands on
  // an even, round 500.
  const FIRSTS = [
    "Liam", "Mia", "Elena", "Diego", "Chloe", "Felix", "Nadia", "Kwame", "Ingrid", "Mateo",
    "Rosa", "Tomas", "Hannah", "Amara", "Viktor", "Sofia", "Ethan", "Yuki", "Leila", "Andre",
    "Bianca", "Cole", "Dahlia", "Emil", "Farah", "Gideon", "Hazel", "Ivan", "Jasmine", "Kai",
    "Lucia", "Milan", "Nora", "Oscar", "Paloma", "Quinn", "Ruben", "Selma", "Theo", "Vera",
    "Zara", "Levi", "Nina", "Otis", "Petra", "Rafael", "Simone", "Talia", "Wesley", "Yara",
  ];
  const LASTS = [
    "Nguyen", "Okafor", "Silva", "Haddad", "Novak", "Berg", "Costa", "Dubois", "Eriksen", "Fontaine",
    "Garcia", "Huang", "Ibrahim", "Jansen", "Kaur", "Lombardi", "Mensah", "Nakamura", "Petrov", "Quintero",
    "Rossi", "Santos", "Tanaka", "Ueda", "Vargas", "Weber", "Xu", "Yilmaz", "Zhang", "Adeyemi",
    "Bianchi", "Castillo", "Dimitrov", "Elmore", "Ferreira", "Gonzalez", "Hoffman", "Iyer", "Jimenez", "Kowalski",
    "Lindqvist", "Moreau", "Nilsen", "Pereira", "Quinlan", "Reyes", "Sorensen", "Torres", "Voss", "Wallace",
  ];
  const NOTE_CYCLE: Array<[number, string]> = [
    [23, "+1"],
    [41, "Wheelchair access"],
  ];
  // tableIndex clusters each table around ONE mostly-dominant guest tag
  // (cycling through the 7 tags table by table) instead of round-robining
  // guestTag by raw guest index — the old i % TAGS.length scheme meant every
  // ~10-seat table cut across all 7 tags roughly evenly, so the Guests
  // screen's per-table "Mostly X" composition label never had a real
  // majority to report. Every 4th seat still gets a different (rotating)
  // tag so a table isn't unrealistically 100% one tag.
  function generatedGuest(i: number, tableIndex: number, receptionRoomId: string, receptionSeatIndex: number): Guest {
    const name = `${FIRSTS[i % FIRSTS.length]} ${LASTS[(i + Math.floor(i / FIRSTS.length) * 7) % LASTS.length]}`;
    const seated = receptionRoomId !== "";
    const rsvp: Guest["rsvp"] = seated ? "Yes" : i % 2 === 0 ? "Pending" : "No";
    const mealPreference = MEALS[i % MEALS.length];
    const dominantTagIdx = tableIndex % TAGS.length;
    const guestTag =
      receptionSeatIndex >= 0 && receptionSeatIndex % 4 === 3
        ? TAGS[(dominantTagIdx + 1 + Math.floor(receptionSeatIndex / 4)) % TAGS.length]
        : TAGS[dominantTagIdx];
    const isChild = i % 53 === 0;
    // Arrivals staggered in 15-minute waves from 16:00 to 18:45 (Reception start).
    const slot = i % 12;
    const arrivalTime = seated ? `${16 + Math.floor(slot / 4)}:${String((slot % 4) * 15).padStart(2, "0")}` : "";
    const notes = NOTE_CYCLE.find(([step]) => i > 0 && i % step === 0)?.[1] ?? "";
    return guest(
      name,
      rsvp,
      mealPreference,
      guestTag,
      isChild,
      RECEPTION_ONLY,
      receptionRoomId,
      receptionSeatIndex,
      "",
      -1,
      i % 29 !== 0,
      i % 31 !== 0,
      arrivalTime,
      notes
    );
  }

  let gi = 0;
  let tableIdx = 0;
  for (let seatIndex = 4; seatIndex < 10; seatIndex++) guests.push(generatedGuest(gi++, tableIdx, headTable.id, seatIndex));
  tableIdx++;
  for (let seatIndex = 4; seatIndex < 10; seatIndex++) guests.push(generatedGuest(gi++, tableIdx, guestTables[0].id, seatIndex));
  tableIdx++;
  for (let seatIndex = 2; seatIndex < 10; seatIndex++) guests.push(generatedGuest(gi++, tableIdx, guestTables[1].id, seatIndex));
  tableIdx++;
  for (let seatIndex = 2; seatIndex < 10; seatIndex++) guests.push(generatedGuest(gi++, tableIdx, guestTables[2].id, seatIndex));
  tableIdx++;
  for (let t = 3; t < guestTables.length; t++) {
    for (let seatIndex = 0; seatIndex < 10; seatIndex++) guests.push(generatedGuest(gi++, tableIdx, guestTables[t].id, seatIndex));
    tableIdx++;
  }
  // 2 more, left unseated alongside the 8 named guests above with no seat —
  // 10 unseated total out of 500.
  guests.push(generatedGuest(gi++, tableIdx++, "", -1));
  guests.push(generatedGuest(gi++, tableIdx++, "", -1));

  // ---------------- Wedding Party ----------------
  // Linked to the matching Guest record by name where one exists (Sarah
  // Williams, Matthew Davis, etc. — see the guests array above), same as a
  // real "Pick from your guests" pick would do, so this demo shows the
  // linked RSVP/seat status instead of leaving it looking unseated. Linda
  // Rivera and David Chen have no matching guest yet, same as any wedding
  // party member added before their guest record exists.
  function partyMember(role: string, name: string, side: WeddingPartyMember["side"], duties: string, giftIdea = ""): WeddingPartyMember {
    return {
      id: newId(),
      role,
      name,
      side,
      phone: "",
      email: "",
      duties,
      giftIdea,
      notes: "",
      guestId: guests.find((g) => g.name === name)?.id ?? "",
      createdAt: ts,
      updatedAt: ts,
    };
  }

  const weddingParty: WeddingPartyMember[] = [
    partyMember("Maid of Honor", "Sarah Williams", "Bride", "Help plan the bachelorette, give a toast", "Personalized robe"),
    partyMember("Bridesmaid", "Olivia Taylor", "Bride", "Help with day-of coordination", "Jewelry set"),
    partyMember("Bridesmaid", "Emily Johnson", "Bride", "Help with decor setup"),
    partyMember("Parent of the Bride", "Linda Rivera", "Bride", "Walk the bride down the aisle"),
    partyMember("Best Man", "Matthew Davis", "Groom", "Plan the bachelor party, give a toast", "Engraved flask"),
    partyMember("Groomsman", "Chris Anderson", "Groom", "Help with transportation"),
    partyMember("Groomsman", "Marcus Lee", "Groom", "Greet guests at the door"),
    partyMember("Parent of the Groom", "David Chen", "Groom", "Give a welcome speech"),
  ];

  function aislePosition(order: number, roleA: string, nameA: string, roleB: string, nameB: string, notes = ""): AislePosition {
    return { id: newId(), order, roleA, nameA, roleB, nameB, notes, createdAt: ts, updatedAt: ts };
  }

  const aisleOrder: AislePosition[] = [
    aislePosition(1, "Officiant", "Rev. Jane Carter", "", ""),
    aislePosition(2, "Parent of the Groom", "David Chen", "Parent of the Bride", "Linda Rivera"),
    aislePosition(3, "Best Man", "Matthew Davis", "Maid of Honor", "Sarah Williams"),
    aislePosition(4, "Groomsman", "Chris Anderson", "Bridesmaid", "Olivia Taylor"),
    aislePosition(5, "Groomsman", "Marcus Lee", "Bridesmaid", "Emily Johnson"),
    aislePosition(6, "", "", "", "", "Ring bearer and flower girl, then the couple"),
  ];

  function contributor(name: string, amount: number, notes = ""): Contributor {
    return { id: newId(), name, amount, notes, createdAt: ts, updatedAt: ts };
  }

  // Generic labels, not sample character names: the wedding profile (partner
  // names) lives in Settings, which demo mode never seeds (see file header),
  // so there's no real couple name to attribute a contribution to here.
  const contributors: Contributor[] = [
    contributor("Partner 1", 5500),
    contributor("Partner 2", 4350),
    contributor("Partner 1's Parents", 5900),
    contributor("Partner 2's Parents", 2100),
  ];

  // ---------------- Registry ----------------
  function registryItem(item: string, store: string, price: number, status: RegistryItem["status"], purchasedBy = ""): RegistryItem {
    return { id: newId(), item, store, price, purchasedBy, status, notes: "", createdAt: ts, updatedAt: ts };
  }
  const registryItems: RegistryItem[] = [
    registryItem("Stand mixer", "Williams Sonoma", 429, "Purchased", "John Carter"),
    registryItem("Cast iron dutch oven", "Williams Sonoma", 249, "Reserved"),
    registryItem("Espresso machine", "Crate & Barrel", 599, "Wanted"),
    registryItem("Bedding set", "Crate & Barrel", 189, "Wanted"),
  ];

  // ---------------- Wedding Party Gifts ----------------
  function partyGift(weddingPartyMemberId: string, item: string, cost: number, status: PartyGift["status"]): PartyGift {
    return { id: newId(), weddingPartyMemberId, item, cost, status, notes: "", createdAt: ts, updatedAt: ts };
  }
  const partyGifts: PartyGift[] = [
    partyGift(weddingParty[0].id, "Personalized robe", 65, "Ordered"),
    partyGift(weddingParty[4].id, "Engraved flask", 40, "Idea"),
    partyGift(weddingParty[1].id, "Jewelry set", 85, "Given"),
  ];

  // ---------------- Stationery ----------------
  function stationeryItem(
    category: string,
    itemName: string,
    quantity: number,
    designStatus: StationeryItem["designStatus"],
    printStatus: StationeryItem["printStatus"],
    dueOffset: number,
    designCost: number,
    printCostPerUnit: number,
    amountPaid: number
  ): StationeryItem {
    return {
      id: newId(), category, itemName, quantity, designStatus, printStatus, vendorSource: "Paper & Ink",
      dueDate: addDaysISO(today, dueOffset), designCost, printCostPerUnit, notes: "", amountPaid, createdAt: ts, updatedAt: ts,
    };
  }
  const stationeryItems: StationeryItem[] = [
    stationeryItem("Before the Wedding", "Save-the-Date Cards", 100, "Completed", "Ordered", -30, 150, 1, 250),
    stationeryItem("Before the Wedding", "Wedding Invitation Suite", 100, "InProgress", "NotOrdered", 20, 200, 1.5, 200),
    stationeryItem("Day of", "Ceremony Programs", 120, "NotStarted", "NotNeeded", 60, 0, 0, 0),
    stationeryItem("Day of", "Thank-You Notes", 120, "NotStarted", "NotNeeded", 130, 100, 0.75, 0),
  ];

  // ---------------- Moodboard ----------------
  // Bundled locally (public/moodboard/) rather than hotlinked, same reason
  // every deco/sticker asset is local: demo mode has to render identically
  // offline and on the deployed static site with no dependency on a
  // third-party URL staying alive. Sample/demo content only — a real
  // couple's own moodboard is whatever external links they paste in
  // themselves (see MoodboardScreen's own doc comment).
  const moodboardImages: MoodboardImage[] = [
    { id: newId(), imageUrl: "/moodboard/beach-path.webp", caption: "Coastal ceremony backdrop", sortOrder: 1, createdAt: ts, updatedAt: ts },
    { id: newId(), imageUrl: "/moodboard/neutral-lounge.webp", caption: "Neutral, minimalist lounge styling", sortOrder: 2, createdAt: ts, updatedAt: ts },
    { id: newId(), imageUrl: "/moodboard/autumn-couple.webp", caption: "Cozy autumn keepsake illustration", sortOrder: 3, createdAt: ts, updatedAt: ts },
  ];

  // ---------------- Decor ----------------
  function decorItem(item: string, location: string, vendor: string, costPerUnit: number, quantity: number, buyOrRent: DecorItem["buyOrRent"], status: DecorItem["status"], amountPaid: number): DecorItem {
    return { id: newId(), item, location, vendor, costPerUnit, quantity, buyOrRent, status, photoUrl: "", notes: "", amountPaid, createdAt: ts, updatedAt: ts };
  }
  const decorItems: DecorItem[] = [
    decorItem("Hanging lanterns", "Ceremony Venue", "Luminous Events", 40, 8, "Rent", "Confirmed", 320),
    decorItem("Table runners", "Reception Venue", "Luminous Events", 12, 15, "Buy", "Confirmed", 90),
    decorItem("Cake stand", "Reception Venue", "", 60, 1, "Rent", "ToBeDecided", 0),
  ];

  // ---------------- Flowers ----------------
  function flowerArrangement(item: string, florist: string, costPerUnit: number, quantity: number, status: FlowerArrangement["status"], flowersNeeded: string, amountPaid: number): FlowerArrangement {
    return { id: newId(), item, florist, costPerUnit, quantity, status, flowersNeeded, photoUrl: "", notes: "", amountPaid, createdAt: ts, updatedAt: ts };
  }
  const flowerArrangements: FlowerArrangement[] = [
    flowerArrangement("Bridal bouquet", "Petal & Stem", 180, 1, "Confirmed", "Peonies, garden roses", 180),
    flowerArrangement("Centerpieces", "Petal & Stem", 65, 15, "ToBeDecided", "Eucalyptus, ranunculus", 0),
  ];

  // ---------------- Attire & Makeup ----------------
  function attireItem(occasion: Occasion | "", forPersonOrRole: string, category: AttireItem["category"]): AttireItem {
    return { id: newId(), occasion, forPersonOrRole, category, photoUrls: [], notes: "", createdAt: ts, updatedAt: ts };
  }
  const attireItems: AttireItem[] = [
    attireItem("Wedding", "Bride", "Attire"),
    attireItem("Wedding", "Bride", "Hair"),
    attireItem("Wedding", "Groom", "Attire"),
  ];

  // ---------------- Accommodation ----------------
  function accommodationBooking(occasion: Occasion | "", guestName: string, accommodationName: string, roomNumber: string, checkInOffset: number, checkOutOffset: number): AccommodationBooking {
    return {
      id: newId(), occasion, guestName, accommodationName, roomNumber,
      checkInDate: addDaysISO(today, checkInOffset), checkInTime: "15:00",
      checkOutDate: addDaysISO(today, checkOutOffset), checkOutTime: "11:00",
      notes: "", createdAt: ts, updatedAt: ts,
    };
  }
  const accommodationBookings: AccommodationBooking[] = [
    accommodationBooking("Wedding", "Alex Chen", "Sunset Resort", "201", 118, 121),
    accommodationBooking("Wedding", "Sarah Williams", "Sunset Resort", "202", 119, 121),
    accommodationBooking("Honeymoon", "Jamie Rivera", "Bali Beach Resort", "305", 130, 137),
  ];

  // ---------------- Transportation ----------------
  function transportBooking(transportFor: string, vendorName: string, vendorContact: string, pickupLocation: string, dropoffLocation: string, pickupOffset: number, pickupTime: string, cost: number, amountPaid: number): TransportBooking {
    return {
      id: newId(), transportFor, vendorName, vendorContact, pickupLocation, dropoffLocation,
      pickupDate: addDaysISO(today, pickupOffset), pickupTime, cost, amountPaid, notes: "", createdAt: ts, updatedAt: ts,
    };
  }
  const transportBookings: TransportBooking[] = [
    transportBooking("Couple", "Royal Touch Event Shuttles", "555-0300", "Hotel", "Ceremony Venue", 120, "14:00", 250, 250),
    transportBooking("Guests", "Royal Touch Event Shuttles", "555-0300", "Hotel", "Reception Venue", 120, "17:00", 600, 300),
    transportBooking("Wedding Party", "Royal Touch Event Shuttles", "555-0300", "Hotel", "Ceremony Venue", 120, "13:00", 180, 0),
    transportBooking("Getaway Car", "Vintage Wheels Co.", "555-0311", "Reception Venue", "Hotel", 120, "22:00", 150, 150),
  ];

  // ---------------- Schedule (Itinerary + Activities) ----------------
  function scheduleItem(occasion: Occasion | "", kind: ScheduleItem["kind"], time: string, title: string, location: string, personInCharge: string): ScheduleItem {
    return { id: newId(), occasion, kind, time, title, location, personInCharge, notes: "", createdAt: ts, updatedAt: ts };
  }
  const scheduleItems: ScheduleItem[] = [
    scheduleItem("Wedding", "Itinerary", "14:00", "Ceremony begins", "Ceremony Venue", "Officiant"),
    scheduleItem("Wedding", "Itinerary", "15:00", "Cocktail hour", "Reception Venue", "Caterer"),
    scheduleItem("Wedding", "Itinerary", "18:00", "Reception begins", "Reception Venue", "Coordinator"),
    scheduleItem("Wedding", "Activity", "19:30", "Lawn games", "Reception Lawn", "Best Man"),
    scheduleItem("Reception", "Activity", "21:00", "Late-night snack bar", "Reception Venue", "Caterer"),
  ];

  // ---------------- Music ----------------
  let musicOrder = 0;
  function musicItem(occasion: Occasion | "", moment: string, song: string, artist: string): MusicItem {
    return { id: newId(), occasion, moment, song, artist, notes: "", order: ++musicOrder, createdAt: ts, updatedAt: ts };
  }
  const musicItems: MusicItem[] = [
    musicItem("Wedding", "Processional", "Canon in D", "Pachelbel"),
    musicItem("Wedding", "Bride's Entrance", "A Thousand Years", "Christina Perri"),
    musicItem("Wedding", "Signing of the Register", "Clair de Lune", "Debussy"),
    musicItem("Wedding", "Recessional", "Signed, Sealed, Delivered", "Stevie Wonder"),
    musicItem("Wedding", "First Dance", "Perfect", "Ed Sheeran"),
    musicItem("Reception", "Grand Entrance", "Crazy in Love", "Beyoncé"),
    musicItem("Reception", "Reception Open", "Uptown Funk", "Bruno Mars"),
    musicItem("Reception", "Parent Dances", "What a Wonderful World", "Louis Armstrong"),
    musicItem("Reception", "Cake Cutting", "Sugar", "Maroon 5"),
    musicItem("Reception", "Last Dance", "Time of My Life", "Bill Medley & Jennifer Warnes"),
    musicItem("Rehearsal", "Dinner Background", "Fly Me to the Moon", "Frank Sinatra"),
  ];

  // ---------------- Packing List ----------------
  function packingItem(occasion: Occasion | "", item: string, category: string, assignedTo: string, packed: boolean): PackingItem {
    return { id: newId(), occasion, item, category, assignedTo, packed, createdAt: ts, updatedAt: ts };
  }
  const packingItems: PackingItem[] = [
    packingItem("Wedding", "Wedding dress", "Bride Suite", "Sarah Williams", true),
    packingItem("Wedding", "Vows & rings", "Ceremony", "Alex", false),
    packingItem("Wedding", "Phone chargers", "Emergency", "Alex", false),
    packingItem("Honeymoon", "Passports", "Travel Docs", "Both of us", true),
    packingItem("Honeymoon", "Swimsuits", "Clothing", "Both of us", false),
  ];

  // ---------------- Photo & Video Shot List ----------------
  function shotListItem(shotDescription: string, category: string, priority: ShotListItem["priority"], captured: boolean): ShotListItem {
    return { id: newId(), shotDescription, category, priority, captured, photoUrl: "", createdAt: ts, updatedAt: ts };
  }
  const shotListItems: ShotListItem[] = [
    shotListItem("Bride getting ready", "Getting Ready", "High", false),
    shotListItem("First look", "Ceremony", "VeryHigh", false),
    shotListItem("Rings close-up", "Ceremony", "Medium", false),
  ];

  // ---------------- Food & Drinks ----------------
  function menuItem(occasion: MenuItem["occasion"], course: MenuItem["course"], item: string, tastingRating: number, amount: number, qty: number, final: boolean): MenuItem {
    return { id: newId(), occasion, course, item, tastingRating, amount, qty, final, createdAt: ts, updatedAt: ts };
  }
  const menuItems: MenuItem[] = [
    menuItem("Reception", "Appetizer", "Bruschetta", 4.5, 8, 50, true),
    menuItem("Reception", "MainCourse", "Grilled Salmon", 5, 20, 40, true),
    menuItem("Rehearsal", "Appetizer", "Stuffed Mushrooms", 4, 10, 30, true),
    menuItem("Rehearsal", "MainCourse", "Chicken Alfredo", 4.5, 16, 30, false),
  ];

  // ---------------- Pre-Wedding Events (Occasion Profiles) ----------------
  function occasionProfile(occasion: OccasionProfile["occasion"], dateOffset: number, venue: string, theme: string, budget: number): OccasionProfile {
    return { id: newId(), occasion, date: addDaysISO(today, dateOffset), time: "18:00", venue, theme, budget, createdAt: ts, updatedAt: ts };
  }
  const occasionProfiles: OccasionProfile[] = [
    occasionProfile("Engagement", -90, "Rooftop Lounge", "City lights", 1500),
    occasionProfile("BridalShower", -30, "Linda's backyard", "Garden tea party", 800),
    occasionProfile("Bachelorette", -14, "Downtown loft", "", 1200),
    // venue/theme go unused on the Honeymoon screen (no venue field there,
    // see HoneymoonScreen.tsx) — left blank rather than populated-but-hidden.
    occasionProfile("Honeymoon", 130, "", "", 6000),
  ];

  // ---------------- Gifts & Thank You ----------------
  function giftReceived(guestName: string, giftDescription: string, dateReceivedOffset: number, thankYouSent: boolean): GiftReceived {
    return {
      id: newId(), guestName, giftDescription, dateReceived: addDaysISO(today, dateReceivedOffset),
      thankYouSent, thankYouSentDate: thankYouSent ? addDaysISO(today, dateReceivedOffset + 5) : "",
      notes: "", createdAt: ts, updatedAt: ts,
    };
  }
  const giftsReceived: GiftReceived[] = [
    giftReceived("Emily Johnson", "Crystal vase", -10, true),
    giftReceived("Marcus Lee", "Gift card", -8, false),
  ];

  // ---------------- Appointments ----------------
  function appointment(vendorId: string, title: string, dateOffset: number, time: string, location: string): Appointment {
    return { id: newId(), vendorId, title, date: addDaysISO(today, dateOffset), time, location, notes: "", createdAt: ts, updatedAt: ts };
  }
  const appointments: Appointment[] = [
    appointment(vendors[1].id, "Final menu tasting", 20, "12:00", "Harvest Table Catering"),
    appointment("", "Dress fitting", 15, "10:00", "Elegant Bridal Boutique"),
  ];

  // ---------------- Vendor Questions ----------------
  function vendorQuestion(vendorId: string, question: string, answer: string, dateAskedOffset: number, status: VendorQuestion["status"]): VendorQuestion {
    return { id: newId(), vendorId, question, answer, dateAsked: addDaysISO(today, dateAskedOffset), status, createdAt: ts, updatedAt: ts };
  }
  const vendorQuestions: VendorQuestion[] = [
    vendorQuestion(vendors[0].id, "Do you bring a backup shooter?", "Yes, included in the package.", -5, "Answered"),
    vendorQuestion(vendors[2].id, "What's your cancellation policy?", "", -2, "Open"),
  ];

  // ---------------- Extra Entries (Calendar) ----------------
  function calendarEntry(title: string, dueOffset: number, done: boolean): CalendarEntry {
    return { id: newId(), title, dueDate: addDaysISO(today, dueOffset), done, createdAt: ts, updatedAt: ts };
  }
  const calendarEntries: CalendarEntry[] = [
    calendarEntry("Dentist appointment", 3, false),
    calendarEntry("Renew passport", 30, false),
  ];

  // ---------------- Vendor Comparison (general — dress/cake, not yet in Vendors) ----------------
  function vendorCandidate(category: string, name: string, cost: number, rating: number, isWinner: boolean): VendorCandidate {
    return {
      id: newId(), category, name, phone: "", email: "",
      website: `https://${name.toLowerCase().replace(/[^a-z0-9]+/g, "")}.example.com`,
      cost, rating, isWinner, notes: "", createdAt: ts, updatedAt: ts,
    };
  }
  const vendorCandidates: VendorCandidate[] = [
    vendorCandidate("Wedding Dress", "Elegant Bridal Boutique", 1800, 5, true),
    vendorCandidate("Wedding Dress", "The White Room", 2200, 4, false),
    vendorCandidate("Cake", "Sweet Layers Bakery", 650, 5, true),
    vendorCandidate("Cake", "Buttercream & Co.", 580, 4, false),
  ];

  // ---------------- Emergency Contacts (Wedding Day Guide) ----------------
  function emergencyContact(name: string, role: string, phone: string): EmergencyContact {
    return { id: newId(), name, role, phone, notes: "", createdAt: ts, updatedAt: ts };
  }
  const emergencyContacts: EmergencyContact[] = [
    emergencyContact("Sarah Williams", "Maid of Honor", "555-2001"),
    emergencyContact("Linda Rivera", "Mother of the Bride", "555-2002"),
    emergencyContact("Jamie Ortiz", "Venue Coordinator", "555-0200"),
  ];

  // ---------------- Speeches ----------------
  function speech(speaker: string, role: string, order: number, notes = ""): Speech {
    return { id: newId(), speaker, role, order, notes, createdAt: ts, updatedAt: ts };
  }
  const speeches: Speech[] = [
    speech("Jordan Ellis", "MC", 1, "Welcome everyone, run through dinner timing, intro the first toast."),
    speech("Matthew Davis", "Best Man", 2, "College story (the road trip), how Alex changed after meeting Jamie, closing toast."),
    speech("Sarah Williams", "Maid of Honor", 3),
    speech("Linda Rivera", "Mother of the Bride", 4),
  ];

  return {
    tasks, expenses, rooms, guests, vendors, venueOptions, weddingParty, aisleOrder, contributors,
    registryItems, partyGifts, stationeryItems, moodboardImages, decorItems, flowerArrangements, attireItems,
    accommodationBookings, transportBookings, scheduleItems, musicItems, packingItems, shotListItems, menuItems,
    occasionProfiles, giftsReceived, appointments, vendorQuestions, calendarEntries,
    vendorCandidates, emergencyContacts, speeches, floorPlanElements,
  };
}
