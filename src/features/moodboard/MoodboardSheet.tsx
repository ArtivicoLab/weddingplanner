// Add/edit sheet for a single MoodboardImage. imageUrl is either a pasted
// external link or a device photo uploaded to Drive (see ImageUrlField) — a
// broken link just renders a broken-image icon on the grid, no validation/
// preview beyond a plain <img> tag.
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { ImageUrlField } from "../../components/ImageUrlField";
import { useMoodboard } from "../../stores/useMoodboard";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";

interface Props {
  open: boolean;
  imageId: string | null;
  onClose: () => void;
}

export function MoodboardSheet({ open, imageId, onClose }: Props) {
  const { items, add, update, remove } = useMoodboard();
  const { show } = useToast();

  const editing = useMemo(() => (imageId ? items.find((i) => i.id === imageId) ?? null : null), [imageId, items]);

  const [imageUrl, setImageUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [sortOrder, setSortOrder] = useState("0");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setImageUrl(editing.imageUrl);
      setCaption(editing.caption);
      setSortOrder(String(editing.sortOrder));
    } else {
      setImageUrl("");
      setCaption("");
      setSortOrder(String(items.length));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, imageId]);

  const canSave = imageUrl.trim() !== "";

  function save() {
    if (!canSave) return;
    const patch = {
      imageUrl: imageUrl.trim(),
      caption: caption.trim(),
      sortOrder: Number(sortOrder) || 0,
    };
    if (editing) update(editing.id, patch);
    else add(patch);
    onClose();
  }

  async function handleDelete() {
    if (!editing) return;
    const ok = await confirmDialog({
      title: "Remove this image?",
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Image removed" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Image" : "Add Image"} onClose={onClose}>
      <ImageUrlField id="moodboard-url" label="Image URL" value={imageUrl} onChange={setImageUrl} autoFocus />

      {imageUrl.trim() && (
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
          <img src={imageUrl.trim()} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        </div>
      )}

      <div className="field">
        <label className="field__label" htmlFor="moodboard-caption">Caption</label>
        <input id="moodboard-caption" className="input" value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="e.g. Reception centerpieces" />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="moodboard-order">Sort order</label>
        <input
          id="moodboard-order"
          className="input"
          type="number"
          inputMode="numeric"
          value={sortOrder}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setSortOrder(e.target.value)}
        />
      </div>

      <button className={`btn btn--primary${editing ? " btn--stack" : ""}`} onClick={save} disabled={!canSave}>
        {editing ? "Save Changes" : "Add Image"}
      </button>
      {editing && (
        <button className="btn btn--danger" onClick={handleDelete}>Remove Image</button>
      )}
    </BottomSheet>
  );
}
