"use client";

import { useEffect, useState } from "react";
import { describe, relativeTime, unseen } from "@/lib/activity";
import type { Bundle, Member } from "@/lib/types";
import { Avatar } from "@/components/ui/Avatar";

const SHORT = 6;

/** Recent changes, with the ones since this person's last visit marked. */
export function ActivityFeed({ bundle, me }: { bundle: Bundle; me: Member | null }) {
  const key = `andiamo:${bundle.trip.code}:seen`;
  const [lastSeen, setLastSeen] = useState<string | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const [all, setAll] = useState(false);

  useEffect(() => {
    setLastSeen(localStorage.getItem(key));
    setNow(Date.now());
    // Mark everything as seen for next time, but keep this visit's markers on screen.
    localStorage.setItem(key, new Date().toISOString());
  }, [key]);

  const events = bundle.activity;
  if (!events.length) return null;
  const fresh = new Set(unseen(events, lastSeen, me?.id || null).map((event) => event.id));
  const shown = all ? events : events.slice(0, SHORT);

  return (
    <section className="card feed" aria-labelledby="feed-title">
      <div className="feed-head">
        <h2 id="feed-title">Lately</h2>
        {fresh.size > 0 && <span className="feed-new">{fresh.size} new since you last looked</span>}
      </div>
      <ol className="feed-list">
        {shown.map((event) => {
          const who = bundle.members.find((member) => member.id === event.memberId);
          return (
            <li key={event.id} className={fresh.has(event.id) ? "fresh" : undefined}>
              {who ? <Avatar name={who.name} /> : <span className="avatar dot" aria-hidden />}
              <span className="feed-text">{describe(event, bundle.members)}</span>
              <time dateTime={event.at}>{now ? relativeTime(event.at, now) : ""}</time>
            </li>
          );
        })}
      </ol>
      {events.length > SHORT && (
        <button className="textbtn" type="button" onClick={() => setAll((open) => !open)}>
          {all ? "Show less" : `Show all ${events.length}`}
        </button>
      )}
    </section>
  );
}
