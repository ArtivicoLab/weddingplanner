// A rotating, priority-ordered mix of what's coming up for the wedding
// (the countdown, tasks due soon, vendors needing follow-up) and plain facts
// about your own setup (sync status, open tasks, pending RSVPs), styled like
// a livestream chat scrollback ("chats on Kick" was the actual ask). Shared
// by the desktop Sidebar's rotating feed and the mobile LiveTicker's
// floating one, so both read from exactly the same pool instead of two
// versions of this logic drifting apart.
import { useMemo } from "react";
import { useTasks } from "./useTasks";
import { useVendors } from "./useVendors";
import { useGuests } from "./useGuests";
import { useSettings } from "./useSettings";
import { useSync } from "./useSync";
import { useDemo } from "../lib/demo";
import { navigate } from "../router";
import { daysBetween, dueLabel, todayISO, isValidISO } from "../lib/dates";
import { VENDOR_STATUS_LABEL } from "../lib/ui";

const MAX_FEED_TASKS = 6;
const MAX_FEED_VENDORS = 4;

export interface FeedItem {
  key: string;
  name: string;
  color: string;
  message: string;
  live?: boolean;
  onClick?: () => void;
}

export function useLiveFeed(): FeedItem[] {
  const { status, connected, needsReauth } = useSync();
  const demo = useDemo((s) => s.demo);
  const { items: tasks } = useTasks();
  const { items: vendors } = useVendors();
  const { items: guests } = useGuests();
  const settings = useSettings();
  const today = todayISO();

  const hasWeddingDate = !!settings.weddingDate && isValidISO(settings.weddingDate);
  const daysUntil = hasWeddingDate ? daysBetween(today, settings.weddingDate) : null;

  const upcomingTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.dueDate && t.status !== "Complete" && t.status !== "Cancelled")
        .sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0))
        .slice(0, MAX_FEED_TASKS),
    [tasks]
  );

  const vendorsToFollowUp = useMemo(
    () => vendors.filter((v) => v.status === "Researching" || v.status === "Contacted").slice(0, MAX_FEED_VENDORS),
    [vendors]
  );

  const openTasks = tasks.filter((t) => t.status !== "Complete" && t.status !== "Cancelled").length;
  const pendingRsvps = guests.filter((g) => g.rsvp === "Pending").length;
  const syncMessage = demo
    ? "you're viewing sample data, nothing here is saved"
    : !connected
      ? "your data's safe on this device, connect anytime in Settings"
      : needsReauth
        ? "reconnect when you get a chance, nothing was lost"
        : status === "synced"
          ? "everything's backed up to your Google Sheet"
          : "syncing to your Google Sheet now";

  return useMemo<FeedItem[]>(() => {
    const items: FeedItem[] = [];

    if (hasWeddingDate && daysUntil !== null) {
      items.push({
        key: "wedding-countdown",
        name: "Wedding day",
        color: "var(--accent)",
        message:
          daysUntil > 0
            ? `is ${daysUntil} day${daysUntil === 1 ? "" : "s"} away`
            : daysUntil === 0
              ? "is today!"
              : "has come and gone — congratulations!",
        live: daysUntil >= 0 && daysUntil <= 7,
        onClick: () => navigate("wedding"),
      });
    }

    for (const t of upcomingTasks) {
      items.push({
        key: `task-${t.id}`,
        name: t.task || "Untitled task",
        color: `color-mix(in srgb, var(--accent-2), var(--ink))`,
        message: `due ${dueLabel(t.dueDate, today).toLowerCase()}`,
        live: daysBetween(today, t.dueDate) < 0,
        onClick: () => navigate("tasks", { id: t.id }),
      });
    }

    for (const v of vendorsToFollowUp) {
      items.push({
        key: `vendor-${v.id}`,
        name: v.name || "Untitled vendor",
        color: `color-mix(in srgb, var(--cat-clay), var(--ink))`,
        message: `needs a follow-up · ${VENDOR_STATUS_LABEL[v.status]}`,
        onClick: () => navigate("vendors"),
      });
    }

    items.push(
      { key: "sys-sync", name: "Sync", color: "var(--success)", message: syncMessage },
      {
        key: "sys-tasks",
        name: "Checklist",
        color: "var(--warn)",
        message: openTasks > 0 ? `${openTasks} task${openTasks === 1 ? "" : "s"} still need doing` : "everything's done, nice work",
        onClick: () => navigate("tasks"),
      },
      {
        key: "sys-rsvp",
        name: "RSVPs",
        color: "var(--accent-2)",
        message: pendingRsvps > 0 ? `${pendingRsvps} guest${pendingRsvps === 1 ? "" : "s"} still haven't RSVP'd` : "every guest has responded",
        onClick: () => navigate("guests"),
      }
    );
    return items;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasWeddingDate, daysUntil, upcomingTasks, vendorsToFollowUp, today, syncMessage, openTasks, pendingRsvps]);
}
