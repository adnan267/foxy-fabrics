import { NextResponse } from "next/server";
import { assertAdmin } from "@/lib/auth";
import { storageReady, uploadImageToR2 } from "@/lib/storage";
import { rateLimit } from "@/lib/rate-limit";

const MAX_BYTES = 8 * 1024 * 1024;

/** Verify real file type from magic bytes (the browser-supplied MIME type is not trusted). */
function sniff(b: Buffer): string | null {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "image/webp";
  if (b.subarray(4, 8).toString() === "ftyp" && /avif|avis/.test(b.subarray(8, 12).toString())) return "image/avif";
  return null;
}

export async function POST(req: Request) {
  try {
    const user = await assertAdmin("dashboard");
    if (!(await rateLimit(`upload:${user.id}`, 120, 3600))) return NextResponse.json({ error: "Upload limit reached. Try again later." }, { status: 429 });
  } catch (e) {
    return NextResponse.json({ error: "Not authorized" }, { status: (e as Error).message === "FORBIDDEN" ? 403 : 401 });
  }
  if (!storageReady()) return NextResponse.json({ error: "Image storage (R2 bucket MEDIA) is not configured. See README." }, { status: 503 });
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Image is larger than 8 MB" }, { status: 413 });
  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniff(buf);
  if (!mime) return NextResponse.json({ error: "Only JPG, PNG, WebP or AVIF images are allowed" }, { status: 415 });
  try {
    return NextResponse.json(await uploadImageToR2(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer, mime));
  } catch (e) {
    console.error("[upload]", e);
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 502 });
  }
}
