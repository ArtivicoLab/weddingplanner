import { createCrud } from "./crud";
import type { Guest } from "../lib/types";

export const useGuests = createCrud<Guest>("guests", () => ({
  name: "",
  receptionRoomId: "",
  receptionSeatIndex: -1,
  rehearsalRoomId: "",
  rehearsalSeatIndex: -1,
  rsvp: "Pending",
  mealPreference: "",
  guestTag: "",
  isChild: false,
  saveTheDateSent: false,
  invitationSent: false,
  invitedTo: [],
  phone: "",
  email: "",
  address: "",
  arrivalTime: "",
  arrived: false,
  notes: "",
}));
