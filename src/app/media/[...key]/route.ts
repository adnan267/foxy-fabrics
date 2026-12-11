import { getCloudflareContext } from "@opennextjs/cloudflare";

export const dynamic = "force-dynamic";

/** Public read-only proxy for images stored in the R2 bucket. */
export async function GET(req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key: parts } = await params;
  const key = parts.map(decodeURIComponent).join("/");
  if (key.includes("..") || key.startsWith("/")) return new Response("Not found", { status: 404 });
  const bucket = (getCloudflareContext().env as unknown as { MEDIA?: R2Bucket }).MEDIA;
  if (!bucket) return new Response("Storage not configured", { status: 503 });
  const obj = await bucket.get(key);
  if (!obj) return new Response("Not found", { status: 404 });
  const etag = obj.httpEtag;
  if (req.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers: { ETag: etag } });
  const type = obj.httpMetadata?.contentType;
  // Only ever serve images from this route, and never let the browser sniff another type.
  if (!type || !type.startsWith("image/")) return new Response("Not found", { status: 404 });
  return new Response(obj.body, {
    headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable", ETag: etag, "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox" },
  });
}
