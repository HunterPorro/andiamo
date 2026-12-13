import { CITIES, cityById, legBetween, type RouteStop } from "./catalog";
import { GUIDE } from "./guide";
import type { Range } from "./types";

/**
 * Every sensible Italy and Greece route, built from the ten stops instead of written by hand.
 * A route keeps the stops in an order you could actually travel: north to south through Italy,
 * one flight to Athens, then the islands along the ferry lines.
 */

export type Tier = "hostel" | "mid" | "boutique";
export type Scope = "both" | "italy" | "greece";
export type Length = 7 | 10 | 14;

export type LegEstimate = {
  from: string;
  to: string;
  mode: "Train" | "Flight" | "Ferry";
  time: string;
  cost: Range;
  book: { label: string; href: string };
};

export type PlannedRoute = {
  /** Stable slug for links, e.g. `rome-3_florence-2_athens-1_naxos-2`. */
  id: string;
  /** The same stops in the `?stops=` format the trip pages read. */
  spec: string;
  name: string;
  scope: Scope;
  nights: number;
  stops: RouteStop[];
  legs: LegEstimate[];
  islands: number;
  /** Changes of bed. Fewer means calmer days. */
  moves: number;
  /** Per person, flights included, in US dollars. */
  price: Record<Tier, Range>;
  parts: Record<Tier, { flights: Range; beds: Range; food: Range; getting: Range }>;
  flyIn: string;
  flyOut: string;
};

const ITALY_NORTH_FIRST = ["cinque", "florence", "rome", "amalfi"];
const ITALY_ROME_FIRST = ["rome", "florence", "amalfi"];
const ISLAND_ORDER = ["mykonos", "paros", "naxos", "santorini", "milos"];
const ITALY = new Set(ITALY_NORTH_FIRST);

/** How much each stop pulls extra nights when there are nights to spare. */
const WEIGHT: Record<string, number> = {
  rome: 3,
  florence: 2,
  cinque: 1,
  amalfi: 3,
  athens: 0.5,
  santorini: 2,
  naxos: 3,
  paros: 2.5,
  milos: 2,
  mykonos: 1.5,
};

const CAP: Record<string, number> = { athens: 2, cinque: 3 };

const FOOD: Record<string, Range> = {
  rome: { lo: 45, hi: 75 },
  florence: { lo: 45, hi: 75 },
  cinque: { lo: 50, hi: 80 },
  amalfi: { lo: 55, hi: 90 },
  athens: { lo: 35, hi: 60 },
  naxos: { lo: 38, hi: 62 },
  paros: { lo: 42, hi: 70 },
  milos: { lo: 42, hi: 70 },
  santorini: { lo: 55, hi: 95 },
  mykonos: { lo: 60, hi: 100 },
};

/** Round-trip or open-jaw economy from the US East Coast in June, per person. */
const FLIGHTS: Record<Scope, Range> = {
  both: { lo: 1000, hi: 1600 },
  italy: { lo: 820, hi: 1350 },
  greece: { lo: 900, hi: 1450 },
};

const AIRPORT: Record<string, string> = {
  rome: "Rome (FCO)",
  florence: "Florence (FLR)",
  cinque: "Pisa (PSA)",
  amalfi: "Naples (NAP)",
  athens: "Athens (ATH)",
  santorini: "Santorini (JTR)",
  mykonos: "Mykonos (JMK)",
  naxos: "Athens (ATH)",
  paros: "Athens (ATH)",
  milos: "Athens (ATH)",
};

function parseRange(text: string): Range {
  const nums = text.match(/\d[\d,]*/g)?.map((n) => Number(n.replace(/,/g, ""))) || [0];
  return { lo: nums[0], hi: nums[1] ?? nums[0] };
}

function add(a: Range, b: Range): Range {
  return { lo: a.lo + b.lo, hi: a.hi + b.hi };
}

function scale(a: Range, n: number): Range {
  return { lo: a.lo * n, hi: a.hi * n };
}

function roundTo(a: Range, step = 10): Range {
  return { lo: Math.round(a.lo / step) * step, hi: Math.round(a.hi / step) * step };
}

function subsets<T>(items: T[]): T[][] {
  const out: T[][] = [];
  for (let mask = 1; mask < 1 << items.length; mask += 1) {
    out.push(items.filter((_, i) => mask & (1 << i)));
  }
  return out;
}

function italyOrder(ids: string[]) {
  const order = ids.includes("cinque") ? ITALY_NORTH_FIRST : ITALY_ROME_FIRST;
  return order.filter((id) => ids.includes(id));
}

/** Spreads the nights: two each, one for Athens on a short trip, the rest by weight. */
function spread(ids: string[], total: number): RouteStop[] | null {
  const nights = ids.map((id) => (id === "athens" ? (total >= 10 ? 2 : 1) : 2));
  let left = total - nights.reduce((s, n) => s + n, 0);
  if (left < 0) return null;
  while (left > 0) {
    let best = -1;
    let bestScore = -1;
    ids.forEach((id, i) => {
      if (nights[i] >= (CAP[id] || 5)) return;
      const score = WEIGHT[id] / nights[i];
      if (score > bestScore) {
        best = i;
        bestScore = score;
      }
    });
    if (best < 0) return null;
    nights[best] += 1;
    left -= 1;
  }
  return ids.map((cityId, i) => ({ cityId, nights: nights[i] }));
}

function legEstimate(from: string, to: string, startDate = "2027-06-05"): LegEstimate {
  const known = legBetween(from, to);
  const fromName = cityById(from)?.name || from;
  const bothItaly = ITALY.has(from) && ITALY.has(to);
  const fromItaly = ITALY.has(from) && !ITALY.has(to);
  const ferry = !bothItaly && !fromItaly;
  const mode: LegEstimate["mode"] = bothItaly ? "Train" : fromItaly ? "Flight" : "Ferry";
  const book = bothItaly
    ? { label: "Trenitalia", href: "https://www.trenitalia.com/en.html" }
    : fromItaly
      ? {
          label: "Google Flights",
          href: `https://www.google.com/travel/flights?q=${encodeURIComponent(`Flights from ${fromName} to Athens on ${startDate}`)}`,
        }
      : { label: "Ferryhopper", href: "https://www.ferryhopper.com/en/" };
  if (known) return { from, to, mode, time: known.time, cost: parseRange(known.cost), book };
  if (bothItaly) {
    const long = (from === "cinque" && to === "amalfi") || (from === "amalfi" && to === "cinque");
    return {
      from,
      to,
      mode,
      time: long ? "A long day, 6–7 hours with a change" : "About 1–3 hours by train",
      cost: long ? { lo: 40, hi: 75 } : { lo: 20, hi: 60 },
      book,
    };
  }
  if (fromItaly) return { from, to, mode, time: "About 2 hours in the air, plus the airport", cost: { lo: 60, hi: 160 }, book };
  const athensLeg = from === "athens";
  return {
    from,
    to,
    mode: ferry ? "Ferry" : mode,
    time: athensLeg ? "About 3–5 hours from Piraeus" : "About 1–3 hours between islands",
    cost: athensLeg ? { lo: 35, hi: 85 } : { lo: 20, hi: 70 },
    book,
  };
}

function nameFor(stops: RouteStop[]) {
  const ids = stops.map((s) => s.cityId);
  const shown = ids.length > 2 ? ids.filter((id) => id !== "athens") : ids;
  const names = shown.map((id) => cityById(id)?.name || id);
  const join = (list: string[]) => (list.length <= 1 ? list.join("") : `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`);
  if (names.length <= 4) return join(names);
  const italy = shown.filter((id) => ITALY.has(id)).map((id) => cityById(id)?.name || id);
  const islands = shown.filter((id) => ISLAND_ORDER.includes(id)).length;
  if (italy.length && islands) return `${italy.join(", ")} and ${islands} islands`;
  return `${names.slice(0, 3).join(", ")} and ${names.length - 3} more`;
}

function build(stops: RouteStop[], scope: Scope): PlannedRoute {
  const ids = stops.map((s) => s.cityId);
  const legs = ids.slice(1).map((to, i) => legEstimate(ids[i], to));
  const nights = stops.reduce((s, x) => s + x.nights, 0);
  const transfer = legs.reduce((sum, leg) => add(sum, leg.cost), { lo: 0, hi: 0 });
  const local = { lo: 8 * nights, hi: 15 * nights };
  const food = stops.reduce((sum, s) => add(sum, scale(FOOD[s.cityId] || { lo: 45, hi: 75 }, s.nights)), { lo: 0, hi: 0 });
  const flights = FLIGHTS[scope];
  const tiers: Tier[] = ["hostel", "mid", "boutique"];
  const parts = {} as PlannedRoute["parts"];
  const price = {} as PlannedRoute["price"];
  tiers.forEach((tier) => {
    const beds = stops.reduce(
      (sum, s) => {
        const daily = GUIDE[s.cityId]?.daily[tier] || "$60–$100";
        return add(sum, scale(parseRange(daily), s.nights));
      },
      { lo: 0, hi: 0 },
    );
    const getting = add(transfer, local);
    parts[tier] = { flights, beds: roundTo(beds), food: roundTo(food), getting: roundTo(getting) };
    price[tier] = roundTo(add(add(add(flights, beds), food), getting), 50);
  });
  const last = ids[ids.length - 1];
  return {
    id: stops.map((s) => `${s.cityId}-${s.nights}`).join("_"),
    spec: stops.map((s) => `${s.cityId}:${s.nights}`).join(","),
    name: nameFor(stops),
    scope,
    nights,
    stops,
    legs,
    islands: ids.filter((id) => ISLAND_ORDER.includes(id)).length,
    moves: stops.length - 1,
    price,
    parts,
    flyIn: AIRPORT[ids[0]] || "Rome (FCO)",
    flyOut: ITALY.has(last) || last === "santorini" || last === "mykonos" ? AIRPORT[last] : "Athens (ATH)",
  };
}

const MAX_STOPS: Record<Length, number> = { 7: 4, 10: 5, 14: 7 };

function generate(): PlannedRoute[] {
  const out: PlannedRoute[] = [];
  const italySets = subsets(ITALY_NORTH_FIRST).map(italyOrder);
  const islandSets = subsets(ISLAND_ORDER);
  const lengths: Length[] = [7, 10, 14];
  for (const length of lengths) {
    const max = MAX_STOPS[length];
    const push = (ids: string[], scope: Scope) => {
      if (ids.length > max) return;
      const stops = spread(ids, length);
      if (stops) out.push(build(stops, scope));
    };
    for (const italy of italySets) {
      if (italy.length >= 2) push(italy, "italy");
      for (const islands of islandSets) push([...italy, "athens", ...islands], "both");
    }
    for (const islands of islandSets) {
      push(["athens", ...islands], "greece");
      // Island-only trips still land in Athens; the night there is optional on longer ones.
      if (islands.length >= 2 && length >= 10) push(islands, "greece");
    }
  }
  const seen = new Set<string>();
  return out.filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)));
}

export const ALL_ROUTES: PlannedRoute[] = generate();

export type RouteFilter = {
  length?: Length | "any";
  scope?: Scope | "any";
  tier: Tier;
  include?: string[];
  maxPrice?: number;
  sort?: "price" | "calm" | "islands";
};

export function filterRoutes(f: RouteFilter): PlannedRoute[] {
  const include = f.include || [];
  const list = ALL_ROUTES.filter(
    (r) =>
      (!f.length || f.length === "any" || r.nights === f.length) &&
      (!f.scope || f.scope === "any" || r.scope === f.scope) &&
      include.every((id) => r.stops.some((s) => s.cityId === id)) &&
      (!f.maxPrice || r.price[f.tier].lo <= f.maxPrice),
  );
  const mid = (r: PlannedRoute) => (r.price[f.tier].lo + r.price[f.tier].hi) / 2;
  const sorters = {
    price: (a: PlannedRoute, b: PlannedRoute) => mid(a) - mid(b),
    // Calm: fewer moves first, then the cheaper of two equally calm trips.
    calm: (a: PlannedRoute, b: PlannedRoute) =>
      a.moves - b.moves || b.nights / b.stops.length - a.nights / a.stops.length || mid(a) - mid(b),
    islands: (a: PlannedRoute, b: PlannedRoute) => b.islands - a.islands || mid(a) - mid(b),
  };
  return list.sort(sorters[f.sort || "price"]);
}

export function routeBySpec(spec: string): PlannedRoute | null {
  const parts = spec.split(",").map((p) => p.split(":"));
  if (!parts.length || parts.some(([id, n]) => !cityById(id) || !Number.isFinite(Number(n)))) return null;
  const known = ALL_ROUTES.find((r) => r.spec === spec);
  if (known) return known;
  const stops = parts.map(([cityId, n]) => ({ cityId, nights: Math.max(1, Math.min(6, Math.round(Number(n)))) }));
  const ids = stops.map((s) => s.cityId);
  const scope: Scope = ids.every((id) => ITALY.has(id)) ? "italy" : ids.some((id) => ITALY.has(id)) ? "both" : "greece";
  return build(stops, scope);
}

export function routeById(id: string): PlannedRoute | null {
  return ALL_ROUTES.find((r) => r.id === id) || null;
}

export const STOP_IDS = CITIES.map((c) => c.id);
