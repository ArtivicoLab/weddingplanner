// Standalone Guests page: every guest for the wedding, grouped by table for
// whichever occasion (Reception/Rehearsal) is toggled on — mirroring how the
// Seating page itself organizes people, so "Head Table" here and "Head
// Table" on the floor plan read as the same concept. Anyone invited but not
// yet placed for the active occasion lands in one of three groups by RSVP —
// Needs a seat (Yes, the only one with a quick Assign seat action), Awaiting
// RSVP (Pending), or Not attending (No) — rather than one undifferentiated
// bucket, since only someone actually attending needs seating at all. Seat/
// table CRUD itself still lives on Seating; this page is about the guest
// list, who's where, and RSVP/meal/invite tracking.
import { useEffect, useMemo, useRef, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { Checkbox } from "../../components/Checkbox";
import { Chip, ChipRow } from "../../components/Chip";
import { FilterPanel } from "../../components/FilterPanel";
import { PageTourButton } from "../../components/PageTourButton";
import { BottomSheet } from "../../components/BottomSheet";
import { Segmented } from "../../components/Segmented";
import { IconGuests, IconPlus, IconSeat, IconSearch, IconSwap, IconUpload, IconPrint, IconChevronDown, IconChevronUp, IconGiftGiven, IconMail, IconSaveTheDate } from "../../components/icons";
import { GuestTagChip, ChildChip } from "../../components/GuestTagChip";
import { useGuests } from "../../stores/useGuests";
import { useRooms } from "../../stores/useRooms";
import { useGiftsReceived } from "../../stores/useGiftsReceived";
import { useRegistry } from "../../stores/useRegistry";
import { useSettings } from "../../stores/useSettings";
import { useToast } from "../../stores/useToast";
import { onActivateKey } from "../../lib/a11y";
import { fromISO, format, isValidISO } from "../../lib/dates";
import { printWithTitle } from "../../lib/print";
import { giftGiverNameSet, guestGaveGift, guestTagColor, hashColor, initials, PICKABLE_CATEGORY_COLORS, RSVP_COLOR, RSVP_LABEL } from "../../lib/ui";
import type { Guest, Room } from "../../lib/types";
import { GuestSheet, hasGuestDraft } from "./GuestSheet";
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
  const { items: giftsReceived } = useGiftsReceived();
  const { items: registryItems } = useRegistry();
  const giftGiverNames = useMemo(
    () =>
      giftGiverNameSet([
        ...giftsReceived.map((g) => g.guestName),
        ...registryItems.filter((r) => r.status === "Purchased").map((r) => r.purchasedBy),
      ]),
    [giftsReceived, registryItems]
  );
  const { guestTags, partner1Name, partner2Name, weddingDate, venueName } = useSettings();
  const { show: showToast } = useToast();

  const [occasion, setOccasion] = useState<SeatingOccasion>("Reception");
  const [search, setSearch] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [assignGuestId, setAssignGuestId] = useState<string | null>(null);
  const [swapGuestId, setSwapGuestId] = useState<string | null>(null);
  const [csvImportOpen, setCsvImportOpen] = useState(false);
  // null = default state (only the first table open); once the guest taps
  // any header, or Expand/Collapse all, this becomes the explicit source of
  // truth. Reset to null on occasion switch (see Segmented's onChange) since
  // Reception/Rehearsal are a completely different set of table ids.
  const [openTables, setOpenTables] = useState<Set<string> | null>(null);
  const [tableStatusFilter, setTableStatusFilter] = useState<"" | "open" | "full">("");
  const [tableTagFilter, setTableTagFilter] = useState("");
  const [tableChildFilter, setTableChildFilter] = useState<"" | "children">("");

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

  // A reload (or just navigating away) mid-way through typing a new guest
  // used to lose the whole form — GuestSheet autosaves a draft to
  // sessionStorage as they type, so on (re)mount, if one's still sitting
  // there unsaved, reopen straight back into it instead of leaving it
  // orphaned until they happen to click Add Guest again. Guarded by a ref,
  // not just the empty dep array — StrictMode double-invokes mount effects
  // in dev, which would otherwise pop the toast twice.
  const draftCheckedRef = useRef(false);
  useEffect(() => {
    if (draftCheckedRef.current) return;
    draftCheckedRef.current = true;
    if (hasGuestDraft()) {
      setEditId(null);
      setSheetOpen(true);
      showToast({ message: "Picked up where you left off with your unsaved guest." });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rsvpYes = guests.filter((g) => g.rsvp === "Yes").length;
  const rsvpPending = guests.filter((g) => g.rsvp === "Pending").length;
  // Only guests actually invited to this occasion, AND actually attending,
  // can "need a seat" for it — most guests aren't invited to the Rehearsal at
  // all (so counting everyone without a rehearsalRoomId hugely overstated
  // this), and someone who declined or hasn't RSVP'd yet doesn't need a seat
  // either, they need their own separate follow-up, not a table.
  const needSeat = guests.filter((g) => g.invitedTo.includes(occasion) && !g[roomIdKey] && g.rsvp === "Yes").length;
  // Total empty seats across every table for this occasion — the mirror
  // image of "Need a seat": capacity still free, not people still waiting.
  // Computed from occasionRooms/guests directly (not tableGroups, which is
  // search-coupled) so it's an unfiltered total, same as the other stats.
  const totalOpenSeats = useMemo(() => {
    let count = 0;
    for (const room of occasionRooms) {
      const occupied = new Set(guests.filter((g) => g[roomIdKey] === room.id).map((g) => g[seatIndexKey]));
      count += room.seats - occupied.size;
    }
    return count;
  }, [occasionRooms, guests, roomIdKey, seatIndexKey]);

  // Every room for this occasion, whether it has guests or not — an empty
  // table is exactly the kind of thing "open seats" filtering exists to
  // surface. Search is the one exception: while actively searching for a
  // guest, tables with no matching guest still drop out, same as before.
  const tableGroups = useMemo(
    () =>
      occasionRooms
        .map((room) => {
          const seated = shownGuests
            .filter((g) => g[roomIdKey] === room.id)
            .sort((a, b) => a[seatIndexKey] - b[seatIndexKey]);
          const occupied = new Set(seated.map((g) => g[seatIndexKey]));
          const emptySeats = Array.from({ length: room.seats }, (_, i) => i)
            .filter((i) => !occupied.has(i))
            .map((i) => i + 1); // display 1-indexed, like every "Seat N" label elsewhere
          const childCount = seated.filter((g) => g.isChild).length;
          return { room, guests: seated, emptySeats, dominantTagLabels: dominantTags(seated), childCount };
        })
        .filter((tg) => !q || tg.guests.length > 0),
    [occasionRooms, shownGuests, roomIdKey, seatIndexKey, q]
  );

  const visibleTableGroups = useMemo(
    () =>
      tableGroups.filter((tg) => {
        if (tableStatusFilter === "open" && tg.emptySeats.length === 0) return false;
        if (tableStatusFilter === "full" && tg.emptySeats.length > 0) return false;
        if (tableTagFilter && !tg.dominantTagLabels.includes(tableTagFilter)) return false;
        if (tableChildFilter === "children" && tg.childCount === 0) return false;
        return true;
      }),
    [tableGroups, tableStatusFilter, tableTagFilter, tableChildFilter]
  );

  // Split by RSVP: only someone actually attending needs a seat at all.
  // Pending and Not attending get their own groups instead of being lumped
  // into "Needs a seat" — a decline or an unanswered invite isn't a seating
  // task, mixing them in there just makes the actionable group noisy.
  const unseatedInvited = useMemo(
    () => shownGuests.filter((g) => g.invitedTo.includes(occasion) && !g[roomIdKey]),
    [shownGuests, roomIdKey, occasion]
  );
  const needsSeatGuests = useMemo(() => unseatedInvited.filter((g) => g.rsvp === "Yes"), [unseatedInvited]);
  const pendingGuests = useMemo(() => unseatedInvited.filter((g) => g.rsvp === "Pending"), [unseatedInvited]);
  const notAttendingGuests = useMemo(() => unseatedInvited.filter((g) => g.rsvp === "No"), [unseatedInvited]);

  // Needs a seat, then Pending, then every table, then Not attending dead
  // last — it's the least relevant group to actually planning the seating
  // chart, so it sits below every table instead of competing with them for
  // attention at the top. allGroupIds' order IS the visual order, since
  // "whichever is first non-empty" is also what defaults to open — see
  // isTableOpen's allGroupIds[0] check.
  const allGroupIds = useMemo(() => {
    const ids: string[] = [];
    if (needsSeatGuests.length > 0) ids.push("needs-seat");
    if (pendingGuests.length > 0) ids.push("pending-rsvp");
    ids.push(...visibleTableGroups.map((tg) => tg.room.id));
    if (notAttendingGuests.length > 0) ids.push("not-attending");
    return ids;
  }, [visibleTableGroups, needsSeatGuests, pendingGuests, notAttendingGuests]);

  // Separate from tableGroups/needsSeatGuests above on purpose: those follow
  // the search box and the Table status/tag/Children filters, so printing
  // straight off them risks a seating chart that's silently missing tables
  // just because a filter happened to be on when Print was clicked. The
  // printed sheet always reflects everyone, every table, for whichever
  // occasion is toggled — same occasion the screen is currently showing.
  const printTableGroups = useMemo(
    () =>
      occasionRooms.map((room) => ({
        room,
        guests: guests.filter((g) => g[roomIdKey] === room.id).sort((a, b) => a[seatIndexKey] - b[seatIndexKey]),
      })),
    [occasionRooms, guests, roomIdKey, seatIndexKey]
  );
  const printNeedsSeatGuests = useMemo(
    () => guests.filter((g) => g.invitedTo.includes(occasion) && !g[roomIdKey] && g.rsvp === "Yes"),
    [guests, roomIdKey, occasion]
  );
  const hasWeddingDate = !!weddingDate && isValidISO(weddingDate);

  function isTableOpen(id: string): boolean {
    return openTables === null ? id === allGroupIds[0] : openTables.has(id);
  }
  function toggleTable(id: string) {
    setOpenTables((prev) => {
      const base = prev ?? new Set(allGroupIds[0] ? [allGroupIds[0]] : []);
      const next = new Set(base);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  const allTablesExpanded = allGroupIds.length > 0 && allGroupIds.every(isTableOpen);

  const assignGuest = assignGuestId ? guests.find((g) => g.id === assignGuestId) ?? null : null;
  const swapGuest = swapGuestId ? guests.find((g) => g.id === swapGuestId) ?? null : null;
  // Every other guest currently seated for this occasion, regardless of
  // their current RSVP — swapping is about untangling an existing physical
  // seat assignment, not about newly granting one, so the Attending-only
  // rule that gates Assign/Seat buttons doesn't apply here.
  const otherSeatedGuests = useMemo(
    () => guests.filter((g) => g.id !== swapGuestId && g[roomIdKey]),
    [guests, swapGuestId, roomIdKey]
  );

  function swapSeats(otherGuestId: string) {
    if (!swapGuest) return;
    const other = guests.find((g) => g.id === otherGuestId);
    if (!other) return;
    const mine = { room: swapGuest[roomIdKey], seat: swapGuest[seatIndexKey] };
    const theirs = { room: other[roomIdKey], seat: other[seatIndexKey] };
    updateGuest(swapGuest.id, { [roomIdKey]: theirs.room, [seatIndexKey]: theirs.seat } as Partial<Guest>);
    updateGuest(other.id, { [roomIdKey]: mine.room, [seatIndexKey]: mine.seat } as Partial<Guest>);
    const mineRoom = occasionRooms.find((r) => r.id === mine.room);
    const theirsRoom = occasionRooms.find((r) => r.id === theirs.room);
    showToast({
      message: `Swapped ${swapGuest.name || "guest"} (${theirsRoom?.name ?? "table"}, seat ${theirs.seat + 1}) with ${other.name || "guest"} (${mineRoom?.name ?? "table"}, seat ${mine.seat + 1})`,
    });
    setSwapGuestId(null);
  }

  return (
    <div>
      {/* Print isolation, same technique as WeddingDayGuideScreen's own Print
          button: everything else on the page hides during print, only
          .printable-guestlist stays visible. That block is built separately
          below (not "print the page as it currently looks") because most
          tables are collapsed on screen — a collapsed table renders no guest
          rows at all, so printing the visible DOM as-is would print empty
          tables. The dedicated block always renders every guest at every
          table regardless of what's expanded on screen.
          Gated on body[data-print-scope="guestlist"] (set by printWithTitle,
          see lib/print.ts), not just unconditionally on @media print: the
          Import Guests sheet's own printable example can be mounted at the
          same time as this screen (open it while on this page), and without
          the scope gate both blocks' "hide everything else, show me"
          rules would fire together and print on top of each other. */}
      <style>{`
        .printable-guestlist { position: absolute; left: -9999px; top: 0; width: 800px; }
        @media print {
          body[data-print-scope="guestlist"] * { visibility: hidden; }
          body[data-print-scope="guestlist"] .printable-guestlist,
          body[data-print-scope="guestlist"] .printable-guestlist * { visibility: visible; }
          /* .app__main/.app__col are position:relative on screen (containing
             block for the corner-flower decoration, unrelated to printing) —
             that becomes OUR containing block too otherwise, offset by the
             sidebar's own width since it's a flex sibling ahead of them.
             Neutralizing it here is safe: everything else is already
             visibility:hidden above, so nothing visible depends on it
             staying relative during print. position:fixed looked right in a
             flat screenshot but is a known-unreliable pattern in real
             paginated browser print/PDF output — plain absolute positioning
             against a corrected containing block is the robust fix. */
          .app__main, .app__col { position: static; }
          body[data-print-scope="guestlist"] .printable-guestlist { position: absolute; left: 0; top: 0; width: 100%; padding: 24px; }
        }
      `}</style>

      <div className="spread" style={{ alignItems: "flex-start", gap: 12, marginBottom: "var(--sp-4)" }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>Guests</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Every guest, grouped by table.</p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <PageTourButton />
          <button
            className="btn btn--primary btn--auto"
            onClick={() => {
              const names = [partner1Name, partner2Name].filter(Boolean).join(" & ") || "Wedding Planner";
              printWithTitle(`${names} Guest Seating List for ${occasion}`, "guestlist");
            }}
          >
            <IconPrint size={16} /> Print
          </button>
        </div>
      </div>

      {guests.length === 0 ? (
        <EmptyState
          icon={<IconGuests size={28} />}
          title="No guests yet"
          sub="Have a guest list with dozens or hundreds of names already? Import it from a file or pasted text instead of typing each one in by hand."
        >
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
            <button className="btn btn--primary btn--auto" data-tour="guests-import" onClick={() => setCsvImportOpen(true)}>
              <IconUpload size={16} /> Import Guests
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
            <div className="card stat stat--wm">
              <span className="stat__wmbox" aria-hidden><span className="stat__wm">{occasion}</span></span>
              <div className="k">Need a seat<span className="sr-only"> ({occasion})</span></div>
              <div className="v" style={needSeat > 0 ? { color: "var(--warn)" } : undefined}>{needSeat}</div>
            </div>
            <div className="card stat stat--wm">
              <span className="stat__wmbox" aria-hidden><span className="stat__wm">{occasion}</span></span>
              <div className="k">Open seats<span className="sr-only"> ({occasion})</span></div>
              <div className="v" style={totalOpenSeats > 0 ? { color: "var(--success)" } : undefined}>{totalOpenSeats}</div>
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
              onChange={(v) => {
                setOccasion(v as SeatingOccasion);
                setOpenTables(null);
              }}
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
              <IconUpload size={16} /> Import Guests
            </button>
          </div>

          {occasionRooms.length > 0 && (
            <FilterPanel
              activeCount={(tableStatusFilter ? 1 : 0) + (tableTagFilter ? 1 : 0) + (tableChildFilter ? 1 : 0)}
              dataTour="guests-table-filters"
            >
              <div className="field" style={{ marginBottom: 12 }}>
                <div className="field__label">Table status</div>
                <ChipRow>
                  <Chip active={!tableStatusFilter} onClick={() => setTableStatusFilter("")}>All</Chip>
                  <Chip
                    active={tableStatusFilter === "open"}
                    dotColor="var(--success)"
                    onClick={() => setTableStatusFilter((f) => (f === "open" ? "" : "open"))}
                  >
                    Open seats
                  </Chip>
                  <Chip
                    active={tableStatusFilter === "full"}
                    onClick={() => setTableStatusFilter((f) => (f === "full" ? "" : "full"))}
                  >
                    Full
                  </Chip>
                </ChipRow>
              </div>
              {guestTags.length > 0 && (
                <div className="field" style={{ marginBottom: 12 }}>
                  <div className="field__label">Mostly seated with</div>
                  <ChipRow>
                    <Chip active={!tableTagFilter} onClick={() => setTableTagFilter("")}>All</Chip>
                    {guestTags.map((tag) => (
                      <Chip
                        key={tag}
                        active={tableTagFilter === tag}
                        dotColor={guestTagColor(tag)}
                        onClick={() => setTableTagFilter((f) => (f === tag ? "" : tag))}
                      >
                        {tag}
                      </Chip>
                    ))}
                  </ChipRow>
                </div>
              )}
              <div className="field" style={{ marginBottom: 0 }}>
                <div className="field__label">Children</div>
                <ChipRow>
                  <Chip active={!tableChildFilter} onClick={() => setTableChildFilter("")}>All</Chip>
                  <Chip
                    active={tableChildFilter === "children"}
                    dotColor="var(--cat-teal)"
                    onClick={() => setTableChildFilter((f) => (f === "children" ? "" : "children"))}
                  >
                    Has children
                  </Chip>
                </ChipRow>
              </div>
            </FilterPanel>
          )}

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
              {allGroupIds.length > 1 && (
                <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
                  <button
                    className="btn btn--ghost btn--auto"
                    onClick={() => setOpenTables(allTablesExpanded ? new Set() : new Set(allGroupIds))}
                  >
                    {allTablesExpanded ? <IconChevronUp size={16} /> : <IconChevronDown size={16} />}
                    {allTablesExpanded ? "Collapse all" : "Expand all"}
                  </button>
                </div>
              )}

              {needsSeatGuests.length > 0 && (
                <UnseatedGroup
                  variant="action"
                  guests={needsSeatGuests}
                  giftGiverNames={giftGiverNames}
                  open={isTableOpen("needs-seat")}
                  onToggle={() => toggleTable("needs-seat")}
                  onOpenGuest={openEdit}
                  onAssignSeat={occasionRooms.length > 0 ? setAssignGuestId : undefined}
                />
              )}

              {pendingGuests.length > 0 && (
                <UnseatedGroup
                  variant="pending"
                  guests={pendingGuests}
                  giftGiverNames={giftGiverNames}
                  open={isTableOpen("pending-rsvp")}
                  onToggle={() => toggleTable("pending-rsvp")}
                  onOpenGuest={openEdit}
                />
              )}

              {visibleTableGroups.length === 0 && tableGroups.length > 0 && (
                <div className="card" style={{ textAlign: "center" }}>
                  <p className="muted" style={{ margin: 0 }}>No tables match this filter.</p>
                </div>
              )}

              {visibleTableGroups.map(({ room, guests: tableGuests, emptySeats, dominantTagLabels, childCount }) => (
                <TableGroup
                  key={room.id}
                  room={room}
                  guests={tableGuests}
                  emptySeats={emptySeats}
                  dominantTagLabels={dominantTagLabels}
                  childCount={childCount}
                  giftGiverNames={giftGiverNames}
                  seatIndexKey={seatIndexKey}
                  onOpenGuest={openEdit}
                  onSwapGuest={setSwapGuestId}
                  open={isTableOpen(room.id)}
                  onToggle={() => toggleTable(room.id)}
                />
              ))}

              {notAttendingGuests.length > 0 && (
                <UnseatedGroup
                  variant="declined"
                  guests={notAttendingGuests}
                  giftGiverNames={giftGiverNames}
                  open={isTableOpen("not-attending")}
                  onToggle={() => toggleTable("not-attending")}
                  onOpenGuest={openEdit}
                />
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
              // Every guest list is invited to the wedding itself; Reception
              // too, so an import lands where it's actually visible — the
              // RSVP-status groups and table lists are both scoped to
              // invitedTo, so a guest with none would otherwise import
              // successfully and then vanish, findable only in the raw
              // guest count at the top of the page.
              invitedTo: ["Wedding", "Reception"],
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
            message: `Imported ${rows.length} guest${rows.length === 1 ? "" : "s"}. Head to Seating to assign tables.`,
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

      <SwapSeatSheet
        open={!!swapGuestId}
        guest={swapGuest}
        candidates={otherSeatedGuests}
        occasionRooms={occasionRooms}
        roomIdKey={roomIdKey}
        seatIndexKey={seatIndexKey}
        onSwap={swapSeats}
        onClose={() => setSwapGuestId(null)}
      />

      {/* Off-screen normally (see the @media print block above), so this
          never affects normal scroll/layout — only appears when printing. */}
      <div className="printable-guestlist">
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700 }}>
            {partner1Name || "Partner 1"} & {partner2Name || "Partner 2"}
          </div>
          <p className="fs-13" style={{ margin: "4px 0 0" }}>
            Guest Seating List for {occasion}
            {hasWeddingDate ? ` · ${format(fromISO(weddingDate), "EEEE, MMMM d, yyyy")}` : ""}
            {venueName ? ` · ${venueName}` : ""}
          </p>
        </div>

        {printTableGroups.length === 0 ? (
          <p className="muted fs-13">No tables set up yet for {occasion}.</p>
        ) : (
          chunk(printTableGroups, 4).map((page, pageIndex, allPages) => (
            <div
              key={pageIndex}
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "0 28px",
                breakAfter: pageIndex < allPages.length - 1 ? "page" : "auto",
              }}
            >
              {page.map(({ room, guests: tableGuests }) => (
                <div key={room.id} style={{ marginBottom: 20, breakInside: "avoid" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "baseline",
                      marginBottom: 6,
                    }}
                  >
                    <span style={{ fontWeight: 700, fontSize: 17 }}>{room.name || "Untitled table"}</span>
                    <span className="muted" style={{ fontSize: 12.5 }}>{tableGuests.length} of {room.seats} seats</span>
                  </div>
                  {tableGuests.length === 0 ? (
                    <p className="muted" style={{ margin: 0, fontSize: 13 }}>No one seated here yet.</p>
                  ) : (
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                      <thead>
                        <tr>
                          <th style={{ border: "1px solid var(--ink)", padding: "4px 8px", fontSize: 12, textAlign: "left", width: 50 }}>Seat</th>
                          <th style={{ border: "1px solid var(--ink)", padding: "4px 8px", fontSize: 12, textAlign: "left" }}>Name</th>
                        </tr>
                      </thead>
                      <tbody>
                        {tableGuests.map((g) => (
                          <tr key={g.id}>
                            <td style={{ border: "1px solid var(--ink)", padding: "4px 8px", fontSize: 14, fontWeight: 700 }}>
                              {g[seatIndexKey] + 1}
                            </td>
                            <td style={{ border: "1px solid var(--ink)", padding: "4px 8px", fontSize: 14, fontWeight: 700 }}>
                              {g.name || "Unnamed guest"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              ))}
            </div>
          ))
        )}

        {printNeedsSeatGuests.length > 0 && (
          <div style={{ marginTop: 12, breakInside: "avoid" }}>
            <div style={{ fontWeight: 700, fontSize: 17, marginBottom: 6 }}>
              Not Yet Seated
            </div>
            <p style={{ margin: 0, fontSize: 14 }}>
              {printNeedsSeatGuests.map((g) => g.name || "Unnamed guest").join(", ")}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

type UnseatedVariant = "action" | "pending" | "declined";

const UNSEATED_VARIANT: Record<UnseatedVariant, { title: string; tag: string; tagColor: string; tagBg: string }> = {
  action: { title: "Needs a seat", tag: "Action needed", tagColor: "var(--warn)", tagBg: "var(--warn-soft)" },
  pending: { title: "Awaiting RSVP", tag: "Not yet confirmed", tagColor: "var(--accent-2)", tagBg: "var(--accent-2-soft)" },
  declined: { title: "Not attending", tag: "Declined", tagColor: "var(--muted)", tagBg: "var(--surface-2)" },
};

// Shared shell for the three "not seated" groups (Needs a seat / Awaiting
// RSVP / Not attending) — only "action" (actually attending) ever gets an
// Assign seat button, since seating someone who declined or hasn't answered
// yet doesn't make sense. Passing onAssignSeat is how the caller opts a
// variant into that button; the other two simply never pass it.
function UnseatedGroup({
  variant,
  guests,
  giftGiverNames,
  open,
  onToggle,
  onOpenGuest,
  onAssignSeat,
}: {
  variant: UnseatedVariant;
  guests: Guest[];
  giftGiverNames: Set<string>;
  open: boolean;
  onToggle: () => void;
  onOpenGuest: (id: string) => void;
  onAssignSeat?: (guestId: string) => void;
}) {
  const { update: updateGuest } = useGuests();
  const cfg = UNSEATED_VARIANT[variant];
  return (
    <div className="tablegroup tablegroup--unseated">
      <div
        className="tablegroup__head"
        role="button"
        tabIndex={0}
        aria-expanded={open}
        style={{ cursor: "pointer" }}
        onClick={onToggle}
        onKeyDown={onActivateKey(onToggle)}
      >
        <span className="tablegroup__name">{cfg.title}</span>
        <span className="tablegroup__meta">{guests.length} guest{guests.length === 1 ? "" : "s"}</span>
        <span className="tablegroup__time" style={{ color: cfg.tagColor, background: cfg.tagBg }}>{cfg.tag}</span>
        {open ? <IconChevronUp size={16} /> : <IconChevronDown size={16} />}
      </div>
      {open && (
        <div className="tablegroup__rows">
          {guests.map((g) => (
            <div key={g.id} className="task">
              <button
                className="guestrow__avatar"
                style={{ background: hashColor(g.id, PICKABLE_CATEGORY_COLORS), border: "none", cursor: "pointer" }}
                onClick={() => onOpenGuest(g.id)}
                aria-label={`Edit ${g.name || "guest"}`}
              >
                {initials(g.name)}
              </button>
              <span
                className="task__body"
                role="button"
                tabIndex={0}
                style={{ display: "block", textAlign: "left", cursor: "pointer" }}
                onClick={() => onOpenGuest(g.id)}
                onKeyDown={onActivateKey(() => onOpenGuest(g.id))}
              >
                <span className="task__title">
                  {g.name || "Unnamed guest"}
                  <button
                    type="button"
                    title={g.saveTheDateSent ? "Save the date sent, tap to undo" : "Save the date not sent yet, tap to mark sent"}
                    aria-label={
                      g.saveTheDateSent
                        ? `Save the date sent to ${g.name || "this guest"}, tap to undo`
                        : `Mark save the date sent to ${g.name || "this guest"}`
                    }
                    style={{
                      display: "inline-flex",
                      verticalAlign: -2,
                      marginLeft: 5,
                      border: "none",
                      background: "none",
                      padding: 0,
                      cursor: "pointer",
                      color: g.saveTheDateSent ? "var(--success)" : "var(--muted)",
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      updateGuest(g.id, { saveTheDateSent: !g.saveTheDateSent });
                    }}
                  >
                    <IconSaveTheDate size={13} aria-hidden />
                  </button>
                  {!g.invitationSent && (
                    <span
                      title={g.rsvp === "Yes" ? "Attending, but invitation not sent yet" : "Invitation not sent yet"}
                      style={{ display: "inline-flex", verticalAlign: -2, marginLeft: 5, color: g.rsvp === "Yes" ? "var(--alert)" : "var(--warn)" }}
                    >
                      <IconMail size={13} aria-hidden />
                      <span className="sr-only">{g.rsvp === "Yes" ? "Attending, but invitation not sent yet" : "Invitation not sent yet"}</span>
                    </span>
                  )}
                  {guestGaveGift(g.name, giftGiverNames) && (
                    <span title="Gave a gift" style={{ display: "inline-flex", verticalAlign: -2, marginLeft: 5, color: "var(--accent)" }}>
                      <IconGiftGiven size={13} aria-hidden />
                      <span className="sr-only">Gave a gift</span>
                    </span>
                  )}
                </span>
                <span className="list__sub">
                  <span style={{ color: RSVP_COLOR[g.rsvp] }}>{RSVP_LABEL[g.rsvp]}</span>
                  {" · "}
                  <GuestTagChip tag={g.guestTag} />
                  {g.isChild && (
                    <>
                      {" · "}
                      <ChildChip />
                    </>
                  )}
                </span>
              </span>
              {onAssignSeat && (
                <button className="btn btn--ghost btn--auto" style={{ flex: "none" }} onClick={() => onAssignSeat(g.id)}>
                  <IconSeat size={14} /> Assign seat
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// The tag(s) with the most seats at this table — rendered as actual colored
// label chips (see .dotchip usage below) rather than a sentence, so the
// table itself does the explaining instead of a qualifier word ("Mostly",
// "All") having to. Untagged guests are excluded from the count entirely (a
// table of blanks shouldn't claim to represent anyone). Two or more tags
// genuinely tied for the lead just render as multiple chips — precise,
// no "Mixed" catch-all needed.
function dominantTags(guests: Guest[]): string[] {
  const counts = new Map<string, number>();
  for (const g of guests) {
    if (!g.guestTag) continue;
    counts.set(g.guestTag, (counts.get(g.guestTag) ?? 0) + 1);
  }
  if (counts.size === 0) return [];

  const topCount = Math.max(...counts.values());
  return Array.from(counts.keys())
    .filter((tag) => counts.get(tag) === topCount)
    .sort((a, b) => a.localeCompare(b));
}

// ≤3 open seats: call out the exact numbers, so the user can jump straight
// to one without opening the table. More than that, a count reads faster.
function openSeatLabel(emptySeats: number[]): string {
  if (emptySeats.length <= 3) return `Seat${emptySeats.length > 1 ? "s" : ""} ${emptySeats.join(", ")} open`;
  return `${emptySeats.length} seats open`;
}

// Groups an array into fixed-size pages — used to lay out the printed
// seating list 4 tables (a 2x2 grid) per sheet of paper instead of one
// giant table per page, which was burning through far more paper than
// necessary for how much room a page actually has.
function chunk<T>(items: T[], size: number): T[][] {
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += size) pages.push(items.slice(i, i + size));
  return pages;
}

function TableGroup({
  room,
  guests,
  emptySeats,
  dominantTagLabels,
  childCount,
  giftGiverNames,
  seatIndexKey,
  onOpenGuest,
  onSwapGuest,
  open,
  onToggle,
}: {
  room: Room;
  guests: Guest[];
  emptySeats: number[];
  dominantTagLabels: string[];
  childCount: number;
  giftGiverNames: Set<string>;
  seatIndexKey: "receptionSeatIndex" | "rehearsalSeatIndex";
  onOpenGuest: (id: string) => void;
  onSwapGuest: (id: string) => void;
  open: boolean;
  onToggle: () => void;
}) {
  const { update: updateGuest } = useGuests();
  const seatCountLabel = `${guests.length} of ${room.seats} seats`;
  const hasOpenSeats = emptySeats.length > 0;
  const MAX_TAG_CHIPS = 3;
  const shownTags = dominantTagLabels.slice(0, MAX_TAG_CHIPS);
  const extraTags = dominantTagLabels.length - shownTags.length;

  return (
    <div className={`tablegroup${hasOpenSeats ? " tablegroup--open" : ""}`}>
      <div
        className="tablegroup__head"
        role="button"
        tabIndex={0}
        aria-expanded={open}
        style={{ cursor: "pointer" }}
        onClick={onToggle}
        onKeyDown={onActivateKey(onToggle)}
      >
        <span className="tablegroup__name">{room.name || "Untitled table"}</span>
        <span className="tablegroup__meta">{seatCountLabel}</span>
        <span className="tablegroup__trailing">
          {shownTags.map((tag) => (
            <span key={tag} className="pill" style={{ background: guestTagColor(tag), color: "#332639" }}>
              {tag}
            </span>
          ))}
          {extraTags > 0 && <span className="muted fs-12">+{extraTags}</span>}
          {childCount > 0 && (
            <span className="pill" style={{ background: "var(--cat-teal)", color: "#332639" }}>
              {childCount} {childCount === 1 ? "Child" : "Children"}
            </span>
          )}
          {hasOpenSeats && <span className="tablegroup__openbadge">{openSeatLabel(emptySeats)}</span>}
          {open ? <IconChevronUp size={16} /> : <IconChevronDown size={16} />}
        </span>
      </div>
      {open && (
        <div className="tablegroup__rows">
          {guests.length === 0 ? (
            <p className="muted fs-13" style={{ padding: "12px 0", margin: 0 }}>No one's seated here yet.</p>
          ) : (
            guests.map((g) => (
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
                  <span className="task__title">
                    {g.name || "Unnamed guest"}
                    <button
                      type="button"
                      title={g.saveTheDateSent ? "Save the date sent, tap to undo" : "Save the date not sent yet, tap to mark sent"}
                      aria-label={
                        g.saveTheDateSent
                          ? `Save the date sent to ${g.name || "this guest"}, tap to undo`
                          : `Mark save the date sent to ${g.name || "this guest"}`
                      }
                      style={{
                        display: "inline-flex",
                        verticalAlign: -2,
                        marginLeft: 5,
                        border: "none",
                        background: "none",
                        padding: 0,
                        cursor: "pointer",
                        color: g.saveTheDateSent ? "var(--success)" : "var(--muted)",
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        updateGuest(g.id, { saveTheDateSent: !g.saveTheDateSent });
                      }}
                    >
                      <IconSaveTheDate size={13} aria-hidden />
                    </button>
                    {!g.invitationSent && (
                      <span
                        title={g.rsvp === "Yes" ? "Attending, but invitation not sent yet" : "Invitation not sent yet"}
                        style={{ display: "inline-flex", verticalAlign: -2, marginLeft: 5, color: g.rsvp === "Yes" ? "var(--alert)" : "var(--warn)" }}
                      >
                        <IconMail size={13} aria-hidden />
                        <span className="sr-only">{g.rsvp === "Yes" ? "Attending, but invitation not sent yet" : "Invitation not sent yet"}</span>
                      </span>
                    )}
                    {guestGaveGift(g.name, giftGiverNames) && (
                      <span title="Gave a gift" style={{ display: "inline-flex", verticalAlign: -2, marginLeft: 5, color: "var(--accent)" }}>
                        <IconGiftGiven size={13} aria-hidden />
                        <span className="sr-only">Gave a gift</span>
                      </span>
                    )}
                  </span>
                  <span className="list__sub">
                    <span style={{ color: RSVP_COLOR[g.rsvp] }}>{RSVP_LABEL[g.rsvp]}</span>
                    {" · "}
                    <GuestTagChip tag={g.guestTag} />
                    {g.isChild && (
                      <>
                        {" · "}
                        <ChildChip />
                      </>
                    )}
                    {g.mealPreference ? ` · ${g.mealPreference}` : ""}
                  </span>
                </span>
                <span className="pill" style={{ background: "var(--surface-2)", color: "var(--muted)", flex: "none" }}>
                  Seat {g[seatIndexKey] + 1}
                </span>
                <button
                  className="icon-btn"
                  aria-label={`Swap seats with someone else for ${g.name || "this guest"}`}
                  title="Swap seats"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSwapGuest(g.id);
                  }}
                >
                  <IconSwap size={15} />
                </button>
              </div>
            ))
          )}
        </div>
      )}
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
        <p className="muted fs-13">No tables set up yet for this occasion. Add one from Seating first.</p>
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

// ---- Swap seats between two already-seated guests, without leaving the Guests page ----
function SwapSeatSheet({
  open,
  guest,
  candidates,
  occasionRooms,
  roomIdKey,
  seatIndexKey,
  onSwap,
  onClose,
}: {
  open: boolean;
  guest: Guest | null;
  candidates: Guest[];
  occasionRooms: Room[];
  roomIdKey: "receptionRoomId" | "rehearsalRoomId";
  seatIndexKey: "receptionSeatIndex" | "rehearsalSeatIndex";
  onSwap: (otherGuestId: string) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  useEffect(() => {
    if (!open) setSearch("");
  }, [open]);

  const q = search.trim().toLowerCase();
  const sorted = useMemo(() => {
    const filtered = q ? candidates.filter((g) => g.name.toLowerCase().includes(q)) : candidates;
    return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
  }, [candidates, q]);

  return (
    <BottomSheet open={open} onClose={onClose} title={guest ? `Swap seats with ${guest.name || "this guest"}` : "Swap seats"}>
      {guest && (
        <p className="muted fs-13" style={{ marginTop: -4, marginBottom: 12 }}>
          Currently at {occasionRooms.find((r) => r.id === guest[roomIdKey])?.name || "an untitled table"}, seat {guest[seatIndexKey] + 1}.
        </p>
      )}
      {candidates.length === 0 ? (
        <p className="muted fs-13">No other seated guests to swap with yet.</p>
      ) : (
        <>
          <div className="field">
            <div className="searchbar">
              <IconSearch width={16} height={16} aria-hidden />
              <input
                className="searchbar__input"
                placeholder="Search seated guests"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                autoFocus
              />
            </div>
          </div>
          {sorted.length === 0 ? (
            <p className="muted fs-13">No guests match that search.</p>
          ) : (
            <div className="guestlist">
              {sorted.map((g) => {
                const room = occasionRooms.find((r) => r.id === g[roomIdKey]);
                return (
                  <button
                    key={g.id}
                    className="guestrow"
                    style={{ border: "none", width: "100%", textAlign: "left", cursor: "pointer" }}
                    onClick={() => onSwap(g.id)}
                  >
                    <span className="guestrow__avatar" style={{ background: hashColor(g.id, PICKABLE_CATEGORY_COLORS) }}>
                      {initials(g.name)}
                    </span>
                    <span className="guestrow__body">
                      <div className="guestrow__name">{g.name || "Unnamed guest"}</div>
                      <div className="guestrow__meta">
                        {room?.name || "Untitled table"}, seat {g[seatIndexKey] + 1}
                        {" · "}
                        <GuestTagChip tag={g.guestTag} />
                        {g.isChild && (
                          <>
                            {" · "}
                            <ChildChip />
                          </>
                        )}
                      </div>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
    </BottomSheet>
  );
}
