import {
  DESTINATIONS,
  TIER_LABEL,
  TIER_SCALE,
  VIBE_LABEL,
  WINDOW_END,
  WINDOW_START,
  cityById,
  destById,
  legBetween,
  routeById,
  type RouteStop,
} from "./catalog";
import type { Heart, Lodging, Member, Range, Stopover, Vibe } from "./types";

export type PlanDay = { day: string; title: string; detail: string };

export type Cost = {
  flights: Range;
  lodging: Range;
  food: Range;
  transport: Range;
  stopover: Range | null;
  total: Range;
  official: boolean;
};

export function addDays(iso: string, n: number) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}

export function eachDate(start: string, end: string) {
  const out: string[] = [];
  if (!start || !end || start > end) return out;
  for (let d = start; d <= end; d = addDays(d, 1)) out.push(d);
  return out;
}

export function pretty(iso: string) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export const USD_PER_EUR = 1.08;
export const PRICE_NOTE = "Prices researched Dec 2026. They change.";

export function money(n: number) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

export function moneyRange(r: Range) {
  if (r.lo === 0 && r.hi === 0) return "$0";
  return `${money(r.lo)}–${money(r.hi)}`;
}

export function euros(usd: number) {
  return Math.round(usd / USD_PER_EUR);
}

export function moneyEur(n: number) {
  return `${money(n)} (€${euros(n).toLocaleString("en-US")})`;
}

export function moneyRangeEur(r: Range) {
  return `${moneyRange(r)} (€${euros(r.lo).toLocaleString("en-US")}–€${euros(r.hi).toLocaleString("en-US")})`;
}

export function midpoint(r: Range) {
  return Math.round((r.lo + r.hi) / 20) * 10;
}

export function fitAgainst(estimate: number, ceiling: number) {
  const gap = estimate - ceiling;
  if (gap <= 0) return `Fits your ${money(ceiling)} max`;
  return `${money(gap)} over the group limit of ${money(ceiling)}`;
}

export function nightsWord(n: number) {
  return `${n} ${n === 1 ? "night" : "nights"}`;
}

export function costImpact(before: number, after: number) {
  const delta = after - before;
  if (delta === 0) return "Same cost, less rushing.";
  if (delta < 0) return `${money(Math.abs(delta))} less per person.`;
  return `${money(delta)} more per person.`;
}

function r10(n: number) {
  return Math.round(n / 10) * 10;
}

function scaleRange(r: Range, k: number): Range {
  return { lo: r10(r.lo * k), hi: r10(r.hi * k) };
}

export function quote(destId: string, weeks: 1 | 2, lodging: Lodging, stopover: Stopover): Cost {
  const dest = destById(destId)!;
  const parts = weeks === 2 ? dest.w2 : dest.w1;
  const officialTotal = weeks === 2 ? dest.total2 : dest.total1;
  const scale = TIER_SCALE[lodging];
  const base: Cost = {
    flights: dest.flights,
    lodging: lodging === "mid" ? parts.lodging : scaleRange(parts.lodging, scale.stay),
    food: lodging === "mid" ? parts.food : scaleRange(parts.food, scale.food),
    transport: parts.transport,
    stopover: null,
    total: officialTotal,
    official: lodging === "mid",
  };
  if (lodging !== "mid") {
    base.total = {
      lo: r10(base.flights.lo + base.lodging.lo + base.food.lo + base.transport.lo),
      hi: r10(base.flights.hi + base.lodging.hi + base.food.hi + base.transport.hi),
    };
    base.official = false;
  }
  return applyStopover(destId, weeks, base, stopover);
}

function applyStopover(destId: string, weeks: 1 | 2, base: Cost, stopover: Stopover): Cost {
  if (stopover === "none") return base;
  if (stopover === "iceland") {
    const pairs = destId === "italy-greece" || destId === "portugal-spain";
    if (!pairs || weeks !== 2) return base;
    const extra = destId === "italy-greece" ? { lo: 100, hi: 200 } : { lo: 200, hi: 300 };
    return {
      ...base,
      stopover: extra,
      official: false,
      total: { lo: base.total.lo + extra.lo, hi: base.total.hi + extra.hi },
    };
  }
  if (stopover === "copa" && (destId === "peru" || destId === "patagonia")) {
    return {
      ...base,
      stopover: { lo: 50, hi: 50 },
      official: false,
      total: { lo: base.total.lo + 50, hi: base.total.hi + 50 },
    };
  }
  return base;
}

export function stopoverNote(destId: string, weeks: 1 | 2, stopover: Stopover) {
  if (stopover === "none") return null;
  if (stopover === "iceland") {
    if (weeks === 1) return "Iceland on a one-week trip is not worth it. The stop is free in airfare and expensive in days.";
    if (destId !== "italy-greece" && destId !== "portugal-spain") {
      return "Icelandair’s free stopover pairs with Rome or Lisbon, from JFK, EWR, or Boston. It does not fly PHL.";
    }
    return "Three Iceland nights swapped in. Airfare stays about the same (it does not get cheaper). Iceland runs about $110–$190 a day, more than Italy, Greece, or Portugal.";
  }
  if (stopover === "tap") {
    if (destId === "portugal-spain") {
      return "TAP’s free stopover is the right add-on here: up to 10 days in Lisbon or Porto, no extra airfare, from JFK. It does not discount the Spain flights.";
    }
    return "TAP’s free stopover is for Lisbon or Porto, so it belongs on the Portugal + Spain trip.";
  }
  if (stopover === "turkish") {
    return "Turkish Airlines includes one hotel night in Istanbul on many JFK or EWR tickets, if the whole itinerary is on Turkish. Later nights are not free. Confirm the route before you count on it.";
  }
  if (stopover === "copa") {
    if (destId === "peru" || destId === "patagonia") {
      return "Copa’s Panama stopover adds about $50 in taxes and has to be requested when you buy. It fits Peru and Patagonia.";
    }
    return "Copa’s Panama stopover fits Peru and Patagonia, not this route.";
  }
  return null;
}

export function freeDates(member: Member) {
  const blackout = new Set(member.blackouts);
  return eachDate(member.freeFrom, member.freeTo).filter((d) => !blackout.has(d));
}

export function overlapInfo(members: Member[]) {
  const universe = eachDate(WINDOW_START, WINDOW_END);
  if (members.length === 0) return { dates: [] as string[], best: [] as string[], counts: {} as Record<string, number> };
  const sets = members.map((m) => new Set(freeDates(m)));
  const counts: Record<string, number> = {};
  for (const day of universe) counts[day] = sets.filter((s) => s.has(day)).length;
  const dates = universe.filter((d) => counts[d] === members.length);
  const runs: string[][] = [];
  let cur: string[] = [];
  for (const day of dates) {
    if (cur.length === 0 || addDays(cur[cur.length - 1], 1) === day) cur.push(day);
    else {
      runs.push(cur);
      cur = [day];
    }
  }
  if (cur.length) runs.push(cur);
  const best = [...runs].sort((a, b) => b.length - a.length)[0] || [];
  return { dates, best, counts };
}

export function budgetOverlap(members: Member[]) {
  if (members.length === 0) return null;
  const floor = Math.max(...members.map((m) => m.budgetMin));
  const ceiling = Math.min(...members.map((m) => m.budgetMax));
  return { floor, ceiling, ok: floor <= ceiling };
}

/** Round the axis out to the nearest $500 so the ends land on clean ticks. */
export function budgetScale(members: Pick<Member, "budgetMin" | "budgetMax">[]) {
  const low = Math.floor(Math.min(...members.map((m) => m.budgetMin)) / 500) * 500;
  const high = Math.max(low + 1000, Math.ceil(Math.max(...members.map((m) => m.budgetMax)) / 500) * 500);
  const step = high - low > 3000 ? 1000 : 500;
  const ticks: number[] = [];
  for (let n = Math.ceil(low / step) * step; n <= high; n += step) if (n > low) ticks.push(n);
  return { low, high, ticks };
}

export function vibeCounts(members: Member[]) {
  const counts = {} as Record<Vibe, number>;
  (Object.keys(VIBE_LABEL) as Vibe[]).forEach((v) => (counts[v] = 0));
  members.forEach((m) => m.vibes.forEach((v) => (counts[v] += 1)));
  return counts;
}

export function lodgingMode(members: Member[]): Lodging {
  if (members.length === 0) return "mid";
  const counts = new Map<Lodging, number>();
  members.forEach((m) => counts.set(m.lodging, (counts.get(m.lodging) || 0) + 1));
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  if (ranked.length > 1 && ranked[0][1] === ranked[1][1]) return "mid";
  return ranked[0][0];
}

export function chooseWeeks(members: Member[], bestRun: number): 1 | 2 {
  const want2 = members.filter((m) => m.length === "2").length;
  const want1 = members.filter((m) => m.length === "1").length;
  if (bestRun >= 13 && want2 > want1) return 2;
  return 1;
}

export function namesOf(members: Member[]) {
  return members.map((m) => m.name.split(" ")[0]).join(", ");
}

export function heartNames(hearts: Heart[], members: Member[], type: string, id: string) {
  const ids = new Set(hearts.filter((h) => h.targetType === type && h.targetId === id).map((h) => h.memberId));
  return members.filter((m) => ids.has(m.id)).map((m) => m.name.split(" ")[0]);
}

export function yymmdd(iso: string) {
  return iso.slice(2).replace(/-/g, "");
}

export function flightHref(from: string, place: string, start: string, end: string) {
  const q = `Flights from ${from} to ${place} on ${start} through ${end}`;
  return `https://www.google.com/travel/flights?q=${encodeURIComponent(q)}`;
}

export function skyHref(from: string, sky: string, start: string, end: string) {
  return `https://www.skyscanner.com/transport/flights/${from}/${sky}/${yymmdd(start)}/${yymmdd(end)}/`;
}

export function stayHref(kind: "booking" | "airbnb" | "hostel", city: string, start: string, end: string) {
  if (kind === "booking") {
    return `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(city)}&checkin=${start}&checkout=${end}&group_adults=4&no_rooms=2&group_children=0`;
  }
  if (kind === "airbnb") {
    return `https://www.airbnb.com/s/${encodeURIComponent(city)}/homes?checkin=${start}&checkout=${end}&adults=4`;
  }
  return `https://www.hostelworld.com/s?q=${encodeURIComponent(city)}&from=${start}&to=${end}&guests=1`;
}

function scoreDest(destId: string, weeks: 1 | 2, lodging: Lodging, ceiling: number, vibes: Record<Vibe, number>, hearts: number) {
  const cost = quote(destId, weeks, lodging, "none").total;
  let score = 0;
  if (cost.hi <= ceiling) score += 4;
  else if (cost.lo <= ceiling) score += 3;
  else if (cost.lo <= ceiling * 1.25) score += 1;
  else score -= 2;
  const dest = destById(destId)!;
  dest.vibes.forEach((v) => (score += vibes[v] || 0));
  score += hearts * 3;
  return score;
}

/** Stops a trip was started with, checked against the catalog. */
function presetStops(route?: string | null): RouteStop[] | null {
  if (!route) return null;
  const stops: RouteStop[] = [];
  for (const part of route.split(",")) {
    const [cityId, raw] = part.split(":");
    const nights = Math.round(Number(raw));
    if (!cityById(cityId) || !Number.isFinite(nights)) return null;
    stops.push({ cityId, nights: Math.max(1, Math.min(6, nights)) });
  }
  return stops.length ? stops : null;
}

function asPlanStops(stops: RouteStop[]): PlanStop[] {
  return stops.map((stop) => {
    const city = cityById(stop.cityId)!;
    return { key: stop.cityId, cityId: stop.cityId, name: city.name, nights: stop.nights, detail: city.blurb };
  });
}

/**
 * The group's plan from everyone's answers. `route` is the set of stops the trip was started
 * with, when someone picked one on the map; the plan then keeps those stops and prices them.
 */
export function buildPlan(members: Member[], hearts: Heart[], route?: string | null) {
  const preset = presetStops(route);
  const overlap = overlapInfo(members);
  const budget = budgetOverlap(members);
  const lodging = lodgingMode(members);
  const presetNights = preset ? preset.reduce((sum, stop) => sum + stop.nights, 0) : 0;
  const weeks: 1 | 2 = preset ? (presetNights >= 10 ? 2 : 1) : chooseWeeks(members, overlap.best.length);
  const vibes = vibeCounts(members);
  const ceiling = budget ? budget.ceiling : 0;
  const floor = budget ? budget.floor : 0;
  const heartCount: Record<string, number> = {};
  hearts.forEach((h) => {
    if (h.targetType === "itinerary") heartCount[h.targetId] = (heartCount[h.targetId] || 0) + 1;
  });

  const start = overlap.best.length >= 7 ? overlap.best[0] : "2027-06-05";
  const end = addDays(start, preset ? presetNights : weeks === 1 ? 7 : 14);

  if (members.length === 0) {
    return { ...emptyPlan(), customStops: preset ? asPlanStops(preset) : null };
  }

  const ranked = DESTINATIONS.map((d) => ({
    d,
    cost: quote(d.id, weeks, lodging, "none"),
    score: scoreDest(d.id, weeks, lodging, ceiling, vibes, heartCount[d.id] || 0),
  })).sort((a, b) => b.score - a.score || a.cost.total.lo - b.cost.total.lo);

  const italy = ranked.find((r) => r.d.id === "italy-greece")!;
  const topHearts = Math.max(0, ...Object.values(heartCount));
  const italyHearts = heartCount["italy-greece"] || 0;
  const italyFitsLow = italy.cost.total.lo <= ceiling;
  const useItaly = Boolean(preset) || (italyHearts > 0 && italyHearts >= topHearts && italyFitsLow);
  const winner = useItaly ? italy : ranked[0];

  const safePool = ranked.filter((r) => r.cost.total.hi <= ceiling && r.d.id !== winner.d.id);
  const safe = safePool[0] || null;

  const conflicts: string[] = [];
  if (budget && budget.ok && budget.ceiling - budget.floor <= 300) {
    conflicts.push(
      `Written budgets only overlap at ${money(floor)}–${money(ceiling)} per person. A plan above that means someone raises their maximum, on purpose.`,
    );
  }
  if (budget && !budget.ok) {
    conflicts.push(
      `No budget works for everyone yet. The highest minimum is ${money(floor)} and the lowest maximum is ${money(Math.min(...members.map((m) => m.budgetMax)))}.`,
    );
  }
  const want2 = members.filter((m) => m.length === "2");
  if (weeks === 1 && want2.length && overlap.best.length < 13) {
    const span = overlap.best.length
      ? `${pretty(overlap.best[0])}–${pretty(overlap.best[overlap.best.length - 1])} (${overlap.best.length} days)`
      : "no shared run";
    conflicts.push(`${namesOf(want2)} asked for two weeks. Everyone is free ${span}, which only fits one week.`);
  }
  const tiers = new Map<Lodging, Member[]>();
  members.forEach((m) => {
    const list = tiers.get(m.lodging) || [];
    list.push(m);
    tiers.set(m.lodging, list);
  });
  if (tiers.size >= 3) {
    const bits = [...tiers.entries()].map(([tier, people]) => `${TIER_LABEL[tier]} (${namesOf(people)})`);
    conflicts.push(`Lodging votes are split: ${bits.join(", ")}. Prices here use ${TIER_LABEL[lodging].toLowerCase()}, the middle choice.`);
  }
  const pricey = hearts.filter((h) => h.targetId === "santorini" || h.targetId === "mykonos");
  if (!preset && winner.d.id === "italy-greece" && pricey.length && ceiling <= 2200) {
    const who = namesOf(members.filter((m) => pricey.some((h) => h.memberId === m.id)));
    conflicts.push(
      `${who} hearted Santorini or Mykonos. In June those beds are the line item that pushes Plan A over a tight budget. The route below uses Naxos unless you all agree to spend more.`,
    );
  }
  conflicts.push(winner.d.june);

  const tripMid = midpoint(winner.cost.total);
  const saved = italyHearts && winner.d.id === "italy-greece" ? italyHearts : heartCount[winner.d.id] || 0;
  const why = [
    `${winner.d.name} is the trip people saved (${saved} ${saved === 1 ? "heart" : "hearts"}) and it matches the days they asked for.`,
  ];
  if (winner.d.id === "italy-greece") {
    const altMid = midpoint(quote("portugal-spain", weeks, lodging, "none").total);
    why.push(
      tripMid > ceiling
        ? `To close the gap, fly out of New York instead of Philadelphia, or look at Portugal and Spain, the similar trip for about ${moneyEur(altMid)} per person.`
        : `Portugal and Spain is the similar trip for less, about ${moneyEur(altMid)} per person.`,
    );
  }

  let routeId: string | null = null;
  let days: PlanDay[] = [];
  if (preset) {
    days = italyDays(preset, start, hearts, members);
  } else if (winner.d.id === "italy-greece") {
    routeId = weeks === 2 ? (ceiling < 2800 ? "two-openjaw" : "two-classic") : ceiling < 2200 ? "week-value" : "week-classic";
    days = italyDays(routeById(routeId)!.stops, start, hearts, members);
  } else {
    const blocks = weeks === 2 ? winner.d.blocks2 : winner.d.blocks1;
    days = blocks.map((b) => ({ day: b.title, title: b.title, detail: b.detail }));
  }

  const alt = safe;
  const alternativeWhy = alt
    ? `${alt.d.name} stays inside everyone’s maximum. About ${moneyEur(midpoint(alt.cost.total))} per person, and the top of the range is still under ${money(ceiling)}.`
    : "Nothing in the set has a high estimate under everyone’s maximum. The group has to raise a ceiling or shorten the trip.";

  return {
    weeks,
    lodging,
    start,
    end,
    overlapBest: overlap.best,
    budget,
    winnerId: winner.d.id,
    cost: winner.cost,
    why,
    alternativeId: alt?.d.id || null,
    alternativeWhy,
    conflicts,
    routeId,
    days,
    customStops: preset ? asPlanStops(preset) : null,
  };
}

function homeLine(stops: RouteStop[]) {
  const first = cityById(stops[0]?.cityId || "")?.name || "Rome";
  const last = cityById(stops[stops.length - 1]?.cityId || "");
  const out = !last ? "Athens" : last.country === "Greece" && !["santorini", "mykonos"].includes(last.id) ? "Athens" : last.name;
  return `Fly into ${first === "Cinque Terre" ? "Pisa" : first} and home from ${out}. Search New York and Philadelphia. New York has been the cheaper sample.`;
}

function italyDays(stops: RouteStop[], start: string, hearts: Heart[], members: Member[]): PlanDay[] {
  const route = { stops };
  const days: PlanDay[] = [];
  let date = start;
  let n = 1;
  route.stops.forEach((stop, index) => {
    const city = cityById(stop.cityId)!;
    const leg = index === 0 ? null : legBetween(route.stops[index - 1].cityId, stop.cityId);
    for (let night = 0; night < stop.nights; night += 1) {
      const act = city.activities[night % city.activities.length];
      const hearted = hearts.filter((h) => h.targetId === act.id || (night === 0 && h.targetId === city.id));
      const who = namesOf(members.filter((m) => hearted.some((h) => h.memberId === m.id)));
      const bits = [];
      if (night === 0 && leg) bits.push(`${leg.mode}: ${leg.time}. About ${leg.cost} per person. ${leg.tip}`);
      else if (night === 0) bits.push(`Arrive in ${city.name}. ${city.blurb}`);
      bits.push(`${act.name}. ${act.note}`);
      if (who) bits.push(`Hearted by ${who}.`);
      days.push({
        day: `Day ${n}, ${pretty(date)}`,
        title: night === 0 ? city.name : `${city.name}, continued`,
        detail: bits.join(" "),
      });
      date = addDays(date, 1);
      n += 1;
    }
  });
  days.push({
    day: `Day ${n}, ${pretty(date)}`,
    title: "Fly home",
    detail: homeLine(stops),
  });
  return days;
}

function emptyPlan() {
  return {
    weeks: 1 as const,
    lodging: "mid" as Lodging,
    start: "2027-06-05",
    end: "2027-06-12",
    overlapBest: [] as string[],
    budget: null,
    winnerId: "",
    cost: null,
    why: ["The plan shows up once at least one person finishes the survey."],
    alternativeWhy: "",
    alternativeId: null,
    conflicts: [] as string[],
    routeId: null,
    days: [] as PlanDay[],
    customStops: null as PlanStop[] | null,
  };
}

export type BuiltPlan = ReturnType<typeof buildPlan>;

export type PlanStop = {
  key: string;
  cityId: string | null;
  name: string;
  nights: number;
  detail: string;
};

export type ItineraryDay = { date: string; day: string; title: string; detail: string };

export function initialStops(plan: BuiltPlan): PlanStop[] {
  if (plan.customStops?.length) return plan.customStops;
  if (plan.routeId) {
    const route = routeById(plan.routeId);
    if (!route) return [];
    return route.stops.map((stop) => {
      const city = cityById(stop.cityId)!;
      return { key: stop.cityId, cityId: stop.cityId, name: city.name, nights: stop.nights, detail: city.blurb };
    });
  }
  const dest = plan.winnerId ? destById(plan.winnerId) : null;
  if (!dest) return [];
  const blocks = plan.weeks === 2 ? dest.blocks2 : dest.blocks1;
  const each = Math.max(1, Math.round((plan.weeks === 2 ? 14 : 7) / Math.max(1, blocks.length)));
  return blocks.map((block, index) => ({
    key: `block-${index}`,
    cityId: null,
    name: block.title,
    nights: each,
    detail: block.detail,
  }));
}

export function adjustCost(base: Cost, nightRatio: number, cityRatio: number): Cost {
  const stay = Number.isFinite(nightRatio) && nightRatio > 0 ? nightRatio : 1;
  const move = Number.isFinite(cityRatio) && cityRatio > 0 ? cityRatio : 1;
  if (stay === 1 && move === 1) return base;
  const lodging = scaleRange(base.lodging, stay);
  const food = scaleRange(base.food, stay);
  const transport = scaleRange(base.transport, move);
  const extra = base.stopover;
  return {
    ...base,
    lodging,
    food,
    transport,
    official: false,
    total: {
      lo: r10(base.flights.lo + lodging.lo + food.lo + transport.lo + (extra?.lo || 0)),
      hi: r10(base.flights.hi + lodging.hi + food.hi + transport.hi + (extra?.hi || 0)),
    },
  };
}

export function stopsFromQuery(raw: string | undefined, fallback: PlanStop[]): PlanStop[] {
  if (!raw) return fallback;
  const stops: PlanStop[] = [];
  for (const part of raw.split(",")) {
    const [id, nightsRaw] = part.trim().split(":");
    const nights = Math.round(Number(nightsRaw));
    const city = id ? cityById(id) : null;
    if (!city || !Number.isFinite(nights)) return fallback;
    stops.push({
      key: city.id,
      cityId: city.id,
      name: city.name,
      nights: Math.max(1, Math.min(6, nights)),
      detail: city.blurb,
    });
  }
  return stops.length ? stops : fallback;
}

/**
 * The open-jaw sentence for a route: in at the first city, home from the last. A Greek island
 * at the end goes home through Athens, since the ferry back is simpler and cheaper than flying
 * out of the island. Follows the route once someone reorders it.
 */
export function openJawNote(stops: Pick<PlanStop, "name" | "cityId">[]) {
  if (!stops.length) return "Fly in and home from the same airport.";
  const first = stops[0].name;
  const lastStop = stops[stops.length - 1];
  const lastCity = lastStop.cityId ? cityById(lastStop.cityId) : null;
  const island = lastCity?.country === "Greece" && lastCity.id !== "athens";
  const last = island ? "Athens" : lastStop.name;
  if (first === last) return `Fly into ${first} and home from there.`;
  return island ? `Fly into ${first}, then home from ${lastStop.name} through Athens.` : `Fly into ${first}, home from ${last}.`;
}

/** What the last afternoon looks like: the boat back first when the trip ends on an island. */
export function homeDayNote(stops: Pick<PlanStop, "name" | "cityId">[]) {
  if (!stops.length) return "Fly home.";
  const lastStop = stops[stops.length - 1];
  const lastCity = lastStop.cityId ? cityById(lastStop.cityId) : null;
  if (lastCity?.country === "Greece" && lastCity.id !== "athens")
    return `Short morning flight from ${lastStop.name} to Athens, about 45 minutes, then home. Book both on one ticket so a delay is the airline’s problem. The ferry to Piraeus takes 4 to 7 hours and summer winds cancel sailings, so don’t ferry and fly home the same day.`;
  return `Flight home from ${lastStop.name}.`;
}

export function daysFromStops(stops: PlanStop[], start: string, hearts: Heart[], members: Member[], homeNote: string): ItineraryDay[] {
  const days: ItineraryDay[] = [];
  let date = start;
  let n = 1;
  stops.forEach((stop, index) => {
    const city = stop.cityId ? cityById(stop.cityId) : null;
    const prev = index > 0 ? stops[index - 1] : null;
    const leg = city && prev?.cityId ? legBetween(prev.cityId, city.id) : null;
    for (let night = 0; night < stop.nights; night += 1) {
      const act = city ? city.activities[night % city.activities.length] : null;
      const hearted = hearts.filter((h) => (act && h.targetId === act.id) || (night === 0 && h.targetId === stop.cityId));
      const who = namesOf(members.filter((m) => hearted.some((h) => h.memberId === m.id)));
      const bits: string[] = [];
      if (night === 0 && leg) bits.push(`${leg.mode}: ${leg.time}. About ${leg.cost} per person. ${leg.tip}`);
      else if (night === 0 && city) bits.push(`Arrive in ${city.name}. ${city.blurb}`);
      else if (night === 0) bits.push(stop.detail);
      if (act) bits.push(`${act.name}. ${act.note}`);
      else if (night > 0) bits.push(stop.detail);
      if (who) bits.push(`Hearted by ${who}.`);
      days.push({
        date,
        day: `Day ${n}, ${pretty(date)}`,
        title: night === 0 ? stop.name : `${stop.name}, continued`,
        detail: bits.join(" "),
      });
      date = addDays(date, 1);
      n += 1;
    }
  });
  if (stops.length) {
    days.push({
      date,
      day: `Day ${n}, ${pretty(date)}`,
      title: "Fly home",
      detail: homeNote,
    });
  }
  return days;
}

export function suggestEdit(stops: PlanStop[]): { summary: string; stops: PlanStop[] } {
  const next = stops.map((stop) => ({ ...stop }));
  const pricey = next.find((stop) => stop.cityId === "santorini" || stop.cityId === "mykonos");
  if (pricey && pricey.nights > 1) {
    pricey.nights -= 1;
    const cheaper = next.find((stop) => stop.cityId === "naxos" || stop.cityId === "paros" || stop.cityId === "athens");
    if (cheaper) cheaper.nights += 1;
    const landing = cheaper ? ` and give it to ${cheaper.name}` : "";
    return {
      summary: `Take one night off ${pricey.name}${landing}. June beds there are the line that pushes a shared ceiling.`,
      stops: next,
    };
  }
  const longest = [...next].sort((a, b) => b.nights - a.nights)[0];
  const shortest = [...next].sort((a, b) => a.nights - b.nights)[0];
  if (longest && shortest && longest.key !== shortest.key && longest.nights > shortest.nights) {
    const long = next.find((stop) => stop.key === longest.key)!;
    const short = next.find((stop) => stop.key === shortest.key)!;
    long.nights -= 1;
    short.nights += 1;
    return {
      summary: `Give ${short.name} a night from ${long.name}. Same trip, less rushing the short stop.`,
      stops: next,
    };
  }
  if (next.length > 2) {
    const moved = next[next.length - 1];
    const reordered = [next[0], moved, ...next.slice(1, -1)];
    return {
      summary: `Put ${moved.name} earlier so the long transfer is not on the last full day.`,
      stops: reordered,
    };
  }
  return { summary: "The shape already matches the surveys. Keep it.", stops: next };
}

export function buildIcs(title: string, events: { date: string; title: string; detail: string }[]) {
  const esc = (value: string) => value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Andiamo//EN", "CALSCALE:GREGORIAN", `X-WR-CALNAME:${esc(title)}`];
  events.forEach((event, index) => {
    const stamp = event.date.replace(/-/g, "");
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:andiamo-${stamp}-${index}@andiamo`);
    lines.push(`DTSTAMP:${stamp}T120000Z`);
    lines.push(`DTSTART;VALUE=DATE:${stamp}`);
    lines.push(`SUMMARY:${esc(event.title)}`);
    lines.push(`DESCRIPTION:${esc(event.detail)}`);
    lines.push("END:VEVENT");
  });
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function planPrompt(plan: BuiltPlan, members: Member[], hearts: Heart[]) {
  const people = members.map((m) => ({
    name: m.name,
    budget: [m.budgetMin, m.budgetMax],
    free: [m.freeFrom, m.freeTo],
    blackouts: m.blackouts,
    length: m.length,
    vibes: m.vibes,
    lodging: m.lodging,
  }));
  const loved = hearts.map((h) => ({
    by: members.find((m) => m.id === h.memberId)?.name,
    what: h.targetType + ":" + h.targetId,
  }));
  return [
    "Write a short group-trip recommendation for college friends.",
    "Be concrete and kind. Name the money conflict instead of smoothing it over.",
    "Do not invent exact prices. Use only the figures in this JSON, and call them estimates.",
    "Plain prose. No markdown tables. Under 280 words. End with the single decision the group still has to make.",
    JSON.stringify({ people, loved, plan: { ...plan, days: plan.days.slice(0, 8) } }),
  ].join("\n\n");
}
