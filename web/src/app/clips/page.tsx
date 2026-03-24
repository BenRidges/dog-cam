import { supabase } from "@/lib/supabase";
import { getPresignedUrl } from "@/lib/r2";
import { formatDistanceToNow } from "date-fns";

export const revalidate = 60;

export default async function ClipsPage() {
  const { data: clips, error } = await supabase
    .from("clips")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return <p className="text-red-400">Failed to load clips: {error.message}</p>;
  }

  // Pre-sign each video URL (valid for 1 hour)
  const clipsWithUrls = await Promise.all(
    (clips ?? []).map(async (clip) => ({
      ...clip,
      videoUrl: await getPresignedUrl(clip.r2_key),
      thumbnailUrl: clip.thumbnail_key
        ? await getPresignedUrl(clip.thumbnail_key)
        : null,
    }))
  );

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Recorded Clips</h1>

      {clipsWithUrls.length === 0 && (
        <p className="text-gray-500">No clips yet. They will appear here once the ESP32-CAM uploads them.</p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {clipsWithUrls.map((clip) => (
          <div
            key={clip.id}
            className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden"
          >
            <video
              src={clip.videoUrl}
              poster={clip.thumbnailUrl ?? undefined}
              controls
              className="w-full aspect-video bg-black"
            />
            <div className="p-3">
              <p className="text-sm font-medium">
                {formatDistanceToNow(new Date(clip.created_at), {
                  addSuffix: true,
                })}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {clip.duration_sec}s · {formatBytes(clip.size_bytes)}
              </p>
              <a
                href={clip.videoUrl}
                download
                className="inline-block mt-2 text-xs text-blue-400 hover:text-blue-300"
              >
                Download
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
