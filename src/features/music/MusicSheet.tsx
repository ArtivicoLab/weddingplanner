// Add/edit sheet for a single MusicItem. `moment` is free text with a
// datalist of common suggestions, not a hard picklist.
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { useMusic } from "../../stores/useMusic";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { OCCASIONS, OCCASION_LABEL, type Occasion } from "../../lib/types";

interface Props {
  open: boolean;
  itemId: string | null;
  onClose: () => void;
}

const MOMENT_SUGGESTIONS = ["Processional", "First Dance", "Reception Open", "Last Dance"];

export function MusicSheet({ open, itemId, onClose }: Props) {
  const { items, add, update, remove } = useMusic();
  const { show } = useToast();

  const editing = useMemo(() => (itemId ? items.find((i) => i.id === itemId) ?? null : null), [itemId, items]);

  const [occasion, setOccasion] = useState<Occasion | "">("");
  const [moment, setMoment] = useState("");
  const [song, setSong] = useState("");
  const [artist, setArtist] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setOccasion(editing.occasion);
      setMoment(editing.moment);
      setSong(editing.song);
      setArtist(editing.artist);
      setNotes(editing.notes);
    } else {
      setOccasion("");
      setMoment("");
      setSong("");
      setArtist("");
      setNotes("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, itemId]);

  const canSave = song.trim() !== "";

  function save() {
    if (!canSave) return;
    const patch = {
      occasion,
      moment: moment.trim(),
      song: song.trim(),
      artist: artist.trim(),
      notes,
    };
    if (editing) update(editing.id, patch);
    else {
      // New songs land at the end of the play order — same next-slot
      // assignment as SpeechSheet's.
      const nextOrder = items.reduce((max, m) => Math.max(max, m.order), 0) + 1;
      add({ ...patch, order: nextOrder });
    }
    onClose();
  }

  async function handleDelete() {
    if (!editing) return;
    const ok = await confirmDialog({
      title: `Remove "${editing.song || "this song"}"?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Song removed" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Song" : "Add Song"} onClose={onClose}>
      <div className="field">
        <label className="field__label" htmlFor="music-occasion">Occasion</label>
        <select id="music-occasion" className="select" value={occasion} onChange={(e) => setOccasion(e.target.value as Occasion | "")}>
          <option value="">General</option>
          {OCCASIONS.map((o) => (
            <option key={o} value={o}>{OCCASION_LABEL[o]}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="music-moment">Moment</label>
        <input
          id="music-moment"
          className="input"
          list="music-moment-suggestions"
          value={moment}
          onChange={(e) => setMoment(e.target.value)}
          placeholder="e.g. Processional"
        />
        <datalist id="music-moment-suggestions">
          {MOMENT_SUGGESTIONS.map((m) => (
            <option key={m} value={m} />
          ))}
        </datalist>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="music-song">Song</label>
        <input id="music-song" className="input" autoFocus value={song} onChange={(e) => setSong(e.target.value)} />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="music-artist">Artist</label>
        <input id="music-artist" className="input" value={artist} onChange={(e) => setArtist(e.target.value)} />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="music-notes">Notes</label>
        <textarea id="music-notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      <button className={`btn btn--primary${editing ? " btn--stack" : ""}`} onClick={save} disabled={!canSave}>
        {editing ? "Save Changes" : "Add Song"}
      </button>
      {editing && (
        <button className="btn btn--danger" onClick={handleDelete}>Remove Song</button>
      )}
    </BottomSheet>
  );
}
