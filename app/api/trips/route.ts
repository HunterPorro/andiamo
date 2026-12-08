import { createTrip } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const name = body?.name;
  if (!name || typeof name !== "string" || !name.trim()) {
    return Response.json({ error: "Name the trip." }, { status: 400 });
  }
  return Response.json(createTrip(name));
}
