import { describe, expect, it } from "vitest";
import {
  expenseToRow,
  guestToRow,
  HEADERS,
  roomToRow,
  rowToExpense,
  rowToGuest,
  rowToRoom,
  rowToTask,
  rowToVenueOption,
  rowToVendor,
  rowToWeddingPartyMember,
  TAB,
  taskToRow,
  venueOptionToRow,
  vendorToRow,
  weddingPartyMemberToRow,
} from "../src/lib/schema";
import type { Expense, Guest, Room, Task, Vendor, VenueOption, WeddingPartyMember } from "../src/lib/types";

const task: Task = {
  id: "t1",
  task: "Book florist",
  priority: "High",
  status: "InProgress",
  dueDate: "2025-09-05",
  assignedTo: "Emily Johnson",
  occasion: "Reception",
  notes: "",
  createdAt: "2025-08-01T00:00:00.000Z",
  updatedAt: "2025-08-02T00:00:00.000Z",
};

const expense: Expense = {
  id: "x1",
  date: "2025-09-05",
  amount: 133,
  category: "Venue",
  occasion: "Reception",
  details: "Deposit",
  createdAt: "2025-08-01T00:00:00.000Z",
  updatedAt: "2025-08-02T00:00:00.000Z",
};

const room: Room = {
  id: "room1",
  name: "Head Table",
  shape: "rectangle",
  seats: 8,
  x: 30,
  y: 40,
  occasion: "Reception",
  createdAt: "2025-08-01T00:00:00.000Z",
  updatedAt: "2025-08-02T00:00:00.000Z",
};

const guest: Guest = {
  id: "g1",
  name: "Emily Johnson",
  receptionRoomId: "room1",
  receptionSeatIndex: 2,
  rehearsalRoomId: "",
  rehearsalSeatIndex: -1,
  rsvp: "Yes",
  mealPreference: "Vegetarian",
  guestTag: "Bride Friend",
  isChild: false,
  saveTheDateSent: true,
  invitationSent: true,
  invitedTo: ["Reception", "Rehearsal"],
  phone: "555-1234",
  email: "emily@example.com",
  address: "123 Elm St",
  arrivalTime: "14:30",
  arrived: true,
  notes: "Gluten-free",
  createdAt: "2025-08-01T00:00:00.000Z",
  updatedAt: "2025-08-02T00:00:00.000Z",
};

const vendor: Vendor = {
  id: "v1",
  category: "Photography",
  name: "Golden Hour Studio",
  phone: "555-9876",
  email: "hello@goldenhour.example",
  website: "https://goldenhour.example",
  packageNotes: "8-hour package, 2 shooters",
  cost: 4200,
  totalPaid: 1000,
  status: "Booked",
  rating: 5,
  notes: "",
  createdAt: "2025-08-01T00:00:00.000Z",
  updatedAt: "2025-08-02T00:00:00.000Z",
};

const venueOption: VenueOption = {
  id: "ven1",
  name: "The Foundry",
  photoUrl: "",
  website: "https://thefoundry.example",
  phone: "555-0123",
  email: "events@thefoundry.example",
  address: "42-38 9th St, Long Island City, NY",
  capacity: 200,
  indoorOutdoor: "Indoor",
  exclusiveUse: false,
  venueFee: 3500,
  siteFee: 1500,
  ceremonyFee: 2000,
  receptionFee: 6000,
  setupFee: 800,
  cleanupFee: 2500,
  serviceCharge: 300,
  foodAndDrinks: 4000,
  alcohol: 400,
  cakeCuttingFee: 0,
  isWinner: true,
  notes: "",
  createdAt: "2025-08-01T00:00:00.000Z",
  updatedAt: "2025-08-02T00:00:00.000Z",
};

const weddingPartyMember: WeddingPartyMember = {
  id: "wp1",
  role: "Maid of Honor",
  name: "Sara Black",
  side: "Bride",
  phone: "555-4321",
  email: "sara@example.com",
  duties: "Speech, help with dress",
  giftIdea: "Spa day",
  notes: "",
  guestId: "g1",
  createdAt: "2025-08-01T00:00:00.000Z",
  updatedAt: "2025-08-02T00:00:00.000Z",
};

describe("schema roundtrips", () => {
  it("Task survives toRow/fromRow", () => {
    expect(rowToTask(taskToRow(task))).toEqual(task);
  });

  it("Expense survives toRow/fromRow", () => {
    expect(rowToExpense(expenseToRow(expense))).toEqual(expense);
  });

  it("Room survives toRow/fromRow", () => {
    expect(rowToRoom(roomToRow(room))).toEqual(room);
  });

  it("Guest survives toRow/fromRow", () => {
    expect(rowToGuest(guestToRow(guest))).toEqual(guest);
  });

  it("Vendor survives toRow/fromRow", () => {
    expect(rowToVendor(vendorToRow(vendor))).toEqual(vendor);
  });

  it("VenueOption survives toRow/fromRow", () => {
    expect(rowToVenueOption(venueOptionToRow(venueOption))).toEqual(venueOption);
  });

  it("WeddingPartyMember survives toRow/fromRow", () => {
    expect(rowToWeddingPartyMember(weddingPartyMemberToRow(weddingPartyMember))).toEqual(weddingPartyMember);
  });

  it("falls back to a sensible default when a row is missing optional fields", () => {
    const minimal = rowToTask(["t2", "Untitled"]);
    expect(minimal.priority).toBe("Medium");
    expect(minimal.status).toBe("NotStarted");
  });

  it("a guest row missing seat indices falls back to -1 (unseated), not 0", () => {
    const row = guestToRow(guest);
    row[3] = ""; // blank out receptionSeatIndex
    const parsed = rowToGuest(row);
    expect(parsed.receptionSeatIndex).toBe(-1);
  });

  it("every tab's header list has no duplicate columns", () => {
    for (const tab of Object.values(TAB)) {
      const headers = HEADERS[tab];
      expect(new Set(headers).size).toBe(headers.length);
    }
  });

  it("row width always matches its tab's header width", () => {
    expect(taskToRow(task).length).toBe(HEADERS[TAB.Tasks].length);
    expect(expenseToRow(expense).length).toBe(HEADERS[TAB.Expenses].length);
    expect(roomToRow(room).length).toBe(HEADERS[TAB.Rooms].length);
    expect(guestToRow(guest).length).toBe(HEADERS[TAB.Guests].length);
    expect(vendorToRow(vendor).length).toBe(HEADERS[TAB.Vendors].length);
    expect(venueOptionToRow(venueOption).length).toBe(HEADERS[TAB.VenueOptions].length);
    expect(weddingPartyMemberToRow(weddingPartyMember).length).toBe(HEADERS[TAB.WeddingParty].length);
  });
});
