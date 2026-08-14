// Wedding profile — the couple's own core details (Quick Setup for a
// single-wedding app). Writes straight through to Settings, same
// no-local-draft-state pattern SettingsScreen already uses: every field is
// wired directly to useSettings().update(...), nothing buffered locally.
import { IconWedding } from "../../components/icons";
import { PageTourButton } from "../../components/PageTourButton";
import { WeddingCountdown } from "../../components/WeddingCountdown";
import { useSettings } from "../../stores/useSettings";
import { useVendors } from "../../stores/useVendors";
import { fromISO, format, isValidISO } from "../../lib/dates";
import { findVendorByName, money, vendorPaidInFull } from "../../lib/ui";
import type { Settings } from "../../lib/types";

export function WeddingScreen() {
  const {
    partner1Name,
    partner2Name,
    weddingDate,
    weddingTime,
    proposalDate,
    venueName,
    venueAddress,
    totalBudget,
    currency,
    partner1Nickname,
    partner1Age,
    partner1Occupation,
    partner1Hometown,
    partner1Email,
    partner1Phone,
    partner1Culture,
    partner2Nickname,
    partner2Age,
    partner2Occupation,
    partner2Hometown,
    partner2Email,
    partner2Phone,
    partner2Culture,
    howWeMet,
    update,
  } = useSettings();
  const { items: vendors } = useVendors();

  const hasDate = !!weddingDate && isValidISO(weddingDate);
  // Loose name match against Vendors (see findVendorByName's doc comment) —
  // Settings.venueName has no real FK to a Vendor record, so this is how
  // "has the venue actually been paid" surfaces here at all.
  const venueVendor = findVendorByName(vendors, venueName);

  return (
    <div>
      <div className="spread" style={{ alignItems: "flex-start", gap: 12, marginBottom: "var(--sp-4)" }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 0 }}>Wedding</h1>
          <p className="page-sub">The core details of your day, in one place.</p>
        </div>
        <PageTourButton />
      </div>

      <div className="hero" style={{ marginBottom: "var(--sp-4)" }} data-tour="wedding-hero">
        <div className="hero-body">
          <div className="hero-top">
            <div style={{ flex: 1, minWidth: 0 }}>
              {!hasDate && (
                <div className="stat">
                  <div className="k">
                    {partner1Name || partner2Name
                      ? `${partner1Name || "Partner 1"} & ${partner2Name || "Partner 2"}`
                      : "Your wedding"}
                  </div>
                  <div className="v" style={{ fontSize: 22 }}>
                    Set your wedding date below to start the countdown.
                  </div>
                </div>
              )}
              {hasDate && (
                <WeddingCountdown
                  weddingDate={weddingDate}
                  weddingTime={weddingTime}
                  proposalDate={proposalDate}
                  partner1Name={partner1Name}
                  partner2Name={partner2Name}
                  venueName={venueName}
                />
              )}
              {hasDate && (
                <p className="muted fs-13" style={{ marginTop: 10, marginBottom: 0 }}>
                  {format(fromISO(weddingDate), "EEEE, MMMM d, yyyy")}
                  {weddingTime ? ` · ${weddingTime}` : ""}
                </p>
              )}
            </div>
            <span className="hub-card__ico" style={{ background: "var(--cat-rose)", flex: "none" }}>
              <IconWedding size={22} />
            </span>
          </div>
        </div>
      </div>

      <div className="section-title">The couple</div>
      <div className="card" data-tour="wedding-names" style={{ marginBottom: "var(--sp-4)" }}>
        <div className="field-row">
          <div className="field">
            <label className="field__label" htmlFor="wed-p1">Partner 1</label>
            <input
              id="wed-p1"
              className="input"
              value={partner1Name}
              placeholder="Their name"
              onChange={(e) => update({ partner1Name: e.target.value })}
            />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="wed-p2">Partner 2</label>
            <input
              id="wed-p2"
              className="input"
              value={partner2Name}
              placeholder="Their name"
              onChange={(e) => update({ partner2Name: e.target.value })}
            />
          </div>
        </div>
      </div>

      <div className="section-title">About the couple</div>
      <div className="grid-2" style={{ marginBottom: "var(--sp-4)" }} data-tour="wedding-profiles">
        <PartnerCard
          label="Partner 1"
          idPrefix="p1"
          fieldKey="partner1"
          nickname={partner1Nickname}
          age={partner1Age}
          occupation={partner1Occupation}
          hometown={partner1Hometown}
          email={partner1Email}
          phone={partner1Phone}
          culture={partner1Culture}
          update={update}
        />
        <PartnerCard
          label="Partner 2"
          idPrefix="p2"
          fieldKey="partner2"
          nickname={partner2Nickname}
          age={partner2Age}
          occupation={partner2Occupation}
          hometown={partner2Hometown}
          email={partner2Email}
          phone={partner2Phone}
          culture={partner2Culture}
          update={update}
        />
      </div>
      <div className="card" style={{ marginBottom: "var(--sp-4)" }}>
        <div className="field" style={{ marginBottom: 0 }}>
          <label className="field__label" htmlFor="wed-how-we-met">How we met</label>
          <textarea
            id="wed-how-we-met"
            className="textarea"
            value={howWeMet}
            placeholder="Your story, for the printable Wedding Day Guide"
            onChange={(e) => update({ howWeMet: e.target.value })}
          />
        </div>
      </div>

      <div className="section-title">Date &amp; time</div>
      <div className="card" style={{ marginBottom: "var(--sp-4)" }}>
        <div className="field-row">
          <div className="field">
            <label className="field__label" htmlFor="wed-date">Wedding date</label>
            <input
              id="wed-date"
              type="date"
              className="input"
              value={weddingDate}
              onChange={(e) => update({ weddingDate: e.target.value })}
            />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="wed-time">Wedding time</label>
            <input
              id="wed-time"
              type="time"
              className="input"
              value={weddingTime}
              onChange={(e) => update({ weddingTime: e.target.value })}
            />
          </div>
        </div>
        <div className="field" style={{ marginBottom: 0 }}>
          <label className="field__label" htmlFor="wed-proposal">Proposal date</label>
          <input
            id="wed-proposal"
            type="date"
            className="input"
            value={proposalDate}
            onChange={(e) => update({ proposalDate: e.target.value })}
          />
          <p className="muted fs-13" style={{ marginTop: 6 }}>
            Powers the "% of the journey" progress line on the countdown.
          </p>
        </div>
      </div>

      <div className="spread" style={{ alignItems: "baseline", marginBottom: 4 }}>
        <div className="section-title" style={{ marginBottom: 0 }}>Venue</div>
        {venueVendor && venueVendor.cost > 0 && (
          <span
            className="fs-13"
            style={{
              fontWeight: 700,
              flex: "none",
              color: vendorPaidInFull(venueVendor) ? "var(--success)" : venueVendor.totalPaid > 0 ? "var(--warn)" : "var(--muted)",
            }}
          >
            {vendorPaidInFull(venueVendor)
              ? "Paid in full"
              : venueVendor.totalPaid > 0
                ? `${money(venueVendor.totalPaid, currency)} paid`
                : "Not paid yet"}
          </span>
        )}
      </div>
      <div className="card" data-tour="wedding-venue" style={{ marginBottom: "var(--sp-4)" }}>
        <div className="field">
          <label className="field__label" htmlFor="wed-venue-name">Venue name</label>
          <input
            id="wed-venue-name"
            className="input"
            value={venueName}
            placeholder="e.g. The Garden Pavilion"
            onChange={(e) => update({ venueName: e.target.value })}
          />
        </div>
        <div className="field" style={{ marginBottom: 0 }}>
          <label className="field__label" htmlFor="wed-venue-address">Venue address</label>
          <input
            id="wed-venue-address"
            className="input"
            value={venueAddress}
            placeholder="Street, city, state"
            onChange={(e) => update({ venueAddress: e.target.value })}
          />
        </div>
        <p className="muted fs-13" style={{ marginTop: 10, marginBottom: 0 }}>
          Comparing venues? Marking a winner on Venue Comparison fills these in for you automatically.
        </p>
      </div>

      <div className="section-title">Budget</div>
      <div className="card" style={{ marginBottom: 0 }}>
        <div className="field" style={{ marginBottom: 0 }}>
          <label className="field__label" htmlFor="wed-budget">Total budget</label>
          <input
            id="wed-budget"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            className="input"
            value={totalBudget || totalBudget === 0 ? String(totalBudget) : ""}
            onFocus={(e) => e.target.select()}
            onChange={(e) => update({ totalBudget: Number(e.target.value) || 0 })}
          />
          <p className="muted fs-13" style={{ marginTop: 6 }}>
            Currently {money(totalBudget, currency)}. Tracked against every expense on the Budget screen.
          </p>
        </div>
      </div>
    </div>
  );
}

function PartnerCard({
  label,
  idPrefix,
  fieldKey,
  nickname,
  age,
  occupation,
  hometown,
  email,
  phone,
  culture,
  update,
}: {
  label: string;
  idPrefix: string;
  fieldKey: "partner1" | "partner2";
  nickname: string;
  age: string;
  occupation: string;
  hometown: string;
  email: string;
  phone: string;
  culture: string;
  update: (patch: Partial<Settings>) => void;
}) {
  function set(field: "Nickname" | "Age" | "Occupation" | "Hometown" | "Email" | "Phone" | "Culture", value: string) {
    update({ [`${fieldKey}${field}`]: value } as Partial<Settings>);
  }

  return (
    <div className="card">
      <div className="section-title" style={{ marginTop: 0 }}>{label}</div>
      <div className="field">
        <label className="field__label" htmlFor={`${idPrefix}-nickname`}>Nickname</label>
        <input id={`${idPrefix}-nickname`} className="input" value={nickname} onChange={(e) => set("Nickname", e.target.value)} />
      </div>
      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor={`${idPrefix}-age`}>Age</label>
          <input id={`${idPrefix}-age`} className="input" value={age} onChange={(e) => set("Age", e.target.value)} />
        </div>
        <div className="field">
          <label className="field__label" htmlFor={`${idPrefix}-occupation`}>Occupation</label>
          <input id={`${idPrefix}-occupation`} className="input" value={occupation} onChange={(e) => set("Occupation", e.target.value)} />
        </div>
      </div>
      <div className="field">
        <label className="field__label" htmlFor={`${idPrefix}-hometown`}>Hometown</label>
        <input id={`${idPrefix}-hometown`} className="input" value={hometown} onChange={(e) => set("Hometown", e.target.value)} />
      </div>
      <div className="field-row">
        <div className="field">
          <label className="field__label" htmlFor={`${idPrefix}-email`}>Email</label>
          <input id={`${idPrefix}-email`} type="email" className="input" value={email} onChange={(e) => set("Email", e.target.value)} />
        </div>
        <div className="field">
          <label className="field__label" htmlFor={`${idPrefix}-phone`}>Phone</label>
          <input id={`${idPrefix}-phone`} type="tel" className="input" value={phone} onChange={(e) => set("Phone", e.target.value)} />
        </div>
      </div>
      <div className="field" style={{ marginBottom: 0 }}>
        <label className="field__label" htmlFor={`${idPrefix}-culture`}>Culture / religion</label>
        <input id={`${idPrefix}-culture`} className="input" value={culture} onChange={(e) => set("Culture", e.target.value)} />
      </div>
    </div>
  );
}
