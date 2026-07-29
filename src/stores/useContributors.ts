import { createCrud } from "./crud";
import type { Contributor } from "../lib/types";

export const useContributors = createCrud<Contributor>("contributors", () => ({
  name: "",
  amount: 0,
  notes: "",
}));
