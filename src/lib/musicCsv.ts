// Music-domain mapping on top of the generic CSV parser (see csv.ts) — the
// same shape as guestCsv.ts, for the playlist: paste or upload a whole
// tracklist (song, artist, moment, occasion) instead of typing each song
// into Add Song one at a time. Used by MusicCsvImportSheet.
import { OCCASIONS, type Occasion } from "./types";

export interface ParsedMusicRow {
  song: string;
  artist?: string;
  moment?: string;
  occasion?: Occasion | "";
  notes?: string;
}

type MusicColumn = keyof ParsedMusicRow;

// Loose, case-insensitive header matching, same approach as guestCsv's —
// real playlists come out of spreadsheets with a dozen spellings.
const HEADER_ALIASES: Record<string, MusicColumn> = {
  song: "song",
  "song title": "song",
  title: "song",
  track: "song",
  music: "song",
  artist: "artist",
  by: "artist",
  band: "artist",
  performer: "artist",
  singer: "artist",
  moment: "moment",
  "key moment": "moment",
  when: "moment",
  use: "moment",
  "used for": "moment",
  occasion: "occasion",
  event: "occasion",
  notes: "notes",
  note: "notes",
};

// "ceremony" isn't an Occasion value, but in playlist-speak it means the
// wedding itself — map the common spellings people will actually type onto
// the real union instead of silently dropping them to General.
function normalizeOccasion(v: string): Occasion | "" {
  const s = v.trim().toLowerCase().replace(/[^a-z]/g, "");
  if (!s) return "";
  if (["wedding", "ceremony", "weddingday"].includes(s)) return "Wedding";
  if (s === "reception") return "Reception";
  if (["rehearsal", "rehearsaldinner"].includes(s)) return "Rehearsal";
  if (s === "engagement") return "Engagement";
  if (["bridalshower", "shower"].includes(s)) return "BridalShower";
  if (["bachelorette", "bachelor", "bachelorparty", "bacheloretteparty"].includes(s)) return "Bachelorette";
  if (s === "honeymoon") return "Honeymoon";
  const exact = OCCASIONS.find((o) => o.toLowerCase() === s);
  return exact ?? "";
}

// Header row detected by a "song" alias in row 0, same trick as
// parseGuestRows. Without one, every row is data: column 0 is the song and
// column 1 (if present) the artist — so a plain "song, artist" list or even
// one-song-per-line text works with no header at all.
export function parseMusicRows(rows: string[][]): { parsed: ParsedMusicRow[]; skipped: number } {
  if (rows.length === 0) return { parsed: [], skipped: 0 };
  const colMap = new Map<number, MusicColumn>();
  rows[0].forEach((cell, i) => {
    const key = HEADER_ALIASES[cell.trim().toLowerCase()];
    if (key) colMap.set(i, key);
  });
  const songCol = [...colMap.entries()].find(([, key]) => key === "song")?.[0];
  const hasHeader = songCol !== undefined;
  const dataRows = hasHeader ? rows.slice(1) : rows;

  const parsed: ParsedMusicRow[] = [];
  let skipped = 0;
  for (const r of dataRows) {
    const song = (r[hasHeader ? songCol : 0] ?? "").trim();
    if (!song) {
      skipped++;
      continue;
    }
    const entry: ParsedMusicRow = { song };
    if (hasHeader) {
      for (const [i, key] of colMap) {
        const raw = (r[i] ?? "").trim();
        if (!raw) continue;
        switch (key) {
          case "artist": entry.artist = raw; break;
          case "moment": entry.moment = raw; break;
          case "notes": entry.notes = raw; break;
          case "occasion": entry.occasion = normalizeOccasion(raw); break;
          case "song": break;
        }
      }
    } else {
      const artist = (r[1] ?? "").trim();
      if (artist) entry.artist = artist;
    }
    parsed.push(entry);
  }
  return { parsed, skipped };
}

// ---- the shared example, in every offered format (same single-source
// pattern as guestImportExample.ts) ----
export interface MusicExampleRow {
  song: string;
  artist: string;
  moment: string;
  occasion: string;
}

export const MUSIC_IMPORT_EXAMPLE_ROWS: MusicExampleRow[] = [
  { song: "Canon in D", artist: "Pachelbel", moment: "Processional", occasion: "Wedding" },
  { song: "A Thousand Years", artist: "Christina Perri", moment: "Bride's Entrance", occasion: "Wedding" },
  { song: "Signed, Sealed, Delivered", artist: "Stevie Wonder", moment: "Recessional", occasion: "Wedding" },
  { song: "Perfect", artist: "Ed Sheeran", moment: "First Dance", occasion: "Wedding" },
  { song: "Crazy in Love", artist: "Beyoncé", moment: "Grand Entrance", occasion: "Reception" },
  { song: "Uptown Funk", artist: "Bruno Mars", moment: "Reception Open", occasion: "Reception" },
  { song: "Time of My Life", artist: "Bill Medley & Jennifer Warnes", moment: "Last Dance", occasion: "Reception" },
  { song: "Fly Me to the Moon", artist: "Frank Sinatra", moment: "Dinner Background", occasion: "Rehearsal" },
];

export const MUSIC_IMPORT_COLUMNS: { key: keyof MusicExampleRow; label: string }[] = [
  { key: "song", label: "Song" },
  { key: "artist", label: "Artist" },
  { key: "moment", label: "Moment" },
  { key: "occasion", label: "Occasion" },
];

function csvField(v: string): string {
  return v.includes(",") || v.includes('"') || v.includes("\n") ? `"${v.replace(/"/g, '""')}"` : v;
}

export function buildMusicExampleCsv(): string {
  const header = MUSIC_IMPORT_COLUMNS.map((c) => c.label).join(",");
  const lines = MUSIC_IMPORT_EXAMPLE_ROWS.map((r) => MUSIC_IMPORT_COLUMNS.map((c) => csvField(r[c.key])).join(","));
  return [header, ...lines].join("\r\n");
}
