"use client";

import { useEffect, useRef } from "react";
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ROUTES, cityById, legBetween } from "@/lib/catalog";
import { palette, routeColor } from "@/lib/palette";

const TILES = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";
const ATTR = '&copy; <a href="https://www.esri.com/">Esri</a>, HERE, Garmin, USGS, OpenStreetMap contributors';

const DEST_GEO: Record<string, [number, number]> = {
  "puerto-rico": [18.47, -66.11],
  yucatan: [20.21, -87.46],
  dominican: [18.56, -68.37],
  "us-parks": [35.61, -83.55],
  colombia: [10.4, -75.51],
  peru: [-13.16, -72.54],
  "portugal-spain": [38.72, -9.14],
  "southeast-asia": [13.75, 100.5],
  japan: [35.01, 135.77],
  "italy-greece": [41.9, 12.49],
  "south-africa": [-33.96, 18.4],
  patagonia: [-50.47, -73.03],
};

function modeWord(mode: string) {
  const m = mode.toLowerCase();
  const ferry = m.includes("ferry");
  const flight = m.includes("flight") || m.includes("fly");
  const train = m.includes("train");
  if (ferry && flight) return "Ferry / flight";
  if (ferry) return "Ferry";
  if (flight) return "Flight";
  if (train) return "Train";
  return "Transit";
}

function pin(n: number | string, color: string) {
  return L.divIcon({
    className: "pin",
    html: `<span style="background:${color}">${n}</span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function poiIcon(name: string, on: boolean) {
  const safe = name.replace(/</g, "");
  return L.divIcon({
    className: "poi-pin",
    html: `<span class="${on ? "on" : ""}">${safe}</span>`,
    iconSize: [140, 28],
    iconAnchor: [70, 14],
  });
}

function legIcon(label: string, color: string) {
  return L.divIcon({
    className: "legpin",
    html: `<span style="border-color:${color};color:${color}">${label}</span>`,
    iconSize: [96, 24],
    iconAnchor: [48, 12],
  });
}

function FocusPoi({ activeId, pois }: { activeId?: string; pois: { id: string; lat: number; lng: number }[] }) {
  const map = useMap();
  // Pan only when the selection changes. The poi list is rebuilt on every render upstream,
  // so it lives in a ref instead of the dependency list.
  const poisRef = useRef(pois);
  poisRef.current = pois;
  useEffect(() => {
    const hit = poisRef.current.find((p) => p.id === activeId);
    if (hit) map.panTo([hit.lat, hit.lng], { animate: true });
  }, [activeId, map]);
  return null;
}

/** Frames every place on the city map once, with room for the labels that hang off each pin. */
function FitPois({ pois }: { pois: { lat: number; lng: number }[] }) {
  const map = useMap();
  const first = useRef(pois);
  useEffect(() => {
    const pts = first.current.map((p) => L.latLng(p.lat, p.lng));
    if (pts.length < 2) return;
    map.fitBounds(L.latLngBounds(pts), { paddingTopLeft: [40, 40], paddingBottomRight: [120, 40], maxZoom: 15 });
  }, [map]);
  return null;
}

function FitRoute({ activeId }: { activeId: string }) {
  const map = useMap();
  useEffect(() => {
    const route = ROUTES.find((r) => r.id === activeId) || ROUTES[0];
    const pts = route.stops.map((s) => {
      const city = cityById(s.cityId)!;
      return L.latLng(city.lat, city.lng);
    });
    const fit = () => {
      map.invalidateSize();
      map.fitBounds(L.latLngBounds(pts), { padding: [46, 46], maxZoom: 6.5 });
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [activeId, map]);
  return null;
}

function FitWorld() {
  const map = useMap();
  useEffect(() => {
    const bounds = L.latLngBounds(Object.values(DEST_GEO).map(([lat, lng]) => L.latLng(lat, lng)));
    const fit = () => {
      map.invalidateSize();
      map.fitBounds(bounds, { padding: [28, 28] });
    };
    fit();
    // The map shares a row with the price ladder, so its size settles after first paint.
    const observer = new ResizeObserver(fit);
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}

export function RoutesMap({ activeId, onSelect }: { activeId: string; onSelect: (id: string) => void }) {
  const ordered = [...ROUTES].sort((a, b) => (a.id === activeId ? 1 : b.id === activeId ? -1 : 0));
  return (
    <MapContainer center={[40.2, 16.5]} zoom={5} zoomSnap={0.25} scrollWheelZoom={false} style={{ height: "100%", width: "100%" }}>
      <TileLayer attribution={ATTR} url={TILES} />
      <FitRoute activeId={activeId} />
      {ordered.map((route) => {
        const color = routeColor(route.id);
        const active = route.id === activeId;
        const positions = route.stops.map((s) => {
          const city = cityById(s.cityId)!;
          return [city.lat, city.lng] as [number, number];
        });
        return (
          <Polyline
            key={active ? `${route.id}-draw` : route.id}
            positions={positions}
            pathOptions={{
              color: active ? color : palette.stone,
              weight: active ? 6 : 2,
              opacity: active ? 1 : 0.55,
              className: active ? "route-draw" : "",
            }}
            eventHandlers={{ click: () => onSelect(route.id) }}
          />
        );
      })}
      {(ROUTES.find((r) => r.id === activeId)?.stops || []).map((stop, index) => {
        const city = cityById(stop.cityId)!;
        const color = routeColor(activeId);
        return (
          <Marker key={`${activeId}-${stop.cityId}`} position={[city.lat, city.lng]} icon={pin(index + 1, color)} zIndexOffset={500}>
            <Tooltip>{city.name}</Tooltip>
          </Marker>
        );
      })}
      {(ROUTES.find((r) => r.id === activeId)?.stops || []).slice(1).map((stop, index) => {
        const stops = ROUTES.find((r) => r.id === activeId)!.stops;
        const prev = stops[index];
        const city = cityById(stop.cityId)!;
        const from = cityById(prev.cityId)!;
        const leg = legBetween(prev.cityId, stop.cityId);
        const color = routeColor(activeId);
        if (!leg) return null;
        return (
          <Marker
            key={from.id + city.id}
            position={[(from.lat + city.lat) / 2, (from.lng + city.lng) / 2]}
            icon={legIcon(modeWord(leg.mode), color)}
            zIndexOffset={400}
          >
            <Tooltip>
              {from.name} to {city.name}: {leg.mode}. {leg.time}. About {leg.cost}.
            </Tooltip>
          </Marker>
        );
      })}
    </MapContainer>
  );
}

export function CityMap({
  lat,
  lng,
  name,
  pois = [],
  activeId,
  onPick,
}: {
  lat: number;
  lng: number;
  name: string;
  pois?: { id: string; name: string; lat: number; lng: number }[];
  activeId?: string;
  onPick?: (id: string) => void;
}) {
  return (
    <MapContainer center={[lat, lng]} zoom={13} scrollWheelZoom={false} style={{ height: "100%", width: "100%" }}>
      <TileLayer attribution={ATTR} url={TILES} />
      <FocusPoi activeId={activeId} pois={pois} />
      <FitPois pois={pois} />
      {pois.length === 0 && (
        <Marker position={[lat, lng]} icon={pin("●", palette.seaDeep)}>
          <Tooltip permanent>{name}</Tooltip>
        </Marker>
      )}
      {pois.map((p) => (
        <Marker
          key={p.id}
          position={[p.lat, p.lng]}
          icon={poiIcon(p.name, p.id === activeId)}
          zIndexOffset={p.id === activeId ? 800 : 200}
          eventHandlers={{ click: () => onPick?.(p.id) }}
        />
      ))}
    </MapContainer>
  );
}

export function WorldMap({
  selected,
  onSelect,
  labels,
}: {
  selected: string;
  onSelect: (id: string) => void;
  labels: Record<string, string>;
}) {
  return (
    <MapContainer
      center={[20, 10]}
      zoom={2}
      scrollWheelZoom={false}
      style={{ height: "100%", width: "100%" }}
      minZoom={1}
      zoomSnap={0.25}
      worldCopyJump
    >
      <TileLayer attribution={ATTR} url={TILES} />
      <FitWorld />
      {Object.entries(DEST_GEO).map(([id, [lat, lng]]) => {
        const on = id === selected;
        return (
          <Marker
            key={id}
            position={[lat, lng]}
            icon={pin(on ? "●" : "", on ? palette.sea : palette.inkSoft)}
            zIndexOffset={on ? 600 : 100}
            eventHandlers={{ click: () => onSelect(id) }}
          >
            <Tooltip>{labels[id] || id}</Tooltip>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
