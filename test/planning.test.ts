import assert from "node:assert/strict";
import test from "node:test";
import { buildDayCards } from "../lib/days";
import { calendarStrip, sampleFares } from "../lib/fares";
import { PACK_DEFAULTS, isPacked, packedCount } from "../lib/packing";
import { demoData } from "../lib/demo";
import { majority, nudgeLine, resultOpen, tally } from "../lib/polls";
import { budgetLine, rankRecs } from "../lib/recs";
import { budgetScale, openJawNote } from "../lib/logic";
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
  const longer = buildDayCards([{ key: "florence", cityId: "florence", name: "Florence", nights: 2, detail: "Walk" }], "2027-06-07");
  assert.doesNotMatch(longer[1].slots.morning, /Travel in the morning/);
  assert.notEqual(longer[1].slots.morning, longer[1].slots.afternoon);
  const rome = buildDayCards([{ key: "rome", cityId: "rome", name: "Rome", nights: 2, detail: "Arrive" }], "2027-06-05");
  assert.notEqual(rome[0].slots.afternoon, rome[1].slots.afternoon);
  assert.notEqual(rome[0].slots.evening, rome[1].slots.evening);
});

test("a tied poll nudges the person who has not voted", () => {
  const { polls, votes } = demoData();
  const island = polls[0];
  const result = tally(island, votes);
  assert.equal(result.tied, true);
  assert.equal(result.leader, null);
  const members = ["Maya Chen", "Jordan Hale", "Priya Shah", "Alex Rivera", "Sam Okonkwo"].map((name, index) => ({
    id: ["maya", "jordan", "priya", "alex", "sam"][index],
    name,
  })) as Member[];
  assert.match(nudgeLine(island, votes, members), /Sam hasn't voted/);
  assert.doesNotMatch(nudgeLine(island, votes, members), /Apr 24/, "the closing date sits in the card label, not the nudge");
  assert.equal(majority(5), 3);
  assert.equal(resultOpen(2, 5, "2027-04-24", "2026-12-09"), false);
  assert.equal(resultOpen(3, 5, "2027-04-24", "2026-12-09"), true);
  const picks = rankRecs([], [], 1800, 600);
  assert.equal(
    picks.some((pick) => pick.id === "como"),
    false,
  );
  assert.equal(budgetLine(35, 600), "Adds about $35 a person. The plan is already $600 over the limit.");
  assert.equal(budgetLine(35, 0), "Adds about $35 a person.");
  assert.doesNotMatch(picks.map((pick) => pick.reasons.join(" ")).join(" "), /tight week|tightest/);
});

test("the searched day on the fare strip matches the cheapest result", () => {
  const fares = sampleFares("PHL", "2027-06-05", "2027-06-13", "ATH");
  const cheapest = Math.min(...fares.map((fare) => fare.price));
  const day = calendarStrip("2027-06-05", cheapest).find((row) => row.date === "2027-06-05");
  assert.equal(cheapest, 860);
  assert.equal(day?.price, cheapest);
});

test("packing list covers the passport rule and ETIAS", () => {
  const text = PACK_DEFAULTS.map((item) => `${item.title} ${item.detail}`).join(" ");
  assert.match(text, /three months after the day you fly home/);
  assert.match(text, /ETIAS/);
  assert.equal(PACK_DEFAULTS.filter((item) => item.scope === "shared").length > 0, true);
  assert.equal(isPacked([{ id: "1", tripId: "t", itemId: "passport", memberId: "maya" }], "passport", "personal", "maya"), true);
  assert.equal(packedCount([{ id: "1", tripId: "t", itemId: "passport", memberId: "maya" }], "passport", ["maya", "sam"]), 1);
});

test("openJawNote follows the route and sends island endings home through Athens", () => {
  assert.equal(openJawNote([]), "Fly in and home from the same airport.");
  assert.equal(
    openJawNote([
      { name: "Rome", cityId: "rome" },
      { name: "Athens", cityId: "athens" },
    ]),
    "Fly into Rome, home from Athens.",
  );
  assert.equal(
    openJawNote([
      { name: "Rome", cityId: "rome" },
      { name: "Naxos", cityId: "naxos" },
    ]),
    "Fly into Rome, then home from Naxos through Athens.",
  );
  assert.equal(openJawNote([{ name: "Lisbon", cityId: null }]), "Fly into Lisbon and home from there.");
});

test("budgetScale rounds the axis out to $500 and picks a readable tick step", () => {
  const narrow = budgetScale([
    { budgetMin: 1600, budgetMax: 2100 },
    { budgetMin: 1750, budgetMax: 2400 },
  ]);
  assert.equal(narrow.low, 1500);
  assert.equal(narrow.high, 2500);
  assert.deepEqual(narrow.ticks, [2000, 2500]);

  const wide = budgetScale([
    { budgetMin: 900, budgetMax: 2000 },
    { budgetMin: 1500, budgetMax: 4200 },
  ]);
  assert.equal(wide.low, 500);
  assert.equal(wide.high, 4500);
  assert.deepEqual(wide.ticks, [1000, 2000, 3000, 4000]);
});

test("stayClash ignores bookings with no city and anything that isn't a stay", async () => {
  const { stayClash } = await import("../lib/reservations");
  const base = { id: "r", tripId: "t", title: "Flat", date: "2027-06-05", endDate: "2027-06-08", bookedBy: "maya", createdAt: "" };
  assert.equal(stayClash({ ...base, kind: "stay", city: "Rome" }, "Florence"), true);
  assert.equal(stayClash({ ...base, kind: "stay", city: " rome " }, "Rome"), false);
  assert.equal(stayClash({ ...base, kind: "stay" }, "Florence"), false);
  assert.equal(stayClash({ ...base, kind: "tour", city: "Rome" }, "Florence"), false);
});

test("the last day flies from the island through Athens rather than ferrying and flying the same day", async () => {
  const { homeDayNote } = await import("../lib/logic");
  assert.match(
    homeDayNote([
      { name: "Rome", cityId: "rome" },
      { name: "Naxos", cityId: "naxos" },
    ]),
    /flight from Naxos to Athens/,
  );
  assert.equal(homeDayNote([{ name: "Lisbon", cityId: "lisbon" }]), "Flight home from Lisbon.");
});

test("each city on the plan has a June high and a sunset to plan the day around", async () => {
  const { CITIES } = await import("../lib/catalog");
  const { juneWeather } = await import("../lib/climate");
  for (const city of CITIES) assert.ok(juneWeather(city.id), `${city.id} has June weather`);
});

test("every stop has a place page with a guide and photos", async () => {
  const { CITIES } = await import("../lib/catalog");
  const { GUIDE } = await import("../lib/guide");
  const { PLACES } = await import("../lib/places");
  for (const city of CITIES) {
    assert.ok(GUIDE[city.id], `${city.id} has a guide`);
    assert.ok(PLACES[city.id]?.gallery.length, `${city.id} has photos`);
  }
});
