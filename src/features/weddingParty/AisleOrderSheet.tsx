// Add/edit sheet for a single Aisle Order position — two role/name slots that
// walk together (a solo walker, e.g. the Officiant, just leaves side B blank).
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { GuestPicker } from "../../components/GuestPicker";
import { useAisleOrder } from "../../stores/useAisleOrder";
import { useGuests } from "../../stores/useGuests";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";

interface Props {
  open: boolean;
  positionId: string | null;
  onClose: () => void;
}

export function AisleOrderSheet({ open, positionId, onClose }: Props) {
  const { items: positions, add, update, remove } = useAisleOrder();
  const { items: guests } = useGuests();
  const { show } = useToast();

  const editing = useMemo(
    () => (positionId ? positions.find((p) => p.id === positionId) ?? null : null),
    [positionId, positions]
  );

  const [roleA, setRoleA] = useState("");
  const [nameA, setNameA] = useState("");
  const [roleB, setRoleB] = useState("");
  const [nameB, setNameB] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setRoleA(editing.roleA);
      setNameA(editing.nameA);
      setRoleB(editing.roleB);
      setNameB(editing.nameB);
      setNotes(editing.notes);
    } else {
      setRoleA("");
      setNameA("");
      setRoleB("");
      setNameB("");
      setNotes("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, positionId]);

  const canSave = nameA.trim() !== "" || nameB.trim() !== "" || notes.trim() !== "";

  function save() {
    if (!canSave) return;
    const patch = {
      roleA: roleA.trim(),
      nameA: nameA.trim(),
      roleB: roleB.trim(),
      nameB: nameB.trim(),
      notes,
    };
    if (editing) {
      update(editing.id, patch);
    } else {
      const nextOrder = positions.reduce((max, p) => Math.max(max, p.order), 0) + 1;
      add({ ...patch, order: nextOrder });
    }
    onClose();
  }

  async function handleDelete() {
    if (!editing) return;
    const ok = await confirmDialog({
      title: "Remove this position?",
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Removed from aisle order" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Position" : "Add Position"} onClose={onClose}>
      <GuestPicker guests={guests} label="Pick this side from your guests" onPick={(g) => setNameA(g.name)} />
      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="aisle-role-a">Role</label>
          <input id="aisle-role-a" className="input" value={roleA} onChange={(e) => setRoleA(e.target.value)} placeholder="e.g. Groomsman" />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="aisle-name-a">Name</label>
          <input id="aisle-name-a" className="input" autoFocus value={nameA} onChange={(e) => setNameA(e.target.value)} />
        </div>
      </div>

      <GuestPicker guests={guests} label="Pick this side from your guests" onPick={(g) => setNameB(g.name)} />
      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="aisle-role-b">Role (walking with)</label>
          <input id="aisle-role-b" className="input" value={roleB} onChange={(e) => setRoleB(e.target.value)} placeholder="e.g. Bridesmaid" />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="aisle-name-b">Name</label>
          <input id="aisle-name-b" className="input" value={nameB} onChange={(e) => setNameB(e.target.value)} placeholder="Leave blank for a solo walker" />
        </div>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="aisle-notes">Anyone else? / notes</label>
        <textarea id="aisle-notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      <button className={`btn btn--primary${editing ? " btn--stack" : ""}`} onClick={save} disabled={!canSave}>
        {editing ? "Save Changes" : "Add Position"}
      </button>
      {editing && (
        <button className="btn btn--danger" onClick={handleDelete}>Remove Position</button>
      )}
    </BottomSheet>
  );
}
