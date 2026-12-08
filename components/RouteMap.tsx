"use client";

import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip } from "react-leaflet";
import "leaflet/dist/leaflet.css";

export default function RouteMap({ points }: { points: { name: string; lat: number; lng: number }[] }) {
  const center: [number, number] = points[0] ? [points[Math.floor(points.length / 2)].lat, 18] : [39.2, 18];
  return (
    <MapContainer center={center} zoom={5} scrollWheelZoom={false} style={{ height: "100%", width: "100%" }}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {points.length > 1 && (
        <Polyline
          positions={points.map((p) => [p.lat, p.lng])}
          pathOptions={{ color: "#c24b24", weight: 3 }}
        />
      )}
      {points.map((p, i) => (
        <CircleMarker
          key={`${p.name}-${i}`}
          center={[p.lat, p.lng]}
          radius={9}
          pathOptions={{ color: "#0b4e55", fillColor: "#0f6e78", fillOpacity: 1, weight: 2 }}
        >
          <Tooltip permanent direction="top" offset={[0, -8]}>
            {i + 1}. {p.name}
          </Tooltip>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
