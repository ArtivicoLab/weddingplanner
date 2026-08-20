// Single source for every nav badge shown next to/on a destination — the
// desktop Sidebar (inline pill), the mobile More hub (icon corner badge),
// and the mobile tab bar (icon corner badge, for the 3 pinned routes that
// carry one). Computed once here so the three can never disagree about the
// same number — the exact "two separate places computing the same thing"
// shape that kept surfacing as a real bug class elsewhere in this app
// (Attire photoUrls, Music order) once there were two independent copies.
import type { Route } from "../router";
import { useSettings } from "./useSettings";
import { useVendors } from "./useVendors";
import { useVenueOptions } from "./useVenueOptions";
import { useMoodboard } from "./useMoodboard";
import { useMusic } from "./useMusic";
import { useSpeeches } from "./useSpeeches";
import { useGiftsReceived } from "./useGiftsReceived";
import { useExpenses } from "./useExpenses";
import { useOccasionProfiles } from "./useOccasionProfiles";
import { useMenu } from "./useMenu";
import { useDecor } from "./useDecor";
import { useFlowers } from "./useFlowers";
import { useStationery } from "./useStationery";
import { useTransportation } from "./useTransportation";
import { useAppointments } from "./useAppointments";
import { useAccommodation } from "./useAccommodation";
import { useVendorQuestions } from "./useVendorQuestions";
import { useGuests } from "./useGuests";
import { useRooms } from "./useRooms";
import { useRegistry } from "./useRegistry";
import { useTasks } from "./useTasks";
import { useContributors } from "./useContributors";
import {
  money,
  moneyCompact,
  pct,
  totalVendorPaid,
  totalContributed,
  totalFinalMenuCost,
  totalDecorPaid,
  totalDecorCost,
  totalFlowerPaid,
  totalFlowerCost,
  totalStationeryPaid,
  totalStationeryCost,
  totalTransportPaid,
  totalTransportCost,
} from "../lib/ui";
import { weddingMoment } from "../components/WeddingCountdown";

export interface NavBadge {
  value: string;
  title: string;
  /** Compact form for the tiny corner badges (More hub tiles, tab bar
      icons), where the Sidebar's full ratio strings ("$28.7k/$39.9k",
      "50 · 500") physically overflow the pill. Money and long ratios
      compress to a percentage; the full figures stay in `value` (Sidebar)
      and `title` (tooltip everywhere). Unset = `value` is already short. */
  short?: string;
}

export function useNavBadges(): Partial<Record<Route, NavBadge>> {
  const totalBudget = useSettings((s) => s.totalBudget);
  const currency = useSettings((s) => s.currency);
  const weddingDate = useSettings((s) => s.weddingDate);
  const weddingTime = useSettings((s) => s.weddingTime);
  const venueCount = useVenueOptions((s) => s.items.length);
  const vendorItems = useVendors((s) => s.items);
  const vendorCount = vendorItems.length;
  const moodboardCount = useMoodboard((s) => s.items.length);
  const musicCount = useMusic((s) => s.items.length);
  const speechCount = useSpeeches((s) => s.items.length);
  const giftsReceivedItems = useGiftsReceived((s) => s.items);
  const giftsThankedCount = giftsReceivedItems.filter((g) => g.thankYouSent).length;
  const expenses = useExpenses((s) => s.items);
  const occasionProfiles = useOccasionProfiles((s) => s.items);
  const occasionSpent = (occasion: string) =>
    expenses.filter((e) => e.occasion === occasion).reduce((a, e) => a + (e.amount || 0), 0);
  const occasionBudget = (occasion: string) => occasionProfiles.find((p) => p.occasion === occasion)?.budget ?? 0;
  const menuItems = useMenu((s) => s.items);
  const menuFinalCost = totalFinalMenuCost(menuItems);
  const menuAllCost = menuItems.reduce((a, i) => a + (i.amount || 0) * (i.qty || 0), 0);
  const decorItems = useDecor((s) => s.items);
  const decorPaid = totalDecorPaid(decorItems);
  const decorCost = totalDecorCost(decorItems);
  const flowerItems = useFlowers((s) => s.items);
  const flowerPaid = totalFlowerPaid(flowerItems);
  const flowerCost = totalFlowerCost(flowerItems);
  const stationeryItems = useStationery((s) => s.items);
  const stationeryPaid = totalStationeryPaid(stationeryItems);
  const stationeryCost = totalStationeryCost(stationeryItems);
  const transportItems = useTransportation((s) => s.items);
  const transportPaid = totalTransportPaid(transportItems);
  const transportCost = totalTransportCost(transportItems);
  const transportationCount = transportItems.length;
  // Same combined formula as Dashboard/Budget's own totalSpent — see each
  // total*Paid helper's own doc comment for why every one of these
  // collections has to be folded in, not just the Expense log.
  const totalSpent =
    expenses.reduce((a, e) => a + (e.amount || 0), 0) +
    totalVendorPaid(vendorItems) +
    menuFinalCost +
    decorPaid +
    flowerPaid +
    stationeryPaid +
    transportPaid;
  const contributorItems = useContributors((s) => s.items);
  const totalAvailable = totalBudget + totalContributed(contributorItems);
  const appointmentCount = useAppointments((s) => s.items.length);
  const accommodationCount = useAccommodation((s) => s.items.length);
  const questions = useVendorQuestions((s) => s.items);
  const questionCount = questions.length;
  const answeredCount = questions.filter((q) => q.status === "Answered").length;
  const guests = useGuests((s) => s.items);
  const guestCount = guests.length;
  const guestsComing = guests.filter((g) => g.rsvp === "Yes").length;
  const guestsPending = guests.filter((g) => g.rsvp === "Pending").length;
  const rooms = useRooms((s) => s.items);
  const tableCount = rooms.length;
  // Reception + Rehearsal combined, not whichever occasion happens to be
  // toggled on the Seating screen right now — none of these 3 consumers has
  // a view into that screen-local toggle, and a combined total is honest at
  // a glance either way.
  const seatCount = rooms.reduce((sum, r) => sum + r.seats, 0);
  const registryItems = useRegistry((s) => s.items);
  const registryTotalValue = registryItems.reduce((sum, i) => sum + (i.price || 0), 0);
  const registryPurchasedValue = registryItems
    .filter((i) => i.status === "Purchased")
    .reduce((sum, i) => sum + (i.price || 0), 0);
  const tasks = useTasks((s) => s.items);
  const taskCount = tasks.length;
  const taskCompleteCount = tasks.filter((t) => t.status === "Complete").length;

  const badges: Partial<Record<Route, NavBadge>> = {};

  if (vendorCount > 0) {
    badges.vendors = { value: String(vendorCount), title: `${vendorCount} vendor${vendorCount === 1 ? "" : "s"} being tracked` };
  }
  if (venueCount > 0) {
    badges.venues = { value: String(venueCount), title: `${venueCount} venue${venueCount === 1 ? "" : "s"} being compared` };
  }
  if (moodboardCount > 0) {
    badges.moodboard = { value: String(moodboardCount), title: `${moodboardCount} inspiration image${moodboardCount === 1 ? "" : "s"}` };
  }
  if (musicCount > 0) {
    badges.music = { value: String(musicCount), title: `${musicCount} song${musicCount === 1 ? "" : "s"} on the playlist` };
  }
  if (speechCount > 0) {
    badges.speeches = {
      value: String(speechCount),
      title: `${speechCount} speech${speechCount === 1 ? "" : "es"} or reading${speechCount === 1 ? "" : "s"} lined up`,
    };
  }
  if (giftsReceivedItems.length > 0) {
    badges.giftsreceived = {
      value: `${giftsThankedCount}/${giftsReceivedItems.length}`,
      title: `${giftsThankedCount} of ${giftsReceivedItems.length} thank-you${giftsReceivedItems.length === 1 ? "" : "s"} sent`,
    };
  }

  function occasionBadge(occasion: string): NavBadge | undefined {
    const budget = occasionBudget(occasion);
    if (budget <= 0) return undefined;
    const spent = occasionSpent(occasion);
    return {
      value: `${moneyCompact(spent, currency)}/${moneyCompact(budget, currency)}`,
      short: `${pct(spent, budget)}%`,
      title: `${money(spent, currency)} spent of ${money(budget, currency)} budget`,
    };
  }
  const engagementBadge = occasionBadge("Engagement");
  if (engagementBadge) badges.engagement = engagementBadge;
  const bridalShowerBadge = occasionBadge("BridalShower");
  if (bridalShowerBadge) badges.bridalshower = bridalShowerBadge;
  const bacheloretteBadge = occasionBadge("Bachelorette");
  if (bacheloretteBadge) badges.bachelorette = bacheloretteBadge;
  const honeymoonBadge = occasionBadge("Honeymoon");
  if (honeymoonBadge) badges.honeymoon = honeymoonBadge;

  if (totalBudget > 0) {
    badges.budget = {
      value: `${moneyCompact(totalSpent, currency)}/${moneyCompact(totalAvailable, currency)}`,
      short: `${pct(totalSpent, totalAvailable)}%`,
      title: `${money(totalSpent, currency)} spent of ${money(totalAvailable, currency)} available (includes vendor payments, final menu cost, decor payments, flower payments, stationery payments, transportation payments, and pledged contributions)`,
    };
  }
  if (menuAllCost > 0) {
    badges.menu = {
      value: `${moneyCompact(menuFinalCost, currency)}/${moneyCompact(menuAllCost, currency)}`,
      short: `${pct(menuFinalCost, menuAllCost)}%`,
      title: `${money(menuFinalCost, currency)} final menu cost of ${money(menuAllCost, currency)} across every item being considered (both occasions)`,
    };
  }
  if (decorCost > 0) {
    badges.decor = {
      value: `${moneyCompact(decorPaid, currency)}/${moneyCompact(decorCost, currency)}`,
      short: `${pct(decorPaid, decorCost)}%`,
      title: `${money(decorPaid, currency)} paid of ${money(decorCost, currency)} total decor cost`,
    };
  }
  if (flowerCost > 0) {
    badges.flowers = {
      value: `${moneyCompact(flowerPaid, currency)}/${moneyCompact(flowerCost, currency)}`,
      short: `${pct(flowerPaid, flowerCost)}%`,
      title: `${money(flowerPaid, currency)} paid of ${money(flowerCost, currency)} total flower cost`,
    };
  }
  if (stationeryCost > 0) {
    badges.stationery = {
      value: `${moneyCompact(stationeryPaid, currency)}/${moneyCompact(stationeryCost, currency)}`,
      short: `${pct(stationeryPaid, stationeryCost)}%`,
      title: `${money(stationeryPaid, currency)} paid of ${money(stationeryCost, currency)} total stationery cost`,
    };
  }
  if (appointmentCount > 0) {
    badges.appointments = { value: String(appointmentCount), title: `${appointmentCount} appointment${appointmentCount === 1 ? "" : "s"} scheduled` };
  }
  if (accommodationCount > 0) {
    badges.accommodation = {
      value: String(accommodationCount),
      title: `${accommodationCount} booking${accommodationCount === 1 ? "" : "s"} in the room block`,
    };
  }
  if (transportCost > 0) {
    badges.transportation = {
      value: `${moneyCompact(transportPaid, currency)}/${moneyCompact(transportCost, currency)}`,
      short: `${pct(transportPaid, transportCost)}%`,
      title: `${money(transportPaid, currency)} paid of ${money(transportCost, currency)} total transportation cost`,
    };
  } else if (transportationCount > 0) {
    badges.transportation = { value: String(transportationCount), title: `${transportationCount} ride${transportationCount === 1 ? "" : "s"} booked` };
  }
  if (questionCount > 0) {
    badges.vendorquestions = {
      value: `${answeredCount}/${questionCount}`,
      title: `${answeredCount} of ${questionCount} question${questionCount === 1 ? "" : "s"} answered`,
    };
  }
  if (guestCount > 0) {
    badges.guests = {
      value: `${guestsComing}/${guestCount} (${guestsPending})`,
      short: `${pct(guestsComing, guestCount)}%`,
      title: `${guestsComing} coming of ${guestCount} total guests, ${guestsPending} RSVP${guestsPending === 1 ? "" : "s"} pending`,
    };
  }
  if (tableCount > 0) {
    badges.seating = {
      value: `${tableCount} · ${seatCount}`,
      short: String(tableCount),
      title: `${tableCount} table${tableCount === 1 ? "" : "s"} set up, ${seatCount} seat${seatCount === 1 ? "" : "s"} across them (Reception + Rehearsal combined)`,
    };
  }
  if (registryTotalValue > 0) {
    badges.registry = {
      value: `${moneyCompact(registryPurchasedValue, currency)}/${moneyCompact(registryTotalValue, currency)}`,
      short: `${pct(registryPurchasedValue, registryTotalValue)}%`,
      title: `${money(registryPurchasedValue, currency)} purchased of ${money(registryTotalValue, currency)} total registry value`,
    };
  }
  if (taskCount > 0) {
    badges.tasks = {
      value: `${taskCompleteCount}/${taskCount}`,
      title: `${taskCompleteCount} of ${taskCount} checklist task${taskCount === 1 ? "" : "s"} complete`,
    };
  }

  // Wedding gets a plain day-count badge here (for the More hub and tab
  // bar's tiny icon-corner format) — separate from SidebarCountdown, which
  // stays the Sidebar's own richer live hh:mm:ss pill next to the label,
  // not a corner badge.
  const target = weddingMoment(weddingDate, weddingTime);
  if (target !== null) {
    const now = Date.now();
    const past = target <= now;
    const days = Math.floor(Math.abs(target - now) / 86_400_000);
    // "3d" not a bare "3" — same days-suffix convention SidebarCountdown
    // itself uses (sidebar__wcddays), so it reads as a countdown at a
    // glance instead of looking like a mis-placed item count.
    badges.wedding = past
      ? { value: days === 0 ? "Today" : "Married", title: days === 0 ? "Today's the day" : "Married!" }
      : { value: `${days}d`, title: `${days} ${days === 1 ? "day" : "days"} until the wedding` };
  }

  return badges;
}
