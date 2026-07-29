import { createCrud } from "./crud";
import type { ShotListItem } from "../lib/types";

export const useShotList = createCrud<ShotListItem>("shotListItems", () => ({
  shotDescription: "",
  category: "",
  priority: "Medium",
  captured: false,
  photoUrl: "",
}));
