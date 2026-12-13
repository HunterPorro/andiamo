"use client";

import { useEffect, useRef } from "react";
import { MapContainer, Marker, Polyline, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { CITIES, cityById } from "@/lib/catalog";
import type { PlannedRoute } from "@/lib/routes";

const TILES = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";
const ATTR = '&copy; <a href="https://www.esri.com/">Esri</a>, HERE, Garmin, USGS, OpenStreetMap contributors';

/** Name labels that sit beside each stop; the side flips for the cities that crowd each other. */
const LEFT = new Set(["paros", "milos", "cinque", "athens"]);

function cityIcon(name: string, state: "idle" | "must" | "on", order: number | null, left: boolean) {
  const safe = name.replace(/</g, "");
  const dot = order ? `<b>${order}</b>` : "<b></b>";
  return L.divIcon({
    className: `fpin ${state}${left ? " left" : ""}`,
    html: `${dot}<span>${safe}</span>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function points(route: PlannedRoute) {
  return route.stops.map((s) => {
    const city = cityById(s.cityId)!;
    return [city.lat, city.lng] as [number, number];
  });
}

function Frame({ route }: { route: PlannedRoute | null }) {
  const map = useMap();
  const first = useRef(true);
  useEffect(() => {
    const pts = route ? points(route) : CITIES.map((c) => [c.lat, c.lng] as [number, number]);
    const bounds = L.latLngBounds(pts);
    const wide = map.getContainer().clientWidth > 600;
    const opts = {
      paddingTopLeft: (wide ? [120, 40] : [24, 24]) as L.PointTuple,
      paddingBottomRight: (wide ? [110, 40] : [56, 30]) as L.PointTuple,
      maxZoom: 7.5,
    };
    map.invalidateSize();
    if (first.current) map.fitBounds(bounds, opts);
    else map.flyToBounds(bounds, { ...opts, duration: 0.6 });
    first.current = false;
    const observer = new ResizeObserver(() => {
      map.invalidateSize();
      map.fitBounds(bounds, opts);
    });
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [route, map]);
  return null;
}

/**
 * The finder's map: every stop is always on it and can be clicked to require it. The routes in
 * the list show as faint lines; the one you point at or open is drawn on top, numbered.
 */
export function FinderMap({
  routes,
  active,
  framed,
  include,
  onCity,
  quiet = false,
  routeOnly = false,
}: {
  routes: PlannedRoute[];
  active: PlannedRoute | null;
  /** The route the map zooms to. Hover draws a line without moving the map. */
  framed: PlannedRoute | null;
  include: string[];
  onCity: (id: string) => void;
  /** On the home page the map sits in the scroll, so it must not grab the wheel or a swipe. */
  quiet?: boolean;
  /** Show only the active route's stops, as on a trip's plan. */
  routeOnly?: boolean;
}) {
  const order = new Map(active ? active.stops.map((s, i) => [s.cityId, i + 1] as const) : []);
  return (
    <MapContainer
      center={[39.5, 18.5]}
      zoom={5}
      zoomSnap={0.25}
      scrollWheelZoom={!quiet}
      dragging={!quiet}
      touchZoom={!quiet}
      doubleClickZoom={!quiet}
      zoomControl={false}
      style={{ height: "100%", width: "100%" }}
    >
      <TileLayer attribution={ATTR} url={TILES} />
      <Frame route={framed} />
      {routes.map((route) => (
        <Polyline
          key={route.id}
          positions={points(route)}
          interactive={false}
          pathOptions={{ color: "#15233a", weight: 1.5, opacity: active ? 0.08 : 0.16 }}
        />
      ))}
      {active && (
        <>
          <Polyline
            key={`${active.id}-halo`}
            positions={points(active)}
            interactive={false}
            pathOptions={{ color: "#ffffff", weight: 9, opacity: 0.9, className: "route-draw halo", lineCap: "round", lineJoin: "round" }}
          />
          <Polyline
            key={`${active.id}-line`}
            positions={points(active)}
            interactive={false}
            pathOptions={{ color: "#1d5bb8", weight: 4, opacity: 1, className: "route-draw", lineCap: "round", lineJoin: "round" }}
          />
        </>
      )}
      {CITIES.filter((city) => !routeOnly || order.has(city.id)).map((city) => {
        const n = order.get(city.id) || null;
        const state = n ? "on" : include.includes(city.id) ? "must" : "idle";
        return (
          <Marker
            key={`${city.id}-${state}-${n}`}
            position={[city.lat, city.lng]}
            icon={cityIcon(city.name, state, n, LEFT.has(city.id))}
            keyboard={!routeOnly}
            interactive={!routeOnly}
            title={include.includes(city.id) ? `${city.name}: required. Click to drop.` : `Only show routes through ${city.name}`}
            eventHandlers={{ click: () => onCity(city.id) }}
          />
        );
      })}
    </MapContainer>
  );
}
