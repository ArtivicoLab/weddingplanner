// Accommodation: the wedding's own guest room block. This collection is
// shared with Phase 7's Honeymoon accommodation (tagged occasion:
// "Honeymoon"), which gets its own composed view elsewhere — so this screen
// default-filters Honeymoon bookings OUT, with a chip to reveal them if
// wanted, instead of drowning the wedding's room block in Honeymoon rows.
import { useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { Chip, ChipRow } from "../../components/Chip";
import { PageTourButton } from "../../components/PageTourButton";
import { IconPlus } from "../../components/icons";
import { useAccommodation } from "../../stores/useAccommodation";
import { onActivateKey } from "../../lib/a11y";
import { format, fromISO, formatTimeOfDay } from "../../lib/dates";
import type { AccommodationBooking } from "../../lib/types";
import { AccommodationSheet } from "./AccommodationSheet";

type AccommodationFilter = "wedding" | "honeymoon" | "all";

export function AccommodationScreen() {
  const { items } = useAccommodation();

  const [filter, setFilter] = useState<AccommodationFilter>("wedding");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      filter === "all"
        ? items
        : filter === "honeymoon"
          ? items.filter((a) => a.occasion === "Honeymoon")
          : items.filter((a) => a.occasion !== "Honeymoon"),
    [items, filter]
  );

  const sorted = useMemo(
    () =>
      [...filtered].sort(
        (a, b) =>
          a.accommodationName.localeCompare(b.accommodationName) || a.roomNumber.localeCompare(b.roomNumber)
      ),
    [filtered]
  );

  function openAdd() {
    setEditId(null);
    setSheetOpen(true);
  }
  function openEdit(id: string) {
    setEditId(id);
    setSheetOpen(true);
  }

  return (
    <div>
      <div className="spread" style={{ alignItems: "flex-start", gap: 12, marginBottom: "var(--sp-4)" }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>Accommodation</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>The room block for the wedding's out-of-town guests.</p>
        </div>
        <PageTourButton />
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<img src="/decor/sticker-key.webp" alt="" width={36} style={{ objectFit: "contain" }} />}
          title="No bookings yet"
          sub="Add a booking to start tracking the guest room block."
        >
          <button className="btn btn--primary btn--auto" onClick={openAdd}>
            <IconPlus size={16} /> Add your first booking
          </button>
        </EmptyState>
      ) : (
        <>
          <div className="stat-row" style={{ marginBottom: "var(--sp-4)" }} data-tour="accommodation-stats">
            <div className="card stat">
              <div className="k">Bookings</div>
              <div className="v">{sorted.length}</div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 12, marginBottom: "var(--sp-4)", flexWrap: "wrap" }}>
            <button className="btn btn--primary btn--auto" data-tour="accommodation-add" onClick={openAdd}>
              <IconPlus size={16} /> Add Booking
            </button>
          </div>

          <div className="field">
            <div className="field__label">Filter</div>
            <ChipRow>
              <Chip active={filter === "wedding"} onClick={() => setFilter("wedding")}>Wedding room block</Chip>
              <Chip active={filter === "honeymoon"} onClick={() => setFilter("honeymoon")}>Honeymoon</Chip>
              <Chip active={filter === "all"} onClick={() => setFilter("all")}>All</Chip>
            </ChipRow>
          </div>

          {sorted.length === 0 ? (
            <div className="card" style={{ textAlign: "center" }}>
              <p className="muted" style={{ margin: 0 }}>No bookings to show.</p>
            </div>
          ) : (
            <div className="taskgroup__card" data-tour="accommodation-list">
              {sorted.map((b) => (
                <AccommodationRow key={b.id} booking={b} onOpen={() => openEdit(b.id)} />
              ))}
            </div>
          )}
        </>
      )}

      <AccommodationSheet open={sheetOpen} bookingId={editId} onClose={() => setSheetOpen(false)} />
    </div>
  );
}

function AccommodationRow({ booking, onOpen }: { booking: AccommodationBooking; onOpen: () => void }) {
  return (
    <div className="task" role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={onOpen} onKeyDown={onActivateKey(onOpen)}>
      <span className="task__body">
        <span className="task__title">
          {booking.accommodationName || "Untitled accommodation"}
          {booking.roomNumber ? ` · Room ${booking.roomNumber}` : ""}
        </span>
        <span className="task__meta">
          {booking.guestName && <span className="dotchip">{booking.guestName}</span>}
          {booking.checkInDate && (
            <span className="muted fs-13">
              In {format(fromISO(booking.checkInDate), "MMM d")}
              {booking.checkInTime ? ` ${formatTimeOfDay(booking.checkInTime)}` : ""}
            </span>
          )}
          {booking.checkOutDate && (
            <span className="muted fs-13">
              Out {format(fromISO(booking.checkOutDate), "MMM d")}
              {booking.checkOutTime ? ` ${formatTimeOfDay(booking.checkOutTime)}` : ""}
            </span>
          )}
        </span>
      </span>
    </div>
  );
}
