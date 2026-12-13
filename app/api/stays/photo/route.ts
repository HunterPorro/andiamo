import { PHOTO_NAME, staysKey } from "@/lib/stays";

export const dynamic = "force-dynamic";

/**
 * Sends the browser to a Google place photo without putting the API key in the page.
 * Google returns a short-lived photo address, so nothing is stored here.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const name = url.searchParams.get("name") || "";
  const key = staysKey();
  if (!key || !PHOTO_NAME.test(name)) return new Response("Not found", { status: 404 });
  const width = Math.min(1200, Math.max(200, Number(url.searchParams.get("w")) || 800));
  const res = await fetch(
    `https://places.googleapis.com/v1/${name}/media?maxWidthPx=${width}&skipHttpRedirect=true&key=${encodeURIComponent(key)}`,
    { cache: "no-store" },
  );
  const json = (await res.json().catch(() => null)) as { photoUri?: string } | null;
  if (!res.ok || !json?.photoUri?.startsWith("https://")) return new Response("Not found", { status: 404 });
  return Response.redirect(json.photoUri, 302);
}
