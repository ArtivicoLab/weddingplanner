// Bulk-add songs from a file or pasted text — the Music screen's version of
// GuestCsvImportSheet, same three-part shape: pick a .csv/.txt file or paste
// tracklist text, preview what was found, then commit. Parsing is 100%
// on-device (lib/csv.ts + lib/musicCsv.ts), nothing uploaded anywhere.
import { useMemo, useState } from "react";
import { BottomSheet } from "../../components/BottomSheet";
import { Segmented } from "../../components/Segmented";
import { IconUpload, IconPaste, IconDownload, IconCopy } from "../../components/icons";
import { useToast } from "../../stores/useToast";
import { parseCsv } from "../../lib/csv";
import {
  parseMusicRows,
  buildMusicExampleCsv,
  MUSIC_IMPORT_COLUMNS,
  MUSIC_IMPORT_EXAMPLE_ROWS,
  type ParsedMusicRow,
} from "../../lib/musicCsv";
import { downloadTextFile } from "../../lib/guestImportExample";

type ImportMode = "upload" | "paste";

export function MusicCsvImportSheet({
  open,
  onImport,
  onClose,
}: {
  open: boolean;
  onImport: (rows: ParsedMusicRow[]) => void;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<ImportMode>("upload");
  const [pasteText, setPasteText] = useState("");
  const [fileName, setFileName] = useState("");
  const [parsed, setParsed] = useState<ParsedMusicRow[]>([]);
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
    const { parsed: p, skipped: s } = parseMusicRows(rows);
    if (p.length === 0) {
      setError("No songs found. Make sure it has a Song column, or one song per line.");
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
      setError("Paste your tracklist first.");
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
    <BottomSheet open={open} onClose={onClose} title="Import Songs">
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
                show up in the picker below. Each song goes on its own line. Needs a "Song" column
                (Artist, Moment, Occasion, and Notes are picked up too, if present). No header row?
                The first column on every line is the song, the second the artist. Got the list in a
                doc or a note instead? Copy the text and use Paste text.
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
                Copied your playlist from a spreadsheet, a note, or a doc? Paste the text right here,
                using the same columns as the example below. Each song goes on its own line — a plain
                "song, artist" list with no header works too.
              </p>
              <div className="field">
                <textarea
                  className="textarea"
                  rows={7}
                  placeholder={"Song,Artist,Moment,Occasion\nCanon in D,Pachelbel,Processional,Wedding"}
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

          {showExample && <MusicImportExample />}
        </>
      ) : (
        <>
          <p className="fs-13" style={{ marginBottom: 10 }}>
            Found <b className="txt-strong">{parsed.length}</b> song{parsed.length === 1 ? "" : "s"} in{" "}
            <b className="txt-strong">{fileName}</b>
            {skipped > 0 ? `, skipped ${skipped} blank row${skipped === 1 ? "" : "s"}` : ""}.
          </p>
          <div className="csvpreview">
            <div style={{ overflowX: "auto" }}>
              <table className="csvexample">
                <thead>
                  <tr>
                    <th>Song</th>
                    <th>Artist</th>
                    <th>Moment</th>
                    <th>Occasion</th>
                  </tr>
                </thead>
                <tbody>
                  {parsed.slice(0, 8).map((p, i) => (
                    <tr key={i}>
                      <td>{p.song}</td>
                      <td>{p.artist ?? ""}</td>
                      <td>{p.moment ?? ""}</td>
                      <td>{p.occasion || "General"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {parsed.length > 8 && <div className="csvpreview__more">+{parsed.length - 8} more</div>}
          </div>
          <button className="btn btn--primary btn--stack" onClick={() => onImport(parsed)}>
            Import {parsed.length} song{parsed.length === 1 ? "" : "s"}
          </button>
          <button className="btn btn--ghost" onClick={startOver}>
            Start over
          </button>
        </>
      )}
    </BottomSheet>
  );
}

function MusicImportExample() {
  const { show } = useToast();

  async function copyExample() {
    try {
      await navigator.clipboard.writeText(buildMusicExampleCsv());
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
              {MUSIC_IMPORT_COLUMNS.map((c) => (
                <th key={c.key}>{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MUSIC_IMPORT_EXAMPLE_ROWS.map((r, i) => (
              <tr key={i}>
                {MUSIC_IMPORT_COLUMNS.map((c) => (
                  <td key={c.key}>{r[c.key]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted fs-13" style={{ margin: "10px 0 0" }}>
        Only Song is required. Occasion accepts Wedding (or Ceremony), Reception, Rehearsal,
        Engagement, Bridal Shower, Bachelor(ette), or Honeymoon — anything else lands as General.
      </p>

      <p className="fs-13 txt-strong" style={{ margin: "16px 0 8px" }}>Same example as text, ready to paste</p>
      <div className="csvtextblock">
        <pre>{buildMusicExampleCsv()}</pre>
      </div>
      <button className="btn btn--ghost btn--auto" style={{ marginTop: 8 }} onClick={copyExample}>
        <IconCopy size={14} /> Copy this text
      </button>

      <p className="fs-13 txt-strong" style={{ margin: "16px 0 4px" }}>Download this example</p>
      <p className="muted fs-13" style={{ margin: "0 0 8px" }}>
        A ready-made .csv file with these exact rows, to try importing before you bring in your
        real playlist.
      </p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button
          className="btn btn--ghost btn--auto"
          onClick={() => downloadTextFile(buildMusicExampleCsv(), "music-import-example.csv", "text/csv")}
        >
          <IconDownload size={14} /> .csv
        </button>
      </div>
    </div>
  );
}
