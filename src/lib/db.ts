import { PrismaClient } from "@/generated/prisma/client";
import { PrismaD1 } from "@prisma/adapter-d1";
import { getCloudflareContext } from "@opennextjs/cloudflare";

type D1Binding = ConstructorParameters<typeof PrismaD1>[0];

// One PrismaClient per D1 binding object (Workers may reuse the isolate between requests).
const clients = new WeakMap<object, PrismaClient>();

function getClient(): PrismaClient {
  const { env } = getCloudflareContext();
  const binding = (env as unknown as { DB?: D1Binding }).DB;
  if (!binding) throw new Error("D1 binding `DB` is missing. Check wrangler.jsonc (d1_databases).");
  let client = clients.get(binding);
  if (!client) {
    client = new PrismaClient({ adapter: new PrismaD1(binding) });
    clients.set(binding, client);
  }
  return client;
}

// Lazy proxy so importing this module never touches the database (keeps `next build` DB-free).
export const db = new Proxy({} as PrismaClient, {
  get(_t, prop) {
    return Reflect.get(getClient() as object, prop);
  },
});
