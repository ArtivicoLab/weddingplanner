// Wedding Party Gifts: gifts for wedding party members, grouped by member
// (mirroring WeddingPartyScreen's Bride/Groom grouping pattern, but grouped
// by member instead of side — a member can have more than one gift).
import { useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { PageTourButton } from "../../components/PageTourButton";
import { IconPartyGifts, IconPlus } from "../../components/icons";
import { usePartyGifts } from "../../stores/usePartyGifts";
import { useWeddingParty } from "../../stores/useWeddingParty";
import { useSettings } from "../../stores/useSettings";
import { onActivateKey } from "../../lib/a11y";
import { money } from "../../lib/ui";
import type { PartyGift } from "../../lib/types";
import { PartyGiftsSheet } from "./PartyGiftsSheet";

const STATUS_COLOR: Record<PartyGift["status"], string> = {
  Idea: "#aeb6c7",
  Ordered: "var(--warn)",
  Given: "var(--success)",
};

export function PartyGiftsScreen() {
  const { items: gifts } = usePartyGifts();
  const { items: members } = useWeddingParty();
  const { currency } = useSettings();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const totalCost = useMemo(() => gifts.reduce((a, g) => a + (g.cost || 0), 0), [gifts]);
  const givenCount = useMemo(() => gifts.filter((g) => g.status === "Given").length, [gifts]);

  const grouped = useMemo(() => {
    const m = new Map<string, PartyGift[]>();
    for (const g of gifts) {
      const key = g.weddingPartyMemberId;
      if (!m.has(key)) m.set(key, []);
      m.get(key)!.push(g);
    }
    return Array.from(m.entries())
      .map(([memberId, list]) => ({
        memberId,
        memberName: members.find((m) => m.id === memberId)?.name || "Unassigned member",
        list,
      }))
      .sort((a, b) => a.memberName.localeCompare(b.memberName));
  }, [gifts, members]);

  function openAdd() {
    setEditId(null);
    setSheetOpen(true);
  }
  function openEdit(id: string) {
    setEditId(id);
    setSheetOpen(true);
  }

  return (
    <div>
      <div className="spread" style={{ alignItems: "flex-start", gap: 12, marginBottom: "var(--sp-4)" }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>Wedding Party Gifts</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Gifts for everyone standing up with you, by person.</p>
        </div>
        <PageTourButton />
      </div>

      {members.length === 0 && gifts.length === 0 ? (
        <EmptyState
          icon={<IconPartyGifts size={28} />}
          title="Add wedding party members first"
          sub="Gifts are tied to a wedding party member — add your bridesmaids and groomsmen on the Wedding Party screen first."
        />
      ) : gifts.length === 0 ? (
        <EmptyState
          icon={<IconPartyGifts size={28} />}
          title="No gifts yet"
          sub="Add a gift idea for someone in your wedding party."
        >
          <button className="btn btn--primary btn--auto" onClick={openAdd}>
            <IconPlus size={16} /> Add your first gift
          </button>
        </EmptyState>
      ) : (
        <>
          <div className="stat-row" style={{ marginBottom: "var(--sp-4)" }} data-tour="partygifts-stats">
            <div className="card stat">
              <div className="k">Gifts</div>
              <div className="v">{gifts.length}</div>
            </div>
            <div className="card stat">
              <div className="k">Total cost</div>
              <div className="v">{money(totalCost, currency)}</div>
            </div>
            <div className="card stat">
              <div className="k">Given</div>
              <div className="v">{givenCount} / {gifts.length}</div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 12, marginBottom: "var(--sp-4)", flexWrap: "wrap" }}>
            <button className="btn btn--primary btn--auto" data-tour="partygifts-add" onClick={openAdd} disabled={members.length === 0}>
              <IconPlus size={16} /> Add Gift
            </button>
          </div>

          <div data-tour="partygifts-list">
            {grouped.map(({ memberId, memberName, list }) => (
              <section key={memberId || "unassigned"} className="taskgroup">
                <div className="taskgroup__head">
                  <h2>{memberName}</h2>
                  <span className="taskgroup__count">{list.length}</span>
                </div>
                <div className="taskgroup__card">
                  {list.map((g) => (
                    <PartyGiftRow key={g.id} gift={g} currency={currency} onOpen={() => openEdit(g.id)} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}

      <PartyGiftsSheet open={sheetOpen} giftId={editId} onClose={() => setSheetOpen(false)} />
    </div>
  );
}

function PartyGiftRow({ gift, currency, onOpen }: { gift: PartyGift; currency: string; onOpen: () => void }) {
  return (
    <div className="task" role="button" tabIndex={0} style={{ cursor: "pointer" }} onClick={onOpen} onKeyDown={onActivateKey(onOpen)}>
      <span className="task__body">
        <span className="task__title">{gift.item || "Untitled gift"}</span>
        <span className="task__meta">
          <span className="dotchip">
            <span className="dotchip__dot" style={{ background: STATUS_COLOR[gift.status] }} />
            {gift.status}
          </span>
          {gift.notes && <span className="muted fs-13">{gift.notes}</span>}
        </span>
      </span>
      {gift.cost > 0 && <span style={{ fontWeight: 700, flex: "none" }}>{money(gift.cost, currency)}</span>}
    </div>
  );
}
