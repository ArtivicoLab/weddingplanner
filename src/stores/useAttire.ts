import { createCrud } from "./crud";
import type { AttireItem } from "../lib/types";

export const useAttire = createCrud<AttireItem>("attireItems", () => ({
  occasion: "",
  forPersonOrRole: "",
  category: "Attire",
  photoUrls: [],
  notes: "",
}));
