"use client";

import { useState } from "react";
import { isPacked, packList, packedCount } from "@/lib/packing";
import type { Bundle, Member } from "@/lib/types";
import { WhoPicker } from "@/components/ui/WhoPicker";
import { errorMessage, tripApi } from "@/lib/api";
import { Select } from "@/components/ui/Select";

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
  const checks = bundle.packChecks;
  const [title, setTitle] = useState("");
  const [scope, setScope] = useState<"personal" | "shared">("personal");
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const people = bundle.members.length;

  const api = tripApi(bundle.trip.code);

  async function toggle(itemId: string, memberId: string) {
    setBusy(true);
    setNote(null);
    try {
      onChange(await api.togglePacked(itemId, memberId));
    } catch (err) {
      setNote(errorMessage(err, "Could not update the list."));
    } finally {
      setBusy(false);
    }
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      onChange(await api.addPackItem({ title, scope }));
      setTitle("");
      setNote("Added to the list.");
    } catch (err) {
      setNote(errorMessage(err, "Could not add that."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <section className="card">
        <h2>Packing and documents</h2>
        <p>
          Personal items are yours to tick. Shared items need one person to bring them, so tick one to say it’s you. Passport and ETIAS are
          the two that can stop a June 2027 trip.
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
                // A shared item is one check for the group, and whoever ticks it is the one bringing it.
                const holderCheck = item.scope === "shared" ? checks.find((check) => check.itemId === item.id) : undefined;
                const holder = holderCheck ? bundle.members.find((member) => member.id === holderCheck.memberId) : undefined;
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
                        onChange={() =>
                          toggle(item.id, item.scope === "shared" ? holderCheck?.memberId || me?.id || "group" : me?.id || "")
                        }
                      />
                    </label>
                    <div>
                      <strong>{item.title}</strong>
                      <p className="fine">{item.detail}</p>
                      {item.scope === "shared" && (
                        <p className={holderCheck ? "pack-holder on" : "pack-holder"}>
                          {holder
                            ? `${holder.id === me?.id ? "You’re" : `${holder.name.split(" ")[0]} is`} bringing it`
                            : holderCheck
                              ? "Sorted for the group"
                              : me
                                ? "Nobody yet. Tick it if you’ll bring it."
                                : "Nobody yet"}
                        </p>
                      )}
                      {item.scope === "personal" && people > 0 && (
                        <p className="pack-who" aria-label={`${count} of ${people} done`}>
                          {bundle.members.map((member) => {
                            const ticked = isPacked(checks, item.id, "personal", member.id);
                            return (
                              <span
                                key={member.id}
                                className={ticked ? "on" : undefined}
                                title={`${member.name}: ${ticked ? "done" : "not yet"}`}
                              >
                                {member.name.slice(0, 1)}
                              </span>
                            );
                          })}
                          <em>{count === people ? "Everyone’s done" : `${count} of ${people} done`}</em>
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
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="Sunscreen, a sweater for the ferry"
              aria-label="New packing item"
            />
          </label>
          <label>
            For
            <Select
              ariaLabel="For"
              value={scope}
              onChange={setScope}
              options={[
                { value: "personal", label: "Each person" },
                { value: "shared", label: "The group" },
              ]}
            />
          </label>
          <button className="btn primary" type="submit" disabled={busy}>
            Add
          </button>
        </form>
      </section>
    </div>
  );
}
