import { addPlanItem, movePlanItem, removePlanItem } from "@/lib/store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(req: Request, { params }: { params: { code: string } }) {
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || "add");
  const bundle =
    action === "move"
      ? await movePlanItem(params.code, String(body.id || ""), String(body.date || ""), String(body.slot || ""))
      : action === "remove"
        ? await removePlanItem(params.code, String(body.id || ""))
        : await addPlanItem(params.code, body);
  if (!bundle) return Response.json({ error: "Could not update the itinerary." }, { status: 400 });
  return Response.json(bundle);
}
