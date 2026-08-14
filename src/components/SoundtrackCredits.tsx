// Film-credits rolls under the Dashboard's countdown hero — the wedding as
// the movie, its playlist and its speakers as the credits, scrolling
// bottom-to-top on a seamless loop. Two columns side by side: "The
// Soundtrack" on the left (each song a cast line — the moment as the
// tracked-caps role, the song as the serif name, the artist as the italic
// byline) and "Speeches & Readings" on the right (the run-of-show lineup —
// role over speaker). Each column is its own button through to its own
// page, and each simply doesn't render when empty (one column alone just
// takes the full width). They stack on narrow screens (see .sndcred-duo).
//
// Each roll renders its list TWICE and animates translateY(0 → -50%): when
// the first copy has fully scrolled past, the second copy is exactly where
// the first started, so the loop point is invisible. Spacing lives on each
// credit's margin (not flex gap) so each half's height includes its
// trailing space and -50% lands precisely on the seam.
//
// Decorative by design: the moving, duplicated lists are aria-hidden and
// each column is one button with a plain-text label, so screen readers get
// two sensible controls instead of a scrolling double-read of every line.
// prefers-reduced-motion freezes the rolls (CSS) and the fade mask still
// crops each to its first few lines — a static list, not a broken animation.
import { useMemo } from "react";
import { useMusic } from "../stores/useMusic";
import { useSpeeches } from "../stores/useSpeeches";
import { navigate } from "../router";
import { MusicNoteIcon } from "./MusicNoteIcon";
import { IconMicVocal } from "./icons";
import { OCCASIONS, type MusicItem, type Speech } from "../lib/types";

const SECONDS_PER_CREDIT = 3.2;
const MIN_ROLL_SECONDS = 16;

function rollDuration(count: number): number {
  return Math.max(MIN_ROLL_SECONDS, count * SECONDS_PER_CREDIT);
}

export function SoundtrackCredits() {
  const { items: songs } = useMusic();
  const { items: speeches } = useSpeeches();

  // Songs in the same sequence as the Music screen: occasion groups in its
  // order (General first, then OCCASIONS), then the user's own play order —
  // reordering a song there reorders these credits too.
  const orderedSongs = useMemo(() => {
    const occOrder = ["", ...OCCASIONS] as string[];
    return [...songs].sort(
      (a, b) =>
        occOrder.indexOf(a.occasion) - occOrder.indexOf(b.occasion) ||
        a.order - b.order ||
        a.createdAt.localeCompare(b.createdAt)
    );
  }, [songs]);

  // Speeches in run-of-show order, same as the Speeches screen.
  const orderedSpeeches = useMemo(() => [...speeches].sort((a, b) => a.order - b.order), [speeches]);

  if (orderedSongs.length === 0 && orderedSpeeches.length === 0) return null;

  return (
    <span className="sndcred-duo" data-tour="dash-soundtrack">
      {orderedSongs.length > 0 && (
        <button
          type="button"
          className="sndcred"
          aria-label={`The soundtrack: ${orderedSongs.length} song${orderedSongs.length === 1 ? "" : "s"} on the playlist. Open Music.`}
          onClick={() => navigate("music")}
        >
          <span className="sndcred__head" aria-hidden>
            <span className="sndcred__rule" />
            The Soundtrack
            <span className="sndcred__rule" />
          </span>
          <span className="sndcred__viewport" aria-hidden>
            <span className="sndcred__roll" style={{ animationDuration: `${rollDuration(orderedSongs.length)}s` }}>
              {[...orderedSongs, ...orderedSongs].map((m, i) => (
                <SongCredit key={`${m.id}-${i}`} item={m} />
              ))}
            </span>
          </span>
        </button>
      )}
      {orderedSpeeches.length > 0 && (
        <button
          type="button"
          className="sndcred"
          aria-label={`Speeches and readings: ${orderedSpeeches.length} lined up. Open Speeches.`}
          onClick={() => navigate("speeches")}
        >
          <span className="sndcred__head" aria-hidden>
            <span className="sndcred__rule" />
            Speeches &amp; Readings
            <span className="sndcred__rule" />
          </span>
          <span className="sndcred__viewport" aria-hidden>
            <span className="sndcred__roll" style={{ animationDuration: `${rollDuration(orderedSpeeches.length)}s` }}>
              {[...orderedSpeeches, ...orderedSpeeches].map((sp, i) => (
                <SpeechCredit key={`${sp.id}-${i}`} item={sp} />
              ))}
            </span>
          </span>
        </button>
      )}
    </span>
  );
}

function SongCredit({ item }: { item: MusicItem }) {
  return (
    <span className="sndcred__credit">
      <span className="sndcred__role">
        <MusicNoteIcon seed={item.id} size={11} />
        {item.moment || "Playlist"}
      </span>
      <span className="sndcred__song">{item.song || "Untitled song"}</span>
      {item.artist && <span className="sndcred__artist">{item.artist}</span>}
    </span>
  );
}

function SpeechCredit({ item }: { item: Speech }) {
  return (
    <span className="sndcred__credit">
      <span className="sndcred__role">
        <IconMicVocal size={11} aria-hidden />
        {item.role || "Toast"}
      </span>
      <span className="sndcred__song">{item.speaker || "Unnamed"}</span>
    </span>
  );
}
