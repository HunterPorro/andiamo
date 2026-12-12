"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createTrip, errorMessage } from "@/lib/api";
import { ROUTES } from "@/lib/catalog";
import { midpoint, money, nightsWord, quote } from "@/lib/logic";
import { BudgetOverlap } from "@/components/home/BudgetOverlap";
import { HeroPostcard } from "@/components/home/HeroPostcard";
import { HeroReel } from "@/components/home/HeroReel";
import { PlacesGrid } from "@/components/home/PlacesGrid";
import { useInView } from "@/components/ui/useInView";
import { RouteStripMini } from "@/components/explore/RouteStrip";

const RoutesMap = dynamic(() => import("@/components/map/RouteMap").then((m) => m.RoutesMap), {
  ssr: false,
  loading: () => (
    <div className="map-fallback skel" role="status">
      Loading the map…
    </div>
  ),
});

const STEPS = [
  { title: "Start a trip", body: "Give it a name and send the link to the group. Nobody makes an account." },
  { title: "Everyone answers once", body: "Dates they're free, what they can spend, and what they want the days to feel like." },
  { title: "Agree where everyone can see", body: "Hearts on cities, polls for the close calls, and one plan the whole group can edit." },
];

const INSIDE = [
  { name: "Polls", body: "For the arguments a heart can't settle, with a deadline and a nudge for whoever hasn't voted." },
  { name: "Arrivals", body: "Who lands when, and who can wait for whom at the airport." },
  { name: "Bookings", body: "What's already booked, with the reference, and which nights still have no bed." },
  { name: "Shared costs", body: "Log a dinner in euros or dollars and see who owes whom, settled in as few payments as possible." },
  { name: "Packing", body: "Passports, ETIAS and the shared things one person needs to bring." },
  { name: "The day plan", body: "Drag cities and plans between days. Trains and ferries slot in between." },
];

const FAQ = [
  {
    q: "Does Andiamo book anything?",
    a: "No. Links go to the airline, the train or the hotel search. Whoever books adds it to the trip so the rest can see.",
  },
  { q: "Who can see our answers?", a: "Anyone with the trip link. There are no accounts, so send it only to the people going." },
  {
    q: "What if our budgets don't overlap?",
    a: "The plan says so and shows the cheapest version of the trip. Most groups find the gap is one person's hotel, not the whole trip.",
  },
  {
    q: "Where do the prices come from?",
    a: "Researched June estimates for one person in December 2026. They cover flights, mid-range stays, food and getting around. They are not quotes.",
  },
  { q: "We're not sure about Italy.", a: "Compare has Portugal, Puerto Rico and the Yucatán for that conversation." },
];

export function Landing() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [routeId, setRouteId] = useState("two-openjaw");
  const [openFaq, setOpenFaq] = useState(0);
  const [stepsRef, stepsSeen] = useInView<HTMLOListElement>(0.4);

  async function start(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const trip = await createTrip(name.trim() || "Our trip");
      router.push(`/t/${trip.code}`);
    } catch (err) {
      setBusy(false);
      setError(errorMessage(err, "Could not start that trip."));
    }
  }

  function join(e: React.FormEvent) {
    e.preventDefault();
    const next = code.trim().toLowerCase();
    if (!next) {
      setError("Enter the code from your invite.");
      return;
    }
    router.push(`/t/${next}`);
  }

  return (
    <div className="landing">
      <HeroReel
        onPick={setRouteId}
        nav={
          <header className="land-nav on-photo">
            <a className="land-brand" href="#start">
              Andiamo
            </a>
            <nav aria-label="Page">
              <a href="#how">How it works</a>
              <a href="#routes">Routes</a>
              <a href="#places">Places</a>
              <a className="btn" href="/t/nova27">
                Open the sample trip
              </a>
            </nav>
          </header>
        }
      >
        <div className="land-hero-copy">
          <h1>The group trip, without the group chat.</h1>
          <p className="lede">
            Everyone answers once. Andiamo finds the dates and the budget that work for all of you, then builds one plan the whole group can
            see and change.
          </p>
          <form className="land-start" onSubmit={start}>
            <label htmlFor="trip-name">Name your trip</label>
            <div className="land-start-row">
              <input
                id="trip-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Italy and Greece, June 2027"
                maxLength={60}
              />
              <button className="btn primary" type="submit" disabled={busy}>
                {busy ? "Starting…" : "Start a trip"}
              </button>
            </div>
          </form>
          <form className="land-join" onSubmit={join}>
            <label htmlFor="trip-code">Got a code from a friend?</label>
            <input id="trip-code" placeholder="nova27" value={code} onChange={(e) => setCode(e.target.value)} />
            <button className="textbtn" type="submit">
              Join
            </button>
          </form>
          {error && (
            <p className="err" role="alert">
              {error}
            </p>
          )}
        </div>
      </HeroReel>

      <section className="land-section land-sample">
        <div>
          <h2>See a trip that is already planned</h2>
          <p className="muted">
            Five friends from Villanova, Rome to Naxos in June. Their answers, polls, bookings and shared costs are all there, so you can
            see how a plan comes together.
          </p>
          <a className="btn primary" href="/t/nova27">
            Open the sample trip
          </a>
        </div>
        <HeroPostcard />
      </section>

      <section className="land-section" id="how">
        <h2>How it works</h2>
        <ol ref={stepsRef} className={stepsSeen ? "steps seen" : "steps"}>
          {STEPS.map((step, i) => (
            <li key={step.title} style={{ ["--i" as string]: i }}>
              <span className="step-dot" aria-hidden="true">
                {i + 1}
              </span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="land-section land-band">
        <BudgetOverlap />
      </section>

      <section className="land-section" id="routes">
        <h2>Routes groups keep coming back to</h2>
        <p className="muted">
          With mid-range stays in June, one week runs about {money(midpoint(quote("italy-greece", 1, "mid", "none").total))} a person and
          two weeks about {money(midpoint(quote("italy-greece", 2, "mid", "none").total))}, before tickets and tours. Pick one to see it on
          the map.
        </p>
        <div className="route-cards">
          {ROUTES.map((route) => {
            const on = route.id === routeId;
            return (
              <button
                key={route.id}
                type="button"
                aria-pressed={on}
                className={on ? "route-card on" : "route-card"}
                onClick={() => setRouteId(route.id)}
              >
                <strong>{route.name}</strong>
                <RouteStripMini stops={route.stops} />
                <span>{nightsWord(route.stops.reduce((sum, stop) => sum + stop.nights, 0))}</span>
                <em>{route.summary}</em>
              </button>
            );
          })}
        </div>
        <div className="mapwrap teaser">
          <RoutesMap activeId={routeId} onSelect={setRouteId} />
        </div>
      </section>

      <section className="land-section" id="places">
        <h2>Where the routes go</h2>
        <p className="land-lede">
          Ten stops between Rome and the Cyclades. Each one has a page with what to see, where to stay, and how to get in and out.
        </p>
        <PlacesGrid />
      </section>

      <section className="land-section">
        <h2>Also in every trip</h2>
        <dl className="inside">
          {INSIDE.map((item) => (
            <div key={item.name}>
              <dt>{item.name}</dt>
              <dd>{item.body}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="land-section">
        <h2>Before you send the link</h2>
        <div className="faq">
          {FAQ.map((item, index) => {
            const open = openFaq === index;
            return (
              <div key={item.q} className={open ? "faq-item on" : "faq-item"}>
                <button type="button" aria-expanded={open} onClick={() => setOpenFaq(open ? -1 : index)}>
                  {item.q}
                </button>
                <div className="faq-answer" hidden={!open}>
                  <p>{item.a}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <footer className="land-foot">
        <div>
          <strong>Andiamo</strong>
          <p>Made for the Villanova class of 2027 and anyone else herding friends across the Mediterranean.</p>
        </div>
        <p className="fine">
          Prices are estimates researched in December 2026 and will move. Some flight and hotel links earn Andiamo a small commission;
          Airbnb searches don't. The people in the sample trip are made up.
        </p>
      </footer>
    </div>
  );
}
