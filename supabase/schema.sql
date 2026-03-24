-- Run this in Supabase SQL editor: https://supabase.com/dashboard/project/_/sql

-- GPS telemetry from the ESP32
create table if not exists gps_points (
  id          bigserial primary key,
  created_at  timestamptz not null default now(),
  latitude    double precision not null,
  longitude   double precision not null,
  speed_kmh   real,
  altitude_m  real,
  satellites  smallint,
  battery_pct smallint
);

-- Index for time-range queries used on the map page
create index on gps_points (created_at desc);

-- Recorded video clip metadata (actual files live in Cloudflare R2)
create table if not exists clips (
  id           bigserial primary key,
  created_at   timestamptz not null default now(),
  started_at   timestamptz not null default now(),
  r2_key       text not null unique,
  duration_sec integer not null default 0,
  size_bytes   bigint not null default 0,
  thumbnail_key text
);

create index on clips (created_at desc);

-- Row Level Security: allow anonymous reads (public dashboard)
alter table gps_points enable row level security;
alter table clips enable row level security;

create policy "Public read gps_points"
  on gps_points for select using (true);

create policy "Public read clips"
  on clips for select using (true);

-- Writes are done server-side with the service role key, so no insert policy needed for anon.
