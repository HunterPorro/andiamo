import Image from "next/image";
import { CITIES } from "@/lib/catalog";
import { juneWeather } from "@/lib/climate";
import { PLACES } from "@/lib/places";

// Every stop the routes use, as a wall of photos. Each one opens its own page.
export function PlacesGrid() {
  return (
    <div className="places-grid">
      {CITIES.map((city, index) => {
        const shot = PLACES[city.id]?.gallery[0];
        const weather = juneWeather(city.id);
        return (
          <a
            key={city.id}
            href={`/places/${city.id}`}
            className={`place-tile ${city.country === "Greece" ? "greece" : "italy"}${index % 5 === 0 ? " wide" : ""}`}
          >
            <Image src={shot?.src || city.image} alt={shot?.alt || ""} fill sizes="(max-width: 640px) 50vw, 25vw" />
            <span className="place-tile-copy">
              <strong>{city.name}</strong>
              <span>
                {city.country}
                {weather ? `, ${weather.highF}°F in June` : ""}
              </span>
            </span>
          </a>
        );
      })}
    </div>
  );
}
