import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ItineraryView } from "@/components/ItineraryView";
import { getBundle } from "@/lib/store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({ params }: { params: { code: string } }): Promise<Metadata> {
  const bundle = await getBundle(params.code);
  if (!bundle) return { title: "Itinerary · Andiamo" };
  return {
    title: `${bundle.trip.name} itinerary · Andiamo`,
    description: `The locked plan for ${bundle.trip.name}. Read only, for the group chat.`,
  };
}

export default async function ItineraryPage({
  params,
  searchParams,
}: {
  params: { code: string };
  searchParams: { stops?: string };
}) {
  const bundle = await getBundle(params.code);
  if (!bundle) notFound();
  return <ItineraryView bundle={bundle} stopsQuery={searchParams.stops} />;
}
