import { createCrud } from "./crud";
import type { DecorItem } from "../lib/types";

export const useDecor = createCrud<DecorItem>("decorItems", () => ({
  item: "",
  location: "",
  vendor: "",
  costPerUnit: 0,
  quantity: 1,
  buyOrRent: "Buy",
  status: "ToBeDecided",
  photoUrl: "",
  notes: "",
  amountPaid: 0,
}));
