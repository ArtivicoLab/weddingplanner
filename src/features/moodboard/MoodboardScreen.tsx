// Moodboard: an image grid of inspiration pictures, sorted by sortOrder. No
// upload pipeline (static, no-backend app) — every image is an external URL
// the couple pasted in themselves. Follows the same list + BottomSheet CRUD
// pattern as VendorsScreen/VendorSheet, but rendered as a grid instead of rows.
import { useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { PageTourButton } from "../../components/PageTourButton";
import { IconMoodboard, IconPlus } from "../../components/icons";
import { useMoodboard } from "../../stores/useMoodboard";
import { onActivateKey } from "../../lib/a11y";
import type { MoodboardImage } from "../../lib/types";
import { MoodboardSheet } from "./MoodboardSheet";

export function MoodboardScreen() {
  const { items } = useMoodboard();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const sorted = useMemo(
    () => [...items].sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt)),
    [items]
  );

  function openAdd() {
    setEditId(null);
    setSheetOpen(true);
  }
  function openEdit(id: string) {
    setEditId(id);
    setSheetOpen(true);
  }

  return (
    <div>
      <div className="spread" style={{ alignItems: "flex-start", gap: 12, marginBottom: "var(--sp-4)" }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>Moodboard</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Inspiration images for the look and feel of the day.</p>
        </div>
        <PageTourButton />
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<IconMoodboard size={28} />}
          title="No images yet"
          sub="Paste a link to an image — this app can't host image uploads directly."
        >
          <button className="btn btn--primary btn--auto" onClick={openAdd}>
            <IconPlus size={16} /> Add your first image
          </button>
        </EmptyState>
      ) : (
        <>
          <div style={{ display: "flex", gap: 12, marginBottom: "var(--sp-4)", flexWrap: "wrap" }}>
            <button className="btn btn--primary btn--auto" data-tour="moodboard-add" onClick={openAdd}>
              <IconPlus size={16} /> Add Image
            </button>
          </div>

          <div
            data-tour="moodboard-grid"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
              gap: 12,
            }}
          >
            {sorted.map((img) => (
              <MoodboardCell key={img.id} image={img} onOpen={() => openEdit(img.id)} />
            ))}
          </div>
        </>
      )}

      <MoodboardSheet open={sheetOpen} imageId={editId} onClose={() => setSheetOpen(false)} />
    </div>
  );
}

function MoodboardCell({ image, onOpen }: { image: MoodboardImage; onOpen: () => void }) {
  return (
    <div
      className="card"
      role="button"
      tabIndex={0}
      style={{ padding: 8, cursor: "pointer" }}
      onClick={onOpen}
      onKeyDown={onActivateKey(onOpen)}
    >
      <div
        style={{
          width: "100%",
          aspectRatio: "1 / 1",
          borderRadius: "var(--r-input)",
          overflow: "hidden",
          background: "var(--surface-2)",
          marginBottom: 8,
        }}
      >
        {image.imageUrl ? (
          <img
            src={image.imageUrl}
            alt={image.caption || "Moodboard inspiration"}
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
        ) : (
          <div style={{ width: "100%", height: "100%", display: "grid", placeItems: "center" }}>
            <IconMoodboard size={22} style={{ color: "var(--muted)" }} />
          </div>
        )}
      </div>
      <div className="fs-13" style={{ fontWeight: 600 }}>{image.caption || "Untitled"}</div>
    </div>
  );
}
