import assert from "node:assert/strict";
import test from "node:test";
import { arrivalBoard, clock, localMinutes, waitLabel } from "../lib/arrivals";
import type { Arrival, Member } from "../lib/types";

const member = (id: string, name: string) => ({ id, name }) as Member;
const members = [member("a", "Ana"), member("b", "Ben"), member("c", "Cal"), member("d", "Dee")];
const landing = (memberId: string, airport: string, arriveAt: string): Arrival => ({
  id: memberId,
  tripId: "t",
  memberId,
  airport,
  arriveAt,
  flight: "",
  origin: "",
  createdAt: "",
});

test("people landing within the window at one airport are grouped", () => {
  const board = arrivalBoard(members, [
    landing("b", "FCO", "2027-06-05T09:05"),
    landing("a", "FCO", "2027-06-05T08:10"),
    landing("c", "FCO", "2027-06-05T13:40"),
  ]);
  assert.deepEqual(
    board.landing.map((row) => row.memberId),
    ["a", "b", "c"],
  );
  assert.equal(board.meetups.length, 1);
  assert.deepEqual(
    board.meetups[0].arrivals.map((row) => row.memberId),
    ["a", "b"],
  );
  assert.equal(board.meetups[0].waitMinutes, 55);
  assert.deepEqual(
    board.solo.map((row) => row.memberId),
    ["c"],
  );
  assert.deepEqual(
    board.missing.map((row) => row.id),
    ["d"],
  );
});

test("the window is measured from the first person, not chained", () => {
  const board = arrivalBoard(members, [
    landing("a", "FCO", "2027-06-05T08:00"),
    landing("b", "FCO", "2027-06-05T09:00"),
    landing("c", "FCO", "2027-06-05T10:00"),
  ]);
  assert.deepEqual(
    board.meetups[0].arrivals.map((row) => row.memberId),
    ["a", "b"],
  );
  assert.deepEqual(
    board.solo.map((row) => row.memberId),
    ["c"],
  );
});

test("different airports never meet, and a removed member's flight is ignored", () => {
  const board = arrivalBoard(members.slice(0, 2), [
    landing("a", "FCO", "2027-06-05T08:00"),
    landing("b", "CIA", "2027-06-05T08:20"),
    landing("z", "FCO", "2027-06-05T08:30"),
  ]);
  assert.equal(board.meetups.length, 0);
  assert.equal(board.solo.length, 2);
});

test("times read as a clock and waits read in hours", () => {
  assert.equal(clock("2027-06-05T08:10"), "8:10 AM");
  assert.equal(clock("2027-06-05T00:05"), "12:05 AM");
  assert.equal(clock("2027-06-05T13:40"), "1:40 PM");
  assert.equal(waitLabel(55), "55 min");
  assert.equal(waitLabel(120), "2 h");
  assert.equal(waitLabel(95), "1 h 35 min");
  assert.equal(localMinutes("2027-06-06T00:30") - localMinutes("2027-06-05T23:50"), 40);
});
