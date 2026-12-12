import assert from "node:assert/strict";
import test from "node:test";
import { nightsOf, reservationsOn, sortReservations, unbookedNights } from "../lib/reservations";
import type { Reservation } from "../lib/types";

const booking = (title: string, kind: Reservation["kind"], date: string, endDate?: string): Reservation => ({
  id: title,
  tripId: "t",
  kind,
  title,
  date,
  endDate,
  bookedBy: "a",
  createdAt: "",
});

const rome = booking("Rome apartment", "stay", "2027-06-05", "2027-06-08");
const colosseum = booking("Colosseum", "tour", "2027-06-06");
const train = booking("Train to Florence", "train", "2027-06-08");

test("a stay counts nights the way a hotel does", () => {
  assert.equal(nightsOf(rome), 3);
  assert.equal(nightsOf(colosseum), 0);
  assert.deepEqual(reservationsOn([rome], "2027-06-07"), [rome]);
  assert.deepEqual(reservationsOn([rome], "2027-06-08"), []);
});

test("day lookups include single-day bookings and sort by date", () => {
  const all = [train, colosseum, rome];
  assert.deepEqual(
    reservationsOn(all, "2027-06-06").map((row) => row.title),
    ["Colosseum", "Rome apartment"],
  );
  assert.deepEqual(
    sortReservations(all).map((row) => row.title),
    ["Rome apartment", "Colosseum", "Train to Florence"],
  );
});

test("nights without a stay are listed so the group can see the gaps", () => {
  assert.deepEqual(unbookedNights([rome, colosseum], "2027-06-05", "2027-06-10"), ["2027-06-08", "2027-06-09"]);
});
