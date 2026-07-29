// Stationery Tracker: save-the-dates, invitations, thank-you notes, etc.,
// tracked through design and print separately. Grouped by free-text category,
// with a progress stat for how much is fully printed.
import { useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { ProgressRing } from "../../components/ProgressRing";
import { PageTourButton } from "../../components/PageTourButton";
import { IconPlus } from "../../components/icons";
import { useStationery } from "../../stores/useStationery";
import { useSettings } from "../../stores/useSettings";
import { onActivateKey } from "../../lib/a11y";
import { money } from "../../lib/ui";
import type { DesignStatus, PrintStatus, StationeryItem } from "../../lib/types";
import { StationerySheet } from "./StationerySheet";

const DESIGN_STATUS_LABEL: Record<DesignStatus, string> = {
  NotStarted: "Not Started",
  InProgress: "In Progress",
  Completed: "Completed",
};
const DESIGN_STATUS_COLOR: Record<DesignStatus, string> = {
  NotStarted: "#aeb6c7",
  InProgress: "var(--warn)",
  Completed: "var(--success)",
};
const PRINT_STATUS_LABEL: Record<PrintStatus, string> = {
  NotNeeded: "Not Needed",
  NotOrdered: "Not Ordered",
  Ordered: "Ordered",
  Printed: "Printed",
};
const PRINT_STATUS_COLOR: Record<PrintStatus, string> = {
  NotNeeded: "#aeb6c7",
  NotOrdered: "#aeb6c7",
  Ordered: "var(--warn)",
  Printed: "var(--success)",
};

function itemTotal(item: StationeryItem): number {
  return (item.designCost || 0) + (item.printCostPerUnit || 0) * (item.quantity || 0);
}

export function StationeryScreen() {
  const { items } = useStationery();
  const { currency } = useSettings();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const printedCount = useMemo(() => items.filter((i) => i.printStatus === "Printed").length, [items]);
  const progress = items.length > 0 ? printedCount / items.length : 0;

  const grouped = useMemo(() => {
    const m = new Map<string, StationeryItem[]>();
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
          <h1 className="page-title" style={{ marginBottom: 4 }}>Stationery</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Save-the-dates, invitations, thank-yous — design and print, tracked separately.</p>
        </div>
        <PageTourButton />
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<img src="/decor/sticker-envelope.webp" alt="" width={36} style={{ objectFit: "contain" }} />}
          title="No stationery items yet"
          sub="Add your first stationery item to start tracking design and print."
        >
          <button className="btn btn--primary btn--auto" onClick={openAdd}>
            <IconPlus size={16} /> Add your first item
          </button>
        </EmptyState>
      ) : (
        <>
          <div className="card" style={{ marginBottom: "var(--sp-4)", display: "flex", alignItems: "center", gap: 20 }} data-tour="stationery-progress">
            <ProgressRing value={progress} size={84} showPct label="Printed" />
            <div>
              <div className="stat">
                <div className="k">Printed</div>
                <div className="v">{printedCount} / {items.length}</div>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 12, marginBottom: "var(--sp-4)", flexWrap: "wrap" }}>
            <button className="btn btn--primary btn--auto" data-tour="stationery-add" onClick={openAdd}>
              <IconPlus size={16} /> Add Item
            </button>
          </div>

          <div data-tour="stationery-list">
            {grouped.map(([category, list]) => (
              <section key={category} className="taskgroup">
                <div className="taskgroup__head">
                  <h2>{category}</h2>
                  <span className="taskgroup__count">{list.length}</span>
                </div>
                <div className="taskgroup__card">
                  {list.map((i) => (
                    <StationeryRow key={i.id} item={i} currency={currency} onOpen={() => openEdit(i.id)} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}

      <StationerySheet open={sheetOpen} itemId={editId} onClose={() => setSheetOpen(false)} />
    </div>
  );
}

function StationeryRow({ item, currency, onOpen }: { item: StationeryItem; currency: string; onOpen: () => void }) {
  return (
    <div className="task" role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={onOpen} onKeyDown={onActivateKey(onOpen)}>
      <span className="task__body">
        <span className="task__title">{item.itemName || "Untitled item"}</span>
        <span className="task__meta">
          <span className="dotchip">
            <span className="dotchip__dot" style={{ background: DESIGN_STATUS_COLOR[item.designStatus] }} />
            {DESIGN_STATUS_LABEL[item.designStatus]}
          </span>
          <span className="dotchip">
            <span className="dotchip__dot" style={{ background: PRINT_STATUS_COLOR[item.printStatus] }} />
            {PRINT_STATUS_LABEL[item.printStatus]}
          </span>
          {item.quantity > 0 && <span className="muted fs-13">Qty {item.quantity}</span>}
        </span>
      </span>
      <span style={{ fontWeight: 700, flex: "none" }}>{money(itemTotal(item), currency)}</span>
    </div>
  );
}
