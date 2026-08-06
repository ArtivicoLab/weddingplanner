// Venue Comparison: a card-per-venue grid for weighing candidate venues
// before booking one. Distinct from Vendors — this is a pre-decision side-
// by-side tool. Marking a card "winner" copies its name/address into the
// Settings wedding-profile venue fields.
import { useMemo, useState } from "react";
import { EmptyState } from "../../components/EmptyState";
import { PageTourButton } from "../../components/PageTourButton";
import { ContactChips } from "../../components/ContactChips";
import { IconVenue, IconPlus, IconWinner, IconGuests } from "../../components/icons";
import { useVenueOptions } from "../../stores/useVenueOptions";
import { useSettings } from "../../stores/useSettings";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { money, venueOptionTotal } from "../../lib/ui";
import type { VenueOption } from "../../lib/types";
import { VenueOptionSheet } from "./VenueOptionSheet";

export function VenueComparisonScreen() {
  const { items: venues, update, remove } = useVenueOptions();
  const { currency, update: updateSettings } = useSettings();
  const { show } = useToast();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const sorted = useMemo(
    () => [...venues].sort((a, b) => (b.isWinner ? 1 : 0) - (a.isWinner ? 1 : 0) || venueOptionTotal(a) - venueOptionTotal(b)),
    [venues]
  );

  function openAdd() {
    setEditId(null);
    setSheetOpen(true);
  }
  function openEdit(id: string) {
    setEditId(id);
    setSheetOpen(true);
  }

  function markWinner(v: VenueOption) {
    for (const other of venues) {
      if (other.id === v.id && other.isWinner) continue;
      if (other.id === v.id) update(other.id, { isWinner: true });
      else if (other.isWinner) update(other.id, { isWinner: false });
    }
    updateSettings({ venueName: v.name, venueAddress: v.address });
    show({ message: `${v.name || "This venue"} set as your venue.` });
  }

  // Mirrors markWinner: only clears the profile fields if they still match
  // THIS venue — if the couple already changed the venue name/address by
  // hand since marking it (or another venue was marked winner after this
  // one, which already overwrote them), removing this stale winner has
  // nothing to clear and must not clobber whatever's there now.
  function unmarkWinner(v: VenueOption) {
    update(v.id, { isWinner: false });
    const s = useSettings.getState();
    if (s.venueName === v.name && s.venueAddress === v.address) {
      updateSettings({ venueName: "", venueAddress: "" });
    }
    show({ message: `${v.name || "This venue"} is no longer your winner.` });
  }

  async function handleRemove(v: VenueOption) {
    const ok = await confirmDialog({
      title: `Remove ${v.name || "this venue"}?`,
      message: "This can't be undone.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    remove(v.id);
    show({ message: "Venue removed" });
  }

  return (
    <div>
      <div className="spread" style={{ alignItems: "flex-start", gap: 12, marginBottom: "var(--sp-4)" }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>Venue Comparison</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Weigh your candidate venues side by side.</p>
        </div>
        <PageTourButton />
      </div>

      {venues.length === 0 ? (
        <EmptyState
          icon={<img src="/decor/sticker-arch.webp" alt="" width={36} style={{ objectFit: "contain" }} />}
          title="No venues yet"
          sub="Add a candidate venue to start comparing costs, capacity, and contact info."
        >
          <button className="btn btn--primary btn--auto" onClick={openAdd}>
            <IconPlus size={16} /> Add your first venue
          </button>
        </EmptyState>
      ) : (
        <>
          <button className="btn btn--primary btn--auto" data-tour="venues-add" style={{ marginBottom: "var(--sp-4)" }} onClick={openAdd}>
            <IconPlus size={16} /> Add Venue
          </button>

          <div className="grid-dash" data-tour="venues-list">
            {sorted.map((v) => {
              const total = venueOptionTotal(v);
              return (
                <div key={v.id} className={`card${v.isWinner ? " venuecard--winner" : ""}`} style={v.isWinner ? { boxShadow: "0 0 0 2px var(--accent)" } : undefined}>
                  {v.photoUrl ? (
                    <img
                      src={v.photoUrl}
                      alt=""
                      style={{ width: "100%", height: 120, objectFit: "cover", borderRadius: 12, marginBottom: 10 }}
                    />
                  ) : (
                    <div
                      aria-hidden
                      style={{
                        width: "100%",
                        height: 120,
                        borderRadius: 12,
                        marginBottom: 10,
                        display: "grid",
                        placeItems: "center",
                        background: "var(--surface-2)",
                        color: "var(--muted)",
                      }}
                    >
                      <IconVenue size={28} />
                    </div>
                  )}
                  <div className="spread" style={{ alignItems: "flex-start" }}>
                    <button
                      className="task__title"
                      style={{ background: "none", border: "none", padding: 0, textAlign: "left", cursor: "pointer", fontSize: 15 }}
                      onClick={() => openEdit(v.id)}
                    >
                      {v.name || "Untitled venue"}
                    </button>
                    {v.isWinner && (
                      <span className="pill" style={{ color: "var(--accent-text)", background: "var(--accent-soft)", flex: "none" }}>
                        <IconWinner size={12} /> Winner
                      </span>
                    )}
                  </div>
                  <div className="muted fs-13" style={{ marginTop: 4, marginBottom: 10 }}>
                    {v.address || "No address yet"}
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
                    {v.capacity > 0 && (
                      <span className="dotchip"><IconGuests size={11} /> {v.capacity} guests</span>
                    )}
                    <span className="dotchip">{v.indoorOutdoor}</span>
                    {v.exclusiveUse && <span className="dotchip">Exclusive use</span>}
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
                    <ContactChips phone={v.phone} email={v.email} website={v.website} />
                  </div>
                  <div className="love-divider" style={{ margin: "8px 0" }} />
                  <div className="spread">
                    <span className="muted fs-13">Estimated total</span>
                    <span style={{ fontWeight: 800, fontFamily: "var(--font-display)" }}>{money(total, currency)}</span>
                  </div>
                  <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                    {v.isWinner ? (
                      <button className="btn btn--ghost btn--auto" onClick={() => unmarkWinner(v)}>
                        <IconWinner size={14} /> Remove winner
                      </button>
                    ) : (
                      <button className="btn btn--primary btn--auto" onClick={() => markWinner(v)}>
                        <IconWinner size={14} /> Mark as winner
                      </button>
                    )}
                    <button className="btn btn--ghost btn--auto" onClick={() => openEdit(v.id)}>Edit</button>
                    <button className="btn btn--ghost btn--auto" onClick={() => void handleRemove(v)}>Remove</button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <VenueOptionSheet open={sheetOpen} venueId={editId} onClose={() => setSheetOpen(false)} />
    </div>
  );
}
