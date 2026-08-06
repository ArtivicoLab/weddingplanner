// Wedding Registry: the pre-wedding wish list. A flat, filterable list (no
// grouping needed — there's no natural category axis like Vendors' category)
// plus a stat row (items / total value / purchased count). Follows the same
// list-of-cards + BottomSheet CRUD pattern as VendorsScreen/VendorSheet.
import { useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { Chip, ChipRow } from "../../components/Chip";
import { FilterPanel } from "../../components/FilterPanel";
import { PageTourButton } from "../../components/PageTourButton";
import { IconPlus, IconEdit, IconTrash } from "../../components/icons";
import { useRegistry } from "../../stores/useRegistry";
import { useSettings } from "../../stores/useSettings";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { onActivateKey } from "../../lib/a11y";
import { money } from "../../lib/ui";
import { REGISTRY_STATUSES, type RegistryItem, type RegistryStatus } from "../../lib/types";
import { RegistrySheet } from "./RegistrySheet";

function statusLabel(s: string): string {
  return s.replace(/([a-z])([A-Z])/g, "$1 $2");
}

export function RegistryScreen() {
  const { items, remove } = useRegistry();
  const { currency } = useSettings();
  const { show } = useToast();

  const [statusFilter, setStatusFilter] = useState<RegistryStatus | "">("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const totalValue = useMemo(() => items.reduce((a, i) => a + (i.price || 0), 0), [items]);
  const purchasedCount = useMemo(() => items.filter((i) => i.status === "Purchased").length, [items]);

  const filtered = useMemo(
    () => (statusFilter ? items.filter((i) => i.status === statusFilter) : items),
    [items, statusFilter]
  );

  function openAdd() {
    setEditId(null);
    setSheetOpen(true);
  }
  function openEdit(id: string) {
    setEditId(id);
    setSheetOpen(true);
  }

  async function handleRemove(item: RegistryItem) {
    const ok = await confirmDialog({
      title: `Remove ${item.item || "this item"}?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(item.id);
    show({ message: "Registry item removed" });
  }

  return (
    <div>
      <div className="spread" style={{ alignItems: "flex-start", gap: 12, marginBottom: "var(--sp-4)" }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>Registry</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Everything on your wish list, and who's bought what.</p>
        </div>
        <PageTourButton />
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<img src="/decor/sticker-gift.webp" alt="" width={36} style={{ objectFit: "contain" }} />}
          title="No registry items yet"
          sub="Add something you'd love to receive to start your wish list."
        >
          <button className="btn btn--primary btn--auto" onClick={openAdd}>
            <IconPlus size={16} /> Add your first item
          </button>
        </EmptyState>
      ) : (
        <>
          <div className="stat-row" style={{ marginBottom: "var(--sp-4)" }} data-tour="registry-stats">
            <div className="card stat">
              <div className="k">Items</div>
              <div className="v">{items.length}</div>
            </div>
            <div className="card stat">
              <div className="k">Total value</div>
              <div className="v">{money(totalValue, currency)}</div>
            </div>
            <div className="card stat">
              <div className="k">Purchased</div>
              <div className="v">{purchasedCount}</div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 12, marginBottom: "var(--sp-4)", flexWrap: "wrap" }}>
            <button className="btn btn--primary btn--auto" data-tour="registry-add" onClick={openAdd}>
              <IconPlus size={16} /> Add Item
            </button>
          </div>

          <FilterPanel activeCount={statusFilter ? 1 : 0} dataTour="registry-filters">
            <div className="field" style={{ marginBottom: 0 }}>
              <div className="field__label">Status</div>
              <ChipRow>
                <Chip active={!statusFilter} onClick={() => setStatusFilter("")}>All</Chip>
                {REGISTRY_STATUSES.map((s) => (
                  <Chip key={s} active={statusFilter === s} onClick={() => setStatusFilter((f) => (f === s ? "" : s))}>
                    {statusLabel(s)}
                  </Chip>
                ))}
              </ChipRow>
            </div>
          </FilterPanel>

          {filtered.length === 0 ? (
            <div className="card" style={{ textAlign: "center" }}>
              <p className="muted" style={{ margin: 0 }}>No items match this filter.</p>
            </div>
          ) : (
            <div className="taskgroup__card" data-tour="registry-list">
              {filtered.map((i) => (
                <RegistryRow
                  key={i.id}
                  item={i}
                  currency={currency}
                  onOpen={() => openEdit(i.id)}
                  onRemove={() => void handleRemove(i)}
                />
              ))}
            </div>
          )}
        </>
      )}

      <RegistrySheet open={sheetOpen} itemId={editId} onClose={() => setSheetOpen(false)} />
    </div>
  );
}

function RegistryRow({
  item,
  currency,
  onOpen,
  onRemove,
}: {
  item: RegistryItem;
  currency: string;
  onOpen: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="task" role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={onOpen} onKeyDown={onActivateKey(onOpen)}>
      <span className="task__body">
        <span className="task__title">{item.item || "Untitled item"}</span>
        <span className="task__meta">
          <span className="pill" style={{ background: "var(--surface-2)", color: "var(--muted)" }}>{statusLabel(item.status)}</span>
          {item.store && <span className="muted fs-13">{item.store}</span>}
          {item.purchasedBy && <span className="muted fs-13">Bought by {item.purchasedBy}</span>}
        </span>
      </span>
      {item.price > 0 && <span style={{ fontWeight: 700, flex: "none" }}>{money(item.price, currency)}</span>}
      <button
        className="icon-btn"
        aria-label={`Edit ${item.item || "this item"}`}
        onClick={(e) => {
          e.stopPropagation();
          onOpen();
        }}
      >
        <IconEdit size={15} />
      </button>
      <button
        className="icon-btn"
        aria-label={`Remove ${item.item || "this item"}`}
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
