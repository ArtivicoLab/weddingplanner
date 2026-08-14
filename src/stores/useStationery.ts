import { createCrud } from "./crud";
import type { StationeryItem } from "../lib/types";

export const useStationery = createCrud<StationeryItem>("stationeryItems", () => ({
  category: "",
  itemName: "",
  quantity: 1,
  designStatus: "NotStarted",
  printStatus: "NotOrdered",
  vendorSource: "",
  dueDate: "",
  designCost: 0,
  printCostPerUnit: 0,
  notes: "",
  amountPaid: 0,
}));
