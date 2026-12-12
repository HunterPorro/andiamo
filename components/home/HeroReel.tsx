"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ROUTES, cityById } from "@/lib/catalog";
import { nightsWord } from "@/lib/logic";
import { RouteStripMini } from "@/components/explore/RouteStrip";

/** One photo per route, from a stop on that route. Credits follow each license. */
const SLIDES: { routeId: string; title: string; cityId: string; place: string; credit: string; src?: string }[] = [
  { routeId: "week-classic", title: "The classic week", cityId: "santorini", place: "Santorini", credit: "Photo via Unsplash" },
  {
    routeId: "two-openjaw",
    title: "Two weeks, quieter islands",
    cityId: "amalfi",
    place: "The Amalfi Coast",
    credit: "Photo via Unsplash",
  },
  {
    routeId: "two-classic",
    title: "The full loop",
    cityId: "cinque",
    place: "Manarola, Cinque Terre",
    credit: "Photo: Timothy A. Gonsalves, CC BY-SA 4.0, via Wikimedia Commons",
  },
  { routeId: "week-value", title: "A week on a budget", cityId: "florence", place: "Florence", credit: "Photo via Unsplash" },
];

const HOLD_MS = 7000;

/** The catalog photos are card-sized. A full-bleed hero asks the source for a bigger original. */
function large(url: string) {
  return url.replace(/([?&])w=\d+/, "$1w=2400").replace("/1280px-", "/2560px-");
}

/**
 * The full-bleed opening: destination photos crossfade behind the headline, and the trips
 * underneath them are the controls. It moves on by itself unless someone is reading or pointing.
 */
export function HeroReel({
  children,
  nav,
  onPick,
}: {
  children: React.ReactNode;
  nav: React.ReactNode;
  /** A trip someone chose on purpose, so the routes map further down can show the same one. */
  onPick?: (routeId: string) => void;
}) {
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(false);
  const trips = useRef<HTMLOListElement | null>(null);

  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setStill(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (held || still || paused) return;
    const timer = window.setTimeout(() => {
      if (document.visibilityState === "visible") setActive((current) => (current + 1) % SLIDES.length);
    }, HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [active, held, still, paused]);

  // On phones the trips scroll sideways, so keep the one on screen that matches the photo.
  useEffect(() => {
    const list = trips.current;
    const item = list?.children[active] as HTMLElement | undefined;
    if (!list || !item || list.scrollWidth <= list.clientWidth) return;
    const left = list.scrollLeft + item.getBoundingClientRect().left - list.getBoundingClientRect().left - 20;
    list.scrollTo({ left, behavior: still ? "auto" : "smooth" });
  }, [active, still]);

  const slide = SLIDES[active];
  const route = ROUTES.find((r) => r.id === slide.routeId);

  return (
    <section className="reel" id="start" data-country={cityById(slide.cityId)?.country === "Greece" ? "greece" : "italy"}>
      <div className="reel-photos" aria-hidden="true">
        {SLIDES.map((item, index) => {
          const city = cityById(item.cityId);
          const country = city?.country === "Greece" ? "greece" : "italy";
          return (
            <div key={item.routeId} className={index === active ? `reel-photo ${country} on` : `reel-photo ${country}`}>
              {city && <Image src={large(item.src || city.image)} alt="" fill priority={index === 0} sizes="100vw" />}
            </div>
          );
        })}
      </div>
      <div className="reel-shade" aria-hidden="true" />

      {nav}

      <div className="reel-body">
        <div className="reel-copy">{children}</div>

        <div className="reel-foot">
          <p className="reel-place">
            <strong>{slide.place}</strong>
            {route && <span>on {slide.title.toLowerCase()}</span>}
            <small>{slide.credit}</small>
          </p>
          {!still && (
            <button type="button" className="reel-pause" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
              {paused ? "Play the photos" : "Pause the photos"}
            </button>
          )}
          <ol
            ref={trips}
            className="reel-trips"
            aria-label="Trips groups plan with Andiamo"
            onPointerEnter={() => setHeld(true)}
            onPointerLeave={() => setHeld(false)}
            onFocus={() => setHeld(true)}
            onBlur={(event) => {
              if (!trips.current?.contains(event.relatedTarget as Node)) setHeld(false);
            }}
          >
            {SLIDES.map((item, index) => {
              const trip = ROUTES.find((r) => r.id === item.routeId);
              if (!trip) return null;
              const nights = trip.stops.reduce((sum, stop) => sum + stop.nights, 0);
              const on = index === active;
              return (
                <li key={item.routeId}>
                  <button
                    type="button"
                    className={on ? "reel-trip on" : "reel-trip"}
                    aria-pressed={on}
                    onClick={() => {
                      setActive(index);
                      onPick?.(item.routeId);
                    }}
                  >
                    <span className="reel-trip-name">{item.title}</span>
                    <span className="reel-trip-stops">{trip.stops.map((stop) => cityById(stop.cityId)?.name).join(", ")}</span>
                    <RouteStripMini stops={trip.stops} />
                    <span className="reel-trip-cost">
                      {nightsWord(nights)} in {trip.stops.length} places
                    </span>
                    {on && !held && !still && !paused && (
                      <i className="reel-timer" key={active} style={{ animationDuration: `${HOLD_MS}ms` }} />
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
