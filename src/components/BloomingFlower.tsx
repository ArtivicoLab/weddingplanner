// A watercolor rose blooming forever — bud → half-open → open → full bloom
// and back, on a slow ping-pong loop. The art is the owner-supplied
// weddingplannerflowers.png (2026-08-04), a 4-stage sticker sheet rebuilt
// into /flower-bloom.webp with each stage anchored bottom-center in an
// exact quarter (the original stages drifted off quarter boundaries, which
// made the flower jump sideways mid-bloom when CSS-cropped naively).
//
// Pure CSS: four stacked layers each showing one quarter of the sheet via
// background-position, cross-faded through a shared 18s keyframe timeline
// (see .bloom__frame--* in base.css). No JS ticking — the browser
// compositor does all the work, and prefers-reduced-motion collapses the
// whole thing to the static full-bloom frame.
//
// Decorative only (aria-hidden, pointer-events:none). Placement — sidebar
// backdrop, app-wide centerpiece — is the caller's className; this
// component is just the flower.
export function BloomingFlower({ className = "" }: { className?: string }) {
  return (
    <div className={`bloom${className ? ` ${className}` : ""}`} aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={`bloom__frame bloom__frame--${i}`} />
      ))}
    </div>
  );
}
