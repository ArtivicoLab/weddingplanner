/* Ambient falling-petal layer.

   Shapes and palette are traced from the owner-supplied reference sheet
   (ChatGPT Image Jul 28, 2026 at 11_36_57 PM.png): six genuinely different
   petal forms, not one shape recolored — a wide rose fan, a notched
   cherry-blossom petal, a pointed almond, a curved sickle leaf, a
   three-lobed tulip petal, and a whole five-petal blossom. Every one is
   inline SVG with its own gradient (cream at the base fading to the hue at
   the outer edge, the way every petal on the sheet is lit) plus faint
   veins, so this ships as zero extra network requests and recolors itself
   from CSS custom properties.

   Motion is fall -> pile -> flush, one looping timeline per petal (own
   `pf-vert-N` keyframes in base.css, N = 0-5): each petal drifts down and
   settles to rest within a ~20px band at the very bottom of the screen,
   holds there while more petals land beside it (the "accumulate" phase),
   then — together, all six timelines share the SAME flush window at the
   tail of the cycle — the whole pile sweeps further down and fades, and
   the cycle loops back to falling. Only 6 distinct start-times exist (3
   petals share each), not 18: the flush moment has to be genuinely
   synchronized across petals, which needs each one on a shared-duration
   timeline, and CSS keyframe percentages can't be driven by a variable —
   so the stagger is baked into 6 hand-written `@keyframes` blocks rather
   than 18 generated ones. See base.css's own comment above `.petalfall`
   for the full timing breakdown.

   Randomness is seeded, not Math.random(): the layout must stay identical
   across re-renders (this sits above the routed <main>, so it survives
   every navigation) — a reshuffle on render would make petals visibly jump.

   Layering/positioning is documented on .petalfall in base.css. */

const PALETTE = [
  { base: "#fdf4e4", edge: "#f2a8bd", vein: "#dd7f99" }, // blush pink
  { base: "#fdf1e8", edge: "#e8798f", vein: "#cf5c78" }, // deep rose
  { base: "#fdf6e6", edge: "#f6bd8e", vein: "#e39a68" }, // peach
  { base: "#fefaee", edge: "#eee0bc", vein: "#d9c79c" }, // cream
  { base: "#fbf3f6", edge: "#d3aada", vein: "#b98cc4" }, // lilac
  { base: "#f4f8fd", edge: "#bad0ec", vein: "#96b3db" }, // powder blue
];

const SHAPES = [
  // 0 — rose fan: broad rounded crown tapering to the stem point.
  { d: "M50 119C19 101 4 73 8 47 12 18 33 3 50 3s38 15 42 44c4 26-11 54-42 72Z", veins: "M50 119C48 86 46 50 50 14M50 110C38 84 26 60 20 38M50 110c12-26 24-50 30-72" },
  // 1 — cherry blossom: the notched, two-lobed crown.
  { d: "M50 119C22 103 6 77 8 51 10 25 27 7 39 10c9 2 11 15 11 24 0-9 2-22 11-24 12-3 29 15 31 41 2 26-14 52-42 68Z", veins: "M50 119V38M50 108C37 84 26 62 21 44M50 108c13-24 24-46 29-64" },
  // 2 — almond: pointed at both ends.
  { d: "M50 2c27 29 39 66 0 117C11 68 23 31 50 2Z", veins: "M50 8v104M50 100C40 76 33 56 31 38M50 100c10-24 17-44 19-62" },
  // 3 — curved sickle leaf.
  { d: "M50 119C11 94 3 46 33 5c13 34 51 39 59 57-16 22-30 39-42 57Z", veins: "M33 9C31 48 38 84 50 113M36 30c14 12 30 18 44 22M32 58c12 14 24 26 32 40" },
  // 4 — tulip petal: three soft lobes.
  { d: "M50 119C20 101 6 75 8 49 10 27 23 12 33 16c6 3 9 15 8 25 1-21 5-33 9-33s8 12 9 33c-1-10 2-22 8-25 10-4 23 11 25 33 2 26-12 52-42 70Z", veins: "M50 119V16M50 108C38 84 28 62 24 44M50 108c12-24 22-46 26-64" },
  // 5 — whole five-petal blossom (handled separately below).
  { d: "", veins: "" },
];

type Petal = {
  shape: number;
  color: (typeof PALETTE)[number];
  left: number;
  size: number;
  /** Which of the 6 shared `pf-vert-N` timelines this petal falls on — sets
   *  when (not how) it falls; see base.css. */
  bucket: number;
  /** Starting height above the viewport, vh (negative). */
  start: number;
  /** How deep into the bottom accumulation band this petal settles, px. */
  restPx: number;
  swayAmt: number;
  /** Resting tilt once landed in the pile, deg — nearly the full ±180
   *  range, so the pile reads as scattered rather than upright. */
  tilt: number;
  /** Total in-plane rotation accumulated while falling, deg (signed,
   *  independent of `flip`) — a real tumble, not a small wobble. */
  spin: number;
  opacity: number;
  flip: number;
};

/* mulberry32 — tiny seeded PRNG, so the field is stable forever. */
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const COUNT = 18;
const BUCKETS = 6;

const PETALS: Petal[] = (() => {
  const r = rng(20260728);
  // Exactly 3 petals per landing slot (18/6), shuffled off the
  // left-to-right draw order so it isn't always the leftmost columns that
  // land first — pile order should look incidental, not swept.
  const bucketPool: number[] = [];
  for (let b = 0; b < BUCKETS; b++) for (let k = 0; k < COUNT / BUCKETS; k++) bucketPool.push(b);
  for (let i = bucketPool.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [bucketPool[i], bucketPool[j]] = [bucketPool[j], bucketPool[i]];
  }
  const out: Petal[] = [];
  for (let i = 0; i < COUNT; i++) {
    out.push({
      // Cycle shape/color rather than drawing them at random: 18 petals is a
      // small sample, and pure chance reliably clumps (four creams together,
      // no blue at all). Cycling guarantees the whole reference sheet shows.
      shape: i % SHAPES.length,
      color: PALETTE[(i + Math.floor(i / SHAPES.length)) % PALETTE.length],
      // Spread across the width in even bands, jittered inside each band.
      left: (i / COUNT) * 100 + r() * (100 / COUNT),
      size: 30 + r() * 34,
      bucket: bucketPool[i],
      start: -(24 + r() * 24),
      restPx: 2 + r() * 18,
      swayAmt: 16 + r() * 28,
      tilt: -170 + r() * 340,
      spin: (r() > 0.5 ? 1 : -1) * (260 + r() * 380),
      /* Reads high for a background effect on purpose: these pastels are
         seen through .app__main's own 60%-opaque veil (see base.css),
         which already knocks every petal back well before it reaches the
         eye — tuned so a petal over the panel is unmistakably a petal,
         not just a tint, while a petal in the page gutter (no veil at
         all) doesn't blow out to a flat color blob. */
      opacity: 0.7 + r() * 0.3,
      flip: r() > 0.5 ? -1 : 1,
    });
  }
  return out;
})();

function PetalArt({ petal, id }: { petal: Petal; id: string }) {
  const { shape, color } = petal;
  const gid = `pf-${id}`;
  return (
    <svg className="petalfall__art" viewBox="0 0 100 122" width="100%" height="100%" focusable="false">
      <defs>
        <radialGradient id={gid} cx="50%" cy="92%" r="95%">
          <stop offset="0%" stopColor={color.base} />
          <stop offset="45%" stopColor={color.base} stopOpacity={0.85} />
          <stop offset="100%" stopColor={color.edge} />
        </radialGradient>
      </defs>
      {shape === 5 ? (
        <g>
          {[0, 1, 2, 3, 4].map((k) => (
            <ellipse
              key={k}
              cx="50"
              cy="34"
              rx="21"
              ry="28"
              fill={`url(#${gid})`}
              stroke={color.vein}
              strokeOpacity={0.28}
              strokeWidth={1.5}
              transform={`rotate(${k * 72} 50 61)`}
            />
          ))}
          <circle cx="50" cy="61" r="9" fill="#f7e2a6" />
        </g>
      ) : (
        <g>
          <path d={SHAPES[shape].d} fill={`url(#${gid})`} stroke={color.vein} strokeOpacity={0.3} strokeWidth={1.6} />
          <path d={SHAPES[shape].veins} fill="none" stroke={color.vein} strokeOpacity={0.22} strokeWidth={1.2} strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

export function PetalFall() {
  return (
    <div className="petalfall" aria-hidden="true">
      {PETALS.map((p, i) => {
        const heightPx = p.size * 1.22;
        return (
          <span
            key={i}
            className={`petalfall__petal petalfall__petal--v${p.bucket}`}
            style={
              {
                "--pf-left": `${p.left}%`,
                "--pf-size": `${p.size}px`,
                "--pf-start": `${p.start}vh`,
                "--pf-rest": `calc(100vh - ${(heightPx + p.restPx).toFixed(1)}px)`,
                "--pf-swayamt": `${p.swayAmt}px`,
                "--pf-tilt": `${p.tilt}deg`,
                "--pf-spin": `${p.spin}deg`,
                "--pf-opacity": p.opacity,
                "--pf-flip": p.flip,
              } as React.CSSProperties
            }
          >
            <PetalArt petal={p} id={String(i)} />
          </span>
        );
      })}
    </div>
  );
}
