// Add/edit sheet for a single candidate Venue — every VenueOption field,
// including the ten fee fields as money inputs with a live-computed total.
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { Checkbox } from "../../components/Checkbox";
import { Segmented } from "../../components/Segmented";
import { useVenueOptions } from "../../stores/useVenueOptions";
import { useSettings } from "../../stores/useSettings";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { money, venueOptionTotal } from "../../lib/ui";
import type { IndoorOutdoor } from "../../lib/types";

interface Props {
  open: boolean;
  venueId: string | null;
  onClose: () => void;
}

const FEE_FIELDS: { key: string; label: string }[] = [
  { key: "venueFee", label: "Venue fee" },
  { key: "siteFee", label: "Site fee" },
  { key: "ceremonyFee", label: "Ceremony fee" },
  { key: "receptionFee", label: "Reception fee" },
  { key: "setupFee", label: "Setup fee" },
  { key: "cleanupFee", label: "Cleanup fee" },
  { key: "serviceCharge", label: "Service charge" },
  { key: "foodAndDrinks", label: "Food & drinks" },
  { key: "alcohol", label: "Alcohol" },
  { key: "cakeCuttingFee", label: "Cake cutting fee" },
];

type FeeState = Record<string, string>;

const BLANK_FEES: FeeState = Object.fromEntries(FEE_FIELDS.map((f) => [f.key, ""]));

export function VenueOptionSheet({ open, venueId, onClose }: Props) {
  const { items: venues, add, update, remove } = useVenueOptions();
  const { currency } = useSettings();
  const { show } = useToast();

  const editing = useMemo(() => (venueId ? venues.find((v) => v.id === venueId) ?? null : null), [venueId, venues]);

  const [name, setName] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [website, setWebsite] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [capacity, setCapacity] = useState("");
  const [indoorOutdoor, setIndoorOutdoor] = useState<IndoorOutdoor>("Indoor");
  const [exclusiveUse, setExclusiveUse] = useState(false);
  const [fees, setFees] = useState<FeeState>(BLANK_FEES);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setName(editing.name);
      setPhotoUrl(editing.photoUrl);
      setWebsite(editing.website);
      setPhone(editing.phone);
      setEmail(editing.email);
      setAddress(editing.address);
      setCapacity(editing.capacity || editing.capacity === 0 ? String(editing.capacity) : "");
      setIndoorOutdoor(editing.indoorOutdoor);
      setExclusiveUse(editing.exclusiveUse);
      setFees({
        venueFee: String(editing.venueFee || ""),
        siteFee: String(editing.siteFee || ""),
        ceremonyFee: String(editing.ceremonyFee || ""),
        receptionFee: String(editing.receptionFee || ""),
        setupFee: String(editing.setupFee || ""),
        cleanupFee: String(editing.cleanupFee || ""),
        serviceCharge: String(editing.serviceCharge || ""),
        foodAndDrinks: String(editing.foodAndDrinks || ""),
        alcohol: String(editing.alcohol || ""),
        cakeCuttingFee: String(editing.cakeCuttingFee || ""),
      });
      setNotes(editing.notes);
    } else {
      setName("");
      setPhotoUrl("");
      setWebsite("");
      setPhone("");
      setEmail("");
      setAddress("");
      setCapacity("");
      setIndoorOutdoor("Indoor");
      setExclusiveUse(false);
      setFees(BLANK_FEES);
      setNotes("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, venueId]);

  const canSave = name.trim() !== "";
  const feeValues = {
    venueFee: Number(fees.venueFee) || 0,
    siteFee: Number(fees.siteFee) || 0,
    ceremonyFee: Number(fees.ceremonyFee) || 0,
    receptionFee: Number(fees.receptionFee) || 0,
    setupFee: Number(fees.setupFee) || 0,
    cleanupFee: Number(fees.cleanupFee) || 0,
    serviceCharge: Number(fees.serviceCharge) || 0,
    foodAndDrinks: Number(fees.foodAndDrinks) || 0,
    alcohol: Number(fees.alcohol) || 0,
    cakeCuttingFee: Number(fees.cakeCuttingFee) || 0,
  };
  const liveTotal = venueOptionTotal(feeValues);

  function save() {
    if (!canSave) return;
    const patch = {
      name: name.trim(),
      photoUrl: photoUrl.trim(),
      website: website.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      capacity: Number(capacity) || 0,
      indoorOutdoor,
      exclusiveUse,
      ...feeValues,
      notes,
    };
    if (editing) update(editing.id, patch);
    else add(patch);
    onClose();
  }

  async function handleDelete() {
    if (!editing) return;
    const ok = await confirmDialog({
      title: `Remove ${editing.name || "this venue"}?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Venue removed" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Venue" : "Add Venue"} onClose={onClose}>
      <div className="field">
        <label className="field__label" htmlFor="venue-name">Name</label>
        <input id="venue-name" className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Venue name" />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="venue-photo">Photo URL</label>
        <input id="venue-photo" className="input" type="url" value={photoUrl} onChange={(e) => setPhotoUrl(e.target.value)} placeholder="https://…" />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="venue-address">Address</label>
        <input id="venue-address" className="input" value={address} onChange={(e) => setAddress(e.target.value)} />
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="venue-phone">Phone</label>
          <input id="venue-phone" className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="venue-email">Email</label>
          <input id="venue-email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="venue-website">Website</label>
        <input id="venue-website" className="input" type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://…" />
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="venue-capacity">Capacity</label>
          <input
            id="venue-capacity"
            className="input"
            type="number"
            min={0}
            value={capacity}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setCapacity(e.target.value)}
          />
        </div>
        <div className="field">
          <label className="field__label">Indoor / Outdoor</label>
          <Segmented
            options={[
              { value: "Indoor", label: "Indoor" },
              { value: "Outdoor", label: "Outdoor" },
              { value: "Both", label: "Both" },
            ]}
            value={indoorOutdoor}
            onChange={(v) => setIndoorOutdoor(v as IndoorOutdoor)}
          />
        </div>
      </div>

      <div className="field" style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <Checkbox checked={exclusiveUse} onChange={() => setExclusiveUse((v) => !v)} label="Exclusive use" />
        <label className="field__label" style={{ margin: 0, cursor: "pointer" }} onClick={() => setExclusiveUse((v) => !v)}>
          Exclusive use of the venue
        </label>
      </div>

      <div className="section-title">Fees</div>
      {FEE_FIELDS.map((f) => (
        <div className="field" key={f.key} style={{ marginBottom: 10 }}>
          <label className="field__label" htmlFor={`venue-fee-${f.key}`}>{f.label}</label>
          <input
            id={`venue-fee-${f.key}`}
            className="input"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={fees[f.key]}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setFees((prev) => ({ ...prev, [f.key]: e.target.value }))}
          />
        </div>
      ))}

      <div className="card" style={{ background: "var(--surface-2)", boxShadow: "none", marginBottom: "var(--sp-4)" }}>
        <div className="spread">
          <span className="muted fs-13">Estimated total</span>
          <span style={{ fontWeight: 800, fontFamily: "var(--font-display)" }}>{money(liveTotal, currency)}</span>
        </div>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="venue-notes">Notes</label>
        <textarea id="venue-notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      <button className={`btn btn--primary${editing ? " btn--stack" : ""}`} onClick={save} disabled={!canSave}>
        {editing ? "Save Changes" : "Add Venue"}
      </button>
      {editing && (
        <button className="btn btn--danger" onClick={handleDelete}>Remove Venue</button>
      )}
    </BottomSheet>
  );
}
