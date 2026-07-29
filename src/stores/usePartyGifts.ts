import { createCrud } from "./crud";
import type { PartyGift } from "../lib/types";

export const usePartyGifts = createCrud<PartyGift>("partyGifts", () => ({
  weddingPartyMemberId: "",
  item: "",
  cost: 0,
  status: "Idea",
  notes: "",
}));
