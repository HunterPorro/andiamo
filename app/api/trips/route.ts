import { createTrip } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const name = body?.name;
  if (!name || typeof name !== "string" || !name.trim()) {
    return Response.json({ error: "Name the trip." }, { status: 400 });
  }
  return Response.json(await createTrip(name, typeof body?.route === "string" ? body.route : undefined));
}
