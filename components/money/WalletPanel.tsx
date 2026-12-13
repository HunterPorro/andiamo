"use client";

import { useState } from "react";
import { money, pretty } from "@/lib/logic";
import { DEFAULT_POLICY, expenseLabel, expenseUsd, firstName, kindLabel, poolDue, poolPaid, venmoPay } from "@/lib/wallet";
import { errorMessage, tripApi } from "@/lib/api";
import type { Bundle, Currency, Member, PoolKind } from "@/lib/types";
import { WhoPicker } from "@/components/ui/WhoPicker";
import { avatarColor } from "@/lib/palette";
import { SettleUp } from "@/components/money/SettleUp";
import { Select } from "@/components/ui/Select";
import { DateField } from "@/components/ui/DateField";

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
  const pools = bundle.pools;
  const expenses = bundle.expenses;
  const collected = pools.reduce((sum, pool) => sum + poolPaid(pool), 0);
  const owed = pools.reduce((sum, pool) => sum + poolDue(pool), 0);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<PoolKind>("flight");
  // Empty, not a sample number: a filled-in amount gets submitted by accident.
  const [amountText, setAmountText] = useState("");
  const amount = Number(amountText) || 0;
  const [scope, setScope] = useState<"each" | "total">("each");
  const [due, setDue] = useState("2027-03-15");
  const [custom, setCustom] = useState(false);
  const [shares, setShares] = useState<Record<string, number>>({});
  const [expenseTitle, setExpenseTitle] = useState("");
  const [expenseText, setExpenseText] = useState("");
  const expenseAmount = Number(expenseText) || 0;
  const [expenseCurrency, setExpenseCurrency] = useState<Currency>("EUR");
  const [payerId, setPayerId] = useState(organizer?.id || "");
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const saved = bundle.settings;
  const [policy, setPolicy] = useState(saved?.policy || DEFAULT_POLICY);
  const [passFee, setPassFee] = useState(Boolean(saved?.passStripeFee));
  const [venmo, setVenmo] = useState(saved?.venmo || "");
  const [zelle, setZelle] = useState(saved?.zelle || "");
  const [copied, setCopied] = useState<string | null>(null);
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

  const api = tripApi(bundle.trip.code);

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
      onChange(
        await api.addPool({
          title,
          kind,
          total,
          due,
          note: scope === "each" ? `${money(amount)} per person.` : "Split across the group.",
          shares: customShares,
          by: me?.id,
        }),
      );
      setTitle("");
      setAmountText("");
      setNote("Added to the wallet.");
    } catch (err) {
      setNote(errorMessage(err, "Could not add that."));
    } finally {
      setBusy(null);
    }
  }

  async function pay(poolId: string, memberId: string) {
    setBusy(`pay-${poolId}-${memberId}`);
    setNote(null);
    try {
      const { url } = await api.startCheckout(poolId, memberId);
      window.location.href = url;
    } catch (err) {
      setNote(errorMessage(err, "Checkout did not start."));
      setBusy(null);
    }
  }

  async function saveSettings(next: { policy?: string; passStripeFee?: boolean; venmo?: string; zelle?: string }) {
    setBusy("settings");
    try {
      onChange(
        await api.saveSettings({
          policy: next.policy ?? policy,
          passStripeFee: next.passStripeFee ?? passFee,
          venmo: next.venmo ?? venmo,
          zelle: next.zelle ?? zelle,
        }),
      );
      setNote("Saved for the group.");
    } catch (err) {
      setNote(errorMessage(err, "Could not save that."));
    } finally {
      setBusy(null);
    }
  }

  async function markOutside(poolId: string, memberId: string) {
    setBusy(`out-${poolId}-${memberId}`);
    try {
      onChange(await api.markPaid(poolId, memberId, "outside"));
      setNote("Marked paid outside the app.");
    } catch (err) {
      setNote(errorMessage(err, "Could not mark that."));
    } finally {
      setBusy(null);
    }
  }

  async function addFronted(e: React.FormEvent) {
    e.preventDefault();
    setBusy("expense");
    try {
      onChange(await api.addExpense({ payerId, title: expenseTitle, amount: expenseAmount, currency: expenseCurrency }));
      setExpenseTitle("");
      setExpenseText("");
      setNote("Added to settle-up.");
    } catch (err) {
      setNote(errorMessage(err, "Could not add that expense."));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="stack">
      <section className="card wallet-lead">
        <h2>Pool the money, then the organizer books</h2>
        {me && youOwe > 0 && youBy && (
          <p className="you-owe">
            You owe {money(youOwe)} by {pretty(youBy)}.
          </p>
        )}
        {!me && onClaim && <WhoPicker members={members} onClaim={onClaim} />}
        <div className="facts tight">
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
        {pools.length > 0 ? (
          <div className="pool-meter" role="img" aria-label={`${money(collected)} of ${money(owed)} collected`}>
            {pools.map((pool, index) => {
              const due = poolDue(pool);
              return (
                <span key={pool.id} className="pool-meter-part" style={{ flexGrow: Math.max(1, due), ["--i" as string]: index }}>
                  <i style={{ transform: `scaleX(${due ? Math.min(1, poolPaid(pool) / due) : 0})` }} />
                  <em>{pool.title}</em>
                </span>
              );
            })}
          </div>
        ) : (
          <p className="empty-line">Nothing to collect yet. Add the first deposit below and each person sees their share here.</p>
        )}
        <p className="fine">
          Payments collect to the organizer’s Stripe account{organizer ? ` (${organizer.name.split(" ")[0]})` : ""}. The organizer books the
          flights, the villa, and the ferry, and pays the host.
          {feePercent > 0 ? ` A ${feePercent}% platform fee is added as its own line at checkout.` : " The platform fee is 0%."}
          {passFee
            ? " Stripe processing is a separate line the payer pays, about 2.9% plus $0.30."
            : " Stripe processing is off. When the organizer turns it on, the payer pays it as its own line."}
        </p>
        <p>{policy}</p>
        {isOrganizer && (
          <details className="org-settings">
            <summary>Organizer settings</summary>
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
          </details>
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
                  {kindLabel(pool.kind)}, due {pretty(pool.due)}
                </p>
                <h3>{pool.title}</h3>
              </div>
              <div className="price pool-price">{money(dueNow)}</div>
            </div>
            {pool.note && <p>{pool.note}</p>}
            <div className="meter" aria-label={`${pct}% paid`}>
              <i style={{ width: `${pct}%` }} />
            </div>
            <p className="fine">
              {money(paid)} paid, {money(dueNow - paid)} still to come
            </p>
            <ul className="ledger">
              {pool.shares.map((share) => {
                const person = members.find((member) => member.id === share.memberId);
                const mine = Boolean(me && me.id === share.memberId);
                const key = `${pool.id}-${share.memberId}`;
                return (
                  <li key={share.memberId}>
                    <span className="avatar" style={{ background: avatarColor(person?.name || "") }}>
                      {(person?.name || "?").slice(0, 1)}
                    </span>
                    <span>
                      <strong>{firstName(members, share.memberId)}</strong>
                      <em>
                        {share.status === "paid"
                          ? `Paid ${share.method === "outside" ? "outside the app" : "in the app"}`
                          : `Due ${pretty(pool.due)}`}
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
                        <a className="btn" href={venmoPay(share.amount, `${pool.title} (Andiamo)`, venmo)} target="_blank" rel="noreferrer">
                          Pay with Venmo
                        </a>
                        {zelle && (
                          <button
                            className="btn"
                            type="button"
                            onClick={() => {
                              navigator.clipboard
                                ?.writeText(`${money(share.amount)} to ${zelle} for ${pool.title}`)
                                .then(() => setCopied(key))
                                .catch(() => setCopied(null));
                            }}
                          >
                            {copied === key ? "Copied for Zelle" : `Copy Zelle details`}
                          </button>
                        )}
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
        <h3>What the ledger recorded</h3>
        <ul className="ledger records">
          {activity.map((row) => (
            <li key={row.id}>
              <strong>{row.text}</strong>
              <em>{pretty(row.at.slice(0, 10))}</em>
            </li>
          ))}
          {!activity.length && (
            <li>
              <span>No payments yet.</span>
            </li>
          )}
        </ul>
        <p className="fine">
          Venmo opens a payment to the organizer, filled in. Zelle has no link, so the button copies who to pay and how much. Either way,
          Andiamo keeps the ledger and marks a share paid once the organizer confirms it.
        </p>
      </section>

      <section className="card">
        <h3>Ask the group to chip in</h3>
        <form className="form-grid" onSubmit={createPool}>
          <label>
            What is it
            <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Flights deposit" />
          </label>
          <label>
            Kind
            <Select ariaLabel="Kind" value={kind} onChange={setKind} options={KINDS.map((row) => ({ value: row.id, label: row.label }))} />
          </label>
          <label>
            Amount, USD
            <input
              type="number"
              min={1}
              required
              inputMode="decimal"
              placeholder="650"
              value={amountText}
              onChange={(e) => setAmountText(e.target.value)}
            />
          </label>
          <label>
            That amount is
            <Select
              ariaLabel="That amount is"
              value={scope}
              onChange={setScope}
              options={[
                { value: "each", label: "Per person" },
                { value: "total", label: "The whole bill" },
              ]}
            />
          </label>
          <label>
            Due
            <DateField ariaLabel="Due" value={due} onChange={setDue} fallbackMonth="2027-03-01" />
          </label>
          <p className="fine">
            {amount > 0 ? (
              <>
                Pool total {money(total)}
                {scope === "each" ? `, ${money(amount)} each` : ", split equally unless you set custom amounts"}.
              </>
            ) : (
              "The pool total shows here once there is an amount."
            )}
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
        <h3>Someone already paid</h3>
        <p>These are expenses a person fronted. The wallet pools above are separate. This view only says who should pay whom back.</p>
        <ul className="ledger">
          {expenses.map((expense) => {
            const each = Math.floor(expenseUsd(expense) / Math.max(1, expense.memberIds.length));
            const everyone = expense.memberIds.length === members.length;
            return (
              <li key={expense.id}>
                <span className="avatar">{firstName(members, expense.payerId).slice(0, 1)}</span>
                <span>
                  <strong>
                    {firstName(members, expense.payerId)} paid {expense.title}
                  </strong>
                  <em>
                    {everyone ? "Split with everyone" : `Split ${expense.memberIds.length} ways`}, {money(each)} each
                  </em>
                </span>
                <b>{expenseLabel(expense)}</b>
              </li>
            );
          })}
        </ul>
        <SettleUp expenses={expenses} members={members} />
        <form className="form-grid" onSubmit={addFronted}>
          <label>
            Who paid
            <Select
              ariaLabel="Who paid"
              value={payerId}
              onChange={setPayerId}
              options={members.map((member) => ({ value: member.id, label: member.name }))}
            />
          </label>
          <label>
            What
            <input value={expenseTitle} onChange={(e) => setExpenseTitle(e.target.value)} required placeholder="Rome Airbnb deposit" />
          </label>
          <label>
            Total
            <span className="amount-field">
              <Select
                ariaLabel="Currency"
                className="currency"
                value={expenseCurrency}
                onChange={setExpenseCurrency}
                options={[
                  { value: "EUR" as Currency, label: "€", hint: "Euro" },
                  { value: "USD" as Currency, label: "$", hint: "US dollar" },
                ]}
              />
              <input
                type="number"
                min={1}
                required
                inputMode="decimal"
                placeholder="248"
                value={expenseText}
                onChange={(e) => setExpenseText(e.target.value)}
              />
            </span>
          </label>
          <button className="btn" type="submit" disabled={busy !== null}>
            Add expense
          </button>
        </form>
      </section>
    </div>
  );
}
