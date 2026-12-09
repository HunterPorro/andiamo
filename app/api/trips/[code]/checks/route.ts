import { toggleCheck } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(req: Request, { params }: { params: { code: string } }) {
  const body = await req.json().catch(() => null);
  if (!body?.memberId || !body?.item) return Response.json({ error: "Missing person or deposit." }, { status: 400 });
  const bundle = await toggleCheck(params.code, String(body.memberId), String(body.item));
  if (!bundle) return Response.json({ error: "Could not update that deposit." }, { status: 404 });
  return Response.json(bundle);
}
