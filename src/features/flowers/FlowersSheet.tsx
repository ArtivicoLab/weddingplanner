// Add/edit sheet for a single FlowerArrangement. Uses the same DecorStatus
// union as Decor (ToBeDecided/Confirmed/Cancelled).
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { ImageUrlField } from "../../components/ImageUrlField";
import { useFlowers } from "../../stores/useFlowers";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { useSettings } from "../../stores/useSettings";
import { money } from "../../lib/ui";
import { DECOR_STATUSES, type DecorStatus } from "../../lib/types";

interface Props {
  open: boolean;
  itemId: string | null;
  onClose: () => void;
}

const STATUS_LABEL: Record<DecorStatus, string> = {
  ToBeDecided: "To Be Decided",
  Confirmed: "Confirmed",
  Cancelled: "Cancelled",
};

export function FlowersSheet({ open, itemId, onClose }: Props) {
  const { items, add, update, remove } = useFlowers();
  const { show } = useToast();
  const { currency } = useSettings();

  const editing = useMemo(() => (itemId ? items.find((i) => i.id === itemId) ?? null : null), [itemId, items]);

  const [item, setItem] = useState("");
  const [florist, setFlorist] = useState("");
  const [costPerUnit, setCostPerUnit] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [status, setStatus] = useState<DecorStatus>("ToBeDecided");
  const [flowersNeeded, setFlowersNeeded] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [amountPaid, setAmountPaid] = useState("");

  const lineTotal = (Number(costPerUnit) || 0) * (Number(quantity) || 0);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setItem(editing.item);
      setFlorist(editing.florist);
      setCostPerUnit(editing.costPerUnit || editing.costPerUnit === 0 ? String(editing.costPerUnit) : "");
      setQuantity(String(editing.quantity ?? 1));
      setStatus(editing.status);
      setFlowersNeeded(editing.flowersNeeded);
      setPhotoUrl(editing.photoUrl);
      setNotes(editing.notes);
      setAmountPaid(editing.amountPaid || editing.amountPaid === 0 ? String(editing.amountPaid) : "");
    } else {
      setItem("");
      setFlorist("");
      setCostPerUnit("");
      setQuantity("1");
      setStatus("ToBeDecided");
      setFlowersNeeded("");
      setPhotoUrl("");
      setNotes("");
      setAmountPaid("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, itemId]);

  const canSave = item.trim() !== "";

  function save() {
    if (!canSave) return;
    const patch = {
      item: item.trim(),
      florist: florist.trim(),
      costPerUnit: Number(costPerUnit) || 0,
      quantity: Number(quantity) || 0,
      status,
      flowersNeeded: flowersNeeded.trim(),
      photoUrl: photoUrl.trim(),
      notes,
      amountPaid: Number(amountPaid) || 0,
    };
    if (editing) update(editing.id, patch);
    else add(patch);
    onClose();
  }

  async function handleDelete() {
    if (!editing) return;
    const ok = await confirmDialog({
      title: `Remove ${editing.item || "this arrangement"}?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Arrangement removed" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Arrangement" : "Add Arrangement"} onClose={onClose}>
      <div className="field">
        <label className="field__label" htmlFor="flower-item">Item</label>
        <input id="flower-item" className="input" autoFocus value={item} onChange={(e) => setItem(e.target.value)} placeholder="e.g. Bridal bouquet" />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="flower-florist">Florist</label>
        <input id="flower-florist" className="input" value={florist} onChange={(e) => setFlorist(e.target.value)} />
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="flower-cost">Cost per unit</label>
          <input
            id="flower-cost"
            className="input"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={costPerUnit}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setCostPerUnit(e.target.value)}
          />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="flower-qty">Quantity</label>
          <input
            id="flower-qty"
            className="input"
            type="number"
            inputMode="numeric"
            min={0}
            step="1"
            value={quantity}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </div>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="flower-paid">
          Amount paid{lineTotal > 0 ? ` (of ${money(lineTotal, currency)})` : ""}
        </label>
        <input
          id="flower-paid"
          className="input"
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          value={amountPaid}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setAmountPaid(e.target.value)}
        />
      </div>
      {lineTotal > 0 && Number(amountPaid) !== lineTotal && (
        <button
          type="button"
          className="btn btn--ghost btn--auto"
          style={{ marginTop: -8, marginBottom: 14 }}
          onClick={() => setAmountPaid(String(lineTotal))}
        >
          Mark as paid in full
        </button>
      )}

      <div className="field">
        <label className="field__label" htmlFor="flower-status">Status</label>
        <select id="flower-status" className="select" value={status} onChange={(e) => setStatus(e.target.value as DecorStatus)}>
          {DECOR_STATUSES.map((s) => (
            <option key={s} value={s}>{STATUS_LABEL[s]}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="flower-needed">Flowers needed</label>
        <input id="flower-needed" className="input" value={flowersNeeded} onChange={(e) => setFlowersNeeded(e.target.value)} placeholder="e.g. Roses, Peonies" />
      </div>

      <ImageUrlField id="flower-photo" label="Photo URL" value={photoUrl} onChange={setPhotoUrl} />

      {photoUrl.trim() && (
        <div
          style={{
            width: "100%",
            aspectRatio: "16 / 9",
            borderRadius: "var(--r-input)",
            overflow: "hidden",
            background: "var(--surface-2)",
            marginBottom: 16,
          }}
        >
          <img src={photoUrl.trim()} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        </div>
      )}

      <div className="field">
        <label className="field__label" htmlFor="flower-notes">Notes</label>
        <textarea id="flower-notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      <button className={`btn btn--primary${editing ? " btn--stack" : ""}`} onClick={save} disabled={!canSave}>
        {editing ? "Save Changes" : "Add Arrangement"}
      </button>
      {editing && (
        <button className="btn btn--danger" onClick={handleDelete}>Remove Arrangement</button>
      )}
    </BottomSheet>
  );
}
