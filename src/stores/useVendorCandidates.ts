import { createCrud } from "./crud";
import type { VendorCandidate } from "../lib/types";

export const useVendorCandidates = createCrud<VendorCandidate>("vendorCandidates", () => ({
  category: "",
  name: "",
  phone: "",
  email: "",
  website: "",
  cost: 0,
  rating: 0,
  isWinner: false,
  notes: "",
}));
