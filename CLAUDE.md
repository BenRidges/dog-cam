# Dog Cam — Claude Code Guide

A two-part project: a lightweight wearable camera for a 3 kg dog, and a Next.js dashboard to view the live stream, recorded clips, and GPS track.

---

## Project structure

```
dog-cam/
├── firmware/               # ESP32-CAM Arduino firmware (PlatformIO)
│   ├── src/
│   │   ├── main.cpp        # WiFi, GPS sender, clip recorder, camera init, loop
│   │   └── config.h        # All user-configurable constants (WiFi, pins, keys)
│   └── platformio.ini
├── web/                    # Next.js 15 dashboard
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx            # Dashboard (battery, GPS, clip count)
│   │   │   ├── live/page.tsx       # MJPEG live stream viewer
│   │   │   ├── clips/page.tsx      # Recorded clip grid (R2 presigned URLs)
│   │   │   ├── map/page.tsx        # GPS track map (Leaflet)
│   │   │   └── api/
│   │   │       ├── gps/route.ts        # POST — receives GPS from ESP32
│   │   │       └── upload-clip/route.ts # POST — receives clip, stores in R2
│   │   ├── components/
│   │   │   ├── Nav.tsx             # Top nav bar
│   │   │   └── GpsMap.tsx          # Client-side Leaflet map component
│   │   └── lib/
│   │       ├── supabase.ts         # Supabase client + TypeScript types
│   │       └── r2.ts               # R2/S3 client + presigned URL helper
│   ├── .env.local.example
│   └── postcss.config.js   # Required for Tailwind v4
└── supabase/
    └── schema.sql          # Run once in Supabase SQL editor to create tables
```

---

## Tech stack

| Layer | Technology |
|---|---|
| Web framework | Next.js 15 (App Router, TypeScript) |
| Styling | Tailwind CSS v4 + PostCSS |
| Database | Supabase (PostgreSQL) |
| Video/file storage | Cloudflare R2 (S3-compatible) |
| Maps | Leaflet + react-leaflet v5 |
| Hosting | Vercel |
| Firmware | Arduino / PlatformIO on AI Thinker ESP32-CAM |
| GPS | Neo-6M module via UART2, parsed with TinyGPSPlus |

---

## Environment variables

Copy `web/.env.local.example` to `web/.env.local` before running locally.

| Variable | Used in | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | client + server | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | client | Public read key |
| `SUPABASE_SERVICE_ROLE_KEY` | API routes only | Write access (never expose client-side) |
| `R2_ACCOUNT_ID` | API routes | Cloudflare account ID |
| `R2_ACCESS_KEY_ID` | API routes | R2 API token key |
| `R2_SECRET_ACCESS_KEY` | API routes | R2 API token secret |
| `R2_BUCKET_NAME` | API routes | R2 bucket name (default: `dog-cam`) |
| `DEVICE_API_KEY` | API routes | Shared secret — must match `DEVICE_API_KEY` in `firmware/src/config.h` |
| `NEXT_PUBLIC_STREAM_URL` | live page | Default MJPEG stream URL (ESP32 local IP or Cloudflare Tunnel URL) |

---

## Web — running locally

```bash
cd web
npm install
npm run dev        # http://localhost:3000
```

Tailwind v4 requires `postcss.config.js` (already present) and `@tailwindcss/postcss` (in devDependencies).

---

## Firmware — flashing the ESP32-CAM

1. Install [PlatformIO](https://platformio.org/) (VS Code extension or CLI)
2. Edit `firmware/src/config.h` — fill in WiFi credentials, `SERVER_HOST`, and `DEVICE_API_KEY`
3. Wire a **FTDI USB-to-serial adapter** to the ESP32-CAM (the board has no USB port):
   - FTDI 5V → ESP32-CAM 5V
   - FTDI GND → ESP32-CAM GND
   - FTDI TX → ESP32-CAM U0R (GPIO3)
   - FTDI RX → ESP32-CAM U0T (GPIO1)
   - **Bridge GPIO0 → GND** to enter flash mode
4. `cd firmware && pio run --target upload`
5. Remove the GPIO0 bridge and press Reset — the board will boot normally
6. Open serial monitor (`pio device monitor`) to see the assigned IP address

### GPS wiring (Neo-6M)

| Neo-6M pin | ESP32-CAM GPIO |
|---|---|
| TX | GPIO 14 (`GPS_RX_PIN`) |
| RX | GPIO 15 (`GPS_TX_PIN`) |
| VCC | 3.3V |
| GND | GND |

---

## Database

Run `supabase/schema.sql` once in the Supabase SQL editor. It creates:
- `gps_points` — lat/lon/speed/altitude/satellites/battery, indexed by `created_at`
- `clips` — clip metadata (actual files live in R2), indexed by `created_at`
- Row-level security: anonymous reads allowed; writes require the service role key

---

## API routes — device authentication

Both `/api/gps` and `/api/upload-clip` require the header:

```
x-api-key: <DEVICE_API_KEY>
```

This shared secret must match between `firmware/src/config.h` and `web/.env.local`.

---

## Live streaming

The ESP32-CAM serves an MJPEG stream at `http://<device-ip>/stream` on the local network. For remote access, run **Cloudflare Tunnel** (`cloudflared`) on a home device (PC, Pi, etc.) and update `NEXT_PUBLIC_STREAM_URL` to the tunnel URL. The stream URL can also be changed at runtime on the Live page without redeploying.

---

## Hardware notes

- Target total weight: **≤ 50 g** (dog weighs 3 kg)
- Board: **AI Thinker ESP32-CAM** — includes OV2640 camera, WiFi, microSD slot
- With PSRAM present: records at VGA (640×480); without: QVGA (320×240)
- Battery percentage is read from GPIO 33 via a voltage divider (assumes LiPo 3.0–4.2 V range)
- Clips are raw MJPEG frames (4-byte length prefix + JPEG data), not a standard container — the web player uses the browser's native `<video>` element
