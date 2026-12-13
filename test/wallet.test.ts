import assert from "node:assert/strict";
import test from "node:test";
import { balances, expenseLabel, expenseUsd, settle, venmoPay } from "../lib/wallet";
import { equalShares } from "../lib/store";
import type { Expense } from "../lib/types";

const expense = (payerId: string, amount: number, memberIds: string[], currency?: Expense["currency"]): Expense => ({
  id: `${payerId}-${amount}`,
  tripId: "t",
  payerId,
  title: "x",
  amount,
  currency,
  memberIds,
  createdAt: "",
});

test("euro expenses convert to dollars and keep both in the label", () => {
  assert.equal(expenseUsd({ amount: 100 }), 100);
  assert.equal(expenseUsd({ amount: 100, currency: "EUR" }), 108);
  assert.equal(expenseLabel({ amount: 186, currency: "EUR" }), "€186 ($201)");
});

test("balances add to zero and rounding never loses a dollar", () => {
  const net = balances([expense("a", 100, ["a", "b", "c"]), expense("b", 30, ["a", "b"])]);
  const total = [...net.values()].reduce((sum, n) => sum + n, 0);
  assert.equal(total, 0);
  assert.equal(net.get("a"), 100 - 34 - 15);
});

test("settling up needs at most one transfer per debtor here", () => {
  const transfers = settle([expense("a", 90, ["a", "b", "c"]), expense("b", 30, ["b", "c"])]);
  assert.deepEqual(transfers, [
    { fromId: "c", toId: "a", amount: 45 },
    { fromId: "b", toId: "a", amount: 15 },
  ]);
});

test("equal shares spread the remainder one dollar at a time", () => {
  assert.deepEqual(
    equalShares(["a", "b", "c"], 100).map((share) => share.amount),
    [34, 33, 33],
  );
});

test("the Venmo button pays the organizer instead of charging them", () => {
  const url = new URL(venmoPay(650, "Flights deposit (Andiamo)", "@maya-chen"));
  assert.equal(url.searchParams.get("txn"), "pay");
  assert.equal(url.searchParams.get("amount"), "650");
  assert.equal(url.searchParams.get("recipients"), "maya-chen");
});
