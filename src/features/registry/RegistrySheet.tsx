// Add/edit sheet for a single RegistryItem.
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { useRegistry } from "../../stores/useRegistry";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { REGISTRY_STATUSES, type RegistryStatus } from "../../lib/types";

function statusLabel(s: string): string {
  return s.replace(/([a-z])([A-Z])/g, "$1 $2");
}

interface Props {
  open: boolean;
  itemId: string | null;
  onClose: () => void;
}

export function RegistrySheet({ open, itemId, onClose }: Props) {
  const { items, add, update, remove } = useRegistry();
  const { show } = useToast();

  const editing = useMemo(() => (itemId ? items.find((i) => i.id === itemId) ?? null : null), [itemId, items]);

  const [item, setItem] = useState("");
  const [store, setStore] = useState("");
  const [price, setPrice] = useState("");
  const [purchasedBy, setPurchasedBy] = useState("");
  const [status, setStatus] = useState<RegistryStatus>("Wanted");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setItem(editing.item);
      setStore(editing.store);
      setPrice(editing.price || editing.price === 0 ? String(editing.price) : "");
      setPurchasedBy(editing.purchasedBy);
      setStatus(editing.status);
      setNotes(editing.notes);
    } else {
      setItem("");
      setStore("");
      setPrice("");
      setPurchasedBy("");
      setStatus("Wanted");
      setNotes("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, itemId]);

  const canSave = item.trim() !== "";

  function save() {
    if (!canSave) return;
    const patch = {
      item: item.trim(),
      store: store.trim(),
      price: Number(price) || 0,
      purchasedBy: purchasedBy.trim(),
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
      title: `Remove ${editing.item || "this item"}?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Registry item removed" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Registry Item" : "Add Registry Item"} onClose={onClose}>
      <div className="field">
        <label className="field__label" htmlFor="reg-item">Item</label>
        <input id="reg-item" className="input" autoFocus value={item} onChange={(e) => setItem(e.target.value)} placeholder="What is it?" />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="reg-store">Store / link</label>
        <input id="reg-store" className="input" value={store} onChange={(e) => setStore(e.target.value)} placeholder="Store name or a link to it" />
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="reg-price">Price</label>
          <input
            id="reg-price"
            className="input"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={price}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setPrice(e.target.value)}
          />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="reg-purchased-by">Purchased by</label>
          <input id="reg-purchased-by" className="input" value={purchasedBy} onChange={(e) => setPurchasedBy(e.target.value)} placeholder="Guest name" />
        </div>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="reg-status">Status</label>
        <select id="reg-status" className="select" value={status} onChange={(e) => setStatus(e.target.value as RegistryStatus)}>
          {REGISTRY_STATUSES.map((s) => (
            <option key={s} value={s}>{statusLabel(s)}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="reg-notes">Notes</label>
        <textarea id="reg-notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} />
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
