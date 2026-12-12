"use client";

import { useState } from "react";
import { displayPackChecks, isPacked, packList, packedCount } from "@/lib/packing";
import type { Bundle, Member } from "@/lib/types";
import { WhoPicker } from "./WhoPicker";

export function PackPanel({
  bundle,
  me,
  onChange,
  onClaim,
}: {
  bundle: Bundle;
  me: Member | null;
  onChange: (bundle: Bundle) => void;
  onClaim?: (id: string) => void;
}) {
  const items = packList(bundle.trip.id, bundle.packItems);
  const checks = displayPackChecks(bundle.trip.demo, bundle.trip.id, bundle.packChecks);
  const [title, setTitle] = useState("");
  const [scope, setScope] = useState<"personal" | "shared">("personal");
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const people = bundle.members.length;

  async function post(body: unknown) {
    const res = await fetch(`/api/trips/${bundle.trip.code}/pack`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Could not update the list.");
    onChange(json);
  }

  async function toggle(itemId: string, memberId: string) {
    setBusy(true);
    setNote(null);
    try {
      await post({ itemId, memberId });
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Could not update the list.");
    } finally {
      setBusy(false);
    }
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await post({ action: "add", title, scope });
      setTitle("");
      setNote("Added to the list.");
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Could not add that.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <section className="card">
        <p className="kicker">Before you fly</p>
        <h2>Packing and documents</h2>
        <p>
          Personal items are yours. Shared items are one check for the whole group. Passport and ETIAS are the ones that actually stop a
          June 2027 trip.
        </p>
        {!me && onClaim && <WhoPicker members={bundle.members} onClaim={onClaim} />}
        {!me && !onClaim && (
          <p className="callout">Add your name on the survey to check off your own items. Shared items stay visible either way.</p>
        )}
        {note && (
          <p className="callout" role="status">
            {note}
          </p>
        )}
      </section>
      {(["personal", "shared"] as const).map((scopeId) => (
        <section className="card" key={scopeId} aria-labelledby={`pack-${scopeId}`}>
          <h2 id={`pack-${scopeId}`}>{scopeId === "personal" ? "Each person" : "Shared"}</h2>
          <ul className="pack-list">
            {items
              .filter((item) => item.scope === scopeId)
              .map((item) => {
                const done = isPacked(checks, item.id, item.scope, me?.id || null);
                const count = packedCount(
                  checks,
                  item.id,
                  bundle.members.map((member) => member.id),
                );
                return (
                  <li key={item.id}>
                    <label className="pack-check">
                      <input
                        type="checkbox"
                        checked={done}
                        disabled={busy || (item.scope === "personal" && !me)}
                        aria-label={`${done ? "Done" : "Not done"}: ${item.title}`}
                        onChange={() => toggle(item.id, item.scope === "shared" ? "group" : me?.id || "")}
                      />
                    </label>
                    <div>
                      <strong>{item.title}</strong>
                      <p className="fine">{item.detail}</p>
                      {item.scope === "personal" && people > 0 && (
                        <p className="fine">
                          {count} of {people} done
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
      <section className="card">
        <h2>Add an item</h2>
        <form className="form-grid" onSubmit={add}>
          <label>
            Item
            <input value={title} onChange={(e) => setTitle(e.target.value)} required aria-label="New packing item" />
          </label>
          <label>
            For
            <select value={scope} onChange={(e) => setScope(e.target.value as "personal" | "shared")} aria-label="Shared or personal">
              <option value="personal">Each person</option>
              <option value="shared">The group</option>
            </select>
          </label>
          <button className="btn primary" type="submit" disabled={busy}>
            Add
          </button>
        </form>
      </section>
    </div>
  );
}
