// Standalone Guests page: every guest for the wedding, grouped by table for
// whichever occasion (Reception/Rehearsal) is toggled on — mirroring how the
// Seating page itself organizes people, so "Head Table" here and "Head
// Table" on the floor plan read as the same concept. Anyone not yet placed
// for the active occasion lands in its own "Needs a seat" group with a quick
// assign-seat action. Seat/table CRUD itself still lives on Seating; this
// page is about the guest list, who's where, and RSVP/meal/invite tracking.
import { useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { Checkbox } from "../../components/Checkbox";
import { PageTourButton } from "../../components/PageTourButton";
import { BottomSheet } from "../../components/BottomSheet";
import { Segmented } from "../../components/Segmented";
import { IconGuests, IconPlus, IconSeat, IconSearch, IconUpload } from "../../components/icons";
import { useGuests } from "../../stores/useGuests";
import { useRooms } from "../../stores/useRooms";
import { useToast } from "../../stores/useToast";
import { onActivateKey } from "../../lib/a11y";
import { hashColor, initials, PICKABLE_CATEGORY_COLORS, RSVP_COLOR, RSVP_LABEL } from "../../lib/ui";
import type { Guest, Room } from "../../lib/types";
import { GuestSheet } from "./GuestSheet";
import { GuestCsvImportSheet } from "./GuestCsvImportSheet";

type SeatingOccasion = "Reception" | "Rehearsal";

function roomIdField(occasion: SeatingOccasion): "receptionRoomId" | "rehearsalRoomId" {
  return occasion === "Reception" ? "receptionRoomId" : "rehearsalRoomId";
}
function seatIndexField(occasion: SeatingOccasion): "receptionSeatIndex" | "rehearsalSeatIndex" {
  return occasion === "Reception" ? "receptionSeatIndex" : "rehearsalSeatIndex";
}

export function GuestsScreen() {
  const { items: guests, add: addGuest, update: updateGuest } = useGuests();
  const { items: rooms } = useRooms();
  const { show: showToast } = useToast();

  const [occasion, setOccasion] = useState<SeatingOccasion>("Reception");
  const [search, setSearch] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [assignGuestId, setAssignGuestId] = useState<string | null>(null);
  const [csvImportOpen, setCsvImportOpen] = useState(false);

  const roomIdKey = roomIdField(occasion);
  const seatIndexKey = seatIndexField(occasion);
  const occasionRooms = useMemo(() => rooms.filter((r) => r.occasion === occasion), [rooms, occasion]);

  const q = search.trim().toLowerCase();
  function matchesSearch(g: Guest): boolean {
    if (!q) return true;
    return g.name.toLowerCase().includes(q) || g.notes.toLowerCase().includes(q);
  }

  const shownGuests = useMemo(() => guests.filter(matchesSearch), [guests, q]);

  function openAdd() {
    setEditId(null);
    setSheetOpen(true);
  }
  function openEdit(id: string) {
    setEditId(id);
    setSheetOpen(true);
  }

  const rsvpYes = guests.filter((g) => g.rsvp === "Yes").length;
  const rsvpPending = guests.filter((g) => g.rsvp === "Pending").length;
  const needSeat = guests.filter((g) => !g[roomIdKey]).length;

  const tableGroups = useMemo(
    () =>
      occasionRooms
        .map((room) => ({
          room,
          guests: shownGuests
            .filter((g) => g[roomIdKey] === room.id)
            .sort((a, b) => a[seatIndexKey] - b[seatIndexKey]),
        }))
        .filter((tg) => tg.guests.length > 0),
    [occasionRooms, shownGuests, roomIdKey, seatIndexKey]
  );

  const unseated = useMemo(() => shownGuests.filter((g) => !g[roomIdKey]), [shownGuests, roomIdKey]);

  const assignGuest = assignGuestId ? guests.find((g) => g.id === assignGuestId) ?? null : null;

  return (
    <div>
      <div className="spread" style={{ alignItems: "flex-start", gap: 12, marginBottom: "var(--sp-4)" }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>Guests</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Every guest, grouped by table.</p>
        </div>
        <PageTourButton />
      </div>

      {guests.length === 0 ? (
        <EmptyState
          icon={<IconGuests size={28} />}
          title="No guests yet"
          sub="Have a guest list with dozens or hundreds of names already? Import it as a CSV instead of typing each one in by hand."
        >
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
            <button className="btn btn--primary btn--auto" data-tour="guests-import" onClick={() => setCsvImportOpen(true)}>
              <IconUpload size={16} /> Import from CSV
            </button>
            <button className="btn btn--ghost btn--auto" onClick={openAdd}>
              <IconPlus size={16} /> Add one guest
            </button>
          </div>
        </EmptyState>
      ) : (
        <>
          <div className="stat-row" style={{ marginBottom: "var(--sp-4)" }} data-tour="guests-stats">
            <div className="card stat">
              <div className="k">Guests</div>
              <div className="v">{guests.length}</div>
            </div>
            <div className="card stat">
              <div className="k">RSVP Yes</div>
              <div className="v" style={{ color: RSVP_COLOR.Yes }}>{rsvpYes}</div>
            </div>
            <div className="card stat">
              <div className="k">RSVP Pending</div>
              <div className="v" style={{ color: RSVP_COLOR.Pending }}>{rsvpPending}</div>
            </div>
            <div className="card stat">
              <div className="k">Need a seat ({occasion})</div>
              <div className="v" style={needSeat > 0 ? { color: "var(--warn)" } : undefined}>{needSeat}</div>
            </div>
          </div>

          <div className="field" data-tour="guests-occasion">
            <label className="field__label">Seating for</label>
            <Segmented
              options={[
                { value: "Reception", label: "Reception" },
                { value: "Rehearsal", label: "Rehearsal" },
              ]}
              value={occasion}
              onChange={(v) => setOccasion(v as SeatingOccasion)}
            />
          </div>

          <div style={{ display: "flex", gap: 12, marginBottom: "var(--sp-4)", flexWrap: "wrap" }}>
            <div className="card" style={{ flex: "1 1 240px", padding: "var(--sp-2) var(--sp-4)" }}>
              <div className="searchbar">
                <IconSearch width={16} height={16} aria-hidden />
                <input
                  className="searchbar__input"
                  placeholder="Search guests or notes"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
            <button className="btn btn--primary btn--auto" data-tour="guests-add" onClick={openAdd}>
              <IconPlus size={16} /> Add Guest
            </button>
            <button className="btn btn--ghost btn--auto" data-tour="guests-import" onClick={() => setCsvImportOpen(true)}>
              <IconUpload size={16} /> Import CSV
            </button>
          </div>

          {shownGuests.length === 0 ? (
            <div className="card" style={{ textAlign: "center" }}>
              <p className="muted" style={{ marginBottom: q ? 12 : 0 }}>
                {q ? "No guests match that search." : "No guests yet."}
              </p>
              {q && (
                <button className="btn btn--ghost btn--auto" onClick={() => setSearch("")}>Clear search</button>
              )}
            </div>
          ) : (
            <div data-tour="guests-list">
              {tableGroups.map(({ room, guests: tableGuests }) => (
                <TableGroup key={room.id} room={room} guests={tableGuests} seatIndexKey={seatIndexKey} onOpenGuest={openEdit} />
              ))}

              {unseated.length > 0 && (
                <div className="tablegroup tablegroup--unseated">
                  <div className="tablegroup__head">
                    <span className="tablegroup__name">Needs a seat</span>
                    <span className="tablegroup__meta">{unseated.length} guest{unseated.length === 1 ? "" : "s"}</span>
                    <span className="tablegroup__time">Action needed</span>
                  </div>
                  <div className="tablegroup__rows">
                    {unseated.map((g) => (
                      <div key={g.id} className="task">
                        <button
                          className="guestrow__avatar"
                          style={{ background: hashColor(g.id, PICKABLE_CATEGORY_COLORS), border: "none", cursor: "pointer" }}
                          onClick={() => openEdit(g.id)}
                          aria-label={`Edit ${g.name || "guest"}`}
                        >
                          {initials(g.name)}
                        </button>
                        <button
                          className="task__body"
                          style={{ background: "none", border: "none", textAlign: "left", padding: 0, cursor: "pointer" }}
                          onClick={() => openEdit(g.id)}
                        >
                          <span className="task__title">{g.name || "Unnamed guest"}</span>
                          <span className="list__sub">
                            <span style={{ color: RSVP_COLOR[g.rsvp] }}>{RSVP_LABEL[g.rsvp]}</span>
                            {g.guestTag ? ` · ${g.guestTag}` : ""}
                          </span>
                        </button>
                        {occasionRooms.length > 0 && (
                          <button className="btn btn--ghost btn--auto" style={{ flex: "none" }} onClick={() => setAssignGuestId(g.id)}>
                            <IconSeat size={14} /> Assign seat
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      <GuestSheet
        open={sheetOpen}
        guestId={editId}
        onClose={() => setSheetOpen(false)}
      />

      <GuestCsvImportSheet
        open={csvImportOpen}
        onImport={(rows) => {
          for (const r of rows) {
            addGuest({
              name: r.name,
              ...(r.email ? { email: r.email } : {}),
              ...(r.phone ? { phone: r.phone } : {}),
              ...(r.rsvp ? { rsvp: r.rsvp } : {}),
              ...(r.mealPreference ? { mealPreference: r.mealPreference } : {}),
              ...(r.guestTag ? { guestTag: r.guestTag } : {}),
              ...(r.notes ? { notes: r.notes } : {}),
              ...(r.isChild !== undefined ? { isChild: r.isChild } : {}),
            });
          }
          setCsvImportOpen(false);
          showToast({
            message: `Imported ${rows.length} guest${rows.length === 1 ? "" : "s"} — head to Seating to assign tables.`,
          });
        }}
        onClose={() => setCsvImportOpen(false)}
      />

      <AssignSeatSheet
        open={!!assignGuestId}
        guest={assignGuest}
        rooms={occasionRooms}
        allGuests={guests}
        roomIdKey={roomIdKey}
        seatIndexKey={seatIndexKey}
        onAssign={(roomId, seatIndex) => {
          if (!assignGuest) return;
          updateGuest(assignGuest.id, { [roomIdKey]: roomId, [seatIndexKey]: seatIndex } as Partial<Guest>);
          const room = occasionRooms.find((r) => r.id === roomId);
          showToast({ message: `${assignGuest.name || "Guest"} seated at ${room?.name ?? "table"}, seat ${seatIndex + 1}` });
          setAssignGuestId(null);
        }}
        onClose={() => setAssignGuestId(null)}
      />
    </div>
  );
}

function TableGroup({
  room,
  guests,
  seatIndexKey,
  onOpenGuest,
}: {
  room: Room;
  guests: Guest[];
  seatIndexKey: "receptionSeatIndex" | "rehearsalSeatIndex";
  onOpenGuest: (id: string) => void;
}) {
  const statusLabel = guests.length >= room.seats ? `${room.seats} seats · full` : `${guests.length} of ${room.seats} seats`;

  return (
    <div className="tablegroup">
      <div className="tablegroup__head">
        <span className="tablegroup__name">{room.name || "Untitled table"}</span>
        <span className="tablegroup__meta">{statusLabel}</span>
      </div>
      <div className="tablegroup__rows">
        {guests.map((g) => (
          <div
            key={g.id}
            className="task"
            role="button"
            tabIndex={0}
            style={{ cursor: "pointer" }}
            onClick={() => onOpenGuest(g.id)}
            onKeyDown={onActivateKey(() => onOpenGuest(g.id))}
          >
            <span className="guestrow__avatar" style={{ background: hashColor(g.id, PICKABLE_CATEGORY_COLORS) }} aria-hidden>
              {initials(g.name)}
            </span>
            <span className="task__body">
              <span className="task__title">{g.name || "Unnamed guest"}</span>
              <span className="list__sub">
                <span style={{ color: RSVP_COLOR[g.rsvp] }}>{RSVP_LABEL[g.rsvp]}</span>
                {g.mealPreference ? ` · ${g.mealPreference}` : ""}
              </span>
            </span>
            <span className="pill" style={{ background: "var(--surface-2)", color: "var(--muted)", flex: "none" }}>
              Seat {g[seatIndexKey] + 1}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---- Quick-assign an unseated guest to any empty seat, without leaving the page ----
function AssignSeatSheet({
  open,
  guest,
  rooms,
  allGuests,
  roomIdKey,
  seatIndexKey,
  onAssign,
  onClose,
}: {
  open: boolean;
  guest: Guest | null;
  rooms: Room[];
  allGuests: Guest[];
  roomIdKey: "receptionRoomId" | "rehearsalRoomId";
  seatIndexKey: "receptionSeatIndex" | "rehearsalSeatIndex";
  onAssign: (roomId: string, seatIndex: number) => void;
  onClose: () => void;
}) {
  return (
    <BottomSheet open={open} onClose={onClose} title={guest ? `Seat ${guest.name || "this guest"}` : "Seat guest"}>
      {rooms.length === 0 && (
        <p className="muted fs-13">No tables set up yet for this occasion — add one from Seating first.</p>
      )}
      {rooms.map((room) => {
        const occupied = new Set(allGuests.filter((g) => g[roomIdKey] === room.id).map((g) => g[seatIndexKey]));
        const empty = Array.from({ length: room.seats }, (_, i) => i).filter((i) => !occupied.has(i));
        return (
          <div key={room.id} style={{ marginBottom: 14 }}>
            <div className="section-title" style={{ marginBottom: 6 }}>{room.name || "Untitled table"}</div>
            {empty.length === 0 ? (
              <p className="muted fs-13">Full</p>
            ) : (
              <div className="chip-row">
                {empty.map((i) => (
                  <button key={i} className="chip" onClick={() => onAssign(room.id, i)}>
                    Seat {i + 1}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </BottomSheet>
  );
}
