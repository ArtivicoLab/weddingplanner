// Coach-mark tour. Each screen has its own short coach, scoped to only what's
// actually rendered there right now — no cross-screen auto-navigation. A step
// spotlights a real, existing element via a `data-tour="<key>"` attribute (see
// Sidebar/TabBar/Header and the various screens). Steps whose target isn't
// currently in the DOM (e.g. a chart that only shows once there's data) are
// filtered out before the tour ever opens, so a page with nothing relevant to
// show just doesn't open one — this is what lets a real, empty account (no
// events yet) use the tour safely with no sample-data juggling: demo mode
// already shows sample events for a brand-new visitor, and an activated real
// user with genuinely no data just sees fewer steps.
// "Seen forever" (for the one automatic first-run showing, on the Dashboard)
// persists in plain localStorage — a UI preference, not user data.
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent, type CSSProperties } from "react";
import { useRoute, type Route } from "../router";

const TOUR_SEEN_KEY = "ep.tourSeen";

// Appended to the first step of every page's OWN tour (not Dashboard's,
// which already opens with a longer version of the same idea) so someone
// who starts touring on Calendar, Events, Seating, Tasks, Budget, or
// Settings still learns that every other page has its own tour too, not
// just the one they happen to be looking at.
const EVERY_PAGE_REMINDER =
  " Every page has a short tour like this one. Look for the compass icon, or the Take the tour button, to reopen it any time.";

interface TourStep {
  target: string; // matches a `data-tour` attribute value
  route?: Route; // screen this target lives on — omit for "dashboard"
  title: string;
  body: string;
}

const STEPS: TourStep[] = [
  // ---------- Dashboard: welcome + a lap around every tab ----------
  {
    target: "nav-dashboard",
    title: "Welcome to Wedding Planner",
    body: "This quick tour explains what is on the screen in front of you. Every page has its own short tour like this one. Look for the compass icon, or the Take the tour button, on any page to open it again.",
  },
  {
    target: "nav-calendar",
    title: "Calendar",
    body: "A month view with a dot on any day a checklist task is due, colored by priority, plus a special marker on your wedding day itself.",
  },
  {
    target: "nav-wedding",
    title: "Wedding",
    body: "Your core wedding details live here: both partners' names, the date and time, your venue, and your total budget. A countdown to the big day sits right at the top.",
  },
  {
    target: "nav-budget",
    title: "Budget",
    body: "Total budget versus what you've actually spent, plus a full expense log. See exactly where a plan and reality diverge.",
  },
  {
    target: "nav-vendors",
    title: "Vendors",
    body: "Every vendor you're considering or have booked, grouped by category, with cost, deposit, and status tracked in one place.",
  },
  {
    target: "nav-venues",
    title: "Venue Comparison",
    body: "Weigh candidate venues side by side. Mark one as your winner and it fills in your wedding profile's venue automatically.",
  },
  {
    target: "nav-guests",
    title: "Guests",
    body: "Your whole guest list in one place: RSVP, meal preference, and who's invited to what.",
  },
  {
    target: "nav-seating",
    title: "Seating",
    body: "Plan tables and place guests for the reception or the rehearsal — two independent floor plans, one toggle apart.",
  },
  {
    target: "nav-weddingparty",
    title: "Wedding Party",
    body: "Everyone standing up with you, grouped by side, with their role, contact info, and duties.",
  },
  {
    target: "nav-tasks",
    title: "Checklist",
    body: "Every to do item in one list, filterable by occasion. Nothing to configure per-event anymore, it's all one wedding.",
  },
  {
    target: "demo-badge",
    title: "The Demo badge",
    body: "This badge means you're looking at sample data, not your own. Nothing you do while it's showing gets saved. Tap \"Use my own data\" on the banner near the top of the screen to switch to your real, blank planner. You can always come back to sample data later from Settings.",
  },
  {
    target: "sidebar-live",
    title: "Live, right in the sidebar",
    body:
      "A rotating feed of what's coming up, mixed with quick facts about your own setup: sync status," +
      " open checklist items, pending RSVPs. It cycles on its own every few seconds. Tap the pause" +
      " icon next to \"Live\" any time to freeze it exactly where it is.",
  },
  {
    target: "dash-stats",
    title: "Your wedding, at a glance",
    body: "Days to go, how much of your checklist is done, what you've spent, and how many guests have said yes.",
  },
  {
    target: "dash-attention",
    title: "Needs attention",
    body: "Anything currently off-track, gathered in one place: overdue tasks, unpaid vendor balances, pending RSVPs, guests without a seat. Tap a row to jump straight to it. When everything's on track, this simply says all clear.",
  },
  {
    target: "dash-calendar",
    title: "This month, at a glance",
    body: "A dot marks any day with a task due; a heart marks your wedding day. Tap a day, or \"View calendar\", to open the full calendar.",
  },
  {
    target: "dash-budget-health",
    title: "Budget health",
    body: "One bar for the whole money picture: what's spent, what booked vendors are still owed, and what's unallocated — plus what contributors have pledged.",
  },
  {
    target: "dash-guest-progress",
    title: "Guest list progress",
    body: "Save-the-dates, invitations, RSVPs, and reception seating, each as a simple sent-so-far meter. Tap one to continue where you left off.",
  },
  {
    target: "dash-tasks",
    title: "Coming up",
    body: "The next 30 days across everything with a date: tasks, appointments, reminders, stationery deadlines, and pre-wedding events, all in one list. Tap one to open it.",
  },
  {
    target: "dash-vendors",
    title: "Vendors needing follow-up",
    body: "Anyone still in Researching or Contacted status shows up here so nobody falls through the cracks.",
  },
  {
    target: "nav-settings",
    title: "Make it yours",
    body: "Helpers, expense and vendor categories, guest tags, meal options, wedding party roles: every picklist used across the app lives in Settings → Lists & Labels, yours to rename, add, or remove.",
  },
  {
    target: "nav-more",
    title: "Everything, one tap away",
    body: "On a phone, the bottom bar only pins the 4 most-used pages. Tap More for everything else: Calendar, Wedding, Vendors, Venue Comparison, Seating, and Wedding Party.",
  },
  // ---------- Calendar ----------
  {
    target: "cal-grid",
    route: "calendar",
    title: "A simple month grid",
    body:
      "Tap any day to add a task due that day. A colored dot means a task is due; the heart marks your wedding day." +
      EVERY_PAGE_REMINDER,
  },
  {
    target: "cal-legend",
    route: "calendar",
    title: "Dot color means priority",
    body: "Every dot is colored by its task's priority, listed here.",
  },
  {
    target: "cal-add",
    route: "calendar",
    title: "Add a task",
    body: "Add a task right from here, no need to leave the calendar.",
  },
  // ---------- Vendors ----------
  {
    target: "vendors-stats",
    route: "vendors",
    title: "The big picture",
    body: "How many vendors are booked or confirmed out of your total, and how much you've committed to spend." + EVERY_PAGE_REMINDER,
  },
  {
    target: "vendors-filters",
    route: "vendors",
    title: "Slice by category or status",
    body: "Narrow the list down to exactly the vendors you're looking for.",
  },
  {
    target: "vendors-list",
    route: "vendors",
    title: "Grouped by category",
    body: "Tap any vendor to see their contact info, package notes, cost, and rating, or to edit them.",
  },
  // ---------- Venue Comparison ----------
  {
    target: "venues-list",
    route: "venues",
    title: "Compare venues side by side",
    body: "Each card shows capacity, indoor/outdoor, contact info, and an estimated total from every fee you've entered." + EVERY_PAGE_REMINDER,
  },
  {
    target: "venues-add",
    route: "venues",
    title: "Add a candidate venue",
    body: "Add every venue you're considering, then mark your favorite as the winner — it fills in your wedding profile's venue automatically.",
  },
  // ---------- Guests ----------
  {
    target: "guests-stats",
    route: "guests",
    title: "The big picture",
    body: "Total guests, RSVP Yes, RSVP Pending, and how many still need a seat for whichever occasion is toggled on." + EVERY_PAGE_REMINDER,
  },
  {
    target: "guests-occasion",
    route: "guests",
    title: "Reception or Rehearsal",
    body: "Reception and Rehearsal are two independent seating charts. Toggle between them to see who's seated where for each.",
  },
  {
    target: "guests-add",
    route: "guests",
    title: "Add a guest",
    body: "Track RSVP, meal preference, guest tag, and which occasions they're invited to.",
  },
  {
    target: "guests-list",
    route: "guests",
    title: "Grouped by table",
    body:
      "Guests are grouped by table for the active occasion — anyone not yet placed lands in its own" +
      " \"Needs a seat\" group with a quick Assign seat button. Tap a guest to edit them.",
  },
  // ---------- Seating ----------
  {
    target: "seating-occasion",
    route: "seating",
    title: "Reception or Rehearsal",
    body: "Two independent floor plans, one toggle apart. Everything below applies to whichever one is selected." + EVERY_PAGE_REMINDER,
  },
  {
    target: "seating-layout",
    route: "seating",
    title: "Choose a ready made layout",
    body: "Pick an arrangement (banquet, classroom, U shape, head table and rounds), set how many tables and seats per table, and the whole floor plan is placed for you in one go. Every table stays draggable afterward.",
  },
  {
    target: "seating-canvas",
    route: "seating",
    title: "Drag tables, tap seats",
    body: "Drag a table anywhere on the floor plan. Tap an empty seat to place a guest there, or tap a filled seat to view or move that guest. Each guest shows as a number, not a name, so the plan stays easy to read at a glance.",
  },
  {
    target: "seating-guests",
    route: "seating",
    title: "Guest Key",
    body: "Every guest's number is listed here with their name and where they're seated for this occasion. Anyone not yet placed shows a Seat button to place them from this list instead of hunting for an empty seat.",
  },
  // ---------- Wedding Party ----------
  {
    target: "party-list",
    route: "weddingparty",
    title: "Grouped by side",
    body: "Bridesmaids, groomsmen, and everyone else standing up with you, grouped by Bride or Groom." + EVERY_PAGE_REMINDER,
  },
  {
    target: "party-add",
    route: "weddingparty",
    title: "Add a member",
    body: "Role, contact info, duties, and a gift idea — everything about a wedding party member starts here.",
  },
  // ---------- Menu (Food & Drinks) ----------
  {
    target: "menu-occasion",
    route: "menu",
    title: "Reception or Rehearsal",
    body: "Menu items are tracked separately for each occasion. Toggle between them to see a different list." + EVERY_PAGE_REMINDER,
  },
  {
    target: "menu-stats",
    route: "menu",
    title: "Final Menu Cost",
    body: "A running total of every item marked Final for the active occasion — the ones that made the cut, not just tasted.",
  },
  {
    target: "menu-add",
    route: "menu",
    title: "Add a menu item",
    body: "Track cost, quantity, a tasting rating, and whether it's locked in as part of the final menu.",
  },
  {
    target: "menu-list",
    route: "menu",
    title: "Grouped by course",
    body: "Appetizer, Main Course, Dessert, and Beverage, each with their own group. Tap any item to edit it.",
  },
  // ---------- Tasks (Checklist) ----------
  {
    target: "tasks-list",
    route: "tasks",
    title: "Triaged for you",
    body:
      "Tasks sort themselves into three groups: Needs attention (overdue), Coming up (due within" +
      " a week), and Scheduled (everything further out). Tasks that are already Complete or" +
      " Cancelled stay out of all three, they don't need triaging anymore." +
      EVERY_PAGE_REMINDER,
  },
  {
    target: "tasks-list",
    route: "tasks",
    title: "Read a task at a glance",
    body:
      "The ring on the left is colored by priority. The pill shows which occasion the task belongs" +
      " to, or \"General\" if it's not tied to one. An assignee's initials show on the right on" +
      " wider screens.",
  },
  {
    target: "tasks-triage",
    route: "tasks",
    title: "The whole picture, at a glance",
    body: "A quick count of what needs attention right now, what's due tomorrow, and how many active tasks you have in total.",
  },
  {
    target: "tasks-filters",
    route: "tasks",
    title: "Slice by status, priority, or occasion",
    body:
      "Filter this list down to exactly what you're looking for. Filtering to Complete or" +
      " Cancelled switches to a plain list, since triaging by urgency doesn't apply to tasks" +
      " that are already done.",
  },
  {
    target: "tasks-add",
    route: "tasks",
    title: "Add a task",
    body: "Optionally tag a task with an occasion (Engagement, Rehearsal, Reception, and so on), or leave it General.",
  },
  // ---------- Budget ----------
  {
    target: "budget-stats",
    route: "budget",
    title: "The big picture",
    body: "Total budget, total spent, and what's left." + EVERY_PAGE_REMINDER,
  },
  {
    target: "budget-category",
    route: "budget",
    title: "Spending by category",
    body: "See exactly where the money is actually going.",
  },
  {
    target: "budget-chart",
    route: "budget",
    title: "Spending by occasion",
    body: "See how spending breaks down across the engagement, rehearsal, reception, and everything else.",
  },
  {
    target: "budget-add",
    route: "budget",
    title: "Log an expense",
    body: "Optionally tag an expense with a category and an occasion, and the totals above update instantly.",
  },
  // ---------- Shot List ----------
  {
    target: "shotlist-stats",
    route: "shotlist",
    title: "The big picture",
    body: "How many shots you've checked off out of your full list." + EVERY_PAGE_REMINDER,
  },
  {
    target: "shotlist-add",
    route: "shotlist",
    title: "Add a must-have shot",
    body: "Give it a description, a category, and a priority. Attach a reference photo too, so everyone shooting the day knows exactly what you mean.",
  },
  {
    target: "shotlist-list",
    route: "shotlist",
    title: "Grouped by category",
    body: "Check off a shot as it's captured, and see the reference photo right next to its description when one's attached. Tap a shot to edit it.",
  },
  // ---------- Engagement ----------
  {
    target: "occ-profile",
    route: "engagement",
    title: "Set up the engagement party",
    body:
      "Date, time, venue, theme, and budget for the party itself, all editable right here." +
      EVERY_PAGE_REMINDER,
  },
  {
    target: "occ-guests",
    route: "engagement",
    title: "Who's invited",
    body: "Anyone marked as invited to the engagement party from the main Guests screen shows up here.",
  },
  {
    target: "occ-tasks",
    route: "engagement",
    title: "Tasks tagged Engagement",
    body: "Anything on your checklist tagged \"Engagement\" lands here. Tap one to open it, or add more from the Checklist screen.",
  },
  {
    target: "occ-expenses",
    route: "engagement",
    title: "Its own budget",
    body: "Budget, spent, and what's left for the engagement party alone, separate from your overall wedding budget.",
  },
  // ---------- Bridal Shower ----------
  {
    target: "occ-profile",
    route: "bridalshower",
    title: "Set up the bridal shower",
    body:
      "Date, time, venue, theme, and budget for the shower itself, all editable right here." +
      EVERY_PAGE_REMINDER,
  },
  {
    target: "occ-guests",
    route: "bridalshower",
    title: "Who's invited",
    body: "Anyone marked as invited to the bridal shower from the main Guests screen shows up here.",
  },
  {
    target: "occ-tasks",
    route: "bridalshower",
    title: "Tasks tagged Bridal Shower",
    body: "Anything on your checklist tagged \"Bridal Shower\" lands here. Tap one to open it, or add more from the Checklist screen.",
  },
  {
    target: "occ-expenses",
    route: "bridalshower",
    title: "Its own budget",
    body: "Budget, spent, and what's left for the shower alone, separate from your overall wedding budget.",
  },
  // ---------- Bachelorette ----------
  {
    target: "occ-profile",
    route: "bachelorette",
    title: "Set up the bachelorette",
    body:
      "Date, time, venue, theme, and budget for the weekend itself, all editable right here." +
      EVERY_PAGE_REMINDER,
  },
  {
    target: "occ-guests",
    route: "bachelorette",
    title: "Who's coming",
    body: "Anyone marked as invited to the bachelorette from the main Guests screen shows up here.",
  },
  {
    target: "occ-tasks",
    route: "bachelorette",
    title: "Tasks tagged Bachelor(ette)",
    body: "Anything on your checklist tagged \"Bachelor(ette)\" lands here. Tap one to open it, or add more from the Checklist screen.",
  },
  {
    target: "occ-expenses",
    route: "bachelorette",
    title: "Its own budget",
    body: "Budget, spent, and what's left for the bachelorette alone, separate from your overall wedding budget.",
  },
  // ---------- Settings ----------
  {
    target: "settings-demo",
    route: "settings",
    title: "Preview sample data any time",
    body:
      "Switch to sample data here to see a fully populated planner. Switch back to your own data whenever you like, nothing is lost or changed either way." +
      EVERY_PAGE_REMINDER,
  },
  {
    target: "settings-setup",
    route: "settings",
    title: "Lists & Labels",
    body: "Helpers, expense and vendor categories, guest tags, meal options, wedding party roles: every picklist used across the app lives here. Add, rename, or remove any of them.",
  },
  {
    target: "settings-sheets",
    route: "settings",
    title: "It's your data, in your Google Sheet",
    body: "Connect your own Google Sheet and it becomes the backup and single source of truth for your whole wedding plan, synced automatically after that.",
  },
  {
    target: "settings-danger",
    route: "settings",
    title: "A safe Danger Zone",
    body: "Genuinely destructive actions are locked behind two latches you have to tap open first, so a stray tap never erases anything by accident.",
  },
  // ---------- accommodation ----------
  {
    target: "accommodation-stats",
    route: "accommodation",
    title: "The big picture",
    body: "A running count of every booking in the room block." + EVERY_PAGE_REMINDER,
  },
  {
    target: "accommodation-add",
    route: "accommodation",
    title: "Add a booking",
    body: "Track the property name, room number, guest, and check-in and check-out dates and times.",
  },
  {
    target: "accommodation-list",
    route: "accommodation",
    title: "Sorted by property and room",
    body: "Tap any booking to edit it. This defaults to just the wedding's own room block — use the filter above to also show Honeymoon bookings tagged to this same list.",
  },
  // ---------- appointments ----------
  {
    target: "appointments-add",
    route: "appointments",
    title: "Add an appointment",
    body: "Add an appointment for a fitting, tasting, or walkthrough, with a date, time, vendor, and location." + EVERY_PAGE_REMINDER,
  },
  {
    target: "appointments-list",
    route: "appointments",
    title: "Sorted by date and time",
    body: "Every appointment in chronological order. Tap one to see or edit its vendor, time, and location, or to delete it.",
  },
  // ---------- attire ----------
  {
    target: "attire-add",
    route: "attire",
    title: "Add an item",
    body: "Track an outfit, hair trial, makeup, or any other attire item, tagged to a person or role and optionally an occasion." + EVERY_PAGE_REMINDER,
  },
  {
    target: "attire-filters",
    route: "attire",
    title: "Filter by occasion",
    body: "Narrow the list down to items tied to one occasion, or General for anything that applies across the whole wedding.",
  },
  {
    target: "attire-list",
    route: "attire",
    title: "Grouped by person",
    body: "Every item is grouped by who it's for. Tap one to see its details or edit it.",
  },
  // ---------- decor ----------
  {
    target: "decor-stats",
    route: "decor",
    title: "The big picture",
    body: "Total cost across every decor item, plus how many are still To Be Decided, Confirmed, or Cancelled." + EVERY_PAGE_REMINDER,
  },
  {
    target: "decor-add",
    route: "decor",
    title: "Add a decor item",
    body: "Track centerpieces, lighting, linens, and anything else, with cost per unit, quantity, buy or rent, and a vendor if you have one.",
  },
  {
    target: "decor-list",
    route: "decor",
    title: "Grouped by location",
    body: "Items are grouped by where they're going, like Ceremony or Reception. Tap any item to see its full details or edit it.",
  },
  // ---------- flowers ----------
  {
    target: "flowers-stats",
    route: "flowers",
    title: "The big picture",
    body: "How many arrangements you're tracking and the total cost across all of them." + EVERY_PAGE_REMINDER,
  },
  {
    target: "flowers-add",
    route: "flowers",
    title: "Add an arrangement",
    body: "Track a bouquet, centerpiece, or any other arrangement: quantity, cost per unit, florist, status, and what flowers are needed.",
  },
  {
    target: "flowers-list",
    route: "flowers",
    title: "Filter and edit",
    body: "Use the Status chips above to narrow the list down. Tap any arrangement to see its details or edit it.",
  },
  // ---------- itinerary ----------
  {
    target: "schedule-kind",
    route: "itinerary",
    title: "Itinerary or Activities",
    body: "Switch between the day-of run-of-show and guest entertainment. They're tracked as two separate lists, one toggle apart." + EVERY_PAGE_REMINDER,
  },
  {
    target: "schedule-filters",
    route: "itinerary",
    title: "Slice by occasion",
    body: "Narrow the list down to General items or a specific occasion.",
  },
  {
    target: "schedule-add",
    route: "itinerary",
    title: "Add an item",
    body: "Adds to whichever type is selected above — an itinerary item or an activity — with a time, location, and who's in charge.",
  },
  {
    target: "schedule-list",
    route: "itinerary",
    title: "Sorted by time",
    body: "Items for the active type and occasion filter, in time order. Tap one to view or edit it.",
  },
  // ---------- moodboard ----------
  {
    target: "moodboard-add",
    route: "moodboard",
    title: "Paste in inspiration",
    body: "Add a link to any image online, plus an optional caption, to save it here." + EVERY_PAGE_REMINDER,
  },
  {
    target: "moodboard-grid",
    route: "moodboard",
    title: "Your visual board",
    body: "Every image you've added, in one grid. Tap any of them to edit the caption, change the image link, or remove it.",
  },
  // ---------- music ----------
  {
    target: "music-list",
    route: "music",
    title: "Grouped by occasion",
    body: "Songs are grouped by occasion, with General first for anything not tied to one. Each row shows the moment it's for and the artist, tap a song to edit it." + EVERY_PAGE_REMINDER,
  },
  {
    target: "music-add",
    route: "music",
    title: "Add a song",
    body: "Add a song, the moment it plays (like Processional or First Dance), the artist, and an optional occasion tag.",
  },
  // ---------- partygifts ----------
  {
    target: "partygifts-stats",
    route: "partygifts",
    title: "The big picture",
    body: "How many gifts you've got, what they add up to, and how many you've actually given out." + EVERY_PAGE_REMINDER,
  },
  {
    target: "partygifts-add",
    route: "partygifts",
    title: "Add a gift",
    body: "Gifts are tied to a wedding party member, so add your bridesmaids and groomsmen first. Then track an item, cost, status, and notes for each gift here.",
  },
  {
    target: "partygifts-list",
    route: "partygifts",
    title: "Grouped by person",
    body: "Gifts are grouped by wedding party member, since one person can have more than one gift idea. Tap any gift to edit it.",
  },
  // ---------- registry ----------
  {
    target: "registry-stats",
    route: "registry",
    title: "The big picture",
    body: "How many items are on your registry, their total value, and how many have already been purchased." + EVERY_PAGE_REMINDER,
  },
  {
    target: "registry-add",
    route: "registry",
    title: "Add a wish list item",
    body: "Track the store, price, and status of anything you'd love to receive.",
  },
  {
    target: "registry-list",
    route: "registry",
    title: "Track what's been bought",
    body: "Tap any item to edit it. Once someone buys it, mark it Purchased and note who bought it.",
  },
  // ---------- savethedate ----------
  {
    target: "savethedate-cards",
    route: "savethedate",
    title: "Three ready-made card styles",
    body: "Three card styles, filled in automatically from your Wedding profile: both your names, the date, and your venue." + EVERY_PAGE_REMINDER,
  },
  {
    target: "savethedate-progress",
    route: "savethedate",
    title: "Who's gotten theirs",
    body: "See how many Save the Dates have gone out so far. Toggle \"Save the date sent\" per guest on the Guests screen to update this count.",
  },
  // ---------- stationery ----------
  {
    target: "stationery-progress",
    route: "stationery",
    title: "The big picture",
    body: "How many items are fully printed out of your total, shown as a ring that fills in as you go." + EVERY_PAGE_REMINDER,
  },
  {
    target: "stationery-add",
    route: "stationery",
    title: "Add an item",
    body: "Track design status and print status separately for each item, along with quantity and cost.",
  },
  {
    target: "stationery-list",
    route: "stationery",
    title: "Grouped by category",
    body: "Save-the-dates, invitations, thank-yous, and anything else, grouped by category. Tap any item to see or edit its details.",
  },
  // ---------- transportation ----------
  {
    target: "transportation-stats",
    route: "transportation",
    title: "The big picture",
    body: "A running count of every ride you've booked, from airport shuttles to the getaway car." + EVERY_PAGE_REMINDER,
  },
  {
    target: "transportation-add",
    route: "transportation",
    title: "Add a booking",
    body: "Log a pickup and drop-off location, date and time, the vendor, and who the ride is for.",
  },
  {
    target: "transportation-list",
    route: "transportation",
    title: "Sorted by pickup time",
    body: "Every booking in order, earliest pickup first. Tap one to see the full details or edit it.",
  },
  // ---------- vendorquestions ----------
  {
    target: "vendorquestions-add",
    route: "vendorquestions",
    title: "Ask a vendor something",
    body: "Log any question you want to ask a vendor, then come back and fill in their answer once you hear back." + EVERY_PAGE_REMINDER,
  },
  {
    target: "vendorquestions-list",
    route: "vendorquestions",
    title: "Grouped by vendor",
    body: "Every question is grouped under the vendor it's for, with an Open or Answered status and the date you asked. Tap a question to edit it or log the answer.",
  },
  // ---------- giftsreceived ----------
  {
    target: "gifts-stats",
    route: "giftsreceived",
    title: "The big picture",
    body: "How many gifts you've logged, and how many thank-yous you've actually sent out." + EVERY_PAGE_REMINDER,
  },
  {
    target: "gifts-add",
    route: "giftsreceived",
    title: "Log a gift",
    body: "Note who it's from, what it was, and when it arrived.",
  },
  {
    target: "gifts-list",
    route: "giftsreceived",
    title: "Sorted by date, newest first",
    body: "Tap the checkbox to mark a thank-you sent or not sent, or tap a gift itself to edit it.",
  },
  // ---------- honeymoon ----------
  {
    target: "honeymoon-stats",
    route: "honeymoon",
    title: "Your trip, at a glance",
    body: "Set the date and budget above and this updates: what you've budgeted, what you've spent so far, and what's left." + EVERY_PAGE_REMINDER,
  },
  {
    target: "honeymoon-expenses",
    route: "honeymoon",
    title: "Expenses",
    body: "Every expense tagged \"Honeymoon\" from the Budget screen shows up here, newest first. Tap \"Open Budget\" to add one.",
  },
  {
    target: "honeymoon-packing",
    route: "honeymoon",
    title: "Packing List",
    body: "Items tagged \"Honeymoon\" from the Packing List screen. Check them off as you pack right from here.",
  },
  {
    target: "honeymoon-accommodation",
    route: "honeymoon",
    title: "Accommodation",
    body: "Bookings tagged \"Honeymoon\" from the Accommodation screen, with check-in and check-out dates and room number at a glance.",
  },
  // ---------- packing ----------
  {
    target: "packing-stats",
    route: "packing",
    title: "The big picture",
    body: "How many items on your wedding-day packing list are already packed, out of the total." + EVERY_PAGE_REMINDER,
  },
  {
    target: "packing-add",
    route: "packing",
    title: "Add an item",
    body: "Add anything you need to bring on the day, and optionally tag it with a category and who's responsible for packing it.",
  },
  {
    target: "packing-list",
    route: "packing",
    title: "Grouped by category",
    body: "Items are grouped by category with a packed count for each group. Check one off as you pack it, or tap it to edit the item or its assignee.",
  },
  // ---------- speeches ----------
  {
    target: "speeches-list",
    route: "speeches",
    title: "Toasts and readings, in one list",
    body: "Every speech and ceremony reading, in run-of-show order. Tap anyone to edit their notes." + EVERY_PAGE_REMINDER,
  },
  {
    target: "speeches-reorder",
    route: "speeches",
    title: "Reorder with the arrows",
    body: "Use the up and down arrows to move a speaker earlier or later in the lineup — the numbered pill on the left updates to match.",
  },
  {
    target: "speeches-add",
    route: "speeches",
    title: "Add a speech or reading",
    body: "Add the MC, best man, maid of honor, or a ceremony reading — anyone with the floor — and set their role and draft notes.",
  },
  // ---------- vendorcomparison ----------
  {
    target: "vendorcomparison-list",
    route: "vendorcomparison",
    title: "Compare any category, not just venues",
    body: "Venue Comparison is its own richer screen for venues alone. This one's for everything else — dress shops, cakes, photographers, anything you want to weigh side by side — grouped by category here." + EVERY_PAGE_REMINDER,
  },
  {
    target: "vendorcomparison-add",
    route: "vendorcomparison",
    title: "Add a candidate",
    body: "Add every option you're considering in a category, with cost and rating so they're easy to weigh against each other.",
  },
  {
    target: "vendorcomparison-winner",
    route: "vendorcomparison",
    title: "Mark a winner",
    body: "Marking a winner adds that candidate straight to your Vendors list as a new vendor record. Unlike Venue Comparison, there's no single field to fill in here — a wedding has many vendor categories, not just one venue.",
  },
  // ---------- wedding ----------
  {
    target: "wedding-hero",
    route: "wedding",
    title: "Your wedding, at a glance",
    body: "A countdown to your big day, front and center, along with both partners' names once you've entered them below." + EVERY_PAGE_REMINDER,
  },
  {
    target: "wedding-names",
    route: "wedding",
    title: "Start with both names",
    body: "Both partners' names, entered here once — they carry through to the header above and the rest of the app.",
  },
  {
    target: "wedding-profiles",
    route: "wedding",
    title: "A fuller Couple Profile",
    body: "Nickname, age, occupation, hometown, contact details, and culture or religion — a fuller profile for each partner, side by side.",
  },
  {
    target: "wedding-venue",
    route: "wedding",
    title: "Venue",
    body: "Name and address for where it's happening. Already comparing options? Mark a winner on Venue Comparison and it fills in here automatically.",
  },
  // ---------- weddingdayguide ----------
  {
    target: "guide-print",
    route: "weddingdayguide",
    title: "One page, ready to print",
    body: "This pulls together everything already entered elsewhere — your profile, vendors, wedding party, aisle order, and itinerary — into one printable sheet. Tap Print to hand a paper copy to your day-of coordinator or wedding party." + EVERY_PAGE_REMINDER,
  },
  {
    target: "guide-emergency",
    route: "weddingdayguide",
    title: "Emergency contacts",
    body: "Add family members or wedding party leads worth a one-tap call on the day. They print right alongside everything else, so nobody has to go hunting for a phone number in the middle of the wedding.",
  },
  {
    target: "guide-itinerary",
    route: "weddingdayguide",
    title: "The day, hour by hour",
    body: "Every itinerary item tagged for the wedding day itself, sorted by time, with location and who's in charge — pulled straight from Itinerary & Activities so it's always current.",
  },
];

// Whether a route has ANY authored tour content at all, regardless of what's
// currently in the DOM — used to hide PageTourButton on a screen with zero
// STEPS entries instead of letting it open a tour that immediately closes
// itself with nothing shown (a real, confirmed silent no-op bug: several
// Phase 2-7 screens render the button but were never given STEPS entries,
// see TODO.md). Screens that DO have steps still rely on targetExists() at
// tour-open time for the usual "this particular element isn't rendered right
// now" case — this check only catches the zero-content case.
export function routeHasTourSteps(route: Route): boolean {
  return STEPS.some((s) => (s.route ?? "dashboard") === route);
}

export function hasSeenTour(): boolean {
  try {
    return localStorage.getItem(TOUR_SEEN_KEY) === "1";
  } catch {
    return true; // storage blocked (private mode etc.) — don't force the tour
  }
}

function markTourSeen() {
  try {
    localStorage.setItem(TOUR_SEEN_KEY, "1");
  } catch {
    // ignore — worst case the tour reappears next visit
  }
}

function targetExists(key: string): boolean {
  return Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${key}"]`)).some(
    (el) => el.getClientRects().length > 0
  );
}

const CARD_GAP = 16;

export function CoachTour({ onDone }: { onDone: () => void }) {
  const currentRoute = useRoute();
  const [openedRoute] = useState(currentRoute);
  const [pageSteps] = useState<TourStep[]>(() => STEPS.filter((s) => (s.route ?? "dashboard") === openedRoute && targetExists(s.target)));
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [cardTop, setCardTop] = useState<number | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  // The tour is scoped to whichever screen it was opened on. If the user
  // navigates elsewhere while it's up, just close it rather than following
  // them — each screen's coach is its own thing.
  useEffect(() => {
    if (currentRoute !== openedRoute) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentRoute]);

  useEffect(() => {
    if (pageSteps.length === 0) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Drag-to-move: once the user drags the card by its grip, it stays where
  // they put it (dragPos wins over the auto above/below-the-spotlight placement).
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const draggingRef = useRef(false);
  const dragOffset = useRef({ dx: 0, dy: 0 });
  function onGripDown(e: RPointerEvent<HTMLDivElement>) {
    const card = cardRef.current;
    if (!card) return;
    const r = card.getBoundingClientRect();
    dragOffset.current = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onGripMove(e: RPointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    const card = cardRef.current;
    if (!card) return;
    const x = Math.max(6, Math.min(e.clientX - dragOffset.current.dx, window.innerWidth - card.offsetWidth - 6));
    const y = Math.max(6, Math.min(e.clientY - dragOffset.current.dy, window.innerHeight - card.offsetHeight - 6));
    setDragPos({ x, y });
  }
  function onGripUp(e: RPointerEvent<HTMLDivElement>) {
    draggingRef.current = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  }

  useLayoutEffect(() => {
    if (pageSteps.length === 0) return;

    function findTarget() {
      const key = pageSteps[step].target;
      const candidates = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${key}"]`));
      // Mobile and desktop chrome both carry the attribute; only one is
      // actually on screen at a given width — pick whichever has real size.
      return candidates.find((el) => el.getClientRects().length > 0);
    }
    function place() {
      const visible = findTarget();
      setRect(visible ? visible.getBoundingClientRect() : null);
    }
    const target = findTarget();
    if (target) {
      const tall = target.getBoundingClientRect().height > window.innerHeight * 0.55;
      target.scrollIntoView({ block: tall ? "start" : "center", behavior: "auto" });
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [step, pageSteps]);

  // Anchor the card above or below the spotlighted element (whichever side
  // has room) so it never sits on top of the thing it's explaining.
  useLayoutEffect(() => {
    const cardEl = cardRef.current;
    if (!cardEl || !rect) {
      setCardTop(null);
      return;
    }
    const vh = window.innerHeight;
    const cardH = cardEl.offsetHeight;
    const visibleTop = Math.max(rect.top, 0);
    const visibleBottom = Math.min(rect.bottom, vh);
    const spaceBelow = vh - visibleBottom;
    const spaceAbove = visibleTop;
    if (spaceBelow >= cardH + CARD_GAP) {
      setCardTop(visibleBottom + CARD_GAP);
    } else if (spaceAbove >= cardH + CARD_GAP) {
      setCardTop(visibleTop - cardH - CARD_GAP);
    } else {
      setCardTop(Math.max(CARD_GAP, vh - cardH - CARD_GAP));
    }
  }, [rect, step]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function finish() {
    // Any completed coach — on any page — is enough to stop auto-popping
    // the first-run one; it only needs to fire once, ever.
    markTourSeen();
    onDone();
  }

  function next() {
    if (step >= pageSteps.length - 1) finish();
    else setStep((s) => s + 1);
  }

  function prev() {
    setStep((s) => Math.max(0, s - 1));
  }

  if (pageSteps.length === 0) return null;

  const s = pageSteps[step];
  const isLast = step === pageSteps.length - 1;

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label={s.title}>
      <div className="tour__scrim" style={{ background: rect ? "transparent" : undefined }} onClick={finish} />
      {rect && (
        <div
          className="tour__spot"
          style={{ left: rect.left - 6, top: rect.top - 6, width: rect.width + 12, height: rect.height + 12 }}
        />
      )}
      <div
        ref={cardRef}
        className="tour__card"
        style={
          dragPos
            ? { left: dragPos.x, top: dragPos.y, right: "auto", bottom: "auto", transform: "none" }
            : cardTop === null
              ? undefined
              : ({ top: cardTop, bottom: "auto" } as CSSProperties)
        }
      >
        <div
          className="tour__grip"
          onPointerDown={onGripDown}
          onPointerMove={onGripMove}
          onPointerUp={onGripUp}
          title="Drag to move"
          aria-label="Drag to move"
        />
        <div className="tour__dots">
          {pageSteps.map((st, i) => (
            <span key={st.target} className={`tour__dot${i === step ? " tour__dot--on" : ""}`} />
          ))}
        </div>
        <div className="tour__title">{s.title}</div>
        <p className="tour__body">{s.body}</p>
        <div className="tour__actions">
          <button className="btn btn--ghost" onClick={finish}>Skip</button>
          <div className="tour__actions-right">
            {step > 0 && <button className="btn btn--ghost" onClick={prev}>Back</button>}
            <button className="btn btn--primary" onClick={next}>{isLast ? "Got it" : "Next"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
