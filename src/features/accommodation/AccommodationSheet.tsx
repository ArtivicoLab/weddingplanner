// Add/edit sheet for a single AccommodationBooking. Occasion defaults to ""
// (general/Wedding) — Honeymoon accommodation is entered here too (tagged
// occasion: "Honeymoon") but that's Phase 7's composed view, not this screen.
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { GuestPicker } from "../../components/GuestPicker";
import { useAccommodation } from "../../stores/useAccommodation";
import { useGuests } from "../../stores/useGuests";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { OCCASIONS, OCCASION_LABEL, type Occasion } from "../../lib/types";

interface Props {
  open: boolean;
  bookingId: string | null;
  initialOccasion?: Occasion | "";
  onClose: () => void;
}

export function AccommodationSheet({ open, bookingId, initialOccasion, onClose }: Props) {
  const { items, add, update, remove } = useAccommodation();
  const { items: guests } = useGuests();
  const { show } = useToast();

  const editing = useMemo(() => (bookingId ? items.find((i) => i.id === bookingId) ?? null : null), [bookingId, items]);

  const [occasion, setOccasion] = useState<Occasion | "">("");
  const [guestName, setGuestName] = useState("");
  const [accommodationName, setAccommodationName] = useState("");
  const [roomNumber, setRoomNumber] = useState("");
  const [checkInDate, setCheckInDate] = useState("");
  const [checkInTime, setCheckInTime] = useState("");
  const [checkOutDate, setCheckOutDate] = useState("");
  const [checkOutTime, setCheckOutTime] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setOccasion(editing.occasion);
      setGuestName(editing.guestName);
      setAccommodationName(editing.accommodationName);
      setRoomNumber(editing.roomNumber);
      setCheckInDate(editing.checkInDate);
      setCheckInTime(editing.checkInTime);
      setCheckOutDate(editing.checkOutDate);
      setCheckOutTime(editing.checkOutTime);
      setNotes(editing.notes);
    } else {
      setOccasion(initialOccasion ?? "");
      setGuestName("");
      setAccommodationName("");
      setRoomNumber("");
      setCheckInDate("");
      setCheckInTime("");
      setCheckOutDate("");
      setCheckOutTime("");
      setNotes("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, bookingId, initialOccasion]);

  const canSave = accommodationName.trim() !== "" || guestName.trim() !== "";

  function save() {
    if (!canSave) return;
    const patch = {
      occasion,
      guestName: guestName.trim(),
      accommodationName: accommodationName.trim(),
      roomNumber: roomNumber.trim(),
      checkInDate,
      checkInTime,
      checkOutDate,
      checkOutTime,
      notes,
    };
    if (editing) update(editing.id, patch);
    else add(patch);
    onClose();
  }

  async function handleDelete() {
    if (!editing) return;
    const ok = await confirmDialog({
      title: "Remove this booking?",
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Booking removed" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Booking" : "Add Booking"} onClose={onClose}>
      <div className="field">
        <label className="field__label" htmlFor="accom-occasion">Occasion</label>
        <select id="accom-occasion" className="select" value={occasion} onChange={(e) => setOccasion(e.target.value as Occasion | "")}>
          <option value="">General / Wedding</option>
          {OCCASIONS.map((o) => (
            <option key={o} value={o}>{OCCASION_LABEL[o]}</option>
          ))}
        </select>
      </div>

      <GuestPicker guests={guests} label="Or pick from your guests" onPick={(g) => setGuestName(g.name)} />
      <div className="field">
        <label className="field__label" htmlFor="accom-guest">Guest name</label>
        <input id="accom-guest" className="input" autoFocus value={guestName} onChange={(e) => setGuestName(e.target.value)} />
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="accom-name">Accommodation name</label>
          <input id="accom-name" className="input" value={accommodationName} onChange={(e) => setAccommodationName(e.target.value)} placeholder="e.g. Riverside Hotel" />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="accom-room">Room number</label>
          <input id="accom-room" className="input" value={roomNumber} onChange={(e) => setRoomNumber(e.target.value)} />
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="accom-checkin-date">Check-in date</label>
          <input id="accom-checkin-date" className="input" type="date" value={checkInDate} onChange={(e) => setCheckInDate(e.target.value)} />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="accom-checkin-time">Check-in time</label>
          <input id="accom-checkin-time" className="input" type="time" value={checkInTime} onChange={(e) => setCheckInTime(e.target.value)} />
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="accom-checkout-date">Check-out date</label>
          <input id="accom-checkout-date" className="input" type="date" value={checkOutDate} onChange={(e) => setCheckOutDate(e.target.value)} />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="accom-checkout-time">Check-out time</label>
          <input id="accom-checkout-time" className="input" type="time" value={checkOutTime} onChange={(e) => setCheckOutTime(e.target.value)} />
        </div>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="accom-notes">Notes</label>
        <textarea id="accom-notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      <button className={`btn btn--primary${editing ? " btn--stack" : ""}`} onClick={save} disabled={!canSave}>
        {editing ? "Save Changes" : "Add Booking"}
      </button>
      {editing && (
        <button className="btn btn--danger" onClick={handleDelete}>Remove Booking</button>
      )}
    </BottomSheet>
  );
}
