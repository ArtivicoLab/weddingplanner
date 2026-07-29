import { createCrud } from "./crud";
import type { OccasionProfile } from "../lib/types";

export const useOccasionProfiles = createCrud<OccasionProfile>("occasionProfiles", () => ({
  occasion: "Engagement",
  date: "",
  time: "",
  venue: "",
  theme: "",
  budget: 0,
}));
