import { createCrud } from "./crud";
import type { MoodboardImage } from "../lib/types";

export const useMoodboard = createCrud<MoodboardImage>("moodboardImages", () => ({
  imageUrl: "",
  caption: "",
  sortOrder: 0,
}));
