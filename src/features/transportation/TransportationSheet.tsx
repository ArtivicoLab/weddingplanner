// Add/edit sheet for a single TransportBooking.
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { useTransportation } from "../../stores/useTransportation";
import { useSettings } from "../../stores/useSettings";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { money } from "../../lib/ui";

interface Props {
  open: boolean;
  bookingId: string | null;
  onClose: () => void;
}

export function TransportationSheet({ open, bookingId, onClose }: Props) {
  const { items, add, update, remove } = useTransportation();
  const { currency } = useSettings();
  const { show } = useToast();

  const editing = useMemo(() => (bookingId ? items.find((i) => i.id === bookingId) ?? null : null), [bookingId, items]);

  const [transportFor, setTransportFor] = useState("");
  const [vendorName, setVendorName] = useState("");
  const [vendorContact, setVendorContact] = useState("");
  const [pickupLocation, setPickupLocation] = useState("");
  const [dropoffLocation, setDropoffLocation] = useState("");
  const [pickupDate, setPickupDate] = useState("");
  const [pickupTime, setPickupTime] = useState("");
  const [cost, setCost] = useState("0");
  const [amountPaid, setAmountPaid] = useState("0");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setTransportFor(editing.transportFor);
      setVendorName(editing.vendorName);
      setVendorContact(editing.vendorContact);
      setPickupLocation(editing.pickupLocation);
      setDropoffLocation(editing.dropoffLocation);
      setPickupDate(editing.pickupDate);
      setPickupTime(editing.pickupTime);
      setCost(editing.cost || editing.cost === 0 ? String(editing.cost) : "0");
      setAmountPaid(editing.amountPaid || editing.amountPaid === 0 ? String(editing.amountPaid) : "0");
      setNotes(editing.notes);
    } else {
      setTransportFor("");
      setVendorName("");
      setVendorContact("");
      setPickupLocation("");
      setDropoffLocation("");
      setPickupDate("");
      setPickupTime("");
      setCost("0");
      setAmountPaid("0");
      setNotes("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, bookingId]);

  const canSave = transportFor.trim() !== "";
  const costNum = Number(cost) || 0;

  function save() {
    if (!canSave) return;
    const patch = {
      transportFor: transportFor.trim(),
      vendorName: vendorName.trim(),
      vendorContact: vendorContact.trim(),
      pickupLocation: pickupLocation.trim(),
      dropoffLocation: dropoffLocation.trim(),
      pickupDate,
      pickupTime,
      cost: costNum,
      amountPaid: Number(amountPaid) || 0,
      notes,
    };
    if (editing) update(editing.id, patch);
    else add(patch);
    onClose();
  }

  async function handleDelete() {
    if (!editing) return;
    const ok = await confirmDialog({
      title: "Remove this booking?",
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Booking removed" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Booking" : "Add Booking"} onClose={onClose}>
      <div className="field">
        <label className="field__label" htmlFor="transport-for">Transport for</label>
        <input
          id="transport-for"
          className="input"
          autoFocus
          value={transportFor}
          onChange={(e) => setTransportFor(e.target.value)}
          placeholder="e.g. Bride & Groom, Guests"
        />
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="transport-vendor">Vendor name</label>
          <input id="transport-vendor" className="input" value={vendorName} onChange={(e) => setVendorName(e.target.value)} />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="transport-contact">Vendor contact</label>
          <input id="transport-contact" className="input" value={vendorContact} onChange={(e) => setVendorContact(e.target.value)} />
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="transport-pickup">Pickup location</label>
          <input id="transport-pickup" className="input" value={pickupLocation} onChange={(e) => setPickupLocation(e.target.value)} />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="transport-dropoff">Drop-off location</label>
          <input id="transport-dropoff" className="input" value={dropoffLocation} onChange={(e) => setDropoffLocation(e.target.value)} />
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="transport-date">Pickup date</label>
          <input id="transport-date" className="input" type="date" value={pickupDate} onChange={(e) => setPickupDate(e.target.value)} />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="transport-time">Pickup time</label>
          <input id="transport-time" className="input" type="time" value={pickupTime} onChange={(e) => setPickupTime(e.target.value)} />
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="transport-cost">Cost</label>
          <input
            id="transport-cost"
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
          <label className="field__label" htmlFor="transport-paid">
            Amount paid{costNum > 0 ? ` (of ${money(costNum, currency)})` : ""}
          </label>
          <input
            id="transport-paid"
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
      </div>
      {costNum > 0 && Number(amountPaid) !== costNum && (
        <button
          type="button"
          className="btn btn--ghost btn--auto"
          style={{ marginTop: -8, marginBottom: 14 }}
          onClick={() => setAmountPaid(String(costNum))}
        >
          Mark as paid in full
        </button>
      )}

      <div className="field">
        <label className="field__label" htmlFor="transport-notes">Notes</label>
        <textarea id="transport-notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      <button className={`btn btn--primary${editing ? " btn--stack" : ""}`} onClick={save} disabled={!canSave}>
        {editing ? "Save Changes" : "Add Booking"}
      </button>
      {editing && (
        <button className="btn btn--danger" onClick={handleDelete}>Remove Booking</button>
      )}
    </BottomSheet>
  );
}
