import { createCrud } from "./crud";
import type { ScheduleItem } from "../lib/types";

export const useSchedule = createCrud<ScheduleItem>("scheduleItems", () => ({
  occasion: "",
  kind: "Itinerary",
  time: "",
  title: "",
  location: "",
  personInCharge: "",
  notes: "",
}));
