import type { Bundle } from "./types";

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  const body = await req.json().catch(() => null);
  return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
}

export function badRequest(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}

/** Most mutations return the updated bundle or null when the input was rejected. */
export function bundleOr(bundle: Bundle | null, message: string) {
  return bundle ? Response.json(bundle) : badRequest(message);
}
