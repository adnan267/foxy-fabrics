import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/** Keep a promise alive after the response is sent (Workers cancel un-awaited work otherwise). */
export function runInBackground(p: Promise<unknown>) {
  const safe = p.catch((e) => console.error("[background]", e));
  try {
    getCloudflareContext().ctx.waitUntil(safe);
  } catch {
    void safe;
  }
}
