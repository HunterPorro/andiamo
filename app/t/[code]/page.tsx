import { notFound } from "next/navigation";
import { TripStudio } from "@/components/TripStudio";
import { getBundle } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function TripPage({
  params,
  searchParams,
}: {
  params: { code: string };
  searchParams: { tab?: string };
}) {
  const bundle = getBundle(params.code);
  if (!bundle) notFound();
  return <TripStudio bundle={bundle} initialTab={searchParams.tab || "group"} />;
}
