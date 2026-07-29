// Add/edit sheet for a single PartyGift. weddingPartyMemberId is required —
// canSave needs both an item name and a non-empty member selection.
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { usePartyGifts } from "../../stores/usePartyGifts";
import { useWeddingParty } from "../../stores/useWeddingParty";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { PARTY_GIFT_STATUSES, type PartyGiftStatus } from "../../lib/types";

interface Props {
  open: boolean;
  giftId: string | null;
  onClose: () => void;
}

export function PartyGiftsSheet({ open, giftId, onClose }: Props) {
  const { items, add, update, remove } = usePartyGifts();
  const { items: members } = useWeddingParty();
  const { show } = useToast();

  const editing = useMemo(() => (giftId ? items.find((g) => g.id === giftId) ?? null : null), [giftId, items]);

  const [weddingPartyMemberId, setWeddingPartyMemberId] = useState("");
  const [item, setItem] = useState("");
  const [cost, setCost] = useState("");
  const [status, setStatus] = useState<PartyGiftStatus>("Idea");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setWeddingPartyMemberId(editing.weddingPartyMemberId);
      setItem(editing.item);
      setCost(editing.cost || editing.cost === 0 ? String(editing.cost) : "");
      setStatus(editing.status);
      setNotes(editing.notes);
    } else {
      setWeddingPartyMemberId(members[0]?.id ?? "");
      setItem("");
      setCost("");
      setStatus("Idea");
      setNotes("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, giftId]);

  const canSave = item.trim() !== "" && weddingPartyMemberId !== "";

  function save() {
    if (!canSave) return;
    const patch = {
      weddingPartyMemberId,
      item: item.trim(),
      cost: Number(cost) || 0,
      status,
      notes,
    };
    if (editing) update(editing.id, patch);
    else add(patch);
    onClose();
  }

  async function handleDelete() {
    if (!editing) return;
    const ok = await confirmDialog({
      title: `Remove ${editing.item || "this gift"}?`,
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
      <div className="field">
        <label className="field__label" htmlFor="pg-member">Wedding party member</label>
        <select
          id="pg-member"
          className="select"
          value={weddingPartyMemberId}
          onChange={(e) => setWeddingPartyMemberId(e.target.value)}
        >
          <option value="" disabled>Select a member…</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>{m.name || "Unnamed"}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="pg-item">Item</label>
        <input id="pg-item" className="input" autoFocus value={item} onChange={(e) => setItem(e.target.value)} placeholder="What's the gift?" />
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="pg-cost">Cost</label>
          <input
            id="pg-cost"
            className="input"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={cost}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setCost(e.target.value)}
          />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="pg-status">Status</label>
          <select id="pg-status" className="select" value={status} onChange={(e) => setStatus(e.target.value as PartyGiftStatus)}>
            {PARTY_GIFT_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="pg-notes">Notes</label>
        <textarea id="pg-notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} />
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
