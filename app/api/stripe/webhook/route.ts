import crypto from "crypto";
import { markShare } from "@/lib/store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function verified(payload: string, header: string, secret: string) {
  const parts = Object.fromEntries(
    header.split(",").map((part) => {
      const index = part.indexOf("=");
      return [part.slice(0, index), part.slice(index + 1)];
    }),
  );
  if (!parts.t || !parts.v1) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${parts.t}.${payload}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(parts.v1);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  const payload = await req.text();
  const header = req.headers.get("stripe-signature") || "";
  if (!secret || !verified(payload, header, secret)) {
    return Response.json({ error: "Webhook signature did not match." }, { status: 400 });
  }
  let event: {
    type?: string;
    data?: { object?: { metadata?: Record<string, string>; payment_status?: string; client_reference_id?: string } };
  };
  try {
    event = JSON.parse(payload);
  } catch {
    return Response.json({ error: "Webhook body was not JSON." }, { status: 400 });
  }
  if (event.type === "checkout.session.completed") {
    const session = event.data?.object;
    const meta = session?.metadata || {};
    const ref = session?.client_reference_id?.split(":") || [];
    const code = meta.code || ref[0];
    const poolId = meta.poolId || ref[1];
    const memberId = meta.memberId || ref[2];
    if (code && poolId && memberId && session?.payment_status !== "unpaid") {
      await markShare(code, poolId, memberId, "stripe");
    }
  }
  return Response.json({ received: true });
}
