// Toggle which existing guests are invited to a given Occasion, right from
// wherever that occasion is being planned (Engagement/Bridal Shower/
// Bachelor(ette) today) — instead of the only path being "go to the main
// Guests screen, open each guest, find the invitedTo chip row." A search
// filters the list; each row is a plain checkbox toggling that one guest's
// invitedTo membership directly via useGuests().update, no per-row sheet.
// A guest who doesn't exist at all yet gets a real shortcut too: "Add a new
// guest" hands off to the caller (which opens GuestSheet with this occasion
// pre-selected) rather than duplicating that whole form here.
import { useMemo, useState } from "react";
import { BottomSheet } from "./BottomSheet";
import { Checkbox } from "./Checkbox";
import { EmptyState } from "./EmptyState";
import { IconGuests, IconPlus, IconSearch } from "./icons";
import { useGuests } from "../stores/useGuests";
import type { Occasion } from "../lib/types";

export function InviteGuestsSheet({
  open,
  occasion,
  title,
  onAddNewGuest,
  onClose,
}: {
  open: boolean;
  occasion: Occasion;
  title: string;
  onAddNewGuest: () => void;
  onClose: () => void;
}) {
  const { items: guests, update } = useGuests();
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q ? guests.filter((g) => g.name.toLowerCase().includes(q)) : guests;
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [guests, search]);

  function toggle(guestId: string, invitedTo: Occasion[]) {
    const on = invitedTo.includes(occasion);
    update(guestId, { invitedTo: on ? invitedTo.filter((o) => o !== occasion) : [...invitedTo, occasion] });
  }

  return (
    <BottomSheet open={open} title={`Invite Guests to ${title}`} onClose={onClose}>
      {guests.length === 0 ? (
        <EmptyState
          icon={<IconGuests size={24} />}
          title="No guests yet"
          sub="Add your first guest, then come back here to invite them."
        >
          <button className="btn btn--primary btn--auto" onClick={onAddNewGuest}>
            <IconPlus size={16} /> Add a new guest
          </button>
        </EmptyState>
      ) : (
        <>
          <div className="field">
            <div className="searchbar">
              <IconSearch width={16} height={16} aria-hidden />
              <input
                className="searchbar__input"
                placeholder="Search guests"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                autoFocus
              />
            </div>
          </div>
          <p className="muted fs-13" style={{ marginTop: 0, marginBottom: 10 }}>
            Check anyone invited to {title}. Unchecking doesn't remove them as a guest, just from this occasion.
          </p>
          <div className="expense-list" style={{ marginBottom: 14, maxHeight: "50vh", overflowY: "auto" }}>
            {filtered.length === 0 ? (
              <p className="muted fs-13">No guests match that search.</p>
            ) : (
              filtered.map((g) => (
                <div key={g.id} className="task">
                  <Checkbox
                    checked={g.invitedTo.includes(occasion)}
                    onChange={() => toggle(g.id, g.invitedTo)}
                    label={g.invitedTo.includes(occasion) ? `Remove ${g.name || "guest"} from ${title}` : `Invite ${g.name || "guest"} to ${title}`}
                  />
                  <span className="task__body">
                    <span className="task__title">{g.name || "Unnamed guest"}</span>
                  </span>
                </div>
              ))
            )}
          </div>
          <button className="btn btn--ghost btn--auto" onClick={onAddNewGuest}>
            <IconPlus size={16} /> Add a new guest
          </button>
        </>
      )}
    </BottomSheet>
  );
}
