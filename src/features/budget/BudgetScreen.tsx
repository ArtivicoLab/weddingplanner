// The Wedding Budget screen: total budget vs. actual spend, a spend-by-
// category donut, a spend-by-occasion bar chart, and a chronological expense
// log filterable by category and occasion. No per-event breakdown or event
// filter anymore — there's only one wedding.
import { useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { CountUp } from "../../components/CountUp";
import { FilterPanel } from "../../components/FilterPanel";
import { PageTourButton } from "../../components/PageTourButton";
import { Donut, Bars, GroupedBars } from "../../components/Charts";
import { IconArrowRight, IconBudget, IconPlus, IconReceipt, IconTrash, IconExternalLink } from "../../components/icons";
import { useExpenses } from "../../stores/useExpenses";
import { useVendors } from "../../stores/useVendors";
import { useContributors } from "../../stores/useContributors";
import { useMenu } from "../../stores/useMenu";
import { useDecor } from "../../stores/useDecor";
import { useFlowers } from "../../stores/useFlowers";
import { useStationery } from "../../stores/useStationery";
import { useTransportation } from "../../stores/useTransportation";
import { useOccasionProfiles } from "../../stores/useOccasionProfiles";
import { useSettings } from "../../stores/useSettings";
import { onActivateKey } from "../../lib/a11y";
import {
  categoryColor,
  decorItemCost,
  flowerArrangementCost,
  money,
  stationeryItemCost,
  totalDecorPaid,
  totalFinalMenuCost,
  totalFlowerPaid,
  totalStationeryPaid,
  totalTransportPaid,
  totalVendorPaid,
} from "../../lib/ui";
import { format, fromISO } from "../../lib/dates";
import { OCCASIONS, OCCASION_LABEL, type Occasion } from "../../lib/types";
import { ExpenseSheet } from "./ExpenseSheet";
import { Chip, ChipRow } from "../../components/Chip";
import { navigate, type Route } from "../../router";

export function BudgetScreen() {
  const { items: expenses } = useExpenses();
  const { items: vendors } = useVendors();
  const { items: contributors, add: addContributor, update: updateContributor, remove: removeContributor } = useContributors();
  const { items: menuItems } = useMenu();
  const { items: decorItems } = useDecor();
  const { items: flowerItems } = useFlowers();
  const { items: stationeryItems } = useStationery();
  const { items: transportBookings } = useTransportation();
  const { items: occasionProfiles } = useOccasionProfiles();
  const { currency, totalBudget, expenseCategories } = useSettings();

  const [categoryFilter, setCategoryFilter] = useState("");
  const [occasionFilter, setOccasionFilter] = useState<Occasion | "" | "__all">("__all");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const expensesTotal = useMemo(() => expenses.reduce((a, e) => a + (e.amount || 0), 0), [expenses]);

  // The Expense Log shows real Expense rows plus every final menu item and
  // every decor/flower/stationery item with money actually paid toward it,
  // side by side, so that spend is actually visible where you'd go looking
  // for it instead of only nudging the totals below. Each gets a synthetic
  // category (there's no closer match, and it's the one that makes the
  // category filter actually catch them) and sorts by updatedAt since none
  // of these has a real transaction date of its own. Decor/Flowers/
  // Stationery's amount shown here is amountPaid, not the item's full cost —
  // same figure totalDecorPaid/totalFlowerPaid/totalStationeryPaid feeds
  // into totalSpent below, so the log can't disagree with the total. Vendor
  // payments stay out of this list on purpose — a Vendor has no occasion at
  // all, unlike a MenuItem (Reception/Rehearsal) or a Decor/
  // FlowerArrangement/StationeryItem (General, for lack of one), so there's
  // no honest way to place it in a chart or filter shaped around one; it
  // keeps its own "Payment Progress by Vendor" section below.
  const logRows = useMemo(() => {
    const expenseRows = expenses.map((ex) => ({
      id: ex.id,
      sortKey: ex.date,
      amount: ex.amount,
      category: ex.category,
      occasion: ex.occasion,
      title: ex.details || ex.category || "Expense",
      source: "expense" as const,
    }));
    const menuRows = menuItems
      .filter((i) => i.final)
      .map((i) => ({
        id: i.id,
        sortKey: i.updatedAt,
        amount: (i.amount || 0) * (i.qty || 0),
        category: "Catering",
        occasion: i.occasion as Occasion | "",
        title: i.item || "Menu item",
        source: "menu" as const,
      }));
    const decorRows = decorItems
      .filter((d) => d.amountPaid > 0)
      .map((d) => ({
        id: d.id,
        sortKey: d.updatedAt,
        amount: d.amountPaid,
        category: "Decor",
        occasion: "" as Occasion | "",
        title: d.item || "Decor item",
        source: "decor" as const,
      }));
    const flowerRows = flowerItems
      .filter((f) => f.amountPaid > 0)
      .map((f) => ({
        id: f.id,
        sortKey: f.updatedAt,
        amount: f.amountPaid,
        category: "Flowers",
        occasion: "" as Occasion | "",
        title: f.item || "Flower arrangement",
        source: "flowers" as const,
      }));
    const stationeryRows = stationeryItems
      .filter((x) => x.amountPaid > 0)
      .map((x) => ({
        id: x.id,
        sortKey: x.updatedAt,
        amount: x.amountPaid,
        category: "Invitations",
        occasion: "" as Occasion | "",
        title: x.itemName || "Stationery item",
        source: "stationery" as const,
      }));
    const transportRows = transportBookings
      .filter((t) => t.amountPaid > 0)
      .map((t) => ({
        id: t.id,
        sortKey: t.updatedAt,
        amount: t.amountPaid,
        category: "Transportation",
        occasion: "" as Occasion | "",
        title: t.transportFor || "Transportation booking",
        source: "transportation" as const,
      }));
    return [...expenseRows, ...menuRows, ...decorRows, ...flowerRows, ...stationeryRows, ...transportRows];
  }, [expenses, menuItems, decorItems, flowerItems, stationeryItems, transportBookings]);

  // Same rows as the Expense Log below, so these two charts can't disagree
  // with what the log itself shows once you filter to Catering or an
  // occasion.
  const spendByCategory = useMemo(() => {
    const m = new Map<string, number>();
    for (const row of logRows) {
      const key = row.category || "Uncategorized";
      m.set(key, (m.get(key) ?? 0) + (row.amount || 0));
    }
    return Array.from(m, ([label, value]) => ({ label, value, color: categoryColor(label) }));
  }, [logRows]);

  const spendByOccasion = useMemo(() => {
    const m = new Map<string, number>();
    for (const row of logRows) {
      const key = row.occasion ? OCCASION_LABEL[row.occasion] : "General";
      m.set(key, (m.get(key) ?? 0) + (row.amount || 0));
    }
    // Stable order: General first, then OCCASIONS order, so the chart doesn't
    // reshuffle as expenses are added/removed.
    const order = ["General", ...OCCASIONS.map((o) => OCCASION_LABEL[o])];
    return order
      .filter((label) => m.has(label))
      .map((label) => ({ label, value: m.get(label)! }));
  }, [logRows]);

  const paymentProgress = useMemo(
    () =>
      vendors
        .filter((v) => v.cost > 0 || v.totalPaid > 0)
        .map((v) => ({ label: v.name || "Unnamed vendor", budget: v.cost, actual: v.totalPaid })),
    [vendors]
  );
  // Unfiltered, same as totalDecorPaid/totalFlowerPaid/etc. below — NOT
  // derived from paymentProgress (which is filtered to cost>0||totalPaid>0
  // purely for what the chart displays). A vendor with cost=0 and a
  // negative totalPaid (a logged refund) was silently falling out of that
  // filter and out of this total, while Dashboard/Sidebar's own
  // totalVendorPaid(vendors) counted it — confirmed live as a real
  // cross-screen mismatch this session.
  const vendorPaidTotal = useMemo(() => totalVendorPaid(vendors), [vendors]);
  const vendorCostTotal = useMemo(() => paymentProgress.reduce((a, v) => a + (v.budget || 0), 0), [paymentProgress]);
  const menuCostTotal = useMemo(() => totalFinalMenuCost(menuItems), [menuItems]);

  const decorProgress = useMemo(
    () =>
      decorItems
        .filter((d) => decorItemCost(d) > 0 || d.amountPaid > 0)
        .map((d) => ({ label: d.item || "Unnamed decor item", budget: decorItemCost(d), actual: d.amountPaid || 0 })),
    [decorItems]
  );
  const decorPaidTotal = useMemo(() => totalDecorPaid(decorItems), [decorItems]);
  const decorCostTotal = useMemo(() => decorProgress.reduce((a, d) => a + (d.budget || 0), 0), [decorProgress]);

  const flowerProgress = useMemo(
    () =>
      flowerItems
        .filter((f) => flowerArrangementCost(f) > 0 || f.amountPaid > 0)
        .map((f) => ({ label: f.item || "Unnamed arrangement", budget: flowerArrangementCost(f), actual: f.amountPaid || 0 })),
    [flowerItems]
  );
  const flowerPaidTotal = useMemo(() => totalFlowerPaid(flowerItems), [flowerItems]);
  const flowerCostTotal = useMemo(() => flowerProgress.reduce((a, f) => a + (f.budget || 0), 0), [flowerProgress]);

  const stationeryProgress = useMemo(
    () =>
      stationeryItems
        .filter((x) => stationeryItemCost(x) > 0 || x.amountPaid > 0)
        .map((x) => ({ label: x.itemName || "Unnamed item", budget: stationeryItemCost(x), actual: x.amountPaid || 0 })),
    [stationeryItems]
  );
  const stationeryPaidTotal = useMemo(() => totalStationeryPaid(stationeryItems), [stationeryItems]);
  const stationeryCostTotal = useMemo(() => stationeryProgress.reduce((a, x) => a + (x.budget || 0), 0), [stationeryProgress]);

  const transportProgress = useMemo(
    () =>
      transportBookings
        .filter((t) => t.cost > 0 || t.amountPaid > 0)
        .map((t) => ({ label: t.transportFor || "Unnamed booking", budget: t.cost || 0, actual: t.amountPaid || 0 })),
    [transportBookings]
  );
  const transportPaidTotal = useMemo(() => totalTransportPaid(transportBookings), [transportBookings]);
  const transportCostTotal = useMemo(() => transportProgress.reduce((a, t) => a + (t.budget || 0), 0), [transportProgress]);

  // Engagement/Bridal Shower/Bachelor(ette)/Honeymoon each carry their OWN
  // budget field (OccasionProfile.budget, set on that occasion's own page) —
  // deliberately separate from totalBudget above, not a slice of it (see the
  // Wedding page's own totalBudget doc comment for the same "one number,
  // one meaning" reasoning). It was invisible from here entirely before
  // this section: nothing pointed a couple who came looking for it on the
  // Budget page toward where it actually lives. Spending IS shared though —
  // an expense tagged to one of these occasions already counts in
  // expensesTotal above like any other, so this section is a pointer to the
  // budget field, not a second place spend gets tallied.
  const PRE_POST_OCCASIONS: { occasion: Occasion; route: Route }[] = [
    { occasion: "Engagement", route: "engagement" },
    { occasion: "BridalShower", route: "bridalshower" },
    { occasion: "Bachelorette", route: "bachelorette" },
    { occasion: "Honeymoon", route: "honeymoon" },
  ];
  const preEventBudgets = useMemo(
    () =>
      PRE_POST_OCCASIONS.map(({ occasion, route }) => {
        const profile = occasionProfiles.find((p) => p.occasion === occasion) ?? null;
        const spent = expenses.filter((e) => e.occasion === occasion).reduce((a, e) => a + (e.amount || 0), 0);
        return { occasion, route, label: OCCASION_LABEL[occasion], budget: profile?.budget ?? 0, spent, hasProfile: !!profile };
      }),
    [occasionProfiles, expenses]
  );

  // Total Spent counts vendor payments, the final Food & Drinks menu cost,
  // and decor/flower/stationery amounts paid alongside the expense log — see
  // totalVendorPaid's, totalFinalMenuCost's, totalDecorPaid's,
  // totalFlowerPaid's, and totalStationeryPaid's own doc comments (lib/ui.ts)
  // for why: none of these previously showed up anywhere in the money
  // picture at all. Menu items are also already inside expensesTotal's
  // sibling logRows (below) for display, but NOT inside expensesTotal itself
  // (that's Expense-only), so adding menuCostTotal/decorPaidTotal/
  // flowerPaidTotal/stationeryPaidTotal here is additive, not double-counted.
  const totalSpent =
    expensesTotal + vendorPaidTotal + menuCostTotal + decorPaidTotal + flowerPaidTotal + stationeryPaidTotal + transportPaidTotal;

  const totalContributed = useMemo(() => contributors.reduce((a, c) => a + (c.amount || 0), 0), [contributors]);
  // What the couple set on the Wedding page is the base — contributions are
  // a real addition on top of that, not a side stat, so Remaining has to be
  // measured against both together or it understates what's actually
  // available. totalBudget itself stays untouched everywhere below so it's
  // still traceable back to the Wedding page (see the link icon on its tile).
  const totalAvailable = totalBudget + totalContributed;
  const remaining = totalAvailable - totalSpent;

  const activeFilterCount = (categoryFilter ? 1 : 0) + (occasionFilter !== "__all" ? 1 : 0);

  const filteredLogRows = useMemo(() => {
    const list = logRows.filter((row) => {
      if (categoryFilter && row.category !== categoryFilter) return false;
      if (occasionFilter !== "__all" && row.occasion !== occasionFilter) return false;
      return true;
    });
    return [...list].sort((a, b) => (b.sortKey || "").localeCompare(a.sortKey || ""));
  }, [logRows, categoryFilter, occasionFilter]);

  function openAdd() {
    setEditId(null);
    setSheetOpen(true);
  }
  function openEdit(id: string) {
    setEditId(id);
    setSheetOpen(true);
  }

  return (
    <>
      <div className="spread" style={{ alignItems: "flex-start" }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>Budget</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Total budget vs. actual, plus every expense you've logged.</p>
        </div>
        <PageTourButton />
      </div>

      <div className="grid-4" data-tour="budget-stats" style={{ marginTop: "var(--sp-4)" }}>
        <StatTile
          label="Total Budget"
          value={totalBudget}
          currency={currency}
          onLinkClick={() => navigate("wedding")}
          linkLabel="Set on the Wedding page. Tap to go there."
        />
        <StatTile label="Contributed" value={totalContributed} currency={currency} />
        <StatTile label="Total Spent" value={totalSpent} currency={currency} />
        <StatTile label="Remaining" value={remaining} currency={currency} negative={remaining < 0} />
      </div>

      <div style={{ display: "flex", gap: 12, marginTop: "var(--sp-4)", flexWrap: "wrap" }}>
        <button className="btn btn--primary btn--auto" data-tour="budget-add" onClick={openAdd}>
          <IconPlus size={16} /> Add Expense
        </button>
      </div>

      <div className="love-divider" />

      <div className="section-title">Spending by Category</div>
      {spendByCategory.length === 0 ? (
        <div className="card">
          <EmptyState icon={<IconBudget size={28} />} title="No expenses logged" sub="Log your first expense to see it broken down here." />
        </div>
      ) : (
        <div className="card" data-tour="budget-category">
          <Donut slices={spendByCategory} />
        </div>
      )}

      <div className="love-divider" />

      <div className="section-title">Spending by Occasion</div>
      {spendByOccasion.length === 0 ? (
        <div className="card">
          <EmptyState icon={<IconBudget size={28} />} title="No expenses logged" sub="Tag an expense with an occasion to see it here." />
        </div>
      ) : (
        <div className="card" data-tour="budget-chart">
          <Bars data={spendByOccasion} />
        </div>
      )}

      <div className="love-divider" />

      <div className="spread" style={{ alignItems: "baseline", marginBottom: 4 }}>
        <div className="section-title" style={{ marginBottom: 0 }}>Payment Progress by Vendor</div>
        {vendorCostTotal > 0 && (
          <span className="fs-13" style={{ fontWeight: 700, flex: "none" }}>
            {money(vendorPaidTotal, currency)}{" "}
            <span className="muted" style={{ fontWeight: 500 }}>of {money(vendorCostTotal, currency)} paid</span>
          </span>
        )}
      </div>
      {paymentProgress.length > 0 && (
        <p className="muted fs-13" style={{ marginTop: 0, marginBottom: 12 }}>
          Vendor payments count toward Total Spent above. Log a payment on the vendor itself here, not
          as a second expense too, or it'll get counted twice.
        </p>
      )}
      {paymentProgress.length === 0 ? (
        <div className="card">
          <EmptyState icon={<IconBudget size={28} />} title="No vendor costs logged" sub="Add a contract price or a payment on Vendors to see progress here." />
        </div>
      ) : (
        <div className="card" data-tour="budget-vendor-progress">
          <GroupedBars data={paymentProgress} />
        </div>
      )}

      <div className="love-divider" />

      <div className="spread" style={{ alignItems: "baseline", marginBottom: 4 }}>
        <div className="section-title" style={{ marginBottom: 0 }}>Payment Progress by Decor</div>
        {decorCostTotal > 0 && (
          <span className="fs-13" style={{ fontWeight: 700, flex: "none" }}>
            {money(decorPaidTotal, currency)}{" "}
            <span className="muted" style={{ fontWeight: 500 }}>of {money(decorCostTotal, currency)} paid</span>
          </span>
        )}
      </div>
      {decorProgress.length > 0 && (
        <p className="muted fs-13" style={{ marginTop: 0, marginBottom: 12 }}>
          Amount paid on a decor item counts toward Total Spent above. Log it on the decor item itself
          here, not as a second expense too, or it'll get counted twice.
        </p>
      )}
      {decorProgress.length === 0 ? (
        <div className="card">
          <EmptyState icon={<IconBudget size={28} />} title="No decor costs logged" sub="Add a cost or a payment on Decor to see progress here." />
        </div>
      ) : (
        <div className="card" data-tour="budget-decor-progress">
          <GroupedBars data={decorProgress} />
        </div>
      )}

      <div className="love-divider" />

      <div className="spread" style={{ alignItems: "baseline", marginBottom: 4 }}>
        <div className="section-title" style={{ marginBottom: 0 }}>Payment Progress by Flowers</div>
        {flowerCostTotal > 0 && (
          <span className="fs-13" style={{ fontWeight: 700, flex: "none" }}>
            {money(flowerPaidTotal, currency)}{" "}
            <span className="muted" style={{ fontWeight: 500 }}>of {money(flowerCostTotal, currency)} paid</span>
          </span>
        )}
      </div>
      {flowerProgress.length > 0 && (
        <p className="muted fs-13" style={{ marginTop: 0, marginBottom: 12 }}>
          Amount paid on a flower arrangement counts toward Total Spent above. Log it on the arrangement
          itself here, not as a second expense too, or it'll get counted twice.
        </p>
      )}
      {flowerProgress.length === 0 ? (
        <div className="card">
          <EmptyState icon={<IconBudget size={28} />} title="No flower costs logged" sub="Add a cost or a payment on Flowers to see progress here." />
        </div>
      ) : (
        <div className="card" data-tour="budget-flowers-progress">
          <GroupedBars data={flowerProgress} />
        </div>
      )}

      <div className="love-divider" />

      <div className="spread" style={{ alignItems: "baseline", marginBottom: 4 }}>
        <div className="section-title" style={{ marginBottom: 0 }}>Payment Progress by Stationery</div>
        {stationeryCostTotal > 0 && (
          <span className="fs-13" style={{ fontWeight: 700, flex: "none" }}>
            {money(stationeryPaidTotal, currency)}{" "}
            <span className="muted" style={{ fontWeight: 500 }}>of {money(stationeryCostTotal, currency)} paid</span>
          </span>
        )}
      </div>
      {stationeryProgress.length > 0 && (
        <p className="muted fs-13" style={{ marginTop: 0, marginBottom: 12 }}>
          Amount paid on a stationery item counts toward Total Spent above. Log it on the item itself here,
          not as a second expense too, or it'll get counted twice.
        </p>
      )}
      {stationeryProgress.length === 0 ? (
        <div className="card">
          <EmptyState icon={<IconBudget size={28} />} title="No stationery costs logged" sub="Add a cost or a payment on Stationery to see progress here." />
        </div>
      ) : (
        <div className="card" data-tour="budget-stationery-progress">
          <GroupedBars data={stationeryProgress} />
        </div>
      )}

      <div className="love-divider" />

      <div className="spread" style={{ alignItems: "baseline", marginBottom: 4 }}>
        <div className="section-title" style={{ marginBottom: 0 }}>Payment Progress by Transportation</div>
        {transportCostTotal > 0 && (
          <span className="fs-13" style={{ fontWeight: 700, flex: "none" }}>
            {money(transportPaidTotal, currency)}{" "}
            <span className="muted" style={{ fontWeight: 500 }}>of {money(transportCostTotal, currency)} paid</span>
          </span>
        )}
      </div>
      {transportProgress.length > 0 && (
        <p className="muted fs-13" style={{ marginTop: 0, marginBottom: 12 }}>
          Amount paid on a transportation booking counts toward Total Spent above. Log it on the booking
          itself here, not as a second expense too, or it'll get counted twice.
        </p>
      )}
      {transportProgress.length === 0 ? (
        <div className="card">
          <EmptyState icon={<IconBudget size={28} />} title="No transportation costs logged" sub="Add a cost or a payment on Transportation to see progress here." />
        </div>
      ) : (
        <div className="card" data-tour="budget-transportation-progress">
          <GroupedBars data={transportProgress} />
        </div>
      )}

      <div className="love-divider" />

      <div className="spread" style={{ marginBottom: 4 }}>
        <div className="section-title" style={{ marginBottom: 0 }}>Pre &amp; Post-Wedding Budgets</div>
      </div>
      <p className="muted fs-13" style={{ marginTop: 0, marginBottom: 12 }}>
        Engagement, Bridal Shower, Bachelor(ette), and Honeymoon each have their own separate budget, set on
        that occasion's own page, not here. Spending against it still counts toward Total Spent above.
      </p>
      <div className="card" data-tour="budget-preevents" style={{ marginBottom: "var(--sp-4)", padding: "4px 16px" }}>
        <div className="expense-list">
          {preEventBudgets.map((p) => (
            <div
              key={p.occasion}
              className="task"
              role="button"
              tabIndex={0}
              style={{ cursor: "pointer" }}
              onClick={() => navigate(p.route, { focus: "budget" })}
              onKeyDown={onActivateKey(() => navigate(p.route, { focus: "budget" }))}
            >
              <span className="task__body">
                <span className="task__title">{p.label}</span>
                <span className="task__meta">
                  <span className="muted fs-13">
                    {p.hasProfile && p.budget > 0
                      ? `${money(p.spent, currency)} of ${money(p.budget, currency)} spent`
                      : "No budget set yet"}
                  </span>
                </span>
              </span>
              <span className="btn btn--ghost btn--auto" style={{ pointerEvents: "none", flex: "none" }}>
                {p.hasProfile && p.budget > 0 ? "Open" : "Set budget"} <IconArrowRight size={14} />
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="love-divider" />

      <div className="spread" style={{ marginBottom: 12 }}>
        <div className="section-title" style={{ marginBottom: 0 }}>Contributors</div>
      </div>
      <div className="card" data-tour="budget-contributors" style={{ marginBottom: "var(--sp-4)" }}>
        {contributors.length > 0 && (
          <>
            {totalBudget > 0 && (
              <div style={{ marginBottom: 12 }}>
                <Bars data={[{ label: "Contributed", value: totalContributed }, { label: "Total Budget", value: totalBudget }]} />
              </div>
            )}
            <div className="expense-list" style={{ marginBottom: 12 }}>
              {contributors.map((c) => (
                <ContributorRow
                  key={c.id}
                  name={c.name}
                  amount={c.amount}
                  currency={currency}
                  onSave={(patch) => updateContributor(c.id, patch)}
                  onRemove={() => removeContributor(c.id)}
                />
              ))}
            </div>
          </>
        )}
        <AddContributorRow onAdd={(name, amount) => addContributor({ name, amount, notes: "" })} />
      </div>

      <div className="love-divider" />

      <div className="section-title">Expense Log</div>

      {logRows.length > 0 && (
        <FilterPanel activeCount={activeFilterCount} dataTour="budget-filters">
          {expenseCategories.length > 0 && (
            <div className="field" style={{ marginBottom: 10 }}>
              <label className="field__label">Category</label>
              <ChipRow>
                <Chip active={!categoryFilter} onClick={() => setCategoryFilter("")}>All</Chip>
                {expenseCategories.map((c) => (
                  <Chip key={c} active={categoryFilter === c} dotColor={categoryColor(c)} onClick={() => setCategoryFilter((f) => (f === c ? "" : c))}>
                    {c}
                  </Chip>
                ))}
              </ChipRow>
            </div>
          )}
          <div className="field" style={{ marginBottom: 0 }}>
            <label className="field__label">Occasion</label>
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
      )}

      {logRows.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<IconReceipt size={28} />}
            title="No expenses logged"
            sub="Add your first expense to start tracking what's actually being spent."
          >
            <button className="btn btn--primary btn--auto" onClick={openAdd}>Add Expense</button>
          </EmptyState>
        </div>
      ) : filteredLogRows.length === 0 ? (
        <div className="card">
          <EmptyState icon={<IconReceipt size={28} />} title="No expenses match these filters" sub="Try a different category or occasion." />
        </div>
      ) : (
        <div className="card expense-list" data-tour="budget-expense-log" style={{ padding: "4px 16px" }}>
          {filteredLogRows.map((row) => {
            const goToRow = () => {
              if (row.source === "menu") navigate("menu");
              else if (row.source === "decor") navigate("decor");
              else if (row.source === "flowers") navigate("flowers");
              else if (row.source === "stationery") navigate("stationery");
              else if (row.source === "transportation") navigate("transportation");
              else openEdit(row.id);
            };
            return (
              <div
                key={row.id}
                className="task"
                role="button"
                tabIndex={0}
                onClick={goToRow}
                onKeyDown={onActivateKey(goToRow)}
                style={{ cursor: "pointer" }}
              >
                <span className="task__body">
                  <span className="task__title">
                    {row.title}
                    {row.source === "menu" && (
                      <span className="pill" style={{ marginLeft: 6, color: "var(--accent-text)", background: "var(--accent-soft)", border: "none" }}>
                        Food &amp; Drinks
                      </span>
                    )}
                    {row.source === "decor" && (
                      <span className="pill" style={{ marginLeft: 6, color: "var(--accent-text)", background: "var(--accent-soft)", border: "none" }}>
                        Decor
                      </span>
                    )}
                    {row.source === "flowers" && (
                      <span className="pill" style={{ marginLeft: 6, color: "var(--accent-text)", background: "var(--accent-soft)", border: "none" }}>
                        Flowers
                      </span>
                    )}
                    {row.source === "stationery" && (
                      <span className="pill" style={{ marginLeft: 6, color: "var(--accent-text)", background: "var(--accent-soft)", border: "none" }}>
                        Stationery
                      </span>
                    )}
                    {row.source === "transportation" && (
                      <span className="pill" style={{ marginLeft: 6, color: "var(--accent-text)", background: "var(--accent-soft)", border: "none" }}>
                        Transportation
                      </span>
                    )}
                  </span>
                  <span className="task__meta">
                    <span className="muted fs-13">
                      {row.source === "menu"
                        ? "Final menu item"
                        : row.source === "decor" || row.source === "flowers" || row.source === "stationery" || row.source === "transportation"
                          ? "Amount paid"
                          : format(fromISO(row.sortKey), "MMM d, yyyy")}
                      {row.category ? ` · ${row.category}` : ""}
                      {" · "}
                      {row.occasion ? OCCASION_LABEL[row.occasion] : "General"}
                    </span>
                  </span>
                </span>
                <span style={{ fontWeight: 700, flex: "none" }}>{money(row.amount, currency)}</span>
              </div>
            );
          })}
        </div>
      )}

      <ExpenseSheet
        open={sheetOpen}
        expenseId={editId}
        onClose={() => setSheetOpen(false)}
      />
    </>
  );
}

function StatTile({
  label,
  value,
  currency,
  negative,
  onLinkClick,
  linkLabel,
}: {
  label: string;
  value: number;
  currency: string;
  negative?: boolean;
  onLinkClick?: () => void;
  linkLabel?: string;
}) {
  return (
    <div className="card" style={{ position: "relative" }}>
      {onLinkClick && (
        <button
          type="button"
          className="icon-btn"
          style={{ position: "absolute", top: 8, right: 8 }}
          aria-label={linkLabel}
          title={linkLabel}
          onClick={onLinkClick}
        >
          <IconExternalLink size={14} />
        </button>
      )}
      <div className="muted fs-13 mb-1">{label}</div>
      <div
        style={{
          fontFamily: "var(--font-display)",
          fontSize: 20,
          fontWeight: 700,
          color: negative ? "var(--alert)" : undefined,
        }}
      >
        <CountUp value={value} format={(n) => money(n, currency)} />
      </div>
    </div>
  );
}

function ContributorRow({
  name,
  amount,
  currency,
  onSave,
  onRemove,
}: {
  name: string;
  amount: number;
  currency: string;
  onSave: (patch: { name: string; amount: number }) => void;
  onRemove: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(name);
  const [amountDraft, setAmountDraft] = useState(String(amount));

  function startEdit() {
    setNameDraft(name);
    setAmountDraft(String(amount));
    setEditing(true);
  }
  function save() {
    onSave({ name: nameDraft.trim() || name, amount: Number(amountDraft) || 0 });
    setEditing(false);
  }

  if (editing) {
    return (
      <div className="task">
        <input className="input" style={{ flex: 1 }} value={nameDraft} autoFocus onChange={(e) => setNameDraft(e.target.value)} />
        <input
          className="input"
          type="number"
          inputMode="decimal"
          style={{ width: 110 }}
          value={amountDraft}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setAmountDraft(e.target.value)}
        />
        <button className="btn btn--primary btn--auto" style={{ flex: "none" }} onClick={save}>Save</button>
      </div>
    );
  }

  return (
    <div className="task" role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={startEdit} onKeyDown={onActivateKey(startEdit)}>
      <span className="task__body">
        <span className="task__title">{name || "Unnamed"}</span>
      </span>
      <span style={{ fontWeight: 700, flex: "none" }}>{money(amount, currency)}</span>
      <button
        className="icon-btn"
        aria-label={`Remove ${name || "contributor"}`}
        style={{ flex: "none" }}
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
      >
        <IconTrash size={16} />
      </button>
    </div>
  );
}

function AddContributorRow({ onAdd }: { onAdd: (name: string, amount: number) => void }) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");

  function submit() {
    if (!name.trim()) return;
    onAdd(name.trim(), Number(amount) || 0);
    setName("");
    setAmount("");
  }

  return (
    <div className="field-row" style={{ marginBottom: 0 }}>
      <div className="field" style={{ marginBottom: 0 }}>
        <label className="field__label" htmlFor="contributor-name">Name</label>
        <input id="contributor-name" className="input" placeholder="e.g. Partner 1's Parents" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="field" style={{ marginBottom: 0, maxWidth: 130 }}>
        <label className="field__label" htmlFor="contributor-amount">Amount</label>
        <input
          id="contributor-amount"
          className="input"
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          value={amount}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setAmount(e.target.value)}
        />
      </div>
      <button className="btn btn--primary btn--auto" style={{ flex: "none", alignSelf: "flex-end" }} onClick={submit} disabled={!name.trim()}>
        <IconPlus size={16} /> Add
      </button>
    </div>
  );
}
