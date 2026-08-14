import { createCrud } from "./crud";
import type { TransportBooking } from "../lib/types";

export const useTransportation = createCrud<TransportBooking>("transportBookings", () => ({
  transportFor: "",
  vendorName: "",
  vendorContact: "",
  pickupLocation: "",
  dropoffLocation: "",
  pickupDate: "",
  pickupTime: "",
  notes: "",
  cost: 0,
  amountPaid: 0,
}));
