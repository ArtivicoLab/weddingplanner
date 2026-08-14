// Home screen — a data-rich overview for a single wedding: a countdown, a
// compact read-only month calendar (task due dates + the wedding day itself),
// several small charts, and two "what's coming up" lists. Charts are hand-
// rolled CSS/JS (no SVG, no chart library) — segmented tracks + percentage
// legends, and labeled progress meters, matching the art-deco (dark) /
// editorial (light) look adopted for this screen specifically (see the
// "Dashboard v2" block in styles/base.css, scoped via `.app--dashboard`).
import { useTasks } from "../../stores/useTasks";
import { useExpenses } from "../../stores/useExpenses";
import { useGuests } from "../../stores/useGuests";
import { useRooms } from "../../stores/useRooms";
import { useVendors } from "../../stores/useVendors";
import { useMenu } from "../../stores/useMenu";
import { useDecor } from "../../stores/useDecor";
import { useFlowers } from "../../stores/useFlowers";
import { useTransportation } from "../../stores/useTransportation";
import { useAppointments } from "../../stores/useAppointments";
import { useCalendarEntries } from "../../stores/useCalendarEntries";
import { useContributors } from "../../stores/useContributors";
import { useOccasionProfiles } from "../../stores/useOccasionProfiles";
import { useStationery } from "../../stores/useStationery";
import { useVenueOptions } from "../../stores/useVenueOptions";
import { useMoodboard } from "../../stores/useMoodboard";
import { useSettings } from "../../stores/useSettings";
import { OCCASION_LABEL, TASK_STATUSES, VENDOR_STATUSES } from "../../lib/types";
import { CountUp } from "../../components/CountUp";
import { WeddingCountdown } from "../../components/WeddingCountdown";
import { SoundtrackCredits } from "../../components/SoundtrackCredits";
import {
  addDaysISO,
  todayISO,
  monthGridISO,
  monthTitle,
  weekdayShort,
  dayNum,
  inSameMonth,
  isTodayISO,
  dueLabel,
  daysBetween,
  fromISO,
  format,
  isValidISO,
} from "../../lib/dates";
import {
  categoryColor,
  money,
  pct,
  totalVendorPaid,
  totalContributed,
  totalFinalMenuCost,
  totalDecorPaid,
  totalFlowerPaid,
  totalStationeryPaid,
  totalTransportPaid,
  venueOptionTotal,
  PRIORITY_COLOR,
  TASK_STATUS_LABEL,
  TASK_STATUS_COLOR,
  VENDOR_STATUS_LABEL,
  VENDOR_STATUS_COLOR,
  RSVP_LABEL,
  RSVP_COLOR,
} from "../../lib/ui";
import { navigate, type Route } from "../../router";
import {
  IconBell,
  IconCopy,
  IconDollar,
  IconGuests,
  IconMoodboard,
  IconVenue,
  IconWedding,
  IconEngagement,
  IconBridalShower,
  IconBachelorette,
  IconHoneymoon,
} from "../../components/icons";
import { useToast } from "../../stores/useToast";

function StatTile({
  label,
  value,
  fmt,
  accent,
  highlight,
}: {
  label: string;
  value: number;
  fmt?: (n: number) => string;
  accent?: boolean;
  highlight?: boolean;
}) {
  const cls = ["stat", accent && "stat--accent", highlight && "stat--highlight"].filter(Boolean).join(" ");
  return (
    <div className={cls}>
      <div className="k">{label}</div>
      <div className="v">
        <CountUp value={value} format={fmt} />
      </div>
    </div>
  );
}

// A thin labeled progress meter — the right form for "n of m done" facts
// (invitations sent, guests seated): part-to-whole progress reads better as a
// linear meter than as yet another donut.
function ProgressRow({ label, done, total, onClick }: { label: string; done: number; total: number; onClick: () => void }) {
  const p = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
  return (
    <button className="list__row" onClick={onClick} aria-label={`${label}: ${done} of ${total}`}>
      <span className="list__body" style={{ gap: 6 }}>
        <span className="spread">
          <span className="list__title">{label}</span>
          <span className="muted fs-13" style={{ fontWeight: 700 }}>
            {done}/{total}
          </span>
        </span>
        <span
          aria-hidden
          style={{ display: "block", height: 4, borderRadius: 999, background: "var(--surface-2)", overflow: "hidden" }}
        >
          <span
            style={{
              display: "block",
              height: "100%",
              width: `${p}%`,
              borderRadius: 999,
              background: "linear-gradient(90deg, var(--accent), var(--accent-2))",
            }}
          />
        </span>
      </span>
    </button>
  );
}

// A labeled meter for a status breakdown (checklist status, vendor booking
// progress): label + share of total on one line, a flat single-color bar
// below. Non-interactive — these are summaries, not filtered links.
function MeterRow({ label, percent, color }: { label: string; percent: number; color: string }) {
  return (
    <div>
      <div className="dashv2-meter__head">
        <span className="row-label-12 muted">{label}</span>
        <span className="dashv2-meter__pct row-label-12">{percent}%</span>
      </div>
      <div className="pbar" role="img" aria-label={`${label}: ${percent}%`}>
        <div className="pbar__fill" style={{ width: `${percent}%`, background: color }} />
      </div>
    </div>
  );
}

// The one flat row shape shared by Needs Attention / Coming Up / Vendors
// Needing Follow-up: a label with an inline muted explanation, a right-
// aligned value, a hairline below. `tag` renders the value as a small
// tracked uppercase status word instead of a plain serif figure.
function DashRow({
  title,
  sub,
  value,
  valueColor,
  tag,
  onClick,
  noBorder,
}: {
  title: string;
  sub: string;
  value: string;
  valueColor?: string;
  tag?: boolean;
  onClick: () => void;
  noBorder?: boolean;
}) {
  return (
    <button className={`dashv2-row${noBorder ? " dashv2-row--noborder" : ""}`} onClick={onClick}>
      <span className="dashv2-row__label">
        {title} <span className="dashv2-row__sub">· {sub}</span>
      </span>
      <span
        className={`dashv2-row__value${tag ? " dashv2-row__value--tag" : ""}`}
        style={valueColor ? { color: valueColor } : undefined}
      >
        {value}
      </span>
    </button>
  );
}

interface AttentionRowData {
  key: string;
  hot?: boolean;
  title: string;
  sub: string;
  value: string;
  onClick: () => void;
}

export function DashboardScreen() {
  const { items: tasks } = useTasks();
  const { items: expenses } = useExpenses();
  const { items: guests } = useGuests();
  const { items: rooms } = useRooms();
  const { items: vendors } = useVendors();
  const { items: menuItems } = useMenu();
  const { items: decorItems } = useDecor();
  const { items: flowerItems } = useFlowers();
  const { items: appointments } = useAppointments();
  const { items: calendarEntries } = useCalendarEntries();
  const { items: contributors } = useContributors();
  const { items: occasionProfiles } = useOccasionProfiles();
  const { items: stationeryItems } = useStationery();
  const { items: transportBookings } = useTransportation();
  const { items: venueOptions } = useVenueOptions();
  const { items: moodboardImages } = useMoodboard();
  const { currency, weekStart, partner1Name, partner2Name, weddingDate, weddingTime, proposalDate, venueName, totalBudget } = useSettings();
  const { show: showToast } = useToast();

  const today = todayISO();
  const hasWeddingDate = !!weddingDate && isValidISO(weddingDate);
  const daysUntil = hasWeddingDate ? daysBetween(today, weddingDate) : null;
  const countdownValue = daysUntil === null ? 0 : Math.max(0, daysUntil);
  const countdownLabel = daysUntil === null ? "Set your date" : daysUntil >= 0 ? "Days to go" : "Days since";

  const activeTasks = tasks.filter((t) => t.status !== "Cancelled");
  const completeTasks = activeTasks.filter((t) => t.status === "Complete");
  const checklistPct = activeTasks.length ? pct(completeTasks.length, activeTasks.length) : 0;

  // Includes vendor payments, the final menu cost, and decor/flower/
  // stationery amounts paid, not just the expense log — see
  // totalVendorPaid's, totalFinalMenuCost's, totalDecorPaid's,
  // totalFlowerPaid's, and totalStationeryPaid's own doc comments for why
  // each has to land somewhere in this total (they previously showed up
  // nowhere: not here, and vendor payments were excluded from vendorOwed
  // below by construction).
  const totalSpent =
    expenses.reduce((a, x) => a + (x.amount || 0), 0) +
    totalVendorPaid(vendors) +
    totalFinalMenuCost(menuItems) +
    totalDecorPaid(decorItems) +
    totalFlowerPaid(flowerItems) +
    totalStationeryPaid(stationeryItems) +
    totalTransportPaid(transportBookings);
  // Contributors' pledges are a real addition to totalBudget, same
  // relationship as the Budget screen's own totalAvailable — see
  // totalContributed's doc comment. Computed early so it's available to
  // both the "over budget" attention row and the budget-health bar below.
  const pledged = totalContributed(contributors);
  const totalAvailable = totalBudget + pledged;
  const remaining = totalAvailable - totalSpent;

  const rsvpYes = guests.filter((g) => g.rsvp === "Yes").length;

  const coupleLabel = partner1Name || partner2Name ? `${partner1Name || "Partner 1"} & ${partner2Name || "Partner 2"}` : "";

  // ---- month calendar: dots for task due dates + appointments + a distinct
  // wedding-day marker. Same APPOINTMENT_DOT_COLOR value as the full
  // Calendar screen's own (unexported) constant — not worth sharing a
  // module for one color string used in two places. ----
  const APPOINTMENT_DOT_COLOR = "var(--accent-2)";
  // Same value as the full Calendar screen's own TRANSPORT_DOT_COLOR
  // constant (Transportation's own sidebar icon color) — kept as a separate
  // local constant for the same "not worth sharing a module for one color
  // string" reasoning as APPOINTMENT_DOT_COLOR above.
  const TRANSPORT_DOT_COLOR = "var(--cat-slate)";
  const grid = monthGridISO(today, weekStart);
  const weekdayHeaders = grid.slice(0, 7).map(weekdayShort);
  const tasksByDueDate = new Map<string, typeof tasks>();
  for (const t of tasks) {
    if (!t.dueDate || t.status === "Cancelled") continue;
    if (!tasksByDueDate.has(t.dueDate)) tasksByDueDate.set(t.dueDate, []);
    tasksByDueDate.get(t.dueDate)!.push(t);
  }
  const appointmentsByDate = new Map<string, typeof appointments>();
  for (const a of appointments) {
    if (!a.date) continue;
    if (!appointmentsByDate.has(a.date)) appointmentsByDate.set(a.date, []);
    appointmentsByDate.get(a.date)!.push(a);
  }
  const transportByDueDate = new Map<string, typeof transportBookings>();
  for (const t of transportBookings) {
    if (!t.pickupDate) continue;
    if (!transportByDueDate.has(t.pickupDate)) transportByDueDate.set(t.pickupDate, []);
    transportByDueDate.get(t.pickupDate)!.push(t);
  }

  // ---- charts ----
  // Expense-only, same as it's always been — NOT the same money picture as
  // totalSpent (which also folds in vendor/menu/decor/flower/stationery/
  // transport payments that have no category of their own to slice by).
  // Percentages below MUST be computed against this chart's own total
  // (categorySpendTotal), not totalSpent, or they'd silently fail to add up
  // to 100% the moment any of that other money exists — confirmed live as
  // a real bug this session.
  const spendByCategory = (() => {
    const m = new Map<string, number>();
    for (const ex of expenses) {
      const key = ex.category || "Uncategorized";
      m.set(key, (m.get(key) ?? 0) + (ex.amount || 0));
    }
    return Array.from(m, ([label, value]) => ({ label, value, color: categoryColor(label) }));
  })();
  const categorySpendTotal = spendByCategory.reduce((a, s) => a + s.value, 0);

  const taskStatusData = TASK_STATUSES.map((s) => ({
    label: TASK_STATUS_LABEL[s],
    value: tasks.filter((t) => t.status === s).length,
    color: TASK_STATUS_COLOR[s],
  }));

  const vendorStatusData = VENDOR_STATUSES.map((s) => ({
    label: VENDOR_STATUS_LABEL[s],
    value: vendors.filter((v) => v.status === s).length,
    color: VENDOR_STATUS_COLOR[s],
  }));

  const rsvpData = (["Yes", "Pending", "No"] as const).map((r) => ({
    label: RSVP_LABEL[r],
    value: guests.filter((g) => g.rsvp === r).length,
    color: RSVP_COLOR[r],
  }));

  // ---- venue comparison: winner first, then cheapest — the screen's own order ----
  const venueRows = [...venueOptions]
    .sort((a, b) => (b.isWinner ? 1 : 0) - (a.isWinner ? 1 : 0) || venueOptionTotal(a) - venueOptionTotal(b))
    .slice(0, 4);
  const winnerVenue = venueOptions.find((v) => v.isWinner);

  // ---- moodboard: same sortOrder the Moodboard screen itself uses, first 4 only ----
  const moodboardPreview = [...moodboardImages]
    .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt))
    .slice(0, 4);

  // ---- pre/post-wedding events: always all 4, regardless of date — unlike
  // "Coming up" above (a 30-day window), Engagement/Bridal Shower/
  // Bachelorette typically happen well BEFORE the wedding and would age out
  // of that list entirely once they're in the past, and Honeymoon is
  // usually well outside 30 days out too. This is the couple's permanent
  // at-a-glance summary of all four, done or not. ----
  const PRE_POST_EVENTS: {
    occasion: "Engagement" | "BridalShower" | "Bachelorette" | "Honeymoon";
    label: string;
    route: Route;
    Icon: typeof IconEngagement;
    color: string;
  }[] = [
    { occasion: "Engagement", label: "Engagement", route: "engagement", Icon: IconEngagement, color: "var(--cat-rose)" },
    { occasion: "BridalShower", label: "Bridal Shower", route: "bridalshower", Icon: IconBridalShower, color: "var(--cat-lilac)" },
    { occasion: "Bachelorette", label: "Bachelor(ette)", route: "bachelorette", Icon: IconBachelorette, color: "var(--cat-marigold)" },
    { occasion: "Honeymoon", label: "Honeymoon", route: "honeymoon", Icon: IconHoneymoon, color: "var(--cat-sky)" },
  ];
  const preWeddingEvents = PRE_POST_EVENTS.map((e) => {
    const profile = occasionProfiles.find((p) => p.occasion === e.occasion) ?? null;
    const spent = expenses.filter((x) => x.occasion === e.occasion).reduce((a, x) => a + (x.amount || 0), 0);
    return { ...e, profile, spent };
  });

  async function copyVenueAddress() {
    if (!winnerVenue) return;
    const text = [winnerVenue.name, winnerVenue.address].filter(Boolean).join(", ");
    try {
      await navigator.clipboard.writeText(text);
      showToast({ message: "Copied to clipboard" });
    } catch {
      // clipboard permission denied/unavailable (some embedded webviews) —
      // fail visibly instead of silently doing nothing.
      showToast({ message: "Couldn't copy. Your browser blocked clipboard access." });
    }
  }

  const vendorsToFollowUp = vendors
    .filter((v) => v.status === "Researching" || v.status === "Contacted")
    .slice(0, 5);

  // ---- needs attention: everything currently off-track, each row actionable ----
  const overdueTasks = tasks.filter(
    (t) => t.dueDate && t.dueDate < today && t.status !== "Complete" && t.status !== "Cancelled"
  ).length;
  const pendingRsvps = guests.filter((g) => g.rsvp === "Pending").length;
  const unsentInvitations = guests.filter((g) => !g.invitationSent).length;
  // A real contradiction, not just an outstanding to-do like unsentInvitations
  // above — an RSVP of Yes with no invitation ever logged as sent. Surfaced
  // as its own hot row so it doesn't get lost inside the general count.
  const attendingNotInvited = guests.filter((g) => g.rsvp === "Yes" && !g.invitationSent).length;
  const unseatedYes = guests.filter((g) => g.rsvp === "Yes" && !g.receptionRoomId).length;
  // Only surfaced once the reception chart is nearly done (>=90% of every
  // table's seats filled) — below that, empty seats are still normal, mid-
  // planning noise, not something to nag about. Above it, the couple is
  // trying to close out the chart and the last few open seats are exactly
  // what they'd want flagged.
  const receptionCapacity = rooms.filter((r) => r.occasion === "Reception").reduce((a, r) => a + r.seats, 0);
  const receptionSeatedForFill = guests.filter((g) => g.receptionRoomId).length;
  const receptionFillPct = receptionCapacity > 0 ? receptionSeatedForFill / receptionCapacity : 0;
  const openReceptionSeats = Math.max(0, receptionCapacity - receptionSeatedForFill);
  const bookedVendors = vendors.filter((v) => v.status === "Booked" || v.status === "Confirmed");
  const vendorOwed = bookedVendors.reduce((a, v) => a + Math.max(0, (v.cost || 0) - (v.totalPaid || 0)), 0);
  const vendorsWithBalance = bookedVendors.filter((v) => (v.cost || 0) - (v.totalPaid || 0) > 0).length;
  const overdueStationery = stationeryItems.filter(
    (s) =>
      s.dueDate &&
      s.dueDate < today &&
      !(s.designStatus === "Completed" && (s.printStatus === "Printed" || s.printStatus === "NotNeeded"))
  ).length;
  // Measured against totalAvailable (budget + pledges), not the raw
  // totalBudget, so a couple covering an overage with pledged contributions
  // doesn't get an alarming "over budget" flag that pledges already resolve.
  const overBudget = totalAvailable > 0 && totalSpent > totalAvailable;

  // Financial/deadline-severity rows (`hot`) get the accent value color;
  // plain pending-count rows stay neutral — matches both mockups exactly.
  const attentionRows: AttentionRowData[] = [
    overBudget && {
      key: "budget",
      hot: true,
      title: "Over budget",
      sub:
        pledged > 0
          ? `Spent ${money(totalSpent, currency)} of ${money(totalAvailable, currency)} available (budget + pledges)`
          : `Spent ${money(totalSpent, currency)} of a ${money(totalBudget, currency)} budget`,
      value: money(totalSpent - totalAvailable, currency),
      onClick: () => navigate("budget"),
    },
    overdueTasks > 0 && {
      key: "tasks",
      hot: true,
      title: "Overdue tasks",
      sub: "Past their due date and not complete",
      value: String(overdueTasks),
      onClick: () => navigate("tasks"),
    },
    pendingRsvps > 0 && {
      key: "rsvp",
      title: "RSVPs still pending",
      sub: "No answer from these guests yet",
      value: String(pendingRsvps),
      onClick: () => navigate("guests"),
    },
    overdueStationery > 0 && {
      key: "stationery",
      title: "Stationery behind schedule",
      sub: "Past due and not finished",
      value: String(overdueStationery),
      onClick: () => navigate("stationery"),
    },
    unsentInvitations > 0 && {
      key: "invites",
      title: "Invitations not sent",
      sub: "Guests who haven't gotten an invite",
      value: String(unsentInvitations),
      onClick: () => navigate("guests"),
    },
    attendingNotInvited > 0 && {
      key: "attendingnotinvited",
      hot: true,
      title: "Attending, but not marked invited",
      sub: "RSVP is yes with no invitation logged as sent",
      value: String(attendingNotInvited),
      onClick: () => navigate("guests"),
    },
    vendorsWithBalance > 0 && {
      key: "vendorbal",
      hot: true,
      title: "Vendor balances to pay",
      sub: `${vendorsWithBalance} booked vendor${vendorsWithBalance === 1 ? "" : "s"} still owed`,
      value: money(vendorOwed, currency),
      onClick: () => navigate("vendors"),
    },
    unseatedYes > 0 && {
      key: "unseated",
      title: "Confirmed guests without a seat",
      sub: "Said yes but not on the reception chart",
      value: String(unseatedYes),
      onClick: () => navigate("seating"),
    },
    receptionFillPct >= 0.9 && openReceptionSeats > 0 && {
      key: "openseats",
      title: "Seats still open",
      sub: `Reception is ${Math.round(receptionFillPct * 100)}% seated, almost there`,
      value: String(openReceptionSeats),
      onClick: () => navigate("seating"),
    },
  ].filter((r): r is AttentionRowData => r !== false);

  // ---- budget health: where the money stands, not just what's left ----
  // spentShare/owedShare/leftShare are measured against totalAvailable
  // (budget + pledges, computed above) so "unallocated" correctly grows
  // when a contribution comes in instead of silently ignoring it.
  const spentShare = totalAvailable > 0 ? Math.min(totalSpent, totalAvailable) : totalSpent;
  const owedShare = totalAvailable > 0 ? Math.min(vendorOwed, Math.max(0, totalAvailable - spentShare)) : vendorOwed;
  const leftShare = Math.max(0, totalAvailable - spentShare - owedShare);

  // ---- guest progress meters ----
  const saveTheDatesSent = guests.filter((g) => g.saveTheDateSent).length;
  const invitationsSent = guests.filter((g) => g.invitationSent).length;
  const responded = guests.filter((g) => g.rsvp !== "Pending").length;
  const seatedReception = guests.filter((g) => g.receptionRoomId).length;

  // ---- coming up: one merged 30-day agenda across everything with a date ----
  const horizon = addDaysISO(today, 30);
  interface AgendaItem {
    key: string;
    date: string;
    title: string;
    sub: string;
    route: Route;
    query?: Record<string, string>;
  }
  const inWindow = (d: string) => !!d && d >= today && d <= horizon;
  const OCCASION_ROUTE: Record<string, Route> = {
    Engagement: "engagement",
    BridalShower: "bridalshower",
    Bachelorette: "bachelorette",
    Honeymoon: "honeymoon",
  };
  const agenda: AgendaItem[] = [
    ...(hasWeddingDate && inWindow(weddingDate)
      ? [{ key: "wedding", date: weddingDate, title: "The wedding day", sub: coupleLabel || "The big day", route: "wedding" as Route }]
      : []),
    ...tasks
      .filter((t) => inWindow(t.dueDate) && t.status !== "Complete" && t.status !== "Cancelled")
      .map((t) => ({
        key: `task-${t.id}`,
        date: t.dueDate,
        title: t.task || "Untitled task",
        sub: `Task · ${TASK_STATUS_LABEL[t.status]}`,
        route: "tasks" as Route,
        query: { id: t.id },
      })),
    ...appointments
      .filter((a) => inWindow(a.date))
      .map((a) => ({
        key: `appt-${a.id}`,
        date: a.date,
        title: a.title || "Appointment",
        sub: `Appointment${a.location ? ` · ${a.location}` : ""}`,
        route: "appointments" as Route,
      })),
    ...calendarEntries
      .filter((c) => inWindow(c.dueDate) && !c.done)
      .map((c) => ({
        key: `entry-${c.id}`,
        date: c.dueDate,
        title: c.title || "Reminder",
        sub: "Reminder",
        route: "calendar" as Route,
        query: { date: c.dueDate },
      })),
    ...stationeryItems
      .filter(
        (s) =>
          inWindow(s.dueDate) &&
          !(s.designStatus === "Completed" && (s.printStatus === "Printed" || s.printStatus === "NotNeeded"))
      )
      .map((s) => ({
        key: `stat-${s.id}`,
        date: s.dueDate,
        title: s.itemName || "Stationery",
        sub: "Stationery due",
        route: "stationery" as Route,
      })),
    ...occasionProfiles
      .filter((o) => inWindow(o.date))
      .map((o) => ({
        key: `occ-${o.id}`,
        date: o.date,
        title: OCCASION_LABEL[o.occasion],
        sub: o.venue ? `Event · ${o.venue}` : "Event",
        route: OCCASION_ROUTE[o.occasion] ?? ("dashboard" as Route),
      })),
    ...transportBookings
      .filter((t) => inWindow(t.pickupDate))
      .map((t) => ({
        key: `transport-${t.id}`,
        date: t.pickupDate,
        title: t.transportFor || "Transportation booking",
        sub: t.pickupLocation ? `Pickup · ${t.pickupLocation}` : "Pickup",
        route: "transportation" as Route,
      })),
  ]
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
    .slice(0, 5);

  return (
    <>
      <img className="dashv2-header__banner" src="/decor/deco-scene-ballroom.webp" alt="" aria-hidden />
      <div className="dashv2-header" />

      {/* With a date set, Days-to-go gets the full hero countdown as its own
          band and the remaining three tiles join it as a second divided
          strip INSIDE the same card (reusing .hero .stat-row's existing
          plain-strip reset) instead of their own separately boxed row right
          below — two individually-bordered cards touching with no content
          between them read as redundant nesting. Without a date, there's no
          hero card to fold into, so all four stay the original boxed grid. */}
      {hasWeddingDate && (
        <div className="hero dashv2-cdband">
          <div className="hero-body">
            <WeddingCountdown
              weddingDate={weddingDate}
              weddingTime={weddingTime}
              proposalDate={proposalDate}
              partner1Name={partner1Name}
              partner2Name={partner2Name}
              venueName={venueName}
            />
            <div className="stat-row" data-tour="dash-stats">
              <StatTile label="Checklist done" value={checklistPct} fmt={(n) => `${n}%`} />
              <StatTile label="Total spent" value={totalSpent} fmt={(n) => money(n, currency)} />
              <StatTile label="Guests confirmed" value={rsvpYes} fmt={(n) => `${n}/${guests.length}`} highlight />
            </div>
            <SoundtrackCredits />
          </div>
        </div>
      )}
      {!hasWeddingDate && (
        <div className="dashv2-stats" data-tour="dash-stats">
          <StatTile label={countdownLabel} value={countdownValue} accent />
          <StatTile label="Checklist done" value={checklistPct} fmt={(n) => `${n}%`} />
          <StatTile label="Total spent" value={totalSpent} fmt={(n) => money(n, currency)} />
          <StatTile label="Guests confirmed" value={rsvpYes} fmt={(n) => `${n}/${guests.length}`} highlight />
        </div>
      )}

      <div className="dashv2-body">
        <div className="card" data-tour="dash-attention">
          <div className="section-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className={attentionRows.length > 0 ? "dashv2-bell--active" : undefined}>
              <IconBell size={15} />
            </span>
            Needs attention
          </div>
          {attentionRows.length === 0 ? (
            <div className="muted fs-13">All clear — nothing is off-track right now.</div>
          ) : (
            <div className="dashv2-attn">
              {attentionRows.map((r, i) => (
                <DashRow
                  key={r.key}
                  title={r.title}
                  sub={r.sub}
                  value={r.value}
                  valueColor={r.hot ? "var(--warn)" : undefined}
                  onClick={r.onClick}
                  noBorder={i >= attentionRows.length - (attentionRows.length % 2 === 0 ? 2 : 1)}
                />
              ))}
            </div>
          )}
        </div>

        <div className="dashv2-calband" data-tour="dash-calendar">
          <div className="spread mb-1 dashv2-calband__head">
            <div className="section-title" style={{ marginBottom: 0 }}>
              {monthTitle(today)}
            </div>
            <button className="dashv2-link" onClick={() => navigate("calendar")}>
              View calendar
            </button>
          </div>
          <div className="dashv2-cal">
            <div className="dashv2-cal__head">
              {weekdayHeaders.map((wd, i) => (
                <div key={`wd-${i}`} className="dashv2-cal__hd">
                  {wd}
                </div>
              ))}
            </div>
            <div className="dashv2-cal__grid">
              {grid.map((iso) => {
                const inMonth = inSameMonth(iso, today);
                const isToday = isTodayISO(iso, today);
                const isWeddingDay = hasWeddingDate && iso === weddingDate;
                const dayTasks = tasksByDueDate.get(iso) ?? [];
                const dayAppts = appointmentsByDate.get(iso) ?? [];
                const dayTransport = transportByDueDate.get(iso) ?? [];
                // Tasks first, then appointments, then transportation
                // pickups — same ordering convention as the full Calendar
                // screen's own merged day list.
                const dayEvents = [
                  ...dayTasks.map((t) => ({ color: PRIORITY_COLOR[t.priority], text: t.task || "Untitled task" })),
                  ...dayAppts.map((a) => ({ color: APPOINTMENT_DOT_COLOR, text: a.title || "Appointment" })),
                  ...dayTransport.map((t) => ({ color: TRANSPORT_DOT_COLOR, text: t.transportFor || "Transportation" })),
                ];
                const extra = dayEvents.length - 1;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => navigate("calendar", { date: iso })}
                    aria-label={`${format(fromISO(iso), "MMMM d")}${
                      isWeddingDay ? ", wedding day" : dayEvents.length ? `, ${dayEvents.length} item${dayEvents.length === 1 ? "" : "s"}` : ""
                    }`}
                    className={`dashv2-cal__day${isToday || isWeddingDay ? " dashv2-cal__day--today" : ""}${!inMonth ? " dashv2-cal__day--out" : ""}`}
                  >
                    <span className="dashv2-cal__d">{dayNum(iso)}</span>
                    {isWeddingDay ? (
                      <span className="dashv2-cal__evt">
                        <IconWedding size={12} aria-hidden />
                        Wedding day
                      </span>
                    ) : (
                      dayEvents.length > 0 && (
                        <span className="dashv2-cal__evt">
                          <span
                            className="dashv2-cal__evtdot"
                            aria-hidden
                            style={{ background: dayEvents[0].color }}
                          />
                          <span className="dashv2-cal__evttext">{dayEvents[0].text}</span>
                          {extra > 0 && <span className="dashv2-cal__evtmore">+{extra}</span>}
                        </span>
                      )
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="dashv2-row2">
          <div className="card">
            <div data-tour="dash-budget-health">
              <div className="section-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <IconDollar size={15} />
                Budget health
              </div>
              {totalBudget <= 0 ? (
                <div className="muted fs-13">
                  No total budget set yet.{" "}
                  <button className="dashv2-link" onClick={() => navigate("wedding")}>
                    Set it up
                  </button>
                </div>
              ) : (
                <>
                  <div
                    className="chart-statusbar__track"
                    role="img"
                    aria-label={`Spent ${money(spentShare, currency)}, owed to vendors ${money(owedShare, currency)}, unallocated ${money(leftShare, currency)}`}
                  >
                    {spentShare > 0 && <div title={`Spent: ${money(spentShare, currency)}`} style={{ flex: spentShare, background: "var(--accent)" }} />}
                    {owedShare > 0 && <div title={`Owed to vendors: ${money(owedShare, currency)}`} style={{ flex: owedShare, background: "var(--accent-2)" }} />}
                    {leftShare > 0 && <div title={`Unallocated: ${money(leftShare, currency)}`} style={{ flex: leftShare, background: "var(--surface-2)" }} />}
                  </div>
                  <div className="list" style={{ marginTop: 10 }}>
                    {[
                      { label: "Total budget", value: totalBudget, dot: "" },
                      pledged > 0 && { label: "Pledged by contributors", value: pledged, dot: "" },
                      pledged > 0 && { label: "Available to spend", value: totalAvailable, dot: "" },
                      { label: "Spent so far", value: totalSpent, dot: "var(--accent)" },
                      { label: "Owed to booked vendors", value: vendorOwed, dot: "var(--accent-2)" },
                    ]
                      .filter((r): r is { label: string; value: number; dot: string } => r !== false)
                      .map((r) => (
                        <button key={r.label} className="list__row" onClick={() => navigate("budget")}>
                          {r.dot ? <span className="dotchip__dot" style={{ background: r.dot }} /> : <span style={{ width: 9 }} />}
                          <span className="list__body">
                            <span className="list__title">{r.label}</span>
                          </span>
                          <span className="muted fs-13" style={{ fontWeight: 800 }}>
                            {money(r.value, currency)}
                          </span>
                        </button>
                      ))}
                    {/* Same Remaining = totalAvailable - totalSpent formula as the
                        Budget page's own stat tile, so this bottom line reads
                        identically on both screens instead of drifting. */}
                    <button className="list__row" onClick={() => navigate("budget")}>
                      <span style={{ width: 9 }} />
                      <span className="list__body">
                        <span className="list__title" style={{ fontWeight: 700 }}>Remaining</span>
                      </span>
                      <span className="fs-13" style={{ fontWeight: 800, color: remaining < 0 ? "var(--alert)" : "var(--ink)" }}>
                        {money(remaining, currency)}
                      </span>
                    </button>
                  </div>
                  {overBudget && (
                    <div className="fs-13" style={{ color: "var(--warn)", fontWeight: 700, marginTop: 6 }}>
                      {money(totalSpent - totalAvailable, currency)} over budget
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="dashv2-subhead" data-tour="dash-guest-progress">
              <div className="section-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <IconGuests size={15} />
                Guest list progress
              </div>
              {guests.length === 0 ? (
                <div className="muted fs-13">No guests yet.</div>
              ) : (
                <div className="list">
                  <ProgressRow label="Save-the-dates sent" done={saveTheDatesSent} total={guests.length} onClick={() => navigate("guests")} />
                  <ProgressRow label="Invitations sent" done={invitationsSent} total={guests.length} onClick={() => navigate("guests")} />
                  <ProgressRow label="RSVPs answered" done={responded} total={guests.length} onClick={() => navigate("guests")} />
                  <ProgressRow label="Seated for the reception" done={seatedReception} total={guests.length} onClick={() => navigate("seating")} />
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="section-title">Spending by category</div>
            {spendByCategory.length === 0 ? (
              <div className="muted fs-13">No expenses logged yet.</div>
            ) : (
              <>
                <div
                  className="chart-statusbar__track"
                  role="img"
                  aria-label={spendByCategory.map((s) => `${s.label} ${pct(s.value, categorySpendTotal)}%`).join(", ")}
                >
                  {spendByCategory.map((s) => (
                    <div key={s.label} title={`${s.label}: ${money(s.value, currency)}`} style={{ flex: s.value, background: s.color }} />
                  ))}
                </div>
                <div className="dashv2-legend" style={{ marginTop: 10 }}>
                  {spendByCategory.map((s) => (
                    <div key={s.label} className="dashv2-legend__row">
                      <span className="dashv2-legend__label">
                        <span className="dashv2-legend__dot" style={{ background: s.color }} />
                        {s.label}
                      </span>
                      <span className="dashv2-legend__value">{pct(s.value, categorySpendTotal)}%</span>
                    </div>
                  ))}
                </div>
              </>
            )}

            <div className="dashv2-subhead" data-tour="dash-venues">
              <div className="section-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <IconVenue size={15} />
                Venue comparison
              </div>
              {winnerVenue && (
                <div className="dashv2-venuewinner">
                  <div className="dashv2-venuewinner__body">
                    <span className="dashv2-venuewinner__name">{winnerVenue.name || "Your venue"}</span>
                    <span className="dashv2-venuewinner__address">{winnerVenue.address || "No address yet"}</span>
                  </div>
                  {winnerVenue.address && (
                    <button className="btn btn--ghost btn--auto" onClick={() => void copyVenueAddress()}>
                      <IconCopy size={14} /> Copy
                    </button>
                  )}
                </div>
              )}
              {venueRows.length === 0 ? (
                <div className="muted fs-13">
                  No venues compared yet.{" "}
                  <button className="dashv2-link" onClick={() => navigate("venues")}>
                    Start comparing
                  </button>
                </div>
              ) : (
                <div>
                  {venueRows.map((v, i) => (
                    <DashRow
                      key={v.id}
                      title={v.name || "Untitled venue"}
                      sub={v.isWinner ? "Your venue" : `${v.capacity || 0} guests · ${v.indoorOutdoor}`}
                      value={money(venueOptionTotal(v), currency)}
                      valueColor={v.isWinner ? "var(--accent-text)" : undefined}
                      onClick={() => navigate("venues")}
                      noBorder={i === venueRows.length - 1}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="dashv2-row3">
          <div className="card">
            <div className="section-title">Checklist status</div>
            {tasks.length === 0 ? (
              <div className="muted fs-13">No tasks yet.</div>
            ) : (
              <div className="dashv2-meterlist">
                {taskStatusData.map((d) => (
                  <MeterRow key={d.label} label={d.label} percent={pct(d.value, tasks.length)} color={d.color} />
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <div className="section-title">RSVPs</div>
            {guests.length === 0 ? (
              <div className="muted fs-13">No guests yet.</div>
            ) : (
              <>
                <div className="dashv2-bignum">{rsvpYes}</div>
                <div
                  className="chart-statusbar__track"
                  style={{ height: 8 }}
                  role="img"
                  aria-label={rsvpData.map((s) => `${s.label} ${pct(s.value, guests.length)}%`).join(", ")}
                >
                  {rsvpData.map((s) => (
                    <div key={s.label} title={`${s.label}: ${s.value}`} style={{ flex: s.value, background: s.color }} />
                  ))}
                </div>
                <div className="dashv2-legend dashv2-legend--single" style={{ marginTop: 10 }}>
                  {rsvpData.map((s) => (
                    <div key={s.label} className="dashv2-legend__row">
                      <span className="dashv2-legend__label">
                        <span className="dashv2-legend__dot" style={{ background: s.color }} />
                        {s.label}
                      </span>
                      <span className="dashv2-legend__value">{pct(s.value, guests.length)}%</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="card">
            <div className="section-title">Vendor booking progress</div>
            {vendors.length === 0 ? (
              <div className="muted fs-13">No vendors yet.</div>
            ) : (
              <div className="dashv2-meterlist">
                {vendorStatusData.map((d) => (
                  <MeterRow key={d.label} label={d.label} percent={pct(d.value, vendors.length)} color={d.color} />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="dashv2-row4">
          <div className="card" data-tour="dash-tasks">
            <div className="spread mb-1">
              <div className="section-title" style={{ marginBottom: 0, display: "flex", alignItems: "center", gap: 8 }}>
                <img src="/decor/sticker-clock.webp" alt="" width={18} style={{ objectFit: "contain" }} />
                Coming up in the next 30 days
              </div>
              <button className="dashv2-link" onClick={() => navigate("calendar")}>
                View calendar
              </button>
            </div>
            {agenda.length === 0 ? (
              <div className="muted fs-13">Nothing scheduled in the next month.</div>
            ) : (
              <div>
                {agenda.map((item, i) => {
                  const hot = daysBetween(today, item.date) <= 1;
                  return (
                    <DashRow
                      key={item.key}
                      title={item.title}
                      sub={item.sub}
                      value={dueLabel(item.date)}
                      valueColor={hot ? "var(--warn)" : undefined}
                      onClick={() => navigate(item.route, item.query)}
                      noBorder={i === agenda.length - 1}
                    />
                  );
                })}
              </div>
            )}
          </div>

          <div className="card" data-tour="dash-vendors">
            <div className="spread mb-1">
              <div className="section-title" style={{ marginBottom: 0, display: "flex", alignItems: "center", gap: 8 }}>
                <img src="/decor/sticker-handshake.webp" alt="" width={18} style={{ objectFit: "contain" }} />
                Vendors needing follow-up
              </div>
              {vendorsToFollowUp.length > 0 && (
                <button className="dashv2-link" onClick={() => navigate("vendors")}>
                  View vendors
                </button>
              )}
            </div>
            {vendorsToFollowUp.length === 0 ? (
              <div className="muted fs-13">Nothing to follow up on right now.</div>
            ) : (
              <div>
                {vendorsToFollowUp.map((v, i) => (
                  <DashRow
                    key={v.id}
                    title={v.name || "Untitled vendor"}
                    sub={v.category || "Uncategorized"}
                    value={VENDOR_STATUS_LABEL[v.status]}
                    valueColor={v.status === "Contacted" ? "var(--warn)" : "var(--muted)"}
                    tag
                    onClick={() => navigate("vendors")}
                    noBorder={i === vendorsToFollowUp.length - 1}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card" data-tour="dash-moodboard">
          <div className="spread mb-1">
            <div className="section-title" style={{ marginBottom: 0, display: "flex", alignItems: "center", gap: 8 }}>
              <IconMoodboard size={15} />
              Moodboard
            </div>
            {moodboardImages.length > 0 && (
              <button className="dashv2-link" onClick={() => navigate("moodboard")}>
                View all
              </button>
            )}
          </div>
          {moodboardPreview.length === 0 ? (
            <div className="muted fs-13">
              No inspiration images yet.{" "}
              <button className="dashv2-link" onClick={() => navigate("moodboard")}>
                Add some
              </button>
            </div>
          ) : (
            <div className="dashv2-moodboard-strip">
              {moodboardPreview.map((img) => (
                <button
                  key={img.id}
                  className="dashv2-moodboard-thumb"
                  onClick={() => navigate("moodboard")}
                  aria-label={img.caption || "Moodboard inspiration"}
                >
                  {img.imageUrl ? (
                    <img src={img.imageUrl} alt="" />
                  ) : (
                    <span className="dashv2-moodboard-thumb__empty">
                      <IconMoodboard size={18} />
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="card" data-tour="dash-preevents">
          <div className="section-title" style={{ marginBottom: 12 }}>Pre &amp; Post-Wedding</div>
          <div className="grid-4">
            {preWeddingEvents.map((e) => (
              <button
                key={e.occasion}
                type="button"
                className="hub-card"
                onClick={() => navigate(e.route)}
              >
                <span className="hub-card__ico" style={{ background: e.color }}>
                  <e.Icon size={20} />
                </span>
                <span className="hub-card__label">{e.label}</span>
                <span className="muted fs-12">
                  {e.profile?.date && isValidISO(e.profile.date) ? format(fromISO(e.profile.date), "MMM d, yyyy") : "Not set"}
                </span>
                {e.profile && e.profile.budget > 0 && (
                  <span className="fs-12" style={{ fontWeight: 700 }}>
                    {money(e.spent, currency)} <span className="muted" style={{ fontWeight: 500 }}>/ {money(e.profile.budget, currency)}</span>
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
