import { createCrud } from "./crud";
import type { AislePosition } from "../lib/types";

export const useAisleOrder = createCrud<AislePosition>("aisleOrder", () => ({
  order: 0,
  roleA: "",
  nameA: "",
  roleB: "",
  nameB: "",
  notes: "",
}));
