// A single shared example guest list, rendered into every format the Import
// Guests sheet offers (in-app preview table, raw copyable text, and a
// downloadable .csv) so there's exactly one place the example data lives —
// no risk of the formats quietly drifting out of sync with each other. Only
// .csv/.txt and pasted text can actually be imported, so the example
// intentionally sticks to those instead of also offering a .doc/.rtf/PDF
// reference copy.
export interface GuestExampleRow {
  name: string;
  email: string;
  phone: string;
  rsvp: string;
  meal: string;
  tag: string;
  notes: string;
  child: string;
}

export const GUEST_IMPORT_EXAMPLE_ROWS: GuestExampleRow[] = [
  { name: "Sarah Bennett", email: "sarah.bennett@example.com", phone: "555-0201", rsvp: "Yes", meal: "Vegetarian", tag: "Bride Family", notes: "Mother of the bride", child: "No" },
  { name: "James Bennett", email: "james.bennett@example.com", phone: "555-0202", rsvp: "Yes", meal: "Meat", tag: "Bride Family", notes: "Father of the bride, walking her down the aisle", child: "No" },
  { name: "Emily Carter", email: "emily.carter@example.com", phone: "555-0203", rsvp: "Yes", meal: "Vegan", tag: "Bride Friend", notes: "Maid of honor", child: "No" },
  { name: "Michael Torres", email: "mtorres@example.com", phone: "555-0204", rsvp: "Pending", meal: "", tag: "Groom Friend", notes: "Best man, waiting to confirm travel", child: "No" },
  { name: "Linda Nguyen", email: "linda.nguyen@example.com", phone: "555-0205", rsvp: "No", meal: "", tag: "Groom Family", notes: "Can't travel, sending a gift", child: "No" },
  { name: "David Nguyen", email: "dnguyen@example.com", phone: "555-0206", rsvp: "Yes", meal: "Gluten Free", tag: "Groom Family", notes: "Groom's brother, giving a toast", child: "No" },
  { name: "Ava Patel", email: "ava.patel@example.com", phone: "555-0207", rsvp: "Yes", meal: "Nut Free", tag: "Couple Friend", notes: "Peanut allergy, confirm caterer knows", child: "No" },
  { name: "Noah Kim", email: "noah.kim@example.com", phone: "555-0208", rsvp: "Pending", meal: "", tag: "Groom Work", notes: "Coworker, +1 TBD", child: "No" },
  { name: "Sophie Ramirez", email: "sophie.ramirez@example.com", phone: "555-0209", rsvp: "Yes", meal: "Vegetarian", tag: "Bride Work", notes: "", child: "No" },
  { name: "Lucas Bennett", email: "", phone: "", rsvp: "Yes", meal: "No Dairy", tag: "Bride Family", notes: "Sarah's nephew, ring bearer, age 6", child: "Yes" },
];

export const GUEST_IMPORT_COLUMNS: { key: keyof GuestExampleRow; label: string }[] = [
  { key: "name", label: "Name" },
  { key: "email", label: "Email" },
  { key: "phone", label: "Phone" },
  { key: "rsvp", label: "RSVP" },
  { key: "meal", label: "Meal" },
  { key: "tag", label: "Tag" },
  { key: "notes", label: "Notes" },
  { key: "child", label: "Child" },
];

function csvField(v: string): string {
  return v.includes(",") || v.includes('"') || v.includes("\n") ? `"${v.replace(/"/g, '""')}"` : v;
}

export function buildExampleCsv(): string {
  const header = GUEST_IMPORT_COLUMNS.map((c) => c.label).join(",");
  const lines = GUEST_IMPORT_EXAMPLE_ROWS.map((r) => GUEST_IMPORT_COLUMNS.map((c) => csvField(r[c.key])).join(","));
  return [header, ...lines].join("\r\n");
}

export function downloadTextFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
