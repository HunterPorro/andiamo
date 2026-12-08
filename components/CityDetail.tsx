"use client";

import dynamic from "next/dynamic";
import { PLACES, type Shot } from "@/lib/places";
import type { City, Leg } from "@/lib/catalog";
import { pretty, stayHref } from "@/lib/logic";
import type { Heart, Member } from "@/lib/types";

const CityMap = dynamic(() => import("./RouteMap").then((m) => m.CityMap), {
  ssr: false,
  loading: () => <div className="map-fallback">Loading the map…</div>,
});

function Frame({ shot, eager }: { shot: Shot; eager?: boolean }) {
  return (
    <figure className="shot">
      <img src={shot.src} alt={shot.alt} loading={eager ? "eager" : "lazy"} decoding="async" />
      <figcaption>{shot.credit}</figcaption>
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
  if (!place) return null;
  const names = (type: string, id: string) =>
    members
      .filter((m) => hearts.some((h) => h.memberId === m.id && h.targetType === type && h.targetId === id))
      .map((m) => m.name.split(" ")[0]);
  const mine = (type: string, id: string) =>
    !!me && hearts.some((h) => h.memberId === me.id && h.targetType === type && h.targetId === id);

  return (
    <article className="place" id={`city-${city.id}`}>
      <div className="gallery">
        {place.gallery.slice(0, 3).map((shot, i) => (
          <Frame key={shot.src + i} shot={shot} eager={i === 0} />
        ))}
      </div>
      <header className="place-head">
        <p className="kicker">
          {city.country} · {nights} {nights === 1 ? "night" : "nights"} · {pretty(checkin)}–{pretty(checkout)}
        </p>
        <h2>{city.name}</h2>
        <p className="lede">{place.why}</p>
        <p>
          <strong>Best for. </strong>
          {place.bestFor}
        </p>
        <p>
          <strong>Early June. </strong>
          {place.june}
        </p>
        <button className={mine("city", city.id) ? "heart on" : "heart"} type="button" onClick={() => onHeart("city", city.id)}>
          {mine("city", city.id) ? "♥" : "♡"} {names("city", city.id).length || ""} {names("city", city.id).join(", ")}
        </button>
      </header>
      <div className="mapwrap city">
        <CityMap lat={city.lat} lng={city.lng} name={city.name} />
      </div>

      {arrive && (
        <section className="leg-block">
          <p className="kicker">Getting there</p>
          <h3>
            {arrive.mode} · {arrive.time}
          </h3>
          <p>
            About {arrive.cost} per person. {arrive.tip}
          </p>
          <a href={arrive.href} target="_blank" rel="noreferrer">
            {arrive.link}
          </a>
        </section>
      )}

      <section>
        <p className="kicker">Where to sleep</p>
        <div className="stays">
          {place.stays.map((stay) => (
            <div key={stay.tier}>
              <h3>{stay.tier}</h3>
              <p>{stay.tip}</p>
            </div>
          ))}
        </div>
        <div className="links">
          <a href={stayHref("booking", city.name, checkin, checkout)} target="_blank" rel="noreferrer">
            Booking.com
          </a>
          <a href={stayHref("airbnb", city.name, checkin, checkout)} target="_blank" rel="noreferrer">
            Airbnb
          </a>
          <a href={stayHref("hostel", city.name, checkin, checkout)} target="_blank" rel="noreferrer">
            Hostelworld
          </a>
        </div>
      </section>

      <section>
        <p className="kicker">See, eat, do</p>
        <div className="things">
          {city.activities.map((act) => {
            const shot = place.shots[act.id] || place.gallery[0];
            return (
              <article key={act.id} className="thing">
                <Frame shot={{ ...shot, alt: act.name }} />
                <p className="kicker">{act.kind}</p>
                <h3>{act.name}</h3>
                <p>{act.note}</p>
                <div className="links">
                  <a href={act.href} target="_blank" rel="noreferrer">
                    {act.link}
                  </a>
                  <button className={mine("activity", act.id) ? "heart on" : "heart"} type="button" onClick={() => onHeart("activity", act.id)}>
                    {mine("activity", act.id) ? "♥" : "♡"} {names("activity", act.id).length || 0}
                  </button>
                </div>
              </article>
            );
          })}
          {place.more.map((item) => (
            <article key={item.name} className="thing">
              <Frame shot={item.shot} />
              <p className="kicker">{item.kind}</p>
              <h3>{item.name}</h3>
              <p>{item.note}</p>
              <a href={item.href} target="_blank" rel="noreferrer">
                {item.link}
              </a>
            </article>
          ))}
        </div>
      </section>
    </article>
  );
}
