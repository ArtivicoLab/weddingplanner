// Add/edit sheet for a single Expense line. No Event select anymore (single
// wedding) — an Occasion select takes its place, same pattern as TaskSheet.
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { useExpenses } from "../../stores/useExpenses";
import { useSettings } from "../../stores/useSettings";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { todayISO } from "../../lib/dates";
import { OCCASIONS, OCCASION_LABEL, type Occasion } from "../../lib/types";

interface Props {
  open: boolean;
  expenseId: string | null;
  initialOccasion?: Occasion | "";
  onClose: () => void;
}

export function ExpenseSheet({ open, expenseId, initialOccasion, onClose }: Props) {
  const { items: expenses, add, update, remove } = useExpenses();
  const { expenseCategories } = useSettings();
  const { show } = useToast();

  const editing = useMemo(
    () => (expenseId ? expenses.find((e) => e.id === expenseId) ?? null : null),
    [expenseId, expenses]
  );

  const [date, setDate] = useState(todayISO());
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [occasion, setOccasion] = useState<Occasion | "">("");
  const [details, setDetails] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setDate(editing.date || todayISO());
      setAmount(editing.amount || editing.amount === 0 ? String(editing.amount) : "");
      setCategory(editing.category || "");
      setOccasion(editing.occasion || "");
      setDetails(editing.details || "");
    } else {
      setDate(todayISO());
      setAmount("");
      setCategory("");
      setOccasion(initialOccasion ?? "");
      setDetails("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, expenseId, initialOccasion]);

  const amountValid = amount.trim() !== "" && !Number.isNaN(Number(amount)) && Number(amount) >= 0;
  const canSave = amountValid;

  function save() {
    if (!canSave) return;
    const patch = {
      date: date || todayISO(),
      amount: Number(amount) || 0,
      category,
      occasion,
      details: details.trim(),
    };
    if (editing) {
      update(editing.id, patch);
    } else {
      add(patch);
    }
    onClose();
  }

  async function handleDelete() {
    if (!editing) return;
    const ok = await confirmDialog({
      title: "Delete expense?",
      message: `Delete this expense${editing.details ? ` ("${editing.details}")` : ""}? This can't be undone.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Expense deleted" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Expense" : "Add Expense"} onClose={onClose}>
      <div className="field">
        <label className="field__label" htmlFor="expense-category">Category</label>
        <select
          id="expense-category"
          className="select"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">Uncategorized</option>
          {expenseCategories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="expense-occasion">Occasion</label>
        <select
          id="expense-occasion"
          className="select"
          value={occasion}
          onChange={(e) => setOccasion(e.target.value as Occasion | "")}
        >
          <option value="">General</option>
          {OCCASIONS.map((o) => (
            <option key={o} value={o}>{OCCASION_LABEL[o]}</option>
          ))}
        </select>
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="expense-date">Date</label>
          <input
            id="expense-date"
            className="input"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="expense-amount">Amount</label>
          <input
            id="expense-amount"
            className="input"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            placeholder="0.00"
            value={amount}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="expense-details">Details</label>
        <input
          id="expense-details"
          className="input"
          type="text"
          placeholder="e.g. Catering deposit"
          value={details}
          onChange={(e) => setDetails(e.target.value)}
        />
      </div>

      <button
        className={`btn btn--primary${editing ? " btn--stack" : ""}`}
        onClick={save}
        disabled={!canSave}
      >
        {editing ? "Save Changes" : "Add Expense"}
      </button>
      {editing && (
        <button className="btn btn--danger" onClick={handleDelete}>Delete Expense</button>
      )}
    </BottomSheet>
  );
}
