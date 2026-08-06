import { createCrud } from "./crud";
import type { WeddingPartyMember } from "../lib/types";

export const useWeddingParty = createCrud<WeddingPartyMember>("weddingParty", () => ({
  role: "",
  name: "",
  side: "Bride",
  phone: "",
  email: "",
  duties: "",
  giftIdea: "",
  notes: "",
  guestId: "",
}));
