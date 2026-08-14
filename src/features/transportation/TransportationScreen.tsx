// Transportation: a chronological list of bookings (shuttles, car service,
// etc.), sorted by pickup date + time. Follows the same list-of-cards +
// BottomSheet CRUD pattern as RegistryScreen/RegistrySheet.
import { useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { PageTourButton } from "../../components/PageTourButton";
import { IconEdit, IconPlus, IconTrash } from "../../components/icons";
import { useTransportation } from "../../stores/useTransportation";
import { useSettings } from "../../stores/useSettings";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { onActivateKey } from "../../lib/a11y";
import { format, fromISO, formatTimeOfDay } from "../../lib/dates";
import { money, totalTransportCost, totalTransportPaid, transportPaidInFull } from "../../lib/ui";
import type { TransportBooking } from "../../lib/types";
import { TransportationSheet } from "./TransportationSheet";

export function TransportationScreen() {
  const { items, remove } = useTransportation();
  const { currency } = useSettings();
  const { show } = useToast();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const sorted = useMemo(
    () =>
      [...items].sort(
        (a, b) => (a.pickupDate || "").localeCompare(b.pickupDate || "") || (a.pickupTime || "").localeCompare(b.pickupTime || "")
      ),
    [items]
  );

  const totalCost = useMemo(() => totalTransportCost(items), [items]);
  const totalPaid = useMemo(() => totalTransportPaid(items), [items]);

  function openAdd() {
    setEditId(null);
    setSheetOpen(true);
  }
  function openEdit(id: string) {
    setEditId(id);
    setSheetOpen(true);
  }
  async function handleDelete(id: string) {
    const ok = await confirmDialog({
      title: "Remove this booking?",
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(id);
    show({ message: "Booking removed" });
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
          <div className="stat-row" style={{ marginBottom: 8 }} data-tour="transportation-stats">
            <div className="card stat">
              <div className="k">Bookings</div>
              <div className="v">{sorted.length}</div>
            </div>
            <div className="card stat">
              <div className="k">Total cost</div>
              <div className="v">{money(totalCost, currency)}</div>
            </div>
            <div className="card stat">
              <div className="k">Paid so far</div>
              <div className="v">{money(totalPaid, currency)}</div>
            </div>
          </div>
          <p className="muted fs-13" style={{ marginTop: 0, marginBottom: "var(--sp-4)" }}>
            Amount paid counts toward Total Spent on the Budget page automatically. No need to log it as a
            separate expense too.
          </p>

          <div style={{ display: "flex", gap: 12, marginBottom: "var(--sp-4)", flexWrap: "wrap" }}>
            <button className="btn btn--primary btn--auto" data-tour="transportation-add" onClick={openAdd}>
              <IconPlus size={16} /> Add Booking
            </button>
          </div>

          <div className="taskgroup__card" data-tour="transportation-list">
            {sorted.map((t) => (
              <TransportRow
                key={t.id}
                booking={t}
                currency={currency}
                onOpen={() => openEdit(t.id)}
                onRemove={() => void handleDelete(t.id)}
              />
            ))}
          </div>
        </>
      )}

      <TransportationSheet open={sheetOpen} bookingId={editId} onClose={() => setSheetOpen(false)} />
    </div>
  );
}

function TransportRow({
  booking,
  currency,
  onOpen,
  onRemove,
}: {
  booking: TransportBooking;
  currency: string;
  onOpen: () => void;
  onRemove: () => void;
}) {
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
          {booking.pickupDate && (
            <span className="muted fs-13">
              {format(fromISO(booking.pickupDate), "MMM d")}
              {booking.pickupTime ? ` ${formatTimeOfDay(booking.pickupTime)}` : ""}
            </span>
          )}
        </span>
      </span>
      {booking.cost > 0 && (
        <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", flex: "none" }}>
          <span style={{ fontWeight: 700 }}>{money(booking.cost, currency)}</span>
          <span
            className="fs-12"
            style={{ color: transportPaidInFull(booking) ? "var(--success)" : booking.amountPaid > 0 ? "var(--warn)" : "var(--muted)" }}
          >
            {transportPaidInFull(booking) ? "Paid in full" : booking.amountPaid > 0 ? `${money(booking.amountPaid, currency)} paid` : "Not paid yet"}
          </span>
        </span>
      )}
      <button
        className="icon-btn"
        aria-label={`Edit ${booking.transportFor || "this booking"}`}
        onClick={(e) => {
          e.stopPropagation();
          onOpen();
        }}
      >
        <IconEdit size={15} />
      </button>
      <button
        className="icon-btn"
        aria-label={`Remove ${booking.transportFor || "this booking"}`}
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
      >
        <IconTrash size={15} />
      </button>
    </div>
  );
}
