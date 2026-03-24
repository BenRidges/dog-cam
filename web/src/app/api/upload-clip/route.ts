import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { r2, BUCKET } from "@/lib/r2";
import { randomUUID } from "crypto";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const API_KEY = process.env.DEVICE_API_KEY!;

export async function POST(req: NextRequest) {
  if (req.headers.get("x-api-key") !== API_KEY) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const contentType = req.headers.get("content-type") ?? "video/avi";
  const durationSec = Number(req.headers.get("x-duration-sec") ?? 0);
  const startedAt = req.headers.get("x-started-at") ?? new Date().toISOString();

  const buffer = Buffer.from(await req.arrayBuffer());
  const key = `clips/${new Date().toISOString().slice(0, 10)}/${randomUUID()}.avi`;

  // Upload to Cloudflare R2
  await r2.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    })
  );

  // Record metadata in Supabase
  const { error } = await supabase.from("clips").insert({
    r2_key: key,
    duration_sec: durationSec,
    size_bytes: buffer.byteLength,
    started_at: startedAt,
  });

  if (error) {
    console.error("Supabase insert error:", error);
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, key });
}

// Allow larger payloads for video uploads (up to 50MB)
export const config = {
  api: { bodyParser: false },
};
