import { useMemo, useState } from "react";
import { GuestTagChip } from "./GuestTagChip";
import { IconSearch } from "./icons";
import { hashColor, initials, PICKABLE_CATEGORY_COLORS } from "../lib/ui";
import type { Guest } from "../lib/types";

// A reusable "pick a name from your existing guests instead of retyping it"
// affordance — a toggle button that reveals a search + list, same shape
// used across every free-text "whose name goes here" field in the app
// (Wedding Party, Registry's Purchased by, Aisle Order). Deliberately a
// one-shot prefill, not a lasting link: onPick just hands back the chosen
// Guest and the caller decides what to do with it (usually setting a plain
// string field), so this has no opinion on whether the field it's filling
// is free text or an actual foreign key.
export function GuestPicker({
  guests,
  onPick,
  label = "Pick from your guests",
}: {
  guests: Guest[];
  onPick: (guest: Guest) => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q ? guests.filter((g) => g.name.toLowerCase().includes(q)) : guests;
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [guests, search]);

  function pick(g: Guest) {
    onPick(g);
    setOpen(false);
    setSearch("");
  }

  if (guests.length === 0) return null;

  return (
    <div style={{ marginBottom: 14 }}>
      <button type="button" className="btn btn--ghost btn--auto" onClick={() => setOpen((v) => !v)}>
        <IconSearch size={14} /> {open ? "Hide guest list" : label}
      </button>
      {open && (
        <div className="card" style={{ marginTop: 10, padding: 12 }}>
          <div className="searchbar" style={{ marginBottom: 10 }}>
            <IconSearch width={16} height={16} aria-hidden />
            <input
              className="searchbar__input"
              placeholder="Search guests"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
            />
          </div>
          <div className="guestlist" style={{ maxHeight: 260, overflowY: "auto" }}>
            {filtered.length === 0 ? (
              <p className="muted fs-13">No guests match that search.</p>
            ) : (
              filtered.map((g) => (
                <button
                  key={g.id}
                  className="guestrow"
                  style={{ border: "none", width: "100%", textAlign: "left", cursor: "pointer" }}
                  onClick={() => pick(g)}
                >
                  <span className="guestrow__avatar" style={{ background: hashColor(g.id, PICKABLE_CATEGORY_COLORS) }}>
                    {initials(g.name)}
                  </span>
                  <span className="guestrow__body">
                    <div className="guestrow__name">{g.name || "Unnamed guest"}</div>
                    <div className="guestrow__meta">
                      <GuestTagChip tag={g.guestTag} />
                    </div>
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
