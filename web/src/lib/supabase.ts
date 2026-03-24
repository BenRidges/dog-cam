import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type GpsPoint = {
  id: number;
  created_at: string;
  latitude: number;
  longitude: number;
  speed_kmh: number | null;
  altitude_m: number | null;
  satellites: number | null;
  battery_pct: number | null;
};

export type Clip = {
  id: number;
  created_at: string;
  r2_key: string;
  duration_sec: number;
  size_bytes: number;
  thumbnail_key: string | null;
  started_at: string;
};
