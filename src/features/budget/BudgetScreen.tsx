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
import { IconBudget, IconPlus, IconReceipt, IconTrash, IconExternalLink } from "../../components/icons";
import { useExpenses } from "../../stores/useExpenses";
import { useVendors } from "../../stores/useVendors";
import { useContributors } from "../../stores/useContributors";
import { useSettings } from "../../stores/useSettings";
import { onActivateKey } from "../../lib/a11y";
import { categoryColor, money } from "../../lib/ui";
import { format, fromISO } from "../../lib/dates";
import { OCCASIONS, OCCASION_LABEL, type Occasion } from "../../lib/types";
import { ExpenseSheet } from "./ExpenseSheet";
import { Chip, ChipRow } from "../../components/Chip";
import { navigate } from "../../router";

export function BudgetScreen() {
  const { items: expenses } = useExpenses();
  const { items: vendors } = useVendors();
  const { items: contributors, add: addContributor, update: updateContributor, remove: removeContributor } = useContributors();
  const { currency, totalBudget, expenseCategories } = useSettings();

  const [categoryFilter, setCategoryFilter] = useState("");
  const [occasionFilter, setOccasionFilter] = useState<Occasion | "" | "__all">("__all");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const expensesTotal = useMemo(() => expenses.reduce((a, e) => a + (e.amount || 0), 0), [expenses]);

  const spendByCategory = useMemo(() => {
    const m = new Map<string, number>();
    for (const ex of expenses) {
      const key = ex.category || "Uncategorized";
      m.set(key, (m.get(key) ?? 0) + (ex.amount || 0));
    }
    return Array.from(m, ([label, value]) => ({ label, value, color: categoryColor(label) }));
  }, [expenses]);

  const spendByOccasion = useMemo(() => {
    const m = new Map<string, number>();
    for (const ex of expenses) {
      const key = ex.occasion ? OCCASION_LABEL[ex.occasion] : "General";
      m.set(key, (m.get(key) ?? 0) + (ex.amount || 0));
    }
    // Stable order: General first, then OCCASIONS order, so the chart doesn't
    // reshuffle as expenses are added/removed.
    const order = ["General", ...OCCASIONS.map((o) => OCCASION_LABEL[o])];
    return order
      .filter((label) => m.has(label))
      .map((label) => ({ label, value: m.get(label)! }));
  }, [expenses]);

  const paymentProgress = useMemo(
    () =>
      vendors
        .filter((v) => v.cost > 0 || v.totalPaid > 0)
        .map((v) => ({ label: v.name || "Unnamed vendor", budget: v.cost, actual: v.totalPaid })),
    [vendors]
  );
  const vendorPaidTotal = useMemo(() => paymentProgress.reduce((a, v) => a + (v.actual || 0), 0), [paymentProgress]);
  const vendorCostTotal = useMemo(() => paymentProgress.reduce((a, v) => a + (v.budget || 0), 0), [paymentProgress]);
  // Total Spent counts vendor payments alongside the expense log — see
  // totalVendorPaid's own doc comment (lib/ui.ts) for why: a vendor's
  // already-paid amount previously showed up nowhere in the money picture
  // at all. Spending by Category/Occasion above stay expense-only on
  // purpose (a Vendor has no occasion, and lumping an undated vendor
  // payment into a category breakdown would misrepresent when money
  // actually moved) — only the headline total combines them.
  const totalSpent = expensesTotal + vendorPaidTotal;

  const totalContributed = useMemo(() => contributors.reduce((a, c) => a + (c.amount || 0), 0), [contributors]);
  // What the couple set on the Wedding page is the base — contributions are
  // a real addition on top of that, not a side stat, so Remaining has to be
  // measured against both together or it understates what's actually
  // available. totalBudget itself stays untouched everywhere below so it's
  // still traceable back to the Wedding page (see the link icon on its tile).
  const totalAvailable = totalBudget + totalContributed;
  const remaining = totalAvailable - totalSpent;

  const activeFilterCount = (categoryFilter ? 1 : 0) + (occasionFilter !== "__all" ? 1 : 0);

  const filteredExpenses = useMemo(() => {
    const list = expenses.filter((ex) => {
      if (categoryFilter && ex.category !== categoryFilter) return false;
      if (occasionFilter !== "__all" && ex.occasion !== occasionFilter) return false;
      return true;
    });
    return [...list].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  }, [expenses, categoryFilter, occasionFilter]);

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

      {expenses.length > 0 && (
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

      {expenses.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<IconReceipt size={28} />}
            title="No expenses logged"
            sub="Add your first expense to start tracking what's actually being spent."
          >
            <button className="btn btn--primary btn--auto" onClick={openAdd}>Add Expense</button>
          </EmptyState>
        </div>
      ) : filteredExpenses.length === 0 ? (
        <div className="card">
          <EmptyState icon={<IconReceipt size={28} />} title="No expenses match these filters" sub="Try a different category or occasion." />
        </div>
      ) : (
        <div className="card expense-list" data-tour="budget-expense-log" style={{ padding: "4px 16px" }}>
          {filteredExpenses.map((ex) => (
            <div
              key={ex.id}
              className="task"
              role="button"
              tabIndex={0}
              onClick={() => openEdit(ex.id)}
              onKeyDown={onActivateKey(() => openEdit(ex.id))}
              style={{ cursor: "pointer" }}
            >
              <span className="task__body">
                <span className="task__title">{ex.details || ex.category || "Expense"}</span>
                <span className="task__meta">
                  <span className="muted fs-13">
                    {format(fromISO(ex.date), "MMM d, yyyy")}
                    {ex.category ? ` · ${ex.category}` : ""}
                    {" · "}
                    {ex.occasion ? OCCASION_LABEL[ex.occasion] : "General"}
                  </span>
                </span>
              </span>
              <span style={{ fontWeight: 700, flex: "none" }}>{money(ex.amount, currency)}</span>
            </div>
          ))}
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
