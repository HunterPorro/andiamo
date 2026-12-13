"use client";

import { Avatar } from "@/components/ui/Avatar";
import { money } from "@/lib/logic";
import { balances, firstName, settle } from "@/lib/wallet";
import type { Expense, Member } from "@/lib/types";

/**
 * Where everyone stands after the fronted expenses, and the fewest payments that square it.
 * The bars share one scale centred on zero: left of the line owes, right of it is owed.
 */
export function SettleUp({ expenses, members }: { expenses: Expense[]; members: Member[] }) {
  const net = balances(expenses);
  const transfers = settle(expenses);
  const rows = members.map((member) => ({ member, value: Math.round(net.get(member.id) || 0) })).sort((a, b) => b.value - a.value);
  const scale = Math.max(1, ...rows.map((row) => Math.abs(row.value)));

  if (!expenses.length) {
    return <p className="fine">When someone fronts a cost, add it below and this shows who pays whom back.</p>;
  }

  return (
    <div className="settle">
      <ul className="balance-chart" aria-label="Where each person stands">
        {rows.map(({ member, value }, index) => {
          const share = (Math.abs(value) / scale) * 50;
          const side = value > 0 ? "owed" : value < 0 ? "owes" : "even";
          return (
            <li key={member.id} className={side} style={{ ["--i" as string]: index }}>
              <span className="balance-name">
                <Avatar name={member.name} />
                {member.name}
              </span>
              <span className="balance-track" aria-hidden="true">
                <i style={{ width: `${share}%`, [value >= 0 ? "left" : "right"]: "50%" }} />
              </span>
              <span className="balance-value">{value === 0 ? "Even" : value > 0 ? `Owed ${money(value)}` : `Owes ${money(-value)}`}</span>
            </li>
          );
        })}
      </ul>
      {transfers.length > 0 ? (
        <ol className="payments" aria-label="Payments that settle it">
          {transfers.map((row) => (
            <li key={`${row.fromId}-${row.toId}`}>
              <span>{firstName(members, row.fromId)}</span>
              <svg viewBox="0 0 48 12" aria-hidden="true">
                <path d="M2 6h40M36 1.5 43 6l-7 4.5" />
              </svg>
              <span>{firstName(members, row.toId)}</span>
              <b>{money(row.amount)}</b>
            </li>
          ))}
        </ol>
      ) : (
        <p className="fine">Everyone is square.</p>
      )}
      {transfers.length > 0 && (
        <p className="fine">
          {transfers.length === 1 ? "One payment settles it." : `${transfers.length} payments settle it`}
          {transfers.length > 1 ? `, instead of everyone paying everyone back.` : ""}
        </p>
      )}
    </div>
  );
}
