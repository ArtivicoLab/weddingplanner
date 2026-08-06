import { create } from "zustand";
import { getKV, setKV } from "../lib/db";
import { useSync } from "./useSync";
import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_GUEST_TAGS,
  DEFAULT_MEAL_OPTIONS,
  DEFAULT_PARTY_ROLES,
  DEFAULT_VENDOR_CATEGORIES,
  type Settings,
} from "../lib/types";

const KEY = "settings";
const DEFAULTS: Settings = {
  name: "",
  currency: "$",
  weekStart: 0,
  theme: "auto",
  partner1Name: "",
  partner2Name: "",
  weddingDate: "",
  weddingTime: "",
  proposalDate: "",
  venueName: "",
  venueAddress: "",
  totalBudget: 0,
  partner1Nickname: "",
  partner1Age: "",
  partner1Occupation: "",
  partner1Hometown: "",
  partner1Email: "",
  partner1Phone: "",
  partner1Culture: "",
  partner2Nickname: "",
  partner2Age: "",
  partner2Occupation: "",
  partner2Hometown: "",
  partner2Email: "",
  partner2Phone: "",
  partner2Culture: "",
  howWeMet: "",
  helpers: [],
  expenseCategories: [...DEFAULT_EXPENSE_CATEGORIES],
  vendorCategories: [...DEFAULT_VENDOR_CATEGORIES],
  guestTags: [...DEFAULT_GUEST_TAGS],
  mealOptions: [...DEFAULT_MEAL_OPTIONS],
  partyRoles: [...DEFAULT_PARTY_ROLES],
  accessCode: "",
  activated: false,
  googleAccountEmail: "",
};

interface SettingsState extends Settings {
  loaded: boolean;
  load: () => Promise<void>;
  update: (patch: Partial<Settings>) => void;
  applyDemoProfile: (patch: Partial<Settings>) => void;
}

function applyTheme(theme: Settings["theme"]) {
  document.documentElement.setAttribute("data-theme", theme);
}

export const useSettings = create<SettingsState>((set, get) => ({
  ...DEFAULTS,
  loaded: false,
  load: async () => {
    const stored = (await getKV<Settings>(KEY)) ?? {};
    const merged = { ...DEFAULTS, ...stored };
    applyTheme(merged.theme);
    set({ ...merged, loaded: true });
  },
  update: (patch) => {
    const prev = pickSettings(get());
    const next = { ...prev, ...patch };
    if (patch.theme) applyTheme(patch.theme);
    set(patch);
    void setKV(KEY, next);
    // Wedding-profile fields sync to the Sheet's own "Wedding" tab, so an
    // edit to one queues that tab exactly like a collection edit queues its
    // own (useSync.touchSettings -> markDirty(WEDDING_PROFILE_TAB)). The
    // check is dynamic-imported: a static ../lib/sync import here would add
    // a second module cycle on top of the existing useSettings -> useSync ->
    // sync -> useSettings one, and sync.ts is exactly the module bootstrap
    // already treats as cycle-prone (see its dynamic imports).
    void import("../lib/sync").then((sync) => {
      if (sync.patchTouchesProfile(patch)) useSync.getState().touchSettings();
    });
  },
  // In-memory only — no setKV call — so demo mode's wedding profile never
  // overwrites the buyer's real saved Settings. Mirrors how the 32 sample
  // collections show fake data via setAll() without persisting it either.
  applyDemoProfile: (patch) => set(patch),
}));

function pickSettings(s: Settings): Settings {
  return {
    name: s.name,
    currency: s.currency,
    weekStart: s.weekStart,
    theme: s.theme,
    partner1Name: s.partner1Name,
    partner2Name: s.partner2Name,
    weddingDate: s.weddingDate,
    weddingTime: s.weddingTime,
    proposalDate: s.proposalDate,
    venueName: s.venueName,
    venueAddress: s.venueAddress,
    totalBudget: s.totalBudget,
    partner1Nickname: s.partner1Nickname,
    partner1Age: s.partner1Age,
    partner1Occupation: s.partner1Occupation,
    partner1Hometown: s.partner1Hometown,
    partner1Email: s.partner1Email,
    partner1Phone: s.partner1Phone,
    partner1Culture: s.partner1Culture,
    partner2Nickname: s.partner2Nickname,
    partner2Age: s.partner2Age,
    partner2Occupation: s.partner2Occupation,
    partner2Hometown: s.partner2Hometown,
    partner2Email: s.partner2Email,
    partner2Phone: s.partner2Phone,
    partner2Culture: s.partner2Culture,
    howWeMet: s.howWeMet,
    helpers: s.helpers,
    expenseCategories: s.expenseCategories,
    vendorCategories: s.vendorCategories,
    guestTags: s.guestTags,
    mealOptions: s.mealOptions,
    partyRoles: s.partyRoles,
    accessCode: s.accessCode,
    activated: s.activated,
    googleAccountEmail: s.googleAccountEmail,
  };
}
