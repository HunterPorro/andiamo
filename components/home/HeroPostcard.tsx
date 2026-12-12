"use client";

import { useRef } from "react";
import Image from "next/image";
import { routeCodes } from "@/lib/codes";
import { demoData } from "@/lib/demo";
import { addDays, buildPlan, initialStops, midpoint, money, pretty } from "@/lib/logic";

const PHOTO = {
  src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e9/Manarola_NW_Cinque_Terre_Sep23_A7C_07233.jpg/1280px-Manarola_NW_Cinque_Terre_Sep23_A7C_07233.jpg",
  alt: "Manarola in bright daylight above the Ligurian Sea",
  credit: "Photo: Timothy A. Gonsalves, CC BY-SA 4.0, via Wikimedia Commons",
};

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

/** Everything on the card comes from the sample group, so it matches what the demo trip shows. */
function sampleTicket() {
  const { members, hearts, trips } = demoData();
  const plan = buildPlan(members, hearts);
  const stops = initialStops(plan);
  const nights = stops.reduce((sum, stop) => sum + stop.nights, 0);
  const [y, m, d] = plan.start.split("-").map(Number);
  return {
    name: trips[0].name,
    codes: routeCodes(stops, "PHL", 6),
    dates: `${pretty(plan.start)} – ${pretty(addDays(plan.start, nights))}`,
    going: members.length,
    each: plan.cost ? money(midpoint(plan.cost.total)) : "",
    postmark: `${d} ${ROMAN[m - 1]} ${String(y).slice(2)}`,
    firstCity: stops[0]?.name || "Roma",
  };
}

/**
 * The hero picture: a postcard from Manarola with the group's ticket laid over it.
 * Plays once on load: the card settles, the ticket slides in, the route draws, the postmark lands.
 */
export function HeroPostcard() {
  const ticket = sampleTicket();
  const scene = useRef<HTMLElement | null>(null);

  // A slight tilt toward the pointer. Written straight to CSS variables so React never re-renders.
  function tilt(event: React.PointerEvent<HTMLElement>) {
    const node = scene.current;
    if (!node || event.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = node.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    node.style.setProperty("--ry", `${(x * 6).toFixed(2)}deg`);
    node.style.setProperty("--rx", `${(-y * 6).toFixed(2)}deg`);
  }
  function settle() {
    scene.current?.style.setProperty("--rx", "0deg");
    scene.current?.style.setProperty("--ry", "0deg");
  }
  const codes = ticket.codes;
  const step = 300 / (codes.length - 1);

  return (
    <figure
      ref={scene}
      className="postcard-scene"
      onPointerMove={tilt}
      onPointerLeave={settle}
      aria-label={`A sample trip ticket: ${codes.join(" to ")}`}
    >
      <div className="postcard">
        <Image src={PHOTO.src} alt={PHOTO.alt} fill priority sizes="(max-width: 860px) 92vw, 520px" />
        <svg className="postmark" viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="44" />
          <circle cx="60" cy="60" r="36" />
          <path id="pm-arc" d="M 26 60 A 34 34 0 0 1 94 60" fill="none" stroke="none" />
          <text>
            <textPath href="#pm-arc" startOffset="50%" textAnchor="middle">
              {ticket.firstCity === "Rome" ? "Roma" : ticket.firstCity}
            </textPath>
          </text>
          <text x="60" y="70" textAnchor="middle" className="pm-date">
            {ticket.postmark}
          </text>
          <g className="pm-waves">
            <path d="M-40 46 q8 -6 16 0 t16 0 t16 0" />
            <path d="M-40 58 q8 -6 16 0 t16 0 t16 0" />
            <path d="M-40 70 q8 -6 16 0 t16 0 t16 0" />
          </g>
        </svg>
        <figcaption className="photo-credit">{PHOTO.credit}</figcaption>
      </div>

      <div className="hero-ticket">
        <div className="hero-ticket-main">
          <p className="hero-ticket-name">{ticket.name}</p>
          <svg className="hero-route-line" viewBox="0 0 320 64" aria-hidden="true">
            <path className="track" d={`M10 40 ${codes.map((_, i) => `L${10 + i * step} ${i % 2 ? 22 : 40}`).join(" ")}`} />
            {codes.map((code, i) => (
              <g key={`${code}-${i}`} className="stop" style={{ ["--i" as string]: i }}>
                <circle cx={10 + i * step} cy={i % 2 ? 22 : 40} r={i === 0 || i === codes.length - 1 ? 4.5 : 3.5} />
                <text x={10 + i * step} y={i % 2 ? 12 : 58} textAnchor="middle">
                  {code}
                </text>
              </g>
            ))}
          </svg>
          <dl>
            <div>
              <dt>Dates</dt>
              <dd>{ticket.dates}</dd>
            </div>
            <div>
              <dt>Going</dt>
              <dd>
                {ticket.going} of {ticket.going}
              </dd>
            </div>
            <div>
              <dt>Each</dt>
              <dd>about {ticket.each}</dd>
            </div>
          </dl>
        </div>
        <div className="hero-ticket-stub" aria-hidden="true">
          <span>Seat</span>
          <b>5A</b>
        </div>
      </div>
    </figure>
  );
}
