import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Use service role key server-side so ESP32 can write without auth
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const API_KEY = process.env.DEVICE_API_KEY!;

export async function POST(req: NextRequest) {
  // Simple shared-secret auth — the ESP32 sends this header
  if (req.headers.get("x-api-key") !== API_KEY) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { latitude, longitude, speed_kmh, altitude_m, satellites, battery_pct } = body;

  if (latitude == null || longitude == null) {
    return NextResponse.json({ error: "latitude and longitude required" }, { status: 400 });
  }

  const { error } = await supabase.from("gps_points").insert({
    latitude,
    longitude,
    speed_kmh: speed_kmh ?? null,
    altitude_m: altitude_m ?? null,
    satellites: satellites ?? null,
    battery_pct: battery_pct ?? null,
  });

  if (error) {
    console.error("Supabase insert error:", error);
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
