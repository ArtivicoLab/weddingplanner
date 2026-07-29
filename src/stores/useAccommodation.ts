import { createCrud } from "./crud";
import type { AccommodationBooking } from "../lib/types";

export const useAccommodation = createCrud<AccommodationBooking>("accommodationBookings", () => ({
  occasion: "",
  guestName: "",
  accommodationName: "",
  roomNumber: "",
  checkInDate: "",
  checkInTime: "",
  checkOutDate: "",
  checkOutTime: "",
  notes: "",
}));
