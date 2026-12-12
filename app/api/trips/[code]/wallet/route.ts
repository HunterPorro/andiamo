import { addExpense, addPool, markShare, saveSetting } from "@/lib/store";
import type { PoolKind } from "@/lib/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const KINDS: PoolKind[] = ["flight", "stay", "ferry", "ticket", "other"];

export async function POST(req: Request, { params }: { params: { code: string } }) {
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || "");
  if (action === "pool") {
    const kind = KINDS.includes(body.kind) ? body.kind : "other";
    const bundle = await addPool(
      params.code,
      {
        title: body.title,
        kind,
        total: Number(body.total),
        due: body.due,
        note: body.note,
        link: body.link,
        shares: Array.isArray(body.shares) ? body.shares : undefined,
      },
      typeof body.by === "string" ? body.by : undefined,
    );
    if (!bundle) return Response.json({ error: "Could not add that." }, { status: 400 });
    return Response.json(bundle);
  }
  if (action === "expense") {
    const bundle = await addExpense(params.code, {
      payerId: String(body.payerId || ""),
      title: body.title,
      amount: Number(body.amount),
      currency: body.currency === "EUR" ? "EUR" : "USD",
      memberIds: Array.isArray(body.memberIds) ? body.memberIds : undefined,
    });
    if (!bundle) return Response.json({ error: "Could not add that expense." }, { status: 400 });
    return Response.json(bundle);
  }
  if (action === "settings") {
    const bundle = await saveSetting(params.code, {
      policy: body.policy,
      passStripeFee: Boolean(body.passStripeFee),
      venmo: body.venmo,
      zelle: body.zelle,
    });
    if (!bundle) return Response.json({ error: "Could not save that." }, { status: 400 });
    return Response.json(bundle);
  }
  if (action === "paid") {
    const method = body.method === "outside" ? "outside" : "stripe";
    const bundle = await markShare(params.code, String(body.poolId || ""), String(body.memberId || ""), method);
    if (!bundle) return Response.json({ error: "Could not mark that share." }, { status: 400 });
    return Response.json(bundle);
  }
  return Response.json({ error: "Unknown action." }, { status: 400 });
}
