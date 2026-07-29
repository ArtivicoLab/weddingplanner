import { createCrud } from "./crud";
import type { Appointment } from "../lib/types";

export const useAppointments = createCrud<Appointment>("appointments", () => ({
  vendorId: "",
  title: "",
  date: "",
  time: "",
  location: "",
  notes: "",
}));
