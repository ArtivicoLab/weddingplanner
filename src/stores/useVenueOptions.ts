import { createCrud } from "./crud";
import type { VenueOption } from "../lib/types";

export const useVenueOptions = createCrud<VenueOption>("venueOptions", () => ({
  name: "",
  photoUrl: "",
  website: "",
  phone: "",
  email: "",
  address: "",
  capacity: 0,
  indoorOutdoor: "Indoor",
  exclusiveUse: false,
  venueFee: 0,
  siteFee: 0,
  ceremonyFee: 0,
  receptionFee: 0,
  setupFee: 0,
  cleanupFee: 0,
  serviceCharge: 0,
  foodAndDrinks: 0,
  alcohol: 0,
  cakeCuttingFee: 0,
  isWinner: false,
  notes: "",
}));
