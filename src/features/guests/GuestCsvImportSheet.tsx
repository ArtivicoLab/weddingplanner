// Bulk-add guests from a file or pasted text: pick a .csv/.txt file, or
// paste guest-list text directly, preview what was found, then commit — the
// couple's whole guest list in one shot instead of typing each name into Add
// Guest, which gets genuinely painful past a few dozen names. Shared by
// GuestsScreen (the primary place to bring in a guest list) and
// SeatingScreen (import right before placing seats) so there's exactly one
// place this logic lives. Parsing is 100% on-device (FileReader/pasted text
// + the hand-rolled parser in lib/csv.ts) — nothing is ever uploaded
// anywhere, same as every other piece of user data in this app.
//
// The example section (in-app table, copyable raw text, and a downloadable
// .csv) exists because "what columns, in what format?" was the single
// biggest source of import confusion — showing it beats just describing it.
// Only .csv/.txt (via upload) and pasted text can actually be imported, so
// the example is offered the same way, not as a .doc/.rtf/PDF reference copy.
import { useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { Segmented } from "../../components/Segmented";
import { IconUpload, IconPaste, IconDownload, IconCopy } from "../../components/icons";
import { useToast } from "../../stores/useToast";
import { parseCsv } from "../../lib/csv";
import { parseGuestRows, type ParsedGuestRow } from "../../lib/guestCsv";
import {
  GUEST_IMPORT_COLUMNS,
  GUEST_IMPORT_EXAMPLE_ROWS,
  buildExampleCsv,
  downloadTextFile,
} from "../../lib/guestImportExample";

type ImportMode = "upload" | "paste";

export function GuestCsvImportSheet({
  open,
  onImport,
  onClose,
}: {
  open: boolean;
  onImport: (rows: ParsedGuestRow[]) => void;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<ImportMode>("upload");
  const [pasteText, setPasteText] = useState("");
  const [fileName, setFileName] = useState("");
  const [parsed, setParsed] = useState<ParsedGuestRow[]>([]);
  const [skipped, setSkipped] = useState(0);
  const [error, setError] = useState("");
  const [showExample, setShowExample] = useState(false);

  useMemo(() => {
    if (!open) return;
    setMode("upload");
    setPasteText("");
    setFileName("");
    setParsed([]);
    setSkipped(0);
    setError("");
    setShowExample(false);
  }, [open]);

  function processText(text: string, label: string) {
    setError("");
    const rows = parseCsv(text);
    const { parsed: p, skipped: s } = parseGuestRows(rows);
    if (p.length === 0) {
      setError("No guest names found. Make sure it has a Name column, or one name per line.");
      return;
    }
    setFileName(label);
    setParsed(p);
    setSkipped(s);
  }

  function handleFile(file: File) {
    setError("");
    const reader = new FileReader();
    reader.onload = () => processText(String(reader.result ?? ""), file.name);
    reader.onerror = () => setError("Couldn't read that file. Try again.");
    reader.readAsText(file);
  }

  function handlePasteSubmit() {
    if (!pasteText.trim()) {
      setError("Paste your guest list first.");
      return;
    }
    processText(pasteText, "Pasted list");
  }

  function startOver() {
    setParsed([]);
    setFileName("");
    setSkipped(0);
    setPasteText("");
  }

  return (
    <BottomSheet open={open} onClose={onClose} title="Import Guests">
      {parsed.length === 0 ? (
        <>
          <Segmented
            options={[
              { value: "upload", label: "Upload a file" },
              { value: "paste", label: "Paste text" },
            ]}
            value={mode}
            onChange={(v) => { setMode(v as ImportMode); setError(""); }}
          />

          {mode === "upload" ? (
            <div style={{ marginTop: 14 }}>
              <p className="muted fs-13" style={{ marginBottom: 14 }}>
                Only <b className="txt-strong">.csv</b> and <b className="txt-strong">.txt</b> files
                show up in the picker below. That's expected, not a glitch. Each guest goes on its
                own line. Needs a "Name" column (Email, Phone, RSVP, Meal, Tag, Notes, and Child are
                picked up too, if present). No header row? The first column on every line is used as
                the name. Got a PDF, Word, or RTF file instead? Open it, copy the guest list text,
                and use Paste text instead.
              </p>
              <label className="btn btn--primary" style={{ cursor: "pointer" }}>
                <IconUpload size={16} /> Choose file
                <input
                  type="file"
                  accept=".csv,.txt,text/csv,text/plain"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFile(file);
                    e.target.value = "";
                  }}
                />
              </label>
              <p className="muted fs-12" style={{ margin: "6px 0 0" }}>Only CSV or TXT files will appear in the picker.</p>
            </div>
          ) : (
            <div style={{ marginTop: 14 }}>
              <p className="muted fs-13" style={{ marginBottom: 10 }}>
                Copied your guest list from a spreadsheet, a Word document, an RTF file, or a PDF?
                Paste the text right here, using the same columns as the example below. Each guest
                goes on its own line.
              </p>
              <div className="field">
                <textarea
                  className="textarea"
                  rows={7}
                  placeholder={"Name,Email,Phone,RSVP,Meal,Tag,Notes,Child\nJamie Rivera,jamie@example.com,555-0100,Yes,Vegetarian,Bride Family,Maid of honor,No"}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                />
              </div>
              <button className="btn btn--primary btn--auto" onClick={handlePasteSubmit} disabled={!pasteText.trim()}>
                <IconPaste size={16} /> Use pasted list
              </button>
            </div>
          )}

          {error && (
            <p className="fs-13" style={{ color: "var(--alert)", marginTop: 12 }}>
              {error}
            </p>
          )}

          <button
            type="button"
            className="btn btn--link"
            style={{ marginTop: 16, padding: 0 }}
            onClick={() => setShowExample((v) => !v)}
          >
            {showExample ? "Hide example" : "See a well-formatted example"}
          </button>

          {showExample && <GuestImportExample />}
        </>
      ) : (
        <>
          <p className="fs-13" style={{ marginBottom: 10 }}>
            Found <b className="txt-strong">{parsed.length}</b> guest{parsed.length === 1 ? "" : "s"} in{" "}
            <b className="txt-strong">{fileName}</b>
            {skipped > 0 ? `, skipped ${skipped} blank row${skipped === 1 ? "" : "s"}` : ""}.
          </p>
          <div className="csvpreview">
            <div style={{ overflowX: "auto" }}>
              <table className="csvexample">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>RSVP</th>
                    <th>Meal</th>
                    <th>Tag</th>
                    <th>Notes</th>
                    <th>Child</th>
                  </tr>
                </thead>
                <tbody>
                  {parsed.slice(0, 8).map((p, i) => (
                    <tr key={i}>
                      <td>{p.name}</td>
                      <td>{p.email ?? ""}</td>
                      <td>{p.phone ?? ""}</td>
                      <td>{p.rsvp ?? ""}</td>
                      <td>{p.mealPreference ?? ""}</td>
                      <td>{p.guestTag ?? ""}</td>
                      <td>{p.notes ?? ""}</td>
                      <td>{p.isChild ? "Yes" : ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {parsed.length > 8 && <div className="csvpreview__more">+{parsed.length - 8} more</div>}
          </div>
          <button className="btn btn--primary btn--stack" onClick={() => onImport(parsed)}>
            Import {parsed.length} guest{parsed.length === 1 ? "" : "s"}
          </button>
          <button className="btn btn--ghost" onClick={startOver}>
            Start over
          </button>
        </>
      )}
    </BottomSheet>
  );
}

function GuestImportExample() {
  const { show } = useToast();

  async function copyExample() {
    try {
      await navigator.clipboard.writeText(buildExampleCsv());
      show({ message: "Example copied. Paste it into Paste text to try it." });
    } catch {
      show({ message: "Couldn't copy. Your browser blocked clipboard access." });
    }
  }

  return (
    <div className="card" style={{ marginTop: 12, padding: 16 }}>
      <p className="fs-13 txt-strong" style={{ marginBottom: 8 }}>Example</p>
      <div style={{ overflowX: "auto" }}>
        <table className="csvexample">
          <thead>
            <tr>
              {GUEST_IMPORT_COLUMNS.map((c) => (
                <th key={c.key}>{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {GUEST_IMPORT_EXAMPLE_ROWS.map((r, i) => (
              <tr key={i}>
                {GUEST_IMPORT_COLUMNS.map((c) => (
                  <td key={c.key}>{r[c.key]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted fs-13" style={{ margin: "10px 0 0" }}>
        Only Name is required. RSVP accepts Yes, Pending, or No. Child accepts Yes or No. Leave
        anything else blank if you don't have it.
      </p>

      <p className="fs-13 txt-strong" style={{ margin: "16px 0 8px" }}>Same example as text, ready to paste</p>
      <div className="csvtextblock">
        <pre>{buildExampleCsv()}</pre>
      </div>
      <button className="btn btn--ghost btn--auto" style={{ marginTop: 8 }} onClick={copyExample}>
        <IconCopy size={14} /> Copy this text
      </button>

      <p className="fs-13 txt-strong" style={{ margin: "16px 0 4px" }}>Download this example</p>
      <p className="muted fs-13" style={{ margin: "0 0 8px" }}>
        A ready-made .csv file with these exact rows, to try importing before you bring in your
        real guest list.
      </p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button
          className="btn btn--ghost btn--auto"
          onClick={() => downloadTextFile(buildExampleCsv(), "guest-import-example.csv", "text/csv")}
        >
          <IconDownload size={14} /> .csv
        </button>
      </div>
    </div>
  );
}
