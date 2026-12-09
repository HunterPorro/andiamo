import { buildPlan, planPrompt } from "@/lib/logic";
import { getBundle } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(_req: Request, { params }: { params: { code: string } }) {
  const bundle = await getBundle(params.code);
  if (!bundle) return Response.json({ error: "No trip with that link." }, { status: 404 });
  const plan = buildPlan(bundle.members, bundle.hearts);
  const key = process.env.XAI_API_KEY || process.env.GROK_API_KEY;
  if (!key) {
    return Response.json({
      source: "deterministic",
      plan,
      warning: "No XAI_API_KEY or GROK_API_KEY is set, so this is the built-in plan from the surveys and hearts.",
    });
  }
  try {
    const res = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.XAI_MODEL || "grok-3",
        temperature: 0.4,
        messages: [
          {
            role: "system",
            content:
              "You help college friends agree on one post-grad trip. Be honest about money and dates. Never present an estimate as a booked price.",
          },
          { role: "user", content: planPrompt(plan, bundle.members, bundle.hearts) },
        ],
      }),
    });
    if (!res.ok) {
      const detail = await res.text();
      return Response.json({
        source: "deterministic",
        plan,
        warning: `Grok did not answer (${res.status}). Showing the built-in plan. ${detail.slice(0, 180)}`,
      });
    }
    const json = await res.json();
    const narrative = json.choices?.[0]?.message?.content;
    if (!narrative) {
      return Response.json({
        source: "deterministic",
        plan,
        warning: "Grok returned an empty note. Showing the built-in plan.",
      });
    }
    return Response.json({ source: "grok", plan, narrative });
  } catch (error) {
    const message = error instanceof Error ? error.message : "request failed";
    return Response.json({
      source: "deterministic",
      plan,
      warning: `Could not reach Grok (${message}). Showing the built-in plan.`,
    });
  }
}
