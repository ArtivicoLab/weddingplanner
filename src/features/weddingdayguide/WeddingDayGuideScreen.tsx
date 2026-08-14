// Wedding Day Guide: a read-only, printable compiled summary — Couple, Key
// Contacts (vendors), Wedding Party, Aisle Order, Itinerary, Seating summary.
// Not a mutation surface; everything here is already entered elsewhere
// (Wedding profile, Vendors, Wedding Party, Itinerary & Activities, Seating).
import { useMemo, useState } from "react";
import { navigate, type Route } from "../../router";
import { EmptyState } from "../../components/EmptyState";
import { PageTourButton } from "../../components/PageTourButton";
import {
  IconWeddingDayGuide,
  IconClipboard,
  IconWedding,
  IconVendors,
  IconWeddingParty,
  IconSchedule,
  IconSeat,
  IconEmergency,
  IconTrash,
  IconPlus,
  IconExternalLink,
} from "../../components/icons";
import { useSettings } from "../../stores/useSettings";
import { useVendors } from "../../stores/useVendors";
import { useWeddingParty } from "../../stores/useWeddingParty";
import { useAisleOrder } from "../../stores/useAisleOrder";
import { useSchedule } from "../../stores/useSchedule";
import { useRooms } from "../../stores/useRooms";
import { useGuests } from "../../stores/useGuests";
import { useEmergencyContacts } from "../../stores/useEmergencyContacts";
import { fromISO, format, isValidISO } from "../../lib/dates";
import type { WeddingPartyMember, WeddingSide } from "../../lib/types";

const SIDES: WeddingSide[] = ["Bride", "Groom"];

// Every section here is read-only, compiled from somewhere else in the app
// (see the file-top comment) — without a way back, fixing a typo you spot on
// the printed guide means hunting down which screen actually owns it (Aisle
// Order living inside the Wedding Party screen's own second tab was the
// complaint that prompted this: nothing on this page said so). Hidden on
// print — a paper copy has no screen to jump to.
function GuideEditLink({ route, query, label }: { route: Route; query?: Record<string, string>; label: string }) {
  return (
    <button type="button" className="guide-editlink no-print" onClick={() => navigate(route, query)}>
      {label} <IconExternalLink size={12} />
    </button>
  );
}

export function WeddingDayGuideScreen() {
  const settings = useSettings();
  const { items: vendors } = useVendors();
  const { items: partyMembers } = useWeddingParty();
  const { items: aislePositions } = useAisleOrder();
  const { items: scheduleItems } = useSchedule();
  const { items: rooms } = useRooms();
  const { items: guests } = useGuests();
  const { items: emergencyContacts, add: addEmergencyContact, remove: removeEmergencyContact } = useEmergencyContacts();

  const {
    partner1Name,
    partner2Name,
    partner1Nickname,
    partner2Nickname,
    partner1Hometown,
    partner2Hometown,
    partner1Phone,
    partner2Phone,
    partner1Email,
    partner2Email,
    howWeMet,
    weddingDate,
    weddingTime,
    venueName,
    venueAddress,
  } = settings;

  const hasDate = !!weddingDate && isValidISO(weddingDate);

  const bySide = useMemo(() => {
    const m = new Map<WeddingSide, WeddingPartyMember[]>();
    for (const s of SIDES) m.set(s, []);
    for (const w of partyMembers) {
      if (!m.has(w.side)) m.set(w.side, []);
      m.get(w.side)!.push(w);
    }
    return m;
  }, [partyMembers]);

  const sortedAisle = useMemo(() => [...aislePositions].sort((a, b) => a.order - b.order), [aislePositions]);

  const weddingDayItinerary = useMemo(
    () =>
      scheduleItems
        .filter((s) => s.kind === "Itinerary" && (s.occasion === "Wedding" || s.occasion === ""))
        .sort((a, b) => (a.time || "").localeCompare(b.time || "")),
    [scheduleItems]
  );

  const receptionRooms = useMemo(() => rooms.filter((r) => r.occasion === "Reception"), [rooms]);
  const seatedByRoom = useMemo(() => {
    const m = new Map<string, number>();
    for (const g of guests) {
      if (g.receptionRoomId) m.set(g.receptionRoomId, (m.get(g.receptionRoomId) ?? 0) + 1);
    }
    return m;
  }, [guests]);
  const receptionSeatedCount = useMemo(
    () => guests.filter((g) => g.receptionRoomId).length,
    [guests]
  );
  const receptionOpenSeats = useMemo(
    () => receptionRooms.reduce((a, r) => a + Math.max(0, r.seats - (seatedByRoom.get(r.id) ?? 0)), 0),
    [receptionRooms, seatedByRoom]
  );

  const hasAnyContent =
    !!(partner1Name || partner2Name) || vendors.length > 0 || partyMembers.length > 0 || emergencyContacts.length > 0;

  return (
    <div>
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .printable-guide, .printable-guide * { visibility: visible; }
          .printable-guide {
            position: absolute;
            inset: 0;
            width: 100%;
            padding: 0;
            box-shadow: none;
          }
          .printable-guide .no-print { display: none !important; }
        }
      `}</style>

      <div className="spread no-print" style={{ alignItems: "flex-start", gap: 12, marginBottom: "var(--sp-4)" }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>Wedding Day Guide</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>A compiled, printable summary of the day — couple, contacts, wedding party, aisle order.</p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <PageTourButton />
          <button className="btn btn--primary btn--auto" data-tour="guide-print" onClick={() => window.print()}>
            <IconClipboard size={16} /> Print
          </button>
        </div>
      </div>

      {!hasAnyContent ? (
        <div className="card">
          <EmptyState
            icon={<IconWeddingDayGuide size={28} />}
            title="Nothing to show yet"
            sub="Fill in your Wedding profile, add vendors, and add wedding party members to build out this guide."
          />
        </div>
      ) : (
        <div className="printable-guide">
          <section className="card" style={{ marginBottom: "var(--sp-4)" }}>
            <div className="section-title" style={{ marginTop: 0, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <IconWedding size={16} /> Couple
              </span>
              <GuideEditLink route="wedding" label="Edit" />
            </div>
            <div className="grid-2">
              <div>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 700 }}>
                  {partner1Name || "Partner 1"}{partner1Nickname ? ` "${partner1Nickname}"` : ""}
                </div>
                {partner1Hometown && <div className="muted fs-13">{partner1Hometown}</div>}
                {partner1Phone && <div className="muted fs-13">{partner1Phone}</div>}
                {partner1Email && <div className="muted fs-13">{partner1Email}</div>}
              </div>
              <div>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 700 }}>
                  {partner2Name || "Partner 2"}{partner2Nickname ? ` "${partner2Nickname}"` : ""}
                </div>
                {partner2Hometown && <div className="muted fs-13">{partner2Hometown}</div>}
                {partner2Phone && <div className="muted fs-13">{partner2Phone}</div>}
                {partner2Email && <div className="muted fs-13">{partner2Email}</div>}
              </div>
            </div>
            {(hasDate || venueName) && (
              <p className="fs-13" style={{ marginTop: 12, marginBottom: 0 }}>
                {hasDate && <b className="txt-strong">{format(fromISO(weddingDate), "EEEE, MMMM d, yyyy")}</b>}
                {weddingTime ? ` · ${weddingTime}` : ""}
                {venueName ? ` · ${venueName}` : ""}
                {venueAddress ? ` — ${venueAddress}` : ""}
              </p>
            )}
            {howWeMet && (
              <p className="muted fs-13" style={{ marginTop: 8, marginBottom: 0, lineHeight: 1.55 }}>{howWeMet}</p>
            )}
          </section>

          <section style={{ marginBottom: "var(--sp-4)" }} data-tour="guide-emergency">
            <div className="section-title">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <IconEmergency size={16} /> Emergency Contacts
              </span>
            </div>
            <div className="card">
              {emergencyContacts.length === 0 ? (
                <p className="muted fs-13" style={{ margin: "0 0 10px" }}>
                  No emergency contacts yet — add family members or wedding party leads worth a one-tap call on the day.
                </p>
              ) : (
                <div className="expense-list" style={{ marginBottom: 10 }}>
                  {emergencyContacts.map((c) => (
                    <div key={c.id} className="task">
                      <span className="task__body">
                        <span className="task__title">{c.name || "Unnamed"}</span>
                        <span className="task__meta">
                          {c.role && <span className="muted fs-13">{c.role}</span>}
                          {c.phone && <span className="muted fs-13">{c.phone}</span>}
                        </span>
                      </span>
                      <button
                        className="icon-btn no-print"
                        aria-label={`Remove ${c.name || "contact"}`}
                        style={{ flex: "none" }}
                        onClick={() => removeEmergencyContact(c.id)}
                      >
                        <IconTrash size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="no-print">
                <EmergencyContactAddRow onAdd={(name, role, phone) => addEmergencyContact({ name, role, phone, notes: "" })} />
              </div>
            </div>
          </section>

          <section style={{ marginBottom: "var(--sp-4)" }}>
            <div className="section-title" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <IconVendors size={16} /> Key Contacts
              </span>
              <GuideEditLink route="vendors" label="Edit" />
            </div>
            {vendors.length === 0 ? (
              <div className="card"><p className="muted fs-13" style={{ margin: 0 }}>No vendors added yet.</p></div>
            ) : (
              <div className="card" style={{ padding: 0 }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr>
                      {["Category", "Name", "Phone", "Email"].map((h) => (
                        <th key={h} style={{ textAlign: "left", padding: "10px 16px", fontSize: 12.5, color: "var(--muted)", borderBottom: "1px solid var(--hairline)" }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {vendors.map((v) => (
                      <tr key={v.id}>
                        <td style={{ padding: "9px 16px", borderBottom: "1px solid var(--hairline)", fontSize: 13.5 }}>{v.category || "—"}</td>
                        <td style={{ padding: "9px 16px", borderBottom: "1px solid var(--hairline)", fontSize: 13.5, fontWeight: 650 }}>{v.name || "Unnamed"}</td>
                        <td style={{ padding: "9px 16px", borderBottom: "1px solid var(--hairline)", fontSize: 13.5 }}>{v.phone || "—"}</td>
                        <td style={{ padding: "9px 16px", borderBottom: "1px solid var(--hairline)", fontSize: 13.5 }}>{v.email || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section style={{ marginBottom: "var(--sp-4)" }}>
            <div className="section-title" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <IconWeddingParty size={16} /> Wedding Party
              </span>
              <GuideEditLink route="weddingparty" label="Edit" />
            </div>
            {partyMembers.length === 0 ? (
              <div className="card"><p className="muted fs-13" style={{ margin: 0 }}>No wedding party members added yet.</p></div>
            ) : (
              <div className="grid-2">
                {SIDES.map((side) => {
                  const list = bySide.get(side) ?? [];
                  if (list.length === 0) return null;
                  return (
                    <div key={side} className="card">
                      <div className="section-title" style={{ marginTop: 0 }}>{side}</div>
                      {list.map((m) => (
                        <p key={m.id} className="fs-13" style={{ margin: "0 0 6px" }}>
                          <b className="txt-strong">{m.name || "Unnamed"}</b>{m.role ? ` — ${m.role}` : ""}
                        </p>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section>
            <div className="section-title" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              Aisle Order
              <GuideEditLink route="weddingparty" query={{ tab: "aisle" }} label="Edit" />
            </div>
            {sortedAisle.length === 0 ? (
              <div className="card"><p className="muted fs-13" style={{ margin: 0 }}>No processional order set yet.</p></div>
            ) : (
              <div className="card">
                <ol style={{ margin: 0, paddingLeft: 20 }}>
                  {sortedAisle.map((p) => {
                    const pairLabel = [
                      p.nameA && `${p.nameA}${p.roleA ? ` (${p.roleA})` : ""}`,
                      p.nameB && `${p.nameB}${p.roleB ? ` (${p.roleB})` : ""}`,
                    ]
                      .filter(Boolean)
                      .join(" & ");
                    return (
                      <li key={p.id} className="fs-13" style={{ marginBottom: 6 }}>
                        {pairLabel || "Unnamed position"}
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}
          </section>

          <section style={{ marginTop: "var(--sp-4)", marginBottom: "var(--sp-4)" }} data-tour="guide-itinerary">
            <div className="section-title" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <IconSchedule size={16} /> Wedding Day Itinerary
              </span>
              <GuideEditLink route="itinerary" label="Edit" />
            </div>
            {weddingDayItinerary.length === 0 ? (
              <div className="card"><p className="muted fs-13" style={{ margin: 0 }}>No itinerary items set yet.</p></div>
            ) : (
              <div className="card" style={{ padding: 0 }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr>
                      {["Time", "Event", "Location", "In charge"].map((h) => (
                        <th key={h} style={{ textAlign: "left", padding: "10px 16px", fontSize: 12.5, color: "var(--muted)", borderBottom: "1px solid var(--hairline)" }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {weddingDayItinerary.map((s) => (
                      <tr key={s.id}>
                        <td style={{ padding: "9px 16px", borderBottom: "1px solid var(--hairline)", fontSize: 13.5, fontWeight: 650 }}>{s.time || "—"}</td>
                        <td style={{ padding: "9px 16px", borderBottom: "1px solid var(--hairline)", fontSize: 13.5 }}>{s.title || "Untitled"}</td>
                        <td style={{ padding: "9px 16px", borderBottom: "1px solid var(--hairline)", fontSize: 13.5 }}>{s.location || "—"}</td>
                        <td style={{ padding: "9px 16px", borderBottom: "1px solid var(--hairline)", fontSize: 13.5 }}>{s.personInCharge || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section>
            <div className="section-title" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <IconSeat size={16} /> Seating (Reception)
              </span>
              <GuideEditLink route="seating" label="Edit" />
            </div>
            {receptionRooms.length === 0 ? (
              <div className="card"><p className="muted fs-13" style={{ margin: 0 }}>No reception tables set up yet.</p></div>
            ) : (
              <div className="card">
                <div className="guide-seatstats">
                  <span><b className="txt-strong">{receptionRooms.length}</b> table{receptionRooms.length === 1 ? "" : "s"}</span>
                  <span><b className="txt-strong">{receptionSeatedCount}</b> guest{receptionSeatedCount === 1 ? "" : "s"} seated</span>
                  {receptionOpenSeats > 0 ? (
                    <span className="guide-seatstats__open">
                      <b>{receptionOpenSeats}</b> open seat{receptionOpenSeats === 1 ? "" : "s"}
                    </span>
                  ) : (
                    <span className="guide-seatstats__full">Every seat filled</span>
                  )}
                </div>
                <div className="guide-tablegrid">
                  {receptionRooms.map((r) => {
                    const seated = seatedByRoom.get(r.id) ?? 0;
                    const open = Math.max(0, r.seats - seated);
                    return (
                      <div key={r.id} className={`guide-tabletile${open > 0 ? " guide-tabletile--open" : ""}`}>
                        <span className="guide-tabletile__row">
                          <span className="guide-tabletile__name">{r.name || "Unnamed table"}</span>
                          <span className="guide-tabletile__count">{seated}/{r.seats}</span>
                        </span>
                        <span className="guide-tabletile__bar" aria-hidden>
                          <span style={{ width: `${r.seats > 0 ? Math.min(100, (seated / r.seats) * 100) : 0}%` }} />
                        </span>
                      </div>
                    );
                  })}
                </div>
                <p className="muted fs-13" style={{ margin: "12px 0 0" }}>
                  Seat-by-seat assignments and the floor plan live on the Seating screen.
                </p>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function EmergencyContactAddRow({ onAdd }: { onAdd: (name: string, role: string, phone: string) => void }) {
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [phone, setPhone] = useState("");

  function submit() {
    if (!name.trim()) return;
    onAdd(name.trim(), role.trim(), phone.trim());
    setName("");
    setRole("");
    setPhone("");
  }

  return (
    <div className="field-row" style={{ marginBottom: 0 }}>
      <div className="field" style={{ marginBottom: 0 }}>
        <label className="field__label" htmlFor="emg-name">Name</label>
        <input id="emg-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="field" style={{ marginBottom: 0 }}>
        <label className="field__label" htmlFor="emg-role">Role</label>
        <input id="emg-role" className="input" placeholder="e.g. Maid of Honor" value={role} onChange={(e) => setRole(e.target.value)} />
      </div>
      <div className="field" style={{ marginBottom: 0, maxWidth: 150 }}>
        <label className="field__label" htmlFor="emg-phone">Phone</label>
        <input id="emg-phone" className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      <button className="btn btn--primary btn--auto" style={{ flex: "none", alignSelf: "flex-end" }} onClick={submit} disabled={!name.trim()}>
        <IconPlus size={16} /> Add
      </button>
    </div>
  );
}
