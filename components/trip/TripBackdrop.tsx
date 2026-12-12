import Image from "next/image";
import { cityById } from "@/lib/catalog";
import type { PlanStop } from "@/lib/logic";

/**
 * The trip's route as a strip of photos behind the header, one slice per stop, as wide as its nights.
 * Before anyone answers there is no route yet, so it shows the two coasts the trip is choosing between.
 */
export function TripBackdrop({ stops }: { stops: Pick<PlanStop, "key" | "cityId" | "name" | "nights">[] }) {
  const slices = stops.length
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
