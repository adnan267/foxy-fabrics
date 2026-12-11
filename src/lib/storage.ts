import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/** Cloudflare R2 bucket bound as `MEDIA` (see wrangler.jsonc). Images are served by /media/[...key]. */
function bucket(): R2Bucket | null {
  try {
    return ((getCloudflareContext().env as unknown as { MEDIA?: R2Bucket }).MEDIA) ?? null;
  } catch {
    return null;
  }
}
export const storageReady = () => bucket() !== null;

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };

export async function uploadImageToR2(data: ArrayBuffer, contentType: string, folder = "uploads"): Promise<{ url: string; publicId: string }> {
  const b = bucket();
  if (!b) throw new Error("R2 bucket binding MEDIA is missing");
  const ext = EXT[contentType];
  if (!ext) throw new Error("Unsupported image type");
  const rand = crypto.randomUUID().replace(/-/g, "");
  const key = `${folder}/${new Date().getUTCFullYear()}/${rand}.${ext}`;
  await b.put(key, data, { httpMetadata: { contentType, cacheControl: "public, max-age=31536000, immutable" } });
  return { url: `/media/${key}`, publicId: key };
}

/** Delete an image stored in R2. Best effort; ignores keys that are not ours. */
export async function deleteImage(publicId?: string | null) {
  const b = bucket();
  if (!publicId || !b || publicId.includes("..")) return;
  try {
    await b.delete(publicId);
  } catch {
    /* best effort */
  }
}
