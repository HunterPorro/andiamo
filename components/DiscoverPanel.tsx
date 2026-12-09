"use client";

import { useState } from "react";
import { budgetOverlap, money } from "@/lib/logic";
import { rankRecs, type Rec } from "@/lib/recs";
import type { Bundle, HeartType } from "@/lib/types";

type Pick = Rec & { reasons?: string[] };

export function DiscoverPanel({
  bundle,
  onHeart,
}: {
  bundle: Bundle;
  onHeart: (type: HeartType, id: string) => void;
}) {
  const ceiling = budgetOverlap(bundle.members)?.ceiling || 0;
  const ranked = rankRecs(bundle.members, bundle.hearts, ceiling);
  const [prompt, setPrompt] = useState("somewhere quieter than Mykonos");
  const [picks, setPicks] = useState<Pick[] | null>(null);
  const [asking, setAsking] = useState(false);
  const saved = (id: string) => bundle.hearts.some((heart) => heart.targetId === id);

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    setAsking(true);
    try {
      const res = await fetch("/api/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const json = await res.json();
      setPicks(json.picks || []);
    } finally {
      setAsking(false);
    }
  }

  const list = picks || ranked;

  return (
    <div className="stack">
      <section className="card">
        <p className="kicker">Discover</p>
        <h2>Places that fit this group</h2>
        <p>
          Ranked from the survey, the budget{ceiling ? ` (the tightest max is ${money(ceiling)})` : ""}, and what people already saved.
          Add to plan saves it for the group. It does not move the day-by-day editor by itself.
        </p>
        <form className="ask" onSubmit={ask}>
          <label>
            Ask for a place
            <input value={prompt} onChange={(e) => setPrompt(e.target.value)} />
          </label>
          <button className="btn primary" type="submit" disabled={asking}>{asking ? "Looking…" : "Ask"}</button>
        </form>
      </section>
      <div className="rec-grid">
        {list.map((rec) => (
          <article className="rec" key={rec.id}>
            <img src={rec.image} alt={rec.alt} />
            <div>
              <p className="kicker">{rec.kind} · {rec.country}</p>
              <h3>{rec.name}</h3>
              <p>{rec.blurb}</p>
              <p className="fine">{rec.hours}</p>
              <ul>
                {(rec.reasons || []).map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
              <p className="price-line">From {money(rec.priceFrom)} · {rec.bestFor}</p>
              <button className={saved(rec.id) ? "btn primary" : "btn"} type="button" onClick={() => onHeart("city", rec.id)}>
                {saved(rec.id) ? "Saved for the group" : "Add to plan"}
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
