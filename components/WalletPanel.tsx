"use client";

import { useState } from "react";
import { money, pretty } from "@/lib/logic";
import { DEFAULT_POLICY, displayExpenses, displayPools, firstName, kindLabel, poolDue, poolPaid, settle, venmoRequest } from "@/lib/wallet";
import type { Bundle, Member, PoolKind } from "@/lib/types";
import { WhoPicker } from "./WhoPicker";

const COLORS = ["#003580", "#006ce4", "#0f766e", "#e8590c", "#7c3aed", "#b45309"];

const KINDS: { id: PoolKind; label: string }[] = [
  { id: "flight", label: "Flights" },
  { id: "stay", label: "Stay" },
  { id: "ferry", label: "Ferry" },
  { id: "ticket", label: "Ticket" },
  { id: "other", label: "Other" },
];

export function WalletPanel({
  bundle,
  me,
  feePercent,
  paymentsLive,
  onChange,
  onClaim,
}: {
  bundle: Bundle;
  me: Member | null;
  feePercent: number;
  paymentsLive: boolean;
  onChange: (bundle: Bundle) => void;
  onClaim?: (id: string) => void;
}) {
  const members = [...bundle.members].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const organizer = members[0];
  const isOrganizer = Boolean(me && organizer && me.id === organizer.id);
  const pools = displayPools(bundle.trip.demo, bundle.trip.id, bundle.pools);
  const expenses = displayExpenses(bundle.trip.demo, bundle.trip.id, bundle.expenses);
  const collected = pools.reduce((sum, pool) => sum + poolPaid(pool), 0);
  const owed = pools.reduce((sum, pool) => sum + poolDue(pool), 0);
  const transfers = settle(expenses);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<PoolKind>("flight");
  const [amount, setAmount] = useState(650);
  const [scope, setScope] = useState<"each" | "total">("each");
  const [due, setDue] = useState("2027-03-15");
  const [custom, setCustom] = useState(false);
  const [shares, setShares] = useState<Record<string, number>>({});
  const [expenseTitle, setExpenseTitle] = useState("");
  const [expenseAmount, setExpenseAmount] = useState(248);
  const [payerId, setPayerId] = useState(organizer?.id || "");
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const saved = bundle.settings;
  const [policy, setPolicy] = useState(saved?.policy || DEFAULT_POLICY);
  const [passFee, setPassFee] = useState(Boolean(saved?.passStripeFee));
  const [venmo, setVenmo] = useState(saved?.venmo || "");
  const [zelle, setZelle] = useState(saved?.zelle || "");
  const myShares = me
    ? pools.flatMap((pool) =>
        pool.shares
          .filter((share) => share.memberId === me.id && share.status === "pending")
          .map((share) => ({ ...share, due: pool.due, title: pool.title })),
      )
    : [];
  const youOwe = myShares.reduce((sum, share) => sum + share.amount, 0);
  const youBy = [...myShares].sort((a, b) => a.due.localeCompare(b.due))[0]?.due;
  const activity = pools
    .flatMap((pool) =>
      pool.shares
        .filter((share) => share.status === "paid")
        .map((share) => ({
          id: `${pool.id}-${share.memberId}`,
          at: share.paidAt || pool.createdAt,
          text: `${firstName(members, share.memberId)} paid ${money(share.amount)} toward ${pool.title} ${share.method === "outside" ? "outside the app" : "with Stripe"}`,
        })),
    )
    .sort((a, b) => b.at.localeCompare(a.at));

  const total = scope === "each" ? amount * Math.max(1, members.length) : amount;

  async function post(body: unknown) {
    const res = await fetch(`/api/trips/${bundle.trip.code}/wallet`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Could not update the wallet.");
    onChange(json);
  }

  async function createPool(e: React.FormEvent) {
    e.preventDefault();
    setBusy("pool");
    setNote(null);
    try {
      const customShares = custom
        ? members.map((member) => ({ memberId: member.id, amount: Math.round(shares[member.id] || 0), status: "pending" as const }))
        : undefined;
      if (customShares && customShares.reduce((sum, share) => sum + share.amount, 0) !== total) {
        setNote("Custom amounts have to add up to the pool total.");
        return;
      }
      await post({
        action: "pool",
        title,
        kind,
        total,
        due,
        note: scope === "each" ? `${money(amount)} per person.` : "Split across the group.",
        shares: customShares,
      });
      setTitle("");
      setNote("Added to the wallet.");
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Could not add that.");
    } finally {
      setBusy(null);
    }
  }

  async function pay(poolId: string, memberId: string) {
    setBusy(`pay-${poolId}-${memberId}`);
    setNote(null);
    try {
      const res = await fetch(`/api/trips/${bundle.trip.code}/wallet/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ poolId, memberId }),
      });
      const json = await res.json();
      if (!res.ok || !json.url) throw new Error(json.error || "Checkout did not start.");
      window.location.href = json.url;
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Checkout did not start.");
      setBusy(null);
    }
  }

  async function saveSettings(next: { policy?: string; passStripeFee?: boolean; venmo?: string; zelle?: string }) {
    setBusy("settings");
    try {
      await post({
        action: "settings",
        policy: next.policy ?? policy,
        passStripeFee: next.passStripeFee ?? passFee,
        venmo: next.venmo ?? venmo,
        zelle: next.zelle ?? zelle,
      });
      setNote("Saved for the group.");
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Could not save that.");
    } finally {
      setBusy(null);
    }
  }

  async function markOutside(poolId: string, memberId: string) {
    setBusy(`out-${poolId}-${memberId}`);
    try {
      await post({ action: "paid", poolId, memberId, method: "outside" });
      setNote("Marked paid outside the app.");
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Could not mark that.");
    } finally {
      setBusy(null);
    }
  }

  async function addFronted(e: React.FormEvent) {
    e.preventDefault();
    setBusy("expense");
    try {
      await post({ action: "expense", payerId, title: expenseTitle, amount: expenseAmount });
      setExpenseTitle("");
      setNote("Added to settle-up.");
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Could not add that expense.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="stack">
      <section className="card wallet-lead">
        <p className="kicker">Trip wallet</p>
        <h2>Pool the money, then the organizer books</h2>
        {me && youOwe > 0 && youBy && (
          <p className="you-owe">
            You owe {money(youOwe)} by {pretty(youBy)}.
          </p>
        )}
        {!me && onClaim && <WhoPicker members={members} onClaim={onClaim} />}
        <div className="facts">
          <div>
            <span>Collected</span>
            <b>{money(collected)}</b>
          </div>
          <div>
            <span>Still due</span>
            <b>{money(Math.max(0, owed - collected))}</b>
          </div>
          <div>
            <span>People</span>
            <b>{members.length}</b>
          </div>
        </div>
        <table className="breakdown">
          <tbody>
            {pools.map((pool) => {
              const paid = poolPaid(pool);
              const dueNow = poolDue(pool);
              return (
                <tr key={pool.id}>
                  <td>{pool.title}</td>
                  <td>Collected {money(paid)}</td>
                  <td>Still due {money(Math.max(0, dueNow - paid))}</td>
                </tr>
              );
            })}
            <tr>
              <td>All items</td>
              <td>Collected {money(collected)}</td>
              <td>Still due {money(Math.max(0, owed - collected))}</td>
            </tr>
          </tbody>
        </table>
        <p className="fine">
          Payments collect to the organizer’s Stripe account{organizer ? ` (${organizer.name.split(" ")[0]})` : ""}. The organizer books the
          flights, the villa, and the ferry, and pays the host. Andiamo does not hold the money.
          {feePercent > 0 ? ` A ${feePercent}% platform fee is added as its own line at checkout.` : " The platform fee is 0%."}
          {passFee
            ? " Stripe processing is a separate line the payer pays, about 2.9% plus $0.30."
            : " Stripe processing is off. When the organizer turns it on, the payer pays it as its own line."}
        </p>
        <p>{policy}</p>
        {isOrganizer && (
          <form
            className="form-grid"
            onSubmit={(e) => {
              e.preventDefault();
              saveSettings({ policy, passStripeFee: passFee, venmo, zelle });
            }}
          >
            <label>
              Refund and drop-out note
              <textarea value={policy} onChange={(e) => setPolicy(e.target.value)} rows={3} aria-label="Refund and drop-out note" />
            </label>
            <label className="checkline">
              <input type="checkbox" checked={passFee} onChange={(e) => setPassFee(e.target.checked)} />
              Payer pays Stripe processing
            </label>
            <label>
              Venmo handle
              <input value={venmo} onChange={(e) => setVenmo(e.target.value)} placeholder="@organizer" aria-label="Venmo handle" />
            </label>
            <label>
              Zelle
              <input value={zelle} onChange={(e) => setZelle(e.target.value)} placeholder="name or email" aria-label="Zelle" />
            </label>
            <button className="btn" type="submit" disabled={busy !== null}>
              Save for the group
            </button>
          </form>
        )}
        <p className={paymentsLive ? "mode" : "callout"}>
          {paymentsLive
            ? "Stripe checkout is live on this server."
            : "Demo checkout. Pay my share records the share on this trip. No card is charged."}
        </p>
      </section>

      {note && <p className="callout">{note}</p>}

      {pools.map((pool) => {
        const paid = poolPaid(pool);
        const dueNow = poolDue(pool);
        const pct = dueNow ? Math.round((paid / dueNow) * 100) : 0;
        return (
          <section className="card" key={pool.id}>
            <div className="split">
              <div>
                <p className="kicker">
                  {kindLabel(pool.kind)} · due {pretty(pool.due)}
                </p>
                <h3>{pool.title}</h3>
              </div>
              <div className="price">{money(dueNow)}</div>
            </div>
            {pool.note && <p>{pool.note}</p>}
            <div className="meter" aria-label={`${pct}% paid`}>
              <i style={{ width: `${pct}%` }} />
            </div>
            <p className="fine">
              {money(paid)} paid · {money(dueNow - paid)} pending
            </p>
            <ul className="ledger">
              {pool.shares.map((share) => {
                const person = members.find((member) => member.id === share.memberId);
                const index = members.findIndex((member) => member.id === share.memberId);
                const mine = Boolean(me && me.id === share.memberId);
                const key = `${pool.id}-${share.memberId}`;
                return (
                  <li key={share.memberId}>
                    <span className="avatar" style={{ background: COLORS[index % COLORS.length] }}>
                      {(person?.name || "?").slice(0, 1)}
                    </span>
                    <span>
                      <strong>{firstName(members, share.memberId)}</strong>
                      <em>
                        {share.status === "paid"
                          ? `Paid ${share.method === "outside" ? "outside the app" : "in the app"}`
                          : `Owes · due ${pretty(pool.due)}`}
                      </em>
                    </span>
                    <b>{money(share.amount)}</b>
                    {share.status === "pending" && mine && (
                      <>
                        <button
                          className="btn primary"
                          type="button"
                          disabled={busy !== null}
                          aria-label={`Pay ${firstName(members, share.memberId)}'s ${money(share.amount)} share of ${pool.title}`}
                          onClick={() => pay(pool.id, share.memberId)}
                        >
                          Pay my share
                        </button>
                        <a
                          className="btn"
                          href={venmoRequest(share.amount, `${pool.title} · Andiamo`, venmo)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Request via Venmo
                        </a>
                        <a
                          className="btn"
                          href={`https://www.zellepay.com/?amount=${share.amount}&note=${encodeURIComponent(`${pool.title} · Andiamo`)}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Request {money(share.amount)} via Zelle{zelle ? ` · ${zelle}` : ""}
                        </a>
                      </>
                    )}
                    {share.status === "pending" && isOrganizer && confirmKey !== key && (
                      <button
                        className="btn"
                        type="button"
                        disabled={busy !== null}
                        aria-label={`Mark ${firstName(members, share.memberId)} paid outside the app for ${pool.title}`}
                        onClick={() => setConfirmKey(key)}
                      >
                        Mark paid outside the app
                      </button>
                    )}
                    {share.status === "pending" && isOrganizer && confirmKey === key && (
                      <>
                        <button
                          className="btn primary"
                          type="button"
                          disabled={busy !== null}
                          onClick={() => markOutside(pool.id, share.memberId)}
                        >
                          Confirm paid
                        </button>
                        <button className="btn" type="button" onClick={() => setConfirmKey(null)}>
                          Cancel
                        </button>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <section className="card">
        <p className="kicker">Activity</p>
        <h3>What the ledger recorded</h3>
        <ul className="ledger">
          {activity.map((row) => (
            <li key={row.id}>
              <span>
                <strong>{row.text}</strong>
                <em>{pretty(row.at.slice(0, 10))}</em>
              </span>
            </li>
          ))}
          {!activity.length && (
            <li>
              <span>No payments yet.</span>
            </li>
          )}
        </ul>
        <p className="fine">
          Venmo and Zelle open a request. Andiamo stays the ledger and does not mark a share paid until the organizer confirms it.
        </p>
      </section>

      <section className="card">
        <p className="kicker">New pool item</p>
        <h3>Ask the group to chip in</h3>
        <form className="form-grid" onSubmit={createPool}>
          <label>
            What is it
            <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Flights deposit" />
          </label>
          <label>
            Kind
            <select value={kind} onChange={(e) => setKind(e.target.value as PoolKind)}>
              {KINDS.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Amount, USD
            <input type="number" min={1} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
          </label>
          <label>
            That amount is
            <select value={scope} onChange={(e) => setScope(e.target.value as "each" | "total")}>
              <option value="each">Per person</option>
              <option value="total">The whole bill</option>
            </select>
          </label>
          <label>
            Due
            <input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
          </label>
          <p className="fine">
            Pool total {money(total)}
            {scope === "each" ? `, ${money(amount)} each` : ", split equally unless you set custom amounts"}.
          </p>
          <label className="checkline">
            <input type="checkbox" checked={custom} onChange={(e) => setCustom(e.target.checked)} /> Custom amounts
          </label>
          {custom && (
            <div className="custom-shares">
              {members.map((member) => (
                <label key={member.id}>
                  {member.name.split(" ")[0]}
                  <input
                    type="number"
                    min={0}
                    value={shares[member.id] ?? Math.floor(total / members.length)}
                    onChange={(e) => setShares({ ...shares, [member.id]: Number(e.target.value) })}
                  />
                </label>
              ))}
            </div>
          )}
          <button className="btn primary" type="submit" disabled={busy !== null || !members.length}>
            Add to the pool
          </button>
        </form>
      </section>

      <section className="card">
        <p className="kicker">Settle up</p>
        <h3>Someone already paid</h3>
        <p>These are expenses a person fronted. The wallet pools above are separate. This view only says who should pay whom back.</p>
        <ul className="ledger">
          {expenses.map((expense) => {
            const each = Math.floor(expense.amount / Math.max(1, expense.memberIds.length));
            return (
              <li key={expense.id}>
                <span className="avatar" style={{ background: "#003580" }}>
                  {firstName(members, expense.payerId).slice(0, 1)}
                </span>
                <span>
                  <strong>
                    {firstName(members, expense.payerId)} paid {expense.title}
                  </strong>
                  <em>Everyone in the split owes {money(each)}</em>
                </span>
                <b>{money(expense.amount)}</b>
              </li>
            );
          })}
        </ul>
        <div className="transfers">
          {transfers.map((row) => (
            <p key={`${row.fromId}-${row.toId}`}>
              {firstName(members, row.fromId)} pays {firstName(members, row.toId)} {money(row.amount)}
            </p>
          ))}
          {!transfers.length && <p className="fine">Nothing to settle.</p>}
        </div>
        <form className="form-grid" onSubmit={addFronted}>
          <label>
            Who paid
            <select value={payerId} onChange={(e) => setPayerId(e.target.value)}>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            What
            <input value={expenseTitle} onChange={(e) => setExpenseTitle(e.target.value)} required placeholder="Rome Airbnb deposit" />
          </label>
          <label>
            Total, USD
            <input type="number" min={1} value={expenseAmount} onChange={(e) => setExpenseAmount(Number(e.target.value))} />
          </label>
          <button className="btn" type="submit" disabled={busy !== null}>
            Add expense
          </button>
        </form>
      </section>
    </div>
  );
}
