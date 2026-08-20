// Sync layer. Bridges the local IndexedDB stores and the user's Google
// Sheet. Single-user: we mirror each collection to its own tab. Reads pull
// the whole sheet; writes are local-first, then a debounced per-tab push
// (last-write-wins by the device that saved most recently — safe for one user).
//
// This mirrors TrackerA (Life Planner)'s sync engine, including every
// documented fix in its incident history (dirty-tab persistence across a
// reload, serialized push chain, push-before-pull on reconnect, no default on
// allowInteractive, etc.) — ported at the fix, not the bug. See TrackerA's
// own CLAUDE.md for the full incident log if this file needs touching.
// One departure earned by this app's own incident: TrackerA's per-tab
// writeTab loop (and its per-tab error isolation) is replaced by a single
// batched clear+update pair — at 32 tabs the loop's 64 write requests blew
// the Sheets 60-writes/min/user quota on every full push (real 429,
// 2026-08-03). See writeAllTabs + sheets.ts's batchWriteTabs/429 backoff.

import * as db from "./db";
import {
  accommodationBookingToRow,
  aislePositionToRow,
  appointmentToRow,
  attireItemToRow,
  calendarEntryToRow,
  contributorToRow,
  decorItemToRow,
  emergencyContactToRow,
  expenseToRow,
  floorPlanElementToRow,
  flowerArrangementToRow,
  giftReceivedToRow,
  guestToRow,
  HEADERS,
  menuItemToRow,
  moodboardImageToRow,
  musicItemToRow,
  occasionProfileToRow,
  packingItemToRow,
  partyGiftToRow,
  registryItemToRow,
  roomToRow,
  rowToAccommodationBooking,
  rowToAislePosition,
  rowToAppointment,
  rowToAttireItem,
  rowToCalendarEntry,
  rowToContributor,
  rowToDecorItem,
  rowToEmergencyContact,
  rowToExpense,
  rowToFloorPlanElement,
  rowToFlowerArrangement,
  rowToGiftReceived,
  rowToGuest,
  rowToMenuItem,
  rowToMoodboardImage,
  rowToMusicItem,
  rowToOccasionProfile,
  rowToPackingItem,
  rowToPartyGift,
  rowToRegistryItem,
  rowToRoom,
  rowToScheduleItem,
  rowToShotListItem,
  rowToSpeech,
  rowToStationeryItem,
  rowToTask,
  rowToTransportBooking,
  rowToVendor,
  rowToVendorCandidate,
  rowToVendorQuestion,
  rowToVenueOption,
  rowToWeddingPartyMember,
  scheduleItemToRow,
  shotListItemToRow,
  speechToRow,
  SPREADSHEET_TITLE,
  stationeryItemToRow,
  TAB,
  taskToRow,
  transportBookingToRow,
  vendorCandidateToRow,
  vendorQuestionToRow,
  vendorToRow,
  venueOptionToRow,
  weddingPartyMemberToRow,
} from "./schema";
import {
  batchGet,
  batchWriteTabs,
  createSpreadsheet,
  ensureTabs,
  fetchAccountEmail,
  ReauthRequiredError,
  SheetNotFoundError,
  SheetPermissionDeniedError,
  writeTab,
} from "./google/sheets";
export { ReauthRequiredError, SheetPermissionDeniedError };
import { forgetToken, requestToken, tokenTimeLeftMs } from "./google/auth";
import { isValidAccessCode } from "./access";
import { isDemo } from "./demo";
import { useSettings } from "../stores/useSettings";
import { useTasks } from "../stores/useTasks";
import { useExpenses } from "../stores/useExpenses";
import { useRooms } from "../stores/useRooms";
import { useGuests } from "../stores/useGuests";
import { useVendors } from "../stores/useVendors";
import { useVenueOptions } from "../stores/useVenueOptions";
import { useWeddingParty } from "../stores/useWeddingParty";
import { useAisleOrder } from "../stores/useAisleOrder";
import { useContributors } from "../stores/useContributors";
import { useRegistry } from "../stores/useRegistry";
import { usePartyGifts } from "../stores/usePartyGifts";
import { useStationery } from "../stores/useStationery";
import { useMoodboard } from "../stores/useMoodboard";
import { useDecor } from "../stores/useDecor";
import { useFlowers } from "../stores/useFlowers";
import { useAttire } from "../stores/useAttire";
import { useAccommodation } from "../stores/useAccommodation";
import { useTransportation } from "../stores/useTransportation";
import { useSchedule } from "../stores/useSchedule";
import { useMusic } from "../stores/useMusic";
import { usePacking } from "../stores/usePacking";
import { useShotList } from "../stores/useShotList";
import { useMenu } from "../stores/useMenu";
import { useOccasionProfiles } from "../stores/useOccasionProfiles";
import { useGiftsReceived } from "../stores/useGiftsReceived";
import { useAppointments } from "../stores/useAppointments";
import { useVendorQuestions } from "../stores/useVendorQuestions";
import { useCalendarEntries } from "../stores/useCalendarEntries";
import { useVendorCandidates } from "../stores/useVendorCandidates";
import { useEmergencyContacts } from "../stores/useEmergencyContacts";
import { useSpeeches } from "../stores/useSpeeches";
import { useFloorPlanElements } from "../stores/useFloorPlanElements";
import type {
  AccommodationBooking,
  AislePosition,
  Appointment,
  Settings,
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

const LS_ID = "wp.spreadsheetId";
// Separate from LS_ID on purpose: LS_ID is kept forever once a sheet exists,
// so a later connect() always relinks to the SAME sheet. This is an opt-OUT
// flag (absence = connected), not opt-in — an opt-in flag that's only ever
// set inside connect() would silently break syncing for anyone already
// connected before the flag existed.
const LS_DISCONNECTED = "wp.disconnected";
// Remembers whatever LS_ID was about to be abandoned (start-a-new-sheet,
// wrong-account recovery) so it's not just gone from the user's perspective —
// the sheet itself is never deleted, only unlinked.
const LS_PREVIOUS_ID = "wp.previousSpreadsheetId";

/** Accepts a raw spreadsheet id or a full Google Sheets URL and returns the id. */
export function extractSpreadsheetId(idOrUrl: string): string {
  const trimmed = idOrUrl.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : trimmed;
}

export function getSpreadsheetId(): string {
  return localStorage.getItem(LS_ID) ?? "";
}
export function isConnected(): boolean {
  return getSpreadsheetId().length > 0 && localStorage.getItem(LS_DISCONNECTED) !== "1";
}
function setSpreadsheetId(id: string) {
  localStorage.setItem(LS_ID, id);
  localStorage.removeItem(LS_DISCONNECTED);
}

const SYNC_TABS = [
  TAB.Wedding,
  TAB.Tasks,
  TAB.Expenses,
  TAB.Rooms,
  TAB.Guests,
  TAB.Vendors,
  TAB.VenueOptions,
  TAB.WeddingParty,
  TAB.AisleOrder,
  TAB.Contributors,
  TAB.Registry,
  TAB.PartyGifts,
  TAB.Stationery,
  TAB.Moodboard,
  TAB.Decor,
  TAB.Flowers,
  TAB.Attire,
  TAB.Accommodation,
  TAB.Transportation,
  TAB.Schedule,
  TAB.Music,
  TAB.Packing,
  TAB.ShotList,
  TAB.Menu,
  TAB.OccasionProfiles,
  TAB.GiftsReceived,
  TAB.Appointments,
  TAB.VendorQuestions,
  TAB.CalendarEntries,
  TAB.VendorCandidates,
  TAB.EmergencyContacts,
  TAB.Speeches,
  TAB.FloorPlanElements,
];
// Every tab a fresh/relinked sheet needs, including Meta — kept separate from
// SYNC_TABS because Meta isn't a per-collection data tab (tabValues() has no
// case for it, and pushAll/pushDirty writing it via the generic collection
// loop would clobber it with an empty sheet instead of merging keys the way
// writeMetaKey() does). Only used where tabs get CREATED; push/pull/dirty-
// tracking keep using SYNC_TABS.
const ALL_TABS = [...SYNC_TABS, TAB.Meta];

// One-time, idempotent migration hook for renaming a tab in an already-
// synced sheet without losing its data — ensureTabs() renames a matching
// existing tab IN PLACE instead of leaving it orphaned under the old name
// while a new, empty tab gets created under the new one. Empty for now: this
// is TrackerH's first shipped tab-name scheme, nothing to migrate from yet.
// Add an entry here (old name -> TAB.X) the next time a tab gets renamed.
const TAB_RENAMES: Record<string, string> = {};

// Maps an IndexedDB collection to the single Sheet tab it lives in — lets a
// mutation push just its own tab instead of rewriting every tab on every edit.
export const COLLECTION_TAB: Record<db.Collection, string> = {
  tasks: TAB.Tasks,
  expenses: TAB.Expenses,
  rooms: TAB.Rooms,
  guests: TAB.Guests,
  vendors: TAB.Vendors,
  venueOptions: TAB.VenueOptions,
  weddingParty: TAB.WeddingParty,
  aisleOrder: TAB.AisleOrder,
  contributors: TAB.Contributors,
  registryItems: TAB.Registry,
  partyGifts: TAB.PartyGifts,
  stationeryItems: TAB.Stationery,
  moodboardImages: TAB.Moodboard,
  decorItems: TAB.Decor,
  flowerArrangements: TAB.Flowers,
  attireItems: TAB.Attire,
  accommodationBookings: TAB.Accommodation,
  transportBookings: TAB.Transportation,
  scheduleItems: TAB.Schedule,
  musicItems: TAB.Music,
  packingItems: TAB.Packing,
  shotListItems: TAB.ShotList,
  menuItems: TAB.Menu,
  occasionProfiles: TAB.OccasionProfiles,
  giftsReceived: TAB.GiftsReceived,
  appointments: TAB.Appointments,
  vendorQuestions: TAB.VendorQuestions,
  calendarEntries: TAB.CalendarEntries,
  vendorCandidates: TAB.VendorCandidates,
  emergencyContacts: TAB.EmergencyContacts,
  speeches: TAB.Speeches,
  floorPlanElements: TAB.FloorPlanElements,
};

// Tabs pending a push, persisted to localStorage (not just kept in memory)
// because the debounced flush waits 2s after the last edit before actually
// pushing — a reload inside that window (a manual refresh, or the app's own
// service-worker auto-update reload) must not silently drop the fact that a
// tab still needs to reach the Sheet while the header shows a blind "Synced".
const LS_DIRTY_TABS = "wp.dirtyTabs";

function loadDirtyTabs(): Set<string> {
  try {
    const raw = localStorage.getItem(LS_DIRTY_TABS);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as string[];
    const valid: string[] = SYNC_TABS;
    return new Set(parsed.filter((t) => valid.includes(t)));
  } catch {
    return new Set();
  }
}

function persistDirtyTabs(): void {
  try {
    localStorage.setItem(LS_DIRTY_TABS, JSON.stringify([...dirtyTabs]));
  } catch {
    /* localStorage unavailable (private mode, quota) — in-memory Set still covers this page load */
  }
}

let dirtyTabs = loadDirtyTabs();
export function markDirty(tab?: string): void {
  if (tab) dirtyTabs.add(tab);
  else SYNC_TABS.forEach((t) => dirtyTabs.add(t)); // no tab given: fall back to a full push
  persistDirtyTabs();
}

/** Whether a prior session left work that never reached the Sheet — e.g. a
    reload landed inside the 2s debounce window before it could push. Used
    on boot to resume the flush instead of trusting a blind "Synced". */
export function hasPendingPush(): boolean {
  return dirtyTabs.size > 0;
}

// ---- push: build a full tab (header + current rows) ----
// Reads straight from IndexedDB (the shared, durable store), NOT from this
// tab/window's in-memory Zustand snapshot — two open tabs/windows on one
// device each hydrate their own in-memory store once at boot and never learn
// about a sibling's edits. Building a push from in-memory state means
// whichever tab pushes LAST silently clear+rewrites the whole Sheet tab from
// its own stale snapshot. IndexedDB is shared across every tab/window on the
// same origin, so reading fresh from it here means whichever tab happens to
// push always pushes the current union of everyone's committed writes.
async function tabValues(tab: string): Promise<string[][]> {
  // The Wedding tab is a Settings-backed singleton, not a collection —
  // see weddingProfileValues below the collection machinery.
  if (tab === TAB.Wedding) return weddingProfileValues();
  const header = HEADERS[tab] ?? [];
  let rows: string[][] = [];
  switch (tab) {
    case TAB.Tasks: rows = (await db.all<Task>("tasks")).map(taskToRow); break;
    case TAB.Expenses: rows = (await db.all<Expense>("expenses")).map(expenseToRow); break;
    case TAB.Rooms: rows = (await db.all<Room>("rooms")).map(roomToRow); break;
    case TAB.Guests: rows = (await db.all<Guest>("guests")).map(guestToRow); break;
    case TAB.Vendors: rows = (await db.all<Vendor>("vendors")).map(vendorToRow); break;
    case TAB.VenueOptions: rows = (await db.all<VenueOption>("venueOptions")).map(venueOptionToRow); break;
    case TAB.WeddingParty: rows = (await db.all<WeddingPartyMember>("weddingParty")).map(weddingPartyMemberToRow); break;
    case TAB.AisleOrder: rows = (await db.all<AislePosition>("aisleOrder")).map(aislePositionToRow); break;
    case TAB.Contributors: rows = (await db.all<Contributor>("contributors")).map(contributorToRow); break;
    case TAB.Registry: rows = (await db.all<RegistryItem>("registryItems")).map(registryItemToRow); break;
    case TAB.PartyGifts: rows = (await db.all<PartyGift>("partyGifts")).map(partyGiftToRow); break;
    case TAB.Stationery: rows = (await db.all<StationeryItem>("stationeryItems")).map(stationeryItemToRow); break;
    case TAB.Moodboard: rows = (await db.all<MoodboardImage>("moodboardImages")).map(moodboardImageToRow); break;
    case TAB.Decor: rows = (await db.all<DecorItem>("decorItems")).map(decorItemToRow); break;
    case TAB.Flowers: rows = (await db.all<FlowerArrangement>("flowerArrangements")).map(flowerArrangementToRow); break;
    // Same pre-migration guard as bootstrap.ts's normalizeAttireItem — this
    // is a SEPARATE read of raw IndexedDB (not the already-normalized
    // store), so a legacy record with no photoUrls array reaches here too.
    // Migrates the old single photoUrl into it rather than just defaulting
    // to empty, so a push doesn't silently drop an already-saved photo.
    case TAB.Attire:
      rows = (await db.all<AttireItem>("attireItems"))
        .map((a) => {
          if (Array.isArray(a.photoUrls)) return a;
          const legacyUrl = (a as unknown as { photoUrl?: string }).photoUrl;
          return { ...a, photoUrls: legacyUrl ? [legacyUrl] : [] };
        })
        .map(attireItemToRow);
      break;
    case TAB.Accommodation: rows = (await db.all<AccommodationBooking>("accommodationBookings")).map(accommodationBookingToRow); break;
    case TAB.Transportation: rows = (await db.all<TransportBooking>("transportBookings")).map(transportBookingToRow); break;
    case TAB.Schedule: rows = (await db.all<ScheduleItem>("scheduleItems")).map(scheduleItemToRow); break;
    // Same pre-migration guard as the Attire case above — a SEPARATE read
    // of raw IndexedDB, not the already-normalized store, so a legacy
    // record with no `order` reaches here too. Without this it silently
    // pushes order=0 for every such song (num() defaults undefined to "0",
    // it doesn't crash) instead of a real sequential position, collapsing
    // the couple's actual play order into ties the moment they sync.
    case TAB.Music: {
      const musicItems = await db.all<MusicItem>("musicItems");
      const maxOrder = musicItems.reduce((max, m) => (typeof m.order === "number" ? Math.max(max, m.order) : max), 0);
      let nextOrder = maxOrder + 1;
      rows = musicItems.map((m) => (typeof m.order === "number" ? m : { ...m, order: nextOrder++ })).map(musicItemToRow);
      break;
    }
    case TAB.Packing: rows = (await db.all<PackingItem>("packingItems")).map(packingItemToRow); break;
    case TAB.ShotList: rows = (await db.all<ShotListItem>("shotListItems")).map(shotListItemToRow); break;
    case TAB.Menu: rows = (await db.all<MenuItem>("menuItems")).map(menuItemToRow); break;
    case TAB.OccasionProfiles: rows = (await db.all<OccasionProfile>("occasionProfiles")).map(occasionProfileToRow); break;
    case TAB.GiftsReceived: rows = (await db.all<GiftReceived>("giftsReceived")).map(giftReceivedToRow); break;
    case TAB.Appointments: rows = (await db.all<Appointment>("appointments")).map(appointmentToRow); break;
    case TAB.VendorQuestions: rows = (await db.all<VendorQuestion>("vendorQuestions")).map(vendorQuestionToRow); break;
    case TAB.CalendarEntries: rows = (await db.all<CalendarEntry>("calendarEntries")).map(calendarEntryToRow); break;
    case TAB.VendorCandidates: rows = (await db.all<VendorCandidate>("vendorCandidates")).map(vendorCandidateToRow); break;
    case TAB.EmergencyContacts: rows = (await db.all<EmergencyContact>("emergencyContacts")).map(emergencyContactToRow); break;
    case TAB.Speeches: rows = (await db.all<Speech>("speeches")).map(speechToRow); break;
    case TAB.FloorPlanElements: rows = (await db.all<FloorPlanElement>("floorPlanElements")).map(floorPlanElementToRow); break;
  }
  return [header, ...rows];
}

// pushAll() and pushDirty() must never run concurrently with each other OR
// with themselves — two independent clear+write cycles against the same tab
// can resolve out of request order, so whichever finishes SECOND can
// silently overwrite a newer write with an older snapshot. A simple promise
// chain serializes every call through here, regardless of which function or
// how many callers.
let pushChain: Promise<void> = Promise.resolve();
function serialized(fn: () => Promise<void>): Promise<void> {
  const run = pushChain.catch(() => {}).then(fn);
  pushChain = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

/**
 * `allowInteractive` has NO default on purpose — every caller must consciously
 * decide. pushAll() is reachable from the `online` browser event (network
 * reconnects), which has nothing to do with a user click and can fire while
 * the tab isn't even focused — defaulting this to "allowed" is exactly how a
 * Google popup can appear while the window isn't in use. Pass `true` only
 * from a genuine, current click handler (Connect, Sync now); `false` from
 * anything automatic.
 */
// In-memory only (never persisted, never survives a reload) — set by the
// Coach Tour while it has temporarily swapped a real (non-demo) user's stores
// for sample data so every tour step has something to point at (see
// CoachTour.tsx). Unlike isDemo(), which is a durable per-account mode, this
// only needs to survive the current tab's lifetime: it exists purely so a
// push that happens to fire while the store briefly holds fake tour data
// can't write that fake data over the user's real, connected Sheet. The tour
// resumes sync on every path that restores the real data, including its
// unmount cleanup, so this can't get stuck true.
let syncSuspended = false;
export function suspendSync(): void {
  syncSuspended = true;
}
export function resumeSync(): void {
  syncSuspended = false;
}

export function pushAll(allowInteractive: boolean): Promise<void> {
  return serialized(() => pushAllInner(allowInteractive));
}

async function pushAllInner(allowInteractive: boolean): Promise<void> {
  // Hard stop: never write the in-memory sample to a real Sheet. Demo mode
  // should always be off by the time anyone is connected (connect() clears
  // it), but this guarantees the sample can never leak upward even if it isn't.
  if (isDemo() || syncSuspended) return;
  const id = getSpreadsheetId();
  if (!id) return;
  await ensureTabs(id, SYNC_TABS, allowInteractive, TAB_RENAMES);
  await writeAllTabs(id, SYNC_TABS, allowInteractive);
}

/**
 * Push only the tabs a mutation actually touched (see markDirty). A tab is
 * only cleared from the dirty set once it's actually written, so a rate-
 * limited/failed push retries it next time.
 */
export function pushDirty(): Promise<void> {
  return serialized(pushDirtyInner);
}

async function pushDirtyInner(): Promise<void> {
  if (isDemo() || syncSuspended) return;
  const id = getSpreadsheetId();
  if (!id) return;
  const tabs = [...dirtyTabs];
  if (tabs.length === 0) return;
  await ensureTabs(id, tabs, false, TAB_RENAMES);
  await writeAllTabs(id, tabs, false);
}

/**
 * Shared write step for pushAll/pushDirty. ONE batched clear + ONE batched
 * update for every tab in the list — exactly two write-quota requests total,
 * regardless of tab count. This replaced the original per-tab writeTab loop
 * after a real 429 (2026-08-03): the Sheets quota is 60 write requests per
 * minute per user, and 32 tabs × 2 requests each meant every full push blew
 * through it by design. The old loop's per-tab error isolation went with it
 * — with a single batched call there's no per-tab failure to isolate; the
 * batch either lands or it doesn't, and on failure every tab stays in the
 * dirty set so the standard backoff retry re-pushes the same batch.
 */
async function writeAllTabs(id: string, tabs: string[], allowInteractive: boolean): Promise<void> {
  const payload: { tab: string; values: string[][] }[] = [];
  for (const tab of tabs) payload.push({ tab, values: await tabValues(tab) });
  await batchWriteTabs(id, payload, allowInteractive);
  for (const tab of tabs) dirtyTabs.delete(tab);
  persistDirtyTabs();
}

// Checks proactively, between edits, so a needed reconnect surfaces calmly
// on the sync pill BEFORE it's blocking anything, not the moment a save needs
// a token.
const TOKEN_REFRESH_MARGIN_MS = 10 * 60_000; // top up once under 10 min of life left
export async function keepTokenWarm(
  alreadyNeedsReauth: boolean,
  onReauthRequired: () => void
): Promise<void> {
  if (isDemo() || !isConnected() || !navigator.onLine) return;
  // Already known broken and waiting on the user to click "tap to reconnect"
  // — retrying the same silent request every 5 minutes just re-confirms the
  // same failure with nothing new to learn from it.
  if (alreadyNeedsReauth) return;
  if (tokenTimeLeftMs() > TOKEN_REFRESH_MARGIN_MS) return; // still plenty of runway
  try {
    await requestToken(false); // silent only — never pop a window from a timer
  } catch {
    onReauthRequired();
  }
}

// ---- pull: replace local data from the sheet ----
function parseRows<T>(rows: string[][], fromRow: (r: string[]) => T): T[] {
  return rows
    .slice(1) // rows[0] is the app-written header
    .filter((r) => (r[0] ?? "").trim().length > 0)
    .map(fromRow);
}

export async function pull(allowInteractive: boolean): Promise<void> {
  const id = getSpreadsheetId();
  if (!id) return;
  const data = await batchGet(id, SYNC_TABS, allowInteractive);

  // The Wedding tab lands in Settings, not an IndexedDB collection.
  adoptWeddingProfile(data[TAB.Wedding] ?? []);

  const tasks = parseRows<Task>(data[TAB.Tasks] ?? [], rowToTask);
  const expenses = parseRows<Expense>(data[TAB.Expenses] ?? [], rowToExpense);
  const rooms = parseRows<Room>(data[TAB.Rooms] ?? [], rowToRoom);
  const guests = parseRows<Guest>(data[TAB.Guests] ?? [], rowToGuest);
  const vendors = parseRows<Vendor>(data[TAB.Vendors] ?? [], rowToVendor);
  const venueOptions = parseRows<VenueOption>(data[TAB.VenueOptions] ?? [], rowToVenueOption);
  const weddingParty = parseRows<WeddingPartyMember>(data[TAB.WeddingParty] ?? [], rowToWeddingPartyMember);
  const aisleOrder = parseRows<AislePosition>(data[TAB.AisleOrder] ?? [], rowToAislePosition);
  const contributors = parseRows<Contributor>(data[TAB.Contributors] ?? [], rowToContributor);
  const registryItems = parseRows<RegistryItem>(data[TAB.Registry] ?? [], rowToRegistryItem);
  const partyGifts = parseRows<PartyGift>(data[TAB.PartyGifts] ?? [], rowToPartyGift);
  const stationeryItems = parseRows<StationeryItem>(data[TAB.Stationery] ?? [], rowToStationeryItem);
  const moodboardImages = parseRows<MoodboardImage>(data[TAB.Moodboard] ?? [], rowToMoodboardImage);
  const decorItems = parseRows<DecorItem>(data[TAB.Decor] ?? [], rowToDecorItem);
  const flowerArrangements = parseRows<FlowerArrangement>(data[TAB.Flowers] ?? [], rowToFlowerArrangement);
  const attireItems = parseRows<AttireItem>(data[TAB.Attire] ?? [], rowToAttireItem);
  const accommodationBookings = parseRows<AccommodationBooking>(data[TAB.Accommodation] ?? [], rowToAccommodationBooking);
  const transportBookings = parseRows<TransportBooking>(data[TAB.Transportation] ?? [], rowToTransportBooking);
  const scheduleItems = parseRows<ScheduleItem>(data[TAB.Schedule] ?? [], rowToScheduleItem);
  const musicItems = parseRows<MusicItem>(data[TAB.Music] ?? [], rowToMusicItem);
  const packingItems = parseRows<PackingItem>(data[TAB.Packing] ?? [], rowToPackingItem);
  const shotListItems = parseRows<ShotListItem>(data[TAB.ShotList] ?? [], rowToShotListItem);
  const menuItems = parseRows<MenuItem>(data[TAB.Menu] ?? [], rowToMenuItem);
  const occasionProfiles = parseRows<OccasionProfile>(data[TAB.OccasionProfiles] ?? [], rowToOccasionProfile);
  const giftsReceived = parseRows<GiftReceived>(data[TAB.GiftsReceived] ?? [], rowToGiftReceived);
  const appointments = parseRows<Appointment>(data[TAB.Appointments] ?? [], rowToAppointment);
  const vendorQuestions = parseRows<VendorQuestion>(data[TAB.VendorQuestions] ?? [], rowToVendorQuestion);
  const calendarEntries = parseRows<CalendarEntry>(data[TAB.CalendarEntries] ?? [], rowToCalendarEntry);
  const vendorCandidates = parseRows<VendorCandidate>(data[TAB.VendorCandidates] ?? [], rowToVendorCandidate);
  const emergencyContacts = parseRows<EmergencyContact>(data[TAB.EmergencyContacts] ?? [], rowToEmergencyContact);
  const speeches = parseRows<Speech>(data[TAB.Speeches] ?? [], rowToSpeech);
  const floorPlanElements = parseRows<FloorPlanElement>(data[TAB.FloorPlanElements] ?? [], rowToFloorPlanElement);

  await Promise.all([
    replaceStore("tasks", tasks),
    replaceStore("expenses", expenses),
    replaceStore("rooms", rooms),
    replaceStore("guests", guests),
    replaceStore("vendors", vendors),
    replaceStore("venueOptions", venueOptions),
    replaceStore("weddingParty", weddingParty),
    replaceStore("aisleOrder", aisleOrder),
    replaceStore("contributors", contributors),
    replaceStore("registryItems", registryItems),
    replaceStore("partyGifts", partyGifts),
    replaceStore("stationeryItems", stationeryItems),
    replaceStore("moodboardImages", moodboardImages),
    replaceStore("decorItems", decorItems),
    replaceStore("flowerArrangements", flowerArrangements),
    replaceStore("attireItems", attireItems),
    replaceStore("accommodationBookings", accommodationBookings),
    replaceStore("transportBookings", transportBookings),
    replaceStore("scheduleItems", scheduleItems),
    replaceStore("musicItems", musicItems),
    replaceStore("packingItems", packingItems),
    replaceStore("shotListItems", shotListItems),
    replaceStore("menuItems", menuItems),
    replaceStore("occasionProfiles", occasionProfiles),
    replaceStore("giftsReceived", giftsReceived),
    replaceStore("appointments", appointments),
    replaceStore("vendorQuestions", vendorQuestions),
    replaceStore("calendarEntries", calendarEntries),
    replaceStore("vendorCandidates", vendorCandidates),
    replaceStore("emergencyContacts", emergencyContacts),
    replaceStore("speeches", speeches),
    replaceStore("floorPlanElements", floorPlanElements),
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

async function replaceStore<T extends { id: string }>(store: db.Collection, values: T[]) {
  await db.clearStore(store);
  if (values.length) await db.putMany(store, values);
}

// ---- Meta tab: a tiny key/value store carried inside the user's own Sheet ----
async function readMetaTab(id: string, allowInteractive: boolean): Promise<Map<string, string>> {
  const data = await batchGet(id, [TAB.Meta], allowInteractive).catch(() => ({}) as Record<string, string[][]>);
  const rows = (data[TAB.Meta] ?? []).slice(1); // skip header
  return new Map(rows.filter((r) => (r[0] ?? "").trim()).map((r) => [r[0], r[1] ?? ""]));
}

async function writeMetaKey(id: string, key: string, value: string, allowInteractive: boolean): Promise<void> {
  const map = await readMetaTab(id, allowInteractive);
  map.set(key, value);
  await writeTab(id, TAB.Meta, [["key", "value"], ...map.entries()], allowInteractive);
}

const ACCESS_CODE_META_KEY = "accessCode";

/**
 * Keep the buyer's Etsy access code and the Sheet in sync, both directions:
 * already activated locally -> push it up (so a second device that later
 * connects to this same Sheet inherits it); not yet activated but the Sheet
 * already carries a code from a previous device -> adopt it locally.
 */
async function syncAccessCode(id: string, allowInteractive: boolean): Promise<void> {
  const settings = useSettings.getState();
  if (settings.activated && settings.accessCode) {
    await writeMetaKey(id, ACCESS_CODE_META_KEY, settings.accessCode, allowInteractive).catch(() => {});
    return;
  }
  const map = await readMetaTab(id, allowInteractive).catch(() => new Map<string, string>());
  const remoteCode = map.get(ACCESS_CODE_META_KEY) ?? "";
  if (remoteCode && isValidAccessCode(remoteCode)) {
    settings.update({ activated: true, accessCode: remoteCode });
  }
}

// ---- the "Wedding" tab: the Wedding screen's profile as Field/Value rows ----
// A singleton, not a collection: it pushes through the same dirty-tab batch
// as every other tab (see SYNC_TABS + tabValues), but pull() adopts it into
// the Settings store instead of an IndexedDB collection. Only the WEDDING's
// own fields sync — per-device preferences (name/currency/theme/weekStart)
// and Setup lists stay local-only per CLAUDE.md.
const WEDDING_PROFILE_FIELDS: { key: keyof Settings; label: string }[] = [
  { key: "partner1Name", label: "Partner 1" },
  { key: "partner2Name", label: "Partner 2" },
  { key: "weddingDate", label: "Wedding Date" },
  { key: "weddingTime", label: "Wedding Time" },
  { key: "proposalDate", label: "Proposal Date" },
  { key: "venueName", label: "Venue" },
  { key: "venueAddress", label: "Venue Address" },
  { key: "totalBudget", label: "Total Budget" },
  { key: "partner1Nickname", label: "Partner 1 Nickname" },
  { key: "partner1Age", label: "Partner 1 Age" },
  { key: "partner1Occupation", label: "Partner 1 Occupation" },
  { key: "partner1Hometown", label: "Partner 1 Hometown" },
  { key: "partner1Email", label: "Partner 1 Email" },
  { key: "partner1Phone", label: "Partner 1 Phone" },
  { key: "partner1Culture", label: "Partner 1 Culture/Religion" },
  { key: "partner2Nickname", label: "Partner 2 Nickname" },
  { key: "partner2Age", label: "Partner 2 Age" },
  { key: "partner2Occupation", label: "Partner 2 Occupation" },
  { key: "partner2Hometown", label: "Partner 2 Hometown" },
  { key: "partner2Email", label: "Partner 2 Email" },
  { key: "partner2Phone", label: "Partner 2 Phone" },
  { key: "partner2Culture", label: "Partner 2 Culture/Religion" },
  { key: "howWeMet", label: "How We Met" },
];

/** The tab useSettings' profile edits mark dirty (see useSync.touchSettings). */
export const WEDDING_PROFILE_TAB = TAB.Wedding;

/** Whether a Settings patch touches any synced wedding-profile field. */
export function patchTouchesProfile(patch: Record<string, unknown>): boolean {
  return WEDDING_PROFILE_FIELDS.some((f) => f.key in patch);
}

// Reads the kv store directly, not this window's in-memory useSettings
// snapshot — same staleness reasoning as tabValues reading IndexedDB (two
// open windows each hydrate Settings once; the pushing window must not
// rewrite the tab from a stale profile).
async function weddingProfileValues(): Promise<string[][]> {
  const stored = (await db.getKV<Settings>("settings")) ?? ({} as Partial<Settings>);
  const rows = WEDDING_PROFILE_FIELDS.map(({ key, label }) => {
    const v = (stored as Partial<Settings>)[key] ?? useSettings.getState()[key];
    return [label, typeof v === "number" ? (v > 0 ? String(v) : "") : String(v ?? "")];
  });
  return [HEADERS[TAB.Wedding], ...rows];
}

/** Adopt a pulled Wedding tab into Settings — the sheet is the source of
    truth on pull (connect() pushes local up first, so nothing is lost). A
    field's row missing from the tab (hand-deleted) just leaves the local
    value alone; unknown rows are ignored per the usual tolerate-user-edits
    convention. */
function adoptWeddingProfile(rows: string[][]): void {
  const byLabel = new Map(rows.slice(1).map((r) => [(r[0] ?? "").trim(), (r[1] ?? "").trim()]));
  const patch: Record<string, string | number> = {};
  for (const { key, label } of WEDDING_PROFILE_FIELDS) {
    if (!byLabel.has(label)) continue;
    const raw = byLabel.get(label)!;
    patch[key] = key === "totalBudget" ? Number(raw) || 0 : raw;
  }
  if (Object.keys(patch).length > 0) useSettings.getState().update(patch as Partial<Settings>);
}

/** The Google account the connection last worked with ("" = unknown). */
export function getAccountEmail(): string {
  return useSettings.getState().googleAccountEmail;
}

/**
 * Record which Google account the sheet connection is working with, into
 * Settings (kv-persisted, reactive — the sync pill/Sidebar/Settings all
 * read it live). Called ONLY after a successful sheet operation, never off
 * a failed attempt: remembering the WRONG account someone just fumbled into
 * would defeat the entire point (telling a multi-account user which one to
 * pick). Best-effort — a failure here must never break the sync flow that
 * just succeeded.
 */
export async function rememberAccountEmail(allowInteractive: boolean): Promise<void> {
  try {
    const email = await fetchAccountEmail(allowInteractive);
    if (email && email !== getAccountEmail()) {
      useSettings.getState().update({ googleAccountEmail: email });
    }
  } catch {
    /* keep whatever we knew before */
  }
}

/**
 * Lightweight reconnect for the common "token just expired, tab sat open a
 * while" case — tapToRetry()'s needsReauth branch. Deliberately narrower
 * than connect(): a fresh token then one pushDirty, nothing else. Requests
 * the token FIRST, synchronously off the click, before any silent attempt —
 * trying silent first risks the eventual interactive fallback landing
 * outside the browser's user-gesture window.
 */
export async function reauth(): Promise<void> {
  await requestToken(true);
  await pushAll(true);
  await rememberAccountEmail(true);
}

/**
 * Connect a Google account. If a sheet id is remembered we relink + pull;
 * otherwise we create a fresh app-managed spreadsheet and push local data up.
 * Returns the spreadsheet id.
 */
export async function connect(): Promise<string> {
  // Ask for an interactive token FIRST, straight off the click — every other
  // Sheets call below tries a silent refresh before falling back to a popup,
  // which would delay the very first popup here past the click's window for
  // the browser to treat it as user-initiated.
  await requestToken(true);

  // Leaving demo BEFORE any push/pull: setDemoMode reloads the stores from
  // the user's real (blank for a new buyer) IndexedDB, so pushAll below
  // seeds the new sheet with THAT — never the in-memory sample. Dynamic
  // import avoids the sync <-> bootstrap <-> useSync require cycle.
  if (isDemo()) {
    const { setDemoMode } = await import("../stores/bootstrap");
    await setDemoMode(false);
  }

  const existing = getSpreadsheetId();
  if (existing) {
    try {
      await ensureTabs(existing, ALL_TABS, true, TAB_RENAMES);
      localStorage.removeItem(LS_DISCONNECTED);
      // Push local changes UP before pulling the sheet down. This device may
      // have kept working (safely, in IndexedDB) through a stretch where the
      // connection was stuck needing reauth — background pushes were failing
      // that whole time, so the SHEET is the stale side here, not the
      // device. A pull()-only reconnect would blindly overwrite local data
      // with that stale sheet content. We just got a fresh interactive token
      // above, so this push is reliable; pull() afterward then just reads
      // back a sheet that already reflects this device's latest state.
      await pushAll(true);
      await pull(true);
      await syncAccessCode(existing, true);
      await rememberAccountEmail(true);
      return existing;
    } catch (err) {
      if (err instanceof SheetNotFoundError) {
        localStorage.removeItem(LS_ID);
        // fall through to create a new one
      } else {
        // A SheetPermissionDeniedError lands here too — the signed-in account
        // isn't the one that owns the remembered sheet. Deliberately NOT
        // auto-abandoning the old link or auto-creating a new sheet here:
        // that could silently hide a simple "picked the wrong account"
        // mistake behind what looks like a fresh, empty planner. Propagate
        // the typed error so the UI can offer an explicit choice instead.
        throw err;
      }
    }
  }
  const id = await createSpreadsheet(SPREADSHEET_TITLE, ALL_TABS, true);
  setSpreadsheetId(id);
  // A brand-new sheet was just minted because THIS browser had no remembered
  // id — which is also exactly what an accidental duplicate looks like (a
  // second browser/device connecting with drive.file can't see the couple's
  // existing sheet, so it silently creates another one; happened for real,
  // 2026-08). Leave a persistent notice for the UI (FreshSheetBanner) to ask
  // the one question the app can't answer itself: did you MEAN to start
  // fresh, or do you have an old sheet to link back? Cleared by dismissing
  // the banner or by relink() below (linking an old sheet IS the answer).
  // Deliberately NOT set by createNewSheet() — that flow is an explicit,
  // confirmed "start a new sheet" choice, so the question is already
  // answered.
  localStorage.setItem(LS_FRESH_SHEET, "1");
  await pushAll(true); // seed the new sheet with whatever is on-device now
  await syncAccessCode(id, true);
  await rememberAccountEmail(true);
  return id;
}

const LS_FRESH_SHEET = "ep.freshSheetNotice";

/** True while the "this browser just created a brand-new sheet, did you
    mean to link an old one?" notice should show. */
export function hasFreshSheetNotice(): boolean {
  return localStorage.getItem(LS_FRESH_SHEET) === "1";
}

export function dismissFreshSheetNotice(): void {
  localStorage.removeItem(LS_FRESH_SHEET);
}

/**
 * Create and link a brand new, empty spreadsheet for an ALREADY-connected
 * user who wants to abandon their current one and start fresh (Settings'
 * "Start a new sheet"). The old sheet must NOT be abandoned until the new
 * one is confirmed reachable — getting the token first means a failure here
 * throws before anything about the old sheet has changed at all.
 */
export async function createNewSheet(): Promise<string> {
  await requestToken(true);
  const id = await createSpreadsheet(SPREADSHEET_TITLE, ALL_TABS, true);
  abandonRememberedSheet();
  setSpreadsheetId(id);
  await pushAll(true);
  await syncAccessCode(id, true);
  await rememberAccountEmail(true);
  return id;
}

/**
 * Relink to a spreadsheet id (or full Sheets URL) the user pasted in — the
 * genuine cross-device path: a brand-new browser has no remembered id and no
 * local access code, so this is how it recovers both the real data AND the
 * activation state from an already-connected device's Sheet, with no re-typed
 * code and no wipe.
 */
export async function relink(idOrUrl: string): Promise<void> {
  const id = extractSpreadsheetId(idOrUrl);
  if (!id) throw new Error("That doesn't look like a Google Sheet link or ID.");
  await requestToken(true);
  // Leaving demo BEFORE pull(): pull()'s writes to IndexedDB are gated off
  // while demo mode is on, so without this the real Sheet data pulled below
  // would show in the stores for this session only, never actually persist
  // locally, and get silently wiped back to the in-memory sample on the very
  // next reload. A brand-new browser/device defaults to demo mode ON, which
  // is exactly relink()'s own target scenario.
  if (isDemo()) {
    const { setDemoMode } = await import("../stores/bootstrap");
    await setDemoMode(false);
  }
  await ensureTabs(id, ALL_TABS, true, TAB_RENAMES);
  setSpreadsheetId(id);
  await pull(true);
  await syncAccessCode(id, true);
  await rememberAccountEmail(true);
  // Linking an existing sheet answers the fresh-sheet question definitively.
  dismissFreshSheetNotice();
}

/**
 * The durable, synchronous half of disconnecting: mark this device as
 * disconnected and stop the background sync loop. Deliberately kept separate
 * from forgetting the token so a caller can call this FIRST, before any
 * slower async step like a final best-effort push — a page refresh at any
 * point after this line still leaves the app correctly "disconnected".
 */
export function markDisconnected(): void {
  // Deliberately keep LS_ID — see its declaration's comment. Only mark
  // "disconnected" so the next Connect click relinks to this same sheet
  // instead of minting a new one.
  localStorage.setItem(LS_DISCONNECTED, "1");
  if (timer) clearTimeout(timer);
  clearRetry(); // no point quietly retrying a push once the user has disconnected
}

export function disconnect() {
  markDisconnected();
  forgetToken();
}

/**
 * The explicit "yes, really use a different Google account" recovery step for
 * a SheetPermissionDeniedError, and also what createNewSheet() calls: forgets
 * the remembered sheet id so the next connect() call creates a brand-new
 * spreadsheet, instead of retrying against the one it has no access to.
 * Stashes the outgoing id as "previous" first so the app can still point
 * back to it — the sheet itself is never deleted here, only unlinked.
 */
export function abandonRememberedSheet(): void {
  const outgoing = getSpreadsheetId();
  if (outgoing) localStorage.setItem(LS_PREVIOUS_ID, outgoing);
  localStorage.removeItem(LS_ID);
}

/** The id of whatever sheet was most recently abandoned via
    abandonRememberedSheet(), if any — for a "your previous sheet is still
    here, open it" link, not for reconnecting automatically. */
export function getPreviousSpreadsheetId(): string {
  return localStorage.getItem(LS_PREVIOUS_ID) ?? "";
}

// ---- debounced flush on every mutation, with background retry on failure ----
let timer: ReturnType<typeof setTimeout> | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
const RETRY_BASE_MS = 15_000;
const RETRY_MAX_MS = 120_000;
let retryDelay = RETRY_BASE_MS;
let pushInFlight = false;

function clearRetry() {
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
  retryDelay = RETRY_BASE_MS;
}

export function attemptPush(
  onState: (s: "syncing" | "synced" | "offline") => void,
  onReauthRequired: () => void
) {
  if (pushInFlight) {
    retryTimer = setTimeout(() => attemptPush(onState, onReauthRequired), 3000);
    return;
  }
  if (!navigator.onLine) {
    onState("offline");
    retryTimer = setTimeout(() => attemptPush(onState, onReauthRequired), retryDelay);
    return;
  }
  onState("syncing");
  pushInFlight = true;
  pushDirty()
    .then(() => {
      clearRetry();
      onState("synced");
    })
    .catch((err) => {
      onState("offline");
      if (err instanceof ReauthRequiredError) {
        // Deliberately NOT rescheduling a retry here — a silent refresh that
        // just failed will keep failing identically every time until the
        // user actually does something.
        onReauthRequired();
        return;
      }
      retryTimer = setTimeout(() => attemptPush(onState, onReauthRequired), retryDelay);
      retryDelay = Math.min(retryDelay * 2, RETRY_MAX_MS);
    })
    .finally(() => {
      pushInFlight = false;
    });
}

export function scheduleFlush(
  onState: (s: "syncing" | "synced" | "offline") => void,
  onReauthRequired: () => void
) {
  if (!isConnected()) return;
  if (!navigator.onLine) {
    onState("offline");
    return;
  }
  if (timer) clearTimeout(timer);
  clearRetry(); // a fresh edit supersedes any pending backoff retry
  onState("syncing");
  timer = setTimeout(() => attemptPush(onState, onReauthRequired), 2000);
}
