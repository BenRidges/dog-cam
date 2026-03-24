#include <Arduino.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <esp_camera.h>
#include <HardwareSerial.h>
#include <TinyGPSPlus.h>
#include "esp_camera.h"
#include "camera_index.h"
#include "config.h"

// ── Globals ──────────────────────────────────────────────────────────────────
TinyGPSPlus gps;
HardwareSerial gpsSerial(2);  // UART2

// Battery voltage divider is on GPIO 33 on AI Thinker boards
static float readBatteryPct() {
  int raw = analogRead(33);
  float voltage = raw * (3.3f / 4095.0f) * 2.0f;  // ×2 for divider
  // LiPo: 4.2V = 100%, 3.0V = 0%
  float pct = (voltage - 3.0f) / (4.2f - 3.0f) * 100.0f;
  return constrain(pct, 0.0f, 100.0f);
}

// ── GPS sender ───────────────────────────────────────────────────────────────
static void sendGps() {
  if (!gps.location.isValid()) return;

  WiFiClientSecure client;
  client.setInsecure();  // For production, pin the cert instead

  HTTPClient http;
  String url = String("https://") + SERVER_HOST + "/api/gps";
  http.begin(client, url);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-api-key", DEVICE_API_KEY);

  char body[256];
  snprintf(body, sizeof(body),
    "{\"latitude\":%.6f,\"longitude\":%.6f,\"speed_kmh\":%.1f,"
    "\"altitude_m\":%.1f,\"satellites\":%d,\"battery_pct\":%d}",
    gps.location.lat(),
    gps.location.lng(),
    gps.speed.kmph(),
    gps.altitude.meters(),
    (int)gps.satellites.value(),
    (int)readBatteryPct()
  );

  int code = http.POST(body);
  if (code != 200) {
    Serial.printf("[GPS] POST failed: %d\n", code);
  }
  http.end();
}

// ── Clip uploader ─────────────────────────────────────────────────────────────
// Collects JPEG frames into a simple MJPEG container and uploads to the server.
// The server stores the file in Cloudflare R2 and writes metadata to Supabase.
static void recordAndUploadClip() {
  const int FRAME_COUNT = CLIP_DURATION_SEC * 10;  // ~10 fps
  const size_t MAX_SIZE = 4 * 1024 * 1024;         // 4 MB buffer (uses PSRAM)

  uint8_t *buf = (uint8_t *)ps_malloc(MAX_SIZE);
  if (!buf) {
    Serial.println("[REC] ps_malloc failed");
    return;
  }

  size_t total = 0;
  String startedAt = "";

  // Write a minimal AVI header placeholder (we'll fix lengths at the end)
  // For simplicity we use a raw MJPEG stream: each frame preceded by 4-byte length
  Serial.printf("[REC] Recording %d frames...\n", FRAME_COUNT);

  for (int i = 0; i < FRAME_COUNT && total < MAX_SIZE - 65536; i++) {
    camera_fb_t *fb = esp_camera_fb_get();
    if (!fb) continue;

    if (i == 0) {
      // Record start time for metadata
      struct tm timeinfo;
      getLocalTime(&timeinfo);
      char ts[32];
      strftime(ts, sizeof(ts), "%Y-%m-%dT%H:%M:%SZ", &timeinfo);
      startedAt = String(ts);
    }

    // 4-byte frame length + JPEG data
    buf[total++] = (fb->len >> 24) & 0xFF;
    buf[total++] = (fb->len >> 16) & 0xFF;
    buf[total++] = (fb->len >> 8) & 0xFF;
    buf[total++] = fb->len & 0xFF;
    memcpy(buf + total, fb->buf, fb->len);
    total += fb->len;

    esp_camera_fb_return(fb);
    delay(100);  // ~10 fps
  }

  Serial.printf("[REC] Captured %zu bytes, uploading...\n", total);

  WiFiClientSecure client;
  client.setInsecure();
  HTTPClient http;

  String url = String("https://") + SERVER_HOST + "/api/upload-clip";
  http.begin(client, url);
  http.addHeader("Content-Type", "video/x-msvideo");
  http.addHeader("x-api-key", DEVICE_API_KEY);
  http.addHeader("x-duration-sec", String(CLIP_DURATION_SEC));
  http.addHeader("x-started-at", startedAt);
  http.setTimeout(30000);

  int code = http.POST(buf, total);
  Serial.printf("[REC] Upload result: %d\n", code);
  http.end();

  free(buf);
}

// ── Camera setup ──────────────────────────────────────────────────────────────
static bool initCamera() {
  camera_config_t config;
  config.ledc_channel = LEDC_CHANNEL_0;
  config.ledc_timer   = LEDC_TIMER_0;
  config.pin_d0       = Y2_GPIO_NUM;
  config.pin_d1       = Y3_GPIO_NUM;
  config.pin_d2       = Y4_GPIO_NUM;
  config.pin_d3       = Y5_GPIO_NUM;
  config.pin_d4       = Y6_GPIO_NUM;
  config.pin_d5       = Y7_GPIO_NUM;
  config.pin_d6       = Y8_GPIO_NUM;
  config.pin_d7       = Y9_GPIO_NUM;
  config.pin_xclk     = XCLK_GPIO_NUM;
  config.pin_pclk     = PCLK_GPIO_NUM;
  config.pin_vsync    = VSYNC_GPIO_NUM;
  config.pin_href     = HREF_GPIO_NUM;
  config.pin_sccb_sda = SIOD_GPIO_NUM;
  config.pin_sccb_scl = SIOC_GPIO_NUM;
  config.pin_pwdn     = PWDN_GPIO_NUM;
  config.pin_reset    = RESET_GPIO_NUM;
  config.xclk_freq_hz = 20000000;
  config.pixel_format = PIXFORMAT_JPEG;

  if (psramFound()) {
    config.frame_size   = FRAMESIZE_VGA;   // 640×480
    config.jpeg_quality = 12;
    config.fb_count     = 2;
  } else {
    config.frame_size   = FRAMESIZE_QVGA;  // 320×240
    config.jpeg_quality = 15;
    config.fb_count     = 1;
  }

  return esp_camera_init(&config) == ESP_OK;
}

// ── Arduino setup ─────────────────────────────────────────────────────────────
void setup() {
  Serial.begin(115200);
  gpsSerial.begin(GPS_BAUD, SERIAL_8N1, GPS_RX_PIN, GPS_TX_PIN);

  if (!initCamera()) {
    Serial.println("Camera init failed! Halting.");
    while (true) delay(1000);
  }

  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.printf("\nConnected! IP: %s\n", WiFi.localIP().toString().c_str());

  // Sync time via NTP (needed for clip timestamps)
  configTime(0, 0, "pool.ntp.org");

  // Start the camera stream server (provided by ESP32 Arduino camera library)
  startCameraServer();
  Serial.printf("Stream at: http://%s/stream\n", WiFi.localIP().toString().c_str());
}

// ── Arduino loop ──────────────────────────────────────────────────────────────
void loop() {
  static unsigned long lastGps  = 0;
  static unsigned long lastClip = 0;

  // Feed GPS parser
  while (gpsSerial.available()) {
    gps.encode(gpsSerial.read());
  }

  unsigned long now = millis();

  if (now - lastGps >= GPS_INTERVAL_MS) {
    lastGps = now;
    sendGps();
  }

  if (now - lastClip >= (unsigned long)CLIP_DURATION_SEC * 1000UL) {
    lastClip = now;
    recordAndUploadClip();
  }

  delay(10);
}
