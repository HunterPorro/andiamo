"use client";

import { useState } from "react";
import { RESERVATION_KINDS, RESERVATION_LABEL, nightsOf, sortReservations, stayClashes, unbookedNights } from "@/lib/reservations";
import { buildDayCards } from "@/lib/days";
import { addDays, buildPlan, initialStops, nightsWord, pretty } from "@/lib/logic";
import { errorMessage, tripApi } from "@/lib/api";
import type { Bundle, Member, ReservationKind } from "@/lib/types";
import { WhoPicker } from "@/components/ui/WhoPicker";
import { Select } from "@/components/ui/Select";
import { DateField } from "@/components/ui/DateField";

function dateSpan(date: string, endDate?: string) {
  return endDate ? `${pretty(date)} – ${pretty(endDate)}` : pretty(date);
}

/** Everything the group has booked, so nobody books the same night twice. */
export function Reservations({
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
  const plan = buildPlan(bundle.members, bundle.hearts, bundle.trip.route);
  const stops = initialStops(plan);
  const tripEnd = addDays(
    plan.start,
    stops.reduce((sum, stop) => sum + stop.nights, 0),
  );
  const rows = sortReservations(bundle.reservations);
  const gaps = unbookedNights(bundle.reservations, plan.start, tripEnd);
  const clashes = stayClashes(bundle.reservations, buildDayCards(stops, plan.start));

  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<ReservationKind>("stay");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(plan.start);
  const [endDate, setEndDate] = useState(addDays(plan.start, 2));
  const [city, setCity] = useState("");
  const [reference, setReference] = useState("");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const api = tripApi(bundle.trip.code);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!me) return;
    setBusy(true);
    setNote(null);
    try {
      onChange(
        await api.addReservation({
          kind,
          title,
          date,
          endDate: kind === "stay" ? endDate : undefined,
          city,
          reference,
          link,
          bookedBy: me.id,
        }),
      );
      setTitle("");
      setReference("");
      setLink("");
      setOpen(false);
    } catch (err) {
      setNote(errorMessage(err, "Could not save that booking."));
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setBusy(true);
    try {
      onChange(await api.removeReservation(id));
    } catch (err) {
      setNote(errorMessage(err, "Could not remove that booking."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card booked" aria-labelledby="booked-title">
      <div className="feed-head">
        <h2 id="booked-title">Booked so far</h2>
        {me && (
          <button className="btn" type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
            {open ? "Close" : "Add a booking"}
          </button>
        )}
      </div>
      {gaps.length > 0 && rows.length > 0 && (
        <p className="gap-line">
          {nightsWord(gaps.length)} still without a bed: {gaps.slice(0, 4).map(pretty).join(", ")}
          {gaps.length > 4 ? ", and more" : ""}.
        </p>
      )}
      {rows.length === 0 ? (
        <p className="empty-line">Nothing booked yet. When someone books, add it here with the reference so everyone can find it.</p>
      ) : (
        <ul className="booked-list">
          {rows.map((row) => {
            const by = bundle.members.find((member) => member.id === row.bookedBy);
            const nights = nightsOf(row);
            return (
              <li key={row.id} data-kind={row.kind}>
                <span className="booked-kind">{RESERVATION_LABEL[row.kind]}</span>
                <div className="booked-body">
                  <strong>
                    {row.link ? (
                      <a href={row.link} target="_blank" rel="noreferrer">
                        {row.title}
                      </a>
                    ) : (
                      row.title
                    )}
                  </strong>
                  <span>
                    {dateSpan(row.date, row.endDate)}
                    {nights ? `, ${nightsWord(nights)}` : ""}
                    {row.city ? ` in ${row.city}` : ""}
                    {by ? `. Booked by ${by.name.split(" ")[0]}` : ""}
                  </span>
                  {row.note && <span className="fine">{row.note}</span>}
                  {clashes.some((clash) => clash.reservation.id === row.id) && (
                    <span className="booked-clash">
                      The plan has{" "}
                      {clashes
                        .filter((clash) => clash.reservation.id === row.id)
                        .map((clash) => `${clash.planCity} on ${pretty(clash.date)}`)
                        .join(", ")}
                      . Move a night in the plan or change this booking.
                    </span>
                  )}
                </div>
                {row.reference && (
                  <code className="booked-ref" title="Booking reference">
                    {row.reference}
                  </code>
                )}
                {me?.id === row.bookedBy && (
                  <button
                    className="textbtn"
                    type="button"
                    onClick={() => remove(row.id)}
                    disabled={busy}
                    aria-label={`Remove ${row.title}`}
                  >
                    Remove
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {!me && onClaim && <WhoPicker members={bundle.members} onClaim={onClaim} />}
      {open && me && (
        <form className="form-grid booking-form" onSubmit={add}>
          <label>
            What
            <Select
              ariaLabel="What"
              value={kind}
              onChange={setKind}
              options={RESERVATION_KINDS.map((id) => ({ value: id, label: RESERVATION_LABEL[id] }))}
            />
          </label>
          <label className="wide">
            Name
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Apartment in Trastevere" required maxLength={80} />
          </label>
          <label>
            {kind === "stay" ? "Check in" : "Date"}
            <DateField ariaLabel={kind === "stay" ? "Check in" : "Date"} value={date} onChange={setDate} />
          </label>
          {kind === "stay" && (
            <label>
              Check out
              <DateField ariaLabel="Check out" value={endDate} min={addDays(date, 1)} from={date} onChange={setEndDate} />
            </label>
          )}
          <label>
            City
            <input value={city} onChange={(e) => setCity(e.target.value)} maxLength={40} />
          </label>
          <label>
            Reference
            <input value={reference} onChange={(e) => setReference(e.target.value)} maxLength={40} />
          </label>
          <label className="wide">
            Link
            <input type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" />
          </label>
          <p className="fine wide">Anyone with the trip link can see these, so leave out anything you would not put in the group chat.</p>
          <button className="btn primary" type="submit" disabled={busy}>
            Save booking
          </button>
        </form>
      )}
      {note && (
        <p className="err" role="alert">
          {note}
        </p>
      )}
    </section>
  );
}
