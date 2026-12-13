"use client";

import dynamic from "next/dynamic";

export const RoutesMap = dynamic(() => import("@/components/map/RouteMap").then((m) => m.RoutesMap), {
  ssr: false,
  loading: () => (
    <div className="map-fallback skel" role="status">
      Loading the map…
    </div>
  ),
});

export const WorldMap = dynamic(() => import("@/components/map/RouteMap").then((m) => m.WorldMap), {
  ssr: false,
  loading: () => (
    <div className="map-fallback skel" role="status">
      Loading the map…
    </div>
  ),
});
