// Coach-mark tour. Each screen has its own short coach, scoped to only what's
// actually rendered there right now — no cross-screen auto-navigation. A step
// spotlights a real, existing element via a `data-tour="<key>"` attribute (see
// Sidebar/TabBar/Header and the various screens).
// The tour needs something to point at, and a real buyer's account starts
// EMPTY. Ported from TrackerA (Life Planner): if the user isn't already in
// demo mode, opening the tour snapshots their real (possibly empty) data,
// swaps the sample in for the duration, and restores the snapshot on close —
// same "memory-only" rule the rest of demo mode already follows, nothing is
// ever written to IndexedDB or pushed to a connected Sheet (suspendSync()
// during the swap belt-and-braces guards the latter). A "Sample data / My
// data" toggle on the card lets the user flip between the two at any point
// mid-tour; for someone who opened the tour already IN demo mode, that same
// toggle drives the real, persistent demo flag instead of a temporary swap.
// "Seen forever" (for the one automatic first-run showing, on the Dashboard)
// persists in plain localStorage — a UI preference, not user data.
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent, type CSSProperties } from "react";
import { useRoute, type Route } from "../router";
import { Segmented } from "./Segmented";
import { IconGrip } from "./icons";
import { isDemo } from "../lib/demo";
import { loadSampleIntoStores, restoreCollections, setDemoMode, snapshotCollections } from "../stores/bootstrap";
import { suspendSync, resumeSync } from "../lib/sync";
import { useSettings } from "../stores/useSettings";
import { buildDemoSettings, type Seed } from "../lib/sample";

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
  // Another data-tour key to click first, IF target isn't already on screen
  // — e.g. a tab/segment button that gates target's visibility, so one tour
  // can flow through every sub-view of a page instead of splitting into a
  // different tour per tab depending on which one happened to be active
  // when it opened (confirmed live: Wedding Party's own two tabs did
  // exactly that before this existed). Left unset for anything not gated
  // behind a sub-view.
  beforeTarget?: string;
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
    target: "dash-soundtrack",
    title: "The soundtrack and the speeches",
    body: "Two credit rolls under the countdown: your Music playlist on the left, your Speeches lineup on the right, each in the exact order you set on its own page. Hover a roll to pause it, tap one to open that page.",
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
    body:
      "One bar for the whole money picture: what's spent, what booked vendors are still owed, and what's" +
      " unallocated. Pledged contributions count as money you can spend too, so they widen the unallocated share.",
  },
  {
    target: "dash-guest-progress",
    title: "Guest list progress",
    body: "Save-the-dates, invitations, RSVPs, and reception seating, each as a simple sent-so-far meter. Tap one to continue where you left off.",
  },
  {
    target: "dash-tasks",
    title: "Coming up",
    body: "The next 30 days across everything with a date: tasks, appointments, reminders, stationery deadlines, transportation pickups, and pre-wedding events, all in one list. Tap one to open it.",
  },
  {
    target: "dash-vendors",
    title: "Vendors needing follow-up",
    body: "Anyone still in Researching or Contacted status shows up here so nobody falls through the cracks.",
  },
  {
    target: "dash-moodboard",
    title: "Moodboard",
    body: "The first 4 images from your Moodboard, same order as the Moodboard screen itself. Tap any one, or View all, to open the full board.",
  },
  {
    target: "dash-preevents",
    title: "Pre & Post-Wedding, always on",
    body:
      "Engagement, Bridal Shower, Bachelor(ette), and Honeymoon each get a tile here — date and spent-of-budget" +
      " at a glance — no matter how far in the past or future they fall. \"Coming up\" above only shows what's" +
      " due in the next 30 days, so a party that already happened (or one that's months out, like the" +
      " honeymoon) would otherwise vanish from the Dashboard entirely. Tap any tile to open that page.",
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
    title: "What each dot means",
    body: "A task's dot is colored by its priority, listed here. Appointments, extra entries, and accommodation check-ins/check-outs each get their own color too.",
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
    target: "vendors-sidebar-badge",
    route: "vendors",
    title: "The same number, in the nav",
    body: "On wider screens, this sits right next to Vendors in the sidebar: how many vendors you're tracking in total, so you can check at a glance without opening this page.",
  },
  {
    target: "vendors-add",
    route: "vendors",
    title: "Add a vendor",
    body: "Track anyone you're considering or have booked — contact info, package notes, cost, what's been paid, and a rating.",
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
    target: "venues-sidebar-badge",
    route: "venues",
    title: "The same number, in the nav",
    body: "On wider screens, this sits right next to Venue Comparison in the sidebar: how many candidate venues you're weighing, so you can check at a glance without opening this page.",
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
    body: "Total guests, RSVP Yes, RSVP Pending, how many still need a seat, and how many seats are still open across every table, for whichever occasion is toggled on." + EVERY_PAGE_REMINDER,
  },
  {
    target: "guests-sidebar-badge",
    route: "guests",
    title: "The same numbers, in the nav",
    body: "On wider screens, this same coming/total (pending) count sits right next to Guests in the sidebar, so you can check where RSVPs stand without opening this page.",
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
    target: "guests-table-filters",
    route: "guests",
    title: "Spot open seats fast",
    body:
      "Tables with an open seat are outlined in green, with the exact seat numbers shown right on the" +
      " header — no need to open the table to check. Filter to show only tables with room or only full" +
      " ones, filter by a guest tag to find the table already mostly seated with, say, Bride Family or" +
      " Couple Friend, or filter to just the tables with children already seated at them.",
  },
  {
    target: "guests-list",
    route: "guests",
    title: "Grouped by table",
    body:
      "Guests are grouped by table for the active occasion, each one tagged with a colored chip for" +
      " whoever's mostly sitting there — sometimes two or three tied chips — so you know at a glance" +
      " where a new guest would fit." +
      " Anyone invited but not yet placed splits into groups by RSVP instead of one undifferentiated" +
      " pile: Needs a seat (attending, with a quick Assign seat button) and Awaiting RSVP sit above" +
      " the tables; Not attending sits below all of them, last, since it needs no seating action at" +
      " all. Tap a guest to edit them, or tap the swap icon next to a seated guest to trade seats" +
      " with anyone else already seated, at this table or any other, right from this list." +
      " The small icon right after each name is a save-the-date toggle, colored in once you've tapped" +
      " it to mark that one sent — no need to open the guest just for that. A mail icon shows up" +
      " too, but only when the invitation hasn't gone out yet.",
  },
  // ---------- Seating ----------
  {
    target: "seating-occasion",
    route: "seating",
    title: "Reception or Rehearsal",
    body: "Two independent floor plans, one toggle apart. Everything below applies to whichever one is selected." + EVERY_PAGE_REMINDER,
  },
  {
    target: "seating-sidebar-badge",
    route: "seating",
    title: "The same numbers, in the nav",
    body: "On wider screens, this sits right next to Seating in the sidebar: how many tables you've set up and how many seats they add up to, combined across Reception and Rehearsal, so you can check your floor plan's size without opening this page.",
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
    body: "Every guest's number is listed here with their name and where they're seated for this occasion. Anyone attending but not yet placed shows a Seat button to place them from this list instead of hunting for an empty seat.",
  },
  // ---------- Wedding Party ----------
  {
    target: "party-tabs",
    route: "weddingparty",
    title: "Two tabs here",
    body: "Wedding Party for everyone standing up with you, and Aisle Order for who walks down the aisle together and in what order — both live on this same page." + EVERY_PAGE_REMINDER,
  },
  {
    target: "party-list",
    route: "weddingparty",
    title: "Grouped by side",
    body: "Bridesmaids, groomsmen, and everyone else standing up with you, grouped by Bride or Groom.",
    beforeTarget: "party-tab-party",
  },
  {
    target: "party-add",
    route: "weddingparty",
    title: "Add a member",
    body: "Role, contact info, duties, and a quick gift idea note — everything about a wedding party member starts here. That gift idea field is just a one-line note, though: for an actual gift to track with a cost and status, and someone can have more than one, head to Wedding Party Gifts instead.",
    beforeTarget: "party-tab-party",
  },
  {
    target: "aisle-add",
    route: "weddingparty",
    title: "Add a position",
    body: "Pick two roles who walk together, like a groomsman and a bridesmaid, or leave the second slot blank for someone walking solo, like the officiant. Pick names from your guest list, or type in anyone not on it yet.",
    beforeTarget: "party-tab-aisle",
  },
  {
    target: "aisle-list",
    route: "weddingparty",
    title: "Reorder with the arrows",
    body: "Use the up and down arrows to move a position earlier or later in the processional — the numbered pill on the left updates to match.",
    beforeTarget: "party-tab-aisle",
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
    title: "All items vs. the final menu",
    body:
      "All Items totals everything under consideration for the active occasion; Final Menu Cost is just the" +
      " ones marked Final, the ones that made the cut, not just tasted. Both occasions' Final Menu Cost combined" +
      " count toward Total Spent on the Budget page automatically.",
  },
  {
    target: "menu-sidebar-badge",
    route: "menu",
    title: "The same numbers, in the nav",
    body: "On wider screens, this sits right next to Food & Drinks in the sidebar: final menu cost versus the cost of every item being considered, both occasions combined, abbreviated to fit (like \"2.6k\") when the numbers get big.",
  },
  {
    target: "menu-related-expenses",
    route: "menu",
    title: "Already on the Budget page",
    body: "Any Catering expense tagged with this same occasion shows up here as a heads-up, so a cost logged both ways doesn't quietly get double-counted.",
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
    target: "tasks-sidebar-badge",
    route: "tasks",
    title: "The same numbers, in the nav",
    body: "On wider screens, this sits right next to Checklist in the sidebar: how many tasks are marked Complete out of your total, so you can check progress without opening this page.",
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
    body:
      "Total budget (tap its icon to jump back to the Wedding page where you set it), what's been pledged" +
      " by contributors, total spent (vendor payments, final menu cost, decor payments, flower payments," +
      " stationery payments, and transportation payments included, not just what you've logged as expenses)," +
      " and what's left. Pledges count toward Remaining too." +
      EVERY_PAGE_REMINDER,
  },
  {
    target: "budget-add",
    route: "budget",
    title: "Log an expense",
    body: "Right at the top so it's easy to find. Optionally tag an expense with a category and an occasion, and the totals above update instantly.",
  },
  {
    target: "budget-sidebar-badge",
    route: "budget",
    title: "The same numbers, in the nav",
    body: "On wider screens, this sits right next to Budget in the sidebar: total spent versus what's available (your budget plus any pledged contributions), abbreviated to fit (like \"2.6k\") when the numbers get big.",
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
    target: "budget-vendor-progress",
    route: "budget",
    title: "Payment progress by vendor",
    body: "What each booked vendor is owed versus what they've actually been paid, at a glance.",
  },
  {
    target: "budget-decor-progress",
    route: "budget",
    title: "Payment progress by decor",
    body: "Same idea, for decor: total cost per item versus what's actually been paid toward it.",
  },
  {
    target: "budget-flowers-progress",
    route: "budget",
    title: "Payment progress by flowers",
    body: "Same idea again, for flowers: total cost per arrangement versus what's actually been paid toward it.",
  },
  {
    target: "budget-stationery-progress",
    route: "budget",
    title: "Payment progress by stationery",
    body: "Same idea once more, for stationery: total cost per item versus what's actually been paid toward it.",
  },
  {
    target: "budget-transportation-progress",
    route: "budget",
    title: "Payment progress by transportation",
    body: "Same idea once more, for transportation: total cost per booking versus what's actually been paid toward it.",
  },
  {
    target: "budget-preevents",
    route: "budget",
    title: "Where the other budgets live",
    body:
      "Engagement, Bridal Shower, Bachelor(ette), and Honeymoon each have their own separate budget — this" +
      " doesn't set it, it just points you to the page that does. Tap one: if a budget's already set you'll" +
      " see spent-of-budget and land on \"Open\"; if not, it says so plainly and takes you straight to \"Set budget.\"",
  },
  {
    target: "budget-contributors",
    route: "budget",
    title: "Contributors",
    body: "Track who's putting money toward the wedding — you two, parents, anyone else. Whatever's pledged here already counts toward the Contributed and Remaining figures up top.",
  },
  {
    target: "budget-filters",
    route: "budget",
    title: "Slice by category or occasion",
    body: "Narrow the Expense Log below down to exactly what you're looking for.",
  },
  {
    target: "budget-expense-log",
    route: "budget",
    title: "Expense Log",
    body:
      "Every expense you've logged, newest first, plus every final Food & Drinks menu item (tagged in as" +
      " Catering) and every decor, flower, stationery, or transportation item with money paid toward it" +
      " (tagged in as Decor, Flowers, Stationery, or Transportation). Tap an expense to edit it, or a tagged" +
      " row to jump to that screen.",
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
    body: "Anyone invited to the engagement party shows up here, whether you invited them from this page or marked them invited on the main Guests screen.",
  },
  {
    target: "occ-guests-invite",
    route: "engagement",
    title: "Invite guests right here",
    body: "Toggle any existing guest onto the engagement party's invite list, or add someone brand new who isn't on your main guest list at all yet — no trip to the Guests screen required.",
  },
  {
    target: "occ-tasks",
    route: "engagement",
    title: "Tasks tagged Engagement",
    body: "Anything on your checklist tagged \"Engagement\" lands here. Tap one to open it on the Checklist screen.",
  },
  {
    target: "occ-tasks-add",
    route: "engagement",
    title: "Add a task without leaving",
    body: "Adds straight to your Checklist, pre-tagged \"Engagement\" — no need to set the occasion by hand afterward.",
  },
  {
    target: "occ-expenses",
    route: "engagement",
    title: "Its own budget",
    body: "Budget, spent, and what's left for the engagement party alone, separate from your overall wedding budget. Tap any expense to edit it right here.",
  },
  {
    target: "occ-expenses-add",
    route: "engagement",
    title: "Log an expense without leaving",
    body: "Adds straight to your Budget, pre-tagged \"Engagement\" — it counts toward both this party's Spent above and your overall Total Spent immediately.",
  },
  {
    target: "engagement-sidebar-badge",
    route: "engagement",
    title: "The same numbers, in the nav",
    body: "Once you've set a budget, this sits right next to Engagement in the sidebar: what's been spent versus that budget, so you can check at a glance without opening this page.",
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
    body: "Anyone invited to the bridal shower shows up here, whether you invited them from this page or marked them invited on the main Guests screen.",
  },
  {
    target: "occ-guests-invite",
    route: "bridalshower",
    title: "Invite guests right here",
    body: "Toggle any existing guest onto the shower's invite list, or add someone brand new who isn't on your main guest list at all yet — no trip to the Guests screen required.",
  },
  {
    target: "occ-tasks",
    route: "bridalshower",
    title: "Tasks tagged Bridal Shower",
    body: "Anything on your checklist tagged \"Bridal Shower\" lands here. Tap one to open it on the Checklist screen.",
  },
  {
    target: "occ-tasks-add",
    route: "bridalshower",
    title: "Add a task without leaving",
    body: "Adds straight to your Checklist, pre-tagged \"Bridal Shower\" — no need to set the occasion by hand afterward.",
  },
  {
    target: "occ-expenses",
    route: "bridalshower",
    title: "Its own budget",
    body: "Budget, spent, and what's left for the shower alone, separate from your overall wedding budget. Tap any expense to edit it right here.",
  },
  {
    target: "occ-expenses-add",
    route: "bridalshower",
    title: "Log an expense without leaving",
    body: "Adds straight to your Budget, pre-tagged \"Bridal Shower\" — it counts toward both this shower's Spent above and your overall Total Spent immediately.",
  },
  {
    target: "bridalshower-sidebar-badge",
    route: "bridalshower",
    title: "The same numbers, in the nav",
    body: "Once you've set a budget, this sits right next to Bridal Shower in the sidebar: what's been spent versus that budget, so you can check at a glance without opening this page.",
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
    body: "Anyone invited to the bachelorette shows up here, whether you invited them from this page or marked them invited on the main Guests screen.",
  },
  {
    target: "occ-guests-invite",
    route: "bachelorette",
    title: "Invite guests right here",
    body: "Toggle any existing guest onto the bachelorette's invite list, or add someone brand new who isn't on your main guest list at all yet — no trip to the Guests screen required.",
  },
  {
    target: "occ-tasks",
    route: "bachelorette",
    title: "Tasks tagged Bachelor(ette)",
    body: "Anything on your checklist tagged \"Bachelor(ette)\" lands here. Tap one to open it on the Checklist screen.",
  },
  {
    target: "occ-tasks-add",
    route: "bachelorette",
    title: "Add a task without leaving",
    body: "Adds straight to your Checklist, pre-tagged \"Bachelor(ette)\" — no need to set the occasion by hand afterward.",
  },
  {
    target: "occ-expenses",
    route: "bachelorette",
    title: "Its own budget",
    body: "Budget, spent, and what's left for the bachelorette alone, separate from your overall wedding budget. Tap any expense to edit it right here.",
  },
  {
    target: "occ-expenses-add",
    route: "bachelorette",
    title: "Log an expense without leaving",
    body: "Adds straight to your Budget, pre-tagged \"Bachelor(ette)\" — it counts toward both this trip's Spent above and your overall Total Spent immediately.",
  },
  {
    target: "bachelorette-sidebar-badge",
    route: "bachelorette",
    title: "The same numbers, in the nav",
    body: "Once you've set a budget, this sits right next to Bachelor(ette) in the sidebar: what's been spent versus that budget, so you can check at a glance without opening this page.",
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
    target: "accommodation-sidebar-badge",
    route: "accommodation",
    title: "The same number, in the nav",
    body: "On wider screens, this sits right next to Accommodation in the sidebar: how many bookings are in the room block, so you can check at a glance without opening this page.",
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
    target: "appointments-sidebar-badge",
    route: "appointments",
    title: "The same number, in the nav",
    body: "On wider screens, this sits right next to Appointments in the sidebar: how many you have scheduled in total, so you can check at a glance without opening this page.",
  },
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
    body:
      "Total cost across every decor item, how much of that is actually paid so far, plus how many are still" +
      " To Be Decided, Confirmed, or Cancelled. Amount paid counts toward Total Spent on the Budget page" +
      " automatically." +
      EVERY_PAGE_REMINDER,
  },
  {
    target: "decor-sidebar-badge",
    route: "decor",
    title: "The same numbers, in the nav",
    body: "On wider screens, this sits right next to Decor in the sidebar: amount paid versus total decor cost, abbreviated to fit (like \"2.6k\") when the numbers get big.",
  },
  {
    target: "decor-add",
    route: "decor",
    title: "Add a decor item",
    body: "Track centerpieces, lighting, linens, and anything else, with cost per unit, quantity, buy or rent, amount paid, and a vendor if you have one.",
  },
  {
    target: "decor-filters",
    route: "decor",
    title: "Slice by status",
    body: "Narrow the list down to To Be Decided, Confirmed, or Cancelled.",
  },
  {
    target: "decor-list",
    route: "decor",
    title: "Grouped by location",
    body:
      "Items are grouped by where they're going, like Ceremony or Reception. Tap any item to see its full" +
      " details or edit it. If it has a photo, tap the thumbnail to see it larger.",
  },
  // ---------- flowers ----------
  {
    target: "flowers-stats",
    route: "flowers",
    title: "The big picture",
    body:
      "How many arrangements you're tracking, total cost across all of them, and how much of that is" +
      " actually paid so far. Amount paid counts toward Total Spent on the Budget page automatically." +
      EVERY_PAGE_REMINDER,
  },
  {
    target: "flowers-sidebar-badge",
    route: "flowers",
    title: "The same numbers, in the nav",
    body: "On wider screens, this sits right next to Flowers in the sidebar: amount paid versus total cost, abbreviated to fit (like \"2.6k\") when the numbers get big.",
  },
  {
    target: "flowers-add",
    route: "flowers",
    title: "Add an arrangement",
    body: "Track a bouquet, centerpiece, or any other arrangement: quantity, cost per unit, amount paid, florist, status, and what flowers are needed.",
  },
  {
    target: "flowers-filters",
    route: "flowers",
    title: "Slice by status",
    body: "Narrow the list down to To Be Decided, Confirmed, or Cancelled.",
  },
  {
    target: "flowers-list",
    route: "flowers",
    title: "Tap to edit",
    body: "Every arrangement you're tracking. Tap any of them to see its details or edit it. If it has a photo, tap the thumbnail to see it larger.",
  },
  // ---------- itinerary ----------
  {
    target: "schedule-kind",
    route: "itinerary",
    title: "Itinerary or Activities",
    body: "Switch between the day-of run-of-show and guest entertainment. They're tracked as two separate lists, one toggle apart — everything else in this tour applies to both, whichever one happens to be showing." + EVERY_PAGE_REMINDER,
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
  {
    target: "moodboard-sidebar-badge",
    route: "moodboard",
    title: "The same count, in the nav",
    body: "On wider screens, this sits right next to Moodboard in the sidebar: how many inspiration images you've saved.",
  },
  // ---------- music ----------
  {
    target: "music-list",
    route: "music",
    title: "Grouped by occasion, in play order",
    body: "Songs are grouped by occasion, with General first for anything not tied to one. Within each group they sit in your play order, numbered. Each row shows the moment it's for and the artist, tap a song to edit it." + EVERY_PAGE_REMINDER,
  },
  {
    target: "music-sidebar-badge",
    route: "music",
    title: "The same number, in the nav",
    body: "On wider screens, this sits right next to Music in the sidebar: how many songs are on the playlist, so you can check at a glance without opening this page.",
  },
  {
    target: "music-reorder",
    route: "music",
    title: "Set the play order",
    body: "The arrows move a song earlier or later within its occasion. The Dashboard's soundtrack credits roll plays back in this exact order.",
  },
  {
    target: "music-add",
    route: "music",
    title: "Add a song",
    body: "Add a song, the moment it plays (like Processional or First Dance), the artist, and an optional occasion tag. New songs land at the end of the play order.",
  },
  {
    target: "music-import",
    route: "music",
    title: "Bring in a whole playlist",
    body: "Got the tracklist in a spreadsheet or a note already? Import it as a .csv or .txt file, or just paste the text — a plain \"song, artist\" list works, and Moment and Occasion columns are picked up too. There's a well-formatted example inside.",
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
    body: "Every gift here picks a real wedding party member from the Wedding Party screen, so add your bridesmaids and groomsmen there first. Then track an item, cost, status, and notes for each gift here — the same person can have more than one.",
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
    target: "registry-sidebar-badge",
    route: "registry",
    title: "The same numbers, in the nav",
    body: "On wider screens, this sits right next to Registry in the sidebar: value purchased so far versus your registry's total value, abbreviated to fit (like \"2.6k\") when the numbers get big.",
  },
  {
    target: "registry-add",
    route: "registry",
    title: "Add a wish list item",
    body: "Track the store, price, and status of anything you'd love to receive.",
  },
  {
    target: "registry-filters",
    route: "registry",
    title: "Slice by status",
    body: "Narrow the list down to Wanted, Reserved, or Purchased.",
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
    target: "stationery-stats",
    route: "stationery",
    title: "Total cost vs. paid so far",
    body: "Design cost plus print cost across every item, and how much of that is actually paid. Amount paid counts toward Total Spent on the Budget page automatically.",
  },
  {
    target: "stationery-sidebar-badge",
    route: "stationery",
    title: "The same numbers, in the nav",
    body: "On wider screens, this sits right next to Stationery in the sidebar: amount paid versus total cost, abbreviated to fit (like \"2.6k\") when the numbers get big.",
  },
  {
    target: "stationery-add",
    route: "stationery",
    title: "Add an item",
    body: "Track design status and print status separately for each item, along with quantity, design cost, print cost per unit, and amount paid.",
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
    body:
      "A running count of every ride you've booked, from airport shuttles to the getaway car, plus total cost" +
      " and what's actually been paid so far." + EVERY_PAGE_REMINDER,
  },
  {
    target: "transportation-sidebar-badge",
    route: "transportation",
    title: "The same numbers, in the nav",
    body: "On wider screens, this sits right next to Transportation in the sidebar: what's been paid versus the total cost (or just a ride count until you log any cost), so you can check at a glance without opening this page.",
  },
  {
    target: "transportation-add",
    route: "transportation",
    title: "Add a booking",
    body: "Log a pickup and drop-off location, date and time, the vendor, cost, and who the ride is for. Amount paid counts toward Total Spent on the Budget page automatically.",
  },
  {
    target: "transportation-list",
    route: "transportation",
    title: "Sorted by pickup time",
    body: "Every booking in order, earliest pickup first. Tap one to see the full details or edit it.",
  },
  // ---------- vendorquestions ----------
  {
    target: "vendorquestions-sidebar-badge",
    route: "vendorquestions",
    title: "The same numbers, in the nav",
    body: "On wider screens, this sits right next to Vendor Questions in the sidebar: how many you've gotten an answer for out of your total, so you can check at a glance without opening this page.",
  },
  {
    target: "vendorquestions-add",
    route: "vendorquestions",
    title: "Ask a vendor something",
    body: "Log any question you want to ask a vendor, then come back and fill in their answer once you hear back." + EVERY_PAGE_REMINDER,
  },
  {
    target: "vendorquestions-filters",
    route: "vendorquestions",
    title: "Slice by status",
    body: "Narrow the list down to just what's still Open or already Answered.",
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
    target: "giftsreceived-sidebar-badge",
    route: "giftsreceived",
    title: "The same numbers, in the nav",
    body: "On wider screens, this sits right next to Gifts & Thank You in the sidebar: how many thank-yous are sent versus gifts logged, so you can check at a glance without opening this page.",
  },
  {
    target: "gifts-add",
    route: "giftsreceived",
    title: "Log a gift",
    body: "Note who it's from (pick straight from your guest list, or type a name), what it was, and when it arrived.",
  },
  {
    target: "gifts-list",
    route: "giftsreceived",
    title: "Sorted by date, newest first",
    body: "Tap the checkbox to mark a thank-you sent or not sent, tap a gift itself (or its pencil icon) to edit it, or the trash icon to remove it.",
  },
  // ---------- honeymoon ----------
  {
    target: "honeymoon-stats",
    route: "honeymoon",
    title: "Your trip, at a glance",
    body: "Set the date and budget above and this updates: what you've budgeted, what you've spent so far, and what's left." + EVERY_PAGE_REMINDER,
  },
  {
    target: "honeymoon-sidebar-badge",
    route: "honeymoon",
    title: "The same numbers, in the nav",
    body: "Once you've set a budget, this sits right next to Honeymoon in the sidebar: what's been spent versus that budget, so you can check at a glance without opening this page.",
  },
  {
    target: "honeymoon-expenses",
    route: "honeymoon",
    title: "Expenses",
    body: "Every expense tagged \"Honeymoon\" shows up here, newest first. Tap one to edit it right here.",
  },
  {
    target: "honeymoon-expenses-add",
    route: "honeymoon",
    title: "Log an expense without leaving",
    body: "Adds straight to your Budget, pre-tagged \"Honeymoon\" — it counts toward both the trip's Spent above and your overall Total Spent immediately.",
  },
  {
    target: "honeymoon-packing",
    route: "honeymoon",
    title: "Packing List",
    body: "Items tagged \"Honeymoon\" from the Packing List screen. Check them off as you pack right from here.",
  },
  {
    target: "honeymoon-accommodation-add",
    route: "honeymoon",
    title: "Add a booking without leaving",
    body: "Opens the real Accommodation form, pre-tagged \"Honeymoon\" — hotel, room, check-in and check-out, right here.",
  },
  {
    target: "honeymoon-accommodation",
    route: "honeymoon",
    title: "Accommodation",
    body: "Bookings tagged \"Honeymoon,\" with check-in and check-out dates and room number at a glance. Tap one to edit it right here.",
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
    body: "Every speech and ceremony reading, in run-of-show order, each showing whether a draft's been started yet. Tap anyone to edit their notes, or use the pencil and trash icons right on the row." + EVERY_PAGE_REMINDER,
  },
  {
    target: "speeches-sidebar-badge",
    route: "speeches",
    title: "The same number, in the nav",
    body: "On wider screens, this sits right next to Speeches in the sidebar: how many toasts and readings are lined up, so you can check at a glance without opening this page.",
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
    body: "Add the MC, best man, maid of honor, or a ceremony reading — anyone with the floor — and set their role and draft notes. The speaker can be picked straight from your guest list instead of retyped.",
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

// Whether a route has any authored tour content at all — used to hide
// PageTourButton (and Sidebar's Coach Tour row) on the couple of routes
// ("more", "privacy") that never got any STEPS entries, instead of leaving a
// live control that opens a tour which immediately self-closes with nothing
// shown. Deliberately NOT DOM-aware, unlike targetExists() below: a route's
// steps might currently be un-renderable (an EmptyState-only screen with no
// data yet), but the tour opening now always loads the sample data first for
// a real user with nothing of their own (see CoachTour below), so every
// authored step will have something to point at by the time it matters. A
// version of this that DID read the DOM used to run straight from a render
// body, which races the commit that puts a freshly-navigated screen's
// targets on the page — reported live as "works on mobile, not desktop" and
// then a flicker once partially fixed. Being a plain STEPS lookup instead
// removes that race entirely rather than papering over its timing.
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

interface WeddingProfileSnapshot {
  partner1Name: string;
  partner2Name: string;
  weddingDate: string;
  weddingTime: string;
  proposalDate: string;
  venueName: string;
  venueAddress: string;
  totalBudget: number;
}

export function CoachTour({ onDone }: { onDone: () => void }) {
  const currentRoute = useRoute();
  const [openedRoute] = useState(currentRoute);
  const [pageSteps, setPageSteps] = useState<TourStep[] | null>(null);
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [cardTop, setCardTop] = useState<number | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  // The tour needs something to point at. A real buyer's account is EMPTY, so
  // if the user isn't already in demo we load the sample data into the stores
  // for the duration of the tour (so every step has a filled card to spotlight)
  // and restore their real, empty data on close.
  const wasDemo = useRef(isDemo());
  const [sampleOn, setSampleOn] = useState(true); // the tour starts populated
  const [dataTick, setDataTick] = useState(0); // bump to re-measure after a toggle

  // A synchronous snapshot of the real user's data, taken before we swap in
  // the sample, so restoring is instant (no async IndexedDB read that could
  // race a StrictMode re-mount and clobber the freshly-loaded sample).
  const realSnap = useRef<{ collections: Seed; settings: WeddingProfileSnapshot } | null>(null);

  function captureReal() {
    const s = useSettings.getState();
    realSnap.current = {
      collections: snapshotCollections(),
      settings: {
        partner1Name: s.partner1Name,
        partner2Name: s.partner2Name,
        weddingDate: s.weddingDate,
        weddingTime: s.weddingTime,
        proposalDate: s.proposalDate,
        venueName: s.venueName,
        venueAddress: s.venueAddress,
        totalBudget: s.totalBudget,
      },
    };
  }
  function restoreReal() {
    const snap = realSnap.current;
    if (!snap) return;
    restoreCollections(snap.collections);
    useSettings.setState(snap.settings);
  }

  // The on-card toggle: flip between the sample data (so the tour has content)
  // and the user's own data. For someone already in demo it drives the real,
  // persistent demo flag (so they can turn demo off right here); for a real
  // user it's a temporary preview reverted when the tour closes.
  function toggleSample(on: boolean) {
    setSampleOn(on);
    if (wasDemo.current) {
      void setDemoMode(on);
    } else if (on) {
      loadSampleIntoStores();
      suspendSync();
    } else {
      restoreReal();
      resumeSync();
    }
    requestAnimationFrame(() => setDataTick((t) => t + 1));
  }

  // The tour is scoped to whichever screen it was opened on. If the user
  // navigates elsewhere while it's up, just close it rather than following
  // them — each screen's coach is its own thing.
  useEffect(() => {
    if (currentRoute !== openedRoute) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentRoute]);

  // Build this page's step list once: only what's actually on screen right
  // now. If the user isn't already in demo, snapshot their (empty) data and
  // load the sample first so every step has a filled card to point at, then
  // poll a few frames for the freshly-rendered targets before deciding which
  // steps survive (loading the sample is a state update away from the DOM
  // actually reflecting it, not instant).
  useLayoutEffect(() => {
    const filled = !wasDemo.current;
    if (filled) { captureReal(); loadSampleIntoStores(); suspendSync(); }

    const relevant = STEPS.filter((s) => (s.route ?? "dashboard") === openedRoute);
    let rafId = 0, cancelled = false, frames = 0;
    // A step survives if its own target is already on screen, OR it names
    // a beforeTarget (e.g. a tab button) that IS on screen and can reveal
    // it with a click once the tour actually gets there — otherwise a step
    // behind a currently-inactive tab would get filtered out right here,
    // before beforeTarget ever gets a chance to click anything.
    const measure = () =>
      relevant.filter((s) => targetExists(s.target) || (s.beforeTarget ? targetExists(s.beforeTarget) : false));
    if (filled) {
      const poll = () => {
        if (cancelled) return;
        const found = measure();
        if (found.length > 0 || frames >= 12) { setPageSteps(found); return; }
        frames++;
        rafId = requestAnimationFrame(poll);
      };
      rafId = requestAnimationFrame(poll);
    } else {
      setPageSteps(measure());
    }
    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Restore the real user's (empty) data when the tour closes. Demo-origin
  // users keep whatever the toggle last set, so only revert for someone who
  // started outside demo.
  useEffect(() => () => { if (!wasDemo.current) { restoreReal(); resumeSync(); } }, []);

  useEffect(() => {
    if (pageSteps && pageSteps.length === 0) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageSteps]);

  // Drag-to-move: once the user drags the card by its grip, it stays where
  // they put it (dragPos wins over the auto above/below-the-spotlight placement).
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
  const draggingRef = useRef(false);
  const dragOffset = useRef({ dx: 0, dy: 0 });
  function onGripDown(e: RPointerEvent<HTMLButtonElement>) {
    const card = cardRef.current;
    if (!card) return;
    const r = card.getBoundingClientRect();
    dragOffset.current = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onGripMove(e: RPointerEvent<HTMLButtonElement>) {
    if (!draggingRef.current) return;
    const card = cardRef.current;
    if (!card) return;
    const x = Math.max(6, Math.min(e.clientX - dragOffset.current.dx, window.innerWidth - card.offsetWidth - 6));
    const y = Math.max(6, Math.min(e.clientY - dragOffset.current.dy, window.innerHeight - card.offsetHeight - 6));
    setDragPos({ x, y });
  }
  function onGripUp(e: RPointerEvent<HTMLButtonElement>) {
    draggingRef.current = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  }

  useLayoutEffect(() => {
    if (!pageSteps || pageSteps.length === 0) return;

    function findByKey(key: string) {
      const candidates = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${key}"]`));
      // Mobile and desktop chrome both carry the attribute; only one is
      // actually on screen at a given width — pick whichever has real size.
      return candidates.find((el) => el.getClientRects().length > 0);
    }
    function findTarget() {
      return findByKey(pageSteps![step].target);
    }
    function place() {
      const visible = findTarget();
      setRect(visible ? visible.getBoundingClientRect() : null);
    }
    function scrollAndPlace() {
      const target = findTarget();
      if (target) {
        const tall = target.getBoundingClientRect().height > window.innerHeight * 0.55;
        target.scrollIntoView({ block: tall ? "start" : "center", behavior: "auto" });
      }
      place();
    }

    let cancelled = false;
    const beforeKey = pageSteps[step].beforeTarget;
    // If this step lives behind a tab (or similar) that isn't showing yet,
    // click that revealer first — same as a real user would — then defer
    // measuring by two frames so React's resulting state update has
    // actually committed and painted before scrollIntoView/getBoundingClientRect
    // run. A single rAF sometimes still lands before that commit; two is the
    // standard, reliable margin for "wait for a just-triggered re-render."
    if (beforeKey && !findTarget()) {
      const revealer = findByKey(beforeKey);
      if (revealer) revealer.click();
      requestAnimationFrame(() => {
        if (cancelled) return;
        requestAnimationFrame(() => {
          if (!cancelled) scrollAndPlace();
        });
      });
    } else {
      scrollAndPlace();
    }

    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      cancelled = true;
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [step, pageSteps, dataTick]);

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
    if (!pageSteps || step >= pageSteps.length - 1) finish();
    else setStep((s) => s + 1);
  }

  function prev() {
    setStep((s) => Math.max(0, s - 1));
  }

  if (!pageSteps || pageSteps.length === 0) return null;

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
        {/* A plain flat bar here read as a stray dash, not a drag handle —
            nothing else in the app uses that shape as a control, so there
            was no prior pattern teaching users to grab it (confirmed live,
            reported twice: "I still see dashes in the tour coach"). A
            proper grip-dots glyph is the universally-recognized affordance
            instead. */}
        <button
          type="button"
          className="tour__grip"
          onPointerDown={onGripDown}
          onPointerMove={onGripMove}
          onPointerUp={onGripUp}
          title="Drag to move"
          aria-label="Drag to move"
        >
          <IconGrip size={16} aria-hidden />
        </button>
        <div className="tour__dots">
          {pageSteps.map((st, i) => (
            // Index, not st.target: more than one step can legitimately
            // share a target (e.g. Tasks' own "Triaged for you" and "Read a
            // task at a glance" both spotlight tasks-list), which made
            // target a non-unique key here — confirmed live as a real
            // React duplicate-key warning, not hypothetical.
            <span key={`${st.target}-${i}`} className={`tour__dot${i === step ? " tour__dot--on" : ""}`} />
          ))}
        </div>
        <div className="tour__title">{s.title}</div>
        <p className="tour__body">{s.body}</p>
        <div className="tour__demo">
          <Segmented
            options={[{ value: "sample", label: "Sample data" }, { value: "mine", label: "My data" }]}
            value={sampleOn ? "sample" : "mine"}
            onChange={(v) => toggleSample(v === "sample")}
          />
        </div>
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
