import type { Expense, Member, PoolItem, PoolKind } from "./types";

const IDS = ["maya", "jordan", "priya", "alex", "sam"];

export function demoPools(tripId: string): PoolItem[] {
  const share = (memberId: string, amount: number, paid?: "stripe" | "outside"): PoolItem["shares"][number] => ({
    memberId,
    amount,
    status: paid ? "paid" : "pending",
    method: paid,
    paidAt: paid ? "2026-12-08T00:00:00.000Z" : undefined,
  });
  return [
    {
      id: "pool-flights",
      tripId,
      title: "Flights deposit",
      kind: "flight",
      total: 650 * IDS.length,
      due: "2027-03-15",
      note: "$650 per person is a deposit on the flight home from Athens, not the full fare. The organizer books the ticket and collects the rest then.",
      shares: IDS.map((id) => share(id, 650, id === "maya" || id === "jordan" ? "stripe" : undefined)),
      createdAt: "2026-12-08T00:00:00.000Z",
    },
    {
      id: "pool-villa",
      tripId,
      title: "Naxos villa, 4 nights",
      kind: "stay",
      total: 1240,
      due: "2027-02-20",
      note: "One apartment in Chora, split five ways. The organizer pays the host after the pool clears.",
      shares: equal(IDS, 1240),
      createdAt: "2026-12-08T00:00:00.000Z",
    },
    {
      id: "pool-ferry",
      tripId,
      title: "Ferry Athens to Naxos",
      kind: "ferry",
      total: 45 * IDS.length,
      due: "2027-05-01",
      note: "Blue Star or Seajets, one way. Book together so the group is on the same boat.",
      shares: IDS.map((id) => share(id, 45, id === "priya" ? "outside" : undefined)),
      createdAt: "2026-12-08T00:00:00.000Z",
    },
  ];
}

export function demoExpenses(tripId: string): Expense[] {
  return [
    {
      id: "expense-airbnb",
      tripId,
      payerId: "alex",
      title: "Rome Airbnb deposit",
      amount: 1240,
      memberIds: IDS,
      createdAt: "2026-12-08T00:00:00.000Z",
    },
  ];
}

function equal(memberIds: string[], total: number): PoolItem["shares"] {
  const n = memberIds.length || 1;
  const base = Math.floor(total / n);
  let drift = total - base * n;
  return memberIds.map((memberId) => {
    const extra = drift > 0 ? 1 : 0;
    drift -= extra;
    return { memberId, amount: base + extra, status: "pending" };
  });
}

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

export function displayPools(tripDemo: boolean | undefined, tripId: string, pools: PoolItem[]) {
  if (pools.length) return pools;
  return tripDemo ? demoPools(tripId) : [];
}

export function displayExpenses(tripDemo: boolean | undefined, tripId: string, expenses: Expense[]) {
  if (expenses.length) return expenses;
  return tripDemo ? demoExpenses(tripId) : [];
}

export function firstName(members: Member[], id: string) {
  return members.find((member) => member.id === id)?.name.split(" ")[0] || "Someone";
}
