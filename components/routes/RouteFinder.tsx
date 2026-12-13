"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CITIES, cityById } from "@/lib/catalog";
import { createTrip, errorMessage } from "@/lib/api";
import { money, moneyRange, nightsWord } from "@/lib/logic";
import { ALL_ROUTES, filterRoutes, routeById, type Length, type PlannedRoute, type Scope, type Tier } from "@/lib/routes";
import { ModeGlyph, RouteStripMini } from "@/components/explore/RouteStrip";

const FinderMap = dynamic(() => import("@/components/map/FinderMap").then((m) => m.FinderMap), {
  ssr: false,
  loading: () => <div className="finder-map-wait" role="status" aria-label="Loading the map" />,
});

const PAGE = 24;
const TIER_WORD: Record<Tier, string> = { hostel: "Hostels", mid: "Mid-range", boutique: "Boutique" };
const SCOPE_WORD: Record<Scope | "any", string> = { both: "Italy and Greece", italy: "Italy", greece: "Greece", any: "Anywhere" };
const LENGTHS: (Length | "any")[] = [7, 10, 14, "any"];

/** The photo that sells a route: its last island if it has one, otherwise its first city. */
function coverOf(route: PlannedRoute) {
  const islands = route.stops.filter((s) => cityById(s.cityId)?.country === "Greece" && s.cityId !== "athens");
  const pick = islands.length ? islands[islands.length - 1] : route.stops[0];
  return cityById(pick.cityId)!;
}

function Segmented<T extends string | number>({
  label,
  value,
  options,
  word,
  onChange,
}: {
  label: string;
  value: T;
  options: T[];
  word: (v: T) => string;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="seg">
      <legend>{label}</legend>
      <div>
        {options.map((option) => (
          <button key={String(option)} type="button" aria-pressed={value === option} onClick={() => onChange(option)}>
            {word(option)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function RouteFinder() {
  const router = useRouter();
  const [length, setLength] = useState<Length | "any">(10);
  const [scope, setScope] = useState<Scope | "any">("both");
  const [tier, setTier] = useState<Tier>("mid");
  const [include, setInclude] = useState<string[]>([]);
  const [maxPrice, setMaxPrice] = useState(6000);
  const [sort, setSort] = useState<"price" | "calm" | "islands">("price");
  const [shown, setShown] = useState(PAGE);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // A shared link opens the route it names.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("r");
    if (id && routeById(id)) setOpenId(id);
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (openId) url.searchParams.set("r", openId);
    else url.searchParams.delete("r");
    window.history.replaceState(null, "", url);
  }, [openId]);

  const results = useMemo(
    () => filterRoutes({ length, scope, tier, include, maxPrice: maxPrice >= 6000 ? undefined : maxPrice, sort }),
    [length, scope, tier, include, maxPrice, sort],
  );
  useEffect(() => setShown(PAGE), [length, scope, tier, include, maxPrice, sort]);

  const open = openId ? routeById(openId) : null;
  const hovered = hoverId ? routeById(hoverId) : null;
  const active = open || hovered || null;
  const cheapest = results[0]?.price[tier].lo;

  function toggleCity(id: string) {
    setOpenId(null);
    setInclude((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function planIt(route: PlannedRoute) {
    setBusy(true);
    setError(null);
    try {
      const trip = await createTrip(`${route.name}, June 2027`, route.spec);
      router.push(`/t/${trip.code}`);
    } catch (err) {
      setBusy(false);
      setError(errorMessage(err, "Could not start that trip."));
    }
  }

  return (
    <div className="finder">
      <header className="finder-nav">
        <Link className="land-brand" href="/">
          Andiamo
        </Link>
        <nav aria-label="Site">
          <Link href="/routes" aria-current="page">
            Routes
          </Link>
          <Link href="/#places">Places</Link>
          <Link className="btn" href="/t/nova27">
            Sample trip
          </Link>
        </nav>
      </header>

      <div className="finder-body">
        <div className="finder-map">
          <FinderMap routes={results.slice(0, 40)} active={active} framed={open} include={include} onCity={toggleCity} />
          {include.length > 0 && !open && (
            <div className="finder-must" role="status">
              Through {include.map((id) => cityById(id)?.name).join(" and ")}
              <button type="button" className="textbtn" onClick={() => setInclude([])}>
                Clear
              </button>
            </div>
          )}
        </div>

        <aside className="finder-panel" aria-label={open ? "Route details" : "Routes"}>
          {open ? (
            <RouteDetail
              route={open}
              tier={tier}
              setTier={setTier}
              busy={busy}
              error={error}
              onBack={() => setOpenId(null)}
              onPlan={() => planIt(open)}
            />
          ) : (
            <>
              <div className="finder-head">
                <h1>Find your route</h1>
                <p>
                  {ALL_ROUTES.length} ways through Italy and Greece, priced per person with flights. Tap a city on the map to keep it in.
                </p>
              </div>
              <div className="finder-filters">
                <Segmented
                  label="Length"
                  value={length}
                  options={LENGTHS}
                  word={(v) => (v === "any" ? "Any" : `${v} nights`)}
                  onChange={setLength}
                />
                <Segmented
                  label="Stays"
                  value={tier}
                  options={["hostel", "mid", "boutique"] as Tier[]}
                  word={(v) => TIER_WORD[v]}
                  onChange={setTier}
                />
                <details className="finder-more-filters">
                  <summary>
                    More filters
                    {(scope !== "both" || maxPrice < 6000 || include.length > 0) && <small>(on)</small>}
                  </summary>
                  <div>
                    <Segmented
                      label="Where"
                      value={scope}
                      options={["both", "italy", "greece", "any"] as (Scope | "any")[]}
                      word={(v) => SCOPE_WORD[v]}
                      onChange={setScope}
                    />
                    <label className="finder-budget">
                      <span>
                        Budget per person <strong>{maxPrice >= 6000 ? "Any" : `Up to ${money(maxPrice)}`}</strong>
                      </span>
                      <input
                        type="range"
                        min={1500}
                        max={6000}
                        step={100}
                        value={maxPrice}
                        onChange={(e) => setMaxPrice(Number(e.target.value))}
                      />
                    </label>
                    <div className="finder-cities" role="group" aria-label="Must include">
                      {CITIES.map((city) => (
                        <button
                          key={city.id}
                          type="button"
                          className="chip"
                          aria-pressed={include.includes(city.id)}
                          onClick={() => toggleCity(city.id)}
                        >
                          {city.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </details>
              </div>

              <div className="finder-sort">
                <p>
                  <strong>{results.length}</strong> {results.length === 1 ? "route" : "routes"}
                  {cheapest ? `, from ${money(cheapest)}` : ""}
                </p>
                <label>
                  <span className="sr-only">Sort</span>
                  <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
                    <option value="price">Lowest price</option>
                    <option value="calm">Fewest moves</option>
                    <option value="islands">Most islands</option>
                  </select>
                </label>
              </div>

              {results.length === 0 ? (
                <div className="finder-empty">
                  <p>No route fits all of that. Drop a city or raise the budget.</p>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      setInclude([]);
                      setMaxPrice(6000);
                    }}
                  >
                    Reset the filters
                  </button>
                </div>
              ) : (
                <ul className="finder-list">
                  {results.slice(0, shown).map((route) => {
                    const cover = coverOf(route);
                    return (
                      <li key={route.id}>
                        <button
                          type="button"
                          className="fcard"
                          onPointerEnter={() => setHoverId(route.id)}
                          onPointerLeave={() => setHoverId((id) => (id === route.id ? null : id))}
                          onFocus={() => setHoverId(route.id)}
                          onBlur={() => setHoverId(null)}
                          onClick={() => setOpenId(route.id)}
                        >
                          <span className="fcard-photo">
                            <Image src={cover.image} alt="" fill sizes="96px" />
                          </span>
                          <span className="fcard-body">
                            <strong>{route.name}</strong>
                            <RouteStripMini stops={route.stops} />
                            <span className="fcard-meta">
                              {nightsWord(route.nights)}, {route.stops.length} stops
                              {route.islands ? `, ${route.islands} ${route.islands === 1 ? "island" : "islands"}` : ""}
                            </span>
                          </span>
                          <span className="fcard-price">
                            <strong>{moneyRange(route.price[tier])}</strong>
                            <small>per person</small>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              {shown < results.length && (
                <button type="button" className="btn finder-more" onClick={() => setShown((n) => n + PAGE)}>
                  Show {Math.min(PAGE, results.length - shown)} more
                </button>
              )}
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

const PART_WORD = { flights: "Flights", beds: "Beds", food: "Food", getting: "Getting around" } as const;

function RouteDetail({
  route,
  tier,
  setTier,
  busy,
  error,
  onBack,
  onPlan,
}: {
  route: PlannedRoute;
  tier: Tier;
  setTier: (t: Tier) => void;
  busy: boolean;
  error: string | null;
  onBack: () => void;
  onPlan: () => void;
}) {
  const parts = route.parts[tier];
  const mids = (Object.keys(PART_WORD) as (keyof typeof PART_WORD)[]).map((key) => ({
    key,
    value: (parts[key].lo + parts[key].hi) / 2,
  }));
  const total = mids.reduce((s, p) => s + p.value, 0);
  const photos = route.stops.filter((s) => s.cityId !== "athens" || route.stops.length < 3).slice(0, 4);

  return (
    <div className="fdetail" key={route.id}>
      <button type="button" className="textbtn fdetail-back" onClick={onBack}>
        All routes
      </button>
      <div className={`fdetail-photos n${photos.length}`}>
        {photos.map((stop) => {
          const city = cityById(stop.cityId)!;
          return (
            <figure key={stop.cityId}>
              <Image src={city.image} alt={city.name} fill sizes="(max-width: 900px) 50vw, 240px" />
              <figcaption>{city.name}</figcaption>
            </figure>
          );
        })}
      </div>
      <h1>{route.name}</h1>
      <p className="fdetail-sub">
        {nightsWord(route.nights)}. Fly into {route.flyIn}, home from {route.flyOut}.
      </p>

      <div className="fdetail-price">
        <div>
          <strong>{moneyRange(route.price[tier])}</strong>
          <span>per person, with flights from the East Coast</span>
        </div>
        <Segmented
          label="Stays"
          value={tier}
          options={["hostel", "mid", "boutique"] as Tier[]}
          word={(v) => TIER_WORD[v]}
          onChange={setTier}
        />
        <div className="fdetail-bar" aria-hidden="true">
          {mids.map((p) => (
            <i key={p.key} className={p.key} style={{ flexGrow: p.value / total }} />
          ))}
        </div>
        <dl className="fdetail-parts">
          {mids.map((p) => (
            <div key={p.key} className={p.key}>
              <dt>{PART_WORD[p.key]}</dt>
              <dd>{moneyRange(parts[p.key])}</dd>
            </div>
          ))}
        </dl>
      </div>

      <ol className="fdetail-stops">
        {route.stops.map((stop, i) => {
          const city = cityById(stop.cityId)!;
          const leg = i > 0 ? route.legs[i - 1] : null;
          return (
            <li key={stop.cityId}>
              {leg && (
                <div className="fleg">
                  <span className="fleg-mode">
                    <ModeGlyph mode={leg.mode === "Flight" ? "flight" : leg.mode === "Ferry" ? "ferry" : "train"} />
                    {leg.mode}
                  </span>
                  <span>{leg.time}</span>
                  <span>{moneyRange(leg.cost)}</span>
                  <a href={leg.book.href} target="_blank" rel="noreferrer">
                    {leg.book.label}
                  </a>
                </div>
              )}
              <div className="fstop">
                <span className="fstop-photo">
                  <Image src={city.image} alt="" fill sizes="64px" />
                </span>
                <span className="fstop-text">
                  <strong>{city.name}</strong>
                  <span>{nightsWord(stop.nights)}</span>
                </span>
                <Link href={`/places/${city.id}`}>Guide</Link>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="fdetail-cta">
        <button type="button" className="btn primary" onClick={onPlan} disabled={busy}>
          {busy ? "Starting the trip…" : "Plan this trip with friends"}
        </button>
        <p>You get a link for the group. Everyone adds dates and budget, and you can change any stop.</p>
        {error && (
          <p className="err" role="alert">
            {error}
          </p>
        )}
      </div>
      <p className="fine">Estimates for June 2027 from researched ranges, not quotes. Prices move.</p>
    </div>
  );
}
