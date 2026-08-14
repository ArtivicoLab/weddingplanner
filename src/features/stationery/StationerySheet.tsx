// Add/edit sheet for a single StationeryItem. category is free text (no
// Setup list for this one, per CLAUDE.md guidance).
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { useStationery } from "../../stores/useStationery";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { useSettings } from "../../stores/useSettings";
import { money } from "../../lib/ui";
import { DESIGN_STATUSES, PRINT_STATUSES, type DesignStatus, type PrintStatus } from "../../lib/types";

const DESIGN_STATUS_LABEL: Record<DesignStatus, string> = {
  NotStarted: "Not Started",
  InProgress: "In Progress",
  Completed: "Completed",
};
const PRINT_STATUS_LABEL: Record<PrintStatus, string> = {
  NotNeeded: "Not Needed",
  NotOrdered: "Not Ordered",
  Ordered: "Ordered",
  Printed: "Printed",
};

interface Props {
  open: boolean;
  itemId: string | null;
  onClose: () => void;
}

export function StationerySheet({ open, itemId, onClose }: Props) {
  const { items, add, update, remove } = useStationery();
  const { show } = useToast();
  const { currency } = useSettings();

  const editing = useMemo(() => (itemId ? items.find((i) => i.id === itemId) ?? null : null), [itemId, items]);

  const [category, setCategory] = useState("");
  const [itemName, setItemName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [designStatus, setDesignStatus] = useState<DesignStatus>("NotStarted");
  const [printStatus, setPrintStatus] = useState<PrintStatus>("NotOrdered");
  const [vendorSource, setVendorSource] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [designCost, setDesignCost] = useState("");
  const [printCostPerUnit, setPrintCostPerUnit] = useState("");
  const [notes, setNotes] = useState("");
  const [amountPaid, setAmountPaid] = useState("");

  const lineTotal = (Number(designCost) || 0) + (Number(printCostPerUnit) || 0) * (Number(quantity) || 0);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setCategory(editing.category);
      setItemName(editing.itemName);
      setQuantity(String(editing.quantity || 0));
      setDesignStatus(editing.designStatus);
      setPrintStatus(editing.printStatus);
      setVendorSource(editing.vendorSource);
      setDueDate(editing.dueDate);
      setDesignCost(editing.designCost || editing.designCost === 0 ? String(editing.designCost) : "");
      setPrintCostPerUnit(editing.printCostPerUnit || editing.printCostPerUnit === 0 ? String(editing.printCostPerUnit) : "");
      setNotes(editing.notes);
      setAmountPaid(editing.amountPaid || editing.amountPaid === 0 ? String(editing.amountPaid) : "");
    } else {
      setCategory("");
      setItemName("");
      setQuantity("1");
      setDesignStatus("NotStarted");
      setPrintStatus("NotOrdered");
      setVendorSource("");
      setDueDate("");
      setDesignCost("");
      setPrintCostPerUnit("");
      setNotes("");
      setAmountPaid("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, itemId]);

  const canSave = itemName.trim() !== "";

  function save() {
    if (!canSave) return;
    const patch = {
      category: category.trim(),
      itemName: itemName.trim(),
      quantity: Number(quantity) || 0,
      designStatus,
      printStatus,
      vendorSource: vendorSource.trim(),
      dueDate,
      designCost: Number(designCost) || 0,
      printCostPerUnit: Number(printCostPerUnit) || 0,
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
      title: `Remove ${editing.itemName || "this item"}?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Stationery item removed" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Stationery Item" : "Add Stationery Item"} onClose={onClose}>
      <div className="field">
        <label className="field__label" htmlFor="stn-category">Category</label>
        <input id="stn-category" className="input" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. Before the Wedding" />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="stn-name">Item name</label>
        <input id="stn-name" className="input" autoFocus value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="e.g. Save the Dates" />
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="stn-qty">Quantity</label>
          <input
            id="stn-qty"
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
        <div className="field">
          <label className="field__label" htmlFor="stn-due">Due date</label>
          <input id="stn-due" type="date" className="input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </div>
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="stn-design-status">Design status</label>
          <select id="stn-design-status" className="select" value={designStatus} onChange={(e) => setDesignStatus(e.target.value as DesignStatus)}>
            {DESIGN_STATUSES.map((s) => (
              <option key={s} value={s}>{DESIGN_STATUS_LABEL[s]}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="field__label" htmlFor="stn-print-status">Print status</label>
          <select id="stn-print-status" className="select" value={printStatus} onChange={(e) => setPrintStatus(e.target.value as PrintStatus)}>
            {PRINT_STATUSES.map((s) => (
              <option key={s} value={s}>{PRINT_STATUS_LABEL[s]}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="stn-vendor">Vendor / source</label>
        <input id="stn-vendor" className="input" value={vendorSource} onChange={(e) => setVendorSource(e.target.value)} />
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="stn-design-cost">Design cost</label>
          <input
            id="stn-design-cost"
            className="input"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={designCost}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setDesignCost(e.target.value)}
          />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="stn-print-cost">Print cost / unit</label>
          <input
            id="stn-print-cost"
            className="input"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={printCostPerUnit}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setPrintCostPerUnit(e.target.value)}
          />
        </div>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="stn-paid">
          Amount paid{lineTotal > 0 ? ` (of ${money(lineTotal, currency)})` : ""}
        </label>
        <input
          id="stn-paid"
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
        <label className="field__label" htmlFor="stn-notes">Notes</label>
        <textarea id="stn-notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} />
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
