import { feePercent } from "@/lib/affiliate";
import { feeCents, processingCents } from "@/lib/wallet";
import { ensureWallet } from "@/lib/store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function originOf(req: Request) {
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto") || "http";
  if (host) return `${proto}://${host}`;
  return new URL(req.url).origin;
}

export async function POST(req: Request, { params }: { params: { code: string } }) {
  const body = await req.json().catch(() => ({}));
  const poolId = String(body.poolId || "");
  const memberId = String(body.memberId || "");
  const bundle = await ensureWallet(params.code);
  if (!bundle) return Response.json({ error: "No trip with that link." }, { status: 404 });
  const pool = bundle.pools.find((item) => item.id === poolId);
  const share = pool?.shares.find((row) => row.memberId === memberId);
  if (!pool || !share) return Response.json({ error: "That share is not on the wallet." }, { status: 404 });
  if (share.status === "paid") return Response.json({ error: "That share is already paid." }, { status: 400 });

  const origin = originOf(req);
  const back = `${origin}/t/${params.code}?tab=money`;
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) {
    return Response.json({
      demo: true,
      url: `${back}&demoPay=1&pool=${encodeURIComponent(poolId)}&member=${encodeURIComponent(memberId)}`,
    });
  }

  const percent = feePercent();
  const amount = share.amount * 100;
  const fee = feeCents(share.amount, percent);
  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set(
    "success_url",
    `${back}&paid=1&pool=${encodeURIComponent(poolId)}&member=${encodeURIComponent(memberId)}&session_id={CHECKOUT_SESSION_ID}`,
  );
  form.set("cancel_url", back);
  form.set("client_reference_id", `${params.code}:${poolId}:${memberId}`);
  form.set("metadata[code]", params.code);
  form.set("metadata[poolId]", poolId);
  form.set("metadata[memberId]", memberId);
  form.set("line_items[0][quantity]", "1");
  form.set("line_items[0][price_data][currency]", "usd");
  form.set("line_items[0][price_data][unit_amount]", String(amount));
  form.set("line_items[0][price_data][product_data][name]", pool.title);
  let nextLine = 1;
  if (fee > 0) {
    form.set("line_items[1][quantity]", "1");
    form.set("line_items[1][price_data][currency]", "usd");
    form.set("line_items[1][price_data][unit_amount]", String(fee));
    form.set("line_items[1][price_data][product_data][name]", `Andiamo platform fee (${percent}%)`);
    nextLine = 2;
  }
  if (bundle.settings?.passStripeFee) {
    const processing = processingCents(share.amount);
    form.set(`line_items[${nextLine}][quantity]`, "1");
    form.set(`line_items[${nextLine}][price_data][currency]`, "usd");
    form.set(`line_items[${nextLine}][price_data][unit_amount]`, String(processing));
    form.set(`line_items[${nextLine}][price_data][product_data][name]`, "Stripe processing, paid by the payer");
  }
  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: form,
  });
  const json = await res.json();
  if (!res.ok || !json.url) {
    return Response.json({ error: "Stripe did not start checkout.", detail: json.error?.message }, { status: 502 });
  }
  return Response.json({ demo: false, url: json.url });
}
