// IndexedDB persistence. One object store per collection, each keyed by
// `id`. `kv` store holds settings (incl. the wedding profile) + pointers.

import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { DB_NAME, DB_VERSION } from "./config";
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
} from "./types";

export type Collection =
  | "tasks"
  | "expenses"
  | "rooms"
  | "guests"
  | "vendors"
  | "venueOptions"
  | "weddingParty"
  | "aisleOrder"
  | "contributors"
  | "registryItems"
  | "partyGifts"
  | "stationeryItems"
  | "moodboardImages"
  | "decorItems"
  | "flowerArrangements"
  | "attireItems"
  | "accommodationBookings"
  | "transportBookings"
  | "scheduleItems"
  | "musicItems"
  | "packingItems"
  | "shotListItems"
  | "menuItems"
  | "occasionProfiles"
  | "giftsReceived"
  | "appointments"
  | "vendorQuestions"
  | "calendarEntries"
  | "vendorCandidates"
  | "emergencyContacts"
  | "speeches"
  | "floorPlanElements";

export const ALL_COLLECTIONS: Collection[] = [
  "tasks",
  "expenses",
  "rooms",
  "guests",
  "vendors",
  "venueOptions",
  "weddingParty",
  "aisleOrder",
  "contributors",
  "registryItems",
  "partyGifts",
  "stationeryItems",
  "moodboardImages",
  "decorItems",
  "flowerArrangements",
  "attireItems",
  "accommodationBookings",
  "transportBookings",
  "scheduleItems",
  "musicItems",
  "packingItems",
  "shotListItems",
  "menuItems",
  "occasionProfiles",
  "giftsReceived",
  "appointments",
  "vendorQuestions",
  "calendarEntries",
  "vendorCandidates",
  "emergencyContacts",
  "speeches",
  "floorPlanElements",
];

interface WP extends DBSchema {
  tasks: { key: string; value: Task };
  expenses: { key: string; value: Expense };
  rooms: { key: string; value: Room };
  guests: { key: string; value: Guest };
  vendors: { key: string; value: Vendor };
  venueOptions: { key: string; value: VenueOption };
  weddingParty: { key: string; value: WeddingPartyMember };
  aisleOrder: { key: string; value: AislePosition };
  contributors: { key: string; value: Contributor };
  registryItems: { key: string; value: RegistryItem };
  partyGifts: { key: string; value: PartyGift };
  stationeryItems: { key: string; value: StationeryItem };
  moodboardImages: { key: string; value: MoodboardImage };
  decorItems: { key: string; value: DecorItem };
  flowerArrangements: { key: string; value: FlowerArrangement };
  attireItems: { key: string; value: AttireItem };
  accommodationBookings: { key: string; value: AccommodationBooking };
  transportBookings: { key: string; value: TransportBooking };
  scheduleItems: { key: string; value: ScheduleItem };
  musicItems: { key: string; value: MusicItem };
  packingItems: { key: string; value: PackingItem };
  shotListItems: { key: string; value: ShotListItem };
  menuItems: { key: string; value: MenuItem };
  occasionProfiles: { key: string; value: OccasionProfile };
  giftsReceived: { key: string; value: GiftReceived };
  appointments: { key: string; value: Appointment };
  vendorQuestions: { key: string; value: VendorQuestion };
  calendarEntries: { key: string; value: CalendarEntry };
  vendorCandidates: { key: string; value: VendorCandidate };
  emergencyContacts: { key: string; value: EmergencyContact };
  speeches: { key: string; value: Speech };
  floorPlanElements: { key: string; value: FloorPlanElement };
  kv: { key: string; value: unknown };
}

let dbp: Promise<IDBPDatabase<WP>> | null = null;

function db(): Promise<IDBPDatabase<WP>> {
  if (!dbp) {
    dbp = openDB<WP>(DB_NAME, DB_VERSION, {
      upgrade(d) {
        for (const name of [...ALL_COLLECTIONS] as const) {
          if (!d.objectStoreNames.contains(name)) {
            d.createObjectStore(name, { keyPath: "id" });
          }
        }
        if (!d.objectStoreNames.contains("kv")) d.createObjectStore("kv");
      },
    });
  }
  return dbp;
}

// Demo mode: while on, collection writes are no-ops so the sample data (and
// any poking a logged-out visitor does to it) is memory-only — it never
// lands in IndexedDB and so can never be pushed to a user's Google Sheet or
// masquerade as real data later. Only per-record mutations are gated;
// clearStore/setKV/wipeAll stay live so migration, settings, and resets
// still work.
let demoMode = false;
export function setDbDemoMode(on: boolean): void {
  demoMode = on;
}

export async function all<T>(store: Collection): Promise<T[]> {
  return (await db()).getAll(store) as Promise<T[]>;
}

export async function put<T extends { id: string }>(store: Collection, value: T): Promise<void> {
  if (demoMode) return;
  await (await db()).put(store, value as never);
}

export async function putMany<T extends { id: string }>(store: Collection, values: T[]): Promise<void> {
  if (demoMode) return;
  const d = await db();
  const tx = d.transaction(store, "readwrite");
  await Promise.all([...values.map((v) => tx.store.put(v as never)), tx.done]);
}

export async function remove(store: Collection, id: string): Promise<void> {
  if (demoMode) return;
  await (await db()).delete(store, id);
}

export async function clearStore(store: Collection): Promise<void> {
  await (await db()).clear(store);
}

// ---- key/value (settings, pointers, flags) ----
export async function getKV<T>(key: string): Promise<T | undefined> {
  return (await db()).get("kv", key) as Promise<T | undefined>;
}
export async function setKV(key: string, value: unknown): Promise<void> {
  await (await db()).put("kv", value, key);
}

export async function wipeAll(): Promise<void> {
  const d = await db();
  await Promise.all([...ALL_COLLECTIONS, "kv"].map((s) => d.clear(s as never)));
}

// "Start over" only promises to erase planner content (every collection in
// ALL_COLLECTIONS) — unlike wipeAll(), this leaves the `kv` store (Settings:
// the wedding profile, Setup lists, activation/access code) untouched, so a
// couple's device-level setup and purchased status survive a reset.
export async function wipeCollections(): Promise<void> {
  const d = await db();
  await Promise.all(ALL_COLLECTIONS.map((s) => d.clear(s as never)));
}
