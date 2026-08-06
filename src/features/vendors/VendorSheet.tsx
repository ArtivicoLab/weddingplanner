// Add/edit sheet for a single Vendor.
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { IconStar } from "../../components/icons";
import { useVendors } from "../../stores/useVendors";
import { useSettings } from "../../stores/useSettings";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { VENDOR_STATUSES, type VendorStatus } from "../../lib/types";
import { VENDOR_STATUS_LABEL } from "../../lib/ui";

interface Props {
  open: boolean;
  vendorId: string | null;
  onClose: () => void;
}

const RATINGS = [0, 1, 2, 3, 4, 5];

export function VendorSheet({ open, vendorId, onClose }: Props) {
  const { items: vendors, add, update, remove } = useVendors();
  const { vendorCategories } = useSettings();
  const { show } = useToast();

  const editing = useMemo(() => (vendorId ? vendors.find((v) => v.id === vendorId) ?? null : null), [vendorId, vendors]);

  const [category, setCategory] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [packageNotes, setPackageNotes] = useState("");
  const [cost, setCost] = useState("");
  const [totalPaid, setTotalPaid] = useState("");
  const [status, setStatus] = useState<VendorStatus>("Researching");
  const [rating, setRating] = useState(0);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setCategory(editing.category);
      setName(editing.name);
      setPhone(editing.phone);
      setEmail(editing.email);
      setWebsite(editing.website);
      setPackageNotes(editing.packageNotes);
      setCost(editing.cost || editing.cost === 0 ? String(editing.cost) : "");
      setTotalPaid(editing.totalPaid || editing.totalPaid === 0 ? String(editing.totalPaid) : "");
      setStatus(editing.status);
      setRating(editing.rating);
      setNotes(editing.notes);
    } else {
      setCategory(vendorCategories[0] ?? "");
      setName("");
      setPhone("");
      setEmail("");
      setWebsite("");
      setPackageNotes("");
      setCost("");
      setTotalPaid("");
      setStatus("Researching");
      setRating(0);
      setNotes("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, vendorId]);

  const canSave = name.trim() !== "";

  function save() {
    if (!canSave) return;
    const patch = {
      category,
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      website: website.trim(),
      packageNotes,
      cost: Number(cost) || 0,
      totalPaid: Number(totalPaid) || 0,
      status,
      rating,
      notes,
    };
    if (editing) update(editing.id, patch);
    else add(patch);
    onClose();
  }

  async function handleDelete() {
    if (!editing) return;
    const ok = await confirmDialog({
      title: `Remove ${editing.name || "this vendor"}?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Vendor removed" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Vendor" : "Add Vendor"} onClose={onClose}>
      <div className="field">
        <label className="field__label" htmlFor="vendor-category">Category</label>
        <select id="vendor-category" className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Uncategorized</option>
          {vendorCategories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="vendor-name">Name</label>
        <input id="vendor-name" className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Business or contact name" />
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="vendor-phone">Phone</label>
          <input id="vendor-phone" className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="vendor-email">Email</label>
          <input id="vendor-email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="vendor-website">Website</label>
        <input id="vendor-website" className="input" type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://…" />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="vendor-package">Package notes</label>
        <textarea id="vendor-package" className="textarea" value={packageNotes} onChange={(e) => setPackageNotes(e.target.value)} placeholder="What's included, package tier, etc." />
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="vendor-cost">Cost</label>
          <input
            id="vendor-cost"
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
          <label className="field__label" htmlFor="vendor-total-paid">Total paid</label>
          <input
            id="vendor-total-paid"
            className="input"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={totalPaid}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setTotalPaid(e.target.value)}
          />
        </div>
      </div>

      {(Number(cost) || 0) > 0 && Number(totalPaid) !== Number(cost) && (
        <button
          type="button"
          className="btn btn--ghost btn--auto"
          style={{ marginTop: -8, marginBottom: 14 }}
          onClick={() => setTotalPaid(cost)}
        >
          Mark as paid in full
        </button>
      )}

      <div className="field">
        <label className="field__label" htmlFor="vendor-status">Status</label>
        <select id="vendor-status" className="select" value={status} onChange={(e) => setStatus(e.target.value as VendorStatus)}>
          {VENDOR_STATUSES.map((s) => (
            <option key={s} value={s}>{VENDOR_STATUS_LABEL[s]}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label">Rating</label>
        <div className="segmented" role="radiogroup" aria-label="Rating out of 5">
          {RATINGS.map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={rating === r}
              className={`segmented__seg${rating === r ? " segmented__seg--on" : ""}`}
              onClick={() => setRating(r)}
            >
              {r === 0 ? "—" : (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>
                  <IconStar size={12} /> {r}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="vendor-notes">Notes</label>
        <textarea id="vendor-notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      <button className={`btn btn--primary${editing ? " btn--stack" : ""}`} onClick={save} disabled={!canSave}>
        {editing ? "Save Changes" : "Add Vendor"}
      </button>
      {editing && (
        <button className="btn btn--danger" onClick={handleDelete}>Remove Vendor</button>
      )}
    </BottomSheet>
  );
}
