// Single source of truth for navigation — consumed by the desktop Sidebar
// (every destination, grouped under section headers) and the mobile TabBar +
// More hub (a handful of top destinations pinned to the bar, everything else
// one tap away behind "More"). Ported from TrackerA's "More" hub pattern —
// Wedding Planner has ~33 destinations once Phases 2-7 are added, so the hub
// is essential, not speculative. Groups below mirror the 8 source-spec
// categories (Overview, Budget & Vendors, Guest Management, Planning, Decor &
// Aesthetics, Logistics, Stationery, Entertainment, Pre-Wedding, Post-Wedding
// — Pre/Post-Wedding split out as their own groups since Planning was already
// full).
import type { LucideIcon } from "lucide-react";
import type { Route } from "./router";
import {
  IconHome,
  IconCalendar,
  IconWedding,
  IconWeddingDayGuide,
  IconTasks,
  IconBudget,
  IconVendors,
  IconVenue,
  IconVendorComparison,
  IconAppointments,
  IconVendorQuestions,
  IconSeat,
  IconGuests,
  IconRegistry,
  IconPartyGifts,
  IconWeddingParty,
  IconSchedule,
  IconPacking,
  IconShotList,
  IconMenu,
  IconMoodboard,
  IconDecor,
  IconFlowers,
  IconAttire,
  IconAccommodation,
  IconTransportation,
  IconStationery,
  IconSaveTheDate,
  IconMusic,
  IconSpeeches,
  IconEngagement,
  IconBridalShower,
  IconBachelorette,
  IconHoneymoon,
  IconGiftsReceived,
  IconSettings,
} from "./components/icons";

export interface NavItem {
  route: Route;
  label: string;
  Icon: LucideIcon;
  color: string;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAV: NavGroup[] = [
  {
    title: "Overview",
    items: [
      { route: "dashboard", label: "Dashboard", Icon: IconHome, color: "var(--cat-sky)" },
      { route: "calendar", label: "Calendar", Icon: IconCalendar, color: "var(--cat-sage)" },
      { route: "wedding", label: "Wedding", Icon: IconWedding, color: "var(--cat-rose)" },
      { route: "weddingdayguide", label: "Wedding Day Guide", Icon: IconWeddingDayGuide, color: "var(--cat-clay)" },
    ],
  },
  {
    title: "Budget & Vendors",
    items: [
      { route: "budget", label: "Budget", Icon: IconBudget, color: "var(--cat-plum)" },
      { route: "vendors", label: "Vendors", Icon: IconVendors, color: "var(--cat-marigold)" },
      { route: "venues", label: "Venue Comparison", Icon: IconVenue, color: "var(--cat-clay)" },
      { route: "vendorcomparison", label: "Vendor Comparison", Icon: IconVendorComparison, color: "var(--cat-teal)" },
      { route: "appointments", label: "Appointments", Icon: IconAppointments, color: "var(--cat-sky)" },
      { route: "vendorquestions", label: "Vendor Questions", Icon: IconVendorQuestions, color: "var(--cat-slate)" },
    ],
  },
  {
    title: "Guest Management",
    items: [
      { route: "guests", label: "Guests", Icon: IconGuests, color: "var(--cat-berry)" },
      { route: "seating", label: "Seating", Icon: IconSeat, color: "var(--cat-teal)" },
      { route: "weddingparty", label: "Wedding Party", Icon: IconWeddingParty, color: "var(--cat-lilac)" },
      { route: "registry", label: "Registry", Icon: IconRegistry, color: "var(--cat-rose)" },
      { route: "partygifts", label: "Wedding Party Gifts", Icon: IconPartyGifts, color: "var(--cat-honey)" },
    ],
  },
  {
    title: "Planning",
    items: [
      { route: "tasks", label: "Checklist", Icon: IconTasks, color: "var(--cat-marigold)" },
      { route: "itinerary", label: "Itinerary & Activities", Icon: IconSchedule, color: "var(--cat-sage)" },
      { route: "packing", label: "Packing List", Icon: IconPacking, color: "var(--cat-slate)" },
      { route: "shotlist", label: "Photo & Video Shot List", Icon: IconShotList, color: "var(--cat-sky)" },
      { route: "menu", label: "Food & Drinks", Icon: IconMenu, color: "var(--cat-clay)" },
    ],
  },
  {
    title: "Decor & Aesthetics",
    items: [
      { route: "moodboard", label: "Moodboard", Icon: IconMoodboard, color: "var(--cat-lilac)" },
      { route: "decor", label: "Decor", Icon: IconDecor, color: "var(--cat-honey)" },
      { route: "flowers", label: "Flowers", Icon: IconFlowers, color: "var(--cat-sage)" },
      { route: "attire", label: "Attire & Makeup", Icon: IconAttire, color: "var(--cat-berry)" },
    ],
  },
  {
    title: "Logistics",
    items: [
      { route: "accommodation", label: "Accommodation", Icon: IconAccommodation, color: "var(--cat-sky)" },
      { route: "transportation", label: "Transportation", Icon: IconTransportation, color: "var(--cat-slate)" },
    ],
  },
  {
    title: "Stationery",
    items: [
      { route: "stationery", label: "Stationery", Icon: IconStationery, color: "var(--cat-clay)" },
      { route: "savethedate", label: "Save the Date", Icon: IconSaveTheDate, color: "var(--cat-rose)" },
    ],
  },
  {
    title: "Entertainment",
    items: [
      { route: "music", label: "Music", Icon: IconMusic, color: "var(--cat-plum)" },
      { route: "speeches", label: "Speeches", Icon: IconSpeeches, color: "var(--cat-berry)" },
    ],
  },
  {
    title: "Pre-Wedding",
    items: [
      { route: "engagement", label: "Engagement", Icon: IconEngagement, color: "var(--cat-rose)" },
      { route: "bridalshower", label: "Bridal Shower", Icon: IconBridalShower, color: "var(--cat-lilac)" },
      { route: "bachelorette", label: "Bachelor(ette)", Icon: IconBachelorette, color: "var(--cat-marigold)" },
    ],
  },
  {
    title: "Post-Wedding",
    items: [
      { route: "honeymoon", label: "Honeymoon", Icon: IconHoneymoon, color: "var(--cat-sky)" },
      { route: "giftsreceived", label: "Gifts & Thank You", Icon: IconGiftsReceived, color: "var(--cat-honey)" },
    ],
  },
];

export const SETTINGS_ITEM: NavItem = {
  route: "settings",
  label: "Settings",
  Icon: IconSettings,
  color: "var(--muted)",
};

export const ALL_NAV_ITEMS: NavItem[] = NAV.flatMap((g) => g.items);

// Every route's display name, including the ones with no nav entry (More,
// Privacy) — used to label the Coach Tour button with the screen it'll
// actually tour.
export const ROUTE_LABELS: Record<Route, string> = {
  ...Object.fromEntries(ALL_NAV_ITEMS.map((i) => [i.route, i.label])),
  settings: SETTINGS_ITEM.label,
  more: "More",
  privacy: "Privacy",
} as Record<Route, string>;

// The bottom tab bar (mobile) pins these 4 + a fixed "More" tile — the most
// used destinations for day-to-day planning. Everything else in NAV lives one
// tap away on the More hub screen.
export const TAB_BAR_ROUTES: Route[] = ["dashboard", "tasks", "budget", "guests"];
export const TAB_BAR_ITEMS: NavItem[] = TAB_BAR_ROUTES.map(
  (r) => ALL_NAV_ITEMS.find((i) => i.route === r)!
);
export const MORE_HUB_ITEMS: NavItem[] = ALL_NAV_ITEMS.filter((i) => !TAB_BAR_ROUTES.includes(i.route));
