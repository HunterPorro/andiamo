"use client";

import { fitAgainst, midpoint, moneyEur, moneyRangeEur, PRICE_NOTE, type Cost } from "@/lib/logic";

export function CostLead({ cost, ceiling }: { cost: Cost; ceiling: number | null }) {
  const mid = midpoint(cost.total);
  const fit = ceiling != null && Number.isFinite(ceiling) ? fitAgainst(mid, ceiling) : null;
  const over = fit != null && !fit.startsWith("Fits");
  return (
    <div className="cost-lead">
      <div className="price">{moneyEur(mid)}</div>
      <p className="per">per person</p>
      <p className="muted">Range {moneyRangeEur(cost.total)}</p>
      {fit && <p className={over ? "fit over" : "fit ok"}>{fit}</p>}
      <p className="muted">{PRICE_NOTE}</p>
    </div>
  );
}
