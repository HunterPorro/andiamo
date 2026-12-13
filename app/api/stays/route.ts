import { CITIES } from "@/lib/catalog";
import { searchStays, stayQuery, stayTier } from "@/lib/stays";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const city = CITIES.find((row) => row.id === url.searchParams.get("city"));
  if (!city) return Response.json({ error: "Unknown city." }, { status: 400 });
  const area = (url.searchParams.get("area") || "").slice(0, 60).replace(/[^\p{L}\p{N} '.-]/gu, "");
  try {
    const result = await searchStays(stayQuery(city.name, city.country, stayTier(url.searchParams.get("tier")), area || undefined));
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ source: "guide", places: [], error: "Live listings are unavailable right now." });
  }
}
