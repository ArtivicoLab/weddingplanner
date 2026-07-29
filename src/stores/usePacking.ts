import { createCrud } from "./crud";
import type { PackingItem } from "../lib/types";

export const usePacking = createCrud<PackingItem>("packingItems", () => ({
  occasion: "",
  item: "",
  category: "",
  assignedTo: "",
  packed: false,
}));
