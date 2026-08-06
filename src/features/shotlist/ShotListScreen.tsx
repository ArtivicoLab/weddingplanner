// Photo & Video Shot List: every shot to capture, grouped by category,
// checkbox-style rows (toggle `captured`), priority shown as a colored dot.
import { useEffect, useMemo, useState } from "react";
import { Checkbox } from "../../components/Checkbox";
import { EmptyState } from "../../components/EmptyState";
import { PageTourButton } from "../../components/PageTourButton";
import { IconPlus, IconEdit, IconTrash } from "../../components/icons";
import { useShotList } from "../../stores/useShotList";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { onActivateKey } from "../../lib/a11y";
import { PRIORITY_COLOR, PRIORITY_LABEL } from "../../lib/ui";
import type { ShotListItem } from "../../lib/types";
import { ShotListSheet } from "./ShotListSheet";

export function ShotListScreen() {
  const { items, update, remove } = useShotList();
  const { show } = useToast();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!lightboxUrl) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxUrl(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [lightboxUrl]);

  async function handleRemove(item: ShotListItem) {
    const ok = await confirmDialog({
      title: `Remove ${item.shotDescription || "this shot"}?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(item.id);
    show({ message: "Shot removed" });
  }

  const capturedCount = useMemo(() => items.filter((i) => i.captured).length, [items]);

  const grouped = useMemo(() => {
    const m = new Map<string, ShotListItem[]>();
    for (const i of items) {
      const key = i.category || "Uncategorized";
      if (!m.has(key)) m.set(key, []);
      m.get(key)!.push(i);
    }
    return Array.from(m.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [items]);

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
          <h1 className="page-title" style={{ marginBottom: 4 }}>Shot List</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Every shot to capture, for photo and video.</p>
        </div>
        <PageTourButton />
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<img src="/decor/sticker-camera.webp" alt="" width={36} style={{ objectFit: "contain" }} />}
          title="No shots yet"
          sub="Add your first must-have shot to start building the list."
        >
          <button className="btn btn--primary btn--auto" onClick={openAdd}>
            <IconPlus size={16} /> Add Shot
          </button>
        </EmptyState>
      ) : (
        <>
          <div className="stat-row" data-tour="shotlist-stats" style={{ marginBottom: "var(--sp-4)" }}>
            <div className="card stat">
              <div className="k">Captured</div>
              <div className="v">{capturedCount} / {items.length}</div>
            </div>
          </div>

          <div style={{ marginBottom: "var(--sp-4)" }}>
            <button className="btn btn--primary btn--auto" data-tour="shotlist-add" onClick={openAdd}>
              <IconPlus size={16} /> Add Shot
            </button>
          </div>

          <div data-tour="shotlist-list">
          {grouped.map(([category, list]) => (
            <section key={category} className="taskgroup">
              <div className="taskgroup__head">
                <h2>{category}</h2>
                <span className="taskgroup__count">{list.filter((i) => i.captured).length}/{list.length}</span>
              </div>
              <div className="taskgroup__card">
                {list.map((i) => (
                  <div key={i.id} className="task">
                    <Checkbox
                      checked={i.captured}
                      onChange={() => update(i.id, { captured: !i.captured })}
                      label={i.captured ? `Mark ${i.shotDescription || "shot"} as not captured` : `Mark ${i.shotDescription || "shot"} as captured`}
                    />
                    {i.photoUrl && (
                      <button
                        className="icon-btn"
                        style={{ width: 34, height: 34, padding: 0, borderRadius: 8, flex: "none" }}
                        aria-label={`View reference photo for ${i.shotDescription || "this shot"} larger`}
                        title="View larger"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLightboxUrl(i.photoUrl);
                        }}
                      >
                        <img
                          src={i.photoUrl}
                          alt=""
                          style={{ width: "100%", height: "100%", borderRadius: 8, objectFit: "cover", display: "block" }}
                        />
                      </button>
                    )}
                    <span
                      className="task__body"
                      role="button"
                      tabIndex={0}
                      style={{ cursor: "pointer" }}
                      onClick={() => (i.photoUrl ? setLightboxUrl(i.photoUrl) : openEdit(i.id))}
                      onKeyDown={onActivateKey(() => (i.photoUrl ? setLightboxUrl(i.photoUrl) : openEdit(i.id)))}
                    >
                      <span className="task__title" style={i.captured ? { textDecoration: "line-through", opacity: 0.6 } : undefined}>
                        {i.shotDescription || "Untitled shot"}
                      </span>
                      <span className="task__meta">
                        <span className="dotchip">
                          <span className="dotchip__dot" style={{ background: PRIORITY_COLOR[i.priority] }} />
                          {PRIORITY_LABEL[i.priority]}
                        </span>
                      </span>
                    </span>
                    <button
                      className="icon-btn"
                      aria-label={`Edit ${i.shotDescription || "this shot"}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        openEdit(i.id);
                      }}
                    >
                      <IconEdit size={15} />
                    </button>
                    <button
                      className="icon-btn"
                      aria-label={`Remove ${i.shotDescription || "this shot"}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleRemove(i);
                      }}
                    >
                      <IconTrash size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          ))}
          </div>
        </>
      )}

      <ShotListSheet open={sheetOpen} itemId={editId} onClose={() => setSheetOpen(false)} />

      {lightboxUrl && (
        <div
          className="imglightbox"
          role="button"
          tabIndex={0}
          aria-label="Close larger photo view"
          onClick={() => setLightboxUrl(null)}
          onKeyDown={onActivateKey(() => setLightboxUrl(null))}
        >
          <img src={lightboxUrl} alt="" />
        </div>
      )}
    </div>
  );
}
