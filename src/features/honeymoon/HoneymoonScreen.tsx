// Honeymoon: the smallest of the composed views — a date/budget profile
// (OccasionProfile, same find-or-create pattern as the pre-wedding
// planners, but venue/theme are hidden since a honeymoon doesn't have one),
// spend tracking (Expenses filtered by occasion === "Honeymoon"), and
// read-mostly views into the Honeymoon-tagged rows of Packing and
// Accommodation — both shared stores also used elsewhere by design (see
// CLAUDE.md's Batch C brief), no coordination needed.
import { useMemo, useState } from "react";
import { Checkbox } from "../../components/Checkbox";
import { EmptyState } from "../../components/EmptyState";
import { PageTourButton } from "../../components/PageTourButton";
import { IconAccommodation, IconArrowRight, IconHoneymoon, IconPacking } from "../../components/icons";
import { useOccasionProfiles } from "../../stores/useOccasionProfiles";
import { useExpenses } from "../../stores/useExpenses";
import { usePacking } from "../../stores/usePacking";
import { useAccommodation } from "../../stores/useAccommodation";
import { useSettings } from "../../stores/useSettings";
import { navigate } from "../../router";
import { fromISO, format, isValidISO } from "../../lib/dates";
import { money } from "../../lib/ui";

export function HoneymoonScreen() {
  const { items: profiles, add: addProfile, update: updateProfile } = useOccasionProfiles();
  const { items: allExpenses } = useExpenses();
  const { items: allPacking, update: updatePacking } = usePacking();
  const { items: allAccommodation } = useAccommodation();
  const { currency } = useSettings();

  const profile = useMemo(() => profiles.find((p) => p.occasion === "Honeymoon") ?? null, [profiles]);
  const expenses = useMemo(() => allExpenses.filter((e) => e.occasion === "Honeymoon"), [allExpenses]);
  const totalSpent = useMemo(() => expenses.reduce((a, e) => a + (e.amount || 0), 0), [expenses]);
  const packing = useMemo(() => allPacking.filter((p) => p.occasion === "Honeymoon"), [allPacking]);
  const accommodation = useMemo(() => allAccommodation.filter((a) => a.occasion === "Honeymoon"), [allAccommodation]);

  const [date, setDate] = useState("");
  const [budget, setBudget] = useState("");

  function createProfile() {
    addProfile({ occasion: "Honeymoon", date, time: "", venue: "", theme: "", budget: Number(budget) || 0 });
  }

  return (
    <div>
      <div className="spread" style={{ alignItems: "flex-start", gap: 12, marginBottom: "var(--sp-4)" }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>Honeymoon</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Date, budget, packing, and accommodation for the trip.</p>
        </div>
        <PageTourButton />
      </div>

      <div className="section-title" style={{ marginTop: 0 }}>Overview</div>
      {profile ? (
        <div className="card" style={{ marginBottom: "var(--sp-4)" }}>
          <div className="spread" style={{ alignItems: "flex-start", marginBottom: 4 }}>
            <div className="field" style={{ flex: 1, marginBottom: 0 }}>
              <label className="field__label" htmlFor="hm-date">Date</label>
              <input
                id="hm-date"
                type="date"
                className="input"
                value={profile.date}
                onChange={(e) => updateProfile(profile.id, { date: e.target.value })}
              />
            </div>
            <span className="hub-card__ico" style={{ background: "var(--cat-rose)", flex: "none" }}>
              <IconHoneymoon size={22} />
            </span>
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label className="field__label" htmlFor="hm-budget">Budget</label>
            <input
              id="hm-budget"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              className="input"
              value={profile.budget || profile.budget === 0 ? String(profile.budget) : ""}
              onFocus={(e) => e.target.select()}
              onChange={(e) => updateProfile(profile.id, { budget: Number(e.target.value) || 0 })}
            />
          </div>
        </div>
      ) : (
        <div className="card" style={{ marginBottom: "var(--sp-4)" }}>
          <p className="muted fs-13" style={{ marginTop: 0 }}>Set up the basics — you can change these anytime.</p>
          <div className="field">
            <label className="field__label" htmlFor="hm-setup-date">Date</label>
            <input id="hm-setup-date" type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label className="field__label" htmlFor="hm-setup-budget">Budget</label>
            <input
              id="hm-setup-budget"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              className="input"
              value={budget}
              onFocus={(e) => e.target.select()}
              onChange={(e) => setBudget(e.target.value)}
            />
          </div>
          <button className="btn btn--primary btn--stack" onClick={createProfile}>Set Up</button>
        </div>
      )}

      <div className="stat-row" data-tour="honeymoon-stats" style={{ marginBottom: "var(--sp-4)" }}>
        <div className="card stat">
          <div className="k">Budget</div>
          <div className="v">{money(profile?.budget ?? 0, currency)}</div>
        </div>
        <div className="card stat">
          <div className="k">Spent</div>
          <div className="v">{money(totalSpent, currency)}</div>
        </div>
        <div className="card stat">
          <div className="k">Remaining</div>
          <div className="v">{money((profile?.budget ?? 0) - totalSpent, currency)}</div>
        </div>
      </div>

      <div className="love-divider" />

      <div className="spread" style={{ marginBottom: 12 }}>
        <div className="section-title" style={{ marginBottom: 0 }}>Expenses</div>
        <button className="btn btn--ghost btn--auto" onClick={() => navigate("budget")}>
          Open Budget <IconArrowRight size={14} />
        </button>
      </div>
      <div className="card" data-tour="honeymoon-expenses" style={{ marginBottom: "var(--sp-4)" }}>
        {expenses.length === 0 ? (
          <EmptyState icon={<IconHoneymoon size={24} />} title="No expenses logged yet" sub='Add an expense tagged "Honeymoon" from the Budget screen.' />
        ) : (
          <div className="expense-list">
            {[...expenses]
              .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
              .map((e) => (
                <div key={e.id} className="task">
                  <span className="task__body">
                    <span className="task__title">{e.details || e.category || "Expense"}</span>
                    <span className="task__meta">
                      <span className="muted fs-13">
                        {e.date && isValidISO(e.date) ? format(fromISO(e.date), "MMM d, yyyy") : ""}
                        {e.category ? ` · ${e.category}` : ""}
                      </span>
                    </span>
                  </span>
                  <span style={{ fontWeight: 700, flex: "none" }}>{money(e.amount, currency)}</span>
                </div>
              ))}
          </div>
        )}
      </div>

      <div className="love-divider" />

      <div className="spread" style={{ marginBottom: 12 }}>
        <div className="section-title" style={{ marginBottom: 0 }}>Packing List</div>
        <button className="btn btn--ghost btn--auto" onClick={() => navigate("packing")}>
          Open Packing List <IconArrowRight size={14} />
        </button>
      </div>
      <div className="card" data-tour="honeymoon-packing" style={{ marginBottom: "var(--sp-4)" }}>
        {packing.length === 0 ? (
          <EmptyState icon={<IconPacking size={24} />} title="Nothing packed yet" sub='Add an item tagged "Honeymoon" from the Packing List screen.' />
        ) : (
          <div className="taskgroup__card" style={{ boxShadow: "none", border: "none", padding: 0 }}>
            {packing.map((p) => (
              <div key={p.id} className="task">
                <Checkbox
                  checked={p.packed}
                  onChange={() => updatePacking(p.id, { packed: !p.packed })}
                  label={p.packed ? `Mark ${p.item || "item"} as not packed` : `Mark ${p.item || "item"} as packed`}
                />
                <span className="task__body">
                  <span className="task__title" style={p.packed ? { textDecoration: "line-through", opacity: 0.6 } : undefined}>
                    {p.item || "Untitled item"}
                  </span>
                  {p.assignedTo && <span className="task__meta"><span className="muted fs-13">{p.assignedTo}</span></span>}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="love-divider" />

      <div className="spread" style={{ marginBottom: 12 }}>
        <div className="section-title" style={{ marginBottom: 0 }}>Accommodation</div>
        <button className="btn btn--ghost btn--auto" onClick={() => navigate("accommodation")}>
          Open Accommodation <IconArrowRight size={14} />
        </button>
      </div>
      <div className="card" data-tour="honeymoon-accommodation" style={{ marginBottom: 0 }}>
        {accommodation.length === 0 ? (
          <EmptyState icon={<IconAccommodation size={24} />} title="No bookings yet" sub='Add a booking tagged "Honeymoon" from the Accommodation screen.' />
        ) : (
          <div className="expense-list">
            {accommodation.map((a) => (
              <div key={a.id} className="task">
                <span className="task__body">
                  <span className="task__title">{a.accommodationName || "Untitled booking"}</span>
                  <span className="task__meta">
                    <span className="muted fs-13">
                      {a.checkInDate && isValidISO(a.checkInDate) ? format(fromISO(a.checkInDate), "MMM d") : ""}
                      {a.checkOutDate && isValidISO(a.checkOutDate) ? ` – ${format(fromISO(a.checkOutDate), "MMM d, yyyy")}` : ""}
                      {a.roomNumber ? ` · Room ${a.roomNumber}` : ""}
                    </span>
                  </span>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
