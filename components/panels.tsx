"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import {
  DESTINATIONS,
  TIER_LABEL,
  VIBE_LABEL,
  WINDOW_END,
  WINDOW_START,
  cityById,
  destById,
  heartLabel,
  legBetween,
  routeById,
  ROUTES,
} from "@/lib/catalog";
import type { Lodging } from "@/lib/types";
import {
  addDays,
  budgetOverlap,
  buildPlan,
  eachDate,
  flightHref,
  heartNames,
  money,
  moneyRange,
  overlapInfo,
  pretty,
  quote,
  skyHref,
  stayHref,
  stopoverNote,
  vibeCounts,
} from "@/lib/logic";
import type { Bundle, HeartType, Member, MemberInput, Stopover, Vibe } from "@/lib/types";

const RouteMap = dynamic(() => import("./RouteMap"), {
  ssr: false,
  loading: () => <div className="map-fallback">Loading the map…</div>,
});

const TIERS: Lodging[] = ["hostel", "budget", "mid", "boutique", "luxury"];
const VIBES = Object.keys(VIBE_LABEL) as Vibe[];

function Photo({ src, label }: { src: string; label?: string }) {
  return (
    <div className="photo">
      <img src={src} alt="" onError={(e) => ((e.target as HTMLImageElement).style.display = "none")} />
      {label && <span>{label}</span>}
    </div>
  );
}

function HeartButton({
  on,
  count,
  names,
  label,
  onClick,
}: {
  on: boolean;
  count: number;
  names: string[];
  label?: string;
  onClick: () => void;
}) {
  return (
    <button className={on ? "heart on" : "heart"} type="button" onClick={onClick}>
      {on ? "♥" : "♡"} {count}
      {label ? ` ${label}` : ""}
      {names.length > 0 && <span className="who">{names.join(", ")}</span>}
    </button>
  );
}

export function GroupPanel({
  bundle,
  me,
  onHeart,
}: {
  bundle: Bundle;
  me: Member | null;
  onHeart: (type: HeartType, id: string) => void;
}) {
  const { members, hearts } = bundle;
  const overlap = overlapInfo(members);
  const budget = budgetOverlap(members);
  const vibes = vibeCounts(members);
  const plan = buildPlan(members, hearts);
  const may = eachDate("2027-05-22", "2027-05-31");
  const june = eachDate("2027-06-01", "2027-06-30");

  return (
    <div className="stack">
      <p className="banner">
        {bundle.trip.demo
          ? "This sample is five fictional friends from Villanova ’27. Copy the invite link, or start a new trip and send that instead. Prices are estimates, not quotes."
          : "Share the invite link. Each person answers the survey. Hearts and the plan update for everyone on this trip."}
      </p>
      {members.length === 0 ? (
        <div className="card">
          <h2>Nobody has answered yet</h2>
          <p>Add your name and take the survey. The date overlap, the budget, and the plan all come from those answers.</p>
        </div>
      ) : (
        <>
          <section className="stats">
            <div className="stat">
              <span>Shared dates</span>
              <b>
                {overlap.best.length
                  ? `${pretty(overlap.best[0])}–${pretty(overlap.best[overlap.best.length - 1])}`
                  : "None yet"}
              </b>
            </div>
            <div className="stat">
              <span>Budget that fits everyone</span>
              <b>{budget?.ok ? `${money(budget.floor)}–${money(budget.ceiling)}` : "No overlap"}</b>
            </div>
            <div className="stat">
              <span>Length the dates allow</span>
              <b>{plan.weeks === 1 ? "1 week" : "2 weeks"}</b>
            </div>
            <div className="stat">
              <span>Leaning toward</span>
              <b>{destById(plan.winnerId)?.name || "—"}</b>
            </div>
          </section>

          <div className="grid-2">
            <section className="card">
              <h2>Who can travel</h2>
              <p className="muted">Darker days mean more people are free. Outlined days work for everyone, in a row.</p>
              <Month title="May" days={may} counts={overlap.counts} total={members.length} best={overlap.best} />
              <Month title="June" days={june} counts={overlap.counts} total={members.length} best={overlap.best} />
            </section>
            <section className="card">
              <h2>What people want</h2>
              <div className="bars">
                {VIBES.map((v) => (
                  <div className="bar-row" key={v}>
                    <span>{VIBE_LABEL[v]}</span>
                    <div className="track">
                      <i style={{ width: `${members.length ? (vibes[v] / members.length) * 100 : 0}%` }} />
                    </div>
                    <span>{vibes[v]}</span>
                  </div>
                ))}
              </div>
              <div className="members">
                {members.map((m) => (
                  <div className="member" key={m.id}>
                    <div>
                      <strong>{m.name}</strong>
                      <div className="muted">
                        {TIER_LABEL[m.lodging]} · {m.length === "either" ? "1 or 2 weeks" : `${m.length} week${m.length === "2" ? "s" : ""}`}
                      </div>
                    </div>
                    <div>
                      {money(m.budgetMin)}–{money(m.budgetMax)}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="card">
            <h2>Where the group will argue</h2>
            <div className="stack">
              {plan.conflicts.slice(0, 3).map((c) => (
                <div key={c} className="callout warn">
                  {c}
                </div>
              ))}
            </div>
          </section>

          <section className="card">
            <h2>Hearts</h2>
            {hearts.length === 0 && <p className="muted">No hearts yet. They show up on Compare and on the Italy map.</p>}
            <div className="chips">
              {Array.from(new Set(hearts.map((h) => `${h.targetType}:${h.targetId}`))).map((key) => {
                const cut = key.indexOf(":");
                const type = key.slice(0, cut);
                const id = key.slice(cut + 1);
                const names = heartNames(hearts, members, type, id);
                const mine = !!me && hearts.some((h) => h.memberId === me.id && h.targetType === type && h.targetId === id);
                return (
                  <HeartButton
                    key={key}
                    label={heartLabel(type, id)}
                    on={mine}
                    count={names.length}
                    names={names}
                    onClick={() => onHeart(type as HeartType, id)}
                  />
                );
              })}
            </div>
            <p className="muted">{hearts.map((h) => heartLabel(h.targetType, h.targetId)).filter((v, i, a) => a.indexOf(v) === i).slice(0, 8).join(" · ")}</p>
          </section>
        </>
      )}
    </div>
  );
}

function Month({
  title,
  days,
  counts,
  total,
  best,
}: {
  title: string;
  days: string[];
  counts: Record<string, number>;
  total: number;
  best: string[];
}) {
  const [y, m, d] = days[0].split("-").map(Number);
  const pad = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
  return (
    <div>
      <strong>{title}</strong>
      <div className="cal-head">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((n) => (
          <span key={n}>{n}</span>
        ))}
      </div>
      <div className="week">
        {Array.from({ length: pad }).map((_, i) => (
          <span key={i} />
        ))}
        {days.map((day) => {
          const count = counts[day] || 0;
          return (
            <div
              key={day}
              className={best.includes(day) ? "day best" : "day"}
              style={{ ["--p" as string]: total ? count / total : 0 }}
              title={`${pretty(day)}: ${count} free`}
            >
              {Number(day.slice(-2))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const blank = (): MemberInput => ({
  name: "",
  budgetMin: 1500,
  budgetMax: 2500,
  freeFrom: "2027-06-05",
  freeTo: "2027-06-19",
  blackouts: [],
  length: "either",
  vibes: [],
  lodging: "mid",
});

export function SurveyPanel({
  me,
  saving,
  onSave,
}: {
  me: Member | null;
  saving: boolean;
  onSave: (input: MemberInput, opts?: { stay?: boolean }) => Promise<void>;
}) {
  const [form, setForm] = useState<MemberInput>(me ? { ...me } : blank());
  const [msg, setMsg] = useState<string | null>(null);
  const days = eachDate(WINDOW_START, WINDOW_END);

  useEffect(() => {
    if (!me) return;
    setForm({
      name: me.name,
      budgetMin: me.budgetMin,
      budgetMax: me.budgetMax,
      freeFrom: me.freeFrom,
      freeTo: me.freeTo,
      blackouts: me.blackouts,
      length: me.length,
      vibes: me.vibes,
      lodging: me.lodging,
    });
  }, [me]);

  function patch(partial: Partial<MemberInput>) {
    setForm((f) => ({ ...f, ...partial }));
  }

  return (
    <form
      className="card stack"
      onSubmit={(e) => {
        e.preventDefault();
        if (!form.name.trim()) {
          setMsg("Add your name.");
          return;
        }
        if (form.freeFrom > form.freeTo) {
          setMsg("The first free day has to come before the last one.");
          return;
        }
        setMsg(null);
        onSave(form);
      }}
    >
      <div>
        <h2>{me ? "Update your answers" : "A short survey"}</h2>
        <p className="muted">Six questions. This is what the group summary and the plan are built from.</p>
      </div>
      <label className="field">
        Name
        <input value={form.name} onChange={(e) => patch({ name: e.target.value })} placeholder="Your name" />
      </label>
      <div className="form-grid">
        <label className="field">
          Budget minimum
          <input type="number" min={0} value={form.budgetMin} onChange={(e) => patch({ budgetMin: Number(e.target.value) })} />
        </label>
        <label className="field">
          Budget maximum
          <input type="number" min={0} value={form.budgetMax} onChange={(e) => patch({ budgetMax: Number(e.target.value) })} />
        </label>
        <label className="field">
          First day you can travel
          <input type="date" min={WINDOW_START} max={WINDOW_END} value={form.freeFrom} onChange={(e) => patch({ freeFrom: e.target.value })} />
        </label>
        <label className="field">
          Last day you can travel
          <input type="date" min={WINDOW_START} max={WINDOW_END} value={form.freeTo} onChange={(e) => patch({ freeTo: e.target.value })} />
        </label>
      </div>
      <div>
        <div className="muted">Days inside that range you cannot do. Click to mark them.</div>
        <div className="survey-days">
          {days.map((day) => {
            const inside = day >= form.freeFrom && day <= form.freeTo;
            const on = form.blackouts.includes(day);
            return (
              <button
                type="button"
                key={day}
                className={on ? "on" : ""}
                disabled={!inside}
                onClick={() =>
                  patch({
                    blackouts: on ? form.blackouts.filter((d) => d !== day) : [...form.blackouts, day],
                  })
                }
                title={pretty(day)}
              >
                {Number(day.slice(-2))}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <div className="muted">Trip length</div>
        <div className="chips">
          {(["1", "2", "either"] as const).map((len) => (
            <button type="button" key={len} className={form.length === len ? "chip on" : "chip"} onClick={() => patch({ length: len })}>
              {len === "either" ? "Either" : `${len} week${len === "2" ? "s" : ""}`}
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="muted">Vibe</div>
        <div className="chips">
          {VIBES.map((v) => (
            <button
              type="button"
              key={v}
              className={form.vibes.includes(v) ? "chip on" : "chip"}
              onClick={() =>
                patch({ vibes: form.vibes.includes(v) ? form.vibes.filter((x) => x !== v) : [...form.vibes, v] })
              }
            >
              {VIBE_LABEL[v]}
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="muted">How nice should the bed be?</div>
        <div className="chips">
          {TIERS.map((tier) => (
            <button type="button" key={tier} className={form.lodging === tier ? "chip on" : "chip"} onClick={() => patch({ lodging: tier })}>
              {TIER_LABEL[tier]}
            </button>
          ))}
        </div>
      </div>
      {msg && <p className="err">{msg}</p>}
      <button className="btn primary" type="submit" disabled={saving}>
        {saving ? "Saving…" : "Save my answers"}
      </button>
    </form>
  );
}

export function ComparePanel({
  bundle,
  me,
  onHeart,
}: {
  bundle: Bundle;
  me: Member | null;
  onHeart: (type: HeartType, id: string) => void;
}) {
  const [weeks, setWeeks] = useState<1 | 2>(1);
  const [tierIndex, setTierIndex] = useState(2);
  const [stop, setStop] = useState<Stopover>("none");
  const [selected, setSelected] = useState("italy-greece");
  const lodging = TIERS[tierIndex];
  const vibes = vibeCounts(bundle.members);
  const budget = budgetOverlap(bundle.members);
  const ceiling = budget?.ok ? budget.ceiling : Infinity;

  const rows = useMemo(() => {
    return DESTINATIONS.map((d) => {
      const cost = quote(d.id, weeks, lodging, stop);
      const hearts = bundle.hearts.filter((h) => h.targetType === "itinerary" && h.targetId === d.id).length;
      const vibe = d.vibes.reduce((n, v) => n + (vibes[v] || 0), 0);
      const fit = (cost.total.hi <= ceiling ? 4 : cost.total.lo <= ceiling ? 2 : 0) + vibe + hearts * 3;
      return { d, cost, hearts, fit };
    }).sort((a, b) => a.cost.total.lo - b.cost.total.lo);
  }, [weeks, lodging, stop, bundle.hearts, vibes, ceiling]);

  const current = rows.find((r) => r.d.id === selected) || rows[0];
  const start = "2027-06-05";
  const end = addDays(start, weeks === 1 ? 7 : 14);
  const note = stopoverNote(current.d.id, weeks, stop);
  const names = heartNames(bundle.hearts, bundle.members, "itinerary", current.d.id);
  const mine = !!me && bundle.hearts.some((h) => h.memberId === me.id && h.targetType === "itinerary" && h.targetId === current.d.id);

  const parts = [
    ["Flights", current.cost.flights, "#1c1915"],
    ["Lodging", current.cost.lodging, "#c24b24"],
    ["Food", current.cost.food, "#e0a34a"],
    ["Getting around", current.cost.transport, "#0f6e78"],
  ] as const;
  const extra = current.cost.stopover;
  const mids = parts.map((p) => (p[1].lo + p[1].hi) / 2);
  const extraMid = extra ? (extra.lo + extra.hi) / 2 : 0;
  const sum = mids.reduce((a, b) => a + b, 0) + extraMid || 1;

  return (
    <div>
      <div className="controls">
        <div className="chips">
          <button type="button" className={weeks === 1 ? "chip on" : "chip"} onClick={() => setWeeks(1)}>
            1 week
          </button>
          <button type="button" className={weeks === 2 ? "chip on" : "chip"} onClick={() => setWeeks(2)}>
            2 weeks
          </button>
        </div>
        <label className="field">
          Lodging · {TIER_LABEL[lodging]}
          <input className="slider" type="range" min={0} max={4} value={tierIndex} onChange={(e) => setTierIndex(Number(e.target.value))} />
        </label>
        <label className="field">
          Stopover add-on
          <select value={stop} onChange={(e) => setStop(e.target.value as Stopover)}>
            <option value="none">None</option>
            <option value="iceland">Icelandair, 3 nights swapped in</option>
            <option value="tap">TAP Lisbon / Porto</option>
            <option value="turkish">Turkish, one free Istanbul night</option>
            <option value="copa">Copa Panama</option>
          </select>
        </label>
      </div>
      <p className="muted">
        Estimates for early June 2027, per person, about four friends sharing lodging, from Philadelphia or New York.
        Mid-range is the researched total. The other lodging steps scale lodging and food from that baseline. Flights and
        getting around stay put. Not quotes. Sightseeing tickets, bags, insurance, and nightlife are mostly extra.
      </p>
      <div className="compare">
        <div>
          {rows.map((row) => (
            <button
              key={row.d.id}
              type="button"
              className={row.d.id === current.d.id ? "listbtn on" : "listbtn"}
              onClick={() => setSelected(row.d.id)}
            >
              <span>
                {row.d.name}
                <span className="who">{row.d.badge}</span>
              </span>
              <span>{moneyRange(row.cost.total)}</span>
            </button>
          ))}
        </div>
        <article className="card">
          <Photo src={current.d.image} label={current.d.badge} />
          <div className="kicker">Estimate · {weeks === 1 ? "1 week" : "2 weeks"} · {TIER_LABEL[lodging]}</div>
          <h2>{current.d.name}</h2>
          <div className="price">{moneyRange(current.cost.total)}</div>
          <p>{current.d.blurb}</p>
          <div className="mix" aria-hidden>
            {parts.map((p, i) => (
              <i key={p[0]} style={{ width: `${(mids[i] / sum) * 100}%`, background: p[2] }} />
            ))}
            {extra && <i style={{ width: `${(extraMid / sum) * 100}%`, background: "#3e6848" }} />}
          </div>
          <div className="legend">Bar uses the midpoint of each range.</div>
          {parts.map((p) => (
            <div className="split" key={p[0]}>
              <span>{p[0]}</span>
              <span>{moneyRange(p[1])}</span>
            </div>
          ))}
          {extra && (
            <div className="split">
              <span>Stopover</span>
              <span>{moneyRange(extra)}</span>
            </div>
          )}
          {current.cost.official ? (
            <p className="muted">This total is the researched mid-range figure, not a sum someone rounded in the app.</p>
          ) : (
            <p className="muted">Scaled from the researched mid-range baseline. Treat it as a planning range.</p>
          )}
          <p>{current.d.june}</p>
          {current.d.fareNote && <p>{current.d.fareNote}</p>}
          {note && <div className="callout">{note}</div>}
          <div className="links">
            {current.d.place && (
              <>
                <a href={flightHref("JFK", current.d.place, start, end)} target="_blank" rel="noreferrer">
                  Flights from JFK
                </a>
                <a href={flightHref("PHL", current.d.place, start, end)} target="_blank" rel="noreferrer">
                  Flights from PHL
                </a>
                {current.d.sky && (
                  <a href={skyHref("jfk", current.d.sky, start, end)} target="_blank" rel="noreferrer">
                    Skyscanner
                  </a>
                )}
              </>
            )}
            {current.d.id === "us-parks" ? (
              <a href="https://www.recreation.gov/" target="_blank" rel="noreferrer">
                Recreation.gov campsites
              </a>
            ) : (
              <>
                <a href={stayHref("booking", current.d.stayCity, start, end)} target="_blank" rel="noreferrer">
                  Booking.com
                </a>
                <a href={stayHref("hostel", current.d.stayCity, start, end)} target="_blank" rel="noreferrer">
                  Hostelworld
                </a>
                <a href={stayHref("airbnb", current.d.stayCity, start, end)} target="_blank" rel="noreferrer">
                  Airbnb
                </a>
              </>
            )}
          </div>
          <div style={{ marginTop: 10 }}>
            <HeartButton on={mine} count={names.length} names={names} onClick={() => onHeart("itinerary", current.d.id)} />
          </div>
          <div className="days">
            {(weeks === 1 ? current.d.blocks1 : current.d.blocks2).map((b) => (
              <div className="daycard" key={b.title}>
                <strong>{b.title}</strong>
                <div className="muted">{b.detail}</div>
              </div>
            ))}
          </div>
        </article>
      </div>
      <p className="muted">
        Sources include KAYAK fare pages, Icelandair and TAP stopover terms, Turkish Airlines’ stopover hotel, Copa’s Panama
        stopover, Discover Puerto Rico, JapanPrep, and Travel Dojo. Fare snapshots are from December 2026 for travel in June 2027.
        Photos: Unsplash, Unsplash License.
      </p>
    </div>
  );
}

export function RoutePanel({
  bundle,
  me,
  onHeart,
}: {
  bundle: Bundle;
  me: Member | null;
  onHeart: (type: HeartType, id: string) => void;
}) {
  const [routeId, setRouteId] = useState("week-value");
  const route = routeById(routeId)!;
  const overlap = overlapInfo(bundle.members);
  const start = overlap.best.length >= 7 ? overlap.best[0] : "2027-06-05";
  const points = route.stops.map((s) => {
    const city = cityById(s.cityId)!;
    return { name: city.name, lat: city.lat, lng: city.lng };
  });
  let cursor = start;
  const stays = route.stops.map((s) => {
    const checkin = cursor;
    const checkout = addDays(cursor, s.nights);
    cursor = checkout;
    return { ...s, checkin, checkout };
  });
  const end = cursor;
  const jaw = `https://www.google.com/travel/flights?q=${encodeURIComponent(`JFK to FCO on ${start}, ATH to JFK on ${end}`)}`;

  return (
    <div className="stack">
      <div className="chips">
        {ROUTES.map((r) => (
          <button key={r.id} type="button" className={r.id === routeId ? "chip on" : "chip"} onClick={() => setRouteId(r.id)}>
            {r.weeks === 1 ? "1 week" : "2 weeks"} · {r.name.split(":")[0]}
          </button>
        ))}
      </div>
      <div className="mapwrap">
        <RouteMap key={route.id} points={points} />
      </div>
      <section className="card">
        <h2>{route.name}</h2>
        <p>{route.summary}</p>
        <p>{route.openJaw}</p>
        <div className="links">
          <a href={jaw} target="_blank" rel="noreferrer">
            Open-jaw search, JFK → Rome, home from Athens
          </a>
          <a href={flightHref("EWR", "Rome", start, end)} target="_blank" rel="noreferrer">
            EWR to Rome
          </a>
          <a href={flightHref("PHL", "Rome", start, end)} target="_blank" rel="noreferrer">
            PHL to Rome
          </a>
          <a href="https://www.ferryhopper.com/en" target="_blank" rel="noreferrer">
            Greek ferries on Ferryhopper
          </a>
          <a href="https://www.trenitalia.com/en.html" target="_blank" rel="noreferrer">
            Trenitalia
          </a>
          <a href="https://www.italotreno.com/en" target="_blank" rel="noreferrer">
            Italo
          </a>
        </div>
      </section>
      <div className="timeline">
        {stays.map((stay, index) => {
          const city = cityById(stay.cityId)!;
          const prev = index > 0 ? route.stops[index - 1].cityId : null;
          const leg = prev ? legBetween(prev, stay.cityId) : null;
          return (
            <div key={stay.cityId}>
              {leg && (
                <div className="leg">
                  {leg.mode} · {leg.time} · about {leg.cost}. {leg.tip}{" "}
                  <a href={leg.href} target="_blank" rel="noreferrer">
                    {leg.link}
                  </a>
                </div>
              )}
              <article className="card">
                <div className="city-block">
                  <img src={city.image} alt="" onError={(e) => ((e.target as HTMLImageElement).style.display = "none")} />
                  <div>
                    <div className="kicker">
                      {stay.nights} nights · {pretty(stay.checkin)}–{pretty(stay.checkout)}
                    </div>
                    <h3>
                      {city.name} <span className="muted">{city.country}</span>
                    </h3>
                    <p>{city.blurb}</p>
                    <HeartButton
                      on={!!me && bundle.hearts.some((h) => h.memberId === me.id && h.targetType === "city" && h.targetId === city.id)}
                      count={heartNames(bundle.hearts, bundle.members, "city", city.id).length}
                      names={heartNames(bundle.hearts, bundle.members, "city", city.id)}
                      onClick={() => onHeart("city", city.id)}
                    />
                    <div className="links" style={{ marginTop: 8 }}>
                      <a href={stayHref("booking", city.name, stay.checkin, stay.checkout)} target="_blank" rel="noreferrer">
                        Booking.com
                      </a>
                      <a href={stayHref("airbnb", city.name, stay.checkin, stay.checkout)} target="_blank" rel="noreferrer">
                        Airbnb
                      </a>
                      <a href={stayHref("hostel", city.name, stay.checkin, stay.checkout)} target="_blank" rel="noreferrer">
                        Hostelworld
                      </a>
                    </div>
                  </div>
                </div>
                <div className="days">
                  {city.activities.map((act) => (
                    <div className="daycard" key={act.id}>
                      <strong>
                        {act.kind === "eat" ? "Eat" : act.kind === "do" ? "Do" : "See"} · {act.name}
                      </strong>
                      <div className="muted">{act.note}</div>
                      <div className="links">
                        <a href={act.href} target="_blank" rel="noreferrer">
                          {act.link}
                        </a>
                        <HeartButton
                          on={!!me && bundle.hearts.some((h) => h.memberId === me.id && h.targetType === "activity" && h.targetId === act.id)}
                          count={heartNames(bundle.hearts, bundle.members, "activity", act.id).length}
                          names={heartNames(bundle.hearts, bundle.members, "activity", act.id)}
                          onClick={() => onHeart("activity", act.id)}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            </div>
          );
        })}
      </div>
      <section className="card">
        <h3>Islands you can swap in</h3>
        <p className="muted">Milos and Mykonos are not in the sample routes. Heart one if the group should argue about it on purpose.</p>
        <div className="chips">
          {["milos", "mykonos"].map((id) => (
              <HeartButton
                key={id}
                label={cityById(id)?.name}
                on={!!me && bundle.hearts.some((h) => h.memberId === me.id && h.targetType === "city" && h.targetId === id)}
                count={heartNames(bundle.hearts, bundle.members, "city", id).length}
                names={heartNames(bundle.hearts, bundle.members, "city", id)}
                onClick={() => onHeart("city", id)}
              />
            ))}
        </div>
        <p className="muted">{cityById("milos")?.blurb} {cityById("mykonos")?.blurb}</p>
      </section>
    </div>
  );
}

export function PlanPanel({ bundle }: { bundle: Bundle }) {
  const plan = buildPlan(bundle.members, bundle.hearts);
  const winner = destById(plan.winnerId);
  const alt = plan.alternativeId ? destById(plan.alternativeId) : null;
  const [ai, setAi] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function ask() {
    setLoading(true);
    setWarning(null);
    const res = await fetch(`/api/trips/${bundle.trip.code}/plan`, { method: "POST" });
    const json = await res.json();
    setLoading(false);
    if (json.narrative) setAi(json.narrative);
    else setWarning(json.warning || json.error || "No AI note came back.");
  }

  if (!winner || !plan.cost) {
    return (
      <div className="card">
        <h2>The plan waits on the survey</h2>
        <p>Once someone saves answers, this page picks a trip, a day-by-day, and a cost range.</p>
      </div>
    );
  }

  return (
    <div className="stack">
      <section className="card">
        <div className="kicker">Built from the surveys and hearts · estimate</div>
        <h2>{winner.name}</h2>
        <div className="price">{moneyRange(plan.cost.total)}</div>
        <p className="muted">
          {plan.weeks === 1 ? "One week" : "Two weeks"}, {TIER_LABEL[plan.lodging].toLowerCase()} lodging, {pretty(plan.start)} to {pretty(plan.end)}. Per person. Not a quote.
        </p>
        {plan.why.map((line) => (
          <p key={line}>{line}</p>
        ))}
        {plan.routeId && <p>Route used: {routeById(plan.routeId)?.name}.</p>}
      </section>
      {plan.conflicts.map((c) => (
        <div key={c} className="callout warn">
          {c}
        </div>
      ))}
      {alt && (
        <div className="callout ok">
          <strong>If nobody stretches: {alt.name}.</strong> {plan.alternativeWhy}
        </div>
      )}
      <section className="card">
        <h2>Day by day</h2>
        <div className="days">
          {plan.days.map((d) => (
            <div className="daycard" key={d.day + d.title}>
              <div className="kicker">{d.day}</div>
              <strong>{d.title}</strong>
              <div>{d.detail}</div>
            </div>
          ))}
        </div>
        <div className="links" style={{ marginTop: 12 }}>
          <a href={flightHref("JFK", winner.place || winner.stayCity, plan.start, plan.end)} target="_blank" rel="noreferrer">
            Flights from JFK
          </a>
          <a href={flightHref("PHL", winner.place || winner.stayCity, plan.start, plan.end)} target="_blank" rel="noreferrer">
            Flights from PHL
          </a>
          <a href={stayHref("booking", winner.stayCity, plan.start, plan.end)} target="_blank" rel="noreferrer">
            Lodging
          </a>
        </div>
      </section>
      <section className="card">
        <h2>Ask Grok for a second opinion</h2>
        <p className="muted">
          Uses the xAI API when XAI_API_KEY or GROK_API_KEY is set on the server. With no key, you keep the plan above.
        </p>
        <button className="btn primary" type="button" onClick={ask} disabled={loading}>
          {loading ? "Asking…" : "Ask Grok"}
        </button>
        {warning && <p className="note">{warning}</p>}
        {ai && <p className="note">{ai}</p>}
      </section>
    </div>
  );
}
