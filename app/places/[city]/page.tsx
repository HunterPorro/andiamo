import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlaceGuide } from "@/components/places/PlaceGuide";
import { CITIES, cityById } from "@/lib/catalog";

export function generateStaticParams() {
  return CITIES.map((c) => ({ city: c.id }));
}

export function generateMetadata({ params }: { params: { city: string } }): Metadata {
  const city = cityById(params.city);
  if (!city) return { title: "Places" };
  return {
    title: `${city.name}, for a group`,
    description: city.blurb,
  };
}

export default function PlacePage({ params }: { params: { city: string } }) {
  const city = cityById(params.city);
  if (!city) notFound();
  return <PlaceGuide cityId={city.id} />;
}
