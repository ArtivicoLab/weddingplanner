// Add / edit sheet for a single Checklist task. No Event select anymore
// (single-wedding app) — instead an Occasion select scopes a task to a
// specific part of the wedding, or "General" (occasion === "").
import { useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { GuestPicker } from "../../components/GuestPicker";
import { confirmDialog } from "../../stores/useConfirm";
import { useTasks } from "../../stores/useTasks";
import { useGuests } from "../../stores/useGuests";
import { useSettings } from "../../stores/useSettings";
import { PRIORITY_LABEL, TASK_STATUS_LABEL } from "../../lib/ui";
import { OCCASIONS, OCCASION_LABEL, PRIORITIES, TASK_STATUSES, type Occasion, type Priority, type TaskStatus } from "../../lib/types";

interface Props {
  open: boolean;
  taskId: string | null;
  initialDueDate?: string;
  initialOccasion?: Occasion | "";
  onClose: () => void;
}

export function TaskSheet({ open, taskId, initialDueDate, initialOccasion, onClose }: Props) {
  const { items: tasks, add, update, remove } = useTasks();
  const { items: guests } = useGuests();
  const { helpers } = useSettings();

  const editing = taskId !== null;
  const editingTask = editing ? tasks.find((t) => t.id === taskId) ?? null : null;

  const [task, setTask] = useState("");
  const [priority, setPriority] = useState<Priority>("Medium");
  const [status, setStatus] = useState<TaskStatus>("NotStarted");
  const [dueDate, setDueDate] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [occasion, setOccasion] = useState<Occasion | "">("");
  const [notes, setNotes] = useState("");

  // Reset fields on the open transition — never carry stale values into the
  // next time this form is shown.
  useMemo(() => {
    if (!open) return;
    if (editingTask) {
      setTask(editingTask.task);
      setPriority(editingTask.priority);
      setStatus(editingTask.status);
      setDueDate(editingTask.dueDate);
      setAssignedTo(editingTask.assignedTo);
      setOccasion(editingTask.occasion);
      setNotes(editingTask.notes);
    } else {
      setTask("");
      setPriority("Medium");
      setStatus("NotStarted");
      setDueDate(initialDueDate ?? "");
      setAssignedTo("");
      setOccasion(initialOccasion ?? "");
      setNotes("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, taskId, initialDueDate, initialOccasion]);

  const canSave = task.trim() !== "";

  function save() {
    if (!canSave) return;
    const patch = {
      task: task.trim(),
      priority,
      status,
      dueDate,
      assignedTo: assignedTo.trim(),
      occasion,
      notes,
    };
    if (editing && taskId) update(taskId, patch);
    else add(patch);
    onClose();
  }

  async function onDelete() {
    if (!taskId) return;
    const ok = await confirmDialog({
      title: "Delete this task?",
      message: `"${task || "This task"}" will be removed for good.`,
      confirmLabel: "Delete task",
      danger: true,
    });
    if (!ok) return;
    remove(taskId);
    onClose();
  }

  return (
    <BottomSheet open={open} onClose={onClose} title={editing ? "Edit task" : "New task"}>
      <div className="field">
        <label className="field__label" htmlFor="task-title">Task</label>
        <input
          id="task-title"
          className="input"
          autoFocus
          value={task}
          placeholder="What needs doing?"
          onChange={(e) => setTask(e.target.value)}
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="task-occasion">Occasion</label>
        <select
          id="task-occasion"
          className="select"
          value={occasion}
          onChange={(e) => setOccasion(e.target.value as Occasion | "")}
        >
          <option value="">General</option>
          {OCCASIONS.map((o) => (
            <option key={o} value={o}>{OCCASION_LABEL[o]}</option>
          ))}
        </select>
      </div>

      <div className="field-row" style={{ marginBottom: "var(--sp-4)" }}>
        <div className="field" style={{ marginBottom: 0 }}>
          <label className="field__label" htmlFor="task-priority">Priority</label>
          <select
            id="task-priority"
            className="select"
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>
            ))}
          </select>
        </div>
        <div className="field" style={{ marginBottom: 0 }}>
          <label className="field__label" htmlFor="task-status">Status</label>
          <select
            id="task-status"
            className="select"
            value={status}
            onChange={(e) => setStatus(e.target.value as TaskStatus)}
          >
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>{TASK_STATUS_LABEL[s]}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="task-due">Due date</label>
        <input
          id="task-due"
          type="date"
          className="input"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />
      </div>

      <GuestPicker guests={guests} label="Or pick from your guests" onPick={(g) => setAssignedTo(g.name)} />
      <div className="field">
        <label className="field__label" htmlFor="task-assigned">Assigned to</label>
        <input
          id="task-assigned"
          className="input"
          list="task-helpers-list"
          value={assignedTo}
          placeholder="Optional"
          onChange={(e) => setAssignedTo(e.target.value)}
        />
        <datalist id="task-helpers-list">
          {helpers.map((h) => (
            <option key={h} value={h} />
          ))}
        </datalist>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="task-notes">Notes</label>
        <textarea
          id="task-notes"
          className="textarea"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      <button className="btn btn--primary btn--stack" onClick={save} disabled={!canSave}>
        {editing ? "Save changes" : "Add task"}
      </button>
      {editing && (
        <button className="btn btn--danger" onClick={onDelete}>
          Delete task
        </button>
      )}
    </BottomSheet>
  );
}
