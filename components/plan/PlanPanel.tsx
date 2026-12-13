"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { TIER_LABEL, cityById, destById } from "@/lib/catalog";
import { routeBySpec } from "@/lib/routes";
import { buildDayCards } from "@/lib/days";
import { nudgeLine, tally } from "@/lib/polls";
import {
  addDays,
  adjustCost,
  budgetOverlap,
  budgetScale,
  buildIcs,
  buildPlan,
  costImpact,
  daysFromStops,
  flightHref,
  initialStops,
  midpoint,
  money,
  moneyEur,
  moneyRangeEur,
  nightsWord,
  homeDayNote,
  openJawNote,
  pretty,
  PRICE_NOTE,
  stayHref,
  type PlanStop,
} from "@/lib/logic";
import type { Bundle, Member } from "@/lib/types";
import { tripApi } from "@/lib/api";
import { DayBoard } from "@/components/plan/DayBoard";
import { useTween } from "@/components/ui/useTween";

const FinderMap = dynamic(() => import("@/components/map/FinderMap").then((m) => m.FinderMap), {
  ssr: false,
  loading: () => <div className="finder-map-wait" />,
});

const SETTLE_SHOWN = 3;

export function PlanPanel({
  bundle,
  stage,
  onStaged,
  onChange,
}: {
  bundle: Bundle;
  stage?: { title: string; kind: string } | null;
  onStaged?: () => void;
  onChange?: (bundle: Bundle) => void;
}) {
  const plan = useMemo(
    () => buildPlan(bundle.members, bundle.hearts, bundle.trip.route),
    [bundle.members, bundle.hearts, bundle.trip.route],
  );
  const winner = destById(plan.winnerId);
  const alt = plan.alternativeId ? destById(plan.alternativeId) : null;
  const baseStops = useMemo(() => initialStops(plan), [plan]);
  const [stops, setStops] = useState<PlanStop[]>(baseStops);
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<{ source: string; summary: string; stops: PlanStop[]; note?: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [lockedUrl, setLockedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [allSettle, setAllSettle] = useState(false);
  const sig = `${plan.winnerId}|${plan.routeId}|${plan.start}|${plan.weeks}`;

  useEffect(() => {
    setStops(initialStops(plan));
    setSuggestion(null);
  }, [sig, plan]);

  const stopsRef = useRef(stops);
  stopsRef.current = stops;
  useEffect(() => {
    if (!stage) return;
    const first = buildDayCards(stopsRef.current, plan.start)[0];
    if (!first) return;
    let cancel = false;
    (async () => {
      const next = await tripApi(bundle.trip.code)
        .addPlanItem({ date: first.date, slot: "morning", title: stage.title, kind: stage.kind })
        .catch(() => null);
      if (cancel || !next) return;
      onChange?.(next);
      onStaged?.();
    })();
    return () => {
      cancel = true;
    };
    // Stage is the only trigger. Stops are read from the ref so a reorder does not add the item twice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, plan.start, bundle.trip.code]);

  async function saveItem(change: Promise<Bundle>) {
    const next = await change.catch(() => null);
    if (next) onChange?.(next);
  }

  function reorderStop(from: number, to: number) {
    setStops((prev) => {
      if (to < 0 || to >= prev.length || from === to) return prev;
      const next = [...prev];
      const [row] = next.splice(from, 1);
      next.splice(to, 0, row);
      return next;
    });
  }

  const baseNights = Math.max(
    1,
    baseStops.reduce((sum, stop) => sum + stop.nights, 0),
  );
  const nights = Math.max(
    1,
    stops.reduce((sum, stop) => sum + stop.nights, 0),
  );
  const cost = plan.cost ? adjustCost(plan.cost, nights / baseNights, Math.max(1, stops.length) / Math.max(1, baseStops.length)) : null;
  const end = addDays(plan.start, nights);
  const home = `${openJawNote(stops)} Search New York and Philadelphia. New York has been the cheaper sample.`;
  const days = daysFromStops(stops, plan.start, bundle.hearts, bundle.members, `${home} Search JFK, EWR, and PHL.`);

  function move(index: number, dir: -1 | 1) {
    setStops((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      const [row] = next.splice(index, 1);
      next.splice(target, 0, row);
      return next;
    });
  }

  function dropOn(key: string) {
    if (!dragKey || dragKey === key) return;
    setStops((prev) => {
      const next = [...prev];
      const from = next.findIndex((stop) => stop.key === dragKey);
      const to = next.findIndex((stop) => stop.key === key);
      if (from < 0 || to < 0) return prev;
      const [row] = next.splice(from, 1);
      next.splice(to, 0, row);
      return next;
    });
    setDragKey(null);
  }

  function setNights(key: string, nightsNext: number) {
    setStops((prev) => prev.map((stop) => (stop.key === key ? { ...stop, nights: Math.max(1, Math.min(6, nightsNext)) } : stop)));
  }

  async function ask() {
    setLoading(true);
    const json = await tripApi(bundle.trip.code)
      .suggestPlan(stops)
      .catch(() => null);
    setLoading(false);
    if (json?.stops) setSuggestion({ source: json.source, summary: json.summary, stops: json.stops, note: json.note });
  }

  function lockPlan() {
    const q = stops.map((stop) => `${stop.cityId || stop.key}:${stop.nights}`).join(",");
    const url = `${window.location.origin}/t/${bundle.trip.code}/itinerary?stops=${encodeURIComponent(q)}`;
    setLockedUrl(url);
    setCopied(false);
    navigator.clipboard?.writeText(url).then(
      () => setCopied(true),
      () => setCopied(false),
    );
  }

  function downloadIcs() {
    const ics = buildIcs(bundle.trip.name, days);
    const blob = new Blob([ics], { type: "text/calendar" });
    const href = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = href;
    link.download = `${bundle.trip.code}.ics`;
    link.click();
    URL.revokeObjectURL(href);
  }

  const shownMid = useTween(cost ? midpoint(cost.total) : 0);
  if (!winner || !plan.cost || !cost) {
    return (
      <div className="card">
        <h2>The plan waits on the survey</h2>
        <p>Once someone saves answers, this page picks a trip, a day-by-day, and a cost range.</p>
      </div>
    );
  }

  const suggestedCost = suggestion
    ? adjustCost(
        plan.cost,
        Math.max(
          1,
          suggestion.stops.reduce((sum, stop) => sum + stop.nights, 0),
        ) / baseNights,
        Math.max(1, suggestion.stops.length) / Math.max(1, baseStops.length),
      )
    : null;
  const diff = suggestion ? planDiff(stops, suggestion.stops) : [];

  const spec = stops.every((stop) => stop.cityId) ? stops.map((stop) => `${stop.cityId}:${stop.nights}`).join(",") : "";
  const mapRoute = spec ? routeBySpec(spec) : null;
  const ceiling = plan.budget?.ok ? plan.budget.ceiling : null;
  const mid = midpoint(cost.total);
  const gap = ceiling != null ? Math.round((mid - ceiling) / 50) * 50 : null;
  const parts: [string, string, { lo: number; hi: number }][] = [
    ["flights", "Flights", cost.flights],
    ["beds", "Beds", cost.lodging],
    ["food", "Food", cost.food],
    ["getting", "Getting around", cost.transport],
  ];
  const partTotal = parts.reduce((sum, [, , r]) => sum + midpoint(r), 0) || 1;
  const pollLines = bundle.polls
    .map((poll) => {
      const result = tally(poll, bundle.votes);
      if (!result.leader && !result.tied) return null;
      return `${poll.question} ${result.leader ? `${result.leader.label} is ahead.` : "The vote is tied."} ${nudgeLine(poll, bundle.votes, bundle.members)}`;
    })
    .filter(Boolean) as string[];
  const settle = [...plan.conflicts, ...pollLines];
  const shownSettle = allSettle ? settle : settle.slice(0, SETTLE_SHOWN);

  return (
    <div className="stack">
      <section className="card plan-top no-print">
        <div className="plan-map">
          {mapRoute ? (
            <FinderMap quiet routeOnly routes={[]} active={mapRoute} framed={mapRoute} include={[]} onCity={() => undefined} />
          ) : (
            <Image src={winner.image} alt={winner.name} fill sizes="(max-width: 860px) 100vw, 600px" />
          )}
        </div>
        <div className="plan-sum">
          <h2>{stops.map((stop) => stop.name).join(", ")}</h2>
          <p className="plan-when">
            {nightsWord(nights)}, {pretty(plan.start)} to {pretty(end)}, {TIER_LABEL[plan.lodging].toLowerCase()} stays
          </p>
          <div className="plan-price" aria-live="polite">
            <strong>{moneyEur(shownMid)}</strong>
            <span>per person, roughly. Range {moneyRangeEur(cost.total)}.</span>
          </div>
          {gap != null && (
            <p className={gap > 0 ? "status-chip warn plan-gap" : "status-chip ok plan-gap"}>
              {gap > 0
                ? `About ${money(gap)} a person over the group's limit of ${money(ceiling!)}`
                : `Inside the group's limit of ${money(ceiling!)}`}
            </p>
          )}
          <BudgetMeter planLo={cost.total.lo} planHi={cost.total.hi} members={bundle.members} />
          <div className="plan-parts">
            <div className="fdetail-bar" aria-hidden="true">
              {parts.map(([key, , r]) => (
                <i key={key} className={key} style={{ flexGrow: midpoint(r) / partTotal }} />
              ))}
            </div>
            <dl className="fdetail-parts">
              {parts.map(([key, label, r]) => (
                <div key={key} className={key}>
                  <dt>{label}</dt>
                  <dd>{moneyRangeEur(r).replace(/ \(.*\)$/, "")}</dd>
                </div>
              ))}
            </dl>
          </div>
          <p className="plan-note">{PRICE_NOTE}</p>
          <div className="plan-actions">
            <button className="btn primary" type="button" onClick={lockPlan}>
              Lock and share the plan
            </button>
            <button className="btn" type="button" onClick={downloadIcs}>
              Add to calendar
            </button>
            <button className="btn" type="button" onClick={() => window.print()}>
              Print
            </button>
          </div>
          {lockedUrl && (
            <p className="plan-locked" role="status">
              Locked. {copied ? "The read-only link is copied." : "The read-only link:"}{" "}
              <a href={lockedUrl}>{lockedUrl.replace(/^https?:\/\/[^/]+/, "")}</a>
            </p>
          )}
        </div>
      </section>
      {(settle.length > 0 || alt) && (
        <section className="card no-print">
          <h2>Still to settle</h2>
          <ol className="settle-list">
            {shownSettle.map((line) => (
              <li key={line}>{line}</li>
            ))}
            {alt && (allSettle || settle.length <= SETTLE_SHOWN) && (
              <li className="settle-alt">
                If nobody stretches, {alt.name} fits everyone. {plan.alternativeWhy}
              </li>
            )}
          </ol>
          {settle.length > SETTLE_SHOWN && (
            <button type="button" className="textbtn" onClick={() => setAllSettle((v) => !v)}>
              {allSettle ? "Show less" : `Show ${settle.length - SETTLE_SHOWN + (alt ? 1 : 0)} more`}
            </button>
          )}
        </section>
      )}
      <section className="card no-print">
        <div className="split board-head">
          <div>
            <h2>Stops</h2>
            <p className="muted">Drag to reorder. Nights change the price above.</p>
          </div>
          <button className="btn" type="button" onClick={ask} disabled={loading}>
            {loading ? "Looking…" : "Suggest a change"}
          </button>
        </div>
        <div className="stop-list" role="list">
          {stops.map((stop, index) => (
            <div
              key={stop.key}
              className="stop"
              role="listitem"
              draggable
              onDragStart={() => setDragKey(stop.key)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => dropOn(stop.key)}
            >
              <button type="button" className="grip" aria-label={`Drag ${stop.name}`} tabIndex={-1}>
                <GripIcon />
              </button>
              <div className="stop-info">
                {stop.cityId && cityById(stop.cityId)?.image && (
                  <span className={cityById(stop.cityId)?.country === "Greece" ? "day-thumb greece" : "day-thumb italy"}>
                    <Image src={cityById(stop.cityId)!.image} alt="" width={112} height={112} />
                  </span>
                )}
                <div>
                  <strong>{stop.name}</strong>
                  <div className="muted">{stop.detail}</div>
                  {stop.cityId && cityById(stop.cityId) && (
                    <a className="stop-guide" href={`/places/${stop.cityId}`} target="_blank" rel="noopener">
                      Read the {stop.name} guide
                    </a>
                  )}
                </div>
              </div>
              <div className="stepper">
                <button
                  type="button"
                  aria-label={`Fewer nights in ${stop.name}`}
                  disabled={stop.nights <= 1}
                  onClick={() => setNights(stop.key, stop.nights - 1)}
                >
                  −
                </button>
                <span>{nightsWord(stop.nights)}</span>
                <button
                  type="button"
                  aria-label={`More nights in ${stop.name}`}
                  disabled={stop.nights >= 6}
                  onClick={() => setNights(stop.key, stop.nights + 1)}
                >
                  +
                </button>
              </div>
              <div className="stop-move">
                <button type="button" aria-label={`Move ${stop.name} up`} disabled={index === 0} onClick={() => move(index, -1)}>
                  <ArrowIcon dir="up" />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${stop.name} down`}
                  disabled={index === stops.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowIcon dir="down" />
                </button>
              </div>
            </div>
          ))}
        </div>
        {suggestion && (
          <div className="diff">
            <p className="kicker">{suggestion.source === "grok" ? "From Grok" : "Built-in suggestion"}</p>
            <p>{suggestion.summary}</p>
            {suggestion.note && !/api key/i.test(suggestion.note) && <p className="muted">{suggestion.note}</p>}
            {diff.map((line) => (
              <div className="diff-line" key={line.label + line.from + line.to}>
                <strong>{line.label}</strong>
                <s>{line.from}</s>
                <b>{line.to}</b>
              </div>
            ))}
            {suggestedCost && <p className="impact">{costImpact(midpoint(cost.total), midpoint(suggestedCost.total))}</p>}
            <div className="links">
              <button
                className="btn primary"
                type="button"
                onClick={() => {
                  setStops(suggestion.stops);
                  setSuggestion(null);
                }}
              >
                Accept
              </button>
              <button className="btn" type="button" onClick={() => setSuggestion(null)}>
                Keep current
              </button>
            </div>
          </div>
        )}
      </section>
      <section className="card">
        <div className="print-head">
          <h2>{bundle.trip.name}</h2>
          <p>
            {winner.name}, {pretty(plan.start)} to {pretty(end)}
          </p>
        </div>
        <h2 className="no-print">Day by day</h2>
        <DayBoard
          stops={stops}
          start={plan.start}
          homeNote={homeDayNote(stops)}
          items={bundle.planItems}
          reservations={bundle.reservations}
          onMoveStop={reorderStop}
          onMoveItem={(id, date, slot) => saveItem(tripApi(bundle.trip.code).movePlanItem(id, date, slot))}
          onRemoveItem={(id) => saveItem(tripApi(bundle.trip.code).removePlanItem(id))}
        />
        <div className="links no-print" style={{ marginTop: 12 }}>
          <a href={flightHref("JFK", winner.place || winner.stayCity, plan.start, end)} target="_blank" rel="noreferrer">
            Flights from JFK
          </a>
          <a href={flightHref("PHL", winner.place || winner.stayCity, plan.start, end)} target="_blank" rel="noreferrer">
            Flights from PHL
          </a>
          <a href={stayHref("booking", winner.stayCity, plan.start, end)} target="_blank" rel="noreferrer">
            Lodging
          </a>
        </div>
      </section>
    </div>
  );
}

function BudgetMeter({ planLo, planHi, members }: { planLo: number; planHi: number; members: Member[] }) {
  const budget = budgetOverlap(members);
  if (!budget?.ok) return <p className="muted">The surveys don’t share a budget yet, so this estimate has no band to sit in.</p>;
  const scale = budgetScale(members);
  const low = Math.min(scale.low, Math.floor(planLo / 500) * 500);
  const high = Math.max(scale.high, Math.ceil(planHi / 500) * 500);
  const at = (value: number) => `${((value - low) / (high - low)) * 100}%`;
  const mid = (planLo + planHi) / 2;
  return (
    <figure className="fit-meter">
      <div className="fit-track">
        <i className="fit-band" style={{ left: at(budget.floor), width: `calc(${at(budget.ceiling)} - ${at(budget.floor)})` }} />
        <i className="fit-plan" style={{ left: at(planLo), width: `calc(${at(planHi)} - ${at(planLo)})` }} />
        <i className="fit-mid" style={{ left: at(mid) }} />
      </div>
      <div className="fit-axis" aria-hidden="true">
        <span style={{ left: at(budget.ceiling) }}>Limit {money(budget.ceiling)}</span>
        <span style={{ left: at(mid) }}>This plan {money(mid)}</span>
      </div>
    </figure>
  );
}

function planDiff(current: PlanStop[], next: PlanStop[]) {
  const lines: { label: string; from: string; to: string }[] = [];
  const orderNow = current.map((stop) => stop.name).join(" → ");
  const orderNext = next.map((stop) => stop.name).join(" → ");
  if (orderNow !== orderNext) lines.push({ label: "Order", from: orderNow, to: orderNext });
  next.forEach((stop) => {
    const prev = current.find((row) => row.key === stop.key);
    if (!prev || prev.nights === stop.nights) return;
    const from = nightsWord(prev.nights);
    const to = nightsWord(stop.nights);
    if (from !== to) lines.push({ label: stop.name, from, to });
  });
  return lines.filter((line) => line.from !== line.to);
}

function GripIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <circle cx="9" cy="7" r="1.4" fill="currentColor" />
      <circle cx="15" cy="7" r="1.4" fill="currentColor" />
      <circle cx="9" cy="12" r="1.4" fill="currentColor" />
      <circle cx="15" cy="12" r="1.4" fill="currentColor" />
      <circle cx="9" cy="17" r="1.4" fill="currentColor" />
      <circle cx="15" cy="17" r="1.4" fill="currentColor" />
    </svg>
  );
}

function ArrowIcon({ dir }: { dir: "up" | "down" }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d={dir === "up" ? "M6 14l6-6 6 6" : "M6 10l6 6 6-6"} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
