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
  budgetKnown: boolean;
  onHome: () => void;
  onInvite: () => void;
  switcher: React.ReactNode;
};

/**
 * The trip header, drawn as a ticket: the route the group is leaning toward, the dates that
 * work for everyone, and the rough cost. Everything on it is derived from the surveys,
 * so it changes as people answer.
 */
export function TripTicket({ tripName, stops, dates, travelers, estimate, fit, budgetKnown, onHome, onInvite, switcher }: Props) {
  const pending = stops.length === 0;
  const codes = pending ? ["PHL", "?", "PHL"] : routeCodes(stops);
  return (
    <header className="ticket no-stub boarding">
      <div className="ticket-main">
        <div className="ticket-top">
          <button className="brand" type="button" onClick={onHome}>
            Andiamo
          </button>
          <div className="ticket-actions">
            {switcher}
            <button className="btn primary" type="button" onClick={onInvite} aria-label="Invite friends">
              Invite<span className="invite-extra"> friends</span>
            </button>
          </div>
        </div>
        <h1 className="ticket-title">{tripName}</h1>
        <ol
          className={pending ? "pass-route pending" : "pass-route"}
          aria-label={pending ? "Route, picked once people answer the survey" : `Route: ${codes.join(", ")}`}
        >
          {codes.map((code, index) => (
            <li key={`${code}-${index}`} style={{ ["--i" as string]: index }} aria-hidden="true">
              {index > 0 && <span className="pass-leg">{index === Math.ceil((codes.length - 1) / 2) && <PlaneMark />}</span>}
              <b>{code === "?" ? <span className="ticket-blank">?</span> : code}</b>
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
            <dd>{estimate}</dd>
          </div>
          <div className="pass-status">
            <dt className="sr-only">Budget</dt>
            <dd>
              {fit && !fit.startsWith("Fits") ? (
                <span className="status-chip warn">{fit}</span>
              ) : budgetKnown ? (
                <span className="status-chip ok">{fit ? fit.replace("your", "the group’s") : "Fits the group budget"}</span>
              ) : (
                <span className="status-chip">Budget once people answer</span>
              )}
            </dd>
          </div>
        </dl>
      </div>
    </header>
  );
}

function PlaneMark() {
  return (
    <svg className="pass-plane" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M21.5 12c0-.8-.7-1.4-1.5-1.4h-5.3L10 3.5H8.2l2.4 7.1H5.8L4.2 8.5H2.7l1 3.5-1 3.5h1.5l1.6-2.1h4.8l-2.4 7.1H10l4.7-7.1H20c.8 0 1.5-.6 1.5-1.4Z"
      />
    </svg>
  );
}
