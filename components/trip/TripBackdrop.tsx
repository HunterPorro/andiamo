import Image from "next/image";
import { CITIES, DESTINATIONS, cityById } from "@/lib/catalog";
import type { PlanStop } from "@/lib/logic";

/**
 * The trip's route as a strip of photos behind the header, one slice per stop, as wide as its nights.
 * Before anyone answers there is no route yet, so it shows the two coasts the trip is choosing between.
 */
/** Before there is a route, a trip named after a place gets that place's photo. */
function guessFromName(tripName: string) {
  const name = tripName.toLowerCase();
  const city = CITIES.find((c) => name.includes(c.name.toLowerCase()));
  if (city) return [{ key: city.id, name: "", nights: 1, image: city.image, greece: city.country === "Greece" }];
  const dest = DESTINATIONS.find((d) =>
    [d.name, d.place, d.stayCity, ...d.name.split(/[^A-Za-zÀ-ÿ]+/)].some((word) => word.length > 3 && name.includes(word.toLowerCase())),
  );
  if (dest) return [{ key: dest.id, name: "", nights: 1, image: dest.image, greece: false }];
  return null;
}

export function TripBackdrop({
  stops,
  tripName = "",
}: {
  stops: Pick<PlanStop, "key" | "cityId" | "name" | "nights">[];
  tripName?: string;
}) {
  const guessed = stops.length ? null : guessFromName(tripName);
  const slices = guessed
    ? guessed
    : stops.length
      ? stops.map((stop) => {
          const city = stop.cityId ? cityById(stop.cityId) : undefined;
          return { key: stop.key, name: stop.name, nights: stop.nights, image: city?.image, greece: city?.country === "Greece" };
        })
      : [
          { key: "italy", name: "", nights: 1, image: cityById("amalfi")?.image, greece: false },
          { key: "greece", name: "", nights: 1, image: cityById("santorini")?.image, greece: true },
        ];
  return (
    <div className="trip-photos" aria-hidden="true">
      {slices.map((slice, index) => (
        <figure key={`${slice.key}-${index}`} className={slice.greece ? "greece" : "italy"} style={{ flexGrow: slice.nights }}>
          {slice.image && <Image src={slice.image} alt="" fill sizes="(max-width: 640px) 50vw, 33vw" priority={index < 2} />}
          {slice.name && (
            <figcaption>
              {slice.name}
              <span>{slice.nights === 1 ? "1 night" : `${slice.nights} nights`}</span>
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  );
}
