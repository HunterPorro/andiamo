import { bundleOr, readJson } from "@/lib/http";
import { removeArrival, saveArrival } from "@/lib/store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Params = { params: { code: string } };

export async function POST(req: Request, { params }: Params) {
  const body = await readJson(req);
  const bundle = await saveArrival(params.code, {
    memberId: String(body.memberId ?? ""),
    airport: String(body.airport ?? ""),
    arriveAt: String(body.arriveAt ?? ""),
    flight: String(body.flight ?? ""),
    origin: String(body.origin ?? ""),
  });
  return bundleOr(bundle, "Use a three-letter airport code and a landing time.");
}

export async function DELETE(req: Request, { params }: Params) {
  const body = await readJson(req);
  return bundleOr(await removeArrival(params.code, String(body.memberId ?? "")), "Could not remove that flight.");
}
