import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// No incremental cache bucket: every storefront page reads live data from D1,
// so nothing needs ISR. (Add an R2 incremental cache later if you want to cache pages.)
export default defineCloudflareConfig({});
