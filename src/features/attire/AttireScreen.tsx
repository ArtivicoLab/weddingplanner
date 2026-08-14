// Attire & Makeup: every attire/beauty item, grouped by who it's for, with an
// occasion filter chip row (General + OCCASIONS, same pattern as
// BudgetScreen's occasion filter). Follows the same list-of-cards +
// BottomSheet CRUD pattern as VendorsScreen/VendorSheet.
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { EmptyState } from "../../components/EmptyState";
import { Chip, ChipRow } from "../../components/Chip";
import { FilterPanel } from "../../components/FilterPanel";
import { PageTourButton } from "../../components/PageTourButton";
import { IconChevron, IconChevronLeft, IconClose, IconEdit, IconPlus, IconTrash } from "../../components/icons";
import { useAttire } from "../../stores/useAttire";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { onActivateKey } from "../../lib/a11y";
import { OCCASIONS, OCCASION_LABEL, type AttireItem, type Occasion } from "../../lib/types";
import { AttireSheet } from "./AttireSheet";

export function AttireScreen() {
  const { items, remove } = useAttire();
  const { show } = useToast();

  const [occasionFilter, setOccasionFilter] = useState<Occasion | "" | "__all">("__all");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ itemId: string; index: number } | null>(null);
  const viewItem = viewId ? items.find((i) => i.id === viewId) ?? null : null;
  const lightboxItem = lightbox ? items.find((i) => i.id === lightbox.itemId) ?? null : null;

  useEffect(() => {
    if (!lightbox || !lightboxItem) return;
    const count = lightboxItem.photoUrls.length;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
      else if (e.key === "ArrowRight") setLightbox((lb) => (lb ? { ...lb, index: (lb.index + 1) % count } : lb));
      else if (e.key === "ArrowLeft") setLightbox((lb) => (lb ? { ...lb, index: (lb.index - 1 + count) % count } : lb));
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [lightbox, lightboxItem]);

  async function handleDelete(id: string) {
    const ok = await confirmDialog({
      title: "Remove this item?",
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(id);
    setLightbox(null);
    setViewId(null);
    show({ message: "Item removed" });
  }

  const filtered = useMemo(
    () => (occasionFilter === "__all" ? items : items.filter((a) => a.occasion === occasionFilter)),
    [items, occasionFilter]
  );

  const grouped = useMemo(() => {
    const m = new Map<string, AttireItem[]>();
    for (const a of filtered) {
      const key = a.forPersonOrRole || "Unassigned";
      if (!m.has(key)) m.set(key, []);
      m.get(key)!.push(a);
    }
    return Array.from(m.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filtered]);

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
          <h1 className="page-title" style={{ marginBottom: 4 }}>Attire &amp; Makeup</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Outfits, hair, and makeup for everyone in the wedding.</p>
        </div>
        <PageTourButton />
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<img src="/decor/sticker-attire.webp" alt="" width={36} style={{ objectFit: "contain" }} />}
          title="No attire items yet"
          sub="Add an item to start tracking outfits, hair trials, and more."
        >
          <button className="btn btn--primary btn--auto" onClick={openAdd}>
            <IconPlus size={16} /> Add your first item
          </button>
        </EmptyState>
      ) : (
        <>
          <div style={{ display: "flex", gap: 12, marginBottom: "var(--sp-4)", flexWrap: "wrap" }}>
            <button className="btn btn--primary btn--auto" data-tour="attire-add" onClick={openAdd}>
              <IconPlus size={16} /> Add Item
            </button>
          </div>

          <FilterPanel activeCount={occasionFilter !== "__all" ? 1 : 0} dataTour="attire-filters">
            <div className="field" style={{ marginBottom: 0 }}>
              <div className="field__label">Occasion</div>
              <ChipRow>
                <Chip active={occasionFilter === "__all"} onClick={() => setOccasionFilter("__all")}>All</Chip>
                <Chip active={occasionFilter === ""} onClick={() => setOccasionFilter((f) => (f === "" ? "__all" : ""))}>General</Chip>
                {OCCASIONS.map((o) => (
                  <Chip key={o} active={occasionFilter === o} onClick={() => setOccasionFilter((f) => (f === o ? "__all" : o))}>
                    {OCCASION_LABEL[o]}
                  </Chip>
                ))}
              </ChipRow>
            </div>
          </FilterPanel>

          {grouped.length === 0 ? (
            <div className="card" style={{ textAlign: "center" }}>
              <p className="muted" style={{ margin: 0 }}>No items match this filter.</p>
            </div>
          ) : (
            <div data-tour="attire-list">
              {grouped.map(([person, list]) => (
                <section key={person} className="taskgroup">
                  <div className="taskgroup__head">
                    <h2>{person}</h2>
                    <span className="taskgroup__count">{list.length}</span>
                  </div>
                  <div className="taskgroup__card">
                    {list.map((a) => (
                      <AttireRow
                        key={a.id}
                        item={a}
                        onOpen={() => setViewId(a.id)}
                        onViewPhoto={(index) => setLightbox({ itemId: a.id, index })}
                        onEdit={() => openEdit(a.id)}
                        onRemove={() => void handleDelete(a.id)}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      <AttireSheet open={sheetOpen} itemId={editId} onClose={() => setSheetOpen(false)} />

      <AttireDetailSheet
        item={viewItem}
        onClose={() => setViewId(null)}
        onViewPhoto={(itemId, index) => {
          // Only one overlay open at a time — otherwise the detail sheet and
          // the photo lightbox stack on top of each other.
          setViewId(null);
          setLightbox({ itemId, index });
        }}
      />

      {lightbox && lightboxItem && (
        <div
          className="imglightbox"
          role="button"
          tabIndex={0}
          aria-label="Close larger photo view"
          onClick={() => setLightbox(null)}
          onKeyDown={onActivateKey(() => setLightbox(null))}
        >
          <div className="imglightbox__bar" onClick={(e) => e.stopPropagation()}>
            <span className="imglightbox__caption">
              {attireLightboxLabel(lightboxItem)}
              {lightboxItem.photoUrls.length > 1 && ` · Photo ${lightbox.index + 1} of ${lightboxItem.photoUrls.length}`}
            </span>
            <span className="imglightbox__actions">
              <button className="icon-btn" aria-label="Close" onClick={() => setLightbox(null)}>
                <IconClose size={16} />
              </button>
            </span>
          </div>

          <img src={lightboxItem.photoUrls[lightbox.index]} alt="" />

          {lightboxItem.photoUrls.length > 1 && (
            <>
              <button
                className="icon-btn imglightbox__prev"
                aria-label="Previous photo"
                onClick={(e) => {
                  e.stopPropagation();
                  const count = lightboxItem.photoUrls.length;
                  setLightbox((lb) => (lb ? { ...lb, index: (lb.index - 1 + count) % count } : lb));
                }}
              >
                <IconChevronLeft size={20} />
              </button>
              <button
                className="icon-btn imglightbox__next"
                aria-label="Next photo"
                onClick={(e) => {
                  e.stopPropagation();
                  const count = lightboxItem.photoUrls.length;
                  setLightbox((lb) => (lb ? { ...lb, index: (lb.index + 1) % count } : lb));
                }}
              >
                <IconChevron size={20} />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function attireLightboxLabel(item: AttireItem): string {
  return `${item.category} for ${item.forPersonOrRole || "Unassigned"}`;
}

function AttireDetailSheet({
  item,
  onClose,
  onViewPhoto,
}: {
  item: AttireItem | null;
  onClose: () => void;
  onViewPhoto: (itemId: string, index: number) => void;
}) {
  return (
    <BottomSheet open={!!item} title={item ? attireLightboxLabel(item) : undefined} onClose={onClose}>
      {item && (
        <>
          <div className="field">
            <div className="field__label">Occasion</div>
            <p style={{ margin: 0 }}>{item.occasion ? OCCASION_LABEL[item.occasion] : "General"}</p>
          </div>

          {item.notes && (
            <div className="field">
              <div className="field__label">Notes</div>
              <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{item.notes}</p>
            </div>
          )}

          {item.photoUrls.length > 0 && (
            <div className="field">
              <div className="field__label">Photos</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {item.photoUrls.map((url, i) => (
                  <button
                    key={i}
                    className="icon-btn"
                    style={{ width: 64, height: 64, padding: 0, borderRadius: 10 }}
                    aria-label={`View photo ${i + 1} larger`}
                    onClick={() => onViewPhoto(item.id, i)}
                  >
                    <img
                      src={url}
                      alt=""
                      style={{ width: "100%", height: "100%", borderRadius: 10, objectFit: "cover", display: "block" }}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </BottomSheet>
  );
}

function AttireRow({
  item,
  onOpen,
  onViewPhoto,
  onEdit,
  onRemove,
}: {
  item: AttireItem;
  onOpen: () => void;
  onEdit: () => void;
  onRemove: () => void;
  onViewPhoto: (index: number) => void;
}) {
  const photos = item.photoUrls.slice(0, 3);
  const extra = item.photoUrls.length - photos.length;
  return (
    <div className="task" role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={onOpen} onKeyDown={onActivateKey(onOpen)}>
      {photos.length > 0 && (
        <span style={{ display: "flex", gap: 4, flex: "none" }}>
          {photos.map((url, i) => (
            <button
              key={i}
              className="icon-btn"
              style={{ width: 34, height: 34, padding: 0, borderRadius: 8 }}
              aria-label={`View photo ${i + 1} for ${item.forPersonOrRole || "this item"} larger`}
              title="View larger"
              onClick={(e) => {
                e.stopPropagation();
                onViewPhoto(i);
              }}
            >
              <img
                src={url}
                alt=""
                style={{ width: "100%", height: "100%", borderRadius: 8, objectFit: "cover", display: "block" }}
              />
            </button>
          ))}
          {extra > 0 && <span className="dotchip" style={{ alignSelf: "center" }}>+{extra}</span>}
        </span>
      )}
      <span className="task__body">
        <span className="task__title">{item.category}</span>
        <span className="task__meta">
          <span className="dotchip">{item.occasion ? OCCASION_LABEL[item.occasion] : "General"}</span>
          {item.notes && <span className="muted fs-13">{item.notes}</span>}
        </span>
      </span>
      <button
        className="icon-btn"
        aria-label={`Edit ${item.forPersonOrRole || "this item"}`}
        onClick={(e) => {
          e.stopPropagation();
          onEdit();
        }}
      >
        <IconEdit size={15} />
      </button>
      <button
        className="icon-btn"
        aria-label={`Remove ${item.forPersonOrRole || "this item"}`}
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
      >
        <IconTrash size={15} />
      </button>
    </div>
  );
}
