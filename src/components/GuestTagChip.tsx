import { guestTagColor } from "../lib/ui";

// A solid filled pill, not a subtle dot-plus-text — this is a label meant to
// be spotted at a glance while scanning a list, not read as part of the
// sentence. Always renders something: an untagged guest showing NOTHING here
// reads as "no info," easy to skim past and accidentally treat as whichever
// tag a neighboring guest happens to have. The dashed outline for "No tag" is
// deliberately not a real hash color (guestTagColor("") would still return a
// consistent pastel, which is exactly the confusion this exists to prevent —
// it would look like a legitimate category instead of a missing one). Text
// is a fixed dark tone, not a CSS var, matching .guestrow__avatar's own fix
// for the same problem: these pastel fills stay light in both themes, so a
// dark, non-theme-swapping color is what actually stays readable on them.
// Shared by GuestsScreen (every guest row/list there) and SeatingScreen (the
// guest picker shown when tapping an empty seat) — anywhere a guest's tag
// needs to read as a label, not plain text.
export function GuestTagChip({ tag }: { tag: string }) {
  if (!tag) {
    return (
      <span
        className="pill"
        style={{ display: "inline-flex", alignItems: "center", background: "none", border: "1px dashed var(--muted)", color: "var(--muted)" }}
      >
        No tag
      </span>
    );
  }
  return (
    <span className="pill" style={{ display: "inline-flex", alignItems: "center", background: guestTagColor(tag), color: "#332639" }}>
      {tag}
    </span>
  );
}

// A fixed color, not a hash — every child should read the same at a glance,
// not whatever color their name happens to hash to. Teal is the closest
// on-palette blue-ish tone (see tokens.css — this app's whole palette is
// warm/pastel by design, there's no true blue to reach for instead).
export function ChildChip() {
  return (
    <span className="pill" style={{ display: "inline-flex", alignItems: "center", background: "var(--cat-teal)", color: "#332639" }}>
      Child
    </span>
  );
}
