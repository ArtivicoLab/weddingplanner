// Add/edit sheet for a single Wedding Party member.
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { Segmented } from "../../components/Segmented";
import { useWeddingParty } from "../../stores/useWeddingParty";
import { useSettings } from "../../stores/useSettings";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import type { WeddingSide } from "../../lib/types";

interface Props {
  open: boolean;
  memberId: string | null;
  onClose: () => void;
}

export function WeddingPartySheet({ open, memberId, onClose }: Props) {
  const { items: members, add, update, remove } = useWeddingParty();
  const { partyRoles } = useSettings();
  const { show } = useToast();

  const editing = useMemo(() => (memberId ? members.find((m) => m.id === memberId) ?? null : null), [memberId, members]);

  const [role, setRole] = useState("");
  const [name, setName] = useState("");
  const [side, setSide] = useState<WeddingSide>("Bride");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [duties, setDuties] = useState("");
  const [giftIdea, setGiftIdea] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setRole(editing.role);
      setName(editing.name);
      setSide(editing.side);
      setPhone(editing.phone);
      setEmail(editing.email);
      setDuties(editing.duties);
      setGiftIdea(editing.giftIdea);
      setNotes(editing.notes);
    } else {
      setRole(partyRoles[0] ?? "");
      setName("");
      setSide("Bride");
      setPhone("");
      setEmail("");
      setDuties("");
      setGiftIdea("");
      setNotes("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, memberId]);

  const canSave = name.trim() !== "";

  function save() {
    if (!canSave) return;
    const patch = {
      role,
      name: name.trim(),
      side,
      phone: phone.trim(),
      email: email.trim(),
      duties,
      giftIdea,
      notes,
    };
    if (editing) update(editing.id, patch);
    else add(patch);
    onClose();
  }

  async function handleDelete() {
    if (!editing) return;
    const ok = await confirmDialog({
      title: `Remove ${editing.name || "this member"}?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(editing.id);
    show({ message: "Removed from wedding party" });
    onClose();
  }

  return (
    <BottomSheet open={open} title={editing ? "Edit Member" : "Add Member"} onClose={onClose}>
      <div className="field">
        <label className="field__label" htmlFor="party-role">Role</label>
        <select id="party-role" className="select" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">No role</option>
          {partyRoles.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label">Side</label>
        <Segmented
          options={[
            { value: "Bride", label: "Bride" },
            { value: "Groom", label: "Groom" },
          ]}
          value={side}
          onChange={(v) => setSide(v as WeddingSide)}
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="party-name">Name</label>
        <input id="party-name" className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="party-phone">Phone</label>
          <input id="party-phone" className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="party-email">Email</label>
          <input id="party-email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="party-duties">Duties</label>
        <textarea id="party-duties" className="textarea" value={duties} onChange={(e) => setDuties(e.target.value)} placeholder="What they're helping with" />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="party-gift">Gift idea</label>
        <input id="party-gift" className="input" value={giftIdea} onChange={(e) => setGiftIdea(e.target.value)} />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="party-notes">Notes</label>
        <textarea id="party-notes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      <button className={`btn btn--primary${editing ? " btn--stack" : ""}`} onClick={save} disabled={!canSave}>
        {editing ? "Save Changes" : "Add Member"}
      </button>
      {editing && (
        <button className="btn btn--danger" onClick={handleDelete}>Remove Member</button>
      )}
    </BottomSheet>
  );
}
