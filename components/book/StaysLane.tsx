"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { City } from "@/lib/catalog";
import { GUIDE } from "@/lib/guide";
import { outPath } from "@/lib/links";
import { money } from "@/lib/logic";
import { PLACES } from "@/lib/places";
import type { StayPlace, StaysResult } from "@/lib/stays";

const OTHER = [
  { id: "airbnb", name: "Airbnb" },
  { id: "vrbo", name: "Vrbo" },
  { id: "expedia", name: "Expedia" },
  { id: "hostel", name: "Hostelworld" },
] as const;

/** Booking tiers on the Book tab map onto the three kinds of place we search for. */
function searchTier(tier: string) {
  if (tier === "hostel") return "hostel";
  if (tier === "boutique" || tier === "luxury") return "boutique";
  return "mid";
}

type Props = {
  city: City;
  tier: string;
  checkin: string;
  checkout: string;
  people: number;
  nights: number;
  groupTotal: number;
  onPropose: (title: string, total: number, link?: string) => void;
};

/**
 * Places to stay in one city. Live listings with their own photos when the Places key is set,
 * otherwise the neighborhoods from the guide with photos of the city. Every card opens a
 * Booking.com search for that place with the trip's dates and head count.
 */
export function StaysLane({ city, tier, checkin, checkout, people, nights, groupTotal, onPropose }: Props) {
  const hoods = GUIDE[city.id]?.neighborhoods || [];
  const [area, setArea] = useState("");
  const [result, setResult] = useState<StaysResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => setArea(""), [city.id]);

  useEffect(() => {
    let live = true;
    setLoading(true);
    const params = new URLSearchParams({ city: city.id, tier: searchTier(tier) });
    if (area) params.set("area", area);
    fetch(`/api/stays?${params}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((json: StaysResult) => live && setResult(json))
      .catch(() => live && setResult({ source: "guide", places: [] }))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [city.id, tier, area]);

  const bookingFor = (where: string) => outPath({ provider: "booking", city: where, checkin, checkout, adults: String(people) });
  const gallery = PLACES[city.id]?.gallery || [];
  const nightsLabel = nights === 1 ? "1 night" : `${nights} nights`;

  return (
    <div className="stays">
      {hoods.length > 0 && (
        <div className="stays-areas" role="group" aria-label="Neighborhood">
          <button type="button" className={area ? "chip" : "chip on"} aria-pressed={!area} onClick={() => setArea("")}>
            All of {city.name}
          </button>
          {hoods.map((hood) => (
            <button
              key={hood.name}
              type="button"
              className={area === hood.name ? "chip on" : "chip"}
              aria-pressed={area === hood.name}
              onClick={() => setArea(hood.name)}
            >
              {hood.name}
            </button>
          ))}
        </div>
      )}
      {area && <p className="stays-area-tip">{hoods.find((h) => h.name === area)?.tip}</p>}

      {loading && !result ? (
        <div className="stays-grid" aria-busy="true">
          {[0, 1, 2].map((n) => (
            <div key={n} className="stay-card skel" />
          ))}
        </div>
      ) : result?.source === "google" && result.places.length > 0 ? (
        <>
          <ul className={loading ? "stays-grid loading" : "stays-grid"}>
            {result.places.map((place) => (
              <LiveCard
                key={place.id}
                place={place}
                href={bookingFor(`${place.name}, ${city.name}`)}
                onPropose={() => onPropose(`${place.name}, ${nightsLabel}`, groupTotal, place.mapsUri || undefined)}
              />
            ))}
          </ul>
          <p className="stays-source">Listings, ratings and photos from Google Maps. Prices open on Booking.com for your dates.</p>
        </>
      ) : (
        <ul className="stays-grid">
          {(area ? hoods.filter((h) => h.name === area) : hoods).map((hood) => {
            const shot = gallery[hoods.indexOf(hood) % Math.max(1, gallery.length)];
            return (
              <li key={hood.name} className="stay-card">
                <div className="stay-photo">
                  {shot && <Image src={shot.src} alt={shot.alt} fill sizes="(max-width: 700px) 100vw, 340px" />}
                </div>
                <div className="stay-body">
                  <h4>{hood.name}</h4>
                  <p className="stay-meta">
                    {hood.tier}, {hood.price} a night each
                  </p>
                  <p className="stay-tip">{hood.tip}</p>
                  <div className="stay-actions">
                    <a className="btn primary" href={bookingFor(`${hood.name}, ${city.name}`)} target="_blank" rel="noreferrer">
                      See places in {hood.name}
                    </a>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => onPropose(`${city.name}, ${hood.name}, ${nightsLabel}`, groupTotal)}
                    >
                      Propose
                    </button>
                  </div>
                  {shot && (
                    <p className="stay-credit">
                      Photo of {city.name}: {shot.credit}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="stays-other">
        <span>
          About {money(groupTotal)} for {people} over {nightsLabel}. Also search
        </span>
        {OTHER.map((row) => (
          <a
            key={row.id}
            href={outPath({
              provider: row.id,
              city: area ? `${area}, ${city.name}` : city.name,
              checkin,
              checkout,
              adults: row.id === "hostel" ? "1" : String(people),
            })}
            target="_blank"
            rel="noreferrer"
          >
            {row.name}
          </a>
        ))}
      </div>
    </div>
  );
}

function LiveCard({ place, href, onPropose }: { place: StayPlace; href: string; onPropose: () => void }) {
  const [broken, setBroken] = useState(false);
  return (
    <li className="stay-card">
      <div className="stay-photo">
        {place.photo && !broken ? (
          // Google photo addresses expire, so they skip the image optimizer.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={place.photo.src} alt={place.name} loading="lazy" decoding="async" onError={() => setBroken(true)} />
        ) : (
          <span className="stay-nophoto">{place.name.slice(0, 1)}</span>
        )}
      </div>
      <div className="stay-body">
        <h4>{place.name}</h4>
        <p className="stay-meta">
          {place.rating != null && (
            <>
              <strong>{place.rating.toFixed(1)}</strong> from {place.reviews.toLocaleString("en-US")} reviews
            </>
          )}
          {place.price && <> , {place.price}</>}
        </p>
        <p className="stay-tip">{place.address}</p>
        <div className="stay-actions">
          <a className="btn primary" href={href} target="_blank" rel="noreferrer">
            Check prices
          </a>
          <button type="button" className="btn" onClick={onPropose}>
            Propose
          </button>
          {place.mapsUri && (
            <a className="stay-map" href={place.mapsUri} target="_blank" rel="noreferrer">
              Map
            </a>
          )}
        </div>
        {place.photo && place.photo.credit.length > 0 && (
          <p className="stay-credit">
            Photo:{" "}
            {place.photo.credit.map((c, i) => (
              <span key={c.name + i}>
                {i > 0 && ", "}
                {c.uri ? (
                  <a href={c.uri} target="_blank" rel="noreferrer">
                    {c.name}
                  </a>
                ) : (
                  c.name
                )}
              </span>
            ))}
          </p>
        )}
      </div>
    </li>
  );
}
