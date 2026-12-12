"use client";

import { demoData } from "@/lib/demo";
import { money, overlapInfo, pretty } from "@/lib/logic";
import { BudgetChart } from "@/components/ui/BudgetChart";

const { members } = demoData();

/** The sample group's budgets as bars, with the stretch everyone can afford lit up. */
export function BudgetOverlap() {
  const dates = overlapInfo(members).best;
  const tightest = members.reduce((a, b) => (b.budgetMax < a.budgetMax ? b : a));
  const pickiest = members.reduce((a, b) => (b.budgetMin > a.budgetMin ? b : a));

  return (
    <div className="overlap-viz">
      <BudgetChart members={members} />
      <div className="overlap-copy">
        <h2>Five budgets, one number to plan around</h2>
        <p>
          {tightest.name.split(" ")[0]} can spend {money(tightest.budgetMax)} at most. {pickiest.name.split(" ")[0]} would rather not go
          under {money(pickiest.budgetMin)}. So the plan aims for that gap and says so plainly when a city or a hotel would break it.
        </p>
        <p>
          Dates work the same way. Everyone is free from {pretty(dates[0])} to {pretty(dates[dates.length - 1])}, so the trip fits inside
          that window.
        </p>
      </div>
    </div>
  );
}
