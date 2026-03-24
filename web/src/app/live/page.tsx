"use client";

import { useState } from "react";

// The ESP32-CAM serves an MJPEG stream at /stream on its local IP.
// When at home, use the local IP directly.
// When remote, use your Cloudflare Tunnel URL.
const DEFAULT_STREAM_URL =
  process.env.NEXT_PUBLIC_STREAM_URL ?? "http://192.168.1.100/stream";

export default function LivePage() {
  const [streamUrl, setStreamUrl] = useState(DEFAULT_STREAM_URL);
  const [input, setInput] = useState(streamUrl);
  const [error, setError] = useState(false);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Live Stream</h1>

      <div className="flex gap-2 mb-4">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white"
          placeholder="Stream URL"
        />
        <button
          onClick={() => {
            setStreamUrl(input);
            setError(false);
          }}
          className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm"
        >
          Connect
        </button>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden aspect-video flex items-center justify-center">
        {error ? (
          <div className="text-center text-gray-500">
            <p className="text-lg mb-2">Stream unavailable</p>
            <p className="text-sm">
              Make sure the ESP32-CAM is powered on and connected to WiFi.
            </p>
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={streamUrl}
            alt="Live dog cam stream"
            className="w-full h-full object-contain"
            onError={() => setError(true)}
          />
        )}
      </div>

      <p className="text-xs text-gray-500 mt-3">
        The ESP32-CAM streams MJPEG on <code>/stream</code>. When away from home,
        replace the URL with your Cloudflare Tunnel address.
      </p>
    </div>
  );
}
