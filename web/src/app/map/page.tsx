import { supabase } from "@/lib/supabase";
import GpsMap from "@/components/GpsMap";

export const revalidate = 30;

export default async function MapPage() {
  // Last 24 hours of GPS points
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const { data: points, error } = await supabase
    .from("gps_points")
    .select("id, created_at, latitude, longitude, speed_kmh")
    .gte("created_at", since)
    .order("created_at", { ascending: true });

  if (error) {
    return <p className="text-red-400">Failed to load GPS data: {error.message}</p>;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">GPS Map</h1>
      <p className="text-sm text-gray-400 mb-4">
        Showing the last 24 hours · {points?.length ?? 0} points
      </p>
      <GpsMap points={points ?? []} />
    </div>
  );
}
