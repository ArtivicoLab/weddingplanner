import { createCrud } from "./crud";
import type { Vendor } from "../lib/types";

export const useVendors = createCrud<Vendor>("vendors", () => ({
  category: "",
  name: "",
  phone: "",
  email: "",
  website: "",
  packageNotes: "",
  cost: 0,
  totalPaid: 0,
  status: "Researching",
  rating: 0,
  notes: "",
}));
