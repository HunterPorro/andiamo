"use client";

import { useState } from "react";
import { TIER_LABEL, cityById, legBetween, routeById, ROUTES, LODGING_TIERS } from "@/lib/catalog";
import { addDays, budgetOverlap, flightHref, heartNames, moneyRangeEur, nightsWord, overlapInfo, quote } from "@/lib/logic";
import type { Bundle, HeartType, Lodging, Member } from "@/lib/types";
import { COST_COLORS, routeColor } from "@/lib/palette";
import { CityDetail } from "@/components/explore/CityDetail";
import { ModeGlyph, RouteStrip, legMode } from "@/components/explore/RouteStrip";
import { RoutesMap } from "@/components/map/LazyMaps";
import { CostLead } from "@/components/ui/CostLead";
import { HeartButton } from "@/components/ui/HeartButton";

export function RoutePanel({ bundle, me, onHeart }: { bundle: Bundle; me: Member | null; onHeart: (type: HeartType, id: string) => void }) {
  const [routeId, setRouteId] = useState("week-value");
  const [focus, setFocus] = useState("rome");
  const [tierIndex, setTierIndex] = useState(2);
  const route = routeById(routeId)!;
  const overlap = overlapInfo(bundle.members);
  const budget = budgetOverlap(bundle.members);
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
      <div className="mapkey" role="group" aria-label="Sample routes">
        {ROUTES.map((r) => (
          <button
            key={r.id}
            type="button"
            aria-pressed={r.id === routeId}
            className={r.id === routeId ? "on" : ""}
            onClick={() => setRouteId(r.id)}
          >
            <i style={{ background: routeColor(r.id) }} />
            {r.name.split(":")[0]}
          </button>
        ))}
      </div>
      <div className="mapwrap">
        <RoutesMap activeId={routeId} onSelect={setRouteId} />
      </div>
      <section className="card">
        <p className="kicker">
          {route.stops.length} stops over {nightsWord(route.stops.reduce((n, s) => n + s.nights, 0))}
        </p>
        <h2>{route.name}</h2>
        <RouteStrip key={route.id} stops={route.stops} focusId={focusId} onFocus={setFocus} />
        <p>{route.summary}</p>
        <p>{route.openJaw}</p>
        <label className="field">
          Comfort: {TIER_LABEL[LODGING_TIERS[tierIndex]]}
          <input className="slider" type="range" min={0} max={4} value={tierIndex} onChange={(e) => setTierIndex(Number(e.target.value))} />
        </label>
        <RouteCost weeks={route.weeks} lodging={LODGING_TIERS[tierIndex]} ceiling={budget?.ok ? budget.ceiling : null} />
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
      <section className="card">
        <p className="kicker">The legs</p>
        <h2>Moving between cities</h2>
        <ol className="legs-rail">
          {stays.map((stay, index) => {
            if (index === 0) return null;
            const leg = legBetween(route.stops[index - 1].cityId, stay.cityId);
            const from = cityById(route.stops[index - 1].cityId)!;
            const to = cityById(stay.cityId)!;
            if (!leg) return null;
            const mode = legMode(leg.mode);
            return (
              <li className={`leg-row ${mode}`} key={from.id + to.id}>
                <i className="leg-mark" aria-hidden>
                  <ModeGlyph mode={mode} />
                </i>
                <div>
                  <p className="leg-head">
                    <strong>
                      {from.name} to {to.name}
                    </strong>
                    <span>
                      {leg.mode}, about {leg.cost}
                    </span>
                  </p>
                  <p className="leg-time">{leg.time}</p>
                  <p className="muted">
                    {leg.tip}{" "}
                    <a href={leg.href} target="_blank" rel="noreferrer">
                      {leg.link}
                    </a>
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
      <div className="strip">
        {stays.map((stay) => {
          const city = cityById(stay.cityId)!;
          return (
            <button key={stay.cityId} type="button" className={stay.cityId === focusId ? "on" : ""} onClick={() => setFocus(stay.cityId)}>
              <img src={city.image} alt={city.name} width={296} height={168} loading="lazy" decoding="async" />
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
        <p className="muted">
          {cityById("milos")?.blurb} {cityById("mykonos")?.blurb}
        </p>
      </section>
    </div>
  );
}

function RouteCost({ weeks, lodging, ceiling }: { weeks: 1 | 2; lodging: Lodging; ceiling: number | null }) {
  const cost = quote("italy-greece", weeks, lodging, "none");
  const tickets = weeks === 1 ? { lo: 70, hi: 180 } : { lo: 120, hi: 280 };
  const parts: [string, { lo: number; hi: number }, string][] = [
    ["Flights", cost.flights, COST_COLORS.flights],
    ["Lodging", cost.lodging, COST_COLORS.lodging],
    ["Food", cost.food, COST_COLORS.food],
    ["Getting around", cost.transport, COST_COLORS.transport],
    ["Tickets", tickets, COST_COLORS.tickets],
  ];
  const mids = parts.map((p) => (p[1].lo + p[1].hi) / 2);
  const sum = mids.reduce((a, b) => a + b, 0) || 1;
  return (
    <div>
      <CostLead cost={cost} ceiling={ceiling} />
      <p className="muted">
        {cost.official ? "Same researched Italy and Greece total used on the plan." : "Lodging and food scaled off that researched total."}{" "}
        Tickets sit on top, about {moneyRangeEur(tickets)}.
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
            {p[0]} {moneyRangeEur(p[1])}
          </span>
        ))}
      </div>
    </div>
  );
}
