import { createCrud } from "./crud";
import type { VendorQuestion } from "../lib/types";

export const useVendorQuestions = createCrud<VendorQuestion>("vendorQuestions", () => ({
  vendorId: "",
  question: "",
  answer: "",
  dateAsked: "",
  status: "Open",
}));
