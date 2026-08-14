// The wedding calendar — a month grid where each day cell lists its items
// BY NAME (checklist tasks with a priority-colored dot, time-prefixed
// appointments, extra entries, and a labeled wedding-day marker), capped
// with a "+N more" overflow — so a month is readable at a glance without
// clicking into days one at a time. Still a real simplification from the
// old Event Planner's multi-day event-bar Gantt view (see
// lib/calendarLayout.ts, kept but unused here) — no multi-day items.
import { useMemo, useState } from "react";
import { useTasks } from "../../stores/useTasks";
import { useSettings } from "../../stores/useSettings";
import { useAppointments } from "../../stores/useAppointments";
import { useCalendarEntries } from "../../stores/useCalendarEntries";
import { useAccommodation } from "../../stores/useAccommodation";
import { useTransportation } from "../../stores/useTransportation";
import { confirmDialog } from "../../stores/useConfirm";
import { useToast } from "../../stores/useToast";
import { TaskSheet } from "../tasks/TaskSheet";
import { Checkbox } from "../../components/Checkbox";
import { EmptyState } from "../../components/EmptyState";
import { PageTourButton } from "../../components/PageTourButton";
import { navigate } from "../../router";
import { IconChevronLeft, IconChevron, IconChevronDown, IconChevronUp, IconPlus, IconWedding, IconAppointments, IconTransportation } from "../../components/icons";
import {
  addMonthsISO,
  dayNum,
  fromISO,
  format,
  inSameMonth,
  isTodayISO,
  isValidISO,
  monthGridISO,
  monthTitle,
  todayISO,
  weekdayShort,
  daysBetween,
  dueLabel,
  formatTimeOfDay,
} from "../../lib/dates";
import { PRIORITY_COLOR, PRIORITY_LABEL } from "../../lib/ui";
import { PRIORITIES, type AccommodationBooking, type Task, type TransportBooking } from "../../lib/types";

// Distinct dot colors for the extra date sources this screen overlays on top
// of task-priority dots — reusing existing tokens rather than inventing new
// ones (accent-2 is already used elsewhere as a general "secondary" fill;
// cat-teal is an existing pastel not otherwise used by the priority ramp or
// the wedding-day marker; cat-sky matches Accommodation's own sidebar icon
// color, so the dot reads as "the same blue" without adding a new token).
const APPOINTMENT_DOT_COLOR = "var(--accent-2)";
const CALENDAR_ENTRY_DOT_COLOR = "var(--cat-teal)";
const ACCOMMODATION_DOT_COLOR = "var(--cat-sky)";
// Matches Transportation's own sidebar icon color (nav.tsx), same reasoning
// as ACCOMMODATION_DOT_COLOR above.
const TRANSPORT_DOT_COLOR = "var(--cat-slate)";

interface AccommodationEvent {
  booking: AccommodationBooking;
  kind: "checkin" | "checkout";
  date: string;
  time: string;
}

interface AgendaRow {
  key: string;
  date: string;
  ringColor: string;
  title: string;
  sub: string;
  right: string;
  // The ring on the left reads as a checkbox (confirmed live: "what seems to
  // be checkcircles in agenda are none functional") but it's really just a
  // type/priority color swatch — tapping a row opens or navigates, it never
  // toggles anything. Rather than wire the ring up as a real control
  // (appointments and accommodation have no "done" concept to toggle at
  // all), done items sort into their own collapsible section below instead
  // of sitting undistinguished among what's still ahead.
  done: boolean;
  onClick: () => void;
}

function isWeekendISO(iso: string): boolean {
  const d = fromISO(iso).getDay();
  return d === 0 || d === 6;
}

export function CalendarScreen() {
  const { items: tasks } = useTasks();
  const { weekStart, weddingDate, update: updateSettings } = useSettings();
  const { items: appointments } = useAppointments();
  const { items: calendarEntries, add: addCalendarEntry, update: updateCalendarEntry, remove: removeCalendarEntry } = useCalendarEntries();
  const { items: accommodationBookings } = useAccommodation();
  const { items: transportBookings } = useTransportation();
  const { show: showToast } = useToast();

  const [anchor, setAnchor] = useState(todayISO());
  const [addOpen, setAddOpen] = useState(false);
  const [addDueDate, setAddDueDate] = useState<string | null>(null);
  const [editTaskId, setEditTaskId] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);

  const today = todayISO();
  const hasWeddingDate = !!weddingDate && isValidISO(weddingDate);
  const gridDates = useMemo(() => monthGridISO(anchor, weekStart), [anchor, weekStart]);
  const weekdayLabels = useMemo(
    () => gridDates.slice(0, 7).map((d) => ({ label: weekdayShort(d), wknd: isWeekendISO(d) })),
    [gridDates]
  );

  const tasksByDate = useMemo(() => {
    const m = new Map<string, Task[]>();
    for (const t of tasks) {
      if (!t.dueDate || t.status === "Cancelled") continue;
      if (!m.has(t.dueDate)) m.set(t.dueDate, []);
      m.get(t.dueDate)!.push(t);
    }
    return m;
  }, [tasks]);

  // Full items per date, not just "something's on this day" sets — the grid
  // shows each item's actual name inline (see the cell render below), so a
  // month is readable at a glance without clicking through day by day.
  const appointmentsByDate = useMemo(() => {
    const m = new Map<string, typeof appointments>();
    for (const a of appointments) {
      if (!a.date) continue;
      if (!m.has(a.date)) m.set(a.date, []);
      m.get(a.date)!.push(a);
    }
    for (const list of m.values()) list.sort((a, b) => (a.time || "").localeCompare(b.time || ""));
    return m;
  }, [appointments]);

  const entriesByDate = useMemo(() => {
    const m = new Map<string, typeof calendarEntries>();
    for (const c of calendarEntries) {
      if (!c.dueDate) continue;
      if (!m.has(c.dueDate)) m.set(c.dueDate, []);
      m.get(c.dueDate)!.push(c);
    }
    return m;
  }, [calendarEntries]);

  // Two calendar events per booking, not one — a guest's check-in and
  // check-out are separate days that each deserve their own marker, same as
  // this screen already treats every other date-bearing item as one event
  // per date rather than trying to draw a multi-day span (see the file-top
  // comment on calendarLayout.ts).
  const accommodationEvents = useMemo(() => {
    const list: AccommodationEvent[] = [];
    for (const b of accommodationBookings) {
      if (b.checkInDate) list.push({ booking: b, kind: "checkin", date: b.checkInDate, time: b.checkInTime });
      if (b.checkOutDate) list.push({ booking: b, kind: "checkout", date: b.checkOutDate, time: b.checkOutTime });
    }
    return list;
  }, [accommodationBookings]);

  const accommodationByDate = useMemo(() => {
    const m = new Map<string, AccommodationEvent[]>();
    for (const e of accommodationEvents) {
      if (!m.has(e.date)) m.set(e.date, []);
      m.get(e.date)!.push(e);
    }
    for (const list of m.values()) list.sort((a, b) => (a.time || "").localeCompare(b.time || ""));
    return m;
  }, [accommodationEvents]);

  // One event per booking's pickup date — same "date-bearing item gets its
  // own marker" treatment as every other source on this screen.
  const transportByDate = useMemo(() => {
    const m = new Map<string, TransportBooking[]>();
    for (const t of transportBookings) {
      if (!t.pickupDate) continue;
      if (!m.has(t.pickupDate)) m.set(t.pickupDate, []);
      m.get(t.pickupDate)!.push(t);
    }
    for (const list of m.values()) list.sort((a, b) => (a.pickupTime || "").localeCompare(b.pickupTime || ""));
    return m;
  }, [transportBookings]);

  const monthStart = gridDates.find((d) => inSameMonth(d, anchor)) ?? anchor;
  const monthEnd = [...gridDates].reverse().find((d) => inSameMonth(d, anchor)) ?? anchor;

  const monthTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.dueDate && t.dueDate >= monthStart && t.dueDate <= monthEnd)
        .sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0)),
    [tasks, monthStart, monthEnd]
  );
  const monthAppointments = useMemo(
    () =>
      appointments
        .filter((a) => a.date && a.date >= monthStart && a.date <= monthEnd)
        .sort((a, b) => (a.date === b.date ? (a.time || "").localeCompare(b.time || "") : a.date < b.date ? -1 : 1)),
    [appointments, monthStart, monthEnd]
  );
  // Done entries used to be filtered out here entirely, silently diverging
  // from the grid above (which already shows a done entry, just dimmed via
  // .calcell__evt--done) — now they flow through and land in the Agenda's
  // own collapsible Done section below instead of vanishing.
  const monthEntries = useMemo(
    () =>
      calendarEntries
        .filter((c) => c.dueDate && c.dueDate >= monthStart && c.dueDate <= monthEnd)
        .sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0)),
    [calendarEntries, monthStart, monthEnd]
  );
  const monthAccommodation = useMemo(
    () =>
      accommodationEvents
        .filter((e) => e.date >= monthStart && e.date <= monthEnd)
        .sort((a, b) => (a.date === b.date ? (a.time || "").localeCompare(b.time || "") : a.date < b.date ? -1 : 1)),
    [accommodationEvents, monthStart, monthEnd]
  );
  const monthTransport = useMemo(
    () =>
      transportBookings
        .filter((t) => t.pickupDate && t.pickupDate >= monthStart && t.pickupDate <= monthEnd)
        .sort((a, b) =>
          a.pickupDate === b.pickupDate ? (a.pickupTime || "").localeCompare(b.pickupTime || "") : a.pickupDate < b.pickupDate ? -1 : 1
        ),
    [transportBookings, monthStart, monthEnd]
  );
  // The rail's "Agenda" list used to be tasks-only, silently dropping every
  // appointment/extra-entry due this month even though the grid above
  // already merges all three per day — same data, two views, only one of
  // them complete. One shared row shape (a colored ring instead of a
  // priority-only one, so it still fits a task's ring styling) instead of
  // three near-identical row renders.
  const agendaRows: AgendaRow[] = [
    ...monthTasks.map((t) => ({
      key: `t-${t.id}`,
      date: t.dueDate,
      ringColor: PRIORITY_COLOR[t.priority],
      title: t.task || "Untitled task",
      sub: format(fromISO(t.dueDate), "MMM d"),
      right: dueLabel(t.dueDate, today),
      done: t.status === "Complete" || t.status === "Cancelled",
      onClick: () => openTask(t.id),
    })),
    ...monthAppointments.map((a) => ({
      key: `a-${a.id}`,
      date: a.date,
      ringColor: APPOINTMENT_DOT_COLOR,
      title: a.title || "Appointment",
      sub: `${format(fromISO(a.date), "MMM d")}${a.time ? ` · ${formatTimeOfDay(a.time)}` : ""}`,
      right: "Appt",
      done: false,
      onClick: () => navigate("appointments"),
    })),
    ...monthEntries.map((c) => ({
      key: `e-${c.id}`,
      date: c.dueDate,
      ringColor: CALENDAR_ENTRY_DOT_COLOR,
      title: c.title || "Reminder",
      sub: format(fromISO(c.dueDate), "MMM d"),
      right: dueLabel(c.dueDate, today),
      done: c.done,
      onClick: () => updateCalendarEntry(c.id, { done: !c.done }),
    })),
    ...monthAccommodation.map((e) => ({
      key: `ac-${e.booking.id}-${e.kind}`,
      date: e.date,
      ringColor: ACCOMMODATION_DOT_COLOR,
      title: `${e.kind === "checkin" ? "Check-in" : "Check-out"}: ${e.booking.accommodationName || "Accommodation"}`,
      sub: `${format(fromISO(e.date), "MMM d")}${e.time ? ` · ${formatTimeOfDay(e.time)}` : ""}`,
      right: e.kind === "checkin" ? "Check-in" : "Check-out",
      done: false,
      onClick: () => navigate("accommodation"),
    })),
    ...monthTransport.map((t) => ({
      key: `tr-${t.id}`,
      date: t.pickupDate,
      ringColor: TRANSPORT_DOT_COLOR,
      title: t.transportFor || "Transportation booking",
      sub: `${format(fromISO(t.pickupDate), "MMM d")}${t.pickupTime ? ` · ${formatTimeOfDay(t.pickupTime)}` : ""}`,
      right: "Pickup",
      done: false,
      onClick: () => navigate("transportation"),
    })),
  ].sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? -1 : 1));
  // Capped like the Dashboard's own "Coming up" list (same .slice(0, 5)) —
  // a busy month could otherwise stretch this rail card well past the grid
  // beside it.
  const activeAgendaRows = agendaRows.filter((r) => !r.done).slice(0, 5);
  const doneAgendaRows = agendaRows.filter((r) => r.done);

  // No wedding date set yet: tapping ANY day offers to set it right there
  // (declining falls through to the normal add-a-task flow below) — the
  // couple's actual profile still only lives on Settings/the Wedding screen
  // (see CLAUDE.md's data model), so this is a shortcut into that single
  // source of truth, not a second place it's stored. Once a date exists,
  // tapping a day never overwrites it from here — changing an already-set
  // wedding day is a deliberate act that belongs on the Wedding screen, not
  // a side effect of a stray tap meant to add a task.
  async function openAddOn(date: string) {
    if (!hasWeddingDate) {
      const ok = await confirmDialog({
        title: "Set your wedding day?",
        message: `Make ${format(fromISO(date), "EEEE, MMMM d, yyyy")} your wedding day? Add the time, venue, and budget after, on the Wedding screen.`,
        confirmLabel: "Set wedding day",
      });
      if (ok) {
        updateSettings({ weddingDate: date });
        showToast({
          message: "Wedding day set! Finish the details on the Wedding screen.",
          actionLabel: "Finish details",
          onAction: () => navigate("wedding"),
        });
        return;
      }
    }
    setEditTaskId(null);
    setAddDueDate(date);
    setAddOpen(true);
  }

  // Tapping a task in the Agenda used to fall through to openAddOn above,
  // which opens a blank "add a task due this day" form — never the task you
  // actually tapped, so there was no way to mark one complete from here at
  // all (confirmed live: "where do people mark them as completed"). This
  // opens that exact task instead, landing on its Status field.
  function openTask(id: string) {
    setEditTaskId(id);
    setAddOpen(true);
  }

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", marginBottom: 6 }}>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <button className="icon-btn" aria-label="Previous month" onClick={() => setAnchor(addMonthsISO(anchor, -1))}>
            <IconChevronLeft width={15} height={15} />
          </button>
          <button className="chip" onClick={() => setAnchor(todayISO())}>
            Today
          </button>
          <button className="icon-btn" aria-label="Next month" onClick={() => setAnchor(addMonthsISO(anchor, 1))}>
            <IconChevron width={15} height={15} />
          </button>
        </div>
        <h1 className="page-title" style={{ marginBottom: 0, marginLeft: 6 }}>{monthTitle(anchor)}</h1>
        <span className="muted fs-13">
          {monthTasks.length} task{monthTasks.length === 1 ? "" : "s"} due this month
        </span>
        <div style={{ display: "flex", gap: 8, alignItems: "center", marginLeft: "auto" }}>
          <PageTourButton />
          <button
            className="btn btn--primary btn--auto"
            data-tour="cal-add"
            onClick={() => {
              setEditTaskId(null);
              setAddDueDate(null);
              setAddOpen(true);
            }}
          >
            <IconPlus width={16} height={16} /> Add Task
          </button>
        </div>
      </div>

      <div className="cal-legend-row">
        <p className="fs-13 muted" style={{ margin: 0 }}>
          Tap any day to add a task due that day. Today's cell and the wedding day are both highlighted.
        </p>
        <div className="legend-line" data-tour="cal-legend">
          <span>Dot color means priority</span>
          {PRIORITIES.map((p) => (
            <span key={p} className="dotchip">
              <span className="dotchip__dot" style={{ background: PRIORITY_COLOR[p] }} />
              {PRIORITY_LABEL[p]}
            </span>
          ))}
          {hasWeddingDate && (
            <span className="dotchip">
              <IconWedding size={11} style={{ color: "var(--accent)" }} />
              Wedding day
            </span>
          )}
          <span className="dotchip">
            <span className="dotchip__dot" style={{ background: APPOINTMENT_DOT_COLOR }} />
            Appointment
          </span>
          <span className="dotchip">
            <span className="dotchip__dot" style={{ background: CALENDAR_ENTRY_DOT_COLOR }} />
            Extra entry
          </span>
          <span className="dotchip">
            <span className="dotchip__dot" style={{ background: ACCOMMODATION_DOT_COLOR }} />
            Check-in / Check-out
          </span>
          <span className="dotchip">
            <IconTransportation size={11} style={{ color: TRANSPORT_DOT_COLOR }} />
            Transportation
          </span>
        </div>
      </div>

      <div className="cal-layout">
        <section className="card month-card" data-tour="cal-grid">
          <div className="month-card__scroll">
            <div className="month-card__inner">
              <div className="calgrid">
                <div className="calgrid__head">
                  {weekdayLabels.map((wd, i) => (
                    <div key={i} className={`calgrid__weekday${wd.wknd ? " calgrid__weekday--wknd" : ""}`}>
                      {wd.label}
                    </div>
                  ))}
                </div>
                <div className="calgrid__body">
                  {gridDates.map((d) => {
                    const isToday = isTodayISO(d, today);
                    const isWeddingDay = hasWeddingDate && d === weddingDate;
                    const dayTasks = tasksByDate.get(d) ?? [];
                    const dayAppts = appointmentsByDate.get(d) ?? [];
                    const dayEntries = entriesByDate.get(d) ?? [];
                    const dayAccommodation = accommodationByDate.get(d) ?? [];
                    const dayTransport = transportByDate.get(d) ?? [];
                    // One merged, labeled line per item — tasks first (the
                    // primary content), then time-sorted appointments, then
                    // extra entries, then accommodation check-ins/outs, then
                    // transportation pickups. Every day cell is the same
                    // fixed height (see .calcell), so a busy day scrolls its
                    // own item list internally (.calcell__evts) instead of
                    // growing the whole week row or hiding items behind
                    // "+N more" — nothing here is ever capped or sliced.
                    const lines = [
                      ...dayTasks.map((t) => ({
                        key: `t-${t.id}`,
                        color: PRIORITY_COLOR[t.priority],
                        icon: undefined as React.ReactNode,
                        text: t.task || "Untitled task",
                        done: t.status === "Complete",
                      })),
                      ...dayAppts.map((a) => ({
                        key: `a-${a.id}`,
                        color: APPOINTMENT_DOT_COLOR,
                        icon: undefined as React.ReactNode,
                        text: `${a.time ? `${formatTimeOfDay(a.time)} ` : ""}${a.title || "Appointment"}`,
                        done: false,
                      })),
                      ...dayEntries.map((c) => ({
                        key: `e-${c.id}`,
                        color: CALENDAR_ENTRY_DOT_COLOR,
                        icon: undefined as React.ReactNode,
                        text: c.title || "Reminder",
                        done: c.done,
                      })),
                      ...dayAccommodation.map((e) => ({
                        key: `ac-${e.booking.id}-${e.kind}`,
                        color: ACCOMMODATION_DOT_COLOR,
                        icon: undefined as React.ReactNode,
                        text: `${e.time ? `${formatTimeOfDay(e.time)} ` : ""}${e.kind === "checkin" ? "Check-in" : "Check-out"}: ${e.booking.accommodationName || "Accommodation"}`,
                        done: false,
                      })),
                      ...dayTransport.map((t) => ({
                        key: `tr-${t.id}`,
                        color: TRANSPORT_DOT_COLOR,
                        icon: <IconTransportation size={11} style={{ color: TRANSPORT_DOT_COLOR }} /> as React.ReactNode,
                        text: `${t.pickupTime ? `${formatTimeOfDay(t.pickupTime)} ` : ""}${t.transportFor || "Transportation"}`,
                        done: false,
                      })),
                    ];
                    return (
                      <button
                        key={d}
                        type="button"
                        className={`calcell${!inSameMonth(d, anchor) ? " calcell--out" : ""}${
                          isWeekendISO(d) ? " calcell--wknd" : ""
                        }${isToday ? " calcell--today" : ""}`}
                        aria-label={`${format(fromISO(d), "MMMM d")}${isWeddingDay ? ", wedding day" : ""}${
                          lines.length > 0 ? `, ${lines.length} item${lines.length === 1 ? "" : "s"}` : ""
                        }`}
                        onClick={() => openAddOn(d)}
                      >
                        <span className="calcell__num">{dayNum(d)}</span>
                        {isToday && <span className="calcell--today__label">Today</span>}
                        {(isWeddingDay || lines.length > 0) && (
                          // Scrolls internally when it doesn't fit (see
                          // .calcell__evts) — stopPropagation isn't needed:
                          // a scroll/drag gesture never fires the parent
                          // button's click, only a genuine tap does.
                          <span className="calcell__evts" aria-hidden>
                            {isWeddingDay && (
                              <span className="calcell__evt calcell__evt--wedding">
                                <IconWedding size={11} />
                                <span className="calcell__evttext">Wedding day</span>
                              </span>
                            )}
                            {lines.map((l) => (
                              <span key={l.key} className={`calcell__evt${l.done ? " calcell__evt--done" : ""}`}>
                                {l.icon ?? <span className="calcell__evtdot" style={{ background: l.color }} />}
                                <span className="calcell__evttext">{l.text}</span>
                              </span>
                            ))}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
          {/* Static edge cue (not tied to scroll position) hinting the grid
              scrolls horizontally on narrow screens — reuses the same
              right-pointing chevron the "next month" control above already
              uses. CSS hides it once the viewport is wide enough that
              .month-card__inner's 630px never needs to scroll. */}
          <span className="month-card__hint" aria-hidden="true">
            <IconChevron width={13} height={13} />
          </span>
        </section>

        <aside className="rail">
          <div className="card rail-card">
            <div className="section-title">This month</div>
            {/* A stacked list, not side-by-side tiles — three narrow columns
                left "appointments"/"completed" nowhere to go but an ugly
                mid-word break at anything but a wide viewport (tried twice:
                a 1x4 strip, then a 1x3 strip, both eventually cropped or
                fragmented a label). Each row gets the card's FULL width
                instead of a third of it, which fits every label at any
                width without ever needing to wrap or break one. No
                "wedding day" row — see the removed tile's own history above
                the CSS for .month-stats: there's only ever one wedding, so a
                1-or-0 (or bare day-number) stat next to genuine counts like
                "6 tasks due" never read as meaningful, and the grid below
                already highlights the day itself. */}
            <div className="month-stats">
              <div className="mstat-row">
                <span className="mstat-row__label">Tasks due</span>
                <span className="mstat-row__value">{monthTasks.length}</span>
              </div>
              <div className="mstat-row">
                <span className="mstat-row__label">Completed</span>
                <span className="mstat-row__value">{monthTasks.filter((t) => t.status === "Complete").length}</span>
              </div>
              <div className="mstat-row">
                <span className="mstat-row__label">Appointments</span>
                <span className="mstat-row__value">{monthAppointments.length}</span>
              </div>
              <div className="mstat-row">
                <span className="mstat-row__label">Check-ins</span>
                <span className="mstat-row__value">{monthAccommodation.filter((e) => e.kind === "checkin").length}</span>
              </div>
            </div>
          </div>

          {agendaRows.length > 0 && (
            <div className="card rail-card">
              <div className="section-title">Agenda</div>
              <p className="muted fs-13" style={{ margin: "-4px 0 10px" }}>
                Tap a task to edit it or mark it complete. Tap a reminder to check it off. Appointments and
                accommodation just open their own screen; there's nothing to complete there.
              </p>
              <div className="list">
                {activeAgendaRows.length === 0 ? (
                  <p className="muted fs-13" style={{ margin: 0 }}>Nothing left this month.</p>
                ) : (
                  activeAgendaRows.map((r) => <AgendaRowButton key={r.key} row={r} />)
                )}
              </div>
              {doneAgendaRows.length > 0 && (
                <>
                  <button
                    type="button"
                    className="agenda__donetoggle"
                    onClick={() => setShowDone((v) => !v)}
                    aria-expanded={showDone}
                  >
                    {showDone ? <IconChevronUp size={14} /> : <IconChevronDown size={14} />}
                    {doneAgendaRows.length} done
                  </button>
                  {showDone && (
                    <div className="list">
                      {doneAgendaRows.map((r) => <AgendaRowButton key={r.key} row={r} />)}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          <div className="card rail-card">
            <p className="fs-13 muted" style={{ lineHeight: 1.55 }}>
              {hasWeddingDate ? (
                <>
                  {daysBetween(today, weddingDate) >= 0 ? (
                    <>Your wedding is in <b className="txt-strong">{daysBetween(today, weddingDate)} day{daysBetween(today, weddingDate) === 1 ? "" : "s"}</b>.</>
                  ) : (
                    <>Congratulations on your wedding!</>
                  )}
                </>
              ) : (
                "Set your wedding date on the Wedding screen to see a countdown here."
              )}
            </p>
          </div>
        </aside>
      </div>

      <div className="section-title">Extra Entries</div>
      <div className="card" data-tour="cal-extra-entries">
        {calendarEntries.length === 0 ? (
          <EmptyState
            icon={<IconAppointments size={24} />}
            title="No extra entries yet"
            sub="Ad-hoc personal reminders that aren't wedding tasks — a dentist appointment, a grocery run — show up here and on the calendar above."
          />
        ) : (
          <div className="calentry-grid">
            {[...calendarEntries]
              .sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""))
              .map((c) => (
                <div key={c.id} className="calentry-card">
                  <Checkbox checked={c.done} onChange={() => updateCalendarEntry(c.id, { done: !c.done })} label={`Mark ${c.title || "entry"} done`} />
                  <span className="calentry-card__body">
                    <span className="calentry-card__title" style={c.done ? { textDecoration: "line-through", opacity: 0.6 } : undefined}>
                      {c.title || "Untitled entry"}
                    </span>
                    {c.dueDate && isValidISO(c.dueDate) && (
                      <span className="calentry-card__date">{format(fromISO(c.dueDate), "MMM d, yyyy")}</span>
                    )}
                  </span>
                  <button className="calentry-remove" aria-label={`Remove ${c.title || "entry"}`} onClick={() => removeCalendarEntry(c.id)}>
                    Remove
                  </button>
                </div>
              ))}
          </div>
        )}
        <AddCalendarEntryRow onAdd={(title, dueDate) => addCalendarEntry({ title, dueDate, done: false })} />
      </div>

      <TaskSheet open={addOpen} taskId={editTaskId} initialDueDate={addDueDate ?? undefined} onClose={() => setAddOpen(false)} />
    </div>
  );
}

function AgendaRowButton({ row }: { row: AgendaRow }) {
  return (
    <button
      className={`agenda__row${row.done ? " agenda__row--done" : ""}`}
      onClick={row.onClick}
      style={{ width: "100%", border: "none", background: "none", textAlign: "left" }}
    >
      <span className="ring" style={{ borderColor: row.ringColor }} />
      <span className="list__body">
        <span className="list__title">{row.title}</span>
        <span className="list__sub">{row.sub}</span>
      </span>
      <span className="duelabel">{row.right}</span>
    </button>
  );
}

// Simple inline add-row for a CalendarEntry — same pattern as BudgetScreen's
// AddContributorRow: a text input + date input + "Add" button, no sheet.
function AddCalendarEntryRow({ onAdd }: { onAdd: (title: string, dueDate: string) => void }) {
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");

  function submit() {
    if (!title.trim()) return;
    onAdd(title.trim(), dueDate);
    setTitle("");
    setDueDate("");
  }

  return (
    <div className="caladd-row">
      <div className="field" style={{ marginBottom: 0 }}>
        <label className="field__label" htmlFor="cal-entry-title">Title</label>
        <input
          id="cal-entry-title"
          className="input"
          placeholder="e.g. Dentist Appointment"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>
      <div className="field" style={{ marginBottom: 0 }}>
        <label className="field__label" htmlFor="cal-entry-date">Date</label>
        <input id="cal-entry-date" type="date" className="input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
      </div>
      <button className="btn btn--primary btn--auto" style={{ flex: "none", alignSelf: "flex-end" }} onClick={submit} disabled={!title.trim()}>
        <IconPlus size={16} /> Add
      </button>
    </div>
  );
}
