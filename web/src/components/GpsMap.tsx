"use client";

import { useEffect, useRef } from "react";
import type { GpsPoint } from "@/lib/supabase";

type Props = {
  points: Pick<GpsPoint, "id" | "created_at" | "latitude" | "longitude" | "speed_kmh">[];
};

export default function GpsMap({ points }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mapRef.current || points.length === 0) return;

    // Dynamically import Leaflet to avoid SSR issues
    import("leaflet").then((L) => {
      import("leaflet/dist/leaflet.css");

      // Fix default icon paths broken by webpack
      delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      const center: [number, number] = [
        points[points.length - 1].latitude,
        points[points.length - 1].longitude,
      ];

      const map = L.map(mapRef.current!).setView(center, 16);

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
      }).addTo(map);

      // Draw the path
      const latlngs: [number, number][] = points.map((p) => [
        p.latitude,
        p.longitude,
      ]);
      L.polyline(latlngs, { color: "#3b82f6", weight: 3 }).addTo(map);

      // Start marker
      L.circleMarker(latlngs[0], {
        radius: 6,
        color: "#22c55e",
        fillColor: "#22c55e",
        fillOpacity: 1,
      })
        .bindTooltip("Start")
        .addTo(map);

      // End marker (current/last position)
      L.marker(latlngs[latlngs.length - 1])
        .bindPopup(
          `Last seen<br/>${new Date(points[points.length - 1].created_at).toLocaleTimeString()}`
        )
        .addTo(map)
        .openPopup();

      return () => map.remove();
    });
  }, [points]);

  if (points.length === 0) {
    return (
      <div className="bg-gray-900 border border-gray-800 rounded-xl h-96 flex items-center justify-center text-gray-500">
        No GPS data in the last 24 hours
      </div>
    );
  }

  return (
    <div
      ref={mapRef}
      className="rounded-xl overflow-hidden border border-gray-800"
      style={{ height: "500px" }}
    />
  );
}
