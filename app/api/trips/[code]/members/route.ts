import { saveMember } from "@/lib/store";
import type { MemberInput } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(req: Request, { params }: { params: { code: string } }) {
  const body = (await req.json().catch(() => null)) as MemberInput | null;
  if (!body) return Response.json({ error: "Missing answers." }, { status: 400 });
  const member = await saveMember(params.code, body);
  if (!member) return Response.json({ error: "Could not save. Check the name and the link." }, { status: 400 });
  return Response.json(member);
}
