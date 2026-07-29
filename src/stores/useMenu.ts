import { createCrud } from "./crud";
import type { MenuItem } from "../lib/types";

export const useMenu = createCrud<MenuItem>("menuItems", () => ({
  occasion: "Reception",
  course: "MainCourse",
  item: "",
  tastingRating: 0,
  amount: 0,
  qty: 1,
  final: false,
}));
