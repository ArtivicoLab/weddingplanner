import { createCrud } from "./crud";
import type { Expense } from "../lib/types";
import { todayISO } from "../lib/dates";

export const useExpenses = createCrud<Expense>("expenses", () => ({
  date: todayISO(),
  amount: 0,
  category: "",
  occasion: "",
  details: "",
}));
