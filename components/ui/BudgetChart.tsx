"use client";

import { budgetOverlap, budgetScale, money } from "@/lib/logic";
import { avatarColor } from "@/lib/palette";
import { useInView } from "@/components/ui/useInView";
import type { Member } from "@/lib/types";

/**
 * Each person's budget as a bar on one shared axis, with the stretch that works for all of them
 * lit. When nobody's ranges meet, the gap between the tightest ceiling and the highest floor is
 * marked instead, since that's the conversation the group needs to have.
 */
export function BudgetChart({ members, tone = "dark" }: { members: Member[]; tone?: "dark" | "light" }) {
  const [ref, seen] = useInView<HTMLDivElement>();
  const overlap = budgetOverlap(members);
  if (!overlap) return null;
  const { low, high, ticks } = budgetScale(members);
  const pct = (n: number) => `${((n - low) / (high - low)) * 100}%`;
  const from = Math.min(overlap.floor, overlap.ceiling);
  const to = Math.max(overlap.floor, overlap.ceiling);
  const label = overlap.ok
    ? `Budgets overlap between ${money(overlap.floor)} and ${money(overlap.ceiling)}`
    : `No overlap: the tightest budget stops at ${money(overlap.ceiling)}, the highest floor is ${money(overlap.floor)}`;

  return (
    <div ref={ref} className={`overlap-chart ${tone}${seen ? " seen" : ""}`} role="img" aria-label={label}>
      <div className="overlap-plot">
        <div
          className={overlap.ok ? "overlap-band" : "overlap-band gap"}
          style={{ left: pct(from), width: `calc(${pct(to)} - ${pct(from)})` }}
        >
          <span>{overlap.ok ? `${money(overlap.floor)}–${money(overlap.ceiling)}` : `${money(to - from)} apart`}</span>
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
          {ticks.map((n) => (
            <span key={n} style={{ left: pct(n) }}>
              {money(n)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
