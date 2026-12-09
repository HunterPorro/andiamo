import assert from "node:assert/strict";
import test from "node:test";
import { buildDayCards } from "../lib/days";
import { PACK_DEFAULTS, isPacked, packedCount } from "../lib/packing";
import { demoPolls, demoVotes, nudgeLine, tally } from "../lib/polls";
import type { Member } from "../lib/types";

const stops = [
  { key: "rome", cityId: "rome", name: "Rome", nights: 1, detail: "Arrive" },
  { key: "florence", cityId: "florence", name: "Florence", nights: 1, detail: "Walk" },
  { key: "athens", cityId: "athens", name: "Athens", nights: 1, detail: "Heat" },
  { key: "naxos", cityId: "naxos", name: "Naxos", nights: 1, detail: "Island" },
];

test("day cards have slots and the train, flight, and ferry between cities", () => {
  const days = buildDayCards(stops, "2027-06-05", "Fly home.");
  assert.equal(days.length, 5);
  assert.match(days[0].slots.morning, /Arrive in Rome/);
  assert.equal(days[0].transfer, null);
  assert.equal(days[1].transfer?.mode, "Train");
  assert.match(days[1].transfer?.time || "", /1h 35m/);
  assert.match(days[1].transfer?.cost || "", /\$30/);
  assert.match(days[2].transfer?.mode || "", /Flight/);
  assert.equal(days[3].transfer?.mode, "Ferry");
  assert.match(days[3].transfer?.cost || "", /\$40/);
  for (const day of days) {
    assert.ok(day.slots.morning);
    assert.ok(day.slots.afternoon);
    assert.ok(day.slots.evening);
  }
  assert.equal(days[4].city, "Fly home");
  const longer = buildDayCards(
    [{ key: "florence", cityId: "florence", name: "Florence", nights: 2, detail: "Walk" }],
    "2027-06-07",
  );
  assert.doesNotMatch(longer[1].slots.morning, /Travel in the morning/);
  assert.notEqual(longer[1].slots.morning, longer[1].slots.afternoon);
});

test("a tied poll nudges the person who has not voted", () => {
  const [island] = demoPolls("trip-demo");
  const votes = demoVotes("trip-demo");
  const result = tally(island, votes);
  assert.equal(result.tied, true);
  assert.equal(result.leader, null);
  const members = ["Maya Chen", "Jordan Hale", "Priya Shah", "Alex Rivera", "Sam Okonkwo"].map((name, index) => ({
    id: ["maya", "jordan", "priya", "alex", "sam"][index],
    name,
  })) as Member[];
  assert.match(nudgeLine(island, votes, members), /Sam hasn't voted/);
  assert.match(nudgeLine(island, votes, members), /Apr 24/);
});

test("packing list covers the passport rule and ETIAS", () => {
  const text = PACK_DEFAULTS.map((item) => `${item.title} ${item.detail}`).join(" ");
  assert.match(text, /three months after the day you fly home/);
  assert.match(text, /ETIAS/);
  assert.equal(PACK_DEFAULTS.filter((item) => item.scope === "shared").length > 0, true);
  assert.equal(isPacked([{ id: "1", tripId: "t", itemId: "passport", memberId: "maya" }], "passport", "personal", "maya"), true);
  assert.equal(packedCount([{ id: "1", tripId: "t", itemId: "passport", memberId: "maya" }], "passport", ["maya", "sam"]), 1);
});
