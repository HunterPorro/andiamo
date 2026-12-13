"use client";

import { useMemo, useState } from "react";
import { DEST_SHOTS } from "@/lib/places";
import { DESTINATIONS, TIER_LABEL, LODGING_TIERS } from "@/lib/catalog";
import {
  addDays,
  budgetOverlap,
  flightHref,
  heartNames,
  midpoint,
  money,
  moneyEur,
  moneyRangeEur,
  quote,
  skyHref,
  stayHref,
  stopoverNote,
  vibeCounts,
} from "@/lib/logic";
import type { Bundle, HeartType, Member, Stopover } from "@/lib/types";
import { COST_COLORS } from "@/lib/palette";
import { WorldMap } from "@/components/map/LazyMaps";
import { CostLead } from "@/components/ui/CostLead";
import { HeartButton } from "@/components/ui/HeartButton";
import { PriceLadder } from "@/components/explore/PriceLadder";
import { Photo } from "@/components/ui/Photo";
import { Select } from "@/components/ui/Select";
import { Segmented } from "@/components/ui/Segmented";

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
  const lodging = LODGING_TIERS[tierIndex];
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
    ["Flights", current.cost.flights, COST_COLORS.flights],
    ["Lodging", current.cost.lodging, COST_COLORS.lodging],
    ["Food", current.cost.food, COST_COLORS.food],
    ["Getting around", current.cost.transport, COST_COLORS.transport],
  ] as const;
  const extra = current.cost.stopover;
  const mids = parts.map((p) => (p[1].lo + p[1].hi) / 2);
  const extraMid = extra ? (extra.lo + extra.hi) / 2 : 0;
  const sum = mids.reduce((a, b) => a + b, 0) + extraMid || 1;

  return (
    <div>
      <div className="controls">
        <Segmented
          label="Trip length"
          value={weeks}
          options={[1, 2] as const}
          word={(w) => (w === 1 ? "1 week" : "2 weeks")}
          onChange={setWeeks}
        />
        <label className="field">
          Lodging: {TIER_LABEL[lodging]}
          <input className="slider" type="range" min={0} max={4} value={tierIndex} onChange={(e) => setTierIndex(Number(e.target.value))} />
        </label>
        <label className="field">
          Stopover add-on
          <Select
            ariaLabel="Stopover add-on"
            value={stop}
            onChange={setStop}
            options={[
              { value: "none", label: "None" },
              { value: "iceland", label: "Icelandair", hint: "3 nights swapped in" },
              { value: "tap", label: "TAP Lisbon / Porto" },
              { value: "turkish", label: "Turkish", hint: "One free Istanbul night" },
              { value: "copa", label: "Copa Panama" },
            ]}
          />
        </label>
      </div>
      <p className="muted">
        Estimates for early June 2027, per person, about four friends sharing lodging, from Philadelphia or New York. Mid-range is the
        researched total. The other lodging steps scale lodging and food from that baseline. Flights and getting around stay put. Not
        quotes. Sightseeing tickets, bags, insurance, and nightlife are mostly extra.
      </p>
      <div className="compare-top">
        <div className="mapwrap short">
          <WorldMap
            selected={selected}
            onSelect={setSelected}
            labels={Object.fromEntries(rows.map((row) => [row.d.id, `${row.d.name}, ${moneyEur(midpoint(row.cost.total))} per person`]))}
          />
        </div>
        <PriceLadder
          rows={rows.map((row) => ({ id: row.d.id, name: row.d.name, cost: row.cost }))}
          floor={budget?.ok ? budget.floor : null}
          ceiling={budget?.ok ? budget.ceiling : null}
          selected={current.d.id}
          onSelect={setSelected}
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
              <p className="price-line">{moneyEur(midpoint(row.cost.total))} per person</p>
              {Number.isFinite(ceiling) && (
                <p className={midpoint(row.cost.total) <= ceiling ? "fit-tag fits" : "fit-tag over"}>
                  {midpoint(row.cost.total) <= ceiling
                    ? "Inside the group’s limit"
                    : `${money(midpoint(row.cost.total) - ceiling)} over the limit`}
                </p>
              )}
            </button>
          );
        })}
      </div>
      <div className="compare">
        <article className="card">
          <Photo
            src={DEST_SHOTS[current.d.id]?.src || current.d.image}
            alt={DEST_SHOTS[current.d.id]?.alt || current.d.name}
            label={current.d.badge}
          />
          <div className="kicker">
            Per person for {weeks === 1 ? "one week" : "two weeks"} at {TIER_LABEL[lodging].toLowerCase()} comfort
          </div>
          <h2>{current.d.name}</h2>
          <CostLead cost={current.cost} ceiling={Number.isFinite(ceiling) ? ceiling : null} />
          <p>{current.d.blurb}</p>
          <div className="mix" aria-hidden>
            {parts.map((p, i) => (
              <i key={p[0]} style={{ width: `${(mids[i] / sum) * 100}%`, background: p[2] }} />
            ))}
            {extra && <i style={{ width: `${(extraMid / sum) * 100}%`, background: COST_COLORS.extra }} />}
          </div>
          <div className="legend">
            <span>
              <b style={{ background: COST_COLORS.flights }} />
              Flights
            </span>
            <span>
              <b style={{ background: COST_COLORS.lodging }} />
              Lodging
            </span>
            <span>
              <b style={{ background: COST_COLORS.food }} />
              Food
            </span>
            <span>
              <b style={{ background: COST_COLORS.transport }} />
              Getting around
            </span>
          </div>
          {parts.map((p) => (
            <div className="split" key={p[0]}>
              <span>{p[0]}</span>
              <span>{moneyRangeEur(p[1])} per person</span>
            </div>
          ))}
          {extra && (
            <div className="split">
              <span>Stopover</span>
              <span>{moneyRangeEur(extra)} per person</span>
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
        Sources include KAYAK fare pages, Icelandair and TAP stopover terms, Turkish Airlines’ stopover hotel, Copa’s Panama stopover,
        Discover Puerto Rico, JapanPrep, and Travel Dojo. Fare snapshots are from December 2026 for travel in June 2027. Photos are Unsplash
        or Wikimedia Commons. Credits sit on the pictures.
      </p>
    </div>
  );
}
