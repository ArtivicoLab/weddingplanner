// Add/edit sheet for a single Photo & Video Shot List item.
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { Checkbox } from "../../components/Checkbox";
import { useShotList } from "../../stores/useShotList";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { PRIORITIES, type Priority } from "../../lib/types";
import { PRIORITY_LABEL } from "../../lib/ui";

interface Props {
  open: boolean;
  itemId: string | null;
  onClose: () => void;
}

export function ShotListSheet({ open, itemId, onClose }: Props) {
  const { items, add, update, remove } = useShotList();
  const { show } = useToast();

  const editing = useMemo(() => (itemId ? items.find((i) => i.id === itemId) ?? null : null), [itemId, items]);

  const [shotDescription, setShotDescription] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState<Priority>("Medium");
  const [captured, setCaptured] = useState(false);
  const [photoUrl, setPhotoUrl] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setShotDescription(editing.shotDescription);
      setCategory(editing.category);
      setPriority(editing.priority);
      setCaptured(editing.captured);
      setPhotoUrl(editing.photoUrl);
    } else {
      setShotDescription("");
      setCategory("");
      setPriority("Medium");
      setCaptured(false);
      setPhotoUrl("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, itemId]);

  const canSave = shotDescription.trim() !== "";

  function save() {
    if (!canSave) return;
    const patch = {
      shotDescription: shotDescription.trim(),
      category: category.trim(),
      priority,
      captured,
      photoUrl: photoUrl.trim(),
    };
    if (editing) update(editing.id, patch);
    else add(patch);
    onClose();
  }

  async function handleDelete() {
    if (!editing) return;
    const ok = await confirmDialog({
      title: "Remove this shot?",
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Shot removed" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Shot" : "Add Shot"} onClose={onClose}>
      <div className="field">
        <label className="field__label" htmlFor="shot-desc">Shot</label>
        <input
          id="shot-desc"
          className="input"
          autoFocus
          value={shotDescription}
          onChange={(e) => setShotDescription(e.target.value)}
          placeholder="e.g. First look, cake cutting"
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="shot-category">Category</label>
        <input
          id="shot-category"
          className="input"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="e.g. Getting Ready, Ceremony, Reception"
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="shot-priority">Priority</label>
        <select
          id="shot-priority"
          className="select"
          value={priority}
          onChange={(e) => setPriority(e.target.value as Priority)}
        >
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="shot-photo">Inspiration photo (link)</label>
        <input
          id="shot-photo"
          className="input"
          type="url"
          value={photoUrl}
          onChange={(e) => setPhotoUrl(e.target.value)}
          placeholder="https://…"
        />
      </div>

      <div className="field" style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <Checkbox checked={captured} onChange={() => setCaptured((v) => !v)} label="Mark as captured" />
        <label className="field__label" style={{ margin: 0, cursor: "pointer" }} onClick={() => setCaptured((v) => !v)}>
          Captured
        </label>
      </div>

      <button className={`btn btn--primary${editing ? " btn--stack" : ""}`} onClick={save} disabled={!canSave}>
        {editing ? "Save Changes" : "Add Shot"}
      </button>
      {editing && (
        <button className="btn btn--danger" onClick={handleDelete}>Remove Shot</button>
      )}
    </BottomSheet>
  );
}
