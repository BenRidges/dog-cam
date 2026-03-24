import { supabase } from "@/lib/supabase";
import Link from "next/link";

export const revalidate = 30;

export default async function Dashboard() {
  const { data: latestGps } = await supabase
    .from("gps_points")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  const { count: clipCount } = await supabase
    .from("clips")
    .select("*", { count: "exact", head: true });

  const { data: latestClip } = await supabase
    .from("clips")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {/* Battery */}
        <StatCard
          label="Battery"
          value={
            latestGps?.battery_pct != null
              ? `${latestGps.battery_pct}%`
              : "—"
          }
          sub={latestGps ? `Updated ${formatAge(latestGps.created_at)}` : "No data"}
          color={batteryColor(latestGps?.battery_pct)}
        />

        {/* GPS */}
        <StatCard
          label="Last Location"
          value={
            latestGps
              ? `${latestGps.latitude.toFixed(5)}, ${latestGps.longitude.toFixed(5)}`
              : "—"
          }
          sub={
            latestGps?.speed_kmh != null
              ? `${latestGps.speed_kmh.toFixed(1)} km/h · ${latestGps.satellites ?? "?"} sats`
              : "No GPS fix"
          }
          color="text-blue-400"
        />

        {/* Clips */}
        <StatCard
          label="Clips recorded"
          value={clipCount != null ? String(clipCount) : "—"}
          sub={
            latestClip
              ? `Last: ${formatAge(latestClip.created_at)}`
              : "No clips yet"
          }
          color="text-purple-400"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <QuickLink
          href="/live"
          title="Live Stream"
          description="Watch your dog in real-time via the MJPEG stream"
        />
        <QuickLink
          href="/clips"
          title="Recorded Clips"
          description="Browse and download saved video clips from Cloudflare R2"
        />
        <QuickLink
          href="/map"
          title="GPS Map"
          description="See where your dog has been today on an interactive map"
        />
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string;
  sub: string;
  color: string;
}) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
      <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">{label}</p>
      <p className={`text-xl font-bold ${color}`}>{value}</p>
      <p className="text-xs text-gray-500 mt-1">{sub}</p>
    </div>
  );
}

function QuickLink({
  href,
  title,
  description,
}: {
  href: string;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="bg-gray-900 border border-gray-800 rounded-xl p-4 hover:border-gray-600 transition-colors block"
    >
      <p className="font-semibold mb-1">{title}</p>
      <p className="text-sm text-gray-400">{description}</p>
    </Link>
  );
}

function batteryColor(pct: number | null | undefined) {
  if (pct == null) return "text-gray-400";
  if (pct > 50) return "text-green-400";
  if (pct > 20) return "text-yellow-400";
  return "text-red-400";
}

function formatAge(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  return `${Math.floor(mins / 60)}h ago`;
}
