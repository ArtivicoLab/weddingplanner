// One music glyph per song, picked deterministically from a small family
// (notes, vinyl, mic, piano, guitar, radio, waveform) by hashing the song's
// id — so a playlist reads as a varied little orchestra instead of the same
// note repeated, but every render (and both call sites: the Music screen's
// rows and the Dashboard's soundtrack credits roll) agrees on which glyph a
// given song owns.
import {
  IconMusic,
  IconMusicNote2,
  IconMusicNote4,
  IconVinyl,
  IconMicVocal,
  IconPiano,
  IconGuitar,
  IconRadio,
  IconAudioLines,
} from "./icons";

const FAMILY = [
  IconMusic,
  IconMusicNote2,
  IconMusicNote4,
  IconVinyl,
  IconMicVocal,
  IconPiano,
  IconGuitar,
  IconRadio,
  IconAudioLines,
];

export function MusicNoteIcon({ seed, size = 14 }: { seed: string; size?: number }) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  const Icon = FAMILY[hash % FAMILY.length];
  return <Icon size={size} aria-hidden />;
}
