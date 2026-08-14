// Add/edit sheet for a single Speech.
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { GuestPicker } from "../../components/GuestPicker";
import { useSpeeches } from "../../stores/useSpeeches";
import { useGuests } from "../../stores/useGuests";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";

interface Props {
  open: boolean;
  speechId: string | null;
  onClose: () => void;
}

export function SpeechSheet({ open, speechId, onClose }: Props) {
  const { items: speeches, add, update, remove } = useSpeeches();
  const { items: guests } = useGuests();
  const { show } = useToast();

  const editing = useMemo(
    () => (speechId ? speeches.find((s) => s.id === speechId) ?? null : null),
    [speechId, speeches]
  );

  const [speaker, setSpeaker] = useState("");
  const [role, setRole] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setSpeaker(editing.speaker);
      setRole(editing.role);
      setNotes(editing.notes);
    } else {
      setSpeaker("");
      setRole("");
      setNotes("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, speechId]);

  const canSave = speaker.trim() !== "";

  function save() {
    if (!canSave) return;
    const patch = { speaker: speaker.trim(), role: role.trim(), notes };
    if (editing) {
      update(editing.id, patch);
    } else {
      const nextOrder = speeches.reduce((max, s) => Math.max(max, s.order), 0) + 1;
      add({ ...patch, order: nextOrder });
    }
    onClose();
  }

  async function handleDelete() {
    if (!editing) return;
    const ok = await confirmDialog({
      title: `Remove ${editing.speaker || "this speech"}?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Speech removed" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Speech" : "Add Speech"} onClose={onClose}>
      <GuestPicker guests={guests} label="Or pick from your guests" onPick={(g) => setSpeaker(g.name)} />
      <div className="field">
        <label className="field__label" htmlFor="speech-speaker">Speaker</label>
        <input id="speech-speaker" className="input" autoFocus value={speaker} onChange={(e) => setSpeaker(e.target.value)} placeholder="Name" />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="speech-role">Role</label>
        <input
          id="speech-role"
          className="input"
          list="speech-role-suggestions"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          placeholder="e.g. Best Man, Maid of Honor, MC"
        />
        <datalist id="speech-role-suggestions">
          <option value="MC" />
          <option value="Best Man" />
          <option value="Maid of Honor" />
          <option value="Mother of the Bride" />
          <option value="Mother of the Groom" />
          <option value="Father of the Bride" />
          <option value="Father of the Groom" />
          <option value="The Bride" />
          <option value="The Groom" />
          <option value="Officiant" />
          <option value="Reading" />
        </datalist>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="speech-notes">Draft / notes</label>
        <textarea id="speech-notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Outline, talking points…" />
      </div>

      <button className={`btn btn--primary${editing ? " btn--stack" : ""}`} onClick={save} disabled={!canSave}>
        {editing ? "Save Changes" : "Add Speech"}
      </button>
      {editing && (
        <button className="btn btn--danger" onClick={handleDelete}>Remove Speech</button>
      )}
    </BottomSheet>
  );
}
