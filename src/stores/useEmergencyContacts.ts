import { createCrud } from "./crud";
import type { EmergencyContact } from "../lib/types";

export const useEmergencyContacts = createCrud<EmergencyContact>("emergencyContacts", () => ({
  name: "",
  role: "",
  phone: "",
  notes: "",
}));
