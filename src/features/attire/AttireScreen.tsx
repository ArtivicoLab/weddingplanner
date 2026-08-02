// Attire & Makeup: every attire/beauty item, grouped by who it's for, with an
// occasion filter chip row (General + OCCASIONS, same pattern as
// BudgetScreen's occasion filter). Follows the same list-of-cards +
// BottomSheet CRUD pattern as VendorsScreen/VendorSheet.
import { useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { Chip, ChipRow } from "../../components/Chip";
import { FilterPanel } from "../../components/FilterPanel";
import { PageTourButton } from "../../components/PageTourButton";
import { IconPlus } from "../../components/icons";
import { useAttire } from "../../stores/useAttire";
import { onActivateKey } from "../../lib/a11y";
import { OCCASIONS, OCCASION_LABEL, type AttireItem, type Occasion } from "../../lib/types";
import { AttireSheet } from "./AttireSheet";

export function AttireScreen() {
  const { items } = useAttire();

  const [occasionFilter, setOccasionFilter] = useState<Occasion | "" | "__all">("__all");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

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
                      <AttireRow key={a.id} item={a} onOpen={() => openEdit(a.id)} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      <AttireSheet open={sheetOpen} itemId={editId} onClose={() => setSheetOpen(false)} />
    </div>
  );
}

function AttireRow({ item, onOpen }: { item: AttireItem; onOpen: () => void }) {
  return (
    <div className="task" role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={onOpen} onKeyDown={onActivateKey(onOpen)}>
      <span className="task__body">
        <span className="task__title">{item.category}</span>
        <span className="task__meta">
          <span className="dotchip">{item.occasion ? OCCASION_LABEL[item.occasion] : "General"}</span>
          {item.notes && <span className="muted fs-13">{item.notes}</span>}
        </span>
      </span>
    </div>
  );
}
