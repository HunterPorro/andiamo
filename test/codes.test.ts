import assert from "node:assert/strict";
import test from "node:test";
import { routeCodes, stopCode } from "../lib/codes";

test("known stops use their airport code and others fall back to letters", () => {
  assert.equal(stopCode({ cityId: "naxos", name: "Naxos" }), "JNX");
  assert.equal(stopCode({ cityId: "unknown", name: "Lake Bled" }), "LAK");
});

test("a route starts and ends at home and folds long middles", () => {
  const stops = ["rome", "florence", "athens"].map((cityId) => ({ cityId, name: cityId }));
  assert.deepEqual(routeCodes(stops), ["PHL", "ROM", "FLR", "ATH", "PHL"]);
  const long = ["rome", "florence", "cinque", "amalfi", "athens", "naxos"].map((cityId) => ({ cityId, name: cityId }));
  assert.deepEqual(routeCodes(long, "JFK", 4), ["JFK", "ROM", "FLR", "…", "JNX", "JFK"]);
});
