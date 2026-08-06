// Seating Chart — create rooms (tables/pods of seats), drag them into place on
// a floor-plan canvas, and place guests around the seats. Reception and
// Rehearsal are two independent seating charts (Room.occasion), toggled with
// a segmented control at the top instead of the old per-event picker. The
// guest record is the only source of truth for occupancy — for the active
// occasion that's Guest.receptionRoomId/receptionSeatIndex or
// Guest.rehearsalRoomId/rehearsalSeatIndex — no separate "seat" entity to
// keep in sync, so assigning a guest to a seat that already has an occupant
// just moves that occupant's own record (see lib/types.ts's Guest doc
// comment). lib/seating.ts needs no changes — pure geometry, never depended
// on any event/occasion concept.
//
// FloorPlanElements are a second, simpler kind of canvas item — venue
// landmarks (Dance Floor, DJ Booth, Bar, Cake Table, ...) with no seats, just
// a draggable position + icon + label. A sixth reference product's "Example
// Floor Plan" annotated a real venue layout with these alongside numbered
// guest tables, which Room can't express (a Room always has seats) — see
// TODO.md. Positioned/dragged the same way Rooms are, split by occasion the
// same way, rendered in their own pass alongside Rooms on the same canvas.
import { useMemo, useRef, useState } from "react";
import { useRooms } from "../../stores/useRooms";
import { useGuests } from "../../stores/useGuests";
import { useGiftsReceived } from "../../stores/useGiftsReceived";
import { useRegistry } from "../../stores/useRegistry";
import { useFloorPlanElements } from "../../stores/useFloorPlanElements";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { BottomSheet } from "../../components/BottomSheet";
import { Checkbox } from "../../components/Checkbox";
import { EmptyState } from "../../components/EmptyState";
import { GuestTagChip } from "../../components/GuestTagChip";
import { PageTourButton } from "../../components/PageTourButton";
import { Segmented } from "../../components/Segmented";
import {
  IconChevronDown,
  IconChevronUp,
  IconClose,
  IconGiftGiven,
  IconPlus,
  IconSeat,
  IconSwap,
  IconTrash,
  IconDanceFloor,
  IconDjBooth,
  IconBar,
  IconCakeTable,
  IconBuffetTable,
  IconWelcomeTable,
  IconGiftTable,
  IconEntrance,
  IconRestroom,
  IconFireExit,
  IconOutlet,
  IconFloorPlanOther,
  IconUpload,
} from "../../components/icons";
import { seatPositions } from "../../lib/seating";
import { formatTimeOfDay } from "../../lib/dates";
import { giftGiverNameSet, guestGaveGift, hashColor, PICKABLE_CATEGORY_COLORS } from "../../lib/ui";
import {
  FLOOR_PLAN_ELEMENT_KINDS,
  FLOOR_PLAN_ELEMENT_LABEL,
  type FloorPlanElement,
  type FloorPlanElementKind,
  type Guest,
  type Room,
  type RoomShape,
} from "../../lib/types";
import { GuestCsvImportSheet } from "../guests/GuestCsvImportSheet";

const FLOOR_PLAN_ICON: Record<FloorPlanElementKind, typeof IconDanceFloor> = {
  DanceFloor: IconDanceFloor,
  DjBooth: IconDjBooth,
  Bar: IconBar,
  CakeTable: IconCakeTable,
  BuffetTable: IconBuffetTable,
  WelcomeTable: IconWelcomeTable,
  GiftTable: IconGiftTable,
  Entrance: IconEntrance,
  Restroom: IconRestroom,
  FireExit: IconFireExit,
  Outlet: IconOutlet,
  Other: IconFloorPlanOther,
};

const DEFAULT_SEATS = 8;

type SeatingOccasion = "Reception" | "Rehearsal";
type RoomIdKey = "receptionRoomId" | "rehearsalRoomId";
type SeatIndexKey = "receptionSeatIndex" | "rehearsalSeatIndex";

function roomIdField(occasion: SeatingOccasion): RoomIdKey {
  return occasion === "Reception" ? "receptionRoomId" : "rehearsalRoomId";
}
function seatIndexField(occasion: SeatingOccasion): SeatIndexKey {
  return occasion === "Reception" ? "receptionSeatIndex" : "rehearsalSeatIndex";
}

// Cascades new rooms across the canvas instead of stacking them all on top
// of each other at a fixed default position. The walk's grid side grows on
// the same sqrt(count) schedule the canvas itself grows on (see the
// .seatcanvas minWidth/minHeight math), so the 50th or 300th "Add Room"
// keeps landing on open floor instead of cycling the same 3x3 spots forever.
function nextRoomPosition(count: number): { x: number; y: number } {
  const side = Math.max(3, Math.ceil(Math.sqrt(count + 1)));
  const col = count % side;
  const row = Math.floor(count / side);
  // Wider margins while the canvas is still at its small default size, so
  // edge cells don't clip; big canvases can afford to use more of the floor.
  const span = side <= 4 ? 68 : 84;
  const margin = (100 - span) / 2;
  return { x: margin + (col * span) / (side - 1), y: margin + (row * span) / (side - 1) };
}

// Same cascading idea as nextRoomPosition, but for landmarks — without this,
// every newly-added FloorPlanElement lands on the exact same fixed (50, 50)
// center point and perfectly overlaps whatever was added before it.
function nextElementPosition(count: number): { x: number; y: number } {
  const cols = 4;
  const rows = 4;
  const cell = count % (cols * rows);
  const generation = Math.floor(count / (cols * rows));
  const col = cell % cols;
  const row = Math.floor(cell / cols);
  const jitter = (generation % 4) * 2;
  return { x: 14 + col * 24 + jitter, y: 12 + row * 22 + jitter };
}

// ---- Preset layouts: pick one and the whole floor plan is placed for you ----
// Positions are percentages of the canvas, same coordinate space rooms use.
type LayoutKey = "banquet" | "classroom" | "ushape" | "headtable";

interface LayoutPreset {
  key: LayoutKey;
  label: string;
  description: string;
  shape: RoomShape;
  defaultTables: number;
  // Upper bound for the Tables input. Grid-style presets scale to venue-hall
  // size (a 3000-guest reception is ~300 tables of 10); the shaped ones
  // (Classroom rows, U-Shape) stay small because their geometry is a fixed
  // arrangement, not a repeating grid — a 300-table U isn't a real thing.
  maxTables: number;
  positions: (n: number) => { x: number; y: number; shape?: RoomShape; name?: string }[];
}

function gridPositions(n: number): { x: number; y: number }[] {
  // Columns track the same square-ish grid the canvas sizes itself for (see
  // the .seatcanvas minWidth/minHeight math) — uncapped, so a 300-table
  // banquet spreads over an 18-wide grid on a proportionally bigger canvas
  // instead of squeezing into 3 columns. Margins shrink once the grid (and
  // therefore the canvas) is big enough that edge tables can't clip.
  const cols = Math.max(1, Math.ceil(Math.sqrt(n)));
  const rows = Math.ceil(n / cols);
  const margin = cols <= 4 ? 16 : 8;
  const span = 100 - margin * 2;
  return Array.from({ length: n }, (_, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    return {
      x: cols === 1 ? 50 : margin + (c * span) / (cols - 1),
      y: rows === 1 ? 50 : margin + (r * span) / (rows - 1),
    };
  });
}

const LAYOUTS: LayoutPreset[] = [
  {
    key: "banquet",
    label: "Banquet",
    description: "Round tables in an even grid. Good for a reception dinner.",
    shape: "round",
    defaultTables: 6,
    maxTables: 400,
    positions: gridPositions,
  },
  {
    key: "classroom",
    label: "Classroom",
    description: "Rows of rectangular tables all facing the front.",
    shape: "rectangle",
    defaultTables: 6,
    maxTables: 12,
    positions: (n) => {
      const cols = 2;
      const rows = Math.ceil(n / cols);
      return Array.from({ length: n }, (_, i) => ({
        x: i % cols === 0 ? 28 : 72,
        y: rows === 1 ? 50 : 20 + ((Math.floor(i / cols)) * 60) / (rows - 1),
      }));
    },
  },
  {
    key: "ushape",
    label: "U-Shape",
    description: "Tables around three sides. Good for a rehearsal dinner.",
    shape: "rectangle",
    defaultTables: 5,
    maxTables: 12,
    positions: (n) => {
      // Walk the U: down the left edge, across the bottom, up the right edge.
      const side = Math.ceil(n / 3);
      const bottom = n - side * 2 > 0 ? n - side * 2 : 0;
      const out: { x: number; y: number }[] = [];
      for (let i = 0; i < side && out.length < n; i++) out.push({ x: 16, y: side === 1 ? 40 : 16 + (i * 56) / (side - 1) });
      for (let i = 0; i < bottom && out.length < n; i++) out.push({ x: bottom === 1 ? 50 : 30 + (i * 40) / (bottom - 1), y: 82 });
      for (let i = 0; i < side && out.length < n; i++) out.push({ x: 84, y: side === 1 ? 40 : 72 - (i * 56) / (side - 1) });
      return out;
    },
  },
  {
    key: "headtable",
    label: "Head Table + Rounds",
    description: "One long head table up front, round tables below.",
    shape: "round",
    defaultTables: 5,
    maxTables: 400,
    positions: (n) => {
      const rounds = Math.max(0, n - 1);
      // Remap the rounds' grid rows into the strip below the head table.
      // The strip starts at 24% no matter the scale: on the small default
      // canvas that clears the head table with room to spare, and on a big
      // canvas 24% is far below it anyway.
      const grid = gridPositions(rounds).map((p) => ({ ...p, y: 24 + ((p.y - 8) * 68) / 84 }));
      return [{ x: 50, y: 13, shape: "rectangle" as RoomShape, name: "Head Table" }, ...grid];
    },
  },
];

export function SeatingScreen() {
  const { items: rooms, add: addRoom, update: updateRoom, remove: removeRoom } = useRooms();
  const { items: guests, add: addGuest, update: updateGuest, remove: removeGuest } = useGuests();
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
  const {
    items: floorPlanElements,
    add: addElement,
    update: updateElement,
    remove: removeElement,
  } = useFloorPlanElements();
  const { show: showToast } = useToast();

  const [occasion, setOccasion] = useState<SeatingOccasion>("Reception");
  const [guestKeySort, setGuestKeySort] = useState<"number" | "name" | "table" | "arrival">("number");
  const roomIdKey = roomIdField(occasion);
  const seatIndexKey = seatIndexField(occasion);

  const canvasRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ roomId: string; x: number; y: number } | null>(null);
  const [elementDrag, setElementDrag] = useState<{ elementId: string; x: number; y: number } | null>(null);
  const [roomForm, setRoomForm] = useState<{ open: boolean; roomId: string | null }>({ open: false, roomId: null });
  const [elementForm, setElementForm] = useState<{ open: boolean; elementId: string | null }>({ open: false, elementId: null });
  const [layoutOpen, setLayoutOpen] = useState(false);
  const [addGuestOpen, setAddGuestOpen] = useState(false);
  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const [seatPicker, setSeatPicker] = useState<{ roomId: string; seatIndex: number } | null>(null);
  const [roomPicker, setRoomPicker] = useState<{ guestId: string } | null>(null);
  const [guestEditor, setGuestEditor] = useState<{ guestId: string } | null>(null);

  const occasionRooms = useMemo(() => rooms.filter((r) => r.occasion === occasion), [rooms, occasion]);
  const occasionElements = useMemo(
    () => floorPlanElements.filter((e) => e.occasion === occasion),
    [floorPlanElements, occasion]
  );
  const seatedGuests = useMemo(() => guests.filter((g) => g[roomIdKey]), [guests, roomIdKey]);
  // Most guests aren't invited to every occasion (Rehearsal is usually just
  // the wedding party), so the Guest Key and "seated for X" stat below only
  // consider guests actually invited to the active occasion — otherwise
  // Rehearsal reads as "4/500 seated," which looks broken when it's really
  // just that 496 people were never invited to it.
  const occasionGuests = useMemo(() => guests.filter((g) => g.invitedTo.includes(occasion)), [guests, occasion]);
  const occasionSeatedCount = useMemo(() => occasionGuests.filter((g) => g[roomIdKey]).length, [occasionGuests, roomIdKey]);
  // Only an attending guest can occupy a seat — Pending or Declined isn't a
  // real placement yet, so the "pick any guest for this seat" picker offers
  // this narrower list instead of everyone.
  const attendingGuests = useMemo(() => guests.filter((g) => g.rsvp === "Yes"), [guests]);

  // Everyone already sitting at the target table, so the seat picker can
  // show "who's already here" alongside the candidate list — with a quick
  // Move or Unseat action per person right there, instead of closing this
  // sheet, hunting down that guest elsewhere, and reopening a different one
  // just to rearrange the table you're already looking at.
  const seatPickerRoomGuests = useMemo(() => {
    if (!seatPicker) return [];
    return guests
      .filter((g) => g[roomIdKey] === seatPicker.roomId)
      .sort((a, b) => a[seatIndexKey] - b[seatIndexKey]);
  }, [seatPicker, guests, roomIdKey, seatIndexKey]);
  // Every distinct tag among them, derived from the same roster above — a
  // guest's tag matters when deciding who fits next to them, not just who's
  // available. Untagged occupants don't contribute a blank chip here, same
  // exclusion rule GuestsScreen's own table composition labels use.
  const seatPickerRoomTags = useMemo(() => {
    const tags = seatPickerRoomGuests.filter((g) => g.guestTag).map((g) => g.guestTag);
    return Array.from(new Set(tags)).sort((a, b) => a.localeCompare(b));
  }, [seatPickerRoomGuests]);

  // Every guest gets a stable global number (order they were added) — the
  // canvas shows just the number so seats stay clean and readable; the Guest
  // Key below maps each number back to a name. Derived, never stored.
  const guestNumber = useMemo(() => {
    const ordered = [...guests].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
    return new Map(ordered.map((g, i) => [g.id, i + 1]));
  }, [guests]);

  // Guest Key's own sort, independent of guestNumber (which still governs
  // the canvas seat labels) — Table and Arrival matter most on the day
  // itself: a coordinator scanning for "who's not here yet" reads far
  // faster sorted by arrival time than by whatever order guests were
  // originally entered in. Unseated guests sort last under Table (nothing
  // to group them by); guests with no arrival time set sort last under
  // Arrival (unknown, not "earliest").
  const sortedGuestKey = useMemo(() => {
    const list = [...occasionGuests];
    const roomOf = (g: Guest) => occasionRooms.find((r) => r.id === g[roomIdKey]);
    switch (guestKeySort) {
      case "name":
        return list.sort((a, b) => a.name.localeCompare(b.name));
      case "table":
        return list.sort((a, b) => {
          const ra = roomOf(a);
          const rb = roomOf(b);
          if (!ra && !rb) return 0;
          if (!ra) return 1;
          if (!rb) return -1;
          // { numeric: true } so "Table 2" sorts before "Table 10" — plain
          // localeCompare treats table names as plain text and reads that
          // pair the other way around, digit by digit.
          return ra.name.localeCompare(rb.name, undefined, { numeric: true }) || a[seatIndexKey] - b[seatIndexKey];
        });
      case "arrival":
        return list.sort((a, b) => {
          if (!a.arrivalTime && !b.arrivalTime) return 0;
          if (!a.arrivalTime) return 1;
          if (!b.arrivalTime) return -1;
          return a.arrivalTime.localeCompare(b.arrivalTime);
        });
      case "number":
      default:
        return list.sort((a, b) => (guestNumber.get(a.id) ?? 0) - (guestNumber.get(b.id) ?? 0));
    }
  }, [occasionGuests, guestKeySort, occasionRooms, roomIdKey, seatIndexKey, guestNumber]);

  function applyLayout(preset: LayoutPreset, tableCount: number, seatsPerTable: number) {
    void (async () => {
      if (occasionRooms.length > 0) {
        const ok = await confirmDialog({
          title: "Replace the current floor plan?",
          message: "This removes the existing rooms. Guests go back to Unseated for this occasion. They aren't removed.",
          confirmLabel: "Replace",
          danger: true,
        });
        if (!ok) return;
        for (const g of seatedGuests) updateGuest(g.id, { [roomIdKey]: "", [seatIndexKey]: -1 } as Partial<Guest>);
        for (const r of occasionRooms) removeRoom(r.id);
      }
      const spots = preset.positions(tableCount);
      let tableNo = 0;
      for (const p of spots) {
        addRoom({
          name: p.name ?? `Table ${++tableNo}`,
          shape: p.shape ?? preset.shape,
          seats: seatsPerTable,
          x: p.x,
          y: p.y,
          occasion,
        });
      }
      setLayoutOpen(false);
      showToast({ message: `${preset.label} layout placed. Drag any table to fine-tune.` });
    })();
  }

  function occupantOf(roomId: string, seatIndex: number): Guest | undefined {
    return guests.find((g) => g[roomIdKey] === roomId && g[seatIndexKey] === seatIndex);
  }

  // Shared by the live preview (onMove) and the committed position (onUp) —
  // they used to clamp Y to different ranges, so a table dragged near the
  // top/bottom edge would visibly snap ~2-4% the instant it was released.
  const ROOM_X_CLAMP: [number, number] = [6, 94];
  const ROOM_Y_CLAMP: [number, number] = [8, 92];

  function startDrag(room: Room, e: React.PointerEvent) {
    if (!canvasRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = canvasRef.current.getBoundingClientRect();
    const originX = room.x;
    const originY = room.y;
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    setDrag({ roomId: room.id, x: originX, y: originY });

    function onMove(ev: PointerEvent) {
      const dxPct = ((ev.clientX - startClientX) / rect.width) * 100;
      const dyPct = ((ev.clientY - startClientY) / rect.height) * 100;
      setDrag({
        roomId: room.id,
        x: Math.max(ROOM_X_CLAMP[0], Math.min(ROOM_X_CLAMP[1], originX + dxPct)),
        y: Math.max(ROOM_Y_CLAMP[0], Math.min(ROOM_Y_CLAMP[1], originY + dyPct)),
      });
    }
    function onUp(ev: PointerEvent) {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setDrag(null);
      // Barely-moved pointer = a tap, not a drag — open the edit sheet
      // instead of "moving" the room a fraction of a percent.
      if (Math.hypot(ev.clientX - startClientX, ev.clientY - startClientY) < 4) {
        setRoomForm({ open: true, roomId: room.id });
        return;
      }
      const dxPct = ((ev.clientX - startClientX) / rect.width) * 100;
      const dyPct = ((ev.clientY - startClientY) / rect.height) * 100;
      updateRoom(room.id, {
        x: Math.max(ROOM_X_CLAMP[0], Math.min(ROOM_X_CLAMP[1], originX + dxPct)),
        y: Math.max(ROOM_Y_CLAMP[0], Math.min(ROOM_Y_CLAMP[1], originY + dyPct)),
      });
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function startElementDrag(el: FloorPlanElement, e: React.PointerEvent) {
    if (!canvasRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = canvasRef.current.getBoundingClientRect();
    const originX = el.x;
    const originY = el.y;
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    setElementDrag({ elementId: el.id, x: originX, y: originY });

    function onMove(ev: PointerEvent) {
      const dxPct = ((ev.clientX - startClientX) / rect.width) * 100;
      const dyPct = ((ev.clientY - startClientY) / rect.height) * 100;
      setElementDrag({
        elementId: el.id,
        x: Math.max(ROOM_X_CLAMP[0], Math.min(ROOM_X_CLAMP[1], originX + dxPct)),
        y: Math.max(ROOM_Y_CLAMP[0], Math.min(ROOM_Y_CLAMP[1], originY + dyPct)),
      });
    }
    function onUp(ev: PointerEvent) {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setElementDrag(null);
      if (Math.hypot(ev.clientX - startClientX, ev.clientY - startClientY) < 4) {
        setElementForm({ open: true, elementId: el.id });
        return;
      }
      const dxPct = ((ev.clientX - startClientX) / rect.width) * 100;
      const dyPct = ((ev.clientY - startClientY) / rect.height) * 100;
      updateElement(el.id, {
        x: Math.max(ROOM_X_CLAMP[0], Math.min(ROOM_X_CLAMP[1], originX + dxPct)),
        y: Math.max(ROOM_Y_CLAMP[0], Math.min(ROOM_Y_CLAMP[1], originY + dyPct)),
      });
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function deleteRoom(room: Room) {
    void (async () => {
      const ok = await confirmDialog({
        title: `Delete "${room.name}"?`,
        message: "Guests seated here go back to Unseated for this occasion. They aren't removed.",
        confirmLabel: "Delete room",
        danger: true,
      });
      if (!ok) return;
      for (const g of guests.filter((g) => g[roomIdKey] === room.id)) {
        updateGuest(g.id, { [roomIdKey]: "", [seatIndexKey]: -1 } as Partial<Guest>);
      }
      removeRoom(room.id);
    })();
  }

  // Covers every "put this guest in this seat" path (SeatGuestPickerSheet's
  // own candidate list, and RoomSeatPickerSheet — reached either from the
  // Guest Key's Seat button or from Move below) — one toast, one place, so
  // every one of those flows confirms itself the same way. Checking whether
  // the guest already had a seat first (before overwriting it) is what lets
  // the message say "moved" instead of "seated" for an actual move.
  function assignGuestToSeat(guestId: string, roomId: string, seatIndex: number) {
    const guest = guests.find((g) => g.id === guestId);
    const wasSeated = !!guest?.[roomIdKey];
    updateGuest(guestId, { [roomIdKey]: roomId, [seatIndexKey]: seatIndex } as Partial<Guest>);
    setSeatPicker(null);
    setRoomPicker(null);
    const room = occasionRooms.find((r) => r.id === roomId);
    showToast({
      message: `${guest?.name || "Guest"} ${wasSeated ? "moved to" : "seated at"} ${room?.name ?? "table"}, seat ${seatIndex + 1}`,
    });
  }

  // Shared by the seat picker's own "seated here" roster (Unseat button)
  // and GuestEditorSheet (tapping a filled seat directly) — same action
  // either way, so it should confirm itself the same way either way too.
  function unseatGuest(guestId: string) {
    const guest = guests.find((g) => g.id === guestId);
    updateGuest(guestId, { [roomIdKey]: "", [seatIndexKey]: -1 } as Partial<Guest>);
    showToast({ message: `${guest?.name || "Guest"} unseated` });
  }

  // "Move" hands off to the same room/seat picker the Guest Key's own Seat
  // button uses — closing this sheet first since stacking two BottomSheets
  // at once isn't a pattern this app uses anywhere else. The confirmation
  // toast fires once a seat is actually picked, via assignGuestToSeat above.
  function moveGuestFromPicker(guestId: string) {
    setSeatPicker(null);
    setRoomPicker({ guestId });
  }

  return (
    <div>
      <div className="spread" style={{ alignItems: "flex-start" }}>
        <h1 className="page-title">Seating</h1>
        <PageTourButton />
      </div>
      <p className="page-sub">Plan tables and place guests for the reception or the rehearsal.</p>

      <div className="field" data-tour="seating-occasion">
        <label className="field__label">Occasion</label>
        <Segmented
          options={[
            { value: "Reception", label: "Reception" },
            { value: "Rehearsal", label: "Rehearsal" },
          ]}
          value={occasion}
          onChange={(v) => setOccasion(v as SeatingOccasion)}
        />
      </div>

      <div className="spread" style={{ marginBottom: 16 }}>
        <p className="muted fs-13" style={{ margin: 0 }}>
          {guests.length === 0
            ? "No guests yet"
            : occasionGuests.length === 0
              ? `No one's invited to the ${occasion} yet`
              : `${occasionSeatedCount}/${occasionGuests.length} guests seated for ${occasion}`}
          {occasionRooms.length > 0 ? ` · ${occasionRooms.length} ${occasionRooms.length === 1 ? "room" : "rooms"}` : ""}
        </p>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
        <button className="btn btn--primary btn--auto" data-tour="seating-layout" onClick={() => setLayoutOpen(true)}>
          <IconSeat size={16} /> Choose Layout
        </button>
        <button className="btn btn--ghost btn--auto" onClick={() => setRoomForm({ open: true, roomId: null })}>
          <IconPlus size={16} /> Add Room
        </button>
        <button className="btn btn--ghost btn--auto" onClick={() => setAddGuestOpen(true)}>
          <IconPlus size={16} /> Add Guest
        </button>
        <button className="btn btn--ghost btn--auto" onClick={() => setCsvImportOpen(true)}>
          <IconUpload size={16} /> Import Guests
        </button>
        <button className="btn btn--ghost btn--auto" onClick={() => setElementForm({ open: true, elementId: null })}>
          <IconPlus size={16} /> Add Landmark
        </button>
      </div>

      {occasionRooms.length === 0 && occasionElements.length === 0 ? (
        <EmptyState
          icon={<img src="/decor/sticker-place-setting.webp" alt="" width={36} style={{ objectFit: "contain" }} />}
          title="No floor plan yet"
          sub="Pick a ready made layout and the tables and seats are placed for you, or add rooms one at a time."
        >
          <button className="btn btn--primary btn--auto" onClick={() => setLayoutOpen(true)}>
            <IconSeat size={16} /> Choose Layout
          </button>
        </EmptyState>
      ) : (
        <div className="seatcanvas__scroll">
          {/* Tables are fixed-size pixels placed by percentage, so past a
              dozen or so rooms the default 720x560 canvas physically can't
              fit them without overlap no matter where they're positioned —
              grow the canvas with room count (~210px of floor per table,
              laid out as a square-ish grid; 210 leaves clearance for seat
              bubbles at gridPositions' tightest large-grid spacing) and let
              the scroll wrappers handle the rest, same trick as the month
              calendar. */}
          <div
            className="seatcanvas"
            data-tour="seating-canvas"
            ref={canvasRef}
            style={{
              minWidth: Math.max(720, Math.ceil(Math.sqrt(occasionRooms.length)) * 210),
              minHeight: Math.max(560, Math.ceil(Math.sqrt(occasionRooms.length)) * 210),
            }}
          >
            {occasionRooms.map((room) => {
              const live = drag && drag.roomId === room.id ? drag : room;
              const seats = seatPositions(room.shape, room.seats);
              const roster = guests
                .filter((g) => g[roomIdKey] === room.id)
                .sort((a, b) => a[seatIndexKey] - b[seatIndexKey]);
              return (
                <div
                  key={room.id}
                  className={`seatroom seatroom--${room.shape}${drag?.roomId === room.id ? " seatroom--dragging" : ""}`}
                  style={{ left: `${live.x}%`, top: `${live.y}%` }}
                >
                  <div
                    className={`seatroom__shape seatroom__shape--${room.shape}`}
                    onPointerDown={(e) => startDrag(room, e)}
                  >
                    <span className="seatroom__name">{room.name || "Untitled room"}</span>
                    <span className="seatroom__count">{roster.length}/{room.seats} seated</span>
                  </div>
                  {seats.map((pt, i) => {
                    const occupant = occupantOf(room.id, i);
                    const num = occupant ? guestNumber.get(occupant.id) : undefined;
                    const numDigits = num !== undefined ? String(num).length : 0;
                    const arrived = !!occupant?.arrived;
                    const gaveGift = !!occupant && guestGaveGift(occupant.name, giftGiverNames);
                    return (
                      <button
                        key={i}
                        className={`seat ${occupant ? "seat--filled" : "seat--empty"}${numDigits >= 3 ? " seat--wide" : ""}${arrived ? " seat--arrived" : ""}${gaveGift ? " seat--gifted" : ""}`}
                        style={{
                          left: `${pt.xPct}%`,
                          top: `${pt.yPct}%`,
                          // Once a guest has actually checked in, their seat
                          // stops showing the normal per-guest hash color —
                          // that palette exists to keep seats told apart
                          // while people are still arriving, not to keep
                          // celebrating who showed up. .seat--arrived
                          // supplies a fixed dark fill instead (see its CSS
                          // comment); leaving background unset here lets
                          // that class rule apply without an !important.
                          background: occupant && !arrived ? hashColor(occupant.id, PICKABLE_CATEGORY_COLORS) : undefined,
                        }}
                        data-tip={
                          occupant
                            ? `${occupant.name || "Unnamed guest"}${arrived ? " (arrived)" : ""}${gaveGift ? " (gave a gift)" : ""}`
                            : `Empty seat ${i + 1}`
                        }
                        aria-label={
                          occupant
                            ? `${occupant.name || "Unnamed guest"}, seat ${i + 1}${arrived ? ", arrived" : ""}${gaveGift ? ", gave a gift" : ""}`
                            : `Empty seat ${i + 1}`
                        }
                        onClick={() =>
                          occupant ? setGuestEditor({ guestId: occupant.id }) : setSeatPicker({ roomId: room.id, seatIndex: i })
                        }
                      >
                        {!occupant ? (
                          <IconPlus size={13} />
                        ) : gaveGift ? (
                          <>
                            <span className="seat__num" aria-hidden>{num}</span>
                            <span className="seat__gifticon" aria-hidden><IconGiftGiven size={numDigits >= 3 ? 11 : 14} /></span>
                          </>
                        ) : (
                          num
                        )}
                      </button>
                    );
                  })}
                  {/* Hover-only roster (desktop pointers; see the (hover)
                      media gate in base.css). Mobile gets the same list by
                      tapping the table — RoomFormSheet shows it. aria-hidden:
                      it duplicates what the seats' own aria-labels and the
                      sheet already expose. */}
                  {roster.length > 0 && (
                    <div className="seatroom__roster" aria-hidden>
                      <div className="seatroom__rostertitle">
                        {room.name || "Untitled room"} · {roster.length}/{room.seats}
                      </div>
                      {roster.map((g) => (
                        <div key={g.id} className="seatroom__rosterrow">
                          <span className="seatroom__rosterseat">{g[seatIndexKey] + 1}</span>
                          <span className="seatroom__rostername">{g.name || "Unnamed guest"}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {occasionElements.map((el) => {
              const live = elementDrag && elementDrag.elementId === el.id ? elementDrag : el;
              const Icon = FLOOR_PLAN_ICON[el.kind];
              const label = el.kind === "Other" ? el.label || "Other" : FLOOR_PLAN_ELEMENT_LABEL[el.kind];
              return (
                <div
                  key={el.id}
                  className={`floorplanel${elementDrag?.elementId === el.id ? " floorplanel--dragging" : ""}`}
                  style={{ left: `${live.x}%`, top: `${live.y}%` }}
                  onPointerDown={(e) => startElementDrag(el, e)}
                >
                  <span className="floorplanel__icon">
                    <Icon size={16} />
                  </span>
                  <span className="floorplanel__label">{label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="section-title" data-tour="seating-guests" style={{ marginTop: 24 }}>
        Guest Key {occasionGuests.length > 0 ? `(${occasionSeatedCount}/${occasionGuests.length} seated for ${occasion})` : ""}
      </div>
      {occasionGuests.length > 1 && (
        <div className="field" style={{ marginBottom: 12 }}>
          <label className="field__label">Sort by</label>
          <Segmented
            options={[
              { value: "number", label: "Number" },
              { value: "name", label: "Name" },
              { value: "table", label: "Table" },
              { value: "arrival", label: "Arrival" },
            ]}
            value={guestKeySort}
            onChange={(v) => setGuestKeySort(v as typeof guestKeySort)}
          />
        </div>
      )}
      {guests.length === 0 ? (
        <p className="muted fs-13">No guests added yet. Each guest gets a number, and that number is what shows on their seat.</p>
      ) : occasionGuests.length === 0 ? (
        <p className="muted fs-13">No one's invited to the {occasion} yet — set that from a guest's Invited To field on the Guests page.</p>
      ) : (
        <div className="guestlist">
          {sortedGuestKey.map((g) => {
              const room = occasionRooms.find((r) => r.id === g[roomIdKey]);
              return (
                <div key={g.id} className="guestrow">
                  <Checkbox
                    checked={g.arrived}
                    onChange={() => updateGuest(g.id, { arrived: !g.arrived })}
                    label={g.arrived ? `Mark ${g.name || "guest"} as not arrived` : `Mark ${g.name || "guest"} as arrived`}
                  />
                  <button
                    className={`guestrow__avatar${String(guestNumber.get(g.id)).length >= 3 ? " guestrow__avatar--wide" : ""}`}
                    style={{ background: hashColor(g.id, PICKABLE_CATEGORY_COLORS), border: "none" }}
                    onClick={() => setGuestEditor({ guestId: g.id })}
                    aria-label={`Edit ${g.name}`}
                  >
                    {guestNumber.get(g.id)}
                  </button>
                  <button
                    className="guestrow__body"
                    style={{ background: "none", border: "none", textAlign: "left", padding: 0 }}
                    onClick={() => setGuestEditor({ guestId: g.id })}
                  >
                    <div className="guestrow__name">
                      {g.name || "Unnamed guest"}
                      {guestGaveGift(g.name, giftGiverNames) && (
                        <span title="Gave a gift" style={{ display: "inline-flex", verticalAlign: -2, marginLeft: 5, color: "var(--accent)" }}>
                          <IconGiftGiven size={13} aria-hidden />
                          <span className="sr-only">Gave a gift</span>
                        </span>
                      )}
                    </div>
                    <div className="guestrow__meta">
                      {room ? `${room.name}, seat ${g[seatIndexKey] + 1}` : "Unseated"}
                      {g.arrived
                        ? " · Arrived"
                        : g.arrivalTime
                          ? ` · Arriving ${formatTimeOfDay(g.arrivalTime)}`
                          : ""}
                      {g.notes ? ` · ${g.notes}` : ""}
                    </div>
                  </button>
                  {!g[roomIdKey] && g.rsvp === "Yes" && occasionRooms.length > 0 && (
                    <button className="btn btn--ghost btn--auto" onClick={() => setRoomPicker({ guestId: g.id })}>
                      <IconSeat size={14} /> Seat
                    </button>
                  )}
                </div>
              );
            })}
        </div>
      )}

      <RoomFormSheet
        open={roomForm.open}
        room={roomForm.roomId ? occasionRooms.find((r) => r.id === roomForm.roomId) ?? null : null}
        seated={
          roomForm.roomId
            ? guests
                .filter((g) => g[roomIdKey] === roomForm.roomId)
                .sort((a, b) => a[seatIndexKey] - b[seatIndexKey])
                .map((g) => ({ seatNo: g[seatIndexKey] + 1, name: g.name || "Unnamed guest" }))
            : []
        }
        existingCount={occasionRooms.length}
        onSave={(patch, roomId) => {
          if (roomId) {
            const before = occasionRooms.find((r) => r.id === roomId);
            updateRoom(roomId, patch);
            // Shrinking the seat count can orphan guests whose seatIndex no
            // longer exists in the room's own geometry — send them back to
            // Unseated instead of leaving them invisibly "seated" nowhere.
            if (before && patch.seats !== undefined && patch.seats < before.seats) {
              for (const g of guests.filter((g) => g[roomIdKey] === roomId && g[seatIndexKey] >= (patch.seats ?? 0))) {
                updateGuest(g.id, { [roomIdKey]: "", [seatIndexKey]: -1 } as Partial<Guest>);
              }
            }
          } else {
            addRoom({ ...nextRoomPosition(occasionRooms.length), ...patch, occasion });
          }
          setRoomForm({ open: false, roomId: null });
        }}
        onDelete={() => {
          const room = occasionRooms.find((r) => r.id === roomForm.roomId);
          if (!room) return;
          setRoomForm({ open: false, roomId: null });
          deleteRoom(room);
        }}
        onClose={() => setRoomForm({ open: false, roomId: null })}
      />

      <FloorPlanElementSheet
        open={elementForm.open}
        element={elementForm.elementId ? occasionElements.find((e) => e.id === elementForm.elementId) ?? null : null}
        onSave={(patch, elementId) => {
          if (elementId) {
            updateElement(elementId, patch);
          } else {
            addElement({ ...patch, ...nextElementPosition(occasionElements.length), occasion });
          }
          setElementForm({ open: false, elementId: null });
        }}
        onDelete={() => {
          void (async () => {
            const el = occasionElements.find((e) => e.id === elementForm.elementId);
            if (!el) return;
            const label = el.kind === "Other" ? el.label || "this landmark" : FLOOR_PLAN_ELEMENT_LABEL[el.kind];
            const ok = await confirmDialog({
              title: `Delete "${label}"?`,
              message: "This can't be undone.",
              confirmLabel: "Delete",
              danger: true,
            });
            if (!ok) return;
            removeElement(el.id);
            setElementForm({ open: false, elementId: null });
          })();
        }}
        onClose={() => setElementForm({ open: false, elementId: null })}
      />

      <GuestQuickAddSheet
        open={addGuestOpen}
        onSave={(name, arrivalTime, notes) => {
          addGuest({ name, [roomIdKey]: "", [seatIndexKey]: -1, invitedTo: [occasion], rsvp: "Yes", arrivalTime, notes } as Partial<Guest>);
          setAddGuestOpen(false);
          showToast({ message: `${name} added to guest list` });
        }}
        onClose={() => setAddGuestOpen(false)}
      />

      <GuestCsvImportSheet
        open={csvImportOpen}
        onImport={(rows) => {
          for (const r of rows) {
            addGuest({
              name: r.name,
              [roomIdKey]: "",
              [seatIndexKey]: -1,
              invitedTo: [occasion],
              rsvp: "Yes", // imported here to be seated for this occasion; an explicit rsvp column below still wins
              ...(r.email ? { email: r.email } : {}),
              ...(r.phone ? { phone: r.phone } : {}),
              ...(r.rsvp ? { rsvp: r.rsvp } : {}),
              ...(r.mealPreference ? { mealPreference: r.mealPreference } : {}),
              ...(r.guestTag ? { guestTag: r.guestTag } : {}),
              ...(r.notes ? { notes: r.notes } : {}),
              ...(r.isChild !== undefined ? { isChild: r.isChild } : {}),
            } as Partial<Guest>);
          }
          setCsvImportOpen(false);
          showToast({
            message: `Imported ${rows.length} guest${rows.length === 1 ? "" : "s"} — unseated. Assign seats from the floor plan or Guest Key below.`,
          });
        }}
        onClose={() => setCsvImportOpen(false)}
      />

      <LayoutSheet open={layoutOpen} onApply={applyLayout} onClose={() => setLayoutOpen(false)} />

      <SeatGuestPickerSheet
        open={!!seatPicker}
        occasionRooms={occasionRooms}
        guests={attendingGuests}
        guestNumber={guestNumber}
        roomIdKey={roomIdKey}
        seatIndexKey={seatIndexKey}
        target={seatPicker}
        seatedTags={seatPickerRoomTags}
        seatedGuests={seatPickerRoomGuests}
        giftGiverNames={giftGiverNames}
        onPick={(guestId) => seatPicker && assignGuestToSeat(guestId, seatPicker.roomId, seatPicker.seatIndex)}
        onCreateAndPick={(name) => {
          if (!seatPicker) return;
          // Explicitly attending — seating someone right now IS the
          // confirmation, so this shortcut shouldn't get stuck behind the
          // blank default of Pending.
          const g = addGuest({ name, [roomIdKey]: "", [seatIndexKey]: -1, invitedTo: [occasion], rsvp: "Yes", notes: "" } as Partial<Guest>);
          assignGuestToSeat(g.id, seatPicker.roomId, seatPicker.seatIndex);
        }}
        onUnseat={unseatGuest}
        onMove={moveGuestFromPicker}
        onClose={() => setSeatPicker(null)}
      />

      <RoomSeatPickerSheet
        open={!!roomPicker}
        occasionRooms={occasionRooms}
        guests={guests}
        roomIdKey={roomIdKey}
        seatIndexKey={seatIndexKey}
        onPick={(roomId, seatIndex) => roomPicker && assignGuestToSeat(roomPicker.guestId, roomId, seatIndex)}
        onClose={() => setRoomPicker(null)}
      />

      <GuestEditorSheet
        open={!!guestEditor}
        guest={guestEditor ? guests.find((g) => g.id === guestEditor.guestId) ?? null : null}
        roomName={
          guestEditor
            ? occasionRooms.find((r) => r.id === guests.find((g) => g.id === guestEditor.guestId)?.[roomIdKey])?.name
            : undefined
        }
        seatIndexKey={seatIndexKey}
        onSave={(patch) => guestEditor && updateGuest(guestEditor.guestId, patch)}
        onUnseat={() => guestEditor && unseatGuest(guestEditor.guestId)}
        onRemove={() => {
          void (async () => {
            if (!guestEditor) return;
            const g = guests.find((x) => x.id === guestEditor.guestId);
            const ok = await confirmDialog({
              title: `Remove ${g?.name || "this guest"}?`,
              message: "This can't be undone.",
              confirmLabel: "Remove",
              danger: true,
            });
            if (!ok) return;
            removeGuest(guestEditor.guestId);
            setGuestEditor(null);
          })();
        }}
        onClose={() => setGuestEditor(null)}
      />
    </div>
  );
}

// ---- Pick a preset floor plan ----
function LayoutSheet({
  open,
  onApply,
  onClose,
}: {
  open: boolean;
  onApply: (preset: LayoutPreset, tableCount: number, seatsPerTable: number) => void;
  onClose: () => void;
}) {
  const [selected, setSelected] = useState<LayoutKey>("banquet");
  const [tableCount, setTableCount] = useState(6);
  const [seatsPerTable, setSeatsPerTable] = useState(DEFAULT_SEATS);

  useMemo(() => {
    if (!open) return;
    setSelected("banquet");
    setTableCount(LAYOUTS[0].defaultTables);
    setSeatsPerTable(DEFAULT_SEATS);
  }, [open]);

  const preset = LAYOUTS.find((l) => l.key === selected)!;
  // Live mini preview of exactly what will be placed, using the same
  // position math as the real apply — what you see is what you get.
  const previewSpots = preset.positions(Math.max(1, tableCount));

  return (
    <BottomSheet open={open} onClose={onClose} title="Choose a layout">
      <div className="field">
        <label className="field__label">Arrangement</label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {LAYOUTS.map((l) => (
            <button
              key={l.key}
              className="chip"
              aria-pressed={selected === l.key}
              onClick={() => {
                setSelected(l.key);
                setTableCount(l.defaultTables);
              }}
              style={{
                flexDirection: "column",
                alignItems: "flex-start",
                gap: 3,
                padding: "10px 12px",
                borderRadius: 12,
                ...(selected === l.key ? { borderColor: "var(--accent)", boxShadow: "0 0 0 1px var(--accent)" } : {}),
              }}
            >
              <span style={{ fontWeight: 800 }}>{l.label}</span>
              <span className="muted" style={{ fontSize: 11, whiteSpace: "normal", textAlign: "left" }}>{l.description}</span>
            </button>
          ))}
        </div>
      </div>

      <div
        aria-hidden
        style={{
          position: "relative",
          height: 120,
          borderRadius: 12,
          border: "1px dashed var(--hairline)",
          background: "var(--surface-2)",
          marginBottom: 16,
        }}
      >
        {previewSpots.map((p, i) => {
          // The preview box is a fixed 120px tall, so dots have to shrink as
          // the table count climbs or a hall-sized layout reads as one blob.
          const scale = previewSpots.length > 100 ? 0.25 : previewSpots.length > 30 ? 0.5 : 1;
          return (
            <span
              key={i}
              style={{
                position: "absolute",
                left: `${p.x}%`,
                top: `${p.y}%`,
                transform: "translate(-50%, -50%)",
                width: ((p.shape ?? preset.shape) === "rectangle" ? 26 : 16) * scale,
                height: ((p.shape ?? preset.shape) === "rectangle" ? 12 : 16) * scale,
                borderRadius: (p.shape ?? preset.shape) === "rectangle" ? 4 * scale : "50%",
                background: "var(--accent)",
                opacity: 0.75,
              }}
            />
          );
        })}
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor="layout-tables">Tables</label>
          <input
            id="layout-tables"
            type="number"
            min={1}
            max={preset.maxTables}
            className="input"
            value={tableCount}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setTableCount(Math.max(1, Math.min(preset.maxTables, Number(e.target.value) || 1)))}
          />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="layout-seats">Seats per table</label>
          <input
            id="layout-seats"
            type="number"
            min={1}
            max={24}
            className="input"
            value={seatsPerTable}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setSeatsPerTable(Math.max(1, Math.min(24, Number(e.target.value) || 1)))}
          />
        </div>
      </div>

      <button className="btn btn--primary" onClick={() => onApply(preset, tableCount, seatsPerTable)}>
        Place layout
      </button>
    </BottomSheet>
  );
}

// ---- Add / edit room ----
function RoomFormSheet({
  open,
  room,
  seated,
  existingCount,
  onSave,
  onDelete,
  onClose,
}: {
  open: boolean;
  room: Room | null;
  seated: { seatNo: number; name: string }[];
  existingCount: number;
  onSave: (patch: { name: string; shape: RoomShape; seats: number }, roomId: string | null) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [shape, setShape] = useState<RoomShape>("round");
  const [seats, setSeats] = useState(DEFAULT_SEATS);

  useMemo(() => {
    if (!open) return;
    if (room) {
      setName(room.name);
      setShape(room.shape);
      setSeats(room.seats);
    } else {
      setName(`Table ${existingCount + 1}`);
      setShape("round");
      setSeats(DEFAULT_SEATS);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, room?.id]);

  return (
    <BottomSheet open={open} onClose={onClose} title={room ? "Edit room" : "New room"}>
      <div className="field">
        <label className="field__label" htmlFor="room-name">Name</label>
        <input id="room-name" className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="field">
        <label className="field__label">Shape</label>
        <Segmented
          options={[
            { value: "round", label: "Round" },
            { value: "square", label: "Square" },
            { value: "rectangle", label: "Rectangle" },
          ]}
          value={shape}
          onChange={setShape}
        />
      </div>
      <div className="field">
        <label className="field__label" htmlFor="room-seats">Seats</label>
        <input
          id="room-seats"
          type="number"
          min={1}
          max={24}
          className="input"
          value={seats}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setSeats(Math.max(1, Math.min(24, Number(e.target.value) || 1)))}
        />
      </div>
      {/* The tap equivalent of the desktop hover roster: on a phone there's
          no hover, and tapping the table lands here — so the full who-sits-
          where list lives in this sheet too. */}
      {room && seated.length > 0 && (
        <div className="field">
          <div className="field__label">Seated here ({seated.length}/{room.seats})</div>
          <div className="roomroster">
            {seated.map((s) => (
              <div key={`${s.seatNo}-${s.name}`} className="roomroster__row">
                <span className="roomroster__seat">{s.seatNo}</span>
                <span className="roomroster__name">{s.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <button
        className={`btn btn--primary${room ? " btn--stack" : ""}`}
        disabled={!name.trim()}
        onClick={() => onSave({ name: name.trim(), shape, seats }, room?.id ?? null)}
      >
        {room ? "Save changes" : "Add room"}
      </button>
      {room && (
        <button className="btn btn--danger" onClick={onDelete}>
          <IconTrash size={15} /> Delete room
        </button>
      )}
    </BottomSheet>
  );
}

// ---- Add / edit a floor plan landmark (Dance Floor, DJ Booth, Bar, ...) ----
function FloorPlanElementSheet({
  open,
  element,
  onSave,
  onDelete,
  onClose,
}: {
  open: boolean;
  element: FloorPlanElement | null;
  onSave: (patch: { kind: FloorPlanElementKind; label: string }, elementId: string | null) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const [kind, setKind] = useState<FloorPlanElementKind>("DanceFloor");
  const [label, setLabel] = useState("");

  useMemo(() => {
    if (!open) return;
    if (element) {
      setKind(element.kind);
      setLabel(element.label);
    } else {
      setKind("DanceFloor");
      setLabel("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, element?.id]);

  return (
    <BottomSheet open={open} onClose={onClose} title={element ? "Edit landmark" : "Add landmark"}>
      <div className="field">
        <label className="field__label">What is it?</label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {FLOOR_PLAN_ELEMENT_KINDS.map((k) => {
            const Icon = FLOOR_PLAN_ICON[k];
            return (
              <button
                key={k}
                className="chip"
                aria-pressed={kind === k}
                onClick={() => setKind(k)}
                style={{
                  justifyContent: "flex-start",
                  gap: 8,
                  ...(kind === k ? { borderColor: "var(--accent)", boxShadow: "0 0 0 1px var(--accent)" } : {}),
                }}
              >
                <Icon size={15} /> {FLOOR_PLAN_ELEMENT_LABEL[k]}
              </button>
            );
          })}
        </div>
      </div>
      {kind === "Other" && (
        <div className="field">
          <label className="field__label" htmlFor="floorplanel-label">Label</label>
          <input
            id="floorplanel-label"
            className="input"
            autoFocus
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Photo Booth"
          />
        </div>
      )}
      <button
        className={`btn btn--primary${element ? " btn--stack" : ""}`}
        disabled={kind === "Other" && !label.trim()}
        onClick={() => onSave({ kind, label: label.trim() }, element?.id ?? null)}
      >
        {element ? "Save changes" : "Add landmark"}
      </button>
      {element && (
        <button className="btn btn--danger" onClick={onDelete}>
          <IconTrash size={15} /> Delete landmark
        </button>
      )}
    </BottomSheet>
  );
}

// ---- Quick-add a guest (unseated) ----
function GuestQuickAddSheet({
  open,
  onSave,
  onClose,
}: {
  open: boolean;
  onSave: (name: string, arrivalTime: string, notes: string) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [arrivalTime, setArrivalTime] = useState("");
  const [notes, setNotes] = useState("");

  useMemo(() => {
    if (!open) return;
    setName("");
    setArrivalTime("");
    setNotes("");
  }, [open]);

  return (
    <BottomSheet open={open} onClose={onClose} title="Add guest">
      <div className="field">
        <label className="field__label" htmlFor="guest-name">Name</label>
        <input id="guest-name" className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="field">
        <label className="field__label" htmlFor="guest-arrival">Arrival time</label>
        <input
          id="guest-arrival"
          type="time"
          className="input"
          value={arrivalTime}
          onChange={(e) => setArrivalTime(e.target.value)}
        />
      </div>
      <div className="field">
        <label className="field__label" htmlFor="guest-notes">Notes</label>
        <input
          id="guest-notes"
          className="input"
          placeholder="Dietary restrictions, +1, etc."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>
      <button
        className="btn btn--primary"
        disabled={!name.trim()}
        onClick={() => onSave(name.trim(), arrivalTime, notes.trim())}
      >
        Add guest
      </button>
    </BottomSheet>
  );
}

// ---- Pick a guest for a specific empty seat (also allows moving an already-seated guest) ----
function SeatGuestPickerSheet({
  open,
  occasionRooms,
  guests,
  guestNumber,
  roomIdKey,
  seatIndexKey,
  target,
  seatedTags,
  seatedGuests,
  giftGiverNames,
  onPick,
  onCreateAndPick,
  onUnseat,
  onMove,
  onClose,
}: {
  open: boolean;
  occasionRooms: Room[];
  guests: Guest[];
  guestNumber: Map<string, number>;
  roomIdKey: RoomIdKey;
  seatIndexKey: SeatIndexKey;
  target: { roomId: string; seatIndex: number } | null;
  seatedTags: string[];
  seatedGuests: Guest[];
  giftGiverNames: Set<string>;
  onPick: (guestId: string) => void;
  onCreateAndPick: (name: string) => void;
  onUnseat: (guestId: string) => void;
  onMove: (guestId: string) => void;
  onClose: () => void;
}) {
  const [newName, setNewName] = useState("");
  // Every "Seated at other tables" group starts collapsed — with up to
  // dozens of tables in there, showing every roster at once is exactly the
  // long scroll this popup is trying to avoid. Expand all/one at a time.
  const [openGroups, setOpenGroups] = useState<Set<string>>(new Set());
  useMemo(() => {
    if (!open) return;
    setNewName("");
    setOpenGroups(new Set());
  }, [open]);

  function toggleGroup(roomId: string) {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(roomId)) next.delete(roomId);
      else next.add(roomId);
      return next;
    });
  }

  const room = target ? occasionRooms.find((r) => r.id === target.roomId) : null;

  // A flat list mixing hundreds of truly-unseated guests with everyone
  // already seated somewhere else reads as one undifferentiated wall — split
  // it instead: unseated candidates first (the common case, picking this
  // seat's first guest), then anyone already seated elsewhere grouped by
  // their current table, so "steal someone from another table" stays
  // scannable instead of one giant list.
  const unseatedCandidates = useMemo(() => guests.filter((g) => !g[roomIdKey]), [guests, roomIdKey]);
  // Excludes the target room itself — those occupants are already the
  // "Seated here" list above, with their own proper Move/Unseat actions;
  // repeating them here under a header that says "other tables" would be
  // both redundant and wrong (it's not another table).
  const seatedElsewhereByRoom = useMemo(() => {
    const byRoom = new Map<string, Guest[]>();
    for (const g of guests) {
      const rid = g[roomIdKey];
      if (!rid || rid === target?.roomId) continue;
      if (!byRoom.has(rid)) byRoom.set(rid, []);
      byRoom.get(rid)!.push(g);
    }
    return Array.from(byRoom.entries())
      .map(([roomId, list]) => {
        const sorted = [...list].sort((a, b) => a[seatIndexKey] - b[seatIndexKey]);
        const room = occasionRooms.find((r) => r.id === roomId) ?? null;
        const tags = Array.from(new Set(sorted.filter((g) => g.guestTag).map((g) => g.guestTag))).sort((a, b) =>
          a.localeCompare(b)
        );
        return { room, guests: sorted, tags, hasOpenSeats: (room?.seats ?? 0) > sorted.length };
      })
      .sort((a, b) => {
        // Tables that can still take someone are the more useful ones to
        // scan first; a full table only matters here if you're specifically
        // trying to swap one of its people out.
        if (a.hasOpenSeats !== b.hasOpenSeats) return a.hasOpenSeats ? -1 : 1;
        // { numeric: true } so "Table 2" sorts before "Table 10" — plain
        // localeCompare treats table names as plain text and reads that
        // pair the other way around, digit by digit.
        return (a.room?.name ?? "").localeCompare(b.room?.name ?? "", undefined, { numeric: true });
      });
  }, [guests, roomIdKey, occasionRooms, seatIndexKey, target]);
  const allOtherGroupsExpanded =
    seatedElsewhereByRoom.length > 0 &&
    seatedElsewhereByRoom.every(({ room: r }) => openGroups.has(r?.id ?? "unknown"));

  // Shared row for both candidate sections below (Unseated, and each
  // Seated-at-other-tables group) — only the meta text differs, so this
  // avoids writing the same avatar/name/tag markup out three times.
  function candidateRow(g: Guest, meta: string) {
    return (
      <button
        key={g.id}
        className="guestrow"
        style={{ border: "none", width: "100%", textAlign: "left", cursor: "pointer" }}
        onClick={() => onPick(g.id)}
      >
        <span
          className={`guestrow__avatar${String(guestNumber.get(g.id)).length >= 3 ? " guestrow__avatar--wide" : ""}`}
          style={{ background: hashColor(g.id, PICKABLE_CATEGORY_COLORS) }}
        >
          {guestNumber.get(g.id)}
        </span>
        <span className="guestrow__body">
          <div className="guestrow__name">
            {g.name || "Unnamed guest"}
            {guestGaveGift(g.name, giftGiverNames) && (
              <span title="Gave a gift" style={{ display: "inline-flex", verticalAlign: -2, marginLeft: 5, color: "var(--accent)" }}>
                <IconGiftGiven size={13} aria-hidden />
                <span className="sr-only">Gave a gift</span>
              </span>
            )}
          </div>
          <div className="guestrow__meta">
            {meta}
            {" · "}
            <GuestTagChip tag={g.guestTag} />
          </div>
        </span>
      </button>
    );
  }

  return (
    <BottomSheet open={open} onClose={onClose} title={room ? `Seat ${target!.seatIndex + 1} at ${room.name}` : "Pick a guest"}>
      {seatedGuests.length > 0 && (
        <div className="field" style={{ marginBottom: 16 }}>
          <div className="field__label">
            Seated here ({seatedGuests.length}/{room?.seats ?? seatedGuests.length})
          </div>
          {seatedTags.length > 0 && (
            <div className="fs-13" style={{ marginBottom: 10, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
              {seatedTags.map((tag) => (
                <GuestTagChip key={tag} tag={tag} />
              ))}
            </div>
          )}
          <div className="guestlist">
            {seatedGuests.map((g) => (
              <div key={g.id} className="guestrow">
                <span
                  className={`guestrow__avatar${String(guestNumber.get(g.id)).length >= 3 ? " guestrow__avatar--wide" : ""}`}
                  style={{ background: hashColor(g.id, PICKABLE_CATEGORY_COLORS) }}
                >
                  {guestNumber.get(g.id)}
                </span>
                <span className="guestrow__body">
                  <div className="guestrow__name">
                    {g.name || "Unnamed guest"}
                    {guestGaveGift(g.name, giftGiverNames) && (
                      <span title="Gave a gift" style={{ display: "inline-flex", verticalAlign: -2, marginLeft: 5, color: "var(--accent)" }}>
                        <IconGiftGiven size={13} aria-hidden />
                        <span className="sr-only">Gave a gift</span>
                      </span>
                    )}
                  </div>
                  <div className="guestrow__meta">
                    Seat {g[seatIndexKey] + 1}
                    {" · "}
                    <GuestTagChip tag={g.guestTag} />
                  </div>
                </span>
                <button
                  className="icon-btn"
                  aria-label={`Move ${g.name || "this guest"} to a different seat`}
                  title="Move to a different seat"
                  onClick={() => onMove(g.id)}
                >
                  <IconSwap size={15} />
                </button>
                <button
                  className="icon-btn"
                  aria-label={`Unseat ${g.name || "this guest"}`}
                  title="Unseat"
                  onClick={() => onUnseat(g.id)}
                >
                  <IconClose size={15} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="field-row" style={{ alignItems: "flex-end" }}>
        <div className="field" style={{ flex: 1, marginBottom: 0 }}>
          <label className="field__label" htmlFor="new-guest-name">New guest</label>
          <input
            id="new-guest-name"
            className="input"
            placeholder="Type a name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
        </div>
        <button
          className="btn btn--primary btn--auto"
          disabled={!newName.trim()}
          onClick={() => onCreateAndPick(newName.trim())}
        >
          <IconPlus size={16} /> Seat
        </button>
      </div>

      {guests.length === 0 && <p className="muted fs-13" style={{ marginTop: 16 }}>No guests yet. Add one above.</p>}

      {unseatedCandidates.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <div className="field__label" style={{ marginBottom: 8 }}>Unseated</div>
          <div className="guestlist">{unseatedCandidates.map((g) => candidateRow(g, "Unseated"))}</div>
        </div>
      )}

      {seatedElsewhereByRoom.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <div className="field__label" style={{ marginBottom: 0 }}>Seated at other tables</div>
            {seatedElsewhereByRoom.length > 1 && (
              <button
                className="btn btn--ghost btn--auto"
                style={{ padding: "4px 10px", fontSize: 12.5 }}
                onClick={() =>
                  setOpenGroups(
                    allOtherGroupsExpanded
                      ? new Set()
                      : new Set(seatedElsewhereByRoom.map(({ room: r }) => r?.id ?? "unknown"))
                  )
                }
              >
                {allOtherGroupsExpanded ? <IconChevronUp size={14} /> : <IconChevronDown size={14} />}
                {allOtherGroupsExpanded ? "Collapse all" : "Expand all"}
              </button>
            )}
          </div>
          {seatedElsewhereByRoom.map(({ room: r, guests: gs, tags }) => {
            const groupId = r?.id ?? "unknown";
            const isOpen = openGroups.has(groupId);
            return (
              <div key={groupId} style={{ marginBottom: 10 }}>
                <button
                  className="guestrow"
                  style={{ border: "none", width: "100%", textAlign: "left", cursor: "pointer" }}
                  onClick={() => toggleGroup(groupId)}
                  aria-expanded={isOpen}
                >
                  <span className="guestrow__body">
                    <div className="guestrow__name">
                      {r?.name || "Untitled table"}{" "}
                      <span className="muted" style={{ fontWeight: 500 }}>({gs.length}{r?.seats ? `/${r.seats}` : ""})</span>
                    </div>
                    {tags.length > 0 && (
                      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 4 }}>
                        {tags.map((tag) => (
                          <GuestTagChip key={tag} tag={tag} />
                        ))}
                      </div>
                    )}
                  </span>
                  {isOpen ? <IconChevronUp size={16} /> : <IconChevronDown size={16} />}
                </button>
                {isOpen && (
                  <div className="guestlist" style={{ marginTop: 6 }}>
                    {gs.map((g) => candidateRow(g, `Seat ${g[seatIndexKey] + 1}`))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </BottomSheet>
  );
}

// ---- Pick an empty seat (any room) for a specific guest ----
function RoomSeatPickerSheet({
  open,
  occasionRooms,
  guests,
  roomIdKey,
  seatIndexKey,
  onPick,
  onClose,
}: {
  open: boolean;
  occasionRooms: Room[];
  guests: Guest[];
  roomIdKey: RoomIdKey;
  seatIndexKey: SeatIndexKey;
  onPick: (roomId: string, seatIndex: number) => void;
  onClose: () => void;
}) {
  return (
    <BottomSheet open={open} onClose={onClose} title="Pick a seat">
      {occasionRooms.length === 0 && <p className="muted fs-13">Add a room first.</p>}
      {occasionRooms.map((room) => {
        const occupied = new Set(guests.filter((g) => g[roomIdKey] === room.id).map((g) => g[seatIndexKey]));
        const empty = Array.from({ length: room.seats }, (_, i) => i).filter((i) => !occupied.has(i));
        return (
          <div key={room.id} style={{ marginBottom: 14 }}>
            <div className="section-title" style={{ marginBottom: 6 }}>{room.name}</div>
            {empty.length === 0 ? (
              <p className="muted fs-13">Full</p>
            ) : (
              <div className="chip-row">
                {empty.map((i) => (
                  <button key={i} className="chip" onClick={() => onPick(room.id, i)}>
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

// ---- View / edit a guest, unseat, or remove ----
function GuestEditorSheet({
  open,
  guest,
  roomName,
  seatIndexKey,
  onSave,
  onUnseat,
  onRemove,
  onClose,
}: {
  open: boolean;
  guest: Guest | null;
  roomName?: string;
  seatIndexKey: SeatIndexKey;
  onSave: (patch: { name: string; arrivalTime: string; arrived: boolean; notes: string }) => void;
  onUnseat: () => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [arrivalTime, setArrivalTime] = useState("");
  const [arrived, setArrived] = useState(false);
  const [notes, setNotes] = useState("");

  useMemo(() => {
    if (!open || !guest) return;
    setName(guest.name);
    setArrivalTime(guest.arrivalTime);
    setArrived(guest.arrived);
    setNotes(guest.notes);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, guest?.id]);

  if (!guest) return null;

  return (
    <BottomSheet open={open} onClose={onClose} title="Guest">
      {roomName && (
        <p className="muted fs-13" style={{ marginTop: 0 }}>
          Seated at {roomName}, seat {guest[seatIndexKey] + 1}
        </p>
      )}
      <div className="field">
        <label className="field__label" htmlFor="edit-guest-name">Name</label>
        <input id="edit-guest-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="field">
        <label className="field__label" htmlFor="edit-guest-arrival">Arrival time</label>
        <input
          id="edit-guest-arrival"
          type="time"
          className="input"
          value={arrivalTime}
          onChange={(e) => setArrivalTime(e.target.value)}
        />
      </div>
      <div className="field" style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <Checkbox checked={arrived} onChange={() => setArrived((v) => !v)} label="Mark as arrived" />
        <label className="field__label" style={{ margin: 0, cursor: "pointer" }} onClick={() => setArrived((v) => !v)}>
          Arrived
        </label>
      </div>
      <div className="field">
        <label className="field__label" htmlFor="edit-guest-notes">Notes</label>
        <input id="edit-guest-notes" className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      <button
        className="btn btn--primary btn--stack"
        disabled={!name.trim()}
        onClick={() => {
          onSave({ name: name.trim(), arrivalTime, arrived, notes: notes.trim() });
          onClose();
        }}
      >
        Save changes
      </button>
      {roomName && (
        <button className="btn btn--ghost btn--stack" onClick={() => { onUnseat(); onClose(); }}>
          <IconClose size={15} /> Unseat
        </button>
      )}
      <button className="btn btn--danger" onClick={onRemove}>
        <IconTrash size={15} /> Remove guest
      </button>
    </BottomSheet>
  );
}
