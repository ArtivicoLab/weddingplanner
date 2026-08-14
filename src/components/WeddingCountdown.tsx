// Live wedding countdown, precise to the millisecond — the emotional
// centerpiece of both the Wedding screen's hero and the Dashboard's
// full-width Days-to-go band (only one route is mounted at a time, so the
// 60fps tick never runs twice).
//
// Visual design: the "wire glint" composition from the owner-supplied
// countdown_v5_wire_glint.html mockup (2026-08-03) — a centered column of
// giant serif day numeral + italic "until 'I do'" caption, a 1px
// proposal→wedding "journey" progress wire with a traveling glint, tracked
// side labels, and an inline serif HH MM SS clock line. The mockup's hexes
// are translated to theme tokens per the app's standing mockups-are-specs-
// not-palettes rule. The proposal date comes from Settings.proposalDate;
// without one the wire still animates but shows no fill or percent.
//
// Ticks on requestAnimationFrame, not setInterval: the milliseconds readout
// should roll as fast as the display can paint, and rAF pauses for free in
// backgrounded tabs. The 60fps re-render is confined to THIS small subtree —
// parents pass the target once and never re-render from the tick.
//
// prefers-reduced-motion: the whole point of the ms readout is rapid visual
// change, which is exactly what that setting asks to avoid — so it drops to
// a once-per-second setInterval tick and hides the milliseconds entirely
// rather than freezing them (a stuck ".000" reads as broken).
//
// Once the moment passes, the same clock counts UP from "I do" instead of
// showing a dash — a wedding app's countdown shouldn't die at zero.
//
// Every minute rollover (and once on mount) the hero variant throws a petal
// splash — a one-shot radial burst of the same pastel petal art the ambient
// PetalFall layer uses, so the two effects read as one system. Same
// remove-after-animation pattern as LockGatedButton's confetti.
import { useEffect, useMemo, useRef, useState } from "react";
import { format, formatTimeOfDay, fromISO, isValidISO } from "../lib/dates";
import { WeddingFireworks } from "./WeddingFireworks";

interface Parts {
  past: boolean; // true once the wedding moment has passed (clock counts up)
  days: number;
  hours: string; // zero-padded for stable-width display
  minutes: string;
  seconds: string;
  ms: string; // 3 digits
}

/** Epoch ms of the wedding moment — midnight of weddingDate unless a valid
    "HH:mm" weddingTime moves it later into the day. */
export function weddingMoment(weddingDate: string, weddingTime: string): number | null {
  if (!weddingDate || !isValidISO(weddingDate)) return null;
  const d = fromISO(weddingDate);
  const m = /^(\d{1,2}):(\d{2})$/.exec(weddingTime);
  if (m) d.setHours(Number(m[1]), Number(m[2]), 0, 0);
  return d.getTime();
}

function split(target: number, now: number): Parts {
  const past = now >= target;
  const diff = Math.abs(target - now);
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor(diff / 3_600_000) % 24;
  const minutes = Math.floor(diff / 60_000) % 60;
  const seconds = Math.floor(diff / 1000) % 60;
  const ms = diff % 1000;
  return {
    past,
    days,
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    seconds: String(seconds).padStart(2, "0"),
    ms: String(ms).padStart(3, "0"),
  };
}

const reduced = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Same six pastels as PetalFall's PALETTE (base fading to edge) so the burst
// and the ambient fall read as one flower system, not two effects.
const PETAL_COLORS = [
  { base: "#fdf4e4", edge: "#f2a8bd" }, // blush pink
  { base: "#fdf1e8", edge: "#e8798f" }, // deep rose
  { base: "#fdf6e6", edge: "#f6bd8e" }, // peach
  { base: "#fefaee", edge: "#eee0bc" }, // cream
  { base: "#fbf3f6", edge: "#d3aada" }, // lilac
  { base: "#f4f8fd", edge: "#bad0ec" }, // powder blue
];

// PetalFall's almond petal outline — the simplest of the six reference
// shapes, ideal at burst size where fine vein detail would just shimmer.
const PETAL_PATH = "M50 2c27 29 39 66 0 117C11 68 23 31 50 2Z";

interface BurstPiece {
  dx: number; // final x offset, px
  dy: number; // final y offset, px
  rot: number; // total tumble, deg
  size: number; // px
  delay: number; // ms stagger
  color: (typeof PETAL_COLORS)[number];
}

function makeBurst(): BurstPiece[] {
  const n = 16;
  return Array.from({ length: n }, (_, i) => {
    // Even fan around the circle, jittered — pure chance clumps at n=16.
    const angle = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
    const dist = 90 + Math.random() * 110;
    return {
      dx: Math.cos(angle) * dist * 1.25, // wider than tall: the clock strip is a horizontal stage
      dy: Math.sin(angle) * dist - 30, // biased upward; gravity is in the keyframes' tail
      rot: (Math.random() > 0.5 ? 1 : -1) * (140 + Math.random() * 320),
      size: 14 + Math.random() * 14,
      delay: Math.random() * 120,
      color: PETAL_COLORS[i % PETAL_COLORS.length],
    };
  });
}

function PetalBurst({ id }: { id: number }) {
  const pieces = useMemo(makeBurst, []);
  return (
    <span className="wcd__burst" aria-hidden>
      {pieces.map((p, i) => {
        const gid = `wcdp-${id}-${i}`;
        return (
          <span
            key={i}
            className="wcd__petal"
            style={{
              width: p.size,
              height: p.size * 1.22,
              animationDelay: `${p.delay}ms`,
              ["--dx" as string]: `${p.dx}px`,
              ["--dy" as string]: `${p.dy}px`,
              ["--rot" as string]: `${p.rot}deg`,
            }}
          >
            <svg viewBox="0 0 100 122" width="100%" height="100%" focusable="false" aria-hidden>
              <defs>
                <radialGradient id={gid} cx="50%" cy="92%" r="95%">
                  <stop offset="0%" stopColor={p.color.base} />
                  <stop offset="100%" stopColor={p.color.edge} />
                </radialGradient>
              </defs>
              <path d={PETAL_PATH} fill={`url(#${gid})`} />
            </svg>
          </span>
        );
      })}
    </span>
  );
}

function useCountdown(target: number | null): Parts | null {
  const [parts, setParts] = useState<Parts | null>(() =>
    target === null ? null : split(target, Date.now())
  );

  useEffect(() => {
    if (target === null) {
      setParts(null);
      return;
    }
    if (reduced()) {
      setParts(split(target, Date.now()));
      const iv = setInterval(() => setParts(split(target, Date.now())), 1000);
      return () => clearInterval(iv);
    }
    let raf = 0;
    const tick = () => {
      setParts(split(target, Date.now()));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  return parts;
}

interface Props {
  weddingDate: string;
  weddingTime: string;
  /** ISO yyyy-mm-dd of the proposal — start of the journey wire. "" = unknown. */
  proposalDate?: string;
  partner1Name?: string;
  partner2Name?: string;
  /** Where the marriage happens — Settings.venueName, which Venue
      Comparison's "mark winner" fills in automatically. "" = not chosen. */
  venueName?: string;
}

export function WeddingCountdown({
  weddingDate,
  weddingTime,
  proposalDate = "",
  partner1Name = "",
  partner2Name = "",
  venueName = "",
}: Props) {
  const target = weddingMoment(weddingDate, weddingTime);
  const parts = useCountdown(target);
  const noMs = reduced();

  // Petal splash: once on mount, then again at every minute rollover.
  // Tracked by an incrementing id so each burst remounts fresh pieces.
  const [burstId, setBurstId] = useState(0);
  const lastMinute = useRef<string | null>(null);
  const minute = parts ? `${parts.hours}:${parts.minutes}` : null;
  useEffect(() => {
    if (minute === null || reduced()) return;
    if (lastMinute.current !== minute) {
      lastMinute.current = minute;
      setBurstId((n) => n + 1);
    }
  }, [minute]);

  if (!parts) return null;

  const isWeddingDay = parts.past && parts.days === 0;
  // Under 24 hours still to go — see WeddingFireworks' own doc comment for
  // why parts.days === 0 alone means this without extra hour math.
  const isFinalDay = !parts.past && parts.days === 0;
  const caption = parts.past
    ? isWeddingDay
      ? "every second counts"
      : "married, and still counting"
    : "until";

  // Proposal→wedding journey progress. Recomputed on every tick render —
  // Date.now() twice per frame is nothing next to the tick itself — and
  // clamped so a proposal date after the wedding (typo) shows no fill
  // rather than a nonsense bar.
  let journeyPct: number | null = null;
  if (target !== null && proposalDate && isValidISO(proposalDate)) {
    const start = fromISO(proposalDate).getTime();
    if (start < target) {
      journeyPct = Math.min(100, Math.max(0, Math.round(((Date.now() - start) / (target - start)) * 100)));
    }
  }

  const coupleLabel = partner1Name || partner2Name ? `${partner1Name || "Partner 1"} & ${partner2Name || "Partner 2"}` : "";

  // parts !== null guarantees weddingDate parsed (see weddingMoment).
  const dateLabel = format(fromISO(weddingDate), "MMMM d, yyyy");
  const timeLabel = /^\d{1,2}:\d{2}$/.test(weddingTime) ? formatTimeOfDay(weddingTime) : "";

  return (
    <div className={`wcd${parts.past ? " wcd--past" : ""}${isFinalDay ? " wcd--final-day" : ""}`} role="timer" aria-live="off">
      {/* The exact date & time as a soft watermark filling the card behind
          everything — the invitation itself, ghosted into the paper. Faint
          but deliberately legible (the countdown says how LONG, this says
          WHEN — it's information, not just texture). aria-hidden + a
          sr-only line below so screen readers get it as plain text instead
          of decoration. */}
      <span className="wcd__watermark" aria-hidden>
        <span className="wcd__watermarkdate">{dateLabel}</span>
        {timeLabel && <span className="wcd__watermarktime">{timeLabel}</span>}
      </span>
      <span className="sr-only">{`Wedding day: ${dateLabel}${timeLabel ? ` at ${timeLabel}` : ""}`}</span>
      {burstId > 0 && <PetalBurst key={burstId} id={burstId} />}
      {/* Final-countdown celebration: fireworks shooting up from the bottom
          of the whole screen (portaled — see its own file) plus a fixed
          "less than 24 hours" banner, for the entire last day, not a
          one-shot burst like the petals above. parts.days === 0 already
          means "under 24 hours" (split() floors the ms diff to whole days),
          so no separate hour math is needed. */}
      {isFinalDay && <WeddingFireworks />}
      {/* The couple, not a caption — this is the whole reason the countdown
          exists, so it gets a real display line, not a muted stat label
          (that was the original mockup's tiny tracked-caps eyebrow, which
          read as an afterthought next to the giant day numeral — owner
          feedback, 2026-08-03: "are they supposed to be the main
          characters"). "&" gets its own accent-italic treatment, same
          move as "I do" below, so the two little flourishes read as one
          voice. */}
      <p className="wcd__couple">
        {coupleLabel ? (
          <>
            {partner1Name || "Partner 1"} <em>&amp;</em> {partner2Name || "Partner 2"}
          </>
        ) : (
          "Your wedding"
        )}
      </p>
      <div className="wcd__days">
        <span className="wcd__daysnum">{parts.days}</span>
        <span className="wcd__dayscap">
          {parts.days === 1 ? "day" : "days"} {caption}
          {!parts.past && <> <em>"I do"</em></>}
        </span>
      </div>
      {/* The place, right under the when — filled in the moment a venue is
          crowned on the Venue Comparison screen (or typed by hand on the
          Wedding profile). Same accent-italic voice as "&" and "I do". */}
      {venueName && (
        <p className="wcd__venue">
          <em>at</em> {venueName}
        </p>
      )}
      {/* The journey wire: hairline track, accent fill to the elapsed share
          of proposal→wedding, and a traveling glint (the mockup's signature
          move). The glint runs even with no proposal date set — the wire
          stays alive, it just doesn't claim a percent it can't know. */}
      <div className="wcd__wire" aria-hidden>
        {journeyPct !== null && <span className="wcd__wirefill" style={{ width: `${journeyPct}%` }} />}
        <span className="wcd__wireglint" />
      </div>
      <div className="wcd__wirelabels" aria-hidden>
        <span>The proposal</span>
        {journeyPct !== null && (
          <span className="wcd__wirepct">{parts.past ? "Married" : `${journeyPct}% of the journey`}</span>
        )}
        <span>The wedding</span>
      </div>
      <p className="wcd__clock">
        <span className="wcd__unit">
          <span className="wcd__num">{parts.hours}</span>
          <span className="wcd__unitlabel">hrs</span>
        </span>
        <span className="wcd__unit">
          <span className="wcd__num">{parts.minutes}</span>
          <span className="wcd__unitlabel">min</span>
        </span>
        <span className="wcd__unit">
          {/* key remount pops a tiny scale animation on each new second */}
          <span className="wcd__num wcd__num--pop" key={parts.seconds}>{parts.seconds}</span>
          <span className="wcd__unitlabel">sec</span>
        </span>
        {!noMs && (
          <span className="wcd__unit">
            <span className="wcd__num wcd__num--ms">.{parts.ms}</span>
            <span className="wcd__unitlabel">ms</span>
          </span>
        )}
      </p>
    </div>
  );
}
