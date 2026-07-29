// Small UI helpers shared across screens.

import type { Priority, RsvpStatus, TaskStatus, VendorStatus, VenueOption } from "./types";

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

export function money(n: number, symbol = "$"): string {
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  return `${sign}${symbol}${abs.toLocaleString(undefined, {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function pct(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Math.round((part / whole) * 100);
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
