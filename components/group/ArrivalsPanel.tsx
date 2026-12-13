"use client";

import { useState } from "react";
import { arrivalBoard, clock, waitLabel } from "@/lib/arrivals";
import { pretty } from "@/lib/logic";
import { errorMessage, tripApi } from "@/lib/api";
import type { Bundle, Member } from "@/lib/types";
import { Avatar } from "@/components/ui/Avatar";
import { WhoPicker } from "@/components/ui/WhoPicker";
import { DateField } from "@/components/ui/DateField";

/** Airports a group flying into Italy or Greece is likely to use. Any three-letter code works. */
const AIRPORTS = [
  ["FCO", "Rome Fiumicino"],
  ["CIA", "Rome Ciampino"],
  ["FLR", "Florence"],
  ["PSA", "Pisa"],
  ["NAP", "Naples"],
  ["MXP", "Milan Malpensa"],
  ["VCE", "Venice"],
  ["ATH", "Athens"],
] as const;

function firstName(members: Member[], id: string) {
  return members.find((member) => member.id === id)?.name.split(" ")[0] || "Someone";
}

function names(list: string[]) {
  if (list.length <= 1) return list.join("");
  return `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
}

export function ArrivalsPanel({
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
  const { members, arrivals } = bundle;
  const board = arrivalBoard(members, arrivals);
  const mine = me ? arrivals.find((row) => row.memberId === me.id) : undefined;
  const [editing, setEditing] = useState(false);
  const [airport, setAirport] = useState(mine?.airport || "FCO");
  const [date, setDate] = useState(mine?.arriveAt.slice(0, 10) || "2027-06-05");
  const [time, setTime] = useState(mine?.arriveAt.slice(11, 16) || "09:00");
  const [flight, setFlight] = useState(mine?.flight || "");
  const [origin, setOrigin] = useState(mine?.origin || "");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const api = tripApi(bundle.trip.code);
  const showForm = !!me && (editing || !mine);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!me) return;
    setBusy(true);
    setNote(null);
    try {
      onChange(await api.saveArrival({ memberId: me.id, airport, arriveAt: `${date}T${time}`, flight, origin }));
      setEditing(false);
    } catch (err) {
      setNote(errorMessage(err, "Could not save that flight."));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!me) return;
    setBusy(true);
    try {
      onChange(await api.removeArrival(me.id));
    } catch (err) {
      setNote(errorMessage(err, "Could not remove that flight."));
    } finally {
      setBusy(false);
    }
  }

  let lastDay = "";
  return (
    <div className="stack">
      <section className="card arrivals" aria-labelledby="arrivals-title">
        <h2 id="arrivals-title">Who lands when</h2>
        <p>Add your flight in. The board works out who can wait for whom and who should head straight to the stay.</p>

        {board.landing.length === 0 ? (
          <p className="empty-line">Nobody has added a flight yet. The first one sets the meeting point.</p>
        ) : (
          <ol className="board">
            {board.landing.map((row) => {
              const day = row.arriveAt.slice(0, 10);
              const showDay = day !== lastDay;
              lastDay = day;
              return (
                <li key={row.id} className={row.memberId === me?.id ? "board-row mine" : "board-row"}>
                  <span className="board-day">{showDay ? pretty(day) : ""}</span>
                  <b className="board-time">{clock(row.arriveAt)}</b>
                  <span className="board-flight">{row.flight || "—"}</span>
                  <span className="board-leg">
                    {row.origin && <span>{row.origin}</span>}
                    <b>{row.airport}</b>
                  </span>
                  <span className="board-who">
                    <Avatar name={members.find((m) => m.id === row.memberId)?.name || "?"} />
                    {firstName(members, row.memberId)}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {(board.meetups.length > 0 || board.solo.length > 0 || board.missing.length > 0) && (
        <section className="card" aria-labelledby="arrivals-plan">
          <h2 id="arrivals-plan">Getting from the airport</h2>
          <ul className="meet-list">
            {board.meetups.map((meetup) => {
              const people = meetup.arrivals.map((row) => firstName(members, row.memberId));
              return (
                <li key={`${meetup.airport}-${meetup.arrivals[0].id}`} className="meet together">
                  <strong>
                    {names(people)} can travel in together from {meetup.airport}.
                  </strong>
                  <span>
                    {meetup.waitMinutes === 0
                      ? "Same landing time."
                      : `${people[0]} waits about ${waitLabel(meetup.waitMinutes)} for ${people[people.length - 1]}.`}{" "}
                    One taxi from {meetup.airport} to the center beats {people.length} train tickets with bags.
                  </span>
                </li>
              );
            })}
            {board.solo.map((row) => (
              <li key={row.id} className="meet alone">
                <strong>
                  {firstName(members, row.memberId)} lands alone at {row.airport}, {clock(row.arriveAt)} on{" "}
                  {pretty(row.arriveAt.slice(0, 10))}.
                </strong>
                <span>Nobody else lands within 90 minutes, so head straight to the first stay.</span>
              </li>
            ))}
            {board.missing.length > 0 && (
              <li className="meet missing">
                <strong>Still to add a flight: {names(board.missing.map((member) => member.name.split(" ")[0]))}.</strong>
                <span>Pairings update as soon as they do.</span>
              </li>
            )}
          </ul>
        </section>
      )}

      <section className="card" aria-labelledby="arrivals-mine">
        <h2 id="arrivals-mine">Your flight in</h2>
        {!me && onClaim && <WhoPicker members={members} onClaim={onClaim} />}
        {!me && !onClaim && <p>Take the survey first, then add your flight here.</p>}
        {me && mine && !editing && (
          <div className="mine-line">
            <p>
              {mine.flight ? `${mine.flight}, ` : ""}landing at {mine.airport} at {clock(mine.arriveAt)} on{" "}
              {pretty(mine.arriveAt.slice(0, 10))}.
            </p>
            <div className="row-actions">
              <button className="btn" type="button" onClick={() => setEditing(true)} disabled={busy}>
                Change
              </button>
              <button className="textbtn" type="button" onClick={remove} disabled={busy}>
                Remove
              </button>
            </div>
          </div>
        )}
        {showForm && (
          <form className="form-grid arrival-form" onSubmit={save}>
            <label>
              Landing at
              <input
                list="airport-list"
                value={airport}
                onChange={(e) => setAirport(e.target.value.toUpperCase())}
                maxLength={3}
                pattern="[A-Za-z]{3}"
                required
                autoCapitalize="characters"
              />
              <datalist id="airport-list">
                {AIRPORTS.map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </datalist>
            </label>
            <label>
              Date
              <DateField ariaLabel="Date" value={date} onChange={setDate} />
            </label>
            <label>
              Local time
              <input type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
            </label>
            <label>
              Flight number
              <input value={flight} onChange={(e) => setFlight(e.target.value)} placeholder="DL 254" maxLength={12} />
            </label>
            <label>
              Flying from
              <input value={origin} onChange={(e) => setOrigin(e.target.value.toUpperCase())} placeholder="JFK" maxLength={3} />
            </label>
            <div className="row-actions">
              <button className="btn primary" type="submit" disabled={busy}>
                {mine ? "Save flight" : "Add flight"}
              </button>
              {mine && (
                <button className="textbtn" type="button" onClick={() => setEditing(false)}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        )}
        {note && (
          <p className="err" role="alert">
            {note}
          </p>
        )}
      </section>
    </div>
  );
}
