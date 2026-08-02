// Bulk-add guests from an uploaded CSV: pick a file, preview what was
// found, then commit — the couple's whole guest list in one shot instead
// of typing each name into Add Guest, which gets genuinely painful past a
// few dozen names. Shared by GuestsScreen (the primary place to bring in a
// guest list) and SeatingScreen (import right before placing seats) so
// there's exactly one place this logic lives. Parsing is 100% on-device
// (FileReader + the hand-rolled parser in lib/csv.ts) — nothing is ever
// uploaded anywhere, same as every other piece of user data in this app.
import { useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { IconUpload } from "../../components/icons";
import { parseCsv } from "../../lib/csv";
import { parseGuestRows, type ParsedGuestRow } from "../../lib/guestCsv";

export function GuestCsvImportSheet({
  open,
  onImport,
  onClose,
}: {
  open: boolean;
  onImport: (rows: ParsedGuestRow[]) => void;
  onClose: () => void;
}) {
  const [fileName, setFileName] = useState("");
  const [parsed, setParsed] = useState<ParsedGuestRow[]>([]);
  const [skipped, setSkipped] = useState(0);
  const [error, setError] = useState("");

  useMemo(() => {
    if (!open) return;
    setFileName("");
    setParsed([]);
    setSkipped(0);
    setError("");
  }, [open]);

  function handleFile(file: File) {
    setError("");
    const reader = new FileReader();
    reader.onload = () => {
      const rows = parseCsv(String(reader.result ?? ""));
      const { parsed: p, skipped: s } = parseGuestRows(rows);
      if (p.length === 0) {
        setError("No guest names found in that file. Make sure it has a Name column, or one name per line.");
        return;
      }
      setFileName(file.name);
      setParsed(p);
      setSkipped(s);
    };
    reader.onerror = () => setError("Couldn't read that file — try again.");
    reader.readAsText(file);
  }

  return (
    <BottomSheet open={open} onClose={onClose} title="Import guests from CSV">
      {parsed.length === 0 ? (
        <>
          <p className="muted fs-13" style={{ marginBottom: 14 }}>
            Needs a "Name" column (Email, Phone, RSVP, Meal, Tag, and Notes are picked up too, if
            present). No header row? The first column on every line is used as the name.
          </p>
          <label className="btn btn--primary" style={{ cursor: "pointer" }}>
            <IconUpload size={16} /> Choose CSV file
            <input
              type="file"
              accept=".csv,text/csv"
              style={{ display: "none" }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
                e.target.value = "";
              }}
            />
          </label>
          {error && (
            <p className="fs-13" style={{ color: "var(--alert)", marginTop: 12 }}>
              {error}
            </p>
          )}
        </>
      ) : (
        <>
          <p className="fs-13" style={{ marginBottom: 10 }}>
            <b className="txt-strong">{fileName}</b> — found{" "}
            <b className="txt-strong">{parsed.length}</b> guest{parsed.length === 1 ? "" : "s"}
            {skipped > 0 ? `, skipped ${skipped} blank row${skipped === 1 ? "" : "s"}` : ""}.
          </p>
          <div className="csvpreview">
            {parsed.slice(0, 8).map((p, i) => (
              <div key={i} className="csvpreview__row">{p.name}</div>
            ))}
            {parsed.length > 8 && <div className="csvpreview__more">+{parsed.length - 8} more</div>}
          </div>
          <button className="btn btn--primary btn--stack" onClick={() => onImport(parsed)}>
            Import {parsed.length} guest{parsed.length === 1 ? "" : "s"}
          </button>
          <button className="btn btn--ghost" onClick={() => { setParsed([]); setFileName(""); setSkipped(0); }}>
            Choose a different file
          </button>
        </>
      )}
    </BottomSheet>
  );
}
