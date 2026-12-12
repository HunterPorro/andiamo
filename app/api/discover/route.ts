import { cannedDiscover, recById, type Rec } from "@/lib/recs";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const prompt = String(body.prompt || "").slice(0, 240);
  const canned = cannedDiscover(prompt || "quieter than Mykonos");
  const key = process.env.XAI_API_KEY || process.env.GROK_API_KEY;
  if (!key || !prompt) return Response.json({ source: "canned", picks: canned });
  try {
    const res = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.XAI_MODEL || "grok-3",
        temperature: 0.3,
        messages: [
          { role: "system", content: 'Reply with JSON only: {"ids":["hydra"]} using only ids from the list.' },
          {
            role: "user",
            content: `${prompt}\n\nIds: ${cannedDiscover("")
              .map((rec) => rec.id)
              .join(", ")}`,
          },
        ],
      }),
    });
    if (!res.ok) return Response.json({ source: "canned", picks: canned });
    const json = await res.json();
    const text = String(json.choices?.[0]?.message?.content || "");
    const match = text.match(/\{[\s\S]*\}/);
    const parsed = match ? JSON.parse(match[0]) : null;
    const ids: string[] = Array.isArray(parsed?.ids) ? parsed.ids : [];
    const picks = ids.map((id) => recById(String(id))).filter((rec): rec is Rec => Boolean(rec));
    if (!picks.length) return Response.json({ source: "canned", picks: canned });
    return Response.json({
      source: "grok",
      picks: picks.map((rec) => ({ ...rec, reasons: [rec.blurb, rec.hours, `From about $${rec.priceFrom}.`] })),
    });
  } catch {
    return Response.json({ source: "canned", picks: canned });
  }
}
