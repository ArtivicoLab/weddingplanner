// Add/edit sheet for a single Appointment. vendorId is optional — "" means
// not tied to a specific vendor.
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { useAppointments } from "../../stores/useAppointments";
import { useVendors } from "../../stores/useVendors";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";

interface Props {
  open: boolean;
  appointmentId: string | null;
  onClose: () => void;
}

export function AppointmentsSheet({ open, appointmentId, onClose }: Props) {
  const { items, add, update, remove } = useAppointments();
  const { items: vendors } = useVendors();
  const { show } = useToast();

  const editing = useMemo(
    () => (appointmentId ? items.find((a) => a.id === appointmentId) ?? null : null),
    [appointmentId, items]
  );

  const [vendorId, setVendorId] = useState("");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setVendorId(editing.vendorId);
      setTitle(editing.title);
      setDate(editing.date);
      setTime(editing.time);
      setLocation(editing.location);
      setNotes(editing.notes);
    } else {
      setVendorId("");
      setTitle("");
      setDate("");
      setTime("");
      setLocation("");
      setNotes("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, appointmentId]);

  const canSave = title.trim() !== "";

  function save() {
    if (!canSave) return;
    const patch = {
      vendorId,
      title: title.trim(),
      date,
      time,
      location: location.trim(),
      notes,
    };
    if (editing) update(editing.id, patch);
    else add(patch);
    onClose();
  }

  async function handleDelete() {
    if (!editing) return;
    const ok = await confirmDialog({
      title: `Remove ${editing.title || "this appointment"}?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Appointment removed" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Appointment" : "Add Appointment"} onClose={onClose}>
      <div className="field">
        <label className="field__label" htmlFor="appt-vendor">Vendor</label>
        <select id="appt-vendor" className="select" value={vendorId} onChange={(e) => setVendorId(e.target.value)}>
          <option value="">No specific vendor</option>
          {vendors.map((v) => (
            <option key={v.id} value={v.id}>{v.name || "Unnamed vendor"}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="appt-title">Title</label>
        <input id="appt-title" className="input" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Dress fitting" />
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="appt-date">Date</label>
          <input id="appt-date" type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="appt-time">Time</label>
          <input id="appt-time" type="time" className="input" value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="appt-location">Location</label>
        <input id="appt-location" className="input" value={location} onChange={(e) => setLocation(e.target.value)} />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="appt-notes">Notes</label>
        <textarea id="appt-notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      <button className={`btn btn--primary${editing ? " btn--stack" : ""}`} onClick={save} disabled={!canSave}>
        {editing ? "Save Changes" : "Add Appointment"}
      </button>
      {editing && (
        <button className="btn btn--danger" onClick={handleDelete}>Remove Appointment</button>
      )}
    </BottomSheet>
  );
}
