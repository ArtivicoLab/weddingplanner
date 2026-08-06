// Browsers derive the "Save as PDF" suggested filename/title from
// document.title, and this app's is a static "Wedding Planner" (see
// index.html) everywhere — useless for telling one printed guest list
// apart from another, and it drags the raw dev folder name in with it via
// the browser's own "{title} — {host}" filename pattern. Swap in something
// meaningful right before printing, restore it once the print dialog
// closes (afterprint fires whether the user actually printed or cancelled).
//
// scope names which printable block should actually show. More than one
// screen/sheet can have its own always-mounted, off-screen .printable-*
// block in the DOM at once — e.g. GuestsScreen's own seating list stays
// mounted while its Import Guests sheet (with its own printable example) is
// open on top of it — and each block's @media print rule only knows how to
// reveal ITSELF, not hide siblings. Stamping the active scope on <body> and
// having every block's CSS gate on body[data-print-scope="its-own-id"]
// keeps exactly one visible no matter how many are sitting in the DOM.
export function printWithTitle(title: string, scope: string) {
  const original = document.title;
  document.body.setAttribute("data-print-scope", scope);
  document.title = title;
  const restore = () => {
    document.title = original;
    document.body.removeAttribute("data-print-scope");
    window.removeEventListener("afterprint", restore);
  };
  window.addEventListener("afterprint", restore);
  window.print();
}
