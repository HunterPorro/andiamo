import assert from "node:assert/strict";
import test from "node:test";
import { demoData } from "../lib/demo";
import { todosFor } from "../lib/todo";
import type { Bundle } from "../lib/types";

function sampleBundle(): Bundle {
  const data = demoData();
  return {
    trip: data.trips[0],
    members: data.members,
    hearts: data.hearts,
    checks: [],
    pools: data.pools,
    expenses: data.expenses,
    planItems: [],
    polls: data.polls,
    votes: data.votes,
    packItems: [],
    packChecks: data.packChecks,
    settings: null,
    arrivals: data.arrivals,
    reservations: data.reservations,
    activity: data.activity,
  };
}

test("without a name picked, only the group's gaps show", () => {
  const todos = todosFor(sampleBundle(), null, "2027-01-10");
  assert.ok(todos.every((todo) => !todo.mine));
});

test("unpaid shares come first by due date and are marked overdue once the date passes", () => {
  const bundle = sampleBundle();
  const me = bundle.members[0];
  const pool = {
    id: "p1",
    tripId: bundle.trip.id,
    title: "Ferry",
    kind: "ferry" as const,
    total: 400,
    due: "2027-01-05",
    shares: [{ memberId: me.id, amount: 80, status: "pending" as const }],
    createdAt: "",
  };
  bundle.pools = [pool];
  const todos = todosFor(bundle, me, "2027-01-10");
  assert.equal(todos[0].id, "pay-p1");
  assert.equal(todos[0].overdue, true);
  assert.match(todos[0].title, /\$80 for Ferry/);
});

test("someone with no flight added is asked for it, and a paid share drops off", () => {
  const bundle = sampleBundle();
  const me = bundle.members[0];
  bundle.arrivals = bundle.arrivals.filter((row) => row.memberId !== me.id);
  bundle.pools = bundle.pools.map((pool) => ({
    ...pool,
    shares: pool.shares.map((share) => (share.memberId === me.id ? { ...share, status: "paid" as const } : share)),
  }));
  const ids = todosFor(bundle, me, "2027-01-10").map((todo) => todo.id);
  assert.ok(ids.includes("arrival"));
  assert.ok(!ids.some((id) => id.startsWith("pay-")));
});

test("nights with no stay booked show as one group item", () => {
  const bundle = sampleBundle();
  bundle.reservations = [];
  const beds = todosFor(bundle, null, "2027-01-10").find((todo) => todo.id === "beds");
  assert.ok(beds);
  assert.match(beds.title, /Book beds for \d+ nights/);
});

test("a stay booked in one city on a night the plan spends elsewhere shows as one item", () => {
  const bundle = sampleBundle();
  const todos = todosFor(bundle, null, "2027-01-10").filter((todo) => todo.id.startsWith("clash-"));
  assert.equal(todos.length, 1);
  assert.match(todos[0].detail, /Booked in Rome on Jun 7, when the plan has Florence/);
});
