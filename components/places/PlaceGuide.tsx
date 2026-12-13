import Image from "next/image";
import { CITIES, cityById } from "@/lib/catalog";
import { juneWeather } from "@/lib/climate";
import { GUIDE, type Spot } from "@/lib/guide";
import { PLACES } from "@/lib/places";

function SpotCard({ spot }: { spot: Spot }) {
  return (
    <article className="pg-spot">
      <div className="pg-spot-photo">
        <Image src={spot.img} alt={spot.alt} fill sizes="(max-width: 640px) 100vw, 33vw" />
      </div>
      <div className="pg-spot-body">
        <h3>{spot.name}</h3>
        <p>{spot.note}</p>
        <p className="pg-spot-meta">
          <span>{spot.duration}</span>
          <span>{spot.price}</span>
        </p>
        {spot.href ? (
          <a href={spot.href} target="_blank" rel="noopener noreferrer">
            {spot.link || "Official site"}
          </a>
        ) : null}
      </div>
    </article>
  );
}

export function PlaceGuide({ cityId }: { cityId: string }) {
  const city = cityById(cityId);
  const guide = GUIDE[cityId];
  const place = PLACES[cityId];
  if (!city) return null;
  const weather = juneWeather(cityId);
  const country = city.country === "Greece" ? "greece" : "italy";
  const others = CITIES.filter((c) => c.id !== cityId);
  const hero = place?.gallery[0];

  return (
    <main className="pg">
      <header className={`pg-hero ${country}`}>
        <Image className="pg-hero-photo" src={hero?.src || city.image} alt={hero?.alt || ""} fill priority sizes="100vw" />
        <div className="pg-hero-shade" />
        <nav className="pg-nav">
          <a className="land-brand" href="/">
            Andiamo
          </a>
          <a href="/#places">All places</a>
        </nav>
        <div className="pg-hero-copy">
          <p className="pg-country">{city.country}</p>
          <h1>{city.name}</h1>
          <p className="pg-blurb">{city.blurb}</p>
        </div>
        {hero ? <p className="pg-credit">Photo: {hero.credit}</p> : null}
      </header>

      <section className="pg-facts" aria-label="At a glance">
        {guide ? (
          <div>
            <span>Time to give it</span>
            <strong>{guide.days}</strong>
          </div>
        ) : null}
        {weather ? (
          <div>
            <span>June high</span>
            <strong>{weather.highF}°F</strong>
          </div>
        ) : null}
        {weather ? (
          <div>
            <span>June sunset</span>
            <strong>{weather.sunset}</strong>
          </div>
        ) : null}
        {guide ? (
          <div>
            <span>A bed, per person a night</span>
            <strong>{guide.daily.mid}</strong>
          </div>
        ) : null}
      </section>

      {place ? (
        <section className="pg-section pg-why">
          <h2>Why it is on the route</h2>
          <p>{place.why}</p>
          <p>{place.june}</p>
        </section>
      ) : null}

      {place && place.gallery.length > 1 ? (
        <section className="pg-gallery" aria-label={`Photos of ${city.name}`}>
          {place.gallery.slice(1, 3).map((shot) => (
            <figure key={shot.src}>
              <Image src={shot.src} alt={shot.alt} fill sizes="(max-width: 640px) 100vw, 50vw" />
              <figcaption>{shot.credit}</figcaption>
            </figure>
          ))}
        </section>
      ) : null}

      {guide ? (
        <>
          <section className="pg-section">
            <h2>Worth the time</h2>
            <div className="pg-spots">
              {guide.spots.slice(0, 6).map((spot) => (
                <SpotCard key={spot.name} spot={spot} />
              ))}
            </div>
          </section>

          {guide.food.length ? (
            <section className="pg-section">
              <h2>Where to eat</h2>
              <div className="pg-spots">
                {guide.food.slice(0, 3).map((spot) => (
                  <SpotCard key={spot.name} spot={spot} />
                ))}
              </div>
            </section>
          ) : null}

          <section className="pg-section pg-split">
            <div>
              <h2>Where to stay</h2>
              <ul className="pg-hoods">
                {guide.neighborhoods.map((n) => (
                  <li key={n.name}>
                    <strong>{n.name}</strong>
                    <span>
                      {n.tier}, {n.price}
                    </span>
                    <p>{n.tip}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2>Getting in and out</h2>
              <dl className="pg-legs">
                <dt>Arriving</dt>
                <dd>{guide.arrive}</dd>
                <dt>Leaving</dt>
                <dd>{guide.leave}</dd>
              </dl>
              {guide.tips.length ? (
                <>
                  <h3>Before you go</h3>
                  <ul className="pg-tips">
                    {guide.tips.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
          </section>
        </>
      ) : null}

      <section className="pg-section pg-more" aria-label="Other stops">
        <h2>Other stops on the routes</h2>
        <div className="pg-more-row">
          {others.map((c) => {
            const shot = PLACES[c.id]?.gallery[0];
            return (
              <a key={c.id} href={`/places/${c.id}`} className={`place-tile ${c.country === "Greece" ? "greece" : "italy"}`}>
                <Image src={shot?.src || c.image} alt={shot?.alt || ""} fill sizes="(max-width: 760px) 50vw, 20vw" />
                <span className="place-tile-copy">
                  <strong>{c.name}</strong>
                  <span>{c.country}</span>
                </span>
              </a>
            );
          })}
        </div>
      </section>

      <section className="pg-section pg-cta">
        <h2>Plan it with your group</h2>
        <p>Start a trip, send the link, and everyone answers the same short survey. The route and the budget come from their answers.</p>
        <div className="pg-cta-row">
          <a className="btn primary" href="/#start">
            Start a trip
          </a>
        </div>
      </section>

      <footer className="land-foot">
        <div>
          <strong>Andiamo</strong>
          <p>Group trips to Italy and Greece, planned from everyone’s answers.</p>
        </div>
        <p className="fine">Prices and times are estimates researched in December 2026 and will move. Check them before you book.</p>
      </footer>
    </main>
  );
}
