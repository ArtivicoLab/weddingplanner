import { createCrud } from "./crud";
import type { RegistryItem } from "../lib/types";

export const useRegistry = createCrud<RegistryItem>("registryItems", () => ({
  item: "",
  store: "",
  price: 0,
  purchasedBy: "",
  status: "Wanted",
  notes: "",
}));
