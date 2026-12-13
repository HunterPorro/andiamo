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
  onHome: () => void;
  onInvite: () => void;
  switcher: React.ReactNode;
};

/**
 * The trip header, drawn as a ticket: the route the group is leaning toward, the dates that
 * work for everyone, and the rough cost. Everything on it is derived from the surveys,
 * so it changes as people answer.
 */
export function TripTicket({ tripName, stops, dates, travelers, estimate, fit, onHome, onInvite, switcher }: Props) {
  const pending = stops.length === 0;
  const codes = pending ? ["PHL", "?", "PHL"] : routeCodes(stops);
  return (
    <header className="ticket no-stub">
      <div className="ticket-main">
        <div className="ticket-top">
          <button className="brand" type="button" onClick={onHome}>
            Andiamo
          </button>
          <div className="ticket-actions">
            {switcher}
            <button className="btn primary" type="button" onClick={onInvite}>
              Invite friends
            </button>
          </div>
        </div>
        <h1 className="ticket-title">{tripName}</h1>
        <ol
          className={pending ? "ticket-route pending" : "ticket-route"}
          aria-label={pending ? "Route, picked once people answer the survey" : "Route"}
        >
          {codes.map((code, index) => (
            <li key={`${code}-${index}`} style={{ ["--i" as string]: index }} aria-hidden={code === "?" || undefined}>
              {code === "?" ? <span className="ticket-blank">?</span> : code}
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
            <dd>{travelers || "None yet"}</dd>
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
    </header>
  );
}
