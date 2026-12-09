import { toggleHeart } from "@/lib/store";
import type { HeartType } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(req: Request, { params }: { params: { code: string } }) {
  const body = await req.json().catch(() => null);
  if (!body?.memberId || !body?.targetType || !body?.targetId) {
    return Response.json({ error: "Add your name before hearting." }, { status: 400 });
  }
  const bundle = await toggleHeart(params.code, body.memberId, body.targetType as HeartType, body.targetId);
  if (!bundle) return Response.json({ error: "Could not save that heart." }, { status: 400 });
  return Response.json(bundle);
}
