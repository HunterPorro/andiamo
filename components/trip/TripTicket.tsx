"use client";

import { routeCodes } from "@/lib/codes";
import type { PlanStop } from "@/lib/logic";

type Props = {
  tripName: string;
  stops: PlanStop[];
  dates: string;
  travelers: number;
  estimate: string;
  fit: string | null;
  daysOut: number | null;
  onHome: () => void;
  onInvite: () => void;
  switcher: React.ReactNode;
};

/**
 * The trip header, drawn as a ticket: the route the group is leaning toward, the dates that
 * work for everyone, and how far away it is. Everything on it is derived from the surveys,
 * so it changes as people answer.
 */
export function TripTicket({ tripName, stops, dates, travelers, estimate, fit, daysOut, onHome, onInvite, switcher }: Props) {
  const codes = routeCodes(stops);
  return (
    <header className="ticket">
      <div className="ticket-main">
        <div className="ticket-top">
          <button className="brand" type="button" onClick={onHome}>
            Andiamo
          </button>
          <div className="ticket-actions">
            {switcher}
            <button className="btn" type="button" onClick={onInvite}>
              Invite
            </button>
          </div>
        </div>
        <h1 className="ticket-title">{tripName}</h1>
        <ol className="ticket-route" aria-label="Route">
          {codes.map((code, index) => (
            <li key={`${code}-${index}`} style={{ ["--i" as string]: index }}>
              {code}
            </li>
          ))}
        </ol>
        <dl className="ticket-fields">
          <div>
            <dt>Dates</dt>
            <dd>{dates}</dd>
          </div>
          <div>
            <dt>Travelers</dt>
            <dd>{travelers}</dd>
          </div>
          <div>
            <dt>Each, roughly</dt>
            <dd>
              {estimate}
              {fit && <small className="ticket-fit">{fit}</small>}
            </dd>
          </div>
        </dl>
      </div>
      {daysOut !== null && (
        <div className="ticket-stub" aria-label={`${daysOut} days until the trip`}>
          <span className="ticket-stamp">
            <b>{daysOut}</b>
            <span>{daysOut === 1 ? "day" : "days"} to go</span>
          </span>
        </div>
      )}
    </header>
  );
}
