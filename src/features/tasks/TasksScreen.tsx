// Wedding Checklist: every task in one list, triaged into "Needs attention"
// (overdue), "Coming up" (due within a week), and "Scheduled" (everything
// further out) — tasks that are already Complete or Cancelled skip triage
// entirely. No event picker anymore (single wedding); an Occasion filter
// takes its place.
import { useEffect, useMemo, useState } from "react";
import { Chip, ChipRow } from "../../components/Chip";
import { Checkbox } from "../../components/Checkbox";
import { EmptyState } from "../../components/EmptyState";
import { FilterPanel } from "../../components/FilterPanel";
import { PageTourButton } from "../../components/PageTourButton";
import { IconPlus, IconSearch, IconTasks, IconChevronDown, IconChevronUp } from "../../components/icons";
import { TaskSheet } from "./TaskSheet";
import { useTasks } from "../../stores/useTasks";
import { onActivateKey } from "../../lib/a11y";
import { daysBetween, dueLabel, isOverdueISO, todayISO } from "../../lib/dates";
import { initials, PRIORITY_COLOR, PRIORITY_LABEL, TASK_STATUS_COLOR, TASK_STATUS_LABEL } from "../../lib/ui";
import { OCCASIONS, OCCASION_LABEL, PRIORITIES, TASK_STATUSES, type Occasion, type Priority, type Task, type TaskStatus } from "../../lib/types";
import { routeQuery } from "../../router";

type DueVariant = "overdue" | "tomorrow" | "soon" | "later";

function dueVariant(dueDate: string, today: string): DueVariant {
  if (!dueDate) return "later";
  if (isOverdueISO(dueDate, today)) return "overdue";
  const diff = daysBetween(today, dueDate);
  if (diff === 1) return "tomorrow";
  if (diff < 7) return "soon";
  return "later";
}

function byDueDate(a: Task, b: Task): number {
  if (!a.dueDate && !b.dueDate) return 0;
  if (!a.dueDate) return 1;
  if (!b.dueDate) return -1;
  return a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0;
}

export function TasksScreen() {
  const { items: tasks, update } = useTasks();

  function toggleComplete(t: Task) {
    update(t.id, { status: t.status === "Complete" ? "NotStarted" : "Complete" });
  }

  const [statusFilter, setStatusFilter] = useState<TaskStatus | "">("");
  const [priorityFilter, setPriorityFilter] = useState<Priority | "">("");
  const [occasionFilter, setOccasionFilter] = useState<Occasion | "" | "__all">("__all");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [doneOpen, setDoneOpen] = useState(false);

  function openAdd() {
    setEditId(null);
    setSheetOpen(true);
  }
  function openTask(id: string) {
    setEditId(id);
    setSheetOpen(true);
  }

  // A link elsewhere in the app (e.g. the Dashboard's upcoming-tasks list)
  // can land here pointed at one specific task via ?id=.
  useEffect(() => {
    const id = routeQuery().get("id");
    if (id && tasks.some((t) => t.id === id)) openTask(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeFilterCount =
    (statusFilter ? 1 : 0) + (priorityFilter ? 1 : 0) + (occasionFilter !== "__all" ? 1 : 0);
  const filtersActive = activeFilterCount > 0;

  const filtered = tasks.filter((t) => {
    if (statusFilter && t.status !== statusFilter) return false;
    if (priorityFilter && t.priority !== priorityFilter) return false;
    if (occasionFilter !== "__all" && t.occasion !== occasionFilter) return false;
    return true;
  });

  const today = todayISO();
  const showResolvedFlat = statusFilter === "Complete" || statusFilter === "Cancelled";
  const active = useMemo(
    () => filtered.filter((t) => t.status !== "Complete" && t.status !== "Cancelled"),
    [filtered]
  );
  // Completed tasks stay reachable at the bottom instead of vanishing the
  // moment they're checked off — collapsed by default so it doesn't compete
  // for attention with what's still active.
  const doneTasks = useMemo(() => filtered.filter((t) => t.status === "Complete"), [filtered]);

  const needsAttention = useMemo(
    () => active.filter((t) => dueVariant(t.dueDate, today) === "overdue").sort(byDueDate),
    [active, today]
  );
  const comingUp = useMemo(
    () => active.filter((t) => dueVariant(t.dueDate, today) === "tomorrow" || dueVariant(t.dueDate, today) === "soon").sort(byDueDate),
    [active, today]
  );
  const scheduled = useMemo(
    () => active.filter((t) => dueVariant(t.dueDate, today) === "later").sort(byDueDate),
    [active, today]
  );
  const dueTomorrowCount = useMemo(
    () => active.filter((t) => t.dueDate && daysBetween(today, t.dueDate) === 1).length,
    [active, today]
  );

  const subtitle =
    tasks.length === 0
      ? "Nothing tracked yet"
      : filtersActive
        ? `${filtered.length} of ${tasks.length} task${tasks.length === 1 ? "" : "s"} shown`
        : `${active.length} task${active.length === 1 ? "" : "s"} on your checklist`;

  return (
    <div>
      <div className="spread" style={{ alignItems: "flex-end", gap: 12, marginBottom: "var(--sp-4)" }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 0 }}>Checklist</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>{subtitle}</p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <PageTourButton />
          <button className="btn btn--primary btn--auto" data-tour="tasks-add" onClick={openAdd}>
            <IconPlus size={16} /> Add Task
          </button>
        </div>
      </div>

      {!showResolvedFlat && tasks.length > 0 && (
        <div className="triage" role="status" data-tour="tasks-triage">
          <span className="tri tri--hot">
            <span className="tri__dot" aria-hidden />
            {needsAttention.length} need attention
          </span>
          {dueTomorrowCount > 0 && (
            <span className="tri tri--soon">
              <span className="tri__dot" aria-hidden />
              {dueTomorrowCount} due tomorrow
            </span>
          )}
          <span className="tri tri--all">
            <span className="tri__dot" aria-hidden />
            {active.length} total
          </span>
        </div>
      )}

      <FilterPanel activeCount={activeFilterCount} dataTour="tasks-filters">
        <div className="field" style={{ marginBottom: 12 }}>
          <label className="field__label">Status</label>
          <ChipRow>
            {TASK_STATUSES.map((s) => (
              <Chip
                key={s}
                active={statusFilter === s}
                dotColor={TASK_STATUS_COLOR[s]}
                onClick={() => setStatusFilter((f) => (f === s ? "" : s))}
              >
                {TASK_STATUS_LABEL[s]}
              </Chip>
            ))}
          </ChipRow>
        </div>
        <div className="field" style={{ marginBottom: 12 }}>
          <label className="field__label">Priority</label>
          <ChipRow>
            {PRIORITIES.map((p) => (
              <Chip
                key={p}
                active={priorityFilter === p}
                dotColor={PRIORITY_COLOR[p]}
                onClick={() => setPriorityFilter((f) => (f === p ? "" : p))}
              >
                {PRIORITY_LABEL[p]}
              </Chip>
            ))}
          </ChipRow>
        </div>
        <div className="field" style={{ marginBottom: 0 }}>
          <label className="field__label">Occasion</label>
          <ChipRow>
            <Chip active={occasionFilter === "__all"} onClick={() => setOccasionFilter("__all")}>
              All
            </Chip>
            <Chip active={occasionFilter === ""} onClick={() => setOccasionFilter((f) => (f === "" ? "__all" : ""))}>
              General
            </Chip>
            {OCCASIONS.map((o) => (
              <Chip
                key={o}
                active={occasionFilter === o}
                onClick={() => setOccasionFilter((f) => (f === o ? "__all" : o))}
              >
                {OCCASION_LABEL[o]}
              </Chip>
            ))}
          </ChipRow>
        </div>
      </FilterPanel>

      {tasks.length === 0 ? (
        <EmptyState
          icon={<IconTasks size={28} />}
          title="No tasks yet"
          sub="Add your first task to start tracking what needs doing before the big day."
        >
          <button className="btn btn--primary btn--auto" onClick={openAdd}>
            <IconPlus size={16} /> Add Task
          </button>
        </EmptyState>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<IconSearch size={28} />}
          title="No tasks match these filters"
          sub="Try clearing a filter above to see more."
        />
      ) : showResolvedFlat ? (
        <div className="taskgroup" data-tour="tasks-list">
          <div className="taskgroup__head">
            <h2>{TASK_STATUS_LABEL[statusFilter as TaskStatus]}</h2>
            <span className="taskgroup__count">{filtered.length}</span>
          </div>
          <div className="taskgroup__card">
            {filtered.map((t) => (
              <TaskRow key={t.id} task={t} today={today} onOpen={() => openTask(t.id)} onToggleComplete={() => toggleComplete(t)} />
            ))}
          </div>
        </div>
      ) : active.length === 0 ? (
        <EmptyState
          icon={<IconTasks size={28} />}
          title="All caught up"
          sub="Every task matching these filters is already complete or cancelled."
        />
      ) : (
        <div data-tour="tasks-list">
          <TaskGroup title="Needs attention" hot tasks={needsAttention} today={today} onOpen={openTask} onToggleComplete={toggleComplete} />
          <TaskGroup title="Coming up" tasks={comingUp} today={today} onOpen={openTask} onToggleComplete={toggleComplete} />
          <TaskGroup title="Scheduled" tasks={scheduled} today={today} onOpen={openTask} onToggleComplete={toggleComplete} />
        </div>
      )}

      {!showResolvedFlat && doneTasks.length > 0 && (
        <section className="taskgroup" style={{ marginTop: "var(--sp-4)" }}>
          <div
            className="taskgroup__head"
            role="button"
            tabIndex={0}
            aria-expanded={doneOpen}
            style={{ cursor: "pointer" }}
            onClick={() => setDoneOpen((v) => !v)}
            onKeyDown={onActivateKey(() => setDoneOpen((v) => !v))}
          >
            <h2>Done</h2>
            <span style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
              <span className="taskgroup__count">{doneTasks.length}</span>
              {doneOpen ? <IconChevronUp size={16} /> : <IconChevronDown size={16} />}
            </span>
          </div>
          {doneOpen && (
            <div className="taskgroup__card">
              {doneTasks.map((t) => (
                <TaskRow key={t.id} task={t} today={today} onOpen={() => openTask(t.id)} onToggleComplete={() => toggleComplete(t)} />
              ))}
            </div>
          )}
        </section>
      )}

      <TaskSheet open={sheetOpen} taskId={editId} onClose={() => setSheetOpen(false)} />
    </div>
  );
}

function TaskGroup({
  title,
  hot,
  tasks,
  today,
  onOpen,
  onToggleComplete,
}: {
  title: string;
  hot?: boolean;
  tasks: Task[];
  today: string;
  onOpen: (id: string) => void;
  onToggleComplete: (task: Task) => void;
}) {
  if (tasks.length === 0) return null;
  return (
    <section className="taskgroup">
      <div className={`taskgroup__head${hot ? " taskgroup__head--hot" : ""}`}>
        <h2>{title}</h2>
        <span className="taskgroup__count">{tasks.length}</span>
      </div>
      <div className={`taskgroup__card${hot ? " taskgroup__card--hot" : ""}`}>
        {tasks.map((t) => (
          <TaskRow key={t.id} task={t} today={today} onOpen={() => onOpen(t.id)} onToggleComplete={() => onToggleComplete(t)} />
        ))}
      </div>
    </section>
  );
}

function TaskRow({
  task,
  today,
  onOpen,
  onToggleComplete,
}: {
  task: Task;
  today: string;
  onOpen: () => void;
  onToggleComplete: () => void;
}) {
  const variant = dueVariant(task.dueDate, today);
  const isComplete = task.status === "Complete";
  return (
    <div className="task">
      <Checkbox
        checked={isComplete}
        onChange={onToggleComplete}
        label={isComplete ? `Mark "${task.task || "task"}" as not complete` : `Mark "${task.task || "task"}" as complete`}
      />
      <span
        className="task__body"
        role="button"
        tabIndex={0}
        style={{ cursor: "pointer" }}
        onClick={onOpen}
        onKeyDown={onActivateKey(onOpen)}
      >
        <span className="task__title" style={isComplete ? { textDecoration: "line-through", opacity: 0.6 } : undefined}>
          {task.task || "Untitled task"}
        </span>
        <span className="task__meta">
          <span className="pill" style={{ color: "var(--accent-text)", background: "var(--accent-soft)", border: "none" }}>
            {task.occasion ? OCCASION_LABEL[task.occasion] : "General"}
          </span>
          <span className="dotchip">
            <span className="dotchip__dot" style={{ background: TASK_STATUS_COLOR[task.status] }} />
            {TASK_STATUS_LABEL[task.status]}
          </span>
          <span className="dotchip">
            <span className="dotchip__dot" style={{ background: PRIORITY_COLOR[task.priority] }} />
            {PRIORITY_LABEL[task.priority]}
          </span>
        </span>
      </span>
      {task.assignedTo && (
        <span className="task__assignee">
          <span className="avatar" style={{ width: 24, height: 24, fontSize: 9.5 }}>{initials(task.assignedTo)}</span>
          <span className="task__assignee-name">{task.assignedTo}</span>
        </span>
      )}
      <span className={`taskdue taskdue--${variant}`}>{task.dueDate ? dueLabel(task.dueDate, today) : "No due date"}</span>
    </div>
  );
}
