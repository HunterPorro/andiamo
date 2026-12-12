"use client";

import { demoData } from "@/lib/demo";
import { budgetOverlap, money, overlapInfo, pretty } from "@/lib/logic";
import { avatarColor } from "@/lib/palette";
import { useInView } from "@/components/ui/useInView";

const { members } = demoData();
const LOW = 800;
const HIGH = 4000;
const pct = (n: number) => `${((n - LOW) / (HIGH - LOW)) * 100}%`;

/** The sample group's budgets as bars, with the stretch everyone can afford lit up. */
export function BudgetOverlap() {
  const [ref, seen] = useInView<HTMLDivElement>();
  const overlap = budgetOverlap(members)!;
  const dates = overlapInfo(members).best;
  const tightest = members.reduce((a, b) => (b.budgetMax < a.budgetMax ? b : a));
  const pickiest = members.reduce((a, b) => (b.budgetMin > a.budgetMin ? b : a));

  return (
    <div ref={ref} className={seen ? "overlap-viz seen" : "overlap-viz"}>
      <div
        className="overlap-chart"
        role="img"
        aria-label={`Five budgets overlap between ${money(overlap.floor)} and ${money(overlap.ceiling)}`}
      >
        <div className="overlap-plot">
          <div
            className="overlap-band"
            style={{ left: pct(overlap.floor), width: `calc(${pct(overlap.ceiling)} - ${pct(overlap.floor)})` }}
          >
            <span>
              {money(overlap.floor)}–{money(overlap.ceiling)}
            </span>
          </div>
          {members.map((member, i) => (
            <div className="overlap-row" key={member.id} style={{ ["--i" as string]: i }}>
              <span className="overlap-name">{member.name.split(" ")[0]}</span>
              <span className="overlap-track">
                <span
                  className="overlap-bar"
                  style={{
                    left: pct(member.budgetMin),
                    width: `calc(${pct(member.budgetMax)} - ${pct(member.budgetMin)})`,
                    background: avatarColor(member.name),
                  }}
                />
              </span>
            </div>
          ))}
          <div className="overlap-axis" aria-hidden="true">
            {[1000, 2000, 3000, 4000].map((n) => (
              <span key={n} style={{ left: pct(n) }}>
                {money(n)}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="overlap-copy">
        <h2>Five budgets, one number to plan around</h2>
        <p>
          {tightest.name.split(" ")[0]} can spend {money(tightest.budgetMax)} at most. {pickiest.name.split(" ")[0]} would rather not go
          under {money(pickiest.budgetMin)}. So the plan aims for that gap and says so plainly when a city or a hotel would break it.
        </p>
        <p>
          Dates work the same way. Everyone is free from {pretty(dates[0])} to {pretty(dates[dates.length - 1])}, so that is the trip.
        </p>
      </div>
    </div>
  );
}
