import type { Expense, Member, PoolItem, PoolKind } from "./types";

export function poolPaid(item: PoolItem) {
  return item.shares.filter((share) => share.status === "paid").reduce((sum, share) => sum + share.amount, 0);
}

export function poolDue(item: PoolItem) {
  return item.shares.reduce((sum, share) => sum + share.amount, 0);
}

export type Transfer = { fromId: string; toId: string; amount: number };

export function settle(expenses: Expense[]): Transfer[] {
  const net = new Map<string, number>();
  expenses.forEach((expense) => {
    const ids = expense.memberIds.length ? expense.memberIds : [expense.payerId];
    const n = ids.length;
    const base = Math.floor(expense.amount / n);
    let drift = expense.amount - base * n;
    ids.forEach((id) => {
      const extra = drift > 0 ? 1 : 0;
      drift -= extra;
      net.set(id, (net.get(id) || 0) - (base + extra));
    });
    net.set(expense.payerId, (net.get(expense.payerId) || 0) + expense.amount);
  });
  const debtors = [...net.entries()].filter(([, value]) => value < 0).map(([id, value]) => ({ id, left: -value }));
  const creditors = [...net.entries()].filter(([, value]) => value > 0).map(([id, value]) => ({ id, left: value }));
  const transfers: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(debtors[i].left, creditors[j].left);
    if (amount > 0) transfers.push({ fromId: debtors[i].id, toId: creditors[j].id, amount });
    debtors[i].left -= amount;
    creditors[j].left -= amount;
    if (debtors[i].left === 0) i += 1;
    if (creditors[j].left === 0) j += 1;
  }
  return transfers;
}

export const DEFAULT_POLICY =
  "If someone drops out after paying, the organizer refunds them from the pool before booking. Andiamo does not hold the money.";

export function processingCents(amountDollars: number) {
  return Math.round(amountDollars * 100 * 0.029) + 30;
}

export function venmoRequest(amount: number, note: string, handle?: string) {
  const url = new URL("https://venmo.com/");
  url.searchParams.set("txn", "charge");
  url.searchParams.set("amount", String(amount));
  url.searchParams.set("note", note);
  if (handle) url.searchParams.set("recipients", handle.replace(/^@/, ""));
  return url.toString();
}

export function feeCents(amountDollars: number, percent: number) {
  if (!percent) return 0;
  return Math.max(0, Math.round(amountDollars * 100 * (percent / 100)));
}

export function kindLabel(kind: PoolKind) {
  if (kind === "flight") return "Flights";
  if (kind === "stay") return "Stay";
  if (kind === "ferry") return "Ferry";
  if (kind === "ticket") return "Ticket";
  return "Other";
}

export function firstName(members: Member[], id: string) {
  return members.find((member) => member.id === id)?.name.split(" ")[0] || "Someone";
}
