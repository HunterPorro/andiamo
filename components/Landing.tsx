"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ROUTES, cityById } from "@/lib/catalog";
import { midpoint, moneyEur, nightsWord, quote } from "@/lib/logic";

const HERO = {
  src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e9/Manarola_NW_Cinque_Terre_Sep23_A7C_07233.jpg/1280px-Manarola_NW_Cinque_Terre_Sep23_A7C_07233.jpg",
  alt: "Manarola in bright daylight above the Ligurian Sea",
  credit: "Timothy A. Gonsalves, CC BY-SA 4.0, via Wikimedia Commons",
};

const RoutesMap = dynamic(() => import("./RouteMap").then((m) => m.RoutesMap), {
  ssr: false,
  loading: () => (
    <div className="map-fallback skel" role="status">
      Loading the map…
    </div>
  ),
});

const FAQ = [
  { q: "Is this a booking site?", a: "No. Links open the airline, the train, or the hotel search. Nothing here is a held seat." },
  { q: "Who can see the answers?", a: "Anyone with the trip link. There is no account. Send it only to the group." },
  { q: "What if the budgets don’t overlap?", a: "The plan says so, in plain language, and shows a cheaper trip that does fit." },
  {
    q: "Where do the numbers come from?",
    a: "Researched June estimates for one person. Mid-range is the researched total. Other comfort levels scale lodging and food only.",
  },
  { q: "Can we skip Italy?", a: "Yes. Puerto Rico, the Yucatán, and Portugal are in the compare tab for that argument." },
];

const STEPS = [
  { n: "01", title: "Start a trip", body: "Name it and send one link. Nobody needs an account." },
  { n: "02", title: "Answer once", body: "Dates, budget, and how you want the days to feel. One question at a time." },
  { n: "03", title: "Agree in the open", body: "Hearts, a shared cost, and one plan the whole group can edit." },
];

export function Landing() {
  const router = useRouter();
  const [name, setName] = useState("June 2027");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [routeId, setRouteId] = useState("two-openjaw");
  const [openFaq, setOpenFaq] = useState(0);

  async function start(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/trips", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim() || "June 2027" }),
    });
    const trip = await res.json();
    if (!res.ok) {
      setBusy(false);
      setError(trip.error || "Could not start that trip.");
      return;
    }
    router.push(`/t/${trip.code}`);
  }

  function join(e?: { preventDefault?: () => void }) {
    e?.preventDefault?.();
    const next = code.trim().toLowerCase();
    if (!next) {
      setError("Enter the code from your invite.");
      return;
    }
    router.push(`/t/${next}`);
  }

  return (
    <div className="landing">
      <header className="land-nav">
        <a className="brand" href="#start">
          Andiamo
        </a>
        <a className="btn" href="/t/nova27">
          Sample trip
        </a>
      </header>

      <section className="land-hero" id="start">
        <Image src={HERO.src} alt={HERO.alt} fill priority sizes="100vw" />
        <div className="land-hero-copy">
          <p className="kicker">Early June 2027 · PHL or NYC</p>
          <h1>The group trip, without the group chat.</h1>
          <p className="lede">Rome to the Amalfi coast, then a Greek island. Or a cheaper week, if the budget says so.</p>
          <svg className="hero-route" viewBox="0 0 360 72" aria-hidden="true">
            <path d="M8 52 C 70 52, 90 16, 150 24 S 230 64, 280 30 S 330 12, 352 22" />
            <circle cx="8" cy="52" r="4" />
            <circle cx="150" cy="24" r="4" />
            <circle cx="280" cy="30" r="4" />
            <circle cx="352" cy="22" r="4" />
          </svg>
          <div className="land-actions">
            <form className="land-search" onSubmit={start}>
              <p className="kicker">Organizer</p>
              <strong>Start a trip</strong>
              <label>
                <em>Trip name</em>
                <input aria-label="Trip name" value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <button className="btn primary" type="submit" disabled={busy}>
                {busy ? "Starting…" : "Start a trip"}
              </button>
            </form>
            <form className="land-search" onSubmit={join}>
              <p className="kicker">Invited</p>
              <strong>Have an invite?</strong>
              <label>
                <em>Enter code</em>
                <input aria-label="Invite code" placeholder="Trip code" value={code} onChange={(e) => setCode(e.target.value)} />
              </label>
              <button className="btn" type="submit">
                Enter code
              </button>
            </form>
          </div>
          {error && <p className="err">{error}</p>}
        </div>
        <span className="credit corner">
          <button type="button" className="credit-btn light" aria-label={`Photo credit: ${HERO.credit}`} title={HERO.credit}>
            i
          </button>
        </span>
      </section>

      <section className="land-section">
        <h2>How it works</h2>
        <div className="steps">
          {STEPS.map((step) => (
            <article key={step.n}>
              <span>{step.n}</span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="land-section proof">
        <p className="kicker">Who it’s for</p>
        <h2>Built for the Villanova class of 2027 trip.</h2>
        <p>
          One class, flying from Philadelphia or New York in early June, trying to agree before the group chat does it for them. The five
          people on the demo are fictional, so you can click around before you send a real link. Nobody has reviewed this, and nobody has
          been paid to say they love it.
        </p>
      </section>

      <section className="land-section">
        <h2>Routes people keep coming back to</h2>
        <p className="muted">Prices are researched June estimates for one person at mid-range lodging, before tickets. Not quotes.</p>
        <div className="route-cards">
          {ROUTES.map((route) => {
            const city = cityById(route.stops[0].cityId)!;
            const from = midpoint(quote("italy-greece", route.weeks, "mid", "none").total);
            const on = route.id === routeId;
            return (
              <button key={route.id} type="button" className={on ? "route-card on" : "route-card"} onClick={() => setRouteId(route.id)}>
                <Image
                  src={city.image}
                  alt={`${city.name}, the first stop on ${route.name}`}
                  width={640}
                  height={420}
                  sizes="(max-width: 860px) 100vw, 280px"
                />
                <span className="price-line">{moneyEur(from)} per person</span>
                <strong>{route.name}</strong>
                <em>
                  {route.weeks === 1 ? "One week" : "Two weeks"} · {nightsWord(route.stops.reduce((sum, stop) => sum + stop.nights, 0))}
                </em>
              </button>
            );
          })}
        </div>
      </section>

      <section className="land-section">
        <h2>A look at the map</h2>
        <p className="muted">Tap a route above. Trains, ferries, and the flight home from Athens sit on the real line.</p>
        <div className="mapwrap teaser">
          <RoutesMap activeId={routeId} onSelect={setRouteId} />
        </div>
      </section>

      <section className="land-section">
        <h2>Questions worth asking first</h2>
        <div className="faq">
          {FAQ.map((item, index) => {
            const open = openFaq === index;
            return (
              <div key={item.q} className={open ? "faq-item on" : "faq-item"}>
                <button type="button" aria-expanded={open} onClick={() => setOpenFaq(open ? -1 : index)}>
                  {item.q}
                </button>
                {open && <p>{item.a}</p>}
              </div>
            );
          })}
        </div>
      </section>

      <footer className="land-foot">
        <strong>Andiamo</strong>
        <p>
          Estimates, not bookings. Prices researched Dec 2026. They change. The sample group is at nova27. Affiliate links help fund
          Andiamo. Airbnb searches are not commissioned.
        </p>
        <a href="/t/nova27">Open the demo</a>
      </footer>
    </div>
  );
}
