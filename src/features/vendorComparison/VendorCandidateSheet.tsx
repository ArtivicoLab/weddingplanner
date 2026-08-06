// Add/edit sheet for a single Vendor Comparison candidate.
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { IconStar } from "../../components/icons";
import { useVendorCandidates } from "../../stores/useVendorCandidates";
import { useSettings } from "../../stores/useSettings";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";

interface Props {
  open: boolean;
  candidateId: string | null;
  onClose: () => void;
}

const RATINGS = [0, 1, 2, 3, 4, 5];

export function VendorCandidateSheet({ open, candidateId, onClose }: Props) {
  const { items: candidates, add, update, remove } = useVendorCandidates();
  const { vendorCategories } = useSettings();
  const { show } = useToast();

  const editing = useMemo(
    () => (candidateId ? candidates.find((c) => c.id === candidateId) ?? null : null),
    [candidateId, candidates]
  );

  const [category, setCategory] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [cost, setCost] = useState("");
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
      setCost(editing.cost || editing.cost === 0 ? String(editing.cost) : "");
      setRating(editing.rating);
      setNotes(editing.notes);
    } else {
      // Empty, not vendorCategories[0] — this field is free text (see
      // VendorCandidate.category's own doc comment), and defaulting it to a
      // real value made it indistinguishable from a locked/prefilled label
      // instead of a field you're meant to fill in, same as every other
      // field on this form. Doubly wrong here specifically: the first entry
      // in the shared category list is "Venue", and this screen's whole
      // premise (see its own empty-state copy) is "everything OTHER than
      // venue" — venues get their own richer comparison screen.
      setCategory("");
      setName("");
      setPhone("");
      setEmail("");
      setWebsite("");
      setCost("");
      setRating(0);
      setNotes("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, candidateId]);

  const canSave = name.trim() !== "";

  function save() {
    if (!canSave) return;
    const patch = {
      category,
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      website: website.trim(),
      cost: Number(cost) || 0,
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
      title: `Remove ${editing.name || "this candidate"}?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Candidate removed" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Candidate" : "Add Candidate"} onClose={onClose}>
      <div className="field">
        <label className="field__label" htmlFor="candidate-category">Category</label>
        <input
          id="candidate-category"
          className="input"
          list="candidate-category-suggestions"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="e.g. Wedding Dress, Cake, Entertainment"
        />
        <datalist id="candidate-category-suggestions">
          {vendorCategories.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="candidate-name">Name</label>
        <input id="candidate-name" className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="candidate-phone">Phone</label>
          <input id="candidate-phone" className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="candidate-email">Email</label>
          <input id="candidate-email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="candidate-website">Website</label>
        <input id="candidate-website" className="input" type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://…" />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="candidate-cost">Cost</label>
        <input
          id="candidate-cost"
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
        <label className="field__label" htmlFor="candidate-notes">Notes</label>
        <textarea id="candidate-notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      <button className={`btn btn--primary${editing ? " btn--stack" : ""}`} onClick={save} disabled={!canSave}>
        {editing ? "Save Changes" : "Add Candidate"}
      </button>
      {editing && (
        <button className="btn btn--danger" onClick={handleDelete}>Remove Candidate</button>
      )}
    </BottomSheet>
  );
}
