import { outbound } from "@/lib/affiliate";
import { calendarStrip, faresFromTravelpayouts, sampleFares, type Fare } from "@/lib/fares";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = (url.searchParams.get("from") || "PHL").toUpperCase();
  const depart = url.searchParams.get("depart") || "2027-06-05";
  const ret = url.searchParams.get("ret") || "2027-06-13";
  const returnFrom = (url.searchParams.get("returnFrom") || "ATH").toUpperCase();
  const adults = url.searchParams.get("adults") || "5";
  const openJaw = url.searchParams.get("openJaw") !== "0";
  const back = openJaw ? returnFrom : "FCO";

  let fares: Fare[] = [];
  const token = process.env.TRAVELPAYOUTS_TOKEN?.trim();
  if (token) {
    try {
      const live = new URL("https://api.travelpayouts.com/aviasales/v3/prices_for_dates");
      live.searchParams.set("origin", origin);
      live.searchParams.set("destination", "ROM");
      live.searchParams.set("departure_at", depart.slice(0, 7));
      live.searchParams.set("return_at", ret.slice(0, 7));
      live.searchParams.set("currency", "usd");
      live.searchParams.set("limit", "12");
      live.searchParams.set("token", token);
      const res = await fetch(live, { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        const rows = Array.isArray(json.data) ? json.data : [];
        fares = faresFromTravelpayouts(rows, depart, ret, back);
      }
    } catch {
      fares = [];
    }
  }
  const sample = fares.length === 0;
  if (sample) fares = sampleFares(origin, depart, ret, back);
  const cheapest = fares.reduce((min, fare) => Math.min(min, fare.price), fares[0]?.price || 1000);
  const links = {
    skyscanner: outbound({
      provider: "skyscanner",
      origin,
      destination: "FCO",
      depart,
      ret,
      returnFrom: openJaw ? back : undefined,
      adults,
    }).url,
    google: outbound({
      provider: "google",
      origin,
      destination: "FCO",
      depart,
      ret,
      returnFrom: openJaw ? back : undefined,
      adults,
    }).url,
  };
  return Response.json({ fares, sample, calendar: calendarStrip(depart, cheapest), links, openJaw });
}
