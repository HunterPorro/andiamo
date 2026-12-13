"use client";

import { CITIES, cityById } from "@/lib/catalog";
import { avatarColor } from "@/lib/palette";
import { useInView } from "@/components/ui/useInView";

const PEOPLE = [
  { name: "Maya", from: 2, to: 16, budget: 0.72 },
  { name: "Jordan", from: 5, to: 19, budget: 0.55 },
  { name: "Priya", from: 0, to: 14, budget: 0.9 },
  { name: "Alex", from: 6, to: 20, budget: 0.62 },
  { name: "Sam", from: 3, to: 17, budget: 0.48 },
];
const OVERLAP = { from: 6, to: 14 };
const DAYS = 21;

const STOPS = ["rome", "florence", "amalfi", "athens", "naxos"];

/** Plots the five stops on a small box by longitude and latitude. */
function project(id: string) {
  const city = cityById(id)!;
  const x = ((city.lng - 9) / (27 - 9)) * 260 + 20;
  const y = ((44.5 - city.lat) / (44.5 - 36)) * 150 + 20;
  return { x, y, name: city.name };
}

/**
 * Three small pictures of what happens, played once when they scroll into view: answers come in,
 * the dates line up, and the route draws itself.
 */
export function HowItWorks() {
  const [ref, seen] = useInView<HTMLOListElement>(0.35);
  const points = STOPS.map(project);
  const path = points.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");

  return (
    <ol ref={ref} className={seen ? "how seen" : "how"}>
      <li>
        <div className="how-art how-answers" aria-hidden="true">
          {PEOPLE.map((p, i) => (
            <div key={p.name} className="how-row" style={{ ["--i" as string]: i }}>
              <span className="how-face" style={{ background: avatarColor(p.name) }}>
                {p.name[0]}
              </span>
              <span className="how-name">{p.name}</span>
              <span className="how-budget">
                <i style={{ width: `${p.budget * 100}%` }} />
              </span>
              <svg className="how-check" viewBox="0 0 16 16">
                <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
              </svg>
            </div>
          ))}
        </div>
        <h3>Everyone answers once</h3>
        <p>Dates, budget and what they want from the trip. Two minutes, no account.</p>
      </li>
      <li>
        <div className="how-art how-dates" aria-hidden="true">
          <div className="how-lanes">
            <div
              className="how-band"
              style={{ left: `${(OVERLAP.from / DAYS) * 100}%`, width: `${((OVERLAP.to - OVERLAP.from) / DAYS) * 100}%` }}
            >
              <span>June 7 to 15</span>
            </div>
            {PEOPLE.map((p, i) => (
              <div key={p.name} className="how-lane" style={{ ["--i" as string]: i }}>
                <i
                  style={{
                    left: `${(p.from / DAYS) * 100}%`,
                    width: `${((p.to - p.from) / DAYS) * 100}%`,
                    background: avatarColor(p.name),
                  }}
                />
              </div>
            ))}
          </div>
          <div className="how-axis">
            <span>Jun 1</span>
            <span>Jun 21</span>
          </div>
        </div>
        <h3>The dates line up</h3>
        <p>Andiamo finds the days and the price that work for all five.</p>
      </li>
      <li>
        <div className="how-art how-route" aria-hidden="true">
          <svg viewBox="0 0 300 190">
            {CITIES.filter((c) => !STOPS.includes(c.id)).map((c) => {
              const p = project(c.id);
              return <circle key={c.id} className="how-other" cx={p.x} cy={p.y} r={3.5} />;
            })}
            <path className="how-path-shadow" d={path} />
            <path className="how-path" d={path} pathLength={1} />
            {points.map((p, i) => (
              <g key={p.name} className="how-stop" style={{ ["--i" as string]: i }}>
                <circle cx={p.x} cy={p.y} r={7} />
                <text x={p.x + (i >= 3 ? -12 : 12)} y={p.y + 4} textAnchor={i >= 3 ? "end" : "start"}>
                  {p.name}
                </text>
              </g>
            ))}
          </svg>
        </div>
        <h3>One route everyone can change</h3>
        <p>Drag the stops, swap a city, and the days and costs follow.</p>
      </li>
    </ol>
  );
}
