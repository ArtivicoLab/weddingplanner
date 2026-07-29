import { createCrud } from "./crud";
import type { FloorPlanElement } from "../lib/types";

export const useFloorPlanElements = createCrud<FloorPlanElement>("floorPlanElements", () => ({
  occasion: "Reception",
  kind: "DanceFloor",
  label: "",
  x: 50,
  y: 50,
}));
