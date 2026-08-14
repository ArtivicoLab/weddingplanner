import { createCrud } from "./crud";
import type { MusicItem } from "../lib/types";

export const useMusic = createCrud<MusicItem>("musicItems", () => ({
  occasion: "",
  moment: "",
  song: "",
  artist: "",
  notes: "",
  order: 0,
}));
