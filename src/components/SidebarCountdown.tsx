// Compact live countdown pill docked on the desktop Sidebar's "Wedding" nav
// row — the hero WeddingCountdown's little sibling. Shows "142d 05:12:33"
// ticking once per second inside a shimmering pink→lavender gradient pill
// (the app's signature pairing), with the seconds digit popping on each
// rollover, same key-remount trick as the hero's wcd__num--pop.
//
// Ticks on a 1s setInterval, not rAF: no milliseconds readout here, so
// once-a-second is all the freshness the pill can even display. The tick
// state lives in THIS component so the whole Sidebar doesn't re-render
// every second. Renders nothing without a valid wedding date — the nav row
// just looks like every other row until the profile is filled in.
import { useEffect, useState } from "react";
import { useSettings } from "../stores/useSettings";
import { weddingMoment } from "./WeddingCountdown";

export function SidebarCountdown() {
  const weddingDate = useSettings((s) => s.weddingDate);
  const weddingTime = useSettings((s) => s.weddingTime);
  const target = weddingMoment(weddingDate, weddingTime);

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (target === null) return;
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, [target]);

  if (target === null) return null;

  const past = now >= target;
  const diff = Math.abs(target - now);
  const days = Math.floor(diff / 86_400_000);
  const hh = String(Math.floor(diff / 3_600_000) % 24).padStart(2, "0");
  const mm = String(Math.floor(diff / 60_000) % 60).padStart(2, "0");
  const ss = String(Math.floor(diff / 1000) % 60).padStart(2, "0");

  // Past the moment the pill goes celebratory instead of counting up — the
  // hero owns the "married, and still counting" clock; a nav badge should
  // just wear the good news.
  if (past) {
    return (
      <span className="sidebar__wcd sidebar__wcd--past">
        {days === 0 ? "Today" : "Married"}
      </span>
    );
  }

  return (
    <span
      className="sidebar__wcd"
      aria-label={`${days} ${days === 1 ? "day" : "days"} until the wedding`}
    >
      <span className="sidebar__wcddays">{days}d</span>
      <span className="sidebar__wcdclock" aria-hidden>
        {hh}:{mm}:
        {/* key remount pops the digit on each new second */}
        <span className="sidebar__wcdsec" key={ss}>{ss}</span>
      </span>
    </span>
  );
}
