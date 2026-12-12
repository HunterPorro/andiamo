"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { CITIES } from "@/lib/catalog";
import { airlineMark, durationLabel, stopsLabel, type Fare } from "@/lib/fares";
import { money, overlapInfo, pretty } from "@/lib/logic";
import { outPath } from "@/lib/links";
import { GUIDE } from "@/lib/guide";
import type { Bundle, Member, PoolKind, Reservation } from "@/lib/types";
import { Reservations } from "@/components/book/Reservations";
import { errorMessage, tripApi } from "@/lib/api";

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
  const tripEnd = overlapInfo(bundle.members).best.at(-1) || "2027-06-13";
  const [from, setFrom] = useState("PHL");
  const [depart, setDepart] = useState("2027-06-05");
  const [ret, setRet] = useState(tripEnd);
  const [openJaw, setOpenJaw] = useState(true);
  const [adults, setAdults] = useState(String(people));
  const [sort, setSort] = useState<Sort>("cheapest");
  const [stops, setStops] = useState<"any" | "0" | "1">("any");
  const [fares, setFares] = useState<Fare[]>([]);
  const [sample, setSample] = useState(true);
  const [calendar, setCalendar] = useState<{ date: string; price: number }[]>([]);
  const prices = calendar.map((day) => day.price);
  const cheapestDay = prices.length ? Math.min(...prices) : 0;
  const dearestDay = prices.length ? Math.max(...prices) : 0;
  // Bars run from a third of the cell for the cheapest day to full for the dearest.
  const barHeight = (price: number) => (dearestDay === cheapestDay ? 60 : 34 + ((price - cheapestDay) / (dearestDay - cheapestDay)) * 66);
  const [links, setLinks] = useState<{ skyscanner: string; google: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [city, setCity] = useState("Rome");
  const [tier, setTier] = useState("mid");
  const [nights, setNights] = useState(3);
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
  const hoods = (cityRow && GUIDE[cityRow.id]?.neighborhoods) || [];
  const checkout = shift(depart, nights);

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
              <select value={from} onChange={(e) => setFrom(e.target.value)}>
                <option value="PHL">Philadelphia (PHL)</option>
                <option value="JFK">New York (JFK)</option>
                <option value="EWR">Newark (EWR)</option>
              </select>
            </label>
            <label>
              Outbound
              <input type="date" value={depart} onChange={(e) => setDepart(e.target.value)} />
            </label>
            <label>
              Return
              <input type="date" value={ret} onChange={(e) => setRet(e.target.value)} />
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
          <div className="calstrip" aria-label="Lowest fare per person by departure day">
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
          <div className="chips">
            {(["cheapest", "fastest", "best"] as Sort[]).map((id) => (
              <button key={id} className={sort === id ? "chip on" : "chip"} type="button" onClick={() => setSort(id)}>
                {id === "cheapest" ? "Cheapest" : id === "fastest" ? "Fastest" : "Best"}
              </button>
            ))}
            <button className={stops === "any" ? "chip on" : "chip"} type="button" onClick={() => setStops("any")}>
              Any stops
            </button>
            <button className={stops === "0" ? "chip on" : "chip"} type="button" onClick={() => setStops("0")}>
              Nonstop
            </button>
            <button className={stops === "1" ? "chip on" : "chip"} type="button" onClick={() => setStops("1")}>
              Up to 1 stop
            </button>
          </div>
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
            {nights === 1 ? "1 night" : `${nights} nights`} from {pretty(depart)} for {people}. {stay.label} runs about{" "}
            {money(stay.nightly)} a night each, so about <strong>{money(stayTotal)}</strong> for the group.
          </p>
          <div className="stay-controls">
            <div className="chips views" role="group" aria-label="City">
              {CITIES.slice(0, 8).map((row) => (
                <button
                  key={row.id}
                  className={city === row.name ? "chip on" : "chip"}
                  type="button"
                  aria-pressed={city === row.name}
                  onClick={() => setCity(row.name)}
                >
                  {row.name}
                </button>
              ))}
            </div>
            <div className="stay-row">
              <div className="seg" role="group" aria-label="Comfort">
                {TIERS.map((row) => (
                  <button
                    key={row.id}
                    className={tier === row.id ? "on" : ""}
                    type="button"
                    aria-pressed={tier === row.id}
                    onClick={() => setTier(row.id)}
                  >
                    {row.label}
                  </button>
                ))}
              </div>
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
          {hoods.length > 0 && (
            <>
              <h3 className="section-label">Where to look</h3>
              <div className="hoods">
                {hoods.map((n) => (
                  <article key={n.name} className="hood">
                    <p className="kicker">{n.tier}</p>
                    <h4>{n.name}</h4>
                    <p className="price-line">{n.price} / person</p>
                    <p>{n.tip}</p>
                  </article>
                ))}
              </div>
            </>
          )}
          <h3 className="section-label">Search with these dates</h3>
          <ul className="providers">
            {PROVIDERS.map((row) => {
              const href = outPath({
                provider: row.id,
                city,
                checkin: depart,
                checkout,
                adults: row.id === "hostel" ? "1" : String(people),
              });
              const total = row.id === "hostel" ? 40 * nights * people : stayTotal;
              return (
                <li key={row.id}>
                  <div>
                    <strong>{row.name}</strong>
                    <em>{row.detail}</em>
                  </div>
                  <a className="btn" href={href} target="_blank" rel="noreferrer">
                    Open search
                  </a>
                  <button className="btn" type="button" onClick={() => addPool(`${city} ${row.short}, ${nights} nights`, "stay", total)}>
                    Propose to group
                  </button>
                  {onSchedule && row.id === "booking" && (
                    <button className="btn" type="button" onClick={() => onSchedule(`${city} stay, ${nights} nights`, "stay")}>
                      Add to a day
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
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

const PROVIDERS = [
  { id: "booking", name: "Booking.com", short: "stay", detail: "Hotels and apartments, most cities’ widest list" },
  { id: "airbnb", name: "Airbnb", short: "Airbnb", detail: "Whole places for the group. Andiamo earns nothing here." },
  { id: "vrbo", name: "Vrbo", short: "Vrbo stay", detail: "Houses and villas, good on the islands" },
  { id: "expedia", name: "Expedia", short: "Expedia stay", detail: "Hotels, sometimes cheaper with a flight" },
  { id: "hostel", name: "Hostelworld", short: "hostel", detail: "Dorm beds and private rooms" },
] as const;

function shift(iso: string, nights: number) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + nights));
  return date.toISOString().slice(0, 10);
}
