import assert from "node:assert/strict";
import test from "node:test";
import { ALL_ROUTES, filterRoutes, routeById, routeBySpec } from "../lib/routes";
import { buildPlan, initialStops } from "../lib/logic";
import { demoData } from "../lib/demo";
import { PHOTO_NAME, stayQuery, stayTier, toStays } from "../lib/stays";

test("there are hundreds of distinct routes, each with matching nights and legs", () => {
  assert.ok(ALL_ROUTES.length > 500);
  assert.equal(new Set(ALL_ROUTES.map((r) => r.id)).size, ALL_ROUTES.length);
  for (const route of ALL_ROUTES) {
    assert.equal(
      route.stops.reduce((sum, s) => sum + s.nights, 0),
      route.nights,
      route.id,
    );
    assert.equal(route.legs.length, route.stops.length - 1, route.id);
    assert.ok(route.price.hostel.lo < route.price.mid.lo && route.price.mid.lo < route.price.boutique.lo, route.id);
    assert.ok(route.price.mid.lo <= route.price.mid.hi, route.id);
  }
});

test("filters keep only routes that match", () => {
  const rows = filterRoutes({ length: 10, scope: "both", tier: "mid", include: ["naxos"] });
  assert.ok(rows.length > 0);
  assert.ok(rows.every((r) => r.nights === 10 && r.scope === "both" && r.stops.some((s) => s.cityId === "naxos")));
  const mids = rows.map((r) => r.price.mid.lo + r.price.mid.hi);
  assert.deepEqual(
    mids,
    [...mids].sort((a, b) => a - b),
  );
});

test("a route can be found again by its spec and id", () => {
  const route = ALL_ROUTES[42];
  assert.equal(routeBySpec(route.spec)?.id, route.id);
  assert.equal(routeById(route.id)?.spec, route.spec);
  assert.equal(routeBySpec("atlantis:3"), null);
});

test("a trip started from a route plans those stops", () => {
  const data = demoData();
  const route = routeBySpec("rome:3,florence:2,athens:1,naxos:4");
  assert.ok(route);
  const plan = buildPlan(data.members, data.hearts, route.spec);
  const stops = initialStops(plan);
  assert.deepEqual(
    stops.map((s) => [s.cityId, s.nights]),
    [
      ["rome", 3],
      ["florence", 2],
      ["athens", 1],
      ["naxos", 4],
    ],
  );
});

test("stays: tiers, queries and Places answers", () => {
  assert.equal(stayTier("boutique"), "boutique");
  assert.equal(stayTier("anything"), "mid");
  assert.equal(stayQuery("Rome", "Italy", "hostel", "Monti"), "hostels in Monti, Rome, Italy");
  assert.ok(PHOTO_NAME.test("places/abc_1/photos/xyz-2"));
  assert.ok(!PHOTO_NAME.test("places/abc/photos/../../v1/secret"));
  const cards = toStays({
    places: [
      {
        id: "p1",
        displayName: { text: "Hotel Monti" },
        formattedAddress: "Via Panisperna, Rome",
        rating: 4.6,
        userRatingCount: 812,
        priceLevel: "PRICE_LEVEL_MODERATE",
        googleMapsUri: "https://maps.google.com/?cid=1",
        photos: [{ name: "places/p1/photos/a1", authorAttributions: [{ displayName: "Ana", uri: "https://maps.google.com/u/1" }] }],
      },
      { displayName: { text: "No id" } },
    ],
  });
  assert.equal(cards.length, 1);
  assert.equal(cards[0].price, "$$");
  assert.equal(cards[0].photo?.src, "/api/stays/photo?name=places%2Fp1%2Fphotos%2Fa1");
  assert.equal(cards[0].photo?.credit[0].name, "Ana");
  assert.deepEqual(toStays(null), []);
});
