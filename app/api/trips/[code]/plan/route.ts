import { buildPlan, initialStops, planPrompt, suggestEdit, type PlanStop } from "@/lib/logic";
import { getBundle } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

function asStops(value: unknown): PlanStop[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const stops: PlanStop[] = [];
  for (const row of value) {
    if (!row || typeof row !== "object") return null;
    const stop = row as Partial<PlanStop>;
    if (typeof stop.key !== "string" || typeof stop.name !== "string") return null;
    const nights = Math.round(Number(stop.nights));
    if (!Number.isFinite(nights)) return null;
    stops.push({
      key: stop.key,
      name: stop.name,
      cityId: typeof stop.cityId === "string" ? stop.cityId : null,
      detail: typeof stop.detail === "string" ? stop.detail : "",
      nights: Math.max(1, Math.min(6, nights)),
    });
  }
  return stops;
}

function nightsFromModel(stops: PlanStop[], nights: unknown): PlanStop[] | null {
  if (!nights || typeof nights !== "object") return null;
  const map = nights as Record<string, unknown>;
  let changed = 0;
  const next = stops.map((stop) => {
    const raw = map[stop.key];
    if (raw == null) return stop;
    const n = Math.round(Number(raw));
    if (!Number.isFinite(n)) return stop;
    const clamped = Math.max(1, Math.min(5, n));
    if (clamped !== stop.nights) changed += 1;
    return { ...stop, nights: clamped };
  });
  return changed ? next : null;
}

export async function POST(req: Request, { params }: { params: { code: string } }) {
  const bundle = await getBundle(params.code);
  if (!bundle) return Response.json({ error: "No trip with that link." }, { status: 404 });
  const plan = buildPlan(bundle.members, bundle.hearts, bundle.trip.route);
  const body = await req.json().catch(() => ({}));
  const current = asStops(body?.stops) || initialStops(plan);
  const canned = suggestEdit(current);
  const key = process.env.XAI_API_KEY || process.env.GROK_API_KEY;
  if (!key) {
    return Response.json({
      source: "canned",
      summary: canned.summary,
      stops: canned.stops,
      plan,
    });
  }
  try {
    const res = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.XAI_MODEL || "grok-3",
        temperature: 0.3,
        messages: [
          {
            role: "system",
            content:
              "You help college friends agree on one post-grad trip. Reply with JSON only. Never present an estimate as a booked price.",
          },
          {
            role: "user",
            content: [
              planPrompt(plan, bundle.members, bundle.hearts),
              "Then reply with JSON only, no markdown:",
              '{"summary":"one sentence","nights":{"stopKey":2}}',
              "Use only these keys. Nights are integers from 1 to 5. Change one or two stops.",
              JSON.stringify(current.map((stop) => ({ key: stop.key, name: stop.name, nights: stop.nights }))),
            ].join("\n\n"),
          },
        ],
      }),
    });
    if (!res.ok) {
      return Response.json({
        source: "canned",
        summary: canned.summary,
        stops: canned.stops,
        plan,
        note: `Grok did not answer (${res.status}).`,
      });
    }
    const json = await res.json();
    const narrative = json.choices?.[0]?.message?.content || "";
    const match = String(narrative).match(/\{[\s\S]*\}/);
    const parsed = match ? JSON.parse(match[0]) : null;
    const grokStops = parsed ? nightsFromModel(current, parsed.nights) : null;
    if (!grokStops) {
      return Response.json({
        source: "canned",
        summary: canned.summary,
        stops: canned.stops,
        plan,
        note: "Grok’s note did not change the nights, so this is the built-in suggestion.",
      });
    }
    const summary = typeof parsed.summary === "string" ? parsed.summary.slice(0, 320) : canned.summary;
    return Response.json({ source: "grok", summary, stops: grokStops, plan });
  } catch (error) {
    const message = error instanceof Error ? error.message : "request failed";
    return Response.json({
      source: "canned",
      summary: canned.summary,
      stops: canned.stops,
      plan,
      note: `Could not reach Grok (${message}).`,
    });
  }
}
