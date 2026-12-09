import { getBundle } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(_req: Request, { params }: { params: { code: string } }) {
  const bundle = await getBundle(params.code);
  if (!bundle) return Response.json({ error: "No trip with that link." }, { status: 404 });
  return Response.json(bundle);
}
