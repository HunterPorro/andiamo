"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { GUIDE, type Spot } from "@/lib/guide";
import { PLACES, type Shot } from "@/lib/places";
import type { City, Leg } from "@/lib/catalog";
import { pretty } from "@/lib/logic";
import { outPath } from "@/lib/links";
import { gemsNear } from "@/lib/recs";
import type { Heart, Member } from "@/lib/types";
import { useDialog } from "@/components/ui/useDialog";

const CityMap = dynamic(() => import("@/components/map/RouteMap").then((m) => m.CityMap), {
  ssr: false,
  loading: () => (
    <div className="map-fallback skel" role="status">
      Loading the map…
    </div>
  ),
});

const JUNE: Record<string, string> = {
  rome: "75–84°F, dry",
  florence: "73–86°F, hot by noon",
  cinque: "70–80°F, swim weather",
  amalfi: "74–84°F, bright harbors",
  athens: "77–90°F, hot afternoons",
  santorini: "73–82°F, dry and windy",
  naxos: "73–82°F, the meltemi wind",
  paros: "73–82°F, windy",
  milos: "72–81°F, boats depend on the wind",
  mykonos: "73–82°F, already peak season",
};

function ShotImg({ shot, eager }: { shot: Shot; eager?: boolean }) {
  const [on, setOn] = useState(false);
  return (
    <figure className={on ? "shot loaded" : "shot skel"}>
      <img src={shot.src} alt={shot.alt} loading={eager ? "eager" : "lazy"} decoding="async" onLoad={() => setOn(true)} />
      <figcaption>
        <span className="credit-btn" role="img" aria-label={`Photo credit: ${shot.credit}`} title={shot.credit}>
          i
        </span>
      </figcaption>
    </figure>
  );
}

export function CityDetail({
  city,
  nights,
  checkin,
  checkout,
  arrive,
  members,
  hearts,
  me,
  onHeart,
}: {
  city: City;
  nights: number;
  checkin: string;
  checkout: string;
  arrive: Leg | null;
  members: Member[];
  hearts: Heart[];
  me: Member | null;
  onHeart: (type: "city" | "activity", id: string) => void;
}) {
  const place = PLACES[city.id];
  const guide = GUIDE[city.id];
  const [light, setLight] = useState<number | null>(null);
  const [poi, setPoi] = useState<string | undefined>();
  const [pop, setPop] = useState(false);
  if (!place || !guide) return null;

  const names = (id: string) =>
    members
      .filter((m) => hearts.some((h) => h.memberId === m.id && h.targetType === "activity" && h.targetId === id))
      .map((m) => m.name.split(" ")[0]);
  const mine = (id: string) => !!me && hearts.some((h) => h.memberId === me.id && h.targetType === "activity" && h.targetId === id);
  const cityNames = members
    .filter((m) => hearts.some((h) => h.memberId === m.id && h.targetType === "city" && h.targetId === city.id))
    .map((m) => m.name.split(" ")[0]);
  const cityMine = !!me && hearts.some((h) => h.memberId === me.id && h.targetType === "city" && h.targetId === city.id);
  const pois = [...guide.spots, ...guide.food].map((s) => ({ id: s.id || s.name, name: s.name, lat: s.lat, lng: s.lng }));

  function heartCity() {
    setPop(true);
    window.setTimeout(() => setPop(false), 420);
    onHeart("city", city.id);
  }

  return (
    <article className="place" id={`city-${city.id}`}>
      <div className="gallery">
        {place.gallery.slice(0, 3).map((shot, i) => (
          <button key={shot.src + i} type="button" className="shotbtn" onClick={() => setLight(i)}>
            <ShotImg shot={shot} eager={i === 0} />
          </button>
        ))}
      </div>
      {light !== null && <Lightbox shots={place.gallery} index={light} onClose={() => setLight(null)} onIndex={setLight} />}

      <header className="place-head">
        <p className="kicker">
          {city.country}, {nights} {nights === 1 ? "night" : "nights"}, {pretty(checkin)} to {pretty(checkout)}
        </p>
        <h2>{city.name}</h2>
        {JUNE[city.id] && <p className="wx">Early June: {JUNE[city.id]}</p>}
        <p className="lede">{place.why}</p>
        <button className={cityMine ? `heart on${pop ? " pop" : ""}` : `heart${pop ? " pop" : ""}`} type="button" onClick={heartCity}>
          {cityMine ? "♥" : "♡"} {cityNames.length || ""} {cityNames.join(", ")}
        </button>
      </header>

      <nav className="subnav" aria-label={`${city.name} sections`}>
        <a href="#facts">Facts</a>
        <a href="#map">Map</a>
        <a href="#stay">Stay</a>
        <a href="#do">Do</a>
        <a href="#eat">Eat</a>
        <a href="#days">Days</a>
      </nav>

      <section id="facts" className="facts">
        <div>
          <span>Best for</span>
          <b>{place.bestFor}</b>
        </div>
        <div>
          <span>Stay</span>
          <b>{guide.days}</b>
        </div>
        <div>
          <span>A day, mid-range</span>
          <b className="price-line">{guide.daily.mid}</b>
        </div>
        <div>
          <span>Getting there</span>
          <b>{guide.arrive}</b>
        </div>
        <div>
          <span>Getting out</span>
          <b>{arrive ? `${arrive.mode}. ${arrive.time}. About ${arrive.cost}.` : guide.leave}</b>
        </div>
        <div>
          <span>Early June</span>
          <b>{place.june}</b>
        </div>
      </section>
      <p className="eur-hint">
        Prices researched Dec 2026. They change. You pay euros on the ground. The big totals also show the euro amount, at about $1.08.
      </p>

      <section id="map">
        <h3 className="section-label">On the map</h3>
        <div className="mapwrap city">
          <CityMap
            key={city.id}
            lat={city.lat}
            lng={city.lng}
            name={city.name}
            pois={pois}
            activeId={poi}
            onPick={(id) => {
              setPoi(id);
              document.getElementById(`spot-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
            }}
          />
        </div>
      </section>

      <section id="stay">
        <h3 className="section-label">Where to sleep</h3>
        <div className="stays">
          {guide.neighborhoods.map((n) => (
            <div key={n.name}>
              <p className="kicker">{n.tier}</p>
              <h3>{n.name}</h3>
              <p className="price-line">{n.price} / person</p>
              <p>{n.tip}</p>
            </div>
          ))}
        </div>
        <div className="links">
          <a href={outPath({ provider: "booking", city: city.name, checkin, checkout, adults: "4" })} target="_blank" rel="noreferrer">
            Booking.com
          </a>
          <a href={outPath({ provider: "airbnb", city: city.name, checkin, checkout, adults: "4" })} target="_blank" rel="noreferrer">
            Airbnb
          </a>
          <a href={outPath({ provider: "hostel", city: city.name, checkin, checkout, adults: "1" })} target="_blank" rel="noreferrer">
            Hostelworld
          </a>
        </div>
      </section>

      <section>
        <h3 className="section-label">Worth a side trip</h3>
        <div className="gem-row">
          {gemsNear(city.id).map((gem) => (
            <article className="gem" key={gem.id}>
              <figure className={`rec-photo ${gem.country === "Greece" ? "greece" : "italy"}`}>
                <span className="rec-postcard" aria-hidden>
                  {gem.name}
                </span>
                {gem.image && <img src={gem.image} alt={gem.alt} loading="lazy" decoding="async" />}
                <figcaption>{gem.bestFor}</figcaption>
              </figure>
              <div>
                <h3>{gem.name}</h3>
                <p>{gem.blurb}</p>
                <p className="fine">{gem.hours}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="do">
        <h3 className="section-label">Top things</h3>
        <div className="things">
          {guide.spots.map((spot) => (
            <SpotCard
              key={spot.name}
              spot={spot}
              mine={!!spot.id && mine(spot.id)}
              count={spot.id ? names(spot.id).length : 0}
              onEnter={() => setPoi(spot.id || spot.name)}
              onLeave={() => setPoi(undefined)}
              onHeart={spot.id ? () => onHeart("activity", spot.id!) : undefined}
            />
          ))}
        </div>
      </section>

      <section id="eat">
        <h3 className="section-label">Food and drink</h3>
        <div className="things">
          {guide.food.map((spot) => (
            <SpotCard
              key={spot.name}
              spot={spot}
              mine={!!spot.id && mine(spot.id)}
              count={spot.id ? names(spot.id).length : 0}
              onEnter={() => setPoi(spot.id || spot.name)}
              onLeave={() => setPoi(undefined)}
              onHeart={spot.id ? () => onHeart("activity", spot.id!) : undefined}
            />
          ))}
        </div>
      </section>

      <section id="days" className="card">
        <h2>If you have {guide.days.toLowerCase()}</h2>
        <div className="days rail">
          {guide.plan.map((d) => (
            <div className="daycard" key={d.title}>
              <strong>{d.title}</strong>
              <div>{d.detail}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Before you go</h2>
        <ul className="tips">
          {guide.tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
    </article>
  );
}

function SpotCard({
  spot,
  mine,
  count,
  onEnter,
  onLeave,
  onHeart,
}: {
  spot: Spot;
  mine: boolean;
  count: number;
  onEnter: () => void;
  onLeave: () => void;
  onHeart?: () => void;
}) {
  const [pop, setPop] = useState(false);
  const [on, setOn] = useState(false);
  return (
    <article
      id={`spot-${spot.id || spot.name}`}
      className="thing"
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      onFocus={onEnter}
      onBlur={onLeave}
    >
      <figure className={on ? "shot loaded" : "shot skel"}>
        <img src={spot.img} alt={spot.alt} loading="lazy" decoding="async" onLoad={() => setOn(true)} />
      </figure>
      <div className="spot-meta">
        <span className="badge">{spot.rating}</span>
        <span>{spot.duration}</span>
        <span className="price-line">{spot.price}</span>
      </div>
      <p className="kicker">{spot.kind}</p>
      <h3>{spot.name}</h3>
      <p>{spot.note}</p>
      <div className="links">
        <a href={spot.href} target="_blank" rel="noreferrer">
          {spot.link}
        </a>
        {onHeart && (
          <button
            className={mine ? `heart on${pop ? " pop" : ""}` : `heart${pop ? " pop" : ""}`}
            type="button"
            onClick={() => {
              setPop(true);
              window.setTimeout(() => setPop(false), 420);
              onHeart();
            }}
          >
            {mine ? "♥" : "♡"} {count}
          </button>
        )}
      </div>
    </article>
  );
}

function Lightbox({ shots, index, onClose, onIndex }: { shots: Shot[]; index: number; onClose: () => void; onIndex: (n: number) => void }) {
  const dialog = useDialog<HTMLDivElement>(onClose);
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowRight") onIndex((index + 1) % shots.length);
      if (e.key === "ArrowLeft") onIndex((index - 1 + shots.length) % shots.length);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, onIndex, shots.length]);

  const shot = shots[index];
  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={shot.alt} onClick={onClose} ref={dialog} tabIndex={-1}>
      <button type="button" className="btn lightbox-x" onClick={onClose}>
        Close
      </button>
      <button
        type="button"
        className="btn"
        onClick={(e) => {
          e.stopPropagation();
          onIndex((index - 1 + shots.length) % shots.length);
        }}
      >
        Previous
      </button>
      <img src={shot.src} alt={shot.alt} onClick={(e) => e.stopPropagation()} />
      <button
        type="button"
        className="btn"
        onClick={(e) => {
          e.stopPropagation();
          onIndex((index + 1) % shots.length);
        }}
      >
        Next
      </button>
      <p>{shot.credit}</p>
    </div>
  );
}
