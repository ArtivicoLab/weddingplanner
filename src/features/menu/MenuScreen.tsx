// Food & Drinks (Menu): a Reception/Rehearsal toggle at the top, grouped by
// course within the active occasion, plus a "Final Menu Cost" stat (sum of
// amount * qty for items marked `final` only).
import { useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { PageTourButton } from "../../components/PageTourButton";
import { Segmented } from "../../components/Segmented";
import { IconPlus, IconStar } from "../../components/icons";
import { useMenu } from "../../stores/useMenu";
import { useSettings } from "../../stores/useSettings";
import { onActivateKey } from "../../lib/a11y";
import { money } from "../../lib/ui";
import { MENU_COURSES, type MenuCourse, type MenuItem } from "../../lib/types";
import { MenuSheet } from "./MenuSheet";

type MenuOccasion = "Reception" | "Rehearsal";

const COURSE_LABEL: Record<MenuCourse, string> = {
  Appetizer: "Appetizer",
  MainCourse: "Main Course",
  Dessert: "Dessert",
  Beverage: "Beverage",
};

export function MenuScreen() {
  const { items: allItems } = useMenu();
  const { currency } = useSettings();

  const [occasion, setOccasion] = useState<MenuOccasion>("Reception");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const items = useMemo(() => allItems.filter((i) => i.occasion === occasion), [allItems, occasion]);

  const finalCost = useMemo(
    () => items.filter((i) => i.final).reduce((a, i) => a + (i.amount || 0) * (i.qty || 0), 0),
    [items]
  );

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

      <div className="stat-row" style={{ marginBottom: "var(--sp-4)" }} data-tour="menu-stats">
        <div className="card stat">
          <div className="k">Final Menu Cost</div>
          <div className="v">{money(finalCost, currency)}</div>
        </div>
      </div>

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
