// Food & Drinks (Menu): a Reception/Rehearsal toggle at the top, grouped by
// course within the active occasion, plus a "Final Menu Cost" stat (sum of
// amount * qty for items marked `final` only).
import { useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { PageTourButton } from "../../components/PageTourButton";
import { Segmented } from "../../components/Segmented";
import { IconPlus, IconStar, IconEdit, IconTrash } from "../../components/icons";
import { useMenu } from "../../stores/useMenu";
import { useExpenses } from "../../stores/useExpenses";
import { useSettings } from "../../stores/useSettings";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { onActivateKey } from "../../lib/a11y";
import { money } from "../../lib/ui";
import { MENU_COURSES, type MenuCourse, type MenuItem } from "../../lib/types";
import { MenuSheet } from "./MenuSheet";
import { navigate } from "../../router";

type MenuOccasion = "Reception" | "Rehearsal";

const COURSE_LABEL: Record<MenuCourse, string> = {
  Appetizer: "Appetizer",
  MainCourse: "Main Course",
  Dessert: "Dessert",
  Beverage: "Beverage",
};

export function MenuScreen() {
  const { items: allItems, remove } = useMenu();
  const { items: allExpenses } = useExpenses();
  const { currency } = useSettings();
  const { show } = useToast();

  const [occasion, setOccasion] = useState<MenuOccasion>("Reception");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const items = useMemo(() => allItems.filter((i) => i.occasion === occasion), [allItems, occasion]);

  const finalCost = useMemo(
    () => items.filter((i) => i.final).reduce((a, i) => a + (i.amount || 0) * (i.qty || 0), 0),
    [items]
  );
  // Every item under consideration for this occasion, final or not — the
  // ceiling if everything currently being tasted/priced got picked. Pairs
  // with finalCost the same way Registry's "Total value"/"Purchased" tiles
  // do: what's locked in vs. what's still on the table.
  const allCost = useMemo(() => items.reduce((a, i) => a + (i.amount || 0) * (i.qty || 0), 0), [items]);

  // A Catering expense tagged with this same occasion is almost certainly
  // the same food/drinks cost as what's being built out here — surfaced so
  // it isn't invisible on this screen and doesn't quietly get counted twice
  // (once as this expense, once as Final Menu Cost) toward Total Spent.
  const relatedExpenses = useMemo(
    () => allExpenses.filter((e) => e.category === "Catering" && e.occasion === occasion),
    [allExpenses, occasion]
  );
  const relatedExpensesTotal = useMemo(() => relatedExpenses.reduce((a, e) => a + (e.amount || 0), 0), [relatedExpenses]);

  const grouped = useMemo(() => {
    const m = new Map<MenuCourse, MenuItem[]>();
    for (const i of items) {
      if (!m.has(i.course)) m.set(i.course, []);
      m.get(i.course)!.push(i);
    }
    return MENU_COURSES.filter((c) => m.has(c)).map((c) => [c, m.get(c)!] as const);
  }, [items]);

  function openAdd() {
    setEditId(null);
    setSheetOpen(true);
  }
  function openEdit(id: string) {
    setEditId(id);
    setSheetOpen(true);
  }

  async function handleRemove(item: MenuItem) {
    const ok = await confirmDialog({
      title: `Remove ${item.item || "this item"}?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(item.id);
    show({ message: "Menu item removed" });
  }

  return (
    <div>
      <div className="spread" style={{ alignItems: "flex-start", gap: 12, marginBottom: "var(--sp-4)" }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>Food &amp; Drinks</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Menu items and tastings for the reception and rehearsal.</p>
        </div>
        <PageTourButton />
      </div>

      <div className="field" data-tour="menu-occasion">
        <label className="field__label">Occasion</label>
        <Segmented
          options={[
            { value: "Reception", label: "Reception" },
            { value: "Rehearsal", label: "Rehearsal" },
          ]}
          value={occasion}
          onChange={(v) => setOccasion(v as MenuOccasion)}
        />
      </div>

      <div className="stat-row" style={{ marginBottom: 8 }} data-tour="menu-stats">
        <div className="card stat">
          <div className="k">All Items</div>
          <div className="v">{money(allCost, currency)}</div>
        </div>
        <div className="card stat">
          <div className="k">Final Menu Cost</div>
          <div className="v">{money(finalCost, currency)}</div>
        </div>
      </div>
      <p className="muted fs-13" style={{ marginTop: 0, marginBottom: "var(--sp-4)" }}>
        Final menu cost (both occasions combined) counts toward Total Spent on the Budget page automatically.
        No need to log it as a separate expense too. Items not marked final don't count yet.
      </p>

      {relatedExpenses.length > 0 && (
        <div className="card" data-tour="menu-related-expenses" style={{ marginBottom: "var(--sp-4)" }}>
          <div className="fs-13" style={{ fontWeight: 700, marginBottom: 4 }}>Already logged as an expense</div>
          <p className="muted fs-13" style={{ marginTop: 0, marginBottom: 10 }}>
            {relatedExpenses.length} Catering expense{relatedExpenses.length === 1 ? "" : "s"} tagged {occasion} on the
            Budget page, totaling {money(relatedExpensesTotal, currency)}. That counts toward Total Spent separately
            from Final Menu Cost above, so make sure it isn't the same food and drinks cost logged twice.
          </p>
          <div className="expense-list">
            {relatedExpenses.map((e) => (
              <button key={e.id} className="list__row" onClick={() => navigate("budget")}>
                <span className="list__body">
                  <span className="list__title">{e.details || "Catering expense"}</span>
                </span>
                <span className="fs-13" style={{ fontWeight: 800 }}>{money(e.amount, currency)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div style={{ marginBottom: "var(--sp-4)" }}>
        <button className="btn btn--primary btn--auto" onClick={openAdd} data-tour="menu-add">
          <IconPlus size={16} /> Add Menu Item
        </button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<img src="/decor/sticker-cake.webp" alt="" width={36} style={{ objectFit: "contain" }} />}
          title={`No ${occasion.toLowerCase()} menu items yet`}
          sub="Add your first item to start planning the menu."
        >
          <button className="btn btn--primary btn--auto" onClick={openAdd}>
            <IconPlus size={16} /> Add Menu Item
          </button>
        </EmptyState>
      ) : (
        <div data-tour="menu-list">
          {grouped.map(([course, list]) => (
            <section key={course} className="taskgroup">
              <div className="taskgroup__head">
                <h2>{COURSE_LABEL[course]}</h2>
                <span className="taskgroup__count">{list.length}</span>
              </div>
              <div className="taskgroup__card">
                {list.map((i) => (
                  <div
                    key={i.id}
                    className="task"
                    role="button"
                    tabIndex={0}
                    style={{ cursor: "pointer" }}
                    onClick={() => openEdit(i.id)}
                    onKeyDown={onActivateKey(() => openEdit(i.id))}
                  >
                    <span className="task__body">
                      <span className="task__title">{i.item || "Untitled item"}</span>
                      <span className="task__meta">
                        {i.final && (
                          <span className="dotchip">
                            <span className="dotchip__dot" style={{ background: "var(--success)" }} />
                            Final menu
                          </span>
                        )}
                        {i.tastingRating > 0 && (
                          <span className="dotchip">
                            <IconStar size={12} style={{ color: "var(--warn)" }} /> {i.tastingRating}/5
                          </span>
                        )}
                        {i.qty > 0 && <span className="muted fs-13">Qty {i.qty}</span>}
                      </span>
                    </span>
                    {i.amount > 0 && <span style={{ fontWeight: 700, flex: "none" }}>{money(i.amount * i.qty, currency)}</span>}
                    <button
                      className="icon-btn"
                      aria-label={`Edit ${i.item || "this item"}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        openEdit(i.id);
                      }}
                    >
                      <IconEdit size={15} />
                    </button>
                    <button
                      className="icon-btn"
                      aria-label={`Remove ${i.item || "this item"}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleRemove(i);
                      }}
                    >
                      <IconTrash size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <MenuSheet open={sheetOpen} itemId={editId} defaultOccasion={occasion} onClose={() => setSheetOpen(false)} />
    </div>
  );
}
