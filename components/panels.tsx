"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { CityDetail } from "./CityDetail";
import { CountRange } from "./CountUp";
import { DEST_SHOTS } from "@/lib/places";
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

const RoutesMap = dynamic(() => import("./RouteMap").then((m) => m.RoutesMap), {
  ssr: false,
  loading: () => <div className="map-fallback">Loading the map…</div>,
});
const WorldMap = dynamic(() => import("./RouteMap").then((m) => m.WorldMap), {
  ssr: false,
  loading: () => <div className="map-fallback">Loading the map…</div>,
});

const TIERS: Lodging[] = ["hostel", "budget", "mid", "boutique", "luxury"];
const ROUTE_COLORS: Record<string, string> = {
  "week-value": "#006ce4",
  "week-classic": "#e8590c",
  "two-openjaw": "#0ca678",
  "two-classic": "#9c36b5",
};
const VIBES = Object.keys(VIBE_LABEL) as Vibe[];

function Photo({ src, label }: { src: string; label?: string }) {
  return (
    <div className="photo">
      <img src={src} alt="" onError={(e) => ((e.target as HTMLImageElement).style.display = "none")} />
      {label && <span>{label}</span>}
    </div>
  );
}

function Avatar({ name }: { name: string }) {
  const colors = ["#006ce4", "#e8590c", "#0ca678", "#9c36b5", "#003580"];
  const i = name.split("").reduce((sum, c) => sum + c.charCodeAt(0), 0) % colors.length;
  return (
    <span className="avatar" style={{ background: colors[i] }} title={name}>
      {name.slice(0, 1)}
    </span>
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
  const [pop, setPop] = useState(false);
  return (
    <button
      className={`${on ? "heart on" : "heart"}${pop ? " pop" : ""}`}
      type="button"
      onClick={() => {
        setPop(true);
        window.setTimeout(() => setPop(false), 420);
        onClick();
      }}
    >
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
      <section className="mast">
        <img
          src={DEST_SHOTS["italy-greece"].src}
          alt={DEST_SHOTS["italy-greece"].alt}
          width={1200}
          height={800}
        />
        <div className="mast-copy">
          <p className="kicker">{bundle.trip.demo ? "Five friends, one ceiling" : bundle.trip.name}</p>
          <h2>
            {overlap.best.length
              ? `${pretty(overlap.best[0])} to ${pretty(overlap.best[overlap.best.length - 1])}.`
              : "Dates still don’t overlap."}
          </h2>
          <p className="lede">
            {budget?.ok
              ? `${money(budget.floor)}–${money(budget.ceiling)} is what every survey can live with.`
              : "The budgets don’t overlap yet."}{" "}
            {plan.winnerId
              ? `${destById(plan.winnerId)?.name} is where the hearts are pointing.`
              : "The plan starts once someone answers."}
          </p>
          <p className="caption">{DEST_SHOTS["italy-greece"].credit}</p>
        </div>
      </section>
      {members.length === 0 ? (
        <div className="card">
          <h2>Nobody has answered yet</h2>
          <p>Add your name and take the survey. The date overlap, the budget, and the plan all come from those answers.</p>
        </div>
      ) : (
        <>
          <section className="stats rise">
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
            <h2>Where you already agree</h2>
            <div className="avatars">
              {members.map((m) => (
                <Avatar key={m.id} name={m.name} />
              ))}
            </div>
            <p>
              {overlap.best.length
                ? `${overlap.best.length} days in a row work for everyone, ${pretty(overlap.best[0])} to ${pretty(overlap.best[overlap.best.length - 1])}.`
                : "The calendars still don’t share a run of days."}
            </p>
            <div className="meter" aria-hidden>
              <i style={{ width: `${Math.min(100, (overlap.best.length / 14) * 100)}%` }} />
            </div>
            <p className="muted">{budget?.ok ? `The shared budget is ${money(budget.floor)}–${money(budget.ceiling)}.` : "Budgets don’t overlap yet."}</p>
          </section>

          <section className="card">
            <h2>Hearts</h2>
            {hearts.length === 0 && (
              <div className="empty">
                <strong>Nothing saved yet.</strong>
                <p>Open Rome and heart the Colosseum, or heart Naxos if the budget week is the one you want.</p>
              </div>
            )}
            <div className="tallies">
              {Array.from(new Set(hearts.map((h) => `${h.targetType}:${h.targetId}`))).map((key) => {
                const cut = key.indexOf(":");
                const type = key.slice(0, cut);
                const id = key.slice(cut + 1);
                const names = heartNames(hearts, members, type, id);
                const mine = !!me && hearts.some((h) => h.memberId === me.id && h.targetType === type && h.targetId === id);
                return (
                  <div className="tally" key={key}>
                    <span className="avatars">
                      {names.map((n) => (
                        <Avatar key={n} name={n} />
                      ))}
                    </span>
                    <strong>{heartLabel(type, id)}</strong>
                    <HeartButton on={mine} count={names.length} names={[]} onClick={() => onHeart(type as HeartType, id)} />
                  </div>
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
  onSave: (input: MemberInput, opts?: { stay?: boolean }) => Promise<void | boolean>;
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
      <div className="mapwrap short">
        <WorldMap
          selected={selected}
          onSelect={setSelected}
          labels={Object.fromEntries(rows.map((row) => [row.d.id, `${row.d.name} · ${moneyRange(row.cost.total)}`]))}
        />
      </div>
      <div className="destgrid rise">
        {rows.map((row) => {
          const shot = DEST_SHOTS[row.d.id];
          return (
            <button
              key={row.d.id}
              type="button"
              className={row.d.id === current.d.id ? "destcard on" : "destcard"}
              onClick={() => setSelected(row.d.id)}
            >
              <img src={shot?.src || row.d.image} alt={shot?.alt || row.d.name} loading="lazy" decoding="async" />
              <p className="kicker">{row.d.badge}</p>
              <h3>{row.d.name}</h3>
              <p className="price-line">{moneyRange(row.cost.total)}</p>
            </button>
          );
        })}
      </div>
      <div className="compare">
        <article className="card">
          <Photo src={DEST_SHOTS[current.d.id]?.src || current.d.image} label={current.d.badge} />
          <div className="kicker">Estimate · {weeks === 1 ? "1 week" : "2 weeks"} · {TIER_LABEL[lodging]}</div>
          <h2>{current.d.name}</h2>
          <div className="price">
            <CountRange lo={current.cost.total.lo} hi={current.cost.total.hi} />
          </div>
          <p>{current.d.blurb}</p>
          <div className="mix" aria-hidden>
            {parts.map((p, i) => (
              <i key={p[0]} style={{ width: `${(mids[i] / sum) * 100}%`, background: p[2] }} />
            ))}
            {extra && <i style={{ width: `${(extraMid / sum) * 100}%`, background: "#3e6848" }} />}
          </div>
          <div className="legend">
            <span><b style={{ background: "#1b1612" }} />Flights</span>
            <span><b style={{ background: "#9c3b24" }} />Lodging</span>
            <span><b style={{ background: "#c4843a" }} />Food</span>
            <span><b style={{ background: "#163e48" }} />Getting around</span>
          </div>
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
        Photos are Unsplash or Wikimedia Commons. Credits sit on the pictures.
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
  const [focus, setFocus] = useState("rome");
  const [tierIndex, setTierIndex] = useState(2);
  const route = routeById(routeId)!;
  const overlap = overlapInfo(bundle.members);
  const start = overlap.best.length >= 7 ? overlap.best[0] : "2027-06-05";
  let cursor = start;
  const stays = route.stops.map((s) => {
    const checkin = cursor;
    const checkout = addDays(cursor, s.nights);
    cursor = checkout;
    return { ...s, checkin, checkout };
  });
  const end = cursor;
  const jaw = `https://www.google.com/travel/flights?q=${encodeURIComponent(`JFK to FCO on ${start}, ATH to JFK on ${end}`)}`;
  const focusId = route.stops.some((s) => s.cityId === focus) ? focus : route.stops[0].cityId;
  const focusStay = stays.find((s) => s.cityId === focusId);
  const focusIndex = stays.findIndex((s) => s.cityId === focusId);
  const focusCity = cityById(focusId)!;
  const arrive = focusIndex > 0 ? legBetween(route.stops[focusIndex - 1].cityId, focusId) || null : null;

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
        <RoutesMap activeId={routeId} onSelect={setRouteId} />
        <div className="mapkey">
          {ROUTES.map((r) => (
            <button key={r.id} type="button" className={r.id === routeId ? "on" : ""} onClick={() => setRouteId(r.id)}>
              <i style={{ background: ROUTE_COLORS[r.id] }} />
              {r.weeks === 1 ? "1 week" : "2 weeks"} · {r.name.split(":")[0]}
            </button>
          ))}
        </div>
      </div>
      <section className="card">
        <p className="kicker">{route.weeks === 1 ? "One week" : "Two weeks"} · {route.stops.length} stops · {route.stops.reduce((n, s) => n + s.nights, 0)} nights</p>
        <h2>{route.name}</h2>
        <p>{route.summary}</p>
        <p>{route.openJaw}</p>
        <label className="field">
          Comfort · {TIER_LABEL[TIERS[tierIndex]]}
          <input className="slider" type="range" min={0} max={4} value={tierIndex} onChange={(e) => setTierIndex(Number(e.target.value))} />
        </label>
        <RouteCost weeks={route.weeks} lodging={TIERS[tierIndex]} />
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
      <div className="strip">
        {stays.map((stay) => {
          const city = cityById(stay.cityId)!;
          return (
            <button key={stay.cityId} type="button" className={stay.cityId === focusId ? "on" : ""} onClick={() => setFocus(stay.cityId)}>
              <img src={city.image} alt="" />
              <span>
                {city.name}
                <br />
                {stay.nights}n
              </span>
            </button>
          );
        })}
      </div>
      {focusStay && (
        <CityDetail
          city={focusCity}
          nights={focusStay.nights}
          checkin={focusStay.checkin}
          checkout={focusStay.checkout}
          arrive={arrive}
          members={bundle.members}
          hearts={bundle.hearts}
          me={me}
          onHeart={onHeart}
        />
      )}
      <section className="card">
        <p className="kicker">The legs</p>
        <h2>Moving between cities</h2>
        <div className="timeline">
          {stays.map((stay, index) => {
            if (index === 0) return null;
            const leg = legBetween(route.stops[index - 1].cityId, stay.cityId);
            const from = cityById(route.stops[index - 1].cityId)!;
            const to = cityById(stay.cityId)!;
            if (!leg) return null;
            return (
              <div className="leg" key={from.id + to.id}>
                <span className="mode">{leg.mode}</span>
                <div>
                  <strong>
                    {from.name} to {to.name}
                  </strong>
                  <div>
                    {leg.time} · about {leg.cost}. {leg.tip}{" "}
                    <a href={leg.href} target="_blank" rel="noreferrer">
                      {leg.link}
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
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

function RouteCost({ weeks, lodging }: { weeks: 1 | 2; lodging: Lodging }) {
  const cost = quote("italy-greece", weeks, lodging, "none");
  const tickets = weeks === 1 ? { lo: 70, hi: 180 } : { lo: 120, hi: 280 };
  const parts: [string, { lo: number; hi: number }, string][] = [
    ["Flights", cost.flights, "#1b1612"],
    ["Lodging", cost.lodging, "#9c3b24"],
    ["Food", cost.food, "#c4843a"],
    ["Getting around", cost.transport, "#163e48"],
    ["Tickets", tickets, "#0ca678"],
  ];
  const mids = parts.map((p) => (p[1].lo + p[1].hi) / 2);
  const sum = mids.reduce((a, b) => a + b, 0) || 1;
  return (
    <div>
      <div className="price">
        <CountRange lo={cost.total.lo} hi={cost.total.hi} />
      </div>
      <p className="muted">
        {cost.official ? "Researched mid-range total for Italy + Greece." : "Lodging and food scaled off that mid-range baseline."} Tickets sit on top, about {moneyRange(tickets)}.
      </p>
      <div className="mix" aria-hidden>
        {parts.map((p, i) => (
          <i key={p[0]} style={{ width: `${(mids[i] / sum) * 100}%`, background: p[2] }} />
        ))}
      </div>
      <div className="legend">
        {parts.map((p) => (
          <span key={p[0]}>
            <b style={{ background: p[2] }} />
            {p[0]} {moneyRange(p[1])}
          </span>
        ))}
      </div>
    </div>
  );
}

function BudgetMeter({ planLo, planHi, members }: { planLo: number; planHi: number; members: Member[] }) {
  const budget = budgetOverlap(members);
  if (!budget?.ok) return <p className="muted">The surveys don’t share a budget yet, so this estimate has no band to sit in.</p>;
  const max = Math.max(planHi, budget.ceiling, 1);
  const mid = (planLo + planHi) / 2;
  const overlaps = planLo <= budget.ceiling && planHi >= budget.floor;
  return (
    <div>
      <div className="rangebar" aria-hidden>
        <i className="band" style={{ left: `${(budget.floor / max) * 100}%`, width: `${((budget.ceiling - budget.floor) / max) * 100}%` }} />
        <i className="mark" style={{ left: `${Math.min(98, (mid / max) * 100)}%` }} />
      </div>
      <p className="muted">
        The group can live with {money(budget.floor)}–{money(budget.ceiling)}. This estimate {overlaps ? "reaches that band" : "clears the top of that band"}.
      </p>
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
        <img
          src={DEST_SHOTS[winner.id]?.src || winner.image}
          alt={DEST_SHOTS[winner.id]?.alt || winner.name}
          style={{ width: "100%", height: 360, objectFit: "cover", display: "block" }}
        />
        <p className="caption">{DEST_SHOTS[winner.id]?.credit}</p>
        <div className="kicker">Built from the surveys and hearts · estimate</div>
        <h2>{winner.name}</h2>
        <div className="price">
          <CountRange lo={plan.cost.total.lo} hi={plan.cost.total.hi} />
        </div>
        <BudgetMeter planLo={plan.cost.total.lo} planHi={plan.cost.total.hi} members={bundle.members} />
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
        <div className="days rail timeline">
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
