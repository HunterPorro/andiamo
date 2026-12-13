import type { Metadata } from "next";
import { RouteFinder } from "@/components/routes/RouteFinder";

export const metadata: Metadata = {
  title: "Routes through Italy and Greece | Andiamo",
  description: "Hundreds of group trip routes through Italy and the Greek islands, on a map, with per-person price ranges.",
};

export default function RoutesPage() {
  return <RouteFinder />;
}
