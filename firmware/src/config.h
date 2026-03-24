#pragma once

// ── WiFi ────────────────────────────────────────────────────────────────────
#define WIFI_SSID       "your-wifi-ssid"
#define WIFI_PASSWORD   "your-wifi-password"

// ── Server ──────────────────────────────────────────────────────────────────
// Your Vercel deployment URL (or local dev URL for testing)
#define SERVER_HOST     "your-app.vercel.app"
#define SERVER_PORT     443
#define USE_HTTPS       true
#define DEVICE_API_KEY  "super-secret-key"   // must match .env.local

// ── GPS (Neo-6M via UART2) ───────────────────────────────────────────────────
#define GPS_RX_PIN      14    // ESP32 GPIO receiving GPS TX
#define GPS_TX_PIN      15    // ESP32 GPIO transmitting to GPS RX (rarely needed)
#define GPS_BAUD        9600

// ── Recording ───────────────────────────────────────────────────────────────
#define CLIP_DURATION_SEC   60      // record 60-second clips
#define GPS_INTERVAL_MS     10000   // send GPS every 10 seconds

// ── Camera (AI Thinker ESP32-CAM pinout) ────────────────────────────────────
#define PWDN_GPIO_NUM   32
#define RESET_GPIO_NUM  -1
#define XCLK_GPIO_NUM    0
#define SIOD_GPIO_NUM   26
#define SIOC_GPIO_NUM   27
#define Y9_GPIO_NUM     35
#define Y8_GPIO_NUM     34
#define Y7_GPIO_NUM     39
#define Y6_GPIO_NUM     36
#define Y5_GPIO_NUM     21
#define Y4_GPIO_NUM     19
#define Y3_GPIO_NUM     18
#define Y2_GPIO_NUM      5
#define VSYNC_GPIO_NUM  25
#define HREF_GPIO_NUM   23
#define PCLK_GPIO_NUM   22
