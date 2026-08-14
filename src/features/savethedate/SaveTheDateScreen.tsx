// Save the Date: a card-preview screen only — no new collection. Three
// static card templates auto-fill from the couple's own Wedding profile
// (Settings), styled with this app's own "First Love" tokens (pink/lavender
// gradient, serif display font, soft shadow) rather than any literal
// reference look. Below the previews: the guest list's save-the-date
// progress, read-only except for the "Fill in the Wedding profile" link.
import { useMemo } from "react";
import { EmptyState } from "../../components/EmptyState";
import { PageTourButton } from "../../components/PageTourButton";
import { ProgressRing } from "../../components/ProgressRing";
import { IconSaveTheDate, IconWedding } from "../../components/icons";
import { useSettings } from "../../stores/useSettings";
import { useGuests } from "../../stores/useGuests";
import { fromISO, format, isValidISO } from "../../lib/dates";
import { navigate } from "../../router";

const TEMPLATES = [
  { id: "classic", name: "Classic" },
  { id: "modern", name: "Modern Minimal" },
  { id: "botanical", name: "Soft Botanical" },
] as const;

export function SaveTheDateScreen() {
  const { partner1Name, partner2Name, weddingDate, venueName } = useSettings();
  const { items: guests } = useGuests();

  const hasDate = !!weddingDate && isValidISO(weddingDate);
  const dateLabel = hasDate ? format(fromISO(weddingDate), "MMMM d, yyyy") : "";
  const names = partner1Name || partner2Name ? `${partner1Name || "Partner 1"} & ${partner2Name || "Partner 2"}` : "Your Names";

  const sentCount = useMemo(() => guests.filter((g) => g.saveTheDateSent).length, [guests]);
  const progress = guests.length > 0 ? sentCount / guests.length : 0;

  return (
    <div>
      <div className="spread" style={{ alignItems: "flex-start", gap: 12, marginBottom: "var(--sp-4)" }}>
        <div>
          <h1 className="page-title" style={{ marginBottom: 4 }}>Save the Date</h1>
          <p className="page-sub" style={{ marginBottom: 0 }}>Preview card styles, and track who's gotten theirs.</p>
        </div>
        <PageTourButton />
      </div>

      {!hasDate ? (
        <div className="card">
          <EmptyState
            icon={<IconWedding size={28} />}
            title="Set your wedding date first"
            sub="Save the Date cards need a date and names to fill in — head to the Wedding screen to set them up."
          >
            <button className="btn btn--primary btn--auto" onClick={() => navigate("wedding")}>Go to Wedding profile</button>
          </EmptyState>
        </div>
      ) : (
        <>
          <div className="grid-3" style={{ marginBottom: "var(--sp-5)" }} data-tour="savethedate-cards">
            {TEMPLATES.map((t) => (
              <SaveTheDateCard key={t.id} templateId={t.id} templateName={t.name} names={names} dateLabel={dateLabel} venueName={venueName} />
            ))}
          </div>

          <div className="spread mb-1">
            <div className="section-title" style={{ marginBottom: 0 }}>Guest progress</div>
            {guests.length > 0 && (
              <button className="btn btn--link btn--auto" style={{ padding: 0 }} onClick={() => navigate("guests")}>View guests</button>
            )}
          </div>
          {guests.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={<IconSaveTheDate size={28} />}
                title="No guests yet"
                sub="Add guests on the Guests screen to track who's received theirs."
              >
                <button className="btn btn--primary btn--auto" onClick={() => navigate("guests")}>Go to Guests</button>
              </EmptyState>
            </div>
          ) : (
            <div className="card" style={{ display: "flex", alignItems: "center", gap: 20 }} data-tour="savethedate-progress">
              <ProgressRing value={progress} size={84} showPct label="Sent" />
              <div>
                <div className="stat">
                  <div className="k">Save the Dates sent</div>
                  <div className="v">{sentCount} / {guests.length}</div>
                </div>
                <p className="muted fs-13" style={{ marginTop: 6, marginBottom: 0 }}>
                  On the Guests screen, tap the small icon next to a guest's name to mark theirs sent (colors in
                  once tapped), or open the guest and check "Save the date sent" there.
                </p>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function SaveTheDateCard({
  templateId,
  templateName,
  names,
  dateLabel,
  venueName,
}: {
  templateId: string;
  templateName: string;
  names: string;
  dateLabel: string;
  venueName: string;
}) {
  const background =
    templateId === "classic"
      ? "linear-gradient(150deg, var(--accent-soft), var(--surface) 65%, var(--accent-2-soft))"
      : templateId === "modern"
        ? "var(--surface)"
        : "linear-gradient(160deg, var(--accent-2-soft), var(--surface) 60%, var(--accent-soft))";
  const border = templateId === "modern" ? "1.5px solid var(--accent-2)" : "1px solid var(--surface)";

  return (
    <div className="card" style={{ padding: 0, overflow: "hidden" }}>
      <div
        style={{
          background,
          border,
          borderRadius: "var(--r-card)",
          padding: "var(--sp-6) var(--sp-4)",
          textAlign: "center",
          minHeight: 220,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
        }}
      >
        <span className="muted fs-13" style={{ letterSpacing: "0.08em", textTransform: "uppercase" }}>
          Save the Date
        </span>
        <span
          style={{
            fontFamily: "var(--font-display)",
            fontSize: 24,
            fontWeight: 700,
            lineHeight: 1.25,
          }}
        >
          {names}
        </span>
        <span style={{ fontFamily: "var(--font-display)", fontSize: 17, color: "var(--accent-text)" }}>
          {dateLabel}
        </span>
        {venueName && <span className="muted fs-13">{venueName}</span>}
      </div>
      <div style={{ padding: "10px var(--sp-4) var(--sp-3)", textAlign: "center" }}>
        <span className="muted fs-13">{templateName}</span>
      </div>
    </div>
  );
}
