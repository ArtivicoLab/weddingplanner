// Packing List: the wedding day's own packing list — grouped by category,
// checkbox-style rows. Honeymoon packing is its own filtered view on the
// Honeymoon screen (both read from the same usePacking() store, no
// coordination needed — see CLAUDE.md's Batch C brief).
import { useMemo, useState } from "react";
import { Checkbox } from "../../components/Checkbox";
import { EmptyState } from "../../components/EmptyState";
import { PageTourButton } from "../../components/PageTourButton";
import { IconPlus } from "../../components/icons";
import { usePacking } from "../../stores/usePacking";
import { onActivateKey } from "../../lib/a11y";
import type { PackingItem } from "../../lib/types";
import { PackingSheet } from "./PackingSheet";

export function PackingScreen() {
  const { items: allItems, update } = usePacking();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const items = useMemo(() => allItems.filter((i) => i.occasion !== "Honeymoon"), [allItems]);
  const packedCount = useMemo(() => items.filter((i) => i.packed).length, [items]);

  const grouped = useMemo(() => {
    const m = new Map<string, PackingItem[]>();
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
          <h1 className="page-title" style={{ marginBottom: 4 }}>Packing List</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Everything to pack for the wedding day itself.</p>
        </div>
        <PageTourButton />
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<img src="/decor/sticker-suitcase.webp" alt="" width={36} style={{ objectFit: "contain" }} />}
          title="Nothing on the list yet"
          sub="Add your first packing item to start building the checklist."
        >
          <button className="btn btn--primary btn--auto" onClick={openAdd}>
            <IconPlus size={16} /> Add Packing Item
          </button>
        </EmptyState>
      ) : (
        <>
          <div className="stat-row" data-tour="packing-stats" style={{ marginBottom: "var(--sp-4)" }}>
            <div className="card stat">
              <div className="k">Packed</div>
              <div className="v">{packedCount} / {items.length}</div>
            </div>
          </div>

          <div style={{ marginBottom: "var(--sp-4)" }}>
            <button className="btn btn--primary btn--auto" data-tour="packing-add" onClick={openAdd}>
              <IconPlus size={16} /> Add Packing Item
            </button>
          </div>

          <div data-tour="packing-list">
            {grouped.map(([category, list]) => (
              <section key={category} className="taskgroup">
                <div className="taskgroup__head">
                  <h2>{category}</h2>
                  <span className="taskgroup__count">{list.filter((i) => i.packed).length}/{list.length}</span>
                </div>
                <div className="taskgroup__card">
                  {list.map((i) => (
                    <div key={i.id} className="task">
                      <Checkbox
                        checked={i.packed}
                        onChange={() => update(i.id, { packed: !i.packed })}
                        label={i.packed ? `Mark ${i.item || "item"} as not packed` : `Mark ${i.item || "item"} as packed`}
                      />
                      <span
                        className="task__body"
                        role="button"
                        tabIndex={0}
                        style={{ cursor: "pointer" }}
                        onClick={() => openEdit(i.id)}
                        onKeyDown={onActivateKey(() => openEdit(i.id))}
                      >
                        <span className="task__title" style={i.packed ? { textDecoration: "line-through", opacity: 0.6 } : undefined}>
                          {i.item || "Untitled item"}
                        </span>
                        {i.assignedTo && <span className="task__meta"><span className="muted fs-13">{i.assignedTo}</span></span>}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}

      <PackingSheet open={sheetOpen} itemId={editId} onClose={() => setSheetOpen(false)} />
    </div>
  );
}
