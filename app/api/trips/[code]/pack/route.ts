import { addPackItem, togglePack } from "@/lib/store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(req: Request, { params }: { params: { code: string } }) {
  const body = await req.json().catch(() => ({}));
  if (body.action === "add") {
    const bundle = await addPackItem(params.code, body);
    if (!bundle) return Response.json({ error: "Could not add that item." }, { status: 400 });
    return Response.json(bundle);
  }
  const bundle = await togglePack(params.code, String(body.itemId || ""), String(body.memberId || ""));
  if (!bundle) return Response.json({ error: "Could not update that item." }, { status: 400 });
  return Response.json(bundle);
}
