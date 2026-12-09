import Link from "next/link";
import {
  addDays,
  adjustCost,
  buildPlan,
  daysFromStops,
  fitAgainst,
  initialStops,
  midpoint,
  moneyEur,
  moneyRangeEur,
  nightsWord,
  pretty,
  PRICE_NOTE,
  stopsFromQuery,
} from "@/lib/logic";
import { destById } from "@/lib/catalog";
import type { Bundle } from "@/lib/types";
import type { Cost } from "@/lib/logic";

export function ItineraryView({ bundle, stopsQuery }: { bundle: Bundle; stopsQuery?: string }) {
  const plan = buildPlan(bundle.members, bundle.hearts);
  const winner = plan.winnerId ? destById(plan.winnerId) : null;
  const base = initialStops(plan);
  const stops = stopsFromQuery(stopsQuery, base);
  const baseNights = Math.max(1, base.reduce((sum, stop) => sum + stop.nights, 0));
  const nights = Math.max(1, stops.reduce((sum, stop) => sum + stop.nights, 0));
  const cost = plan.cost
    ? adjustCost(plan.cost, nights / baseNights, Math.max(1, stops.length) / Math.max(1, base.length))
    : null;
  const end = addDays(plan.start, nights);
  const days = daysFromStops(
    stops,
    plan.start,
    bundle.hearts,
    bundle.members,
    "Fly into Rome, home from Athens. Search New York and Philadelphia.",
  );
  const people = Math.max(1, bundle.members.length);
  const ceiling = plan.budget?.ok ? plan.budget.ceiling : null;

  return (
    <main className="shell itinerary">
      <header className="masthead">
        <Link className="brand" href={`/t/${bundle.trip.code}`}>
          Andiamo
        </Link>
        <p className="muted">Locked itinerary · read only</p>
      </header>
      <article className="card">
        <p className="kicker">{bundle.trip.name}</p>
        <h1>{winner?.name || "The plan"}</h1>
        <p>
          {pretty(plan.start)} to {pretty(end)} · {nightsWord(nights)} · {people} {people === 1 ? "person" : "people"}
        </p>
        <p>Fly into Rome, home from Athens.</p>
        {cost && <Split cost={cost} people={people} ceiling={ceiling} />}
        <ol className="itin-stops">
          {stops.map((stop) => (
            <li key={stop.key}>
              <strong>{stop.name}</strong>
              <span>{nightsWord(stop.nights)}</span>
            </li>
          ))}
        </ol>
        <div className="days">
          {days.map((day) => (
            <div className="daycard" key={day.date + day.title}>
              <div className="kicker">{day.day}</div>
              <strong>{day.title}</strong>
              <div>{day.detail}</div>
            </div>
          ))}
        </div>
        <p className="muted">Share this page in the group chat. The cities and nights on this link stay put.</p>
      </article>
    </main>
  );
}

function Split({ cost, people, ceiling }: { cost: Cost; people: number; ceiling: number | null }) {
  const mid = midpoint(cost.total);
  const fit = ceiling != null ? fitAgainst(mid, ceiling) : null;
  const rows: [string, Cost["flights"]][] = [
    ["Flights", cost.flights],
    ["Lodging", cost.lodging],
    ["Food", cost.food],
    ["Getting around", cost.transport],
  ];
  return (
    <div className="split-box">
      <h2>Cost split</h2>
      <p className="price">{moneyEur(mid)}</p>
      <p className="per">per person</p>
      <p>
        {moneyEur(mid * people)} for {people} {people === 1 ? "person" : "people"}.
        {fit ? ` ${fit}.` : ""} Range {moneyRangeEur(cost.total)} per person.
      </p>
      {rows.map(([label, range]) => (
        <div className="split" key={label}>
          <span>{label}</span>
          <span>
            {moneyEur(midpoint(range))} per person · {moneyEur(midpoint(range) * people)} for the group
          </span>
        </div>
      ))}
      <p className="muted">{PRICE_NOTE} Not a bill.</p>
    </div>
  );
}
