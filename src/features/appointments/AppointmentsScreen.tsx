// Appointment Tracker: a chronological list of dated vendor appointments —
// dress fittings, menu tastings, venue walkthroughs. Distinct from Task
// (which has no per-vendor linkage or time-of-day framing).
import { useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { PageTourButton } from "../../components/PageTourButton";
import { IconPlus, IconVendors } from "../../components/icons";
import { useAppointments } from "../../stores/useAppointments";
import { useVendors } from "../../stores/useVendors";
import { onActivateKey } from "../../lib/a11y";
import { fromISO, format, isValidISO } from "../../lib/dates";
import type { Appointment } from "../../lib/types";
import { AppointmentsSheet } from "./AppointmentsSheet";

export function AppointmentsScreen() {
  const { items: appointments } = useAppointments();
  const { items: vendors } = useVendors();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const sorted = useMemo(
    () => [...appointments].sort((a, b) => (a.date || "").localeCompare(b.date || "") || (a.time || "").localeCompare(b.time || "")),
    [appointments]
  );

  function vendorName(vendorId: string): string {
    if (!vendorId) return "";
    return vendors.find((v) => v.id === vendorId)?.name || "";
  }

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
          <h1 className="page-title" style={{ marginBottom: 4 }}>Appointments</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Fittings, tastings, walkthroughs — every dated appointment, in order.</p>
        </div>
        <PageTourButton />
      </div>

      {appointments.length === 0 ? (
        <EmptyState
          icon={<img src="/decor/sticker-clock.webp" alt="" width={36} style={{ objectFit: "contain" }} />}
          title="No appointments yet"
          sub="Add your first fitting, tasting, or walkthrough."
        >
          <button className="btn btn--primary btn--auto" onClick={openAdd}>
            <IconPlus size={16} /> Add your first appointment
          </button>
        </EmptyState>
      ) : (
        <>
          <div style={{ display: "flex", gap: 12, marginBottom: "var(--sp-4)", flexWrap: "wrap" }}>
            <button className="btn btn--primary btn--auto" data-tour="appointments-add" onClick={openAdd}>
              <IconPlus size={16} /> Add Appointment
            </button>
          </div>

          <div className="taskgroup__card" data-tour="appointments-list">
            {sorted.map((a) => (
              <AppointmentRow key={a.id} appointment={a} vendorName={vendorName(a.vendorId)} onOpen={() => openEdit(a.id)} />
            ))}
          </div>
        </>
      )}

      <AppointmentsSheet open={sheetOpen} appointmentId={editId} onClose={() => setSheetOpen(false)} />
    </div>
  );
}

function AppointmentRow({
  appointment,
  vendorName,
  onOpen,
}: {
  appointment: Appointment;
  vendorName: string;
  onOpen: () => void;
}) {
  const dateLabel = appointment.date && isValidISO(appointment.date) ? format(fromISO(appointment.date), "MMM d, yyyy") : "No date set";
  return (
    <div className="task" role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={onOpen} onKeyDown={onActivateKey(onOpen)}>
      <span className="task__body">
        <span className="task__title">{appointment.title || "Untitled appointment"}</span>
        <span className="task__meta">
          <span className="muted fs-13">
            {dateLabel}
            {appointment.time ? ` · ${appointment.time}` : ""}
          </span>
          {vendorName && (
            <span className="dotchip">
              <IconVendors size={11} /> {vendorName}
            </span>
          )}
          {appointment.location && <span className="muted fs-13">{appointment.location}</span>}
        </span>
      </span>
    </div>
  );
}
