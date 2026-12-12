import { USD_PER_EUR, money } from "./logic";
import type { Expense, Member, PoolItem, PoolKind } from "./types";

export function poolPaid(item: PoolItem) {
  return item.shares.filter((share) => share.status === "paid").reduce((sum, share) => sum + share.amount, 0);
}

export function poolDue(item: PoolItem) {
  return item.shares.reduce((sum, share) => sum + share.amount, 0);
}

export type Transfer = { fromId: string; toId: string; amount: number };

/** Whole dollars. Euro expenses convert at the same fixed rate the estimates use. */
export function expenseUsd(expense: Pick<Expense, "amount" | "currency">) {
  return expense.currency === "EUR" ? Math.round(expense.amount * USD_PER_EUR) : expense.amount;
}

/** "€186 ($201)" for euro expenses, "$248" for dollar ones. */
export function expenseLabel(expense: Pick<Expense, "amount" | "currency">) {
  if (expense.currency !== "EUR") return money(expense.amount);
  return `€${expense.amount.toLocaleString("en-US")} (${money(expenseUsd(expense))})`;
}

/**
 * Net position per person in dollars. Positive means the group owes them.
 * Splits are whole dollars; the leftover cents go to the first people in the split
 * so the totals always balance to zero.
 */
export function balances(expenses: Expense[]): Map<string, number> {
  const net = new Map<string, number>();
  const add = (id: string, n: number) => net.set(id, (net.get(id) || 0) + n);
  for (const expense of expenses) {
    const usd = expenseUsd(expense);
    const ids = expense.memberIds.length ? expense.memberIds : [expense.payerId];
    const base = Math.floor(usd / ids.length);
    let drift = usd - base * ids.length;
    for (const id of ids) {
      const extra = drift > 0 ? 1 : 0;
      drift -= extra;
      add(id, -(base + extra));
    }
    add(expense.payerId, usd);
  }
  return net;
}

/**
 * Who pays whom to get everyone back to zero.
 * Greedy largest-first matching: at most n - 1 transfers for n people, which is what
 * a group actually wants to see.
 */
export function settle(expenses: Expense[]): Transfer[] {
  const net = balances(expenses);
  const debtors = [...net.entries()].filter(([, v]) => v < 0).map(([id, v]) => ({ id, left: -v }));
  const creditors = [...net.entries()].filter(([, v]) => v > 0).map(([id, v]) => ({ id, left: v }));
  debtors.sort((a, b) => b.left - a.left);
  creditors.sort((a, b) => b.left - a.left);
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

/** A Venmo payment to the organizer, filled in with the amount and note. The payer still confirms it in Venmo. */
export function venmoPay(amount: number, note: string, handle?: string) {
  const url = new URL("https://venmo.com/");
  url.searchParams.set("txn", "pay");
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
