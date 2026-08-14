// Hydrate every store from IndexedDB on boot; seed sample data on first run.

import * as db from "../lib/db";
import { buildDemoSettings, buildSample, type Seed } from "../lib/sample";
import { tryUnlock, type UnlockResult } from "../lib/access";
import { isDemo, setDemoFlag } from "../lib/demo";
import { useTasks } from "./useTasks";
import { useExpenses } from "./useExpenses";
import { useRooms } from "./useRooms";
import { useGuests } from "./useGuests";
import { useVendors } from "./useVendors";
import { useVenueOptions } from "./useVenueOptions";
import { useWeddingParty } from "./useWeddingParty";
import { useAisleOrder } from "./useAisleOrder";
import { useContributors } from "./useContributors";
import { useRegistry } from "./useRegistry";
import { usePartyGifts } from "./usePartyGifts";
import { useStationery } from "./useStationery";
import { useMoodboard } from "./useMoodboard";
import { useDecor } from "./useDecor";
import { useFlowers } from "./useFlowers";
import { useAttire } from "./useAttire";
import { useAccommodation } from "./useAccommodation";
import { useTransportation } from "./useTransportation";
import { useSchedule } from "./useSchedule";
import { useMusic } from "./useMusic";
import { usePacking } from "./usePacking";
import { useShotList } from "./useShotList";
import { useMenu } from "./useMenu";
import { useOccasionProfiles } from "./useOccasionProfiles";
import { useGiftsReceived } from "./useGiftsReceived";
import { useAppointments } from "./useAppointments";
import { useVendorQuestions } from "./useVendorQuestions";
import { useCalendarEntries } from "./useCalendarEntries";
import { useVendorCandidates } from "./useVendorCandidates";
import { useEmergencyContacts } from "./useEmergencyContacts";
import { useSpeeches } from "./useSpeeches";
import { useFloorPlanElements } from "./useFloorPlanElements";
import { useSettings } from "./useSettings";
import { resumePendingPush } from "./useSync";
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
  TransportBooking,
  Vendor,
  VendorCandidate,
  VendorQuestion,
  VenueOption,
  WeddingPartyMember,
} from "../lib/types";

// AttireItem.photoUrl (single string) became photoUrls (string[]) after this
// build already shipped, so IndexedDB may still hold pre-migration records
// with no photoUrls array at all — read them defensively here, once, at the
// hydration boundary, instead of every render site downstream having to guard.
function normalizeAttireItem(a: AttireItem): AttireItem {
  if (Array.isArray(a.photoUrls)) return a;
  const legacyUrl = (a as unknown as { photoUrl?: string }).photoUrl;
  return { ...a, photoUrls: legacyUrl ? [legacyUrl] : [] };
}

// MusicItem.order arrived after this build shipped too — same defensive
// read as normalizeAttireItem above. Pre-migration records get sequential
// positions in their stored order (index + 1) rather than all tying at 0,
// so the first reorder tap behaves predictably.
function normalizeMusicItems(items: MusicItem[]): MusicItem[] {
  if (items.every((m) => typeof m.order === "number")) return items;
  // Fallback positions start ABOVE the highest real order already present,
  // not at the item's raw array index — db.all()'s IndexedDB getAll() comes
  // back in primary-key (id) order, not insertion or play order, so an
  // already-migrated item's real order (e.g. 5, from a real reorder tap)
  // could easily land at an early array index and collide with a
  // legacy item that would otherwise also be assigned 5 here. Confirmed
  // live as a real bug this session — the collision doesn't crash (ties
  // just fall back to createdAt, see MusicScreen's sort), but it silently
  // no-ops that pair's reorder arrows and produces an order that doesn't
  // match what normalizeMusicItems' own contract promises.
  const maxOrder = items.reduce((max, m) => (typeof m.order === "number" ? Math.max(max, m.order) : max), 0);
  let next = maxOrder + 1;
  return items.map((m) => (typeof m.order === "number" ? m : { ...m, order: next++ }));
}

async function loadStores() {
  const [
    tasks, expenses, rooms, guests, vendors, venueOptions, weddingParty, aisleOrder, contributors,
    registryItems, partyGifts, stationeryItems, moodboardImages, decorItems, flowerArrangements, attireItems,
    accommodationBookings, transportBookings, scheduleItems, musicItems, packingItems, shotListItems, menuItems,
    occasionProfiles, giftsReceived, appointments, vendorQuestions, calendarEntries,
    vendorCandidates, emergencyContacts, speeches, floorPlanElements,
  ] = await Promise.all([
    db.all<Task>("tasks"),
    db.all<Expense>("expenses"),
    db.all<Room>("rooms"),
    db.all<Guest>("guests"),
    db.all<Vendor>("vendors"),
    db.all<VenueOption>("venueOptions"),
    db.all<WeddingPartyMember>("weddingParty"),
    db.all<AislePosition>("aisleOrder"),
    db.all<Contributor>("contributors"),
    db.all<RegistryItem>("registryItems"),
    db.all<PartyGift>("partyGifts"),
    db.all<StationeryItem>("stationeryItems"),
    db.all<MoodboardImage>("moodboardImages"),
    db.all<DecorItem>("decorItems"),
    db.all<FlowerArrangement>("flowerArrangements"),
    db.all<AttireItem>("attireItems").then((items) => items.map(normalizeAttireItem)),
    db.all<AccommodationBooking>("accommodationBookings"),
    db.all<TransportBooking>("transportBookings"),
    db.all<ScheduleItem>("scheduleItems"),
    db.all<MusicItem>("musicItems").then(normalizeMusicItems),
    db.all<PackingItem>("packingItems"),
    db.all<ShotListItem>("shotListItems"),
    db.all<MenuItem>("menuItems"),
    db.all<OccasionProfile>("occasionProfiles"),
    db.all<GiftReceived>("giftsReceived"),
    db.all<Appointment>("appointments"),
    db.all<VendorQuestion>("vendorQuestions"),
    db.all<CalendarEntry>("calendarEntries"),
    db.all<VendorCandidate>("vendorCandidates"),
    db.all<EmergencyContact>("emergencyContacts"),
    db.all<Speech>("speeches"),
    db.all<FloorPlanElement>("floorPlanElements"),
  ]);
  useTasks.getState().setAll(tasks);
  useExpenses.getState().setAll(expenses);
  useRooms.getState().setAll(rooms);
  useGuests.getState().setAll(guests);
  useVendors.getState().setAll(vendors);
  useVenueOptions.getState().setAll(venueOptions);
  useWeddingParty.getState().setAll(weddingParty);
  useAisleOrder.getState().setAll(aisleOrder);
  useContributors.getState().setAll(contributors);
  useRegistry.getState().setAll(registryItems);
  usePartyGifts.getState().setAll(partyGifts);
  useStationery.getState().setAll(stationeryItems);
  useMoodboard.getState().setAll(moodboardImages);
  useDecor.getState().setAll(decorItems);
  useFlowers.getState().setAll(flowerArrangements);
  useAttire.getState().setAll(attireItems);
  useAccommodation.getState().setAll(accommodationBookings);
  useTransportation.getState().setAll(transportBookings);
  useSchedule.getState().setAll(scheduleItems);
  useMusic.getState().setAll(musicItems);
  usePacking.getState().setAll(packingItems);
  useShotList.getState().setAll(shotListItems);
  useMenu.getState().setAll(menuItems);
  useOccasionProfiles.getState().setAll(occasionProfiles);
  useGiftsReceived.getState().setAll(giftsReceived);
  useAppointments.getState().setAll(appointments);
  useVendorQuestions.getState().setAll(vendorQuestions);
  useCalendarEntries.getState().setAll(calendarEntries);
  useVendorCandidates.getState().setAll(vendorCandidates);
  useEmergencyContacts.getState().setAll(emergencyContacts);
  useSpeeches.getState().setAll(speeches);
  useFloorPlanElements.getState().setAll(floorPlanElements);
}

// Push a full Seed's worth of collections into the in-memory stores, without
// touching Settings — the collection half of loadSampleIntoStores(), split
// out so the Coach Tour can also use it to hand a real user's own
// (snapshotted) data back after previewing the sample, which must NOT
// re-apply the demo wedding profile the way loadSampleIntoStores() itself does.
export function restoreCollections(s: Seed) {
  useTasks.getState().setAll(s.tasks);
  useExpenses.getState().setAll(s.expenses);
  useRooms.getState().setAll(s.rooms);
  useGuests.getState().setAll(s.guests);
  useVendors.getState().setAll(s.vendors);
  useVenueOptions.getState().setAll(s.venueOptions);
  useWeddingParty.getState().setAll(s.weddingParty);
  useAisleOrder.getState().setAll(s.aisleOrder);
  useContributors.getState().setAll(s.contributors);
  useRegistry.getState().setAll(s.registryItems);
  usePartyGifts.getState().setAll(s.partyGifts);
  useStationery.getState().setAll(s.stationeryItems);
  useMoodboard.getState().setAll(s.moodboardImages);
  useDecor.getState().setAll(s.decorItems);
  useFlowers.getState().setAll(s.flowerArrangements);
  useAttire.getState().setAll(s.attireItems);
  useAccommodation.getState().setAll(s.accommodationBookings);
  useTransportation.getState().setAll(s.transportBookings);
  useSchedule.getState().setAll(s.scheduleItems);
  useMusic.getState().setAll(s.musicItems);
  usePacking.getState().setAll(s.packingItems);
  useShotList.getState().setAll(s.shotListItems);
  useMenu.getState().setAll(s.menuItems);
  useOccasionProfiles.getState().setAll(s.occasionProfiles);
  useGiftsReceived.getState().setAll(s.giftsReceived);
  useAppointments.getState().setAll(s.appointments);
  useVendorQuestions.getState().setAll(s.vendorQuestions);
  useCalendarEntries.getState().setAll(s.calendarEntries);
  useVendorCandidates.getState().setAll(s.vendorCandidates);
  useEmergencyContacts.getState().setAll(s.emergencyContacts);
  useSpeeches.getState().setAll(s.speeches);
  useFloorPlanElements.getState().setAll(s.floorPlanElements);
}

// A live read of every collection store's current items, shaped exactly like
// Seed so it round-trips straight back through restoreCollections() — used by
// the Coach Tour to snapshot a real user's (possibly empty) data before
// temporarily swapping in the sample, then hand it back when the tour closes.
export function snapshotCollections(): Seed {
  return {
    tasks: useTasks.getState().items,
    expenses: useExpenses.getState().items,
    rooms: useRooms.getState().items,
    guests: useGuests.getState().items,
    vendors: useVendors.getState().items,
    venueOptions: useVenueOptions.getState().items,
    weddingParty: useWeddingParty.getState().items,
    aisleOrder: useAisleOrder.getState().items,
    contributors: useContributors.getState().items,
    registryItems: useRegistry.getState().items,
    partyGifts: usePartyGifts.getState().items,
    stationeryItems: useStationery.getState().items,
    moodboardImages: useMoodboard.getState().items,
    decorItems: useDecor.getState().items,
    flowerArrangements: useFlowers.getState().items,
    attireItems: useAttire.getState().items,
    accommodationBookings: useAccommodation.getState().items,
    transportBookings: useTransportation.getState().items,
    scheduleItems: useSchedule.getState().items,
    musicItems: useMusic.getState().items,
    packingItems: usePacking.getState().items,
    shotListItems: useShotList.getState().items,
    menuItems: useMenu.getState().items,
    occasionProfiles: useOccasionProfiles.getState().items,
    giftsReceived: useGiftsReceived.getState().items,
    appointments: useAppointments.getState().items,
    vendorQuestions: useVendorQuestions.getState().items,
    calendarEntries: useCalendarEntries.getState().items,
    vendorCandidates: useVendorCandidates.getState().items,
    emergencyContacts: useEmergencyContacts.getState().items,
    speeches: useSpeeches.getState().items,
    floorPlanElements: useFloorPlanElements.getState().items,
  };
}

// Load the sample straight into the in-memory stores. Nothing is written to
// IndexedDB (db writes are gated off while demo mode is on), so the dummy
// data is purely a display layer — it can never be pushed to a Sheet or
// mistaken for real data later. Every reload rebuilds a fresh, complete demo.
export function loadSampleIntoStores(s: Seed = buildSample()) {
  restoreCollections(s);
  useSettings.getState().applyDemoProfile(buildDemoSettings());
}

// Memoize so React StrictMode's double-invoked effect (or any repeat call)
// shares ONE run.
let bootPromise: Promise<void> | null = null;

export function bootstrap(): Promise<void> {
  if (!bootPromise) bootPromise = runBootstrap();
  return bootPromise;
}

async function runBootstrap() {
  await useSettings.getState().load();
  const demo = isDemo();
  db.setDbDemoMode(demo);
  if (demo) {
    loadSampleIntoStores();
  } else {
    await loadStores();
  }
  // Only safe to resume a pending Sheets push now that every store above is
  // actually hydrated — see resumePendingPush()'s own doc comment for why
  // this can't run any earlier.
  resumePendingPush();

  // Backfill the connected Google account's email for devices that linked
  // BEFORE the app started recording it (Settings.googleAccountEmail) —
  // without this, an already-connected user wouldn't see which account
  // their sheet uses until the next full reconnect. Silent token only
  // (false): a background boot step must never pop an account picker; if
  // the token needs reauth this quietly does nothing and the next real
  // reconnect records it instead. Fire-and-forget — boot never waits on it.
  void import("../lib/sync").then((sync) => {
    if (sync.isConnected() && !sync.getAccountEmail()) void sync.rememberAccountEmail(false);
  });
}

/**
 * Flip demo mode on/off at runtime (the Settings toggle). Turning it ON shows
 * the sample without touching the user's stored data; turning it OFF reloads
 * their real (possibly empty) data from IndexedDB.
 */
export async function setDemoMode(on: boolean): Promise<void> {
  setDemoFlag(on);
  db.setDbDemoMode(on);
  if (on) {
    loadSampleIntoStores();
  } else {
    // Re-read Settings from IndexedDB to undo the in-memory-only demo
    // profile applyDemoProfile() set above — the buyer's own (possibly
    // blank) real values were never overwritten there, just shadowed.
    await useSettings.getState().load();
    await loadStores();
  }
}

/**
 * Unlock the real (Google Sheets-connectable) app with an Etsy purchase code.
 * Soft client-side check only (see lib/access.ts) — ALWAYS goes through
 * tryUnlock(), never isValidAccessCode() directly, so a wrong guess counts
 * against the escalating brute-force lockout no matter which screen calls
 * this. Under the memory-only demo model there's nothing to wipe — the
 * sample was never written to IndexedDB — so a successful unlock just leaves
 * demo mode and shows the user's own (blank for a new buyer) data.
 */
export async function activate(code: string): Promise<UnlockResult> {
  const result = await tryUnlock(code);
  if (!result.ok) return result;
  setDemoFlag(false);
  db.setDbDemoMode(false);
  if (!useSettings.getState().activated) {
    // Re-read the buyer's real (possibly blank) Settings first — demo mode
    // may have left an in-memory-only wedding profile applied via
    // applyDemoProfile(), and update() below persists whatever is in memory,
    // so skipping this would write the fake demo profile into their account.
    await useSettings.getState().load();
    await loadStores();
    useSettings.getState().update({ activated: true, accessCode: code.trim().toUpperCase() });
  }
  return result;
}

function clearAllCollectionStores() {
  useTasks.getState().setAll([]);
  useExpenses.getState().setAll([]);
  useRooms.getState().setAll([]);
  useGuests.getState().setAll([]);
  useVendors.getState().setAll([]);
  useVenueOptions.getState().setAll([]);
  useWeddingParty.getState().setAll([]);
  useAisleOrder.getState().setAll([]);
  useContributors.getState().setAll([]);
  useRegistry.getState().setAll([]);
  usePartyGifts.getState().setAll([]);
  useStationery.getState().setAll([]);
  useMoodboard.getState().setAll([]);
  useDecor.getState().setAll([]);
  useFlowers.getState().setAll([]);
  useAttire.getState().setAll([]);
  useAccommodation.getState().setAll([]);
  useTransportation.getState().setAll([]);
  useSchedule.getState().setAll([]);
  useMusic.getState().setAll([]);
  usePacking.getState().setAll([]);
  useShotList.getState().setAll([]);
  useMenu.getState().setAll([]);
  useOccasionProfiles.getState().setAll([]);
  useGiftsReceived.getState().setAll([]);
  useAppointments.getState().setAll([]);
  useVendorQuestions.getState().setAll([]);
  useCalendarEntries.getState().setAll([]);
  useVendorCandidates.getState().setAll([]);
  useEmergencyContacts.getState().setAll([]);
  useSpeeches.getState().setAll([]);
  useFloorPlanElements.getState().setAll([]);
}

export async function resetEverything() {
  setDemoFlag(false);
  db.setDbDemoMode(false);
  await db.wipeCollections();
  clearAllCollectionStores();
}

/**
 * Disconnect Google Sheets AND remove this device's local copy — for someone
 * handing off or walking away from a shared/borrowed device who doesn't want
 * their planner visible to whoever picks it up next. A plain "Disconnect"
 * only stops syncing (see sync.ts); this also wipes IndexedDB.
 *
 * Marks the device disconnected FIRST, synchronously, before the slower
 * final-push/wipe steps below — a page refresh at any point during this
 * function still leaves the app correctly disconnected.
 */
export async function disconnectAndClearDevice(): Promise<
  { ok: true } | { ok: false; reason: string }
> {
  const sync = await import("../lib/sync");
  const { useSync } = await import("./useSync");
  sync.markDisconnected();
  useSync.setState({ connected: false, wrongAccount: false, error: "" });

  try {
    // false: this is a trailing best-effort backup after the user already
    // confirmed "disconnect" — it must never surprise them with a popup.
    await sync.pushAll(false);
  } catch (e) {
    sync.disconnect(); // now safe to drop the token too; the device is disconnected either way
    return {
      ok: false,
      reason:
        e instanceof Error
          ? e.message
          : "Disconnected, but couldn't confirm your last changes reached Google Sheets — nothing on this device was cleared.",
    };
  }
  sync.disconnect();
  await db.wipeAll();
  clearAllCollectionStores();
  return { ok: true };
}

export { loadStores };
