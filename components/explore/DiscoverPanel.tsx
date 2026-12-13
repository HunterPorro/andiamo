"use client";

import { useState } from "react";
import { budgetOverlap, buildPlan, midpoint } from "@/lib/logic";
import { rankRecs, REC_KIND_LABEL, type Rec } from "@/lib/recs";
import type { Bundle, HeartType } from "@/lib/types";
import { errorMessage } from "@/lib/api";
import { ModeGlyph } from "@/components/explore/RouteStrip";

type Pick = Rec & { reasons?: string[] };

export function DiscoverPanel({
  bundle,
  onHeart,
  onSchedule,
}: {
  bundle: Bundle;
  onHeart: (type: HeartType, id: string) => void;
  onSchedule?: (title: string, kind: string) => void;
}) {
  const ceiling = budgetOverlap(bundle.members)?.ceiling || 0;
  const plan = buildPlan(bundle.members, bundle.hearts, bundle.trip.route);
  const overage = plan.cost && ceiling ? Math.max(0, midpoint(plan.cost.total) - ceiling) : 0;
  const ranked = rankRecs(bundle.members, bundle.hearts, ceiling, overage);
  const [prompt, setPrompt] = useState("");
  const [picks, setPicks] = useState<Pick[] | null>(null);
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const saved = (id: string) => bundle.hearts.some((heart) => heart.targetId === id);
  const groupVibes = new Set(bundle.members.flatMap((member) => member.vibes));

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    setAsking(true);
    setAskError(null);
    try {
      const res = await fetch("/api/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not answer that.");
      setPicks(json.picks || []);
      if (!json.picks?.length) setAskError("Nothing matched. Try a place, a mood, or a city already on the route.");
    } catch (err) {
      setAskError(errorMessage(err, "Could not answer that."));
    } finally {
      setAsking(false);
    }
  }

  const list = (picks || ranked).filter((rec) => rec.id !== "como");

  return (
    <div className="stack">
      <section className="card">
        <h2>Places that fit this group</h2>
        <p>
          Places near this route, ranked by what people picked on the survey.
          {overage > 0 &&
            ` The plan is already $${overage.toLocaleString("en-US")} a person over the group’s limit, so each card shows what it would add.`}
        </p>
        <form className="ask" onSubmit={ask}>
          <label>
            Ask for a place
            <input value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Somewhere quieter" />
          </label>
          <button className="btn primary" type="submit" disabled={asking} aria-label="Ask for a place">
            {asking ? "Looking…" : "Ask"}
          </button>
        </form>
        {askError && (
          <p className="err" role="alert">
            {askError}
          </p>
        )}
        {asking && (
          <div className="skel-list" role="status" aria-label="Looking for places">
            <div className="skel skel-row" />
            <div className="skel skel-row" />
          </div>
        )}
      </section>
      <div className="rec-grid">
        {list.map((rec) => (
          <article className="rec" key={rec.id}>
            <figure className={`rec-photo ${rec.country === "Greece" ? "greece" : "italy"}`}>
              <span className="rec-postcard" aria-hidden>
                {rec.name}
              </span>
              {rec.image && <img src={rec.image} alt={rec.alt} loading="lazy" decoding="async" />}
              <figcaption>{rec.bestFor}</figcaption>
            </figure>
            <div>
              <p className="kicker">
                {REC_KIND_LABEL[rec.kind]}, {rec.country}
              </p>
              <h3>{rec.name}</h3>
              <p>{rec.blurb}</p>
              <dl className="rec-facts">
                <div>
                  <dt className="visually-hidden">Getting there</dt>
                  <dd>
                    <ModeGlyph mode={/ferry|hydrofoil|boat/i.test(rec.hours) ? "ferry" : "train"} />
                    {rec.hours}
                  </dd>
                </div>
                <div>
                  <dt className="visually-hidden">Cost</dt>
                  <dd className={overage > 0 ? "rec-cost over" : "rec-cost"}>+${rec.priceFrom} a person</dd>
                </div>
              </dl>
              {picks ? (
                <p className="fine">{rec.reasons?.[0]}</p>
              ) : (
                <ul className="rec-tags" aria-label="Fits the survey">
                  {rec.vibes
                    .filter((vibe) => groupVibes.has(vibe))
                    .map((vibe) => (
                      <li key={vibe}>{vibe}</li>
                    ))}
                  {saved(rec.id) && <li className="saved">Saved by the group</li>}
                </ul>
              )}
              <div className="links">
                <button
                  className={saved(rec.id) ? "btn primary" : "btn"}
                  type="button"
                  aria-label={saved(rec.id) ? `${rec.name} is saved` : `Save ${rec.name} for the group`}
                  onClick={() => onHeart("city", rec.id)}
                >
                  {saved(rec.id) ? "Saved for the group" : "Add to plan"}
                </button>
                {onSchedule && (
                  <button
                    className="btn"
                    type="button"
                    aria-label={`Add ${rec.name} to a day`}
                    onClick={() => onSchedule(rec.name, "place")}
                  >
                    Add to a day
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
