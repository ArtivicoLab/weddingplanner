// Transportation: a chronological list of bookings (shuttles, car service,
// etc.), sorted by pickup date + time. Follows the same list-of-cards +
// BottomSheet CRUD pattern as RegistryScreen/RegistrySheet.
import { useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { PageTourButton } from "../../components/PageTourButton";
import { IconPlus } from "../../components/icons";
import { useTransportation } from "../../stores/useTransportation";
import { onActivateKey } from "../../lib/a11y";
import { format, fromISO, formatTimeOfDay } from "../../lib/dates";
import type { TransportBooking } from "../../lib/types";
import { TransportationSheet } from "./TransportationSheet";

export function TransportationScreen() {
  const { items } = useTransportation();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const sorted = useMemo(
    () =>
      [...items].sort(
        (a, b) => (a.pickupDate || "").localeCompare(b.pickupDate || "") || (a.pickupTime || "").localeCompare(b.pickupTime || "")
      ),
    [items]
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
          <h1 className="page-title" style={{ marginBottom: 4 }}>Transportation</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Shuttles, car service, and every other ride, in order.</p>
        </div>
        <PageTourButton />
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<img src="/decor/sticker-car.webp" alt="" width={36} style={{ objectFit: "contain" }} />}
          title="No bookings yet"
          sub="Add a booking to start tracking pickups and drop-offs."
        >
          <button className="btn btn--primary btn--auto" onClick={openAdd}>
            <IconPlus size={16} /> Add your first booking
          </button>
        </EmptyState>
      ) : (
        <>
          <div className="stat-row" style={{ marginBottom: "var(--sp-4)" }} data-tour="transportation-stats">
            <div className="card stat">
              <div className="k">Bookings</div>
              <div className="v">{sorted.length}</div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 12, marginBottom: "var(--sp-4)", flexWrap: "wrap" }}>
            <button className="btn btn--primary btn--auto" data-tour="transportation-add" onClick={openAdd}>
              <IconPlus size={16} /> Add Booking
            </button>
          </div>

          <div className="taskgroup__card" data-tour="transportation-list">
            {sorted.map((t) => (
              <TransportRow key={t.id} booking={t} onOpen={() => openEdit(t.id)} />
            ))}
          </div>
        </>
      )}

      <TransportationSheet open={sheetOpen} bookingId={editId} onClose={() => setSheetOpen(false)} />
    </div>
  );
}

function TransportRow({ booking, onOpen }: { booking: TransportBooking; onOpen: () => void }) {
  return (
    <div className="task" role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={onOpen} onKeyDown={onActivateKey(onOpen)}>
      <span className="task__body">
        <span className="task__title">{booking.transportFor || "Untitled booking"}</span>
        <span className="task__meta">
          {booking.vendorName && <span className="dotchip">{booking.vendorName}</span>}
          {(booking.pickupLocation || booking.dropoffLocation) && (
            <span className="muted fs-13">
              {booking.pickupLocation || "?"} → {booking.dropoffLocation || "?"}
            </span>
          )}
        </span>
      </span>
      {booking.pickupDate && (
        <span className="muted fs-13" style={{ flex: "none" }}>
          {format(fromISO(booking.pickupDate), "MMM d")}
          {booking.pickupTime ? ` ${formatTimeOfDay(booking.pickupTime)}` : ""}
        </span>
      )}
    </div>
  );
}
