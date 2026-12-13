import assert from "node:assert/strict";
import test from "node:test";
import { describe, relativeTime, unseen } from "../lib/activity";
import type { ActivityEvent, Member } from "../lib/types";

const members = [{ id: "a", name: "Priya Shah" } as Member];
const event = (
  verb: ActivityEvent["verb"],
  subject: string,
  memberId: string | null = "a",
  at = "2027-01-01T12:00:00Z",
): ActivityEvent => ({
  id: `${verb}-${at}`,
  tripId: "t",
  memberId,
  verb,
  subject,
  at,
});

test("events read as short sentences with first names", () => {
  assert.equal(describe(event("hearted", "city:naxos"), members), "Priya hearted Naxos");
  assert.equal(describe(event("voted", "Which island?"), members), "Priya voted on “Which island?”");
  assert.equal(describe(event("added-reservation", "Rome apartment"), members), "Priya booked Rome apartment");
  assert.equal(describe(event("paid-share", "Villa deposit", null), members), "A payment came through for Villa deposit");
  assert.equal(describe(event("joined", "the trip", "gone"), members), "Someone joined the trip");
});

test("times are relative to now", () => {
  const now = Date.parse("2027-01-01T12:00:00Z");
  assert.equal(relativeTime("2027-01-01T11:59:40Z", now), "just now");
  assert.equal(relativeTime("2027-01-01T11:20:00Z", now), "40 min ago");
  assert.equal(relativeTime("2027-01-01T07:00:00Z", now), "5 h ago");
  assert.equal(relativeTime("2026-12-31T08:00:00Z", now), "yesterday");
  assert.equal(relativeTime("2026-12-20T08:00:00Z", now), "Dec 20");
});

test("only other people's events since the last visit are new", () => {
  const events = [
    event("joined", "the trip", "a", "2027-01-02T00:00:00Z"),
    event("joined", "the trip", "b", "2027-01-02T00:00:00Z"),
    event("joined", "the trip", "b", "2026-12-30T00:00:00Z"),
  ];
  assert.equal(unseen(events, null, "a").length, 0);
  assert.equal(unseen(events, "2027-01-01T00:00:00Z", "a").length, 1);
});
