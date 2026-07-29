# Wedding Planner

A static, phone-first PWA for one couple planning their own single wedding.
Track your checklist, budget, vendors, venue options, guest list, seating
chart, and wedding party — all synced to a Google Sheet that lives in **your
own** Google Drive. No account, no backend, no server of ours.

## Features

- **Dashboard** — a countdown to your wedding day, checklist completion,
  budget spent/remaining, RSVP counts, and charts across spending, checklist
  status, and vendor booking progress.
- **Calendar** — a month view with a dot on any day a checklist task is due
  (colored by priority), plus a marker on your wedding day itself.
- **Wedding** — the couple's core details: both partners' names, date and
  time, venue, and total budget, with a countdown at the top.
- **Checklist** — every task in one list, triaged into Needs attention /
  Coming up / Scheduled, filterable by occasion (Engagement, Rehearsal,
  Reception, Wedding Day, and more).
- **Budget** — total budget vs. actual spend, a spend-by-category donut, a
  spend-by-occasion bar chart, and a full expense log.
- **Vendors** — every vendor you're considering or have booked, grouped by
  category, with cost, deposit, status, and rating.
- **Venue Comparison** — a card-per-venue grid to weigh candidates side by
  side; marking a winner fills in your wedding profile's venue automatically.
- **Guests** — RSVP, meal preference, guest tags, and which occasions each
  guest is invited to.
- **Seating** — two independent floor plans (Reception and Rehearsal): create
  tables, drag them into place, and assign guests to individual seats.
- **Wedding Party** — everyone standing up with you, grouped by side, with
  role, contact info, and duties.
- Fully usable offline. Optionally connects to Google Sheets so your data
  lives in your own Drive, on every device.

## Getting started

```
npm install
npm run dev
```

Opens on `http://localhost:5522`. The app works immediately with sample
data — nothing to configure to try it out.

## Connecting Google Sheets (optional)

1. Create a Google OAuth **Web** client ID in Google Cloud Console.
2. `cp .env.example .env` and fill in `VITE_GOOGLE_CLIENT_ID` and
   `VITE_ACCESS_CODES`.
3. Declare the `drive.file` scope on the OAuth consent screen's Data Access page —
   see `CLAUDE.md` for why this step is easy to miss and what it looks like when you
   do.
4. In-app: Settings → enter an access code → Connect Google.

## Tech

Vite + React + TypeScript, Zustand, IndexedDB (`idb`), hand-written CSS (no
Tailwind/UI kit), CSS-only charts (no chart library), Google Identity Services +
raw Sheets REST (no `gapi`).

See `CLAUDE.md` for the full architecture map and the reasoning behind the sync
engine's design.
