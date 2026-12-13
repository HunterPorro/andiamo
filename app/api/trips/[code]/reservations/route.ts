import { bundleOr, readJson } from "@/lib/http";
import { addReservation, removeReservation } from "@/lib/store";
import type { ReservationKind } from "@/lib/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Params = { params: { code: string } };

export async function POST(req: Request, { params }: Params) {
  const body = await readJson(req);
  const optional = (key: string) => (typeof body[key] === "string" ? (body[key] as string) : undefined);
  const bundle = await addReservation(params.code, {
    kind: optional("kind") as ReservationKind | undefined,
    title: optional("title"),
    date: optional("date"),
    endDate: optional("endDate"),
    city: optional("city"),
    reference: optional("reference"),
    bookedBy: optional("bookedBy"),
    link: optional("link"),
    note: optional("note"),
  });
  return bundleOr(bundle, "A booking needs a name, a date, and who booked it.");
}

export async function DELETE(req: Request, { params }: Params) {
  const body = await readJson(req);
  return bundleOr(await removeReservation(params.code, String(body.id ?? "")), "That booking is already gone.");
}
