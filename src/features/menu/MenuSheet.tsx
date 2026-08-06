// Add/edit sheet for a single Food & Drinks (Menu) item.
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { Checkbox } from "../../components/Checkbox";
import { IconStar } from "../../components/icons";
import { useMenu } from "../../stores/useMenu";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { MENU_COURSES, type MenuCourse, type MenuItem } from "../../lib/types";

interface Props {
  open: boolean;
  itemId: string | null;
  defaultOccasion: MenuItem["occasion"];
  onClose: () => void;
}

const RATINGS = [0, 1, 2, 3, 4, 5];

const COURSE_LABEL: Record<MenuCourse, string> = {
  Appetizer: "Appetizer",
  MainCourse: "Main Course",
  Dessert: "Dessert",
  Beverage: "Beverage",
};

export function MenuSheet({ open, itemId, defaultOccasion, onClose }: Props) {
  const { items, add, update, remove } = useMenu();
  const { show } = useToast();

  const editing = useMemo(() => (itemId ? items.find((i) => i.id === itemId) ?? null : null), [itemId, items]);

  const [occasion, setOccasion] = useState<MenuItem["occasion"]>(defaultOccasion);
  const [course, setCourse] = useState<MenuCourse>("MainCourse");
  const [item, setItem] = useState("");
  const [tastingRating, setTastingRating] = useState(0);
  const [amount, setAmount] = useState("");
  const [qty, setQty] = useState("1");
  const [final, setFinal] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setOccasion(editing.occasion);
      setCourse(editing.course);
      setItem(editing.item);
      setTastingRating(editing.tastingRating);
      setAmount(editing.amount || editing.amount === 0 ? String(editing.amount) : "");
      setQty(String(editing.qty ?? 1));
      setFinal(editing.final);
    } else {
      setOccasion(defaultOccasion);
      setCourse("MainCourse");
      setItem("");
      setTastingRating(0);
      setAmount("");
      setQty("1");
      setFinal(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, itemId, defaultOccasion]);

  const canSave = item.trim() !== "";

  function save() {
    if (!canSave) return;
    const patch = {
      occasion,
      course,
      item: item.trim(),
      tastingRating,
      amount: Number(amount) || 0,
      qty: Number(qty) || 0,
      final,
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
    show({ message: "Menu item removed" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Menu Item" : "Add Menu Item"} onClose={onClose}>
      <div className="field">
        <label className="field__label" htmlFor="menu-occasion">Occasion</label>
        <select
          id="menu-occasion"
          className="select"
          value={occasion}
          onChange={(e) => setOccasion(e.target.value as MenuItem["occasion"])}
        >
          <option value="Reception">Reception</option>
          <option value="Rehearsal">Rehearsal</option>
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="menu-course">Course</label>
        <select
          id="menu-course"
          className="select"
          value={course}
          onChange={(e) => setCourse(e.target.value as MenuCourse)}
        >
          {MENU_COURSES.map((c) => (
            <option key={c} value={c}>{COURSE_LABEL[c]}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="menu-item">Item</label>
        <input
          id="menu-item"
          className="input"
          autoFocus
          value={item}
          onChange={(e) => setItem(e.target.value)}
          placeholder="e.g. Herb roasted chicken"
        />
      </div>

      <div className="field">
        <label className="field__label">Tasting rating</label>
        <div className="segmented" role="radiogroup" aria-label="Tasting rating out of 5">
          {RATINGS.map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={tastingRating === r}
              className={`segmented__seg${tastingRating === r ? " segmented__seg--on" : ""}`}
              onClick={() => setTastingRating(r)}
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

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="menu-amount">Cost per unit</label>
          <input
            id="menu-amount"
            className="input"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={amount}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="menu-qty">Quantity</label>
          <input
            id="menu-qty"
            className="input"
            type="number"
            inputMode="numeric"
            min={0}
            step="1"
            value={qty}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setQty(e.target.value)}
          />
        </div>
      </div>

      <div className="field">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Checkbox checked={final} onChange={() => setFinal((v) => !v)} label="Mark as part of the final menu" />
          <label className="field__label" style={{ margin: 0, cursor: "pointer" }} onClick={() => setFinal((v) => !v)}>
            Made the final menu
          </label>
        </div>
        <p className="muted fs-13" style={{ marginTop: 6, marginBottom: 0 }}>
          {final
            ? "Checked: this item's cost counts toward Final Menu Cost and your Budget's Total Spent."
            : "Unchecked: this item still shows under All Items as a candidate, but its cost isn't counted as spent yet."}
        </p>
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
