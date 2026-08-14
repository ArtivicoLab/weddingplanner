// Decor Inventory: every decor item, grouped by location, with a stat row
// (total cost = sum of costPerUnit * quantity, count by status). Follows the
// same list-of-cards + BottomSheet CRUD pattern as VendorsScreen/VendorSheet.
import { useEffect, useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { Chip, ChipRow } from "../../components/Chip";
import { FilterPanel } from "../../components/FilterPanel";
import { PageTourButton } from "../../components/PageTourButton";
import { IconPlus } from "../../components/icons";
import { useDecor } from "../../stores/useDecor";
import { useSettings } from "../../stores/useSettings";
import { onActivateKey } from "../../lib/a11y";
import { decorItemCost, decorPaidInFull, money, totalDecorCost, totalDecorPaid } from "../../lib/ui";
import { DECOR_STATUSES, type DecorItem, type DecorStatus } from "../../lib/types";
import { DecorSheet } from "./DecorSheet";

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

export function DecorScreen() {
  const { items } = useDecor();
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

  const totalCost = useMemo(() => totalDecorCost(items), [items]);
  const totalPaid = useMemo(() => totalDecorPaid(items), [items]);
  const statusCounts = useMemo(() => {
    const m = new Map<DecorStatus, number>();
    for (const d of items) m.set(d.status, (m.get(d.status) ?? 0) + 1);
    return m;
  }, [items]);

  const filtered = useMemo(
    () => (statusFilter ? items.filter((d) => d.status === statusFilter) : items),
    [items, statusFilter]
  );

  const grouped = useMemo(() => {
    const m = new Map<string, DecorItem[]>();
    for (const d of filtered) {
      const key = d.location || "Unspecified location";
      if (!m.has(key)) m.set(key, []);
      m.get(key)!.push(d);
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
          <h1 className="page-title" style={{ marginBottom: 4 }}>Decor</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Every decor item, grouped by where it's going.</p>
        </div>
        <PageTourButton />
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<img src="/decor/sticker-candelabra.webp" alt="" width={36} style={{ objectFit: "contain" }} />}
          title="No decor items yet"
          sub="Add a decor item to start tracking centerpieces, lighting, and more."
        >
          <button className="btn btn--primary btn--auto" onClick={openAdd}>
            <IconPlus size={16} /> Add your first item
          </button>
        </EmptyState>
      ) : (
        <>
          <div className="stat-row" style={{ marginBottom: 8 }} data-tour="decor-stats">
            <div className="card stat">
              <div className="k">Total cost</div>
              <div className="v">{money(totalCost, currency)}</div>
            </div>
            <div className="card stat">
              <div className="k">Paid so far</div>
              <div className="v">{money(totalPaid, currency)}</div>
            </div>
            {DECOR_STATUSES.map((s) => (
              <div className="card stat" key={s}>
                <div className="k">{STATUS_LABEL[s]}</div>
                <div className="v">{statusCounts.get(s) ?? 0}</div>
              </div>
            ))}
          </div>
          <p className="muted fs-13" style={{ marginTop: 0, marginBottom: "var(--sp-4)" }}>
            Amount paid counts toward Total Spent on the Budget page automatically. No need to log it as a
            separate expense too.
          </p>

          <div style={{ display: "flex", gap: 12, marginBottom: "var(--sp-4)", flexWrap: "wrap" }}>
            <button className="btn btn--primary btn--auto" data-tour="decor-add" onClick={openAdd}>
              <IconPlus size={16} /> Add Decor Item
            </button>
          </div>

          <FilterPanel activeCount={statusFilter ? 1 : 0} dataTour="decor-filters">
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

          {grouped.length === 0 ? (
            <div className="card" style={{ textAlign: "center" }}>
              <p className="muted" style={{ margin: 0 }}>No decor items match this filter.</p>
            </div>
          ) : (
            <div data-tour="decor-list">
              {grouped.map(([location, list]) => (
                <section key={location} className="taskgroup">
                  <div className="taskgroup__head">
                    <h2>{location}</h2>
                    <span className="taskgroup__count">{list.length}</span>
                  </div>
                  <div className="taskgroup__card">
                    {list.map((d) => (
                      <DecorRow
                        key={d.id}
                        item={d}
                        currency={currency}
                        onOpen={() => openEdit(d.id)}
                        onViewPhoto={() => setLightboxUrl(d.photoUrl)}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      <DecorSheet open={sheetOpen} itemId={editId} onClose={() => setSheetOpen(false)} />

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

function DecorRow({
  item,
  currency,
  onOpen,
  onViewPhoto,
}: {
  item: DecorItem;
  currency: string;
  onOpen: () => void;
  onViewPhoto: () => void;
}) {
  const lineTotal = decorItemCost(item);
  return (
    <div className="task" role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={onOpen} onKeyDown={onActivateKey(onOpen)}>
      {item.photoUrl && (
        <button
          className="icon-btn"
          style={{ width: 34, height: 34, padding: 0, borderRadius: 8, flex: "none" }}
          aria-label={`View photo for ${item.item || "this item"} larger`}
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
        <span className="task__title">{item.item || "Untitled item"}</span>
        <span className="task__meta">
          <span className="dotchip">
            <span className="dotchip__dot" style={{ background: STATUS_COLOR[item.status] }} />
            {STATUS_LABEL[item.status]}
          </span>
          <span className="dotchip">{item.buyOrRent}</span>
          {item.quantity > 0 && <span className="dotchip">Qty {item.quantity}</span>}
          {item.vendor && <span className="dotchip">{item.vendor}</span>}
        </span>
      </span>
      {lineTotal > 0 && (
        <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", flex: "none" }}>
          <span style={{ fontWeight: 700 }}>{money(lineTotal, currency)}</span>
          <span
            className="fs-12"
            style={{ color: decorPaidInFull(item) ? "var(--success)" : item.amountPaid > 0 ? "var(--warn)" : "var(--muted)" }}
          >
            {decorPaidInFull(item) ? "Paid in full" : item.amountPaid > 0 ? `${money(item.amountPaid, currency)} paid` : "Not paid yet"}
          </span>
        </span>
      )}
    </div>
  );
}
