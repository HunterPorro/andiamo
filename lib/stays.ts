/**
 * Real places to stay, with their own photos, from a licensed source.
 *
 * Andiamo never scrapes a booking site. Listings come from Google Places (New) when
 * GOOGLE_PLACES_API_KEY is set, shown with the photographer credit and a "Google Maps"
 * attribution as Google's terms ask, and never stored. Each card then hands off to Booking.com
 * through /api/out, which adds BOOKING_AID when the affiliate id is set. With no key, the stays
 * tab falls back to the neighborhood guide and city photos we already license.
 */

export type StayTier = "hostel" | "mid" | "boutique";

export type StayCredit = { name: string; uri?: string };

export type StayPlace = {
  id: string;
  name: string;
  address: string;
  rating: number | null;
  reviews: number;
  price: string | null;
  photo: { src: string; credit: StayCredit[] } | null;
  mapsUri: string | null;
};

export type StaysResult = { source: "google"; places: StayPlace[] } | { source: "guide"; places: [] };

const QUERY: Record<StayTier, string> = {
  hostel: "hostels",
  mid: "hotels and guesthouses",
  boutique: "boutique hotels",
};

const PRICE: Record<string, string> = {
  PRICE_LEVEL_INEXPENSIVE: "$",
  PRICE_LEVEL_MODERATE: "$$",
  PRICE_LEVEL_EXPENSIVE: "$$$",
  PRICE_LEVEL_VERY_EXPENSIVE: "$$$$",
};

/** Google photo resource names look like places/{placeId}/photos/{photoId}. Anything else is refused. */
export const PHOTO_NAME = /^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/;

export function staysKey() {
  return process.env.GOOGLE_PLACES_API_KEY?.trim() || "";
}

export function stayTier(value: string | null | undefined): StayTier {
  return value === "hostel" || value === "boutique" ? value : "mid";
}

export function stayQuery(city: string, country: string, tier: StayTier, area?: string) {
  const where = area ? `${area}, ${city}` : city;
  return `${QUERY[tier]} in ${where}, ${country}`;
}

type GooglePlace = {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  rating?: number;
  userRatingCount?: number;
  priceLevel?: string;
  googleMapsUri?: string;
  photos?: { name?: string; authorAttributions?: { displayName?: string; uri?: string }[] }[];
};

/** Turns a Places API answer into cards. Places without a name or id are dropped. */
export function toStays(json: unknown): StayPlace[] {
  const rows = (json as { places?: GooglePlace[] })?.places;
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((row) => row.id && row.displayName?.text)
    .map((row) => {
      const photo = row.photos?.find((p) => p.name && PHOTO_NAME.test(p.name));
      return {
        id: row.id!,
        name: row.displayName!.text!,
        address: row.formattedAddress || "",
        rating: typeof row.rating === "number" ? row.rating : null,
        reviews: row.userRatingCount || 0,
        price: (row.priceLevel && PRICE[row.priceLevel]) || null,
        photo: photo
          ? {
              src: `/api/stays/photo?name=${encodeURIComponent(photo.name!)}`,
              credit: (photo.authorAttributions || [])
                .filter((a) => a.displayName)
                .map((a) => ({ name: a.displayName!, uri: a.uri?.startsWith("https://") ? a.uri : undefined })),
            }
          : null,
        mapsUri: row.googleMapsUri?.startsWith("https://") ? row.googleMapsUri : null,
      };
    });
}

export async function searchStays(textQuery: string): Promise<StaysResult> {
  const key = staysKey();
  if (!key) return { source: "guide", places: [] };
  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask":
        "places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.priceLevel,places.googleMapsUri,places.photos",
    },
    body: JSON.stringify({ textQuery, includedType: "lodging", maxResultCount: 9, languageCode: "en" }),
  });
  if (!res.ok) throw new Error(`Places search failed (${res.status}).`);
  return { source: "google", places: toStays(await res.json()) };
}
