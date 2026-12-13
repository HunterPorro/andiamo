"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createTrip, errorMessage } from "@/lib/api";
import { ALL_ROUTES } from "@/lib/routes";
import { EveryTrip } from "@/components/home/EveryTrip";
import { HeroPostcard } from "@/components/home/HeroPostcard";
import { HeroReel } from "@/components/home/HeroReel";
import { HowItWorks } from "@/components/home/HowItWorks";
import { PlacesGrid } from "@/components/home/PlacesGrid";
import { RoutesTeaser } from "@/components/home/RoutesTeaser";

const FAQ = [
  { q: "Does Andiamo book anything?", a: "No. Links go to the airline, train or hotel, and whoever books adds it to the trip." },
  { q: "Who can see our answers?", a: "Anyone with the link. There are no accounts, so send it only to the people going." },
  { q: "What if our budgets don't overlap?", a: "The plan says so and shows the cheapest version of the trip." },
  { q: "Where do the prices come from?", a: "Researched June ranges for one person, with flights. Estimates, not quotes." },
];

export function Landing() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState(0);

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
        nav={
          <header className="land-nav on-photo">
            <a className="land-brand" href="#start">
              Andiamo
            </a>
            <nav aria-label="Page">
              <Link href="/routes">Routes</Link>
              <a href="#places">Places</a>
              <a href="#join">Join a trip</a>
              <a className="btn" href="/t/nova27">
                Sample trip
              </a>
            </nav>
          </header>
        }
      >
        <div className="land-hero-copy">
          <h1>The group trip, without the group chat.</h1>
          <p className="lede">
            Planning Italy and Greece with friends? Send one link, and Andiamo finds the dates, budget and route that work for everyone.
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
                autoComplete="off"
              />
              <button className="btn primary" type="submit" disabled={busy}>
                {busy ? "Starting…" : "Start a trip"}
              </button>
            </div>
            {error && (
              <p className="err" role="alert">
                {error}
              </p>
            )}
            <p className="land-start-more">
              Free, and nobody needs an account. Not sure where yet?{" "}
              <Link href="/routes">Browse {ALL_ROUTES.length} routes on the map</Link>
            </p>
          </form>
        </div>
      </HeroReel>

      <section className="land-section" id="routes">
        <div className="land-head">
          <h2>Pick a route, or let the group pick</h2>
          <Link href="/routes">All routes</Link>
        </div>
        <RoutesTeaser />
      </section>

      <section className="land-section" id="how">
        <h2>How a trip comes together</h2>
        <HowItWorks />
      </section>

      <section className="land-section land-sample">
        <div>
          <h2>See one already planned</h2>
          <p className="muted">Five friends, Rome to Naxos in June. Their answers, polls, bookings and costs are all in it.</p>
          <a className="btn primary" href="/t/nova27">
            Open the sample trip
          </a>
        </div>
        <HeroPostcard />
      </section>

      <section className="land-section" id="places">
        <div className="land-head">
          <h2>Where the routes go</h2>
        </div>
        <PlacesGrid />
      </section>

      <section className="land-section">
        <h2>Also in every trip</h2>
        <EveryTrip />
      </section>

      <section className="land-section land-faq">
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

      <footer className="land-foot" id="join">
        <form className="land-join" onSubmit={join}>
          <label htmlFor="trip-code">Have a code from a friend?</label>
          <input id="trip-code" placeholder="nova27" value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="btn" type="submit">
            Join the trip
          </button>
        </form>
        <div className="land-foot-row">
          <strong>Andiamo</strong>
          <nav aria-label="Footer">
            <Link href="/routes">Routes</Link>
            <a href="#places">Places</a>
            <a href="/t/nova27">Sample trip</a>
          </nav>
        </div>
        <p className="fine">
          Prices are estimates researched in December 2026 and will move. Some flight and hotel links earn Andiamo a small commission. The
          people in the sample trip are made up.
        </p>
      </footer>
    </div>
  );
}
