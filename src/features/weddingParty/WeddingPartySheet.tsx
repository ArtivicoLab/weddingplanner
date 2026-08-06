// Add/edit sheet for a single Wedding Party member.
import { useEffect, useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { GuestTagChip } from "../../components/GuestTagChip";
import { Segmented } from "../../components/Segmented";
import { IconClose, IconSearch } from "../../components/icons";
import { useWeddingParty } from "../../stores/useWeddingParty";
import { useGuests } from "../../stores/useGuests";
import { useRooms } from "../../stores/useRooms";
import { useSettings } from "../../stores/useSettings";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { hashColor, initials, PICKABLE_CATEGORY_COLORS, RSVP_COLOR, RSVP_LABEL } from "../../lib/ui";
import type { Guest, Room, WeddingSide } from "../../lib/types";

interface Props {
  open: boolean;
  memberId: string | null;
  onClose: () => void;
}

// A wedding party member still needs an RSVP and a real seat like anyone
// else — this reads it straight from the linked guest (live, not a cached
// copy) so it can never drift from what Seating/Guests actually show.
export function LinkedGuestStatus({ guest, rooms }: { guest: Guest; rooms: Room[] }) {
  function seatLine(occasion: "Reception" | "Rehearsal"): string | null {
    if (!guest.invitedTo.includes(occasion)) return null;
    const roomId = occasion === "Reception" ? guest.receptionRoomId : guest.rehearsalRoomId;
    const seatIndex = occasion === "Reception" ? guest.receptionSeatIndex : guest.rehearsalSeatIndex;
    if (!roomId) return `${occasion}: not yet seated`;
    const room = rooms.find((r) => r.id === roomId);
    return `${occasion}: ${room?.name || "a table"}, seat ${seatIndex + 1}`;
  }
  const seatLines = (["Reception", "Rehearsal"] as const).map(seatLine).filter((l): l is string => !!l);

  return (
    <div className="fs-13" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <span>
        RSVP <b style={{ color: RSVP_COLOR[guest.rsvp] }}>{RSVP_LABEL[guest.rsvp]}</b>
      </span>
      {seatLines.length === 0 ? (
        <span className="muted">Not invited to Reception or Rehearsal yet</span>
      ) : (
        seatLines.map((l) => (
          <span key={l} className="muted">{l}</span>
        ))
      )}
    </div>
  );
}

export function WeddingPartySheet({ open, memberId, onClose }: Props) {
  const { items: members, add, update, remove } = useWeddingParty();
  const { items: guests } = useGuests();
  const { items: rooms } = useRooms();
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
  // The actual link to a Guest record (see WeddingPartyMember's own doc
  // comment) — name/phone/email above still get filled in when picking one,
  // as a starting point a user can freely edit, but guestId is what keeps
  // RSVP and seat status live instead of frozen at pick time.
  const [guestId, setGuestId] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");

  useEffect(() => {
    if (!open) return;
    setPickerOpen(false);
    setPickerSearch("");
    if (editing) {
      setRole(editing.role);
      setName(editing.name);
      setSide(editing.side);
      setPhone(editing.phone);
      setEmail(editing.email);
      setDuties(editing.duties);
      setGiftIdea(editing.giftIdea);
      setNotes(editing.notes);
      setGuestId(editing.guestId);
    } else {
      setRole(partyRoles[0] ?? "");
      setName("");
      setSide("Bride");
      setPhone("");
      setEmail("");
      setDuties("");
      setGiftIdea("");
      setNotes("");
      setGuestId("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, memberId]);

  const linkedGuest = useMemo(() => (guestId ? guests.find((g) => g.id === guestId) ?? null : null), [guestId, guests]);

  // Excludes guests already linked to a DIFFERENT wedding party member —
  // the same real person shouldn't end up double-booked across two member
  // records — and, while editing, excludes nothing extra for the one
  // already linked here (still pickable, just redundant to re-pick).
  const filteredGuests = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    const linkedElsewhere = new Set(
      members.filter((m) => m.guestId && m.id !== editing?.id).map((m) => m.guestId)
    );
    const list = guests.filter((g) => !linkedElsewhere.has(g.id) && (!q || g.name.toLowerCase().includes(q)));
    return list.sort((a, b) => a.name.localeCompare(b.name));
  }, [guests, pickerSearch, members, editing]);

  function pickGuest(g: Guest) {
    setGuestId(g.id);
    setName(g.name);
    if (g.phone) setPhone(g.phone);
    if (g.email) setEmail(g.email);
    if (g.guestTag.startsWith("Bride")) setSide("Bride");
    else if (g.guestTag.startsWith("Groom")) setSide("Groom");
    setPickerOpen(false);
    setPickerSearch("");
    show({ message: `Linked to ${g.name || "guest"}` });
  }

  function unlinkGuest() {
    setGuestId("");
    show({ message: "Unlinked from guest" });
  }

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
      guestId,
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

      {guests.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          {linkedGuest ? (
            <div className="card" style={{ padding: 12, marginBottom: pickerOpen ? 10 : 0 }}>
              <div className="fs-13 txt-strong" style={{ marginBottom: 8 }}>
                Linked to {linkedGuest.name || "this guest"}
              </div>
              <LinkedGuestStatus guest={linkedGuest} rooms={rooms} />
              <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                <button type="button" className="btn btn--ghost btn--auto" onClick={() => setPickerOpen((v) => !v)}>
                  <IconSearch size={14} /> Change linked guest
                </button>
                <button type="button" className="btn btn--ghost btn--auto" onClick={unlinkGuest}>
                  <IconClose size={14} /> Unlink
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn--ghost btn--auto"
              onClick={() => setPickerOpen((v) => !v)}
            >
              <IconSearch size={14} /> {pickerOpen ? "Hide guest list" : "Pick from your guests"}
            </button>
          )}
          {pickerOpen && (
            <div className="card" style={{ marginTop: 10, padding: 12 }}>
              <div className="searchbar" style={{ marginBottom: 10 }}>
                <IconSearch width={16} height={16} aria-hidden />
                <input
                  className="searchbar__input"
                  placeholder="Search guests"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  autoFocus
                />
              </div>
              <div className="guestlist" style={{ maxHeight: 260, overflowY: "auto" }}>
                {filteredGuests.length === 0 ? (
                  <p className="muted fs-13">No guests match that search.</p>
                ) : (
                  filteredGuests.map((g) => (
                    <button
                      key={g.id}
                      className="guestrow"
                      style={{ border: "none", width: "100%", textAlign: "left", cursor: "pointer" }}
                      onClick={() => pickGuest(g)}
                    >
                      <span className="guestrow__avatar" style={{ background: hashColor(g.id, PICKABLE_CATEGORY_COLORS) }}>
                        {initials(g.name)}
                      </span>
                      <span className="guestrow__body">
                        <div className="guestrow__name">{g.name || "Unnamed guest"}</div>
                        <div className="guestrow__meta">
                          <GuestTagChip tag={g.guestTag} />
                        </div>
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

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
