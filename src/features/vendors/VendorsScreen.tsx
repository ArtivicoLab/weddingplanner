// Vendor Selection: every vendor being tracked or booked, grouped by
// category, filterable by category and status. Follows the same CRUD
// pattern as GuestsScreen/GuestSheet (open/prefill/reset-on-transition/
// delete-with-confirm via confirmDialog()).
import { useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { Chip, ChipRow } from "../../components/Chip";
import { FilterPanel } from "../../components/FilterPanel";
import { PageTourButton } from "../../components/PageTourButton";
import { IconPlus, IconMail, IconPhone, IconWebsite, IconStar } from "../../components/icons";
import { useVendors } from "../../stores/useVendors";
import { useSettings } from "../../stores/useSettings";
import { onActivateKey } from "../../lib/a11y";
import { money, VENDOR_STATUS_LABEL, VENDOR_STATUS_COLOR } from "../../lib/ui";
import { VENDOR_STATUSES, type Vendor, type VendorStatus } from "../../lib/types";
import { VendorSheet } from "./VendorSheet";

export function VendorsScreen() {
  const { items: vendors } = useVendors();
  const { currency, vendorCategories } = useSettings();

  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<VendorStatus | "">("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const bookedOrConfirmed = useMemo(
    () => vendors.filter((v) => v.status === "Booked" || v.status === "Confirmed"),
    [vendors]
  );
  const committedSpend = useMemo(() => bookedOrConfirmed.reduce((a, v) => a + (v.cost || 0), 0), [bookedOrConfirmed]);

  const filtered = useMemo(
    () =>
      vendors.filter((v) => {
        if (categoryFilter && v.category !== categoryFilter) return false;
        if (statusFilter && v.status !== statusFilter) return false;
        return true;
      }),
    [vendors, categoryFilter, statusFilter]
  );

  const activeFilterCount = (categoryFilter ? 1 : 0) + (statusFilter ? 1 : 0);

  const grouped = useMemo(() => {
    const m = new Map<string, Vendor[]>();
    for (const v of filtered) {
      const key = v.category || "Uncategorized";
      if (!m.has(key)) m.set(key, []);
      m.get(key)!.push(v);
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
          <h1 className="page-title" style={{ marginBottom: 4 }}>Vendors</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Every vendor you're tracking or have booked.</p>
        </div>
        <PageTourButton />
      </div>

      {vendors.length === 0 ? (
        <EmptyState
          icon={<img src="/decor/sticker-handshake.webp" alt="" width={36} style={{ objectFit: "contain" }} />}
          title="No vendors yet"
          sub="Add a vendor to start tracking who you're considering and who's booked."
        >
          <button className="btn btn--primary btn--auto" onClick={openAdd}>
            <IconPlus size={16} /> Add your first vendor
          </button>
        </EmptyState>
      ) : (
        <>
          <div className="stat-row" style={{ marginBottom: "var(--sp-4)" }} data-tour="vendors-stats">
            <div className="card stat">
              <div className="k">Booked / Confirmed</div>
              <div className="v">{bookedOrConfirmed.length} / {vendors.length}</div>
            </div>
            <div className="card stat">
              <div className="k">Committed spend</div>
              <div className="v">{money(committedSpend, currency)}</div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 12, marginBottom: "var(--sp-4)", flexWrap: "wrap" }}>
            <button className="btn btn--primary btn--auto" data-tour="vendors-add" onClick={openAdd}>
              <IconPlus size={16} /> Add Vendor
            </button>
          </div>

          <FilterPanel activeCount={activeFilterCount} dataTour="vendors-filters">
            {vendorCategories.length > 0 && (
              <div className="field" style={{ marginBottom: 12 }}>
                <div className="field__label">Category</div>
                <ChipRow>
                  <Chip active={!categoryFilter} onClick={() => setCategoryFilter("")}>All</Chip>
                  {vendorCategories.map((c) => (
                    <Chip key={c} active={categoryFilter === c} onClick={() => setCategoryFilter((f) => (f === c ? "" : c))}>
                      {c}
                    </Chip>
                  ))}
                </ChipRow>
              </div>
            )}

            <div className="field" style={{ marginBottom: 0 }}>
              <div className="field__label">Status</div>
              <ChipRow>
                <Chip active={!statusFilter} onClick={() => setStatusFilter("")}>All</Chip>
                {VENDOR_STATUSES.map((s) => (
                  <Chip key={s} active={statusFilter === s} dotColor={VENDOR_STATUS_COLOR[s]} onClick={() => setStatusFilter((f) => (f === s ? "" : s))}>
                    {VENDOR_STATUS_LABEL[s]}
                  </Chip>
                ))}
              </ChipRow>
            </div>
          </FilterPanel>

          {grouped.length === 0 ? (
            <div className="card" style={{ textAlign: "center" }}>
              <p className="muted" style={{ margin: 0 }}>No vendors match these filters.</p>
            </div>
          ) : (
            <div data-tour="vendors-list">
              {grouped.map(([category, list]) => (
                <section key={category} className="taskgroup">
                  <div className="taskgroup__head">
                    <h2>{category}</h2>
                    <span className="taskgroup__count">{list.length}</span>
                  </div>
                  <div className="taskgroup__card">
                    {list.map((v) => (
                      <VendorRow key={v.id} vendor={v} currency={currency} onOpen={() => openEdit(v.id)} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      <VendorSheet open={sheetOpen} vendorId={editId} onClose={() => setSheetOpen(false)} />
    </div>
  );
}

function VendorRow({ vendor, currency, onOpen }: { vendor: Vendor; currency: string; onOpen: () => void }) {
  return (
    <div className="task" role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={onOpen} onKeyDown={onActivateKey(onOpen)}>
      <span className="task__body">
        <span className="task__title">{vendor.name || "Untitled vendor"}</span>
        <span className="task__meta">
          <span className="dotchip">
            <span className="dotchip__dot" style={{ background: VENDOR_STATUS_COLOR[vendor.status] }} />
            {VENDOR_STATUS_LABEL[vendor.status]}
          </span>
          {vendor.rating > 0 && (
            <span className="dotchip">
              <IconStar size={12} style={{ color: "var(--warn)" }} /> {vendor.rating}/5
            </span>
          )}
          {vendor.phone && (
            <span className="dotchip"><IconPhone size={11} /> {vendor.phone}</span>
          )}
          {vendor.email && (
            <span className="dotchip"><IconMail size={11} /> {vendor.email}</span>
          )}
          {vendor.website && (
            <span className="dotchip"><IconWebsite size={11} /> Website</span>
          )}
        </span>
      </span>
      {vendor.cost > 0 && <span style={{ fontWeight: 700, flex: "none" }}>{money(vendor.cost, currency)}</span>}
    </div>
  );
}
