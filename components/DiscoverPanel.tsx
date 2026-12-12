"use client";

import { useState } from "react";
import { budgetOverlap, buildPlan, midpoint, money } from "@/lib/logic";
import { rankRecs, type Rec } from "@/lib/recs";
import type { Bundle, HeartType } from "@/lib/types";
import { errorMessage } from "@/lib/api";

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
  const plan = buildPlan(bundle.members, bundle.hearts);
  const overage = plan.cost && ceiling ? Math.max(0, midpoint(plan.cost.total) - ceiling) : 0;
  const ranked = rankRecs(bundle.members, bundle.hearts, ceiling, overage);
  const [prompt, setPrompt] = useState("");
  const [picks, setPicks] = useState<Pick[] | null>(null);
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const saved = (id: string) => bundle.hearts.some((heart) => heart.targetId === id);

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
        <p className="kicker">Discover</p>
        <h2>Places that fit this group</h2>
        <p>Places near this route, ranked from the survey. The budget line uses the group limit.</p>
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
            {rec.image ? (
              <img src={rec.image} alt={rec.alt} />
            ) : (
              <div className="rec-ph" role="img" aria-label={rec.name}>
                {rec.name}
              </div>
            )}
            <div>
              <p className="kicker">
                {rec.kind} · {rec.country}
              </p>
              <h3>{rec.name}</h3>
              <p>{rec.blurb}</p>
              <p className="fine">{rec.hours}</p>
              <ul>
                {(rec.reasons || []).map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
              <p className="price-line">
                From {money(rec.priceFrom)} · {rec.bestFor}
              </p>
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
