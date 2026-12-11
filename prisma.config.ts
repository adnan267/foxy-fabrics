import { defineConfig } from "prisma/config";

// Used only for `prisma generate` / `prisma validate`.
// The database lives in Cloudflare D1; migrations are plain SQL in ./migrations (applied with wrangler).
export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: { url: process.env.LOCAL_DB_URL ?? "file:./.local/dev.db" },
});
