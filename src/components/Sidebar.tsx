// Desktop sidebar (shown >=900px) — every destination, grouped under section
// headers (Overview / Budget & Vendors / Guest Management / Planning), same
// "More" hub pattern TrackerA established, ported here now that Phase 1 alone
// already has 10 primary destinations (see nav.tsx).
import { useEffect, useMemo, useState } from "react";
import { navigate, type Route } from "../router";
import { NAV, SETTINGS_ITEM, ROUTE_LABELS } from "../nav";
import { IconWedding, IconCompass, IconPauseCircle, IconPlayCircle, IconChevronDown, IconChevronUp } from "./icons";
import { useSync } from "../stores/useSync";
import { useSettings } from "../stores/useSettings";
import { useDemo, SHOW_DEMO_INDICATORS } from "../lib/demo";
import { useLiveFeed, type FeedItem } from "../stores/useLiveFeed";
import { useVenueOptions } from "../stores/useVenueOptions";
import { useVendors } from "../stores/useVendors";
import { useExpenses } from "../stores/useExpenses";
import { useContributors } from "../stores/useContributors";
import { useAppointments } from "../stores/useAppointments";
import { useAccommodation } from "../stores/useAccommodation";
import { useTransportation } from "../stores/useTransportation";
import { useVendorQuestions } from "../stores/useVendorQuestions";
import { useGuests } from "../stores/useGuests";
import { useRooms } from "../stores/useRooms";
import { useRegistry } from "../stores/useRegistry";
import { useTasks } from "../stores/useTasks";
import { useMenu } from "../stores/useMenu";
import { useMoodboard } from "../stores/useMoodboard";
import { useMusic } from "../stores/useMusic";
import { useSpeeches } from "../stores/useSpeeches";
import { useGiftsReceived } from "../stores/useGiftsReceived";
import { useOccasionProfiles } from "../stores/useOccasionProfiles";
import { useDecor } from "../stores/useDecor";
import { useFlowers } from "../stores/useFlowers";
import { useStationery } from "../stores/useStationery";
import {
  money,
  moneyCompact,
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
import { SidebarCountdown } from "./SidebarCountdown";
import { BloomingFlower } from "./BloomingFlower";
import { openCoachTour } from "../stores/useCoachTour";
import { routeHasTourSteps } from "./CoachTour";
import { APP_VERSION, BUILD_SHA } from "../lib/config";

const STATUS_LABEL: Record<string, string> = {
  synced: "Synced",
  syncing: "Syncing…",
  offline: "Offline",
};

const FEED_WINDOW = 5;
const FEED_INTERVAL_MS = 5000;

function FeedLine({ item }: { item: FeedItem }) {
  return (
    <span className="sidebar__feedline">
      {item.live && <span className="sidebar__feeddot" aria-hidden />}
      <span className="sidebar__feedname" style={{ color: item.color }}>
        {item.name}
      </span>{" "}
      <span className="sidebar__feedmsg">{item.message}</span>
    </span>
  );
}

export function Sidebar({ active }: { active: Route }) {
  const { status, connected, needsReauth, busy, tapToRetry } = useSync();
  const accountEmail = useSettings((s) => s.googleAccountEmail);
  const totalBudget = useSettings((s) => s.totalBudget);
  const currency = useSettings((s) => s.currency);
  const demo = useDemo((s) => s.demo);
  const feedPool = useLiveFeed();
  const venueCount = useVenueOptions((s) => s.items.length);
  const vendorItems = useVendors((s) => s.items);
  const vendorCount = vendorItems.length;
  const moodboardCount = useMoodboard((s) => s.items.length);
  const musicCount = useMusic((s) => s.items.length);
  const speechCount = useSpeeches((s) => s.items.length);
  const giftsReceivedItems = useGiftsReceived((s) => s.items);
  const giftsThankedCount = giftsReceivedItems.filter((g) => g.thankYouSent).length;
  const expenses = useExpenses((s) => s.items);
  // Engagement/Bridal Shower/Bachelor(ette)/Honeymoon each spend from the
  // same real Expense collection (occasion-tagged), already fully counted
  // in totalSpent below — this is just a per-occasion slice of it for the
  // badge, same "spent of budget" shape as the money badges above.
  const occasionProfiles = useOccasionProfiles((s) => s.items);
  const occasionSpent = (occasion: string) =>
    expenses.filter((e) => e.occasion === occasion).reduce((a, e) => a + (e.amount || 0), 0);
  const occasionBudget = (occasion: string) => occasionProfiles.find((p) => p.occasion === occasion)?.budget ?? 0;
  const menuItems = useMenu((s) => s.items);
  const menuFinalCost = totalFinalMenuCost(menuItems);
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
  // Same combined formula as Dashboard/Budget's own totalSpent (see
  // totalVendorPaid's, totalFinalMenuCost's, totalDecorPaid's,
  // totalFlowerPaid's, totalStationeryPaid's, and totalTransportPaid's doc
  // comments) — this badge would silently disagree with both if it only
  // counted the expense log.
  const totalSpent =
    expenses.reduce((a, e) => a + (e.amount || 0), 0) +
    totalVendorPaid(vendorItems) +
    menuFinalCost +
    decorPaid +
    flowerPaid +
    stationeryPaid +
    transportPaid;
  // Both occasions combined, not whichever one happens to be toggled on the
  // Menu screen right now — same reasoning as Seating's own combined badge
  // below (the sidebar has no view into that screen-local toggle).
  const menuAllCost = menuItems.reduce((a, i) => a + (i.amount || 0) * (i.qty || 0), 0);
  const contributorItems = useContributors((s) => s.items);
  // Same totalBudget + pledges relationship as Dashboard/Budget's own
  // totalAvailable (see totalContributed's doc comment) — this badge's
  // denominator would otherwise disagree with both.
  const totalAvailable = totalBudget + totalContributed(contributorItems);
  const appointmentCount = useAppointments((s) => s.items.length);
  const accommodationCount = useAccommodation((s) => s.items.length);
  const transportationCount = transportItems.length;
  const questions = useVendorQuestions((s) => s.items);
  const questionCount = questions.length;
  const answeredCount = questions.filter((q) => q.status === "Answered").length;
  const guests = useGuests((s) => s.items);
  const guestCount = guests.length;
  const guestsComing = guests.filter((g) => g.rsvp === "Yes").length;
  const guestsPending = guests.filter((g) => g.rsvp === "Pending").length;
  const rooms = useRooms((s) => s.items);
  const tableCount = rooms.length;
  const registryItems = useRegistry((s) => s.items);
  const registryTotalValue = registryItems.reduce((sum, i) => sum + (i.price || 0), 0);
  const registryPurchasedValue = registryItems
    .filter((i) => i.status === "Purchased")
    .reduce((sum, i) => sum + (i.price || 0), 0);
  const tasks = useTasks((s) => s.items);
  const taskCount = tasks.length;
  const taskCompleteCount = tasks.filter((t) => t.status === "Complete").length;
  // Reception + Rehearsal combined, not whichever occasion happens to be
  // toggled on Seating right now — the sidebar has no view into that
  // screen-local toggle, and a combined total is honest at a glance either
  // way (see the seating-sidebar-badge tour step, which spells this out).
  const seatCount = rooms.reduce((sum, r) => sum + r.seats, 0);

  const [paused, setPaused] = useState(false);
  // The live panel is docked above the version footer, expanded by default;
  // collapsing it frees the space back up for the nav. Deliberately not
  // persisted — every session starts expanded, per the owner's call.
  const [expanded, setExpanded] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (paused || !expanded || feedPool.length <= FEED_WINDOW) return;
    const id = setInterval(() => setTick((t) => t + 1), FEED_INTERVAL_MS);
    return () => clearInterval(id);
  }, [paused, expanded, feedPool.length]);

  const visibleFeed = useMemo(() => {
    if (feedPool.length === 0) return [];
    const n = Math.min(FEED_WINDOW, feedPool.length);
    return Array.from({ length: n }, (_, i) => feedPool[(tick + i) % feedPool.length]);
  }, [feedPool, tick]);

  const retryable = connected && !needsReauth && status === "offline";
  const clickable = needsReauth || retryable;
  const dot =
    needsReauth || status === "offline" ? "var(--warn)"
    : status === "synced" ? "var(--success)" : "var(--accent)";

  return (
    <aside className="sidebar">
      {/* Faint blooming rose rising from the sidebar's foot — negative
          z-index keeps every nav row/feed/footer painting over it. */}
      <BloomingFlower className="sidebar__bloom" />
      <div className="sidebar__brand">
        <img src="/favicon-96x96.png" alt="" aria-hidden width={26} height={26} className="sidebar__brandimg" />
        <span className="sidebar__brandname">Wedding Planner</span>
        {demo && SHOW_DEMO_INDICATORS && <span className="brand-demo" data-tour="demo-badge">Demo</span>}
      </div>
      {/* .sidebar__mid exists so the Live panel can float OVER the bottom of
          the nav scroll (translucent, frosted) instead of docking below it —
          the tabs stay faintly visible through it, per the owner's ask. */}
      <div className="sidebar__mid">
      <div className="sidebar__scroll">
        {NAV.map((group) => (
          <div key={group.title} className="sidebar__group">
            <div className="sidebar__grouptitle">{group.title}</div>
            {group.items.map(({ route, label, Icon, color }) => (
              <button
                key={route}
                className={`sidebar__item${active === route ? " sidebar__item--on" : ""}`}
                data-tour={`nav-${route}`}
                onClick={() => navigate(route)}
              >
                <span className="sidebar__ico" style={{ background: color }}>
                  <Icon size={16} />
                </span>
                {label}
                {route === "wedding" && <SidebarCountdown />}
                {route === "vendors" && vendorCount > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="vendors-sidebar-badge"
                    title={`${vendorCount} vendor${vendorCount === 1 ? "" : "s"} being tracked`}
                  >
                    {vendorCount}
                  </span>
                )}
                {route === "venues" && venueCount > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="venues-sidebar-badge"
                    title={`${venueCount} venue${venueCount === 1 ? "" : "s"} being compared`}
                  >
                    {venueCount}
                  </span>
                )}
                {route === "moodboard" && moodboardCount > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="moodboard-sidebar-badge"
                    title={`${moodboardCount} inspiration image${moodboardCount === 1 ? "" : "s"}`}
                  >
                    {moodboardCount}
                  </span>
                )}
                {route === "music" && musicCount > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="music-sidebar-badge"
                    title={`${musicCount} song${musicCount === 1 ? "" : "s"} on the playlist`}
                  >
                    {musicCount}
                  </span>
                )}
                {route === "speeches" && speechCount > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="speeches-sidebar-badge"
                    title={`${speechCount} speech${speechCount === 1 ? "" : "es"} or reading${speechCount === 1 ? "" : "s"} lined up`}
                  >
                    {speechCount}
                  </span>
                )}
                {route === "giftsreceived" && giftsReceivedItems.length > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="giftsreceived-sidebar-badge"
                    title={`${giftsThankedCount} of ${giftsReceivedItems.length} thank-you${giftsReceivedItems.length === 1 ? "" : "s"} sent`}
                  >
                    {giftsThankedCount}/{giftsReceivedItems.length}
                  </span>
                )}
                {route === "engagement" && occasionBudget("Engagement") > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="engagement-sidebar-badge"
                    title={`${money(occasionSpent("Engagement"), currency)} spent of ${money(occasionBudget("Engagement"), currency)} budget`}
                  >
                    {moneyCompact(occasionSpent("Engagement"), currency)}/{moneyCompact(occasionBudget("Engagement"), currency)}
                  </span>
                )}
                {route === "bridalshower" && occasionBudget("BridalShower") > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="bridalshower-sidebar-badge"
                    title={`${money(occasionSpent("BridalShower"), currency)} spent of ${money(occasionBudget("BridalShower"), currency)} budget`}
                  >
                    {moneyCompact(occasionSpent("BridalShower"), currency)}/{moneyCompact(occasionBudget("BridalShower"), currency)}
                  </span>
                )}
                {route === "bachelorette" && occasionBudget("Bachelorette") > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="bachelorette-sidebar-badge"
                    title={`${money(occasionSpent("Bachelorette"), currency)} spent of ${money(occasionBudget("Bachelorette"), currency)} budget`}
                  >
                    {moneyCompact(occasionSpent("Bachelorette"), currency)}/{moneyCompact(occasionBudget("Bachelorette"), currency)}
                  </span>
                )}
                {route === "honeymoon" && occasionBudget("Honeymoon") > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="honeymoon-sidebar-badge"
                    title={`${money(occasionSpent("Honeymoon"), currency)} spent of ${money(occasionBudget("Honeymoon"), currency)} budget`}
                  >
                    {moneyCompact(occasionSpent("Honeymoon"), currency)}/{moneyCompact(occasionBudget("Honeymoon"), currency)}
                  </span>
                )}
                {route === "budget" && totalBudget > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="budget-sidebar-badge"
                    title={`${money(totalSpent, currency)} spent of ${money(totalAvailable, currency)} available (includes vendor payments, final menu cost, decor payments, flower payments, stationery payments, transportation payments, and pledged contributions)`}
                  >
                    {moneyCompact(totalSpent, currency)}/{moneyCompact(totalAvailable, currency)}
                  </span>
                )}
                {route === "menu" && menuAllCost > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="menu-sidebar-badge"
                    title={`${money(menuFinalCost, currency)} final menu cost of ${money(menuAllCost, currency)} across every item being considered (both occasions)`}
                  >
                    {moneyCompact(menuFinalCost, currency)}/{moneyCompact(menuAllCost, currency)}
                  </span>
                )}
                {route === "decor" && decorCost > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="decor-sidebar-badge"
                    title={`${money(decorPaid, currency)} paid of ${money(decorCost, currency)} total decor cost`}
                  >
                    {moneyCompact(decorPaid, currency)}/{moneyCompact(decorCost, currency)}
                  </span>
                )}
                {route === "flowers" && flowerCost > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="flowers-sidebar-badge"
                    title={`${money(flowerPaid, currency)} paid of ${money(flowerCost, currency)} total flower cost`}
                  >
                    {moneyCompact(flowerPaid, currency)}/{moneyCompact(flowerCost, currency)}
                  </span>
                )}
                {route === "stationery" && stationeryCost > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="stationery-sidebar-badge"
                    title={`${money(stationeryPaid, currency)} paid of ${money(stationeryCost, currency)} total stationery cost`}
                  >
                    {moneyCompact(stationeryPaid, currency)}/{moneyCompact(stationeryCost, currency)}
                  </span>
                )}
                {route === "appointments" && appointmentCount > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="appointments-sidebar-badge"
                    title={`${appointmentCount} appointment${appointmentCount === 1 ? "" : "s"} scheduled`}
                  >
                    {appointmentCount}
                  </span>
                )}
                {route === "accommodation" && accommodationCount > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="accommodation-sidebar-badge"
                    title={`${accommodationCount} booking${accommodationCount === 1 ? "" : "s"} in the room block`}
                  >
                    {accommodationCount}
                  </span>
                )}
                {route === "transportation" && transportCost > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="transportation-sidebar-badge"
                    title={`${money(transportPaid, currency)} paid of ${money(transportCost, currency)} total transportation cost`}
                  >
                    {moneyCompact(transportPaid, currency)}/{moneyCompact(transportCost, currency)}
                  </span>
                )}
                {route === "transportation" && transportCost === 0 && transportationCount > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="transportation-sidebar-badge"
                    title={`${transportationCount} ride${transportationCount === 1 ? "" : "s"} booked`}
                  >
                    {transportationCount}
                  </span>
                )}
                {route === "vendorquestions" && questionCount > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="vendorquestions-sidebar-badge"
                    title={`${answeredCount} of ${questionCount} question${questionCount === 1 ? "" : "s"} answered`}
                  >
                    {answeredCount}/{questionCount}
                  </span>
                )}
                {route === "guests" && guestCount > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="guests-sidebar-badge"
                    title={`${guestsComing} coming of ${guestCount} total guests, ${guestsPending} RSVP${guestsPending === 1 ? "" : "s"} pending`}
                  >
                    {guestsComing}/{guestCount} ({guestsPending})
                  </span>
                )}
                {route === "seating" && tableCount > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="seating-sidebar-badge"
                    title={`${tableCount} table${tableCount === 1 ? "" : "s"} set up, ${seatCount} seat${seatCount === 1 ? "" : "s"} across them (Reception + Rehearsal combined)`}
                  >
                    {tableCount} · {seatCount}
                  </span>
                )}
                {route === "registry" && registryTotalValue > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="registry-sidebar-badge"
                    title={`${money(registryPurchasedValue, currency)} purchased of ${money(registryTotalValue, currency)} total registry value`}
                  >
                    {moneyCompact(registryPurchasedValue, currency)}/{moneyCompact(registryTotalValue, currency)}
                  </span>
                )}
                {route === "tasks" && taskCount > 0 && (
                  <span
                    className="sidebar__badge"
                    data-tour="tasks-sidebar-badge"
                    title={`${taskCompleteCount} of ${taskCount} checklist task${taskCount === 1 ? "" : "s"} complete`}
                  >
                    {taskCompleteCount}/{taskCount}
                  </span>
                )}
              </button>
            ))}
          </div>
        ))}
        <div className="sidebar__group">
          <button
            className={`sidebar__item${active === "settings" ? " sidebar__item--on" : ""}`}
            data-tour="nav-settings"
            onClick={() => navigate("settings")}
          >
            <span className="sidebar__ico" style={{ background: "var(--surface-2)" }}>
              <SETTINGS_ITEM.Icon size={16} />
            </span>
            Settings
          </button>
          <button
            className="sidebar__item"
            onClick={openCoachTour}
            disabled={!routeHasTourSteps(active)}
            title={routeHasTourSteps(active) ? undefined : "No tour available for this page yet"}
          >
            <span className="sidebar__ico" style={{ background: "var(--surface-2)" }}>
              <IconCompass size={16} />
            </span>
            Coach Tour: {ROUTE_LABELS[active]}
          </button>
          <button
            className={`sidebar__item${active === "privacy" ? " sidebar__item--on" : ""}`}
            onClick={() => navigate("privacy")}
          >
            <span className="sidebar__ico" style={{ background: "var(--surface-2)" }}>
              <IconWedding size={16} />
            </span>
            Privacy
          </button>
        </div>

      </div>
      {visibleFeed.length > 0 && (
        <div className={`sidebar__live${expanded ? " sidebar__live--open" : ""}`} data-tour="sidebar-live">
          <div className="sidebar__feedhead">
            <span>
              {!paused && expanded && <span className="sidebar__feeddot" aria-hidden />}
              Live
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: 2 }}>
              {expanded && (
                <button
                  className="sidebar__feedpause"
                  onClick={() => setPaused((p) => !p)}
                  aria-label={paused ? "Resume live feed" : "Pause live feed"}
                  title={paused ? "Resume live feed" : "Pause live feed"}
                >
                  {paused ? <IconPlayCircle size={15} /> : <IconPauseCircle size={15} />}
                </button>
              )}
              <button
                className="sidebar__feedpause"
                onClick={() => setExpanded((e) => !e)}
                aria-expanded={expanded}
                aria-label={expanded ? "Collapse live feed" : "Expand live feed"}
                title={expanded ? "Collapse live feed" : "Expand live feed"}
              >
                {expanded ? <IconChevronDown size={15} /> : <IconChevronUp size={15} />}
              </button>
            </span>
          </div>
          {expanded &&
            visibleFeed.map((item) =>
              item.onClick ? (
                <button key={item.key} className="sidebar__feedrow" onClick={item.onClick}>
                  <FeedLine item={item} />
                </button>
              ) : (
                <div key={item.key} className="sidebar__feedrow sidebar__feedrow--static">
                  <FeedLine item={item} />
                </div>
              )
            )}
        </div>
      )}
      </div>
      <div className="sidebar__foot">
        {!demo && (clickable ? (
          <button
            className="syncpill"
            disabled={busy}
            onClick={() => tapToRetry()}
            title={
              needsReauth
                ? `Your Google connection lapsed after being idle a while. Tap to sign in again${accountEmail ? ` with ${accountEmail}` : ""}, nothing was lost`
                : "Tap to retry syncing now"
            }
          >
            <span className="syncpill__dot" style={{ background: dot }} />
            {busy ? (needsReauth ? "Reconnecting…" : "Syncing…") : needsReauth ? "Tap to reconnect" : "Offline · tap to retry"}
            {needsReauth && accountEmail && !busy && <span className="syncpill__email">{accountEmail}</span>}
          </button>
        ) : (
          <span
            className="syncpill"
            title={connected && accountEmail ? `Synced to your Google Sheet (${accountEmail})` : undefined}
          >
            <span className="syncpill__dot" style={{ background: dot }} />
            {connected ? STATUS_LABEL[status] : "Saved on device"}
            {connected && accountEmail && <span className="syncpill__email">{accountEmail}</span>}
          </span>
        ))}
        <span className="sidebar__version">
          v{APP_VERSION}
          {BUILD_SHA && ` · ${BUILD_SHA}`}
        </span>
      </div>
    </aside>
  );
}
