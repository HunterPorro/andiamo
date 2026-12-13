"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { CITIES } from "@/lib/catalog";
import { airlineMark, durationLabel, stopsLabel, type Fare } from "@/lib/fares";
import { addDays, buildPlan, initialStops, money, overlapInfo, pretty } from "@/lib/logic";
import { buildDayCards } from "@/lib/days";
import { unbookedNights } from "@/lib/reservations";
import { outPath } from "@/lib/links";
import type { Bundle, Member, PoolKind, Reservation } from "@/lib/types";
import { Reservations } from "@/components/book/Reservations";
import { StaysLane } from "@/components/book/StaysLane";
import { errorMessage, tripApi } from "@/lib/api";
import { Select } from "@/components/ui/Select";
import { DateField } from "@/components/ui/DateField";
import { Segmented } from "@/components/ui/Segmented";

type Lane = "flights" | "stays" | "tickets";
type Sort = "cheapest" | "fastest" | "best";

const TIERS = [
  { id: "hostel", label: "Hostel", nightly: 40 },
  { id: "budget", label: "Budget", nightly: 70 },
  { id: "mid", label: "Mid", nightly: 110 },
  { id: "boutique", label: "Boutique", nightly: 180 },
  { id: "luxury", label: "Luxury", nightly: 320 },
];

const TICKETS = [
  { city: "Rome", name: "Colosseum, Forum, and Palatine", price: 24, match: "colosseum" },
  { city: "Rome", name: "Vatican Museums", price: 32, match: "vatican" },
  { city: "Florence", name: "Uffizi Gallery", price: 25, match: "uffizi" },
  { city: "Athens", name: "Acropolis", price: 30, match: "acropolis" },
  { city: "Athens", name: "Athens boat trip", price: 45, match: "athens boat" },
  { city: "Naxos", name: "Small Cyclades boat trip", price: 55, match: "cyclades" },
];
const TICKET_CITIES = [...new Set(TICKETS.map((t) => t.city))];

const FERRIES = [
  { name: "Athens to Naxos", detail: "Ferry from Piraeus, 4 to 7 hours. About $45 each." },
  { name: "Athens to Mykonos", detail: "Ferry from Piraeus or Rafina, 2.5 to 5 hours. About $45 each." },
];

/** A reservation someone already logged that covers this ticket, if any. */
export function bookedMatch(reservations: Reservation[], match: string) {
  return reservations.find((r) => r.title.toLowerCase().includes(match)) || null;
}

export function BookPanel({
  bundle,
  me,
  onAdded,
  onClaim,
  onSchedule,
}: {
  bundle: Bundle;
  me: Member | null;
  onAdded: (bundle: Bundle) => void;
  onClaim?: (id: string) => void;
  onSchedule?: (title: string, kind: string) => void;
}) {
  const [lane, setLane] = useState<Lane>("flights");
  const people = Math.max(1, bundle.members.length || 5);
  // Flights default to the plan's own first and last day, so the fare search matches the trip.
  const tripWindow = useMemo(() => {
    const plan = buildPlan(bundle.members, bundle.hearts, bundle.trip.route);
    const planStops = initialStops(plan);
    const nightsTotal = planStops.reduce((sum, stop) => sum + stop.nights, 0);
    if (!nightsTotal) return null;
    // The first night the plan spends in each city, so picking a city in Stays moves the check-in with it.
    const firstNight = new Map<string, { date: string; nights: number }>();
    for (const card of buildDayCards(planStops, plan.start)) {
      if (!card.cityId || card.date >= addDays(plan.start, nightsTotal)) continue;
      const seen = firstNight.get(card.city);
      if (!seen) firstNight.set(card.city, { date: card.date, nights: 1 });
      else if (addDays(seen.date, seen.nights) === card.date) seen.nights += 1;
    }
    return { start: plan.start, end: addDays(plan.start, nightsTotal), firstNight };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const tripEnd = tripWindow?.end || overlapInfo(bundle.members).best.at(-1) || "2027-06-13";
  const [from, setFrom] = useState("PHL");
  const [ret, setRet] = useState(tripEnd);
  const [openJaw, setOpenJaw] = useState(true);
  const [adults, setAdults] = useState(String(people));
  const [sort, setSort] = useState<Sort>("cheapest");
  const [stops, setStops] = useState<"any" | "0" | "1">("any");
  const [fares, setFares] = useState<Fare[]>([]);
  const [sample, setSample] = useState(true);
  const [calendar, setCalendar] = useState<{ date: string; price: number }[]>([]);
  const stripRef = useRef<HTMLDivElement>(null);
  const prices = calendar.map((day) => day.price);
  const cheapestDay = prices.length ? Math.min(...prices) : 0;
  const dearestDay = prices.length ? Math.max(...prices) : 0;
  // Bars run from a third of the cell for the cheapest day to full for the dearest.
  const barHeight = (price: number) => (dearestDay === cheapestDay ? 60 : 34 + ((price - cheapestDay) / (dearestDay - cheapestDay)) * 66);
  const [links, setLinks] = useState<{ skyscanner: string; google: string } | null>(null);
  const [loading, setLoading] = useState(false);
  // Stays opens on the first night nobody has a bed for, in the city the plan has that night.
  const firstGap = useMemo(() => {
    const plan = buildPlan(bundle.members, bundle.hearts, bundle.trip.route);
    const stops = initialStops(plan);
    const end = addDays(
      plan.start,
      stops.reduce((sum, stop) => sum + stop.nights, 0),
    );
    const gaps = unbookedNights(bundle.reservations, plan.start, end);
    const cards = buildDayCards(stops, plan.start);
    const card = cards.find((c) => c.date === gaps[0] && c.cityId);
    if (!card) return null;
    let run = 1;
    while (gaps.includes(addDays(card.date, run)) && cards.find((c) => c.date === addDays(card.date, run))?.cityId === card.cityId)
      run += 1;
    return { date: card.date, city: card.city, nights: run, open: gaps };
    // Only the first render decides where Stays opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [city, setCity] = useState(firstGap && CITIES.some((c) => c.name === firstGap.city) ? firstGap.city : "Rome");
  const [tier, setTier] = useState("mid");
  const [nights, setNights] = useState(firstGap?.nights || 3);
  const [depart, setDepart] = useState(tripWindow?.start || "2027-06-05");
  useEffect(() => {
    const strip = stripRef.current;
    const on = strip?.querySelector<HTMLElement>("button.on");
    if (strip && on) strip.scrollTo({ left: on.offsetLeft - strip.clientWidth / 2 + on.offsetWidth / 2, behavior: "smooth" });
  }, [depart, calendar]);
  const [stayFrom, setStayFrom] = useState(firstGap?.date || tripWindow?.start || "2027-06-05");
  const [note, setNote] = useState<string | null>(null);
  const [fareError, setFareError] = useState<string | null>(null);

  async function search(nextDepart = depart) {
    setLoading(true);
    setFareError(null);
    const params = new URLSearchParams({
      from,
      depart: nextDepart,
      ret,
      returnFrom: openJaw ? "ATH" : "FCO",
      adults,
      openJaw: openJaw ? "1" : "0",
    });
    try {
      const res = await fetch(`/api/flights?${params}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Flight search failed.");
      setFares(json.fares || []);
      setSample(Boolean(json.sample));
      setCalendar(json.calendar || []);
      setLinks(json.links || null);
    } catch (err) {
      setFares([]);
      setFareError(errorMessage(err, "Flight search failed."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    search();
    // The first search uses the default early-June dates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shown = useMemo(() => {
    const rows = fares.filter((fare) => (stops === "any" ? true : fare.stops <= Number(stops)));
    const copy = [...rows];
    if (sort === "fastest") copy.sort((a, b) => a.minutes - b.minutes);
    else if (sort === "best")
      copy.sort((a, b) => a.price / 20 + a.minutes / 30 + a.stops * 40 - (b.price / 20 + b.minutes / 30 + b.stops * 40));
    else copy.sort((a, b) => a.price - b.price);
    return copy;
  }, [fares, sort, stops]);
  const cheapestId = shown.length > 1 ? shown.reduce((a, b) => (b.price < a.price ? b : a)).id : null;

  async function addPool(title: string, kind: PoolKind, total: number, link?: string) {
    setNote(null);
    try {
      onAdded(await tripApi(bundle.trip.code).addPool({ title, kind, total, due: "2027-03-15", link, note: "Added from search." }));
    } catch (err) {
      setNote(errorMessage(err, "Could not add that to the wallet."));
      return;
    }
    setNote(`${title} is proposed to the group.`);
  }

  const stay = TIERS.find((row) => row.id === tier) || TIERS[2];
  const stayTotal = stay.nightly * nights * people;
  const cityRow = CITIES.find((row) => row.name === city);
  const checkout = shift(stayFrom, nights);

  return (
    <div className="stack">
      <Reservations bundle={bundle} me={me} onChange={onAdded} onClaim={onClaim} />
      <div className="chips views" aria-label="Search">
        {(["flights", "stays", "tickets"] as Lane[]).map((id) => (
          <button key={id} className={lane === id ? "chip on" : "chip"} type="button" onClick={() => setLane(id)}>
            {id === "flights" ? "Flights" : id === "stays" ? "Stays" : "Tickets and tours"}
          </button>
        ))}
      </div>
      {note && <p className="callout">{note}</p>}

      {lane === "flights" && (
        <section className="card">
          <h2>Fly into Rome, home from Athens</h2>
          <p>{sample ? "Sample fares for early June 2027. They are not a quote." : "Live prices. They still change before you book."}</p>
          <form
            className="form-grid"
            onSubmit={(e) => {
              e.preventDefault();
              search();
            }}
          >
            <label>
              From
              <Select
                ariaLabel="From"
                value={from}
                onChange={setFrom}
                options={[
                  { value: "PHL", label: "Philadelphia (PHL)" },
                  { value: "JFK", label: "New York (JFK)" },
                  { value: "EWR", label: "Newark (EWR)" },
                ]}
              />
            </label>
            <label>
              Outbound
              <DateField ariaLabel="Outbound" value={depart} onChange={setDepart} />
            </label>
            <label>
              Return
              <DateField ariaLabel="Return" value={ret} min={depart} from={depart} onChange={setRet} />
            </label>
            <label>
              Travelers
              <input type="number" min={1} max={9} value={adults} onChange={(e) => setAdults(e.target.value)} />
            </label>
            <label className="checkline">
              <input type="checkbox" checked={openJaw} onChange={(e) => setOpenJaw(e.target.checked)} /> Fly home from Athens
            </label>
            <button className="btn primary" type="submit" aria-label="Search flights">
              Search
            </button>
          </form>
          <div className="calstrip" ref={stripRef} aria-label="Lowest fare per person by departure day">
            {calendar.map((day) => (
              <button
                key={day.date}
                type="button"
                className={[day.date === depart ? "on" : "", day.price === cheapestDay ? "low" : ""].join(" ").trim()}
                style={{ "--h": `${barHeight(day.price)}%` } as CSSProperties}
                onClick={() => {
                  setDepart(day.date);
                  search(day.date);
                }}
              >
                <i aria-hidden="true" />
                <em>{pretty(day.date)}</em>
                <b>{money(day.price)}</b>
              </button>
            ))}
          </div>
          <div className="inline-controls">
            <Segmented
              label="Sort fares"
              value={sort}
              options={["cheapest", "fastest", "best"] as Sort[]}
              word={(id) => (id === "cheapest" ? "Cheapest" : id === "fastest" ? "Fastest" : "Best")}
              onChange={setSort}
            />
            <Segmented
              label="Stops"
              value={stops}
              options={["any", "0", "1"] as const}
              word={(v) => (v === "any" ? "Any" : v === "0" ? "Nonstop" : "1 stop max")}
              onChange={setStops}
            />
          </div>
          {from === "PHL" && <p className="fine">Fares from New York and Newark are included too, marked with where they leave from.</p>}
          {loading && (
            <div className="skel-list" role="status" aria-label="Loading fares">
              <div className="skel skel-row" />
              <div className="skel skel-row" />
              <div className="skel skel-row" />
            </div>
          )}
          {fareError && (
            <p className="err" role="alert">
              {fareError}
            </p>
          )}
          {!loading && !fareError && shown.length === 0 && (
            <div className="empty">
              <strong>No fares for that filter.</strong>
              <p>Try any number of stops, or a different airport.</p>
            </div>
          )}
          <ul className="fares">
            {shown.map((fare) => (
              <li key={fare.id} className={fare.id === cheapestId ? "fare cheapest" : "fare"}>
                <span className="fare-mark" aria-hidden>
                  {airlineMark(fare.airline)}
                </span>
                <div className="fare-main">
                  <strong>{fare.airline}</strong>
                  <span
                    className="fare-route"
                    aria-label={`${fare.from} to ${fare.to}, ${stopsLabel(fare.stops)}, ${durationLabel(fare.minutes)}`}
                  >
                    <b>{fare.from}</b>
                    <span className="fare-line" aria-hidden>
                      <span className="fare-time">{durationLabel(fare.minutes)}</span>
                      {Array.from({ length: fare.stops }, (_, i) => (
                        <i key={i} style={{ left: `${((i + 1) / (fare.stops + 1)) * 100}%` }} />
                      ))}
                      <span className="fare-stops">{stopsLabel(fare.stops)}</span>
                    </span>
                    <b>{fare.to}</b>
                  </span>
                  <span className="fare-tags">
                    {fare.id === cheapestId && <span className="badge good">Cheapest here</span>}

                    {!sample && fare.sample && <span className="badge">Sample fare</span>}
                    {from === "PHL" && (fare.from === "JFK" || fare.from === "EWR") && (
                      <span className="badge">Leaves from {fare.from === "JFK" ? "New York" : "Newark"}</span>
                    )}
                  </span>
                </div>
                <p className="fare-price">
                  {money(fare.price)}
                  <small>per person</small>
                </p>
                <div className="fare-actions">
                  <button
                    className="btn"
                    type="button"
                    aria-label={`Propose ${fare.airline} to the group`}
                    onClick={() =>
                      addPool(`${fare.airline} ${fare.from} to Rome`, "flight", fare.price * Number(adults || 1), links?.skyscanner)
                    }
                  >
                    Propose to group
                  </button>
                  {onSchedule && (
                    <button
                      className="btn"
                      type="button"
                      aria-label={`Add ${fare.airline} to a day`}
                      onClick={() => onSchedule(`${fare.airline} ${fare.from} to Rome`, "flight")}
                    >
                      Add to a day
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <div className="links">
            {links && (
              <>
                <a href={links.skyscanner} target="_blank" rel="noreferrer">
                  Open on Skyscanner
                </a>
                <a href={links.google} target="_blank" rel="noreferrer">
                  Open on Google Flights
                </a>
              </>
            )}
          </div>
        </section>
      )}

      {lane === "stays" && (
        <section className="card">
          {cityRow ? (
            <div className={cityRow.country === "Greece" ? "stay-banner greece" : "stay-banner italy"}>
              <Image key={cityRow.id} src={cityRow.image} alt="" fill sizes="(max-width: 860px) 100vw, 1080px" />
              <h2>A place in {city}</h2>
            </div>
          ) : (
            <h2>A place in {city}</h2>
          )}
          <p className="lede-line">
            {nights === 1 ? "1 night" : `${nights} nights`} from {pretty(stayFrom)} for {people}. {stay.label} runs about{" "}
            {money(stay.nightly)} a night each, so about <strong>{money(stayTotal)}</strong> for the group.
          </p>
          {firstGap ? (
            <p className="stay-gap">
              {firstGap.open.length === 1 ? "One night still has" : `${firstGap.open.length} nights still have`} no bed. This opens on the
              first one, {pretty(firstGap.date)} in {firstGap.city}.
            </p>
          ) : null}
          <div className="stay-controls">
            <div className="chips views" role="group" aria-label="City">
              {CITIES.slice(0, 8).map((row) => (
                <button
                  key={row.id}
                  className={city === row.name ? "chip on" : "chip"}
                  type="button"
                  aria-pressed={city === row.name}
                  onClick={() => {
                    setCity(row.name);
                    const inPlan = tripWindow?.firstNight.get(row.name);
                    if (inPlan) {
                      setStayFrom(inPlan.date);
                      setNights(inPlan.nights);
                    }
                  }}
                >
                  {row.name}
                </button>
              ))}
            </div>
            <div className="stay-row">
              <Segmented
                label="Comfort"
                showLabel={false}
                value={tier}
                options={TIERS.map((row) => row.id)}
                word={(id) => TIERS.find((row) => row.id === id)?.label ?? id}
                onChange={setTier}
              />
              <div className="stepper" role="group" aria-label="Nights">
                <button
                  type="button"
                  aria-label="One night fewer"
                  disabled={nights <= 1}
                  onClick={() => setNights(Math.max(1, nights - 1))}
                >
                  −
                </button>
                <output aria-live="polite">{nights === 1 ? "1 night" : `${nights} nights`}</output>
                <button
                  type="button"
                  aria-label="One more night"
                  disabled={nights >= 14}
                  onClick={() => setNights(Math.min(14, nights + 1))}
                >
                  +
                </button>
              </div>
            </div>
          </div>
          {cityRow && (
            <StaysLane
              city={cityRow}
              tier={tier}
              checkin={stayFrom}
              checkout={checkout}
              people={people}
              nights={nights}
              groupTotal={stayTotal}
              onPropose={(title, total, link) => addPool(title, "stay", total, link)}
            />
          )}
        </section>
      )}

      {lane === "tickets" && (
        <section className="card">
          <h2>Tickets worth booking ahead</h2>
          <p className="lede-line">
            These sell out or come with timed entry in June. Entry prices are approximate. Guided tours cost more.
          </p>
          {TICKET_CITIES.map((place) => (
            <div key={place} className="ticket-group">
              <h3 className="section-label">{place}</h3>
              <ul className="providers">
                {TICKETS.filter((t) => t.city === place).map((ticket) => {
                  const booked = bookedMatch(bundle.reservations, ticket.match);
                  const who = booked ? bundle.members.find((m) => m.id === booked.bookedBy)?.name.split(" ")[0] : null;
                  return (
                    <li key={ticket.name}>
                      <div>
                        <strong>{ticket.name}</strong>
                        <em>
                          From about {money(ticket.price)} each, {money(ticket.price * people)} for the group
                        </em>
                      </div>
                      {booked ? (
                        <span className="badge good">
                          {who ? `${who} booked it` : "Booked"} for {pretty(booked.date)}
                        </span>
                      ) : (
                        <>
                          <a
                            className="textlink"
                            href={outPath({ provider: "gyg", q: `${ticket.name} ${ticket.city}` })}
                            target="_blank"
                            rel="noreferrer"
                          >
                            GetYourGuide
                          </a>
                          <a
                            className="textlink"
                            href={outPath({ provider: "viator", q: `${ticket.name} ${ticket.city}` })}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Viator
                          </a>
                          <button className="btn" type="button" onClick={() => addPool(ticket.name, "ticket", ticket.price * people)}>
                            Propose to group
                          </button>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          <div className="ticket-group">
            <h3 className="section-label">Between cities</h3>
            <ul className="providers">
              <li>
                <div>
                  <strong>Rome to Florence</strong>
                  <em>Train, about 1h 35m. About $40 each when booked early.</em>
                </div>
                <a className="textlink" href={outPath({ provider: "trainline" })} target="_blank" rel="noreferrer">
                  Trainline
                </a>
                <a className="textlink" href={outPath({ provider: "italo" })} target="_blank" rel="noreferrer">
                  Italo
                </a>
                <button className="btn" type="button" onClick={() => addPool("Rome to Florence train", "ticket", 40 * people)}>
                  Propose to group
                </button>
              </li>
              {FERRIES.map((ferry) => (
                <li key={ferry.name}>
                  <div>
                    <strong>{ferry.name}</strong>
                    <em>{ferry.detail}</em>
                  </div>
                  <a className="textlink" href={outPath({ provider: "ferryhopper" })} target="_blank" rel="noreferrer">
                    Ferryhopper
                  </a>
                  <button className="btn" type="button" onClick={() => addPool(ferry.name, "ferry", 45 * people)}>
                    Propose to group
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}

function shift(iso: string, nights: number) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + nights));
  return date.toISOString().slice(0, 10);
}
