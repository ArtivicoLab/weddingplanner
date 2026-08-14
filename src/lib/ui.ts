// Small UI helpers shared across screens.

import type { Priority, RsvpStatus, TaskStatus, VendorStatus, Vendor, VenueOption, Contributor, MenuItem, DecorItem, FlowerArrangement, StationeryItem, TransportBooking } from "./types";

// Fixed colors for the default expense categories (Venue, Catering, ...);
// anything the user adds to Settings.expenseCategories falls back to a hash-
// assigned slot in EXTENDED_PASTELS, distinct from these 9 tokens.
const FIXED_CATEGORY: Record<string, string> = {
  Venue: "var(--cat-rose)",
  Catering: "var(--cat-sky)",
  Decor: "var(--cat-plum)",
  Entertainment: "var(--cat-marigold)",
  Photography: "var(--cat-clay)",
  Attire: "var(--cat-sage)",
  Invitations: "var(--cat-teal)",
  Favors: "var(--cat-berry)",
  Miscellaneous: "var(--cat-slate)",
};

const EXTENDED_PASTELS = [
  "var(--cat-teal)",
  "var(--cat-berry)",
  "var(--cat-honey)",
  "var(--cat-slate)",
  "var(--cat-moss)",
  "var(--cat-lilac)",
];

export const PICKABLE_CATEGORY_COLORS = [
  "var(--cat-rose)", "var(--cat-sky)", "var(--cat-plum)", "var(--cat-marigold)", "var(--cat-clay)", "var(--cat-sage)",
  "var(--cat-teal)", "var(--cat-berry)", "var(--cat-honey)", "var(--cat-slate)", "var(--cat-moss)", "var(--cat-lilac)",
];

export function hashColor(key: string, pool: string[]): string {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return pool[h % pool.length];
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Color for an expense category (also reused for guest tags / vendor
    categories where a wash of consistent color helps scanning a list). */
export function categoryColor(cat: string): string {
  if (FIXED_CATEGORY[cat]) return FIXED_CATEGORY[cat];
  return hashColor(cat, EXTENDED_PASTELS);
}

export const PRIORITY_LABEL: Record<Priority, string> = {
  VeryHigh: "Very High",
  High: "High",
  Medium: "Medium",
  Low: "Low",
  VeryLow: "Very Low",
  OnHold: "On Hold",
};

export const PRIORITY_COLOR: Record<Priority, string> = {
  VeryHigh: "var(--pri-veryhigh)",
  High: "var(--pri-high)",
  Medium: "var(--pri-medium)",
  Low: "var(--pri-low)",
  VeryLow: "var(--pri-verylow)",
  OnHold: "var(--pri-onhold)",
};

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  NotStarted: "Not Started",
  InProgress: "In Progress",
  Review: "Review",
  OnHold: "On Hold",
  Cancelled: "Cancelled",
  Complete: "Complete",
};

export const TASK_STATUS_COLOR: Record<TaskStatus, string> = {
  NotStarted: "#aeb6c7", // slate
  InProgress: "var(--accent-2)",
  Review: "var(--warn)",
  OnHold: "#9b8f6f",
  Cancelled: "var(--alert)",
  Complete: "var(--success)",
};

export const VENDOR_STATUS_LABEL: Record<VendorStatus, string> = {
  Researching: "Researching",
  Contacted: "Contacted",
  Booked: "Booked",
  Confirmed: "Confirmed",
  Declined: "Declined",
};

export const VENDOR_STATUS_COLOR: Record<VendorStatus, string> = {
  Researching: "#aeb6c7",
  Contacted: "var(--warn)",
  Booked: "var(--accent-2)",
  Confirmed: "var(--success)",
  Declined: "var(--alert)",
};

export const RSVP_LABEL: Record<RsvpStatus, string> = {
  Pending: "Pending",
  Yes: "Attending",
  No: "Not attending",
};

export const RSVP_COLOR: Record<RsvpStatus, string> = {
  Pending: "var(--warn)",
  Yes: "var(--success)",
  No: "var(--alert)",
};

/** Color for a guest tag (side/relation) — free string from
    Settings.guestTags, so a hash pool rather than a fixed map. */
export function guestTagColor(tag: string): string {
  return hashColor(tag || "—", EXTENDED_PASTELS);
}

// "Gave a gift" has two independent sources, neither a Guest FK (see both
// types' own doc comments): GiftReceived.guestName (the real post-wedding
// log) AND RegistryItem.purchasedBy for items actually marked Purchased (a
// pre-wedding registry buy). Either one counts. Trimmed/lowercased on both
// sides since this is manually-typed data from more than one screen with no
// shared picker enforcing identical casing. Callers pass in plain name
// strings from whichever sources apply — shared by GuestsScreen and
// SeatingScreen so the same guest reads the same way, marked or not, on
// both pages.
export function giftGiverNameSet(names: string[]): Set<string> {
  return new Set(names.map((n) => n.trim().toLowerCase()).filter(Boolean));
}
export function guestGaveGift(guestName: string, giftGiverNames: Set<string>): boolean {
  return giftGiverNames.has(guestName.trim().toLowerCase());
}

export function money(n: number, symbol = "$"): string {
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  return `${sign}${symbol}${abs.toLocaleString(undefined, {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

// Same as money(), but abbreviates at four figures and up (1,200 -> "1.2k")
// — for tight spaces like a sidebar badge where a full "$12,450 of $45,900"
// pair would overflow a nav row. Under 1000 this is identical to money().
export function moneyCompact(n: number, symbol = "$"): string {
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  const scale: [number, string][] = [
    [1_000_000, "M"],
    [1_000, "k"],
  ];
  for (const [threshold, suffix] of scale) {
    if (abs >= threshold) {
      const scaled = abs / threshold;
      const digits = scaled % 1 === 0 ? scaled.toFixed(0) : scaled.toFixed(1);
      return `${sign}${symbol}${digits}${suffix}`;
    }
  }
  return money(n, symbol);
}

// Money actually paid to vendors, any status — a deposit paid to a vendor
// still "Contacted" is real money out the door just as much as one that's
// "Booked", so this deliberately doesn't filter by status the way
// "committed"/"owed" figures do elsewhere. Shared by the Sidebar badge,
// Dashboard's budget health bar, and the Budget screen's own totals so
// "total spent" can't quietly drift into three different numbers across
// the app — confirmed live that vendor payments previously showed up in
// NONE of them (Budget/Dashboard's own totalSpent was Expense-only, and
// Dashboard's "owed to vendors" is cost MINUS totalPaid, which excludes
// the already-paid portion by construction) — that gap is what this closes.
export function totalVendorPaid(vendors: Pick<Vendor, "totalPaid">[]): number {
  return vendors.reduce((a, v) => a + (v.totalPaid || 0), 0);
}

// Same "Paid in full" threshold as the Vendors list row and the "Mark as
// paid in full" button — shared so a vendor's paid status reads identically
// wherever it's surfaced (Vendors screen, the Venue field on the Wedding
// page, the Wedding Day Guide) instead of each place re-deriving it slightly
// differently.
export function vendorPaidInFull(v: Pick<Vendor, "cost" | "totalPaid">): boolean {
  return v.totalPaid >= v.cost && v.totalPaid > 0;
}

// Loose name match, not a real FK — same deliberate simplification as
// guestGaveGift's guest-name matching above. Settings.venueName is free text
// (auto-filled from Venue Comparison's "mark winner", or typed by hand) and
// Vendor.name is separately free text too, so this is how "the venue" as a
// Vendor record gets found at all: trimmed/lowercased exact match.
export function findVendorByName(vendors: Vendor[], name: string): Vendor | undefined {
  const key = name.trim().toLowerCase();
  if (!key) return undefined;
  return vendors.find((v) => v.name.trim().toLowerCase() === key);
}

export function decorItemCost(d: Pick<DecorItem, "costPerUnit" | "quantity">): number {
  return (d.costPerUnit || 0) * (d.quantity || 0);
}

// Money actually paid toward decor items, any status — same "real money out
// the door regardless of status" reasoning as totalVendorPaid: a deposit
// on a "To Be Decided" item is still money spent. Shared by the Sidebar
// badge, Dashboard's totalSpent, and the Budget/Decor screens' own totals.
export function totalDecorPaid(items: Pick<DecorItem, "amountPaid">[]): number {
  return items.reduce((a, d) => a + (d.amountPaid || 0), 0);
}

export function totalDecorCost(items: Pick<DecorItem, "costPerUnit" | "quantity">[]): number {
  return items.reduce((a, d) => a + decorItemCost(d), 0);
}

// Same "Paid in full" threshold as vendorPaidInFull, applied to a decor
// item's costPerUnit * quantity instead of Vendor.cost.
export function decorPaidInFull(d: Pick<DecorItem, "costPerUnit" | "quantity" | "amountPaid">): boolean {
  const cost = decorItemCost(d);
  return d.amountPaid >= cost && d.amountPaid > 0;
}

// Same shape as decorItemCost/totalDecorPaid/totalDecorCost/decorPaidInFull
// above, for FlowerArrangement — the two collections are structurally
// identical (costPerUnit * quantity, paid regardless of status).
export function flowerArrangementCost(f: Pick<FlowerArrangement, "costPerUnit" | "quantity">): number {
  return (f.costPerUnit || 0) * (f.quantity || 0);
}

export function totalFlowerPaid(items: Pick<FlowerArrangement, "amountPaid">[]): number {
  return items.reduce((a, f) => a + (f.amountPaid || 0), 0);
}

export function totalFlowerCost(items: Pick<FlowerArrangement, "costPerUnit" | "quantity">[]): number {
  return items.reduce((a, f) => a + flowerArrangementCost(f), 0);
}

export function flowerPaidInFull(f: Pick<FlowerArrangement, "costPerUnit" | "quantity" | "amountPaid">): boolean {
  const cost = flowerArrangementCost(f);
  return f.amountPaid >= cost && f.amountPaid > 0;
}

// Same shape as decorItemCost/flowerArrangementCost above, but two cost
// components instead of one: designCost is a flat one-time fee (not
// multiplied by quantity), printCostPerUnit is per unit. Mirrors the local
// itemTotal() StationeryScreen.tsx already had — pulled out here so Budget/
// Dashboard/Sidebar can share the exact same figure.
export function stationeryItemCost(x: Pick<StationeryItem, "designCost" | "printCostPerUnit" | "quantity">): number {
  return (x.designCost || 0) + (x.printCostPerUnit || 0) * (x.quantity || 0);
}

export function totalStationeryPaid(items: Pick<StationeryItem, "amountPaid">[]): number {
  return items.reduce((a, x) => a + (x.amountPaid || 0), 0);
}

export function totalStationeryCost(items: Pick<StationeryItem, "designCost" | "printCostPerUnit" | "quantity">[]): number {
  return items.reduce((a, x) => a + stationeryItemCost(x), 0);
}

export function stationeryPaidInFull(x: Pick<StationeryItem, "designCost" | "printCostPerUnit" | "quantity" | "amountPaid">): boolean {
  const cost = stationeryItemCost(x);
  return x.amountPaid >= cost && x.amountPaid > 0;
}

// Same scope as the Menu screen's own "Final Menu Cost" stat: only items
// marked `final` count as real, committed spend — everything else is still a
// tasting candidate that hasn't been decided on, same relationship a
// VenueOption has to a booked Vendor. Shared so Food & Drinks cost counts
// toward Total Spent on Sidebar/Dashboard/Budget instead of sitting isolated
// on its own screen the way Vendor.totalPaid used to.
export function totalFinalMenuCost(items: Pick<MenuItem, "amount" | "qty" | "final">[]): number {
  return items.filter((i) => i.final).reduce((a, i) => a + (i.amount || 0) * (i.qty || 0), 0);
}

// Contributors' pledged total — counted as an addition to Settings.totalBudget
// everywhere money is totaled (Sidebar, Dashboard, Budget), not just shown as
// a side stat, since a contribution genuinely grows what the couple can
// spend. The raw totalBudget figure the couple set on the Wedding page stays
// visible and unchanged everywhere too, so it's still traceable back to that
// screen — this only affects "how much is actually available"/"remaining"
// math, same relationship totalVendorPaid has to "spent" above.
export function totalContributed(contributors: Pick<Contributor, "amount">[]): number {
  return contributors.reduce((a, c) => a + (c.amount || 0), 0);
}

export function pct(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Math.round((part / whole) * 100);
}

// Same shape as decorItemCost/flowerArrangementCost above, but a flat fee —
// a booking has no per-unit quantity to multiply, unlike Decor/Flowers.
export function totalTransportPaid(items: Pick<TransportBooking, "amountPaid">[]): number {
  return items.reduce((a, t) => a + (t.amountPaid || 0), 0);
}

export function totalTransportCost(items: Pick<TransportBooking, "cost">[]): number {
  return items.reduce((a, t) => a + (t.cost || 0), 0);
}

export function transportPaidInFull(t: Pick<TransportBooking, "cost" | "amountPaid">): boolean {
  return t.amountPaid >= (t.cost || 0) && t.amountPaid > 0;
}

// The ten fee fields that make up a candidate venue's estimated total —
// shared by VenueComparisonScreen's cards and VenueOptionSheet's live total.
const VENUE_FEE_FIELDS = [
  "venueFee",
  "siteFee",
  "ceremonyFee",
  "receptionFee",
  "setupFee",
  "cleanupFee",
  "serviceCharge",
  "foodAndDrinks",
  "alcohol",
  "cakeCuttingFee",
] as const;

export function venueOptionTotal(v: Pick<VenueOption, (typeof VENUE_FEE_FIELDS)[number]>): number {
  return VENUE_FEE_FIELDS.reduce((sum, key) => sum + (Number(v[key]) || 0), 0);
}
