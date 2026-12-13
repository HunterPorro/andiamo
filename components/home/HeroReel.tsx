"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { PLACES } from "@/lib/places";

/** The opening photos: one per stop, from the same licensed galleries the place pages use. */
const SLIDES: { cityId: string; shot: number; place: string }[] = [
  { cityId: "santorini", shot: 0, place: "Oia, Santorini" },
  { cityId: "amalfi", shot: 1, place: "Positano, Amalfi Coast" },
  { cityId: "cinque", shot: 0, place: "Manarola, Cinque Terre" },
  { cityId: "milos", shot: 0, place: "Sarakiniko, Milos" },
  { cityId: "rome", shot: 0, place: "The Colosseum, Rome" },
  { cityId: "naxos", shot: 0, place: "The Portara, Naxos" },
  { cityId: "florence", shot: 0, place: "Florence from the hills" },
  { cityId: "paros", shot: 0, place: "Naoussa, Paros" },
  { cityId: "athens", shot: 0, place: "The Acropolis, Athens" },
  { cityId: "mykonos", shot: 0, place: "The windmills, Mykonos" },
];

const GREEK = new Set(["santorini", "milos", "naxos", "paros", "athens", "mykonos"]);
const HOLD_MS = 6500;

/**
 * Full-bleed destination photos behind one sentence and one form. The photos change on their
 * own; the dashes at the bottom say where you are and let you jump.
 */
export function HeroReel({ children, nav }: { children: React.ReactNode; nav: React.ReactNode }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(false);
  // Load each photo only once it is next, so the first paint is one image, not ten.
  const [loaded, setLoaded] = useState(2);

  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setStill(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    setLoaded((n) => Math.max(n, Math.min(SLIDES.length, active + 2)));
    if (still || paused) return;
    const timer = window.setTimeout(() => {
      if (document.visibilityState === "visible") setActive((current) => (current + 1) % SLIDES.length);
    }, HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [active, still, paused]);

  const slide = SLIDES[active];
  const shot = PLACES[slide.cityId]?.gallery[slide.shot];

  return (
    <section className="reel" id="start">
      <div className="reel-photos" aria-hidden="true">
        {SLIDES.map((item, index) => {
          const photo = PLACES[item.cityId]?.gallery[item.shot];
          return (
            <div key={item.place} className={`reel-photo ${GREEK.has(item.cityId) ? "greece" : "italy"}${index === active ? " on" : ""}`}>
              {photo && index < loaded && <Image src={photo.src} alt="" fill priority={index === 0} sizes="100vw" />}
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
            <strong key={slide.place}>{slide.place}</strong>
            {shot && <small>{shot.credit}</small>}
          </p>
          <div className="reel-dashes">
            {SLIDES.map((item, index) => (
              <button
                key={item.place}
                type="button"
                aria-label={`Show ${item.place}`}
                aria-current={index === active}
                className={index === active ? "on" : undefined}
                onClick={() => setActive(index)}
              >
                {index === active && !still && !paused && <i key={active} style={{ animationDuration: `${HOLD_MS}ms` }} />}
              </button>
            ))}
            {!still && (
              <button
                type="button"
                className="reel-pause"
                aria-label={paused ? "Play the photos" : "Pause the photos"}
                aria-pressed={paused}
                onClick={() => setPaused((p) => !p)}
              >
                <svg viewBox="0 0 12 12" aria-hidden>
                  {paused ? <path d="M3 1.5v9l7.5-4.5z" /> : <path d="M2.5 1.5h2.5v9H2.5zM7 1.5h2.5v9H7z" />}
                </svg>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
