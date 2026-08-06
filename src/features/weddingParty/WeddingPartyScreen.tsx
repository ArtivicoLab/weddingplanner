// Wedding Party: everyone standing up with the couple, grouped by side
// (Bride / Groom section headers). Own collection, distinct from the general
// Guest List — carries duties/gift-idea fields the reference product tracks
// separately.
import { useEffect, useMemo, useState } from "react";
import { routeQuery } from "../../router";
import { EmptyState } from "../../components/EmptyState";
import { PageTourButton } from "../../components/PageTourButton";
import { Segmented } from "../../components/Segmented";
import { ContactChips } from "../../components/ContactChips";
import {
  IconWeddingParty,
  IconPlus,
  IconChevronUp,
  IconChevronDown,
} from "../../components/icons";
import { useWeddingParty } from "../../stores/useWeddingParty";
import { useAisleOrder } from "../../stores/useAisleOrder";
import { useGuests } from "../../stores/useGuests";
import { onActivateKey } from "../../lib/a11y";
import { RSVP_COLOR, RSVP_LABEL } from "../../lib/ui";
import type { AislePosition, Guest, WeddingPartyMember, WeddingSide } from "../../lib/types";
import { WeddingPartySheet } from "./WeddingPartySheet";
import { AisleOrderSheet } from "./AisleOrderSheet";

const SIDES: WeddingSide[] = ["Bride", "Groom"];
type Tab = "party" | "aisle";

export function WeddingPartyScreen() {
  const [tab, setTab] = useState<Tab>("party");

  // A link elsewhere in the app (the Wedding Day Guide's Aisle Order
  // section) can land here already switched to the Aisle Order tab via
  // ?tab=aisle, instead of dropping onto the Wedding Party tab and leaving
  // the visitor to find Aisle Order themselves.
  useEffect(() => {
    if (routeQuery().get("tab") === "aisle") setTab("aisle");
  }, []);

  return (
    <div>
      <div className="spread" style={{ alignItems: "flex-start", gap: 12, marginBottom: "var(--sp-3)" }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>Wedding Party</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Everyone standing up with you, on both sides.</p>
        </div>
        <PageTourButton />
      </div>

      <div style={{ marginBottom: "var(--sp-4)" }} data-tour="party-tabs">
        <Segmented
          options={[
            { value: "party", label: "Wedding Party", dataTour: "party-tab-party" },
            { value: "aisle", label: "Aisle Order", dataTour: "party-tab-aisle" },
          ]}
          value={tab}
          onChange={(v) => setTab(v as Tab)}
        />
      </div>

      {tab === "party" ? <PartyList /> : <AisleOrderList />}
    </div>
  );
}

function PartyList() {
  const { items: members } = useWeddingParty();
  const { items: guests } = useGuests();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const bySide = useMemo(() => {
    const m = new Map<WeddingSide, WeddingPartyMember[]>();
    for (const s of SIDES) m.set(s, []);
    for (const w of members) {
      if (!m.has(w.side)) m.set(w.side, []);
      m.get(w.side)!.push(w);
    }
    return m;
  }, [members]);

  function openAdd() {
    setEditId(null);
    setSheetOpen(true);
  }
  function openEdit(id: string) {
    setEditId(id);
    setSheetOpen(true);
  }

  return (
    <>
      {members.length === 0 ? (
        <EmptyState
          icon={<img src="/decor/sticker-rings.webp" alt="" width={36} style={{ objectFit: "contain" }} />}
          title="No wedding party members yet"
          sub="Add your bridesmaids, groomsmen, and everyone else standing up with you."
        >
          <button className="btn btn--primary btn--auto" onClick={openAdd}>
            <IconPlus size={16} /> Add your first member
          </button>
        </EmptyState>
      ) : (
        <>
          <button className="btn btn--primary btn--auto" data-tour="party-add" style={{ marginBottom: "var(--sp-4)" }} onClick={openAdd}>
            <IconPlus size={16} /> Add Member
          </button>

          <div data-tour="party-list">
            {SIDES.map((side) => {
              const list = bySide.get(side) ?? [];
              if (list.length === 0) return null;
              return (
                <section key={side} className="taskgroup">
                  <div className="taskgroup__head">
                    <h2>{side}</h2>
                    <span className="taskgroup__count">{list.length}</span>
                  </div>
                  <div className="taskgroup__card">
                    {list.map((w) => (
                      <MemberRow key={w.id} member={w} guests={guests} onOpen={() => openEdit(w.id)} />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}

      <WeddingPartySheet open={sheetOpen} memberId={editId} onClose={() => setSheetOpen(false)} />
    </>
  );
}

function AisleOrderList() {
  const { items: positions, update } = useAisleOrder();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const sorted = useMemo(() => [...positions].sort((a, b) => a.order - b.order), [positions]);

  function openAdd() {
    setEditId(null);
    setSheetOpen(true);
  }
  function openEdit(id: string) {
    setEditId(id);
    setSheetOpen(true);
  }

  function move(index: number, dir: -1 | 1) {
    const other = sorted[index + dir];
    const current = sorted[index];
    if (!other) return;
    update(current.id, { order: other.order });
    update(other.id, { order: current.order });
  }

  return (
    <>
      {sorted.length === 0 ? (
        <EmptyState
          icon={<IconWeddingParty size={28} />}
          title="No processional order set yet"
          sub="Plan who walks down the aisle, and in what order, in pairs."
        >
          <button className="btn btn--primary btn--auto" onClick={openAdd}>
            <IconPlus size={16} /> Add your first position
          </button>
        </EmptyState>
      ) : (
        <>
          <button className="btn btn--primary btn--auto" data-tour="aisle-add" style={{ marginBottom: "var(--sp-4)" }} onClick={openAdd}>
            <IconPlus size={16} /> Add Position
          </button>
          <div className="taskgroup__card" data-tour="aisle-list">
            {sorted.map((p, i) => (
              <AisleRow
                key={p.id}
                position={p}
                index={i}
                canMoveUp={i > 0}
                canMoveDown={i < sorted.length - 1}
                onMoveUp={() => move(i, -1)}
                onMoveDown={() => move(i, 1)}
                onOpen={() => openEdit(p.id)}
              />
            ))}
          </div>
        </>
      )}

      <AisleOrderSheet open={sheetOpen} positionId={editId} onClose={() => setSheetOpen(false)} />
    </>
  );
}

function AisleRow({
  position,
  index,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  onOpen,
}: {
  position: AislePosition;
  index: number;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onOpen: () => void;
}) {
  const pairLabel = [
    position.nameA && `${position.nameA}${position.roleA ? ` (${position.roleA})` : ""}`,
    position.nameB && `${position.nameB}${position.roleB ? ` (${position.roleB})` : ""}`,
  ]
    .filter(Boolean)
    .join(" & ");

  return (
    <div className="task" role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={onOpen} onKeyDown={onActivateKey(onOpen)}>
      <span className="pill" style={{ marginRight: 8 }}>{index + 1}</span>
      <span className="task__body">
        <span className="task__title">{pairLabel || "Unnamed position"}</span>
        {position.notes && <span className="task__meta"><span className="muted fs-13">{position.notes}</span></span>}
      </span>
      <span className="row" style={{ gap: 2 }}>
        <button
          className="icon-btn"
          aria-label="Move earlier"
          disabled={!canMoveUp}
          onClick={(e) => {
            e.stopPropagation();
            onMoveUp();
          }}
        >
          <IconChevronUp size={16} />
        </button>
        <button
          className="icon-btn"
          aria-label="Move later"
          disabled={!canMoveDown}
          onClick={(e) => {
            e.stopPropagation();
            onMoveDown();
          }}
        >
          <IconChevronDown size={16} />
        </button>
      </span>
    </div>
  );
}

function MemberRow({ member, guests, onOpen }: { member: WeddingPartyMember; guests: Guest[]; onOpen: () => void }) {
  const linkedGuest = member.guestId ? guests.find((g) => g.id === member.guestId) : undefined;
  return (
    <div className="task" role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={onOpen} onKeyDown={onActivateKey(onOpen)}>
      <span className="task__body">
        <span className="task__title">{member.name || "Unnamed"}</span>
        <span className="task__meta">
          <span className="pill" style={{ color: "var(--accent-text)", background: "var(--accent-soft)", border: "none" }}>
            {member.role || "No role set"}
          </span>
          {/* Live off the linked Guest record, not a cached field — this is
              exactly the "they'll also have a seat and show as attending"
              status that made a disconnected copy the wrong call. */}
          {linkedGuest && (
            <span className="fs-13" style={{ color: RSVP_COLOR[linkedGuest.rsvp], fontWeight: 700 }}>
              RSVP {RSVP_LABEL[linkedGuest.rsvp]}
            </span>
          )}
          <ContactChips phone={member.phone} email={member.email} />
          {member.duties && <span className="muted fs-13">{member.duties}</span>}
        </span>
      </span>
    </div>
  );
}
