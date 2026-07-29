// Global build flags.
// LOCAL_MODE = true → the whole app runs on-device (IndexedDB) with no Google.
// Flip to false once the Sheets sync layer (lib/google/*) is wired in with a
// real OAuth client id (see .env.example).
export const LOCAL_MODE = false;

export const DB_NAME = "weddingplanner";
// v1: fresh app, forked from Event Planner (TrackerF) — see CLAUDE.md.
// v2: added the "aisleOrder" object store (Wedding Party's Aisle Order).
// v3: added the "contributors" object store (Budget's Contributors).
// v4: added Phases 2-7's object stores (Registry, Wedding Party Gifts,
// Stationery, Moodboard, Decor, Flowers, Attire, Accommodation,
// Transportation, Schedule, Music, Packing, Shot List, Menu, Occasion
// Profiles, Gifts Received, Appointments, Vendor Questions, Calendar Entries)
// — see ALL_COLLECTIONS in db.ts and TODO.md.
// v5: added "vendorCandidates" (general Vendor Comparison) and
// "emergencyContacts" (Wedding Day Guide) object stores.
// v6: added "speeches" (Wedding Speeches) object store; ShotListItem gained
// an optional `photoUrl` field (no version bump needed for a field add, but
// noted here since it landed in the same pass).
// v7: added "floorPlanElements" (Seating's non-seating floor-plan landmarks —
// Dance Floor, DJ Booth, Bar, Cake Table, etc.) object store.
export const DB_VERSION = 7;

// Copyright holder shown in Privacy / footers.
export const COPYRIGHT_HOLDER = "Wedding Planner";

// Version stamp shown in page footers — package.json version plus the short
// commit SHA, so a live site's (or local dev server's) freshness can be
// checked at a glance instead of guessing whether a deploy/rebuild actually
// landed. CI's VITE_COMMIT_SHA takes precedence when set (real deploys);
// __LOCAL_COMMIT_SHA__ (git HEAD at build time) covers local dev, where
// VITE_COMMIT_SHA is never set and APP_VERSION alone never changes.
export const APP_VERSION = __APP_VERSION__;
export const BUILD_SHA = (import.meta.env.VITE_COMMIT_SHA || __LOCAL_COMMIT_SHA__ || "").slice(0, 7);
