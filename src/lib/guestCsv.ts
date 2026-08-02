// Guest-domain mapping on top of the generic CSV parser (see csv.ts):
// bulk-add names (and, opportunistically, a few other columns) so a couple
// can drop in their whole guest list at once instead of typing each name
// into Add Guest one at a time — the Guests screen and Seating (place
// guests, then assign seats) both offer this via the shared
// GuestCsvImportSheet component.
import type { RsvpStatus } from "./types";

export interface ParsedGuestRow {
  name: string;
  email?: string;
  phone?: string;
  rsvp?: RsvpStatus;
  mealPreference?: string;
  guestTag?: string;
  notes?: string;
  isChild?: boolean;
}

type GuestColumn = keyof ParsedGuestRow;

// Loose, case-insensitive header matching — real-world exports spell these
// a dozen different ways ("Guest Name" vs "Name", "Meal Choice" vs "Meal").
const HEADER_ALIASES: Record<string, GuestColumn> = {
  name: "name",
  "guest name": "name",
  "full name": "name",
  guest: "name",
  email: "email",
  "e-mail": "email",
  "email address": "email",
  phone: "phone",
  "phone number": "phone",
  mobile: "phone",
  rsvp: "rsvp",
  "rsvp status": "rsvp",
  attending: "rsvp",
  meal: "mealPreference",
  "meal preference": "mealPreference",
  "meal choice": "mealPreference",
  entree: "mealPreference",
  tag: "guestTag",
  side: "guestTag",
  relation: "guestTag",
  relationship: "guestTag",
  group: "guestTag",
  notes: "notes",
  note: "notes",
  child: "isChild",
  "is child": "isChild",
  "child?": "isChild",
};

function normalizeRsvp(v: string): RsvpStatus {
  const s = v.trim().toLowerCase();
  if (["yes", "y", "attending", "confirmed"].includes(s)) return "Yes";
  if (["no", "n", "declined", "not attending", "regrets"].includes(s)) return "No";
  return "Pending";
}

function normalizeBool(v: string): boolean {
  return ["yes", "y", "true", "1"].includes(v.trim().toLowerCase());
}

// Detects a header row (does any cell match a known "name" alias?) and, if
// found, maps every recognized column; otherwise every row is data and
// column 0 is the name — so a plain one-name-per-line file works too.
export function parseGuestRows(rows: string[][]): { parsed: ParsedGuestRow[]; skipped: number } {
  if (rows.length === 0) return { parsed: [], skipped: 0 };
  const colMap = new Map<number, GuestColumn>();
  rows[0].forEach((cell, i) => {
    const key = HEADER_ALIASES[cell.trim().toLowerCase()];
    if (key) colMap.set(i, key);
  });
  const nameCol = [...colMap.entries()].find(([, key]) => key === "name")?.[0];
  const hasHeader = nameCol !== undefined;
  const dataRows = hasHeader ? rows.slice(1) : rows;

  const parsed: ParsedGuestRow[] = [];
  let skipped = 0;
  for (const r of dataRows) {
    const name = (r[hasHeader ? nameCol : 0] ?? "").trim();
    if (!name) {
      skipped++;
      continue;
    }
    const entry: ParsedGuestRow = { name };
    if (hasHeader) {
      for (const [i, key] of colMap) {
        const raw = (r[i] ?? "").trim();
        if (!raw) continue;
        switch (key) {
          case "email": entry.email = raw; break;
          case "phone": entry.phone = raw; break;
          case "mealPreference": entry.mealPreference = raw; break;
          case "guestTag": entry.guestTag = raw; break;
          case "notes": entry.notes = raw; break;
          case "rsvp": entry.rsvp = normalizeRsvp(raw); break;
          case "isChild": entry.isChild = normalizeBool(raw); break;
          case "name": break;
        }
      }
    }
    parsed.push(entry);
  }
  return { parsed, skipped };
}
