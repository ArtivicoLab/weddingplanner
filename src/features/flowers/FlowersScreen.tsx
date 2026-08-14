// Flower Arrangement: a flat, filterable list (usually short — bouquets,
// centerpieces, etc.) plus a stat row (total cost, paid so far). Follows the
// same list-of-cards + BottomSheet CRUD pattern as RegistryScreen/RegistrySheet.
import { useEffect, useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { Chip, ChipRow } from "../../components/Chip";
import { FilterPanel } from "../../components/FilterPanel";
import { PageTourButton } from "../../components/PageTourButton";
import { IconPlus } from "../../components/icons";
import { useFlowers } from "../../stores/useFlowers";
import { useSettings } from "../../stores/useSettings";
import { onActivateKey } from "../../lib/a11y";
import { flowerArrangementCost, flowerPaidInFull, money, totalFlowerCost, totalFlowerPaid } from "../../lib/ui";
import { DECOR_STATUSES, type DecorStatus, type FlowerArrangement } from "../../lib/types";
import { FlowersSheet } from "./FlowersSheet";

const STATUS_LABEL: Record<DecorStatus, string> = {
  ToBeDecided: "To Be Decided",
  Confirmed: "Confirmed",
  Cancelled: "Cancelled",
};

const STATUS_COLOR: Record<DecorStatus, string> = {
  ToBeDecided: "var(--warn)",
  Confirmed: "var(--success)",
  Cancelled: "var(--alert)",
};

export function FlowersScreen() {
  const { items } = useFlowers();
  const { currency } = useSettings();

  const [statusFilter, setStatusFilter] = useState<DecorStatus | "">("");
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

  const totalCost = useMemo(() => totalFlowerCost(items), [items]);
  const totalPaid = useMemo(() => totalFlowerPaid(items), [items]);

  const filtered = useMemo(
    () => (statusFilter ? items.filter((f) => f.status === statusFilter) : items),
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

  return (
    <div>
      <div className="spread" style={{ alignItems: "flex-start", gap: 12, marginBottom: "var(--sp-4)" }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>Flowers</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Bouquets, centerpieces, and every other arrangement.</p>
        </div>
        <PageTourButton />
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<img src="/decor/sticker-bouquet.webp" alt="" width={36} style={{ objectFit: "contain" }} />}
          title="No arrangements yet"
          sub="Add a flower arrangement to start tracking bouquets and centerpieces."
        >
          <button className="btn btn--primary btn--auto" onClick={openAdd}>
            <IconPlus size={16} /> Add your first arrangement
          </button>
        </EmptyState>
      ) : (
        <>
          <div className="stat-row" style={{ marginBottom: 8 }} data-tour="flowers-stats">
            <div className="card stat">
              <div className="k">Arrangements</div>
              <div className="v">{items.length}</div>
            </div>
            <div className="card stat">
              <div className="k">Total cost</div>
              <div className="v">{money(totalCost, currency)}</div>
            </div>
            <div className="card stat">
              <div className="k">Paid so far</div>
              <div className="v">{money(totalPaid, currency)}</div>
            </div>
          </div>
          <p className="muted fs-13" style={{ marginTop: 0, marginBottom: "var(--sp-4)" }}>
            Amount paid counts toward Total Spent on the Budget page automatically. No need to log it as a
            separate expense too.
          </p>

          <div style={{ display: "flex", gap: 12, marginBottom: "var(--sp-4)", flexWrap: "wrap" }}>
            <button className="btn btn--primary btn--auto" data-tour="flowers-add" onClick={openAdd}>
              <IconPlus size={16} /> Add Arrangement
            </button>
          </div>

          <FilterPanel activeCount={statusFilter ? 1 : 0} dataTour="flowers-filters">
            <div className="field" style={{ marginBottom: 0 }}>
              <div className="field__label">Status</div>
              <ChipRow>
                <Chip active={!statusFilter} onClick={() => setStatusFilter("")}>All</Chip>
                {DECOR_STATUSES.map((s) => (
                  <Chip key={s} active={statusFilter === s} dotColor={STATUS_COLOR[s]} onClick={() => setStatusFilter((f) => (f === s ? "" : s))}>
                    {STATUS_LABEL[s]}
                  </Chip>
                ))}
              </ChipRow>
            </div>
          </FilterPanel>

          {filtered.length === 0 ? (
            <div className="card" style={{ textAlign: "center" }}>
              <p className="muted" style={{ margin: 0 }}>No arrangements match this filter.</p>
            </div>
          ) : (
            <div className="taskgroup__card" data-tour="flowers-list">
              {filtered.map((f) => (
                <FlowerRow
                  key={f.id}
                  item={f}
                  currency={currency}
                  onOpen={() => openEdit(f.id)}
                  onViewPhoto={() => setLightboxUrl(f.photoUrl)}
                />
              ))}
            </div>
          )}
        </>
      )}

      <FlowersSheet open={sheetOpen} itemId={editId} onClose={() => setSheetOpen(false)} />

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

function FlowerRow({
  item,
  currency,
  onOpen,
  onViewPhoto,
}: {
  item: FlowerArrangement;
  currency: string;
  onOpen: () => void;
  onViewPhoto: () => void;
}) {
  const lineTotal = flowerArrangementCost(item);
  return (
    <div className="task" role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={onOpen} onKeyDown={onActivateKey(onOpen)}>
      {item.photoUrl && (
        <button
          className="icon-btn"
          style={{ width: 34, height: 34, padding: 0, borderRadius: 8, flex: "none" }}
          aria-label={`View photo for ${item.item || "this arrangement"} larger`}
          title="View larger"
          onClick={(e) => {
            e.stopPropagation();
            onViewPhoto();
          }}
        >
          <img
            src={item.photoUrl}
            alt=""
            style={{ width: "100%", height: "100%", borderRadius: 8, objectFit: "cover", display: "block" }}
          />
        </button>
      )}
      <span className="task__body">
        <span className="task__title">{item.item || "Untitled arrangement"}</span>
        <span className="task__meta">
          <span className="dotchip">
            <span className="dotchip__dot" style={{ background: STATUS_COLOR[item.status] }} />
            {STATUS_LABEL[item.status]}
          </span>
          {item.quantity > 0 && <span className="dotchip">Qty {item.quantity}</span>}
          {item.florist && <span className="dotchip">{item.florist}</span>}
          {item.flowersNeeded && <span className="muted fs-13">{item.flowersNeeded}</span>}
        </span>
      </span>
      {lineTotal > 0 && (
        <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", flex: "none" }}>
          <span style={{ fontWeight: 700 }}>{money(lineTotal, currency)}</span>
          <span
            className="fs-12"
            style={{ color: flowerPaidInFull(item) ? "var(--success)" : item.amountPaid > 0 ? "var(--warn)" : "var(--muted)" }}
          >
            {flowerPaidInFull(item) ? "Paid in full" : item.amountPaid > 0 ? `${money(item.amountPaid, currency)} paid` : "Not paid yet"}
          </span>
        </span>
      )}
    </div>
  );
}
