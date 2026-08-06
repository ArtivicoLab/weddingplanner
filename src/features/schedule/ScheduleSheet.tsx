// Add/edit sheet for a single ScheduleItem. `defaultKind` mirrors GuestSheet's
// `defaultEventId` pattern — pre-selects whichever tab (Itinerary/Activities)
// was active on the screen when "Add" was clicked.
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { GuestPicker } from "../../components/GuestPicker";
import { useSchedule } from "../../stores/useSchedule";
import { useGuests } from "../../stores/useGuests";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { OCCASIONS, OCCASION_LABEL, type Occasion, type ScheduleKind } from "../../lib/types";

interface Props {
  open: boolean;
  itemId: string | null;
  defaultKind: ScheduleKind;
  onClose: () => void;
}

const KIND_LABEL: Record<ScheduleKind, string> = {
  Itinerary: "Itinerary",
  Activity: "Activity",
};

export function ScheduleSheet({ open, itemId, defaultKind, onClose }: Props) {
  const { items, add, update, remove } = useSchedule();
  const { items: guests } = useGuests();
  const { show } = useToast();

  const editing = useMemo(() => (itemId ? items.find((i) => i.id === itemId) ?? null : null), [itemId, items]);

  const [kind, setKind] = useState<ScheduleKind>("Itinerary");
  const [occasion, setOccasion] = useState<Occasion | "">("");
  const [time, setTime] = useState("");
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [personInCharge, setPersonInCharge] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setKind(editing.kind);
      setOccasion(editing.occasion);
      setTime(editing.time);
      setTitle(editing.title);
      setLocation(editing.location);
      setPersonInCharge(editing.personInCharge);
      setNotes(editing.notes);
    } else {
      setKind(defaultKind);
      setOccasion("");
      setTime("");
      setTitle("");
      setLocation("");
      setPersonInCharge("");
      setNotes("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, itemId, defaultKind]);

  const canSave = title.trim() !== "";

  function save() {
    if (!canSave) return;
    const patch = {
      kind,
      occasion,
      time,
      title: title.trim(),
      location: location.trim(),
      personInCharge: personInCharge.trim(),
      notes,
    };
    if (editing) update(editing.id, patch);
    else add(patch);
    onClose();
  }

  async function handleDelete() {
    if (!editing) return;
    const ok = await confirmDialog({
      title: `Remove ${editing.title || "this item"}?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Item removed" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Item" : "Add Item"} onClose={onClose}>
      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="schedule-kind">Type</label>
          <select id="schedule-kind" className="select" value={kind} onChange={(e) => setKind(e.target.value as ScheduleKind)}>
            <option value="Itinerary">{KIND_LABEL.Itinerary}</option>
            <option value="Activity">{KIND_LABEL.Activity}</option>
          </select>
        </div>
        <div className="field">
          <label className="field__label" htmlFor="schedule-occasion">Occasion</label>
          <select id="schedule-occasion" className="select" value={occasion} onChange={(e) => setOccasion(e.target.value as Occasion | "")}>
            <option value="">General</option>
            {OCCASIONS.map((o) => (
              <option key={o} value={o}>{OCCASION_LABEL[o]}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="schedule-time">Time</label>
        <input id="schedule-time" className="input" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="schedule-title">Title</label>
        <input
          id="schedule-title"
          className="input"
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={kind === "Itinerary" ? "e.g. Ceremony begins" : "e.g. Lawn games"}
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="schedule-location">Location</label>
        <input id="schedule-location" className="input" value={location} onChange={(e) => setLocation(e.target.value)} />
      </div>

      <GuestPicker guests={guests} label="Or pick from your guests" onPick={(g) => setPersonInCharge(g.name)} />
      <div className="field">
        <label className="field__label" htmlFor="schedule-person">Person in charge</label>
        <input
          id="schedule-person"
          className="input"
          value={personInCharge}
          onChange={(e) => setPersonInCharge(e.target.value)}
          placeholder="e.g. Maid of Honor, Caterer"
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="schedule-notes">Notes</label>
        <textarea id="schedule-notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      <button className={`btn btn--primary${editing ? " btn--stack" : ""}`} onClick={save} disabled={!canSave}>
        {editing ? "Save Changes" : "Add Item"}
      </button>
      {editing && (
        <button className="btn btn--danger" onClick={handleDelete}>Remove Item</button>
      )}
    </BottomSheet>
  );
}
