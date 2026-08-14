// Final-countdown celebration — mounted by WeddingCountdown once under 24
// hours remain (parts.days === 0 && !parts.past): a handful of fireworks
// shooting up from the bottom of the whole SCREEN (not just the countdown
// card) on a continuous, looping show, plus a fixed "less than 24 hours"
// banner pinned near the top. Portaled to document.body — an ambient
// BACKGROUND layer sitting BEHIND all real content (same relationship the
// app's own ambient .petalfall layer has to .app__col; see the z-index:-1
// comment on .wcd-fwk in base.css for exactly why the portal is required
// to achieve that from all the way down here). The countdown .hero card
// itself goes frosted-glass translucent for the same 24 hours (see
// .hero:has(.wcd--final-day) in base.css) so the fireworks are actually
// visible glowing behind it, not just in the page margins around it.
//
// Pure CSS animation, no JS timer loop: each shell is one continuously
// looping keyframe timeline (rise → burst → fade → reset), so once mounted
// there's nothing to re-trigger — it keeps firing on its own for the rest
// of the 24 hours at effectively no cost. Random shell placement/timing is
// computed once via useMemo, same one-shot-randomize-then-let-CSS-loop
// approach WeddingCountdown's own PetalBurst uses.
//
// prefers-reduced-motion: skips the animated shells entirely (this is a
// much bigger, continuous motion field than the one-shot petal burst) but
// keeps the banner — the celebratory MESSAGE isn't motion, only the
// fireworks themselves are, same "keep the content, cut the motion" call
// already made for the journey wire's glint.
import { useMemo } from "react";
import { createPortal } from "react-dom";

const reduced = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Deliberately monochrome, not the app's pink/lavender accent palette —
// classic black-and-white sparkler fireworks, one tone per SHELL (a whole
// burst is one tone, not mixed sparks within it) alternating shell to
// shell so the overall show reads as "black and white fireworks," not one
// flat color. Each tone pairs its own fill with a glow in the OPPOSITE
// tone: a near-black spark alone would vanish on this app's dark theme,
// and a near-white spark alone would vanish on the light theme's pale
// paper background — the contrasting halo is what keeps either one
// visible regardless of which theme is active, the same problem plain
// var(--ink) doesn't solve on its own (it already flips per theme, so
// "black" text becomes near-white in dark mode instead of staying black).
const TONES = [
  { fill: "#18151c", glow: "rgba(255,255,255,0.7)" }, // black, white halo
  { fill: "#fbf9f6", glow: "rgba(15,12,18,0.45)" }, // white, dark halo
];

const SPARKS_PER_SHELL = 10;
const SHELL_COUNT = 5;

interface Shell {
  left: number; // % across the viewport
  riseVh: number; // how high the rocket climbs, in vh
  duration: number; // full loop duration, seconds
  delay: number; // initial stagger, seconds
  tone: (typeof TONES)[number];
  sparks: { dx: number; dy: number }[];
}

function makeShells(): Shell[] {
  return Array.from({ length: SHELL_COUNT }, (_, i) => {
    const sparks = Array.from({ length: SPARKS_PER_SHELL }, (_, j) => {
      const angle = (j / SPARKS_PER_SHELL) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const dist = 55 + Math.random() * 55;
      return {
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist * 0.85 - 12, // slightly flattened, faint upward bias
      };
    });
    return {
      left: 8 + Math.random() * 84,
      riseVh: 26 + Math.random() * 20,
      duration: 3.4 + Math.random() * 1.6,
      delay: (i / SHELL_COUNT) * 2.4 + Math.random() * 0.5,
      tone: TONES[i % TONES.length],
      sparks,
    };
  });
}

export function WeddingFireworks() {
  const shells = useMemo(makeShells, []);
  const skipMotion = reduced();

  return createPortal(
    <>
      <div className="wcd-fwk-banner" role="status" aria-hidden={false}>
        <span className="wcd-fwk-banner__text">
          Less than 24 hours until <em>"I do"</em>
        </span>
      </div>
      {!skipMotion && (
        <div className="wcd-fwk" aria-hidden>
          {shells.map((sh, i) => (
            <span
              key={i}
              className="wcd-fwk__shell"
              style={{ left: `${sh.left}%` }}
            >
              <span
                className="wcd-fwk__riser"
                style={{
                  animationDuration: `${sh.duration}s`,
                  animationDelay: `${sh.delay}s`,
                  ["--rise" as string]: `-${sh.riseVh}vh`,
                }}
              >
                <span
                  className="wcd-fwk__rocket"
                  style={{
                    animationDuration: `${sh.duration}s`,
                    animationDelay: `${sh.delay}s`,
                    background: `linear-gradient(to top, transparent, ${sh.tone.fill})`,
                  }}
                />
                {sh.sparks.map((sp, j) => (
                  <span
                    key={j}
                    className="wcd-fwk__spark"
                    style={{
                      animationDuration: `${sh.duration}s`,
                      animationDelay: `${sh.delay}s`,
                      background: sh.tone.fill,
                      boxShadow: `0 0 7px 2px ${sh.tone.glow}`,
                      ["--dx" as string]: `${sp.dx}px`,
                      ["--dy" as string]: `${sp.dy}px`,
                    }}
                  />
                ))}
              </span>
            </span>
          ))}
        </div>
      )}
    </>,
    document.body
  );
}
