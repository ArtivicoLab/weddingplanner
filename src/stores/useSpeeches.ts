import { createCrud } from "./crud";
import type { Speech } from "../lib/types";

export const useSpeeches = createCrud<Speech>("speeches", () => ({
  speaker: "",
  role: "",
  order: 0,
  notes: "",
}));
