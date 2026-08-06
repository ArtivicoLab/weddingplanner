// Shared internal view rendered by Engagement/BridalShower/Bachelorette —
// each hardcodes its own `occasion` and `title`. Not routed directly.
// Profile section uses useOccasionProfiles() (find-or-create, write-straight-
// through once it exists — same pattern as WeddingScreen). Guests/Tasks/
// Expenses sections are the existing collections filtered by `occasion`;
// Tasks/Expenses stay read-mostly with a link out to the main Checklist/
// Budget screens for adding new items, since TaskSheet/ExpenseSheet don't
// support a default-occasion prop (checked both — see CLAUDE.md's Batch C
// brief).
import { useMemo, useState } from "react";
import { Checkbox } from "../../components/Checkbox";
import { EmptyState } from "../../components/EmptyState";
import { PageTourButton } from "../../components/PageTourButton";
import { IconArrowRight, IconBudget, IconGuests, IconTasks } from "../../components/icons";
import { useOccasionProfiles } from "../../stores/useOccasionProfiles";
import { useGuests } from "../../stores/useGuests";
import { useTasks } from "../../stores/useTasks";
import { useExpenses } from "../../stores/useExpenses";
import { useSettings } from "../../stores/useSettings";
import { navigate } from "../../router";
import { onActivateKey } from "../../lib/a11y";
import { dueLabel, fromISO, format, isValidISO, todayISO } from "../../lib/dates";
import { money, TASK_STATUS_COLOR, TASK_STATUS_LABEL } from "../../lib/ui";
import type { OccasionProfile } from "../../lib/types";

type PlannerOccasion = "Engagement" | "BridalShower" | "Bachelorette";

interface Props {
  occasion: PlannerOccasion;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
}

export function OccasionPlannerScreen({ occasion, title, subtitle, icon }: Props) {
  const { items: profiles, add: addProfile, update: updateProfile } = useOccasionProfiles();
  const { items: allGuests } = useGuests();
  const { items: allTasks, update: updateTask } = useTasks();
  const { items: allExpenses } = useExpenses();
  const { currency } = useSettings();

  const profile = useMemo(() => profiles.find((p) => p.occasion === occasion) ?? null, [profiles, occasion]);
  const guests = useMemo(() => allGuests.filter((g) => g.invitedTo.includes(occasion)), [allGuests, occasion]);
  const tasks = useMemo(() => allTasks.filter((t) => t.occasion === occasion), [allTasks, occasion]);
  const expenses = useMemo(() => allExpenses.filter((e) => e.occasion === occasion), [allExpenses, occasion]);
  const totalSpent = useMemo(() => expenses.reduce((a, e) => a + (e.amount || 0), 0), [expenses]);

  return (
    <div>
      <div className="spread" style={{ alignItems: "flex-start", gap: 12, marginBottom: "var(--sp-4)" }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>{title}</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>{subtitle}</p>
        </div>
        <PageTourButton />
      </div>

      <div className="section-title" style={{ marginTop: 0 }}>Overview</div>
      {profile ? (
        <ProfileCard profile={profile} icon={icon} onChange={(patch) => updateProfile(profile.id, patch)} />
      ) : (
        <ProfileSetupForm occasion={occasion} onCreate={(patch) => addProfile({ occasion, ...patch })} />
      )}

      <div className="love-divider" />

      <div className="spread" style={{ marginBottom: 12 }}>
        <div className="section-title" style={{ marginBottom: 0 }}>Guests</div>
      </div>
      <div className="card" data-tour="occ-guests" style={{ marginBottom: "var(--sp-4)" }}>
        {guests.length === 0 ? (
          <EmptyState
            icon={<IconGuests size={24} />}
            title="No guests invited yet"
            sub={`Mark guests as invited to "${title}" from the main Guests screen.`}
          />
        ) : (
          <>
            <p className="muted fs-13" style={{ marginTop: 0 }}>{guests.length} guest{guests.length === 1 ? "" : "s"} invited</p>
            <div className="chip-row">
              {guests.map((g) => (
                <span key={g.id} className="chip" style={{ cursor: "default" }}>{g.name || "Unnamed guest"}</span>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="love-divider" />

      <div className="spread" style={{ marginBottom: 12 }}>
        <div className="section-title" style={{ marginBottom: 0 }}>Tasks</div>
        <button
          className="btn btn--ghost btn--auto"
          onClick={() => navigate("tasks")}
        >
          Open Checklist <IconArrowRight size={14} />
        </button>
      </div>
      <div className="card" data-tour="occ-tasks" style={{ marginBottom: "var(--sp-4)" }}>
        {tasks.length === 0 ? (
          <EmptyState
            icon={<IconTasks size={24} />}
            title="No tasks yet"
            sub={`Add a task tagged "${title}" from the Checklist screen.`}
          />
        ) : (
          <div className="taskgroup__card" style={{ boxShadow: "none", border: "none", padding: 0 }}>
            {tasks.map((t) => {
              const today = todayISO();
              const isComplete = t.status === "Complete";
              return (
                <div key={t.id} className="task">
                  <Checkbox
                    checked={isComplete}
                    onChange={() => updateTask(t.id, { status: isComplete ? "NotStarted" : "Complete" })}
                    label={isComplete ? `Mark "${t.task || "task"}" as not complete` : `Mark "${t.task || "task"}" as complete`}
                  />
                  <span
                    className="task__body"
                    role="button"
                    tabIndex={0}
                    style={{ cursor: "pointer" }}
                    onClick={() => navigate("tasks", { id: t.id })}
                    onKeyDown={onActivateKey(() => navigate("tasks", { id: t.id }))}
                  >
                    <span className="task__title" style={isComplete ? { textDecoration: "line-through", opacity: 0.6 } : undefined}>
                      {t.task || "Untitled task"}
                    </span>
                    <span className="task__meta">
                      <span className="dotchip">
                        <span className="dotchip__dot" style={{ background: TASK_STATUS_COLOR[t.status] }} />
                        {TASK_STATUS_LABEL[t.status]}
                      </span>
                    </span>
                  </span>
                  {t.dueDate && <span className="muted fs-13">{dueLabel(t.dueDate, today)}</span>}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="love-divider" />

      <div className="spread" style={{ marginBottom: 12 }}>
        <div className="section-title" style={{ marginBottom: 0 }}>Expenses</div>
        <button
          className="btn btn--ghost btn--auto"
          onClick={() => navigate("budget")}
        >
          Open Budget <IconArrowRight size={14} />
        </button>
      </div>
      <div className="stat-row" data-tour="occ-expenses" style={{ marginBottom: 12 }}>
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
      <div className="card" style={{ marginBottom: 0 }}>
        {expenses.length === 0 ? (
          <EmptyState
            icon={<IconBudget size={24} />}
            title="No expenses logged yet"
            sub={`Add an expense tagged "${title}" from the Budget screen.`}
          />
        ) : (
          <div className="expense-list">
            {[...expenses]
              .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
              .map((e) => (
                <div
                  key={e.id}
                  className="task"
                  role="button"
                  tabIndex={0}
                  style={{ cursor: "pointer" }}
                  onClick={() => navigate("budget")}
                  onKeyDown={onActivateKey(() => navigate("budget"))}
                >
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
    </div>
  );
}

function ProfileCard({
  profile,
  icon,
  onChange,
}: {
  profile: OccasionProfile;
  icon: React.ReactNode;
  onChange: (patch: Partial<OccasionProfile>) => void;
}) {
  return (
    <div className="card" data-tour="occ-profile" style={{ marginBottom: "var(--sp-4)" }}>
      <div className="spread" style={{ alignItems: "flex-start", marginBottom: 4 }}>
        <div className="field-row" style={{ flex: 1, marginBottom: 0 }}>
          <div className="field">
            <label className="field__label" htmlFor="occ-date">Date</label>
            <input
              id="occ-date"
              type="date"
              className="input"
              value={profile.date}
              onChange={(e) => onChange({ date: e.target.value })}
            />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="occ-time">Time</label>
            <input
              id="occ-time"
              type="time"
              className="input"
              value={profile.time}
              onChange={(e) => onChange({ time: e.target.value })}
            />
          </div>
        </div>
        <span className="hub-card__ico" style={{ background: "var(--cat-rose)", flex: "none" }}>{icon}</span>
      </div>
      <div className="field">
        <label className="field__label" htmlFor="occ-venue">Venue</label>
        <input
          id="occ-venue"
          className="input"
          value={profile.venue}
          placeholder="e.g. The Garden Pavilion"
          onChange={(e) => onChange({ venue: e.target.value })}
        />
      </div>
      <div className="field">
        <label className="field__label" htmlFor="occ-theme">Theme</label>
        <input
          id="occ-theme"
          className="input"
          value={profile.theme}
          placeholder="e.g. Garden party, black tie"
          onChange={(e) => onChange({ theme: e.target.value })}
        />
      </div>
      <div className="field" style={{ marginBottom: 0 }}>
        <label className="field__label" htmlFor="occ-budget">Budget</label>
        <input
          id="occ-budget"
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          className="input"
          value={profile.budget || profile.budget === 0 ? String(profile.budget) : ""}
          onFocus={(e) => e.target.select()}
          onChange={(e) => onChange({ budget: Number(e.target.value) || 0 })}
        />
      </div>
    </div>
  );
}

function ProfileSetupForm({
  occasion,
  onCreate,
}: {
  occasion: PlannerOccasion;
  onCreate: (patch: { date: string; time: string; venue: string; theme: string; budget: number }) => void;
}) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [venue, setVenue] = useState("");
  const [theme, setTheme] = useState("");
  const [budget, setBudget] = useState("");

  function save() {
    onCreate({ date, time, venue, theme, budget: Number(budget) || 0 });
  }

  return (
    <div className="card" data-tour="occ-profile" style={{ marginBottom: "var(--sp-4)" }}>
      <p className="muted fs-13" style={{ marginTop: 0 }}>Set up the basics — you can change these anytime.</p>
      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor={`setup-date-${occasion}`}>Date</label>
          <input id={`setup-date-${occasion}`} type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="field">
          <label className="field__label" htmlFor={`setup-time-${occasion}`}>Time</label>
          <input id={`setup-time-${occasion}`} type="time" className="input" value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
      </div>
      <div className="field">
        <label className="field__label" htmlFor={`setup-venue-${occasion}`}>Venue</label>
        <input id={`setup-venue-${occasion}`} className="input" value={venue} placeholder="e.g. The Garden Pavilion" onChange={(e) => setVenue(e.target.value)} />
      </div>
      <div className="field">
        <label className="field__label" htmlFor={`setup-theme-${occasion}`}>Theme</label>
        <input id={`setup-theme-${occasion}`} className="input" value={theme} placeholder="e.g. Garden party, black tie" onChange={(e) => setTheme(e.target.value)} />
      </div>
      <div className="field" style={{ marginBottom: 0 }}>
        <label className="field__label" htmlFor={`setup-budget-${occasion}`}>Budget</label>
        <input
          id={`setup-budget-${occasion}`}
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
      <button className="btn btn--primary btn--stack" onClick={save}>Set Up</button>
    </div>
  );
}
