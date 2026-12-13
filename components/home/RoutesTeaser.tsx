"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { cityById } from "@/lib/catalog";
import { moneyRange, nightsWord } from "@/lib/logic";
import { ALL_ROUTES, filterRoutes, type PlannedRoute } from "@/lib/routes";
import { RouteStripMini } from "@/components/explore/RouteStrip";

const FinderMap = dynamic(() => import("@/components/map/FinderMap").then((m) => m.FinderMap), {
  ssr: false,
  loading: () => <div className="finder-map-wait" />,
});

function pick(): { label: string; route: PlannedRoute }[] {
  const first = (r: PlannedRoute[]) => r[0];
  const picks = [
    { label: "Cheapest week", route: first(filterRoutes({ tier: "mid", length: 7, scope: "both" })) },
    {
      label: "Ten nights, both countries",
      route: first(filterRoutes({ tier: "mid", length: 10, scope: "both", include: ["rome", "florence", "naxos"] })),
    },
    {
      label: "The big loop",
      route: first(filterRoutes({ tier: "mid", length: 14, scope: "both", include: ["amalfi", "santorini"], sort: "islands" })),
    },
    { label: "Islands only", route: first(filterRoutes({ tier: "mid", length: 10, scope: "greece", sort: "islands" })) },
  ];
  return picks.filter((p) => p.route);
}

function cover(route: PlannedRoute) {
  const islands = route.stops.filter((s) => cityById(s.cityId)?.country === "Greece" && s.cityId !== "athens");
  return cityById((islands[islands.length - 1] || route.stops[0]).cityId)!;
}

/** The home page's way into the route finder: the map, and four trips you can open from it. */
export function RoutesTeaser() {
  const router = useRouter();
  const picks = useMemo(pick, []);
  const [active, setActive] = useState(picks[1]?.route.id || picks[0]?.route.id);
  const route = picks.find((p) => p.route.id === active)?.route || null;

  return (
    <div className="teaser">
      <div className="teaser-map">
        <FinderMap
          quiet
          routes={picks.map((p) => p.route)}
          active={route}
          framed={null}
          include={[]}
          onCity={() => router.push("/routes")}
        />
      </div>
      <div className="teaser-side">
        <ul>
          {picks.map(({ label, route: r }) => {
            const c = cover(r);
            return (
              <li key={r.id}>
                <Link
                  href={`/routes?r=${r.id}`}
                  className={r.id === active ? "tcard on" : "tcard"}
                  onPointerEnter={() => setActive(r.id)}
                  onFocus={() => setActive(r.id)}
                >
                  <span className="tcard-photo">
                    <Image src={c.image} alt="" fill sizes="88px" />
                  </span>
                  <span className="tcard-body">
                    <small>{label}</small>
                    <strong>{r.name}</strong>
                    <RouteStripMini stops={r.stops} />
                    <span>
                      {nightsWord(r.nights)}, <b>{moneyRange(r.price.mid)}</b> a person
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <Link className="btn primary teaser-all" href="/routes">
          See all {ALL_ROUTES.length} routes on the map
        </Link>
      </div>
    </div>
  );
}
