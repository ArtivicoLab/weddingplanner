import { createCrud } from "./crud";
import type { FlowerArrangement } from "../lib/types";

export const useFlowers = createCrud<FlowerArrangement>("flowerArrangements", () => ({
  item: "",
  florist: "",
  costPerUnit: 0,
  quantity: 1,
  status: "ToBeDecided",
  flowersNeeded: "",
  photoUrl: "",
  notes: "",
  amountPaid: 0,
}));
