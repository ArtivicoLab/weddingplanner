// Add/edit sheet for a single Gifts & Thank You (GiftReceived) entry.
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { Checkbox } from "../../components/Checkbox";
import { GuestPicker } from "../../components/GuestPicker";
import { useGiftsReceived } from "../../stores/useGiftsReceived";
import { useGuests } from "../../stores/useGuests";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { todayISO } from "../../lib/dates";

interface Props {
  open: boolean;
  giftId: string | null;
  onClose: () => void;
}

export function GiftsReceivedSheet({ open, giftId, onClose }: Props) {
  const { items, add, update, remove } = useGiftsReceived();
  const { items: guests } = useGuests();
  const { show } = useToast();

  const editing = useMemo(() => (giftId ? items.find((g) => g.id === giftId) ?? null : null), [giftId, items]);

  const [guestName, setGuestName] = useState("");
  const [giftDescription, setGiftDescription] = useState("");
  const [dateReceived, setDateReceived] = useState(todayISO());
  const [thankYouSent, setThankYouSent] = useState(false);
  const [thankYouSentDate, setThankYouSentDate] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setGuestName(editing.guestName);
      setGiftDescription(editing.giftDescription);
      setDateReceived(editing.dateReceived || todayISO());
      setThankYouSent(editing.thankYouSent);
      setThankYouSentDate(editing.thankYouSentDate);
      setNotes(editing.notes);
    } else {
      setGuestName("");
      setGiftDescription("");
      setDateReceived(todayISO());
      setThankYouSent(false);
      setThankYouSentDate("");
      setNotes("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, giftId]);

  const canSave = guestName.trim() !== "" || giftDescription.trim() !== "";

  function toggleThankYouSent() {
    setThankYouSent((v) => {
      const next = !v;
      if (next && !thankYouSentDate) setThankYouSentDate(todayISO());
      return next;
    });
  }

  function save() {
    if (!canSave) return;
    const patch = {
      guestName: guestName.trim(),
      giftDescription: giftDescription.trim(),
      dateReceived: dateReceived || todayISO(),
      thankYouSent,
      thankYouSentDate: thankYouSent ? thankYouSentDate || todayISO() : "",
      notes,
    };
    if (editing) update(editing.id, patch);
    else add(patch);
    onClose();
  }

  async function handleDelete() {
    if (!editing) return;
    const ok = await confirmDialog({
      title: `Remove ${editing.guestName || "this gift"}?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Gift removed" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Gift" : "Add Gift"} onClose={onClose}>
      <GuestPicker guests={guests} label="Or pick from your guests" onPick={(g) => setGuestName(g.name)} />
      <div className="field">
        <label className="field__label" htmlFor="gift-guest">Guest name</label>
        <input
          id="gift-guest"
          className="input"
          autoFocus
          value={guestName}
          onChange={(e) => setGuestName(e.target.value)}
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="gift-desc">Gift</label>
        <input
          id="gift-desc"
          className="input"
          value={giftDescription}
          onChange={(e) => setGiftDescription(e.target.value)}
          placeholder="e.g. Set of crystal wine glasses"
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="gift-date">Date received</label>
        <input
          id="gift-date"
          type="date"
          className="input"
          value={dateReceived}
          onChange={(e) => setDateReceived(e.target.value)}
        />
      </div>

      <div className="field" style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <Checkbox checked={thankYouSent} onChange={toggleThankYouSent} label="Mark thank-you as sent" />
        <label className="field__label" style={{ margin: 0, cursor: "pointer" }} onClick={toggleThankYouSent}>
          Thank-you sent
        </label>
      </div>

      {thankYouSent && (
        <div className="field">
          <label className="field__label" htmlFor="gift-ty-date">Thank-you sent date</label>
          <input
            id="gift-ty-date"
            type="date"
            className="input"
            value={thankYouSentDate}
            onChange={(e) => setThankYouSentDate(e.target.value)}
          />
        </div>
      )}

      <div className="field">
        <label className="field__label" htmlFor="gift-notes">Notes</label>
        <textarea id="gift-notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      <button className={`btn btn--primary${editing ? " btn--stack" : ""}`} onClick={save} disabled={!canSave}>
        {editing ? "Save Changes" : "Add Gift"}
      </button>
      {editing && (
        <button className="btn btn--danger" onClick={handleDelete}>Remove Gift</button>
      )}
    </BottomSheet>
  );
}
