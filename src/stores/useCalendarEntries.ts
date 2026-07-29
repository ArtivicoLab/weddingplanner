import { createCrud } from "./crud";
import type { CalendarEntry } from "../lib/types";

export const useCalendarEntries = createCrud<CalendarEntry>("calendarEntries", () => ({
  title: "",
  dueDate: "",
  done: false,
}));
