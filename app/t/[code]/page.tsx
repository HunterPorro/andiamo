import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TripStudio } from "@/components/trip/TripStudio";
import { feePercent } from "@/lib/affiliate";
import { getBundle } from "@/lib/store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({ params }: { params: { code: string } }): Promise<Metadata> {
  const bundle = await getBundle(params.code);
  if (!bundle) return { title: "Trip not found · Andiamo" };
  const title = `${bundle.trip.name} · Andiamo`;
  const description = `Join ${bundle.trip.name}. ${bundle.members.length} ${bundle.members.length === 1 ? "person" : "people"} planning early June 2027.`;
  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function TripPage({
  params,
  searchParams,
}: {
  params: { code: string };
  searchParams: { tab?: string; view?: string; demoPay?: string; pool?: string; member?: string };
}) {
  const bundle = await getBundle(params.code);
  if (!bundle) notFound();
  return (
    <TripStudio
      bundle={bundle}
      initialTab={searchParams.tab || "group"}
      initialView={searchParams.view}
      feePercent={feePercent()}
      paymentsLive={Boolean(process.env.STRIPE_SECRET_KEY?.trim())}
      payReturn={{
        demo: searchParams.demoPay === "1",
        pool: searchParams.pool,
        member: searchParams.member,
      }}
    />
  );
}
