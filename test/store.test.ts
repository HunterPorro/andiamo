import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, beforeEach, test } from "node:test";
import * as store from "../lib/store";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "andiamo-store-"));
process.env.ANDIAMO_DB_FILE = path.join(dir, "db.json");
delete process.env.SUPABASE_URL;
delete process.env.SUPABASE_ANON_KEY;
// The store resolves its file path on every call, so setting the env here is early enough.

beforeEach(() => fs.rmSync(process.env.ANDIAMO_DB_FILE!, { force: true }));
after(() => fs.rmSync(dir, { recursive: true, force: true }));

test("a fresh database contains the sample trip", async () => {
  const bundle = await store.getBundle("nova27");
  assert.ok(bundle);
  assert.equal(bundle.members.length, 5);
  assert.equal(bundle.polls.length, 2);
  assert.ok(bundle.reservations.length > 0);
  assert.ok(fs.existsSync(process.env.ANDIAMO_DB_FILE!));
});

test("joining a trip records the member and an activity row", async () => {
  const trip = await store.createTrip("  Lisbon long weekend  ");
  assert.equal(trip.name, "Lisbon long weekend");
  const member = await store.saveMember(trip.code, {
    name: "Rosa",
    budgetMin: 3000,
    budgetMax: 1200,
    freeFrom: "2027-06-03",
    freeTo: "2027-06-12",
    blackouts: ["bad", "2027-06-07"],
    length: "1",
    vibes: ["food", "karaoke" as never],
    lodging: "budget",
  });
  assert.ok(member);
  assert.equal(member.budgetMin, 1200, "swapped min and max");
  assert.equal(member.budgetMax, 3000);
  assert.deepEqual(member.blackouts, ["2027-06-07"]);
  assert.deepEqual(member.vibes, ["food"]);
  const bundle = await store.getBundle(trip.code);
  assert.equal(bundle?.activity[0]?.verb, "joined");
});

test("a member without a name is rejected and nothing is written", async () => {
  const trip = await store.createTrip("Empty");
  const member = await store.saveMember(trip.code, { name: "   " } as never);
  assert.equal(member, null);
  assert.equal((await store.getBundle(trip.code))?.members.length, 0);
});

test("arrivals are one per person and validate the airport and time", async () => {
  assert.equal(await store.saveArrival("nova27", { memberId: "sam", airport: "rome", arriveAt: "2027-06-05T10:00" }), null);
  assert.equal(await store.saveArrival("nova27", { memberId: "sam", airport: "FCO", arriveAt: "June 5" }), null);
  await store.saveArrival("nova27", { memberId: "sam", airport: "fco", arriveAt: "2027-06-05T10:00", flight: "ua 40" });
  const bundle = await store.saveArrival("nova27", { memberId: "sam", airport: "CIA", arriveAt: "2027-06-05T11:30" });
  const sams = bundle?.arrivals.filter((row) => row.memberId === "sam") || [];
  assert.equal(sams.length, 1);
  assert.equal(sams[0].airport, "CIA");
});

test("reservations drop unsafe links and an end date before the start", async () => {
  const bundle = await store.addReservation("nova27", {
    kind: "ferry",
    title: "Piraeus to Naxos",
    date: "2027-06-09",
    endDate: "2027-06-01",
    bookedBy: "priya",
    link: "javascript:alert(1)",
  });
  const row = bundle?.reservations.find((r) => r.title === "Piraeus to Naxos");
  assert.ok(row);
  assert.equal(row.link, undefined);
  assert.equal(row.endDate, undefined);
  assert.equal(await store.addReservation("nova27", { title: "No booker", date: "2027-06-09", bookedBy: "nobody" }), null);
});

test("expenses keep their currency and marking a share twice logs once", async () => {
  const bundle = await store.addExpense("nova27", { payerId: "maya", title: "Dinner", amount: 186, currency: "EUR" });
  assert.equal(bundle?.expenses.at(-1)?.currency, "EUR");
  await store.markShare("nova27", "pool-villa", "sam", "outside");
  const again = await store.markShare("nova27", "pool-villa", "sam", "stripe");
  const share = again?.pools.find((p) => p.id === "pool-villa")?.shares.find((s) => s.memberId === "sam");
  assert.equal(share?.method, "outside");
  assert.equal(again?.activity.filter((a) => a.verb === "paid-share" && a.subject === "Naxos villa, 4 nights").length, 1);
});

test("a vote change does not add a second activity row", async () => {
  await store.castVote("nova27", "poll-island", "sam", "milos");
  const bundle = await store.castVote("nova27", "poll-island", "sam", "paros");
  const mine = bundle?.votes.filter((v) => v.pollId === "poll-island" && v.memberId === "sam") || [];
  assert.equal(mine.length, 1);
  assert.equal(mine[0].optionId, "paros");
  assert.equal(bundle?.activity.filter((a) => a.memberId === "sam" && a.verb === "voted").length, 1);
});

test("unknown trip codes return null", async () => {
  assert.equal(await store.getBundle("nope00"), null);
  assert.equal(await store.toggleHeart("nope00", "maya", "city", "rome"), null);
});
