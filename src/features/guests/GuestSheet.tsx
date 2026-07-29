// Add/edit sheet for a single Guest. No Event select anymore (single
// wedding) — instead carries RSVP, meal preference, guest tag, child flag,
// save-the-date/invitation-sent flags, contact info, and which occasions
// they're invited to. Seat assignment itself stays out of this sheet
// (handled on Guests' Assign-seat flow / Seating).
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { Checkbox } from "../../components/Checkbox";
import { useGuests } from "../../stores/useGuests";
import { useSettings } from "../../stores/useSettings";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { OCCASIONS, OCCASION_LABEL, type Occasion, type RsvpStatus } from "../../lib/types";
import { RSVP_LABEL } from "../../lib/ui";

interface Props {
  open: boolean;
  guestId: string | null;
  onClose: () => void;
}

const RSVP_OPTIONS: RsvpStatus[] = ["Pending", "Yes", "No"];

export function GuestSheet({ open, guestId, onClose }: Props) {
  const { items: guests, add, update, remove } = useGuests();
  const { mealOptions, guestTags } = useSettings();
  const { show } = useToast();

  const editing = useMemo(
    () => (guestId ? guests.find((g) => g.id === guestId) ?? null : null),
    [guestId, guests]
  );

  const [name, setName] = useState("");
  const [rsvp, setRsvp] = useState<RsvpStatus>("Pending");
  const [mealPreference, setMealPreference] = useState("");
  const [guestTag, setGuestTag] = useState("");
  const [isChild, setIsChild] = useState(false);
  const [saveTheDateSent, setSaveTheDateSent] = useState(false);
  const [invitationSent, setInvitationSent] = useState(false);
  const [invitedTo, setInvitedTo] = useState<Occasion[]>([]);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [arrivalTime, setArrivalTime] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setName(editing.name);
      setRsvp(editing.rsvp);
      setMealPreference(editing.mealPreference);
      setGuestTag(editing.guestTag);
      setIsChild(editing.isChild);
      setSaveTheDateSent(editing.saveTheDateSent);
      setInvitationSent(editing.invitationSent);
      setInvitedTo(editing.invitedTo);
      setPhone(editing.phone);
      setEmail(editing.email);
      setAddress(editing.address);
      setArrivalTime(editing.arrivalTime);
      setNotes(editing.notes);
    } else {
      setName("");
      setRsvp("Pending");
      setMealPreference("");
      setGuestTag("");
      setIsChild(false);
      setSaveTheDateSent(false);
      setInvitationSent(false);
      setInvitedTo([]);
      setPhone("");
      setEmail("");
      setAddress("");
      setArrivalTime("");
      setNotes("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, guestId]);

  const canSave = name.trim() !== "";

  function toggleInvited(o: Occasion) {
    setInvitedTo((prev) => (prev.includes(o) ? prev.filter((x) => x !== o) : [...prev, o]));
  }

  function save() {
    if (!canSave) return;
    const patch = {
      name: name.trim(),
      rsvp,
      mealPreference,
      guestTag,
      isChild,
      saveTheDateSent,
      invitationSent,
      invitedTo,
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      arrivalTime,
      notes: notes.trim(),
    };
    if (editing) update(editing.id, patch);
    else add(patch);
    onClose();
  }

  async function handleDelete() {
    if (!editing) return;
    const ok = await confirmDialog({
      title: `Remove ${editing.name || "this guest"}?`,
      message: "This removes them from the guest list and any seat they hold. This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Guest removed" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Guest" : "Add Guest"} onClose={onClose}>
      <div className="field">
        <label className="field__label" htmlFor="guest-sheet-name">Name</label>
        <input
          id="guest-sheet-name"
          className="input"
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Guest name"
        />
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="guest-sheet-rsvp">RSVP</label>
          <select id="guest-sheet-rsvp" className="select" value={rsvp} onChange={(e) => setRsvp(e.target.value as RsvpStatus)}>
            {RSVP_OPTIONS.map((r) => (
              <option key={r} value={r}>{RSVP_LABEL[r]}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="field__label" htmlFor="guest-sheet-tag">Guest tag</label>
          <select id="guest-sheet-tag" className="select" value={guestTag} onChange={(e) => setGuestTag(e.target.value)}>
            <option value="">None</option>
            {guestTags.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="guest-sheet-meal">Meal preference</label>
        <select id="guest-sheet-meal" className="select" value={mealPreference} onChange={(e) => setMealPreference(e.target.value)}>
          <option value="">Not set</option>
          {mealOptions.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>

      <div className="field" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <label className="field__label" style={{ marginBottom: 0 }}>Invited to</label>
        <div className="chip-row">
          {OCCASIONS.map((o) => (
            <button
              key={o}
              type="button"
              className={`chip${invitedTo.includes(o) ? " chip--on" : ""}`}
              aria-pressed={invitedTo.includes(o)}
              onClick={() => toggleInvited(o)}
            >
              {OCCASION_LABEL[o]}
            </button>
          ))}
        </div>
      </div>

      <div className="field" style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <Checkbox checked={isChild} onChange={() => setIsChild((v) => !v)} label="Mark as child" />
        <label className="field__label" style={{ margin: 0, cursor: "pointer" }} onClick={() => setIsChild((v) => !v)}>
          Child
        </label>
      </div>

      <div className="field-row" style={{ marginBottom: "var(--sp-4)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Checkbox checked={saveTheDateSent} onChange={() => setSaveTheDateSent((v) => !v)} label="Save the date sent" />
          <label className="field__label" style={{ margin: 0, cursor: "pointer" }} onClick={() => setSaveTheDateSent((v) => !v)}>
            Save-the-date sent
          </label>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Checkbox checked={invitationSent} onChange={() => setInvitationSent((v) => !v)} label="Invitation sent" />
          <label className="field__label" style={{ margin: 0, cursor: "pointer" }} onClick={() => setInvitationSent((v) => !v)}>
            Invitation sent
          </label>
        </div>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="guest-sheet-arrival">Arrival time</label>
        <input
          id="guest-sheet-arrival"
          type="time"
          className="input"
          value={arrivalTime}
          onChange={(e) => setArrivalTime(e.target.value)}
        />
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="guest-sheet-phone">Phone</label>
          <input id="guest-sheet-phone" className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="guest-sheet-email">Email</label>
          <input id="guest-sheet-email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="guest-sheet-address">Address</label>
        <input id="guest-sheet-address" className="input" value={address} onChange={(e) => setAddress(e.target.value)} />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="guest-sheet-notes">Notes</label>
        <input
          id="guest-sheet-notes"
          className="input"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Dietary restrictions, +1, etc."
        />
      </div>

      <button className={`btn btn--primary${editing ? " btn--stack" : ""}`} onClick={save} disabled={!canSave}>
        {editing ? "Save Changes" : "Add Guest"}
      </button>
      {editing && (
        <button className="btn btn--danger" onClick={handleDelete}>Remove Guest</button>
      )}
    </BottomSheet>
  );
}
