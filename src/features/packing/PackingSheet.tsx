// Add/edit sheet for a single Packing List item. Same pattern as
// TaskSheet/ExpenseSheet: an Occasion select ("" = General/wedding day).
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { Checkbox } from "../../components/Checkbox";
import { GuestPicker } from "../../components/GuestPicker";
import { usePacking } from "../../stores/usePacking";
import { useGuests } from "../../stores/useGuests";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { OCCASIONS, OCCASION_LABEL, type Occasion } from "../../lib/types";

interface Props {
  open: boolean;
  itemId: string | null;
  onClose: () => void;
}

export function PackingSheet({ open, itemId, onClose }: Props) {
  const { items, add, update, remove } = usePacking();
  const { items: guests } = useGuests();
  const { show } = useToast();

  const editing = useMemo(() => (itemId ? items.find((i) => i.id === itemId) ?? null : null), [itemId, items]);

  const [occasion, setOccasion] = useState<Occasion | "">("");
  const [item, setItem] = useState("");
  const [category, setCategory] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [packed, setPacked] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setOccasion(editing.occasion);
      setItem(editing.item);
      setCategory(editing.category);
      setAssignedTo(editing.assignedTo);
      setPacked(editing.packed);
    } else {
      setOccasion("");
      setItem("");
      setCategory("");
      setAssignedTo("");
      setPacked(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, itemId]);

  const canSave = item.trim() !== "";

  function save() {
    if (!canSave) return;
    const patch = {
      occasion,
      item: item.trim(),
      category: category.trim(),
      assignedTo: assignedTo.trim(),
      packed,
    };
    if (editing) update(editing.id, patch);
    else add(patch);
    onClose();
  }

  async function handleDelete() {
    if (!editing) return;
    const ok = await confirmDialog({
      title: `Remove ${editing.item || "this item"}?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Packing item removed" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Packing Item" : "Add Packing Item"} onClose={onClose}>
      <div className="field">
        <label className="field__label" htmlFor="packing-item">Item</label>
        <input
          id="packing-item"
          className="input"
          autoFocus
          value={item}
          onChange={(e) => setItem(e.target.value)}
          placeholder="e.g. Vows card, extra makeup kit"
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="packing-category">Category</label>
        <input
          id="packing-category"
          className="input"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="e.g. Bride Suite, Ceremony"
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="packing-occasion">Occasion</label>
        <select
          id="packing-occasion"
          className="select"
          value={occasion}
          onChange={(e) => setOccasion(e.target.value as Occasion | "")}
        >
          <option value="">Wedding Day</option>
          {OCCASIONS.map((o) => (
            <option key={o} value={o}>{OCCASION_LABEL[o]}</option>
          ))}
        </select>
      </div>

      <GuestPicker guests={guests} label="Or pick from your guests" onPick={(g) => setAssignedTo(g.name)} />
      <div className="field">
        <label className="field__label" htmlFor="packing-assigned">Assigned to</label>
        <input
          id="packing-assigned"
          className="input"
          value={assignedTo}
          onChange={(e) => setAssignedTo(e.target.value)}
          placeholder="Optional"
        />
      </div>

      <div className="field" style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <Checkbox checked={packed} onChange={() => setPacked((v) => !v)} label="Mark as packed" />
        <label className="field__label" style={{ margin: 0, cursor: "pointer" }} onClick={() => setPacked((v) => !v)}>
          Packed
        </label>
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
