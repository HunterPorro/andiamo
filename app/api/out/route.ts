import { outbound, type OutQuery } from "@/lib/affiliate";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export function GET(req: Request) {
  const url = new URL(req.url);
  const query = Object.fromEntries(url.searchParams.entries()) as OutQuery;
  if (!query.provider) return Response.json({ error: "Missing provider." }, { status: 400 });
  const dest = outbound(query);
  return Response.redirect(dest.url, 302);
}
