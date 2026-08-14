// Add/edit sheet for a single DecorItem. buyOrRent/status option lists are
// hardcoded inline (not Settings-list-backed) per CLAUDE.md's build brief.
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { ImageUrlField } from "../../components/ImageUrlField";
import { useDecor } from "../../stores/useDecor";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { DECOR_STATUSES, type BuyOrRent, type DecorStatus } from "../../lib/types";
import { money } from "../../lib/ui";
import { useSettings } from "../../stores/useSettings";

interface Props {
  open: boolean;
  itemId: string | null;
  onClose: () => void;
}

const BUY_OR_RENT: BuyOrRent[] = ["Buy", "Rent", "Borrow"];

const STATUS_LABEL: Record<DecorStatus, string> = {
  ToBeDecided: "To Be Decided",
  Confirmed: "Confirmed",
  Cancelled: "Cancelled",
};

export function DecorSheet({ open, itemId, onClose }: Props) {
  const { items, add, update, remove } = useDecor();
  const { show } = useToast();
  const { currency } = useSettings();

  const editing = useMemo(() => (itemId ? items.find((i) => i.id === itemId) ?? null : null), [itemId, items]);

  const [item, setItem] = useState("");
  const [location, setLocation] = useState("");
  const [vendor, setVendor] = useState("");
  const [costPerUnit, setCostPerUnit] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [buyOrRent, setBuyOrRent] = useState<BuyOrRent>("Buy");
  const [status, setStatus] = useState<DecorStatus>("ToBeDecided");
  const [photoUrl, setPhotoUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [amountPaid, setAmountPaid] = useState("");

  const lineTotal = (Number(costPerUnit) || 0) * (Number(quantity) || 0);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setItem(editing.item);
      setLocation(editing.location);
      setVendor(editing.vendor);
      setCostPerUnit(editing.costPerUnit || editing.costPerUnit === 0 ? String(editing.costPerUnit) : "");
      setQuantity(String(editing.quantity ?? 1));
      setBuyOrRent(editing.buyOrRent);
      setStatus(editing.status);
      setPhotoUrl(editing.photoUrl);
      setNotes(editing.notes);
      setAmountPaid(editing.amountPaid || editing.amountPaid === 0 ? String(editing.amountPaid) : "");
    } else {
      setItem("");
      setLocation("");
      setVendor("");
      setCostPerUnit("");
      setQuantity("1");
      setBuyOrRent("Buy");
      setStatus("ToBeDecided");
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
      location: location.trim(),
      vendor: vendor.trim(),
      costPerUnit: Number(costPerUnit) || 0,
      quantity: Number(quantity) || 0,
      buyOrRent,
      status,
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
      title: `Remove ${editing.item || "this item"}?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Decor item removed" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Decor Item" : "Add Decor Item"} onClose={onClose}>
      <div className="field">
        <label className="field__label" htmlFor="decor-item">Item</label>
        <input id="decor-item" className="input" autoFocus value={item} onChange={(e) => setItem(e.target.value)} placeholder="e.g. Table centerpieces" />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="decor-location">Location</label>
        <input id="decor-location" className="input" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Reception Venue" />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="decor-vendor">Vendor</label>
        <input id="decor-vendor" className="input" value={vendor} onChange={(e) => setVendor(e.target.value)} />
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="decor-cost">Cost per unit</label>
          <input
            id="decor-cost"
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
          <label className="field__label" htmlFor="decor-qty">Quantity</label>
          <input
            id="decor-qty"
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
        <label className="field__label" htmlFor="decor-paid">
          Amount paid{lineTotal > 0 ? ` (of ${money(lineTotal, currency)})` : ""}
        </label>
        <input
          id="decor-paid"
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

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="decor-buyrent">Buy or rent</label>
          <select id="decor-buyrent" className="select" value={buyOrRent} onChange={(e) => setBuyOrRent(e.target.value as BuyOrRent)}>
            {BUY_OR_RENT.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="field__label" htmlFor="decor-status">Status</label>
          <select id="decor-status" className="select" value={status} onChange={(e) => setStatus(e.target.value as DecorStatus)}>
            {DECOR_STATUSES.map((s) => (
              <option key={s} value={s}>{STATUS_LABEL[s]}</option>
            ))}
          </select>
        </div>
      </div>

      <ImageUrlField id="decor-photo" label="Photo URL" value={photoUrl} onChange={setPhotoUrl} />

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
        <label className="field__label" htmlFor="decor-notes">Notes</label>
        <textarea id="decor-notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      <button className={`btn btn--primary${editing ? " btn--stack" : ""}`} onClick={save} disabled={!canSave}>
        {editing ? "Save Changes" : "Add Decor Item"}
      </button>
      {editing && (
        <button className="btn btn--danger" onClick={handleDelete}>Remove Decor Item</button>
      )}
    </BottomSheet>
  );
}
