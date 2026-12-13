import Link from "next/link";
import { DayBoard } from "@/components/plan/DayBoard";
import {
  addDays,
  adjustCost,
  buildPlan,
  fitAgainst,
  initialStops,
  midpoint,
  moneyEur,
  moneyRangeEur,
  homeDayNote,
  openJawNote,
  pretty,
  PRICE_NOTE,
  stopsFromQuery,
} from "@/lib/logic";
import { destById } from "@/lib/catalog";
import { routeCodes } from "@/lib/codes";
import type { Bundle } from "@/lib/types";
import type { Cost } from "@/lib/logic";
import { RouteStrip } from "@/components/explore/RouteStrip";
import { TripBackdrop } from "@/components/trip/TripBackdrop";

export function ItineraryView({ bundle, stopsQuery }: { bundle: Bundle; stopsQuery?: string }) {
  const plan = buildPlan(bundle.members, bundle.hearts, bundle.trip.route);
  const winner = plan.winnerId ? destById(plan.winnerId) : null;
  const base = initialStops(plan);
  const stops = stopsFromQuery(stopsQuery, base);
  const baseNights = Math.max(
    1,
    base.reduce((sum, stop) => sum + stop.nights, 0),
  );
  const nights = Math.max(
    1,
    stops.reduce((sum, stop) => sum + stop.nights, 0),
  );
  const cost = plan.cost ? adjustCost(plan.cost, nights / baseNights, Math.max(1, stops.length) / Math.max(1, base.length)) : null;
  const end = addDays(plan.start, nights);
  const people = Math.max(1, bundle.members.length);
  const ceiling = plan.budget?.ok ? plan.budget.ceiling : null;

  const fit = cost && ceiling != null ? fitAgainst(midpoint(cost.total), ceiling) : null;
  const jaw = openJawNote(stops);

  return (
    <main className="shell itinerary">
      <div className="trip-hero">
        <TripBackdrop stops={stops} />
        <header className="ticket itin-ticket">
          <div className="ticket-main">
            <div className="ticket-top">
              <Link className="brand" href={`/t/${bundle.trip.code}`}>
                Andiamo
              </Link>
              <Link className="btn" href={`/t/${bundle.trip.code}?tab=plan`}>
                Open the trip
              </Link>
            </div>
            <p className="itin-trip">{bundle.trip.name}</p>
            <h1 className="ticket-title">{winner?.name || "The plan"}</h1>
            <ol className="ticket-route" aria-label="Route">
              {routeCodes(stops).map((code, index) => (
                <li key={`${code}-${index}`} style={{ ["--i" as string]: index }}>
                  {code}
                </li>
              ))}
            </ol>
            <dl className="ticket-fields">
              <div>
                <dt>Dates</dt>
                <dd>
                  {pretty(plan.start)} – {pretty(end)}
                </dd>
              </div>
              <div>
                <dt>Travelers</dt>
                <dd>{people}</dd>
              </div>
              {cost && (
                <div>
                  <dt>Each, roughly</dt>
                  <dd>
                    {moneyEur(midpoint(cost.total))}
                    {fit && <small className="ticket-fit">{fit}</small>}
                  </dd>
                </div>
              )}
            </dl>
          </div>
          <div className="ticket-stub">
            <span className="ticket-stamp">
              <b>{nights}</b>
              <span>nights</span>
            </span>
          </div>
        </header>
      </div>

      <section className="journey" aria-label="Nights in each city">
        <p className="journey-note">{jaw}</p>
        <RouteStrip stops={stops} />
      </section>

      <article className="card">
        {cost && <Split cost={cost} people={people} ceiling={ceiling} />}
        <DayBoard
          stops={stops}
          start={plan.start}
          homeNote={homeDayNote(stops)}
          items={bundle.planItems}
          reservations={bundle.reservations}
        />
        <p className="muted">
          This page is a fixed copy for the group chat. The cities and nights on this link stay put; changes happen in the trip.
        </p>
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
      <p className="price ink">{moneyEur(mid)}</p>
      <p className="per">per person</p>
      <p>
        {moneyEur(mid * people)} for {people} {people === 1 ? "person" : "people"}.{fit ? ` ${fit}.` : ""} Range {moneyRangeEur(cost.total)}{" "}
        per person.
      </p>
      {rows.map(([label, range]) => (
        <div className="split" key={label}>
          <span>{label}</span>
          <span>
            {moneyEur(midpoint(range))} per person, {moneyEur(midpoint(range) * people)} for the group
          </span>
        </div>
      ))}
      <p className="muted">{PRICE_NOTE} Not a bill.</p>
    </div>
  );
}
