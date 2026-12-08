import { TripStudio } from "@/components/TripStudio";
import { getBundle } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function Home({ searchParams }: { searchParams: { tab?: string } }) {
  const bundle = getBundle("nova27");
  if (!bundle) return null;
  return <TripStudio bundle={bundle} initialTab={searchParams.tab || "group"} />;
}
