// Add/edit sheet for a single AttireItem.
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { GuestPicker } from "../../components/GuestPicker";
import { ImageUrlField } from "../../components/ImageUrlField";
import { useAttire } from "../../stores/useAttire";
import { useGuests } from "../../stores/useGuests";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { ATTIRE_CATEGORIES, OCCASIONS, OCCASION_LABEL, type AttireCategory, type Occasion } from "../../lib/types";

interface Props {
  open: boolean;
  itemId: string | null;
  onClose: () => void;
}

export function AttireSheet({ open, itemId, onClose }: Props) {
  const { items, add, update, remove } = useAttire();
  const { items: guests } = useGuests();
  const { show } = useToast();

  const editing = useMemo(() => (itemId ? items.find((i) => i.id === itemId) ?? null : null), [itemId, items]);

  const [occasion, setOccasion] = useState<Occasion | "">("");
  const [forPersonOrRole, setForPersonOrRole] = useState("");
  const [category, setCategory] = useState<AttireCategory>("Attire");
  const [photoUrl, setPhotoUrl] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setOccasion(editing.occasion);
      setForPersonOrRole(editing.forPersonOrRole);
      setCategory(editing.category);
      setPhotoUrl(editing.photoUrl);
      setNotes(editing.notes);
    } else {
      setOccasion("");
      setForPersonOrRole("");
      setCategory("Attire");
      setPhotoUrl("");
      setNotes("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, itemId]);

  const canSave = forPersonOrRole.trim() !== "";

  function save() {
    if (!canSave) return;
    const patch = {
      occasion,
      forPersonOrRole: forPersonOrRole.trim(),
      category,
      photoUrl: photoUrl.trim(),
      notes,
    };
    if (editing) update(editing.id, patch);
    else add(patch);
    onClose();
  }

  async function handleDelete() {
    if (!editing) return;
    const ok = await confirmDialog({
      title: "Remove this item?",
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Item removed" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Item" : "Add Item"} onClose={onClose}>
      <div className="field">
        <label className="field__label" htmlFor="attire-occasion">Occasion</label>
        <select id="attire-occasion" className="select" value={occasion} onChange={(e) => setOccasion(e.target.value as Occasion | "")}>
          <option value="">General</option>
          {OCCASIONS.map((o) => (
            <option key={o} value={o}>{OCCASION_LABEL[o]}</option>
          ))}
        </select>
      </div>

      <GuestPicker guests={guests} label="Or pick from your guests" onPick={(g) => setForPersonOrRole(g.name)} />
      <div className="field">
        <label className="field__label" htmlFor="attire-person">For</label>
        <input
          id="attire-person"
          className="input"
          autoFocus
          value={forPersonOrRole}
          onChange={(e) => setForPersonOrRole(e.target.value)}
          placeholder="A name or a role, e.g. Maid of Honor"
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="attire-category">Category</label>
        <select id="attire-category" className="select" value={category} onChange={(e) => setCategory(e.target.value as AttireCategory)}>
          {ATTIRE_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <ImageUrlField id="attire-photo" label="Photo URL" value={photoUrl} onChange={setPhotoUrl} />

      <div className="field">
        <label className="field__label" htmlFor="attire-notes">Notes</label>
        <textarea id="attire-notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} />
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
