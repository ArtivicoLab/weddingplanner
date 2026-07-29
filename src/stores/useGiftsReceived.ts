import { createCrud } from "./crud";
import type { GiftReceived } from "../lib/types";

export const useGiftsReceived = createCrud<GiftReceived>("giftsReceived", () => ({
  guestName: "",
  giftDescription: "",
  dateReceived: "",
  thankYouSent: false,
  thankYouSentDate: "",
  notes: "",
}));
