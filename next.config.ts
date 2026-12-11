import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

initOpenNextCloudflareForDev();

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

// Keep build/dev tooling out of the Worker bundle (Workers have a hard size limit).
const TOOLING = [
  "node_modules/prisma/**", "node_modules/@prisma/dev/**", "node_modules/@prisma/engines/**", "node_modules/@prisma/studio-core/**",
  "node_modules/@electric-sql/**", "node_modules/wrangler/**", "node_modules/miniflare/**", "node_modules/workerd/**",
  "node_modules/@cloudflare/workerd-*/**", "node_modules/better-sqlite3/**", "node_modules/typescript/**", "node_modules/@typescript/**",
  "node_modules/@tailwindcss/oxide*/**", "node_modules/@img/**", "node_modules/esbuild/**", "node_modules/@esbuild/**", "node_modules/effect/**", "node_modules/next/dist/compiled/@vercel/og/**",
];

const nextConfig: NextConfig = {
  outputFileTracingExcludes: { "*": TOOLING },
  // Images live in Cloudflare R2 and are served from /media/*; they are uploaded already compressed,
  // so Next's image optimizer (which needs extra Cloudflare setup) is switched off.
  images: { unoptimized: true },
  experimental: {
    serverActions: { bodySizeLimit: "2mb" },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
