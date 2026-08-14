// Shared internal view rendered by Engagement/BridalShower/Bachelorette —
// each hardcodes its own `occasion` and `title`. Not routed directly.
// Profile section uses useOccasionProfiles() (find-or-create, write-straight-
// through once it exists — same pattern as WeddingScreen). Guests/Tasks/
// Expenses sections are the existing collections filtered by `occasion`,
// with a real add path right on this page for each: TaskSheet/ExpenseSheet
// take an initialOccasion prop, GuestSheet an initialInvitedTo, so a new
// item lands pre-tagged instead of needing a second trip to Checklist/
// Budget/Guests to set the occasion by hand. Inviting an EXISTING guest
// goes through InviteGuestsSheet (a toggle list) instead — GuestSheet is
// only opened from here for a guest who doesn't exist yet at all.
import { useEffect, useMemo, useRef, useState } from "react";
import { Checkbox } from "../../components/Checkbox";
import { EmptyState } from "../../components/EmptyState";
import { PageTourButton } from "../../components/PageTourButton";
import { InviteGuestsSheet } from "../../components/InviteGuestsSheet";
import { IconArrowRight, IconBudget, IconGuests, IconPlus, IconTasks } from "../../components/icons";
import { useOccasionProfiles } from "../../stores/useOccasionProfiles";
import { useGuests } from "../../stores/useGuests";
import { useTasks } from "../../stores/useTasks";
import { useExpenses } from "../../stores/useExpenses";
import { useSettings } from "../../stores/useSettings";
import { navigate, routeQuery } from "../../router";
import { onActivateKey } from "../../lib/a11y";
import { dueLabel, fromISO, format, isValidISO, todayISO } from "../../lib/dates";
import { money, TASK_STATUS_COLOR, TASK_STATUS_LABEL } from "../../lib/ui";
import type { OccasionProfile } from "../../lib/types";
import { TaskSheet } from "../tasks/TaskSheet";
import { ExpenseSheet } from "../budget/ExpenseSheet";
import { GuestSheet } from "../guests/GuestSheet";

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

  const [inviteOpen, setInviteOpen] = useState(false);
  const [newGuestOpen, setNewGuestOpen] = useState(false);
  const [taskSheetOpen, setTaskSheetOpen] = useState(false);
  const [editTaskId, setEditTaskId] = useState<string | null>(null);
  const [expenseSheetOpen, setExpenseSheetOpen] = useState(false);
  const [editExpenseId, setEditExpenseId] = useState<string | null>(null);

  // A link elsewhere (Budget page's "Set budget"/"Open" pointer for this
  // occasion) can land here with ?focus=budget — a two-step guided glow
  // instead of leaving the couple to hunt for the field themselves. First
  // the read-only Budget stat tile down in Expenses (the thing that reads
  // as "your budget" at a glance), THEN the actual editable field up in
  // Overview (the only place a number can be typed) — so the eye is walked
  // from "here's your budget" to "here's where you change it," not dropped
  // straight onto a bare input with no context. Each glow is one-shot, off
  // again once it finishes. Runs once per real navigation here — App.tsx
  // keys <main> by route, so this remounts fresh every time, even Budget ->
  // here again.
  //
  // GLOW_DELAY_MS is a deliberate pause between calling scrollIntoView and
  // actually starting the glow class — without it, the glow's 1.8s clock
  // started in the same tick as a still-animating smooth scroll, so on a
  // page this long the element could be mid-transit (or the glow already
  // half faded) before it ever settled into view. This waits for the
  // scroll to realistically finish first, so the full glow duration is
  // spent stationary and actually visible.
  const GLOW_DELAY_MS = 500;
  const GLOW_DURATION_MS = 1800;
  const expensesStatRef = useRef<HTMLDivElement>(null);
  const budgetFieldRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (routeQuery().get("focus") !== "budget") return;
    const statEl = expensesStatRef.current;
    const fieldEl = budgetFieldRef.current;
    if (!statEl || !fieldEl) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    statEl.scrollIntoView({ behavior: "smooth", block: "center" });
    timers.push(
      setTimeout(() => statEl.classList.add("highlight-flash"), GLOW_DELAY_MS),
      setTimeout(() => {
        statEl.classList.remove("highlight-flash");
        fieldEl.scrollIntoView({ behavior: "smooth", block: "center" });
      }, GLOW_DELAY_MS + GLOW_DURATION_MS),
      setTimeout(
        () => fieldEl.classList.add("field--highlight"),
        GLOW_DELAY_MS + GLOW_DURATION_MS + GLOW_DELAY_MS
      ),
      setTimeout(
        () => fieldEl.classList.remove("field--highlight"),
        GLOW_DELAY_MS + GLOW_DURATION_MS + GLOW_DELAY_MS + GLOW_DURATION_MS
      )
    );
    return () => timers.forEach(clearTimeout);
  }, []);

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
        <ProfileCard profile={profile} icon={icon} budgetFieldRef={budgetFieldRef} onChange={(patch) => updateProfile(profile.id, patch)} />
      ) : (
        <ProfileSetupForm occasion={occasion} budgetFieldRef={budgetFieldRef} onCreate={(patch) => addProfile({ occasion, ...patch })} />
      )}

      <div className="love-divider" />

      <div className="spread" style={{ marginBottom: 12 }}>
        <div className="section-title" style={{ marginBottom: 0 }}>Guests</div>
        <button className="btn btn--ghost btn--auto" data-tour="occ-guests-invite" onClick={() => setInviteOpen(true)}>
          <IconPlus size={14} /> Invite Guests
        </button>
      </div>
      <div className="card" data-tour="occ-guests" style={{ marginBottom: "var(--sp-4)" }}>
        {guests.length === 0 ? (
          <EmptyState
            icon={<IconGuests size={24} />}
            title="No guests invited yet"
            sub={`Invite guests to "${title}" right here, or mark them invited from the main Guests screen.`}
          >
            <button className="btn btn--primary btn--auto" onClick={() => setInviteOpen(true)}>
              <IconPlus size={16} /> Invite Guests
            </button>
          </EmptyState>
        ) : (
          <>
            <p className="muted fs-13" style={{ marginTop: 0 }}>{guests.length} guest{guests.length === 1 ? "" : "s"} invited</p>
            <div className="chip-row">
              {guests.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className="chip"
                  onClick={() => navigate("guests")}
                >
                  {g.name || "Unnamed guest"}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="love-divider" />

      <div className="spread" style={{ marginBottom: 12, gap: 8, flexWrap: "wrap" }}>
        <div className="section-title" style={{ marginBottom: 0 }}>Tasks</div>
        <span style={{ display: "flex", gap: 8 }}>
          <button
            className="btn btn--primary btn--auto"
            data-tour="occ-tasks-add"
            onClick={() => {
              setEditTaskId(null);
              setTaskSheetOpen(true);
            }}
          >
            <IconPlus size={14} /> Add Task
          </button>
          <button
            className="btn btn--ghost btn--auto"
            onClick={() => navigate("tasks")}
          >
            Open Checklist <IconArrowRight size={14} />
          </button>
        </span>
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

      <div className="spread" style={{ marginBottom: 12, gap: 8, flexWrap: "wrap" }}>
        <div className="section-title" style={{ marginBottom: 0 }}>Expenses</div>
        <span style={{ display: "flex", gap: 8 }}>
        <button
          className="btn btn--primary btn--auto"
          data-tour="occ-expenses-add"
          onClick={() => {
            setEditExpenseId(null);
            setExpenseSheetOpen(true);
          }}
        >
          <IconPlus size={14} /> Add Expense
        </button>
        <button
          className="btn btn--ghost btn--auto"
          onClick={() => navigate("budget")}
        >
          Open Budget <IconArrowRight size={14} />
        </button>
        </span>
      </div>
      <div className="stat-row" data-tour="occ-expenses" style={{ marginBottom: 12 }}>
        <div className="card stat" ref={expensesStatRef}>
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
            sub={`Add an expense tagged "${title}" right here, or from the Budget screen.`}
          >
            <button
              className="btn btn--primary btn--auto"
              onClick={() => {
                setEditExpenseId(null);
                setExpenseSheetOpen(true);
              }}
            >
              <IconPlus size={16} /> Add Expense
            </button>
          </EmptyState>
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
                  onClick={() => {
                    setEditExpenseId(e.id);
                    setExpenseSheetOpen(true);
                  }}
                  onKeyDown={onActivateKey(() => {
                    setEditExpenseId(e.id);
                    setExpenseSheetOpen(true);
                  })}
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

      <InviteGuestsSheet
        open={inviteOpen}
        occasion={occasion}
        title={title}
        onAddNewGuest={() => {
          setInviteOpen(false);
          setNewGuestOpen(true);
        }}
        onClose={() => setInviteOpen(false)}
      />
      <GuestSheet
        open={newGuestOpen}
        guestId={null}
        initialInvitedTo={occasion}
        onClose={() => setNewGuestOpen(false)}
      />
      <TaskSheet
        open={taskSheetOpen}
        taskId={editTaskId}
        initialOccasion={occasion}
        onClose={() => setTaskSheetOpen(false)}
      />
      <ExpenseSheet
        open={expenseSheetOpen}
        expenseId={editExpenseId}
        initialOccasion={occasion}
        onClose={() => setExpenseSheetOpen(false)}
      />
    </div>
  );
}

function ProfileCard({
  profile,
  icon,
  budgetFieldRef,
  onChange,
}: {
  profile: OccasionProfile;
  icon: React.ReactNode;
  budgetFieldRef: React.RefObject<HTMLDivElement>;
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
      <div className="field" style={{ marginBottom: 0 }} ref={budgetFieldRef}>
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
  budgetFieldRef,
  onCreate,
}: {
  occasion: PlannerOccasion;
  budgetFieldRef: React.RefObject<HTMLDivElement>;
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
      <p className="muted fs-13" style={{ marginTop: 0 }}>Set up the basics, you can change these anytime.</p>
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
      <div className="field" ref={budgetFieldRef}>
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
