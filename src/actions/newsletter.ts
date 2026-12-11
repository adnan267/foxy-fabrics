"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { fail, ok, type ActionResult } from "@/lib/result";

export async function subscribeAction(input: unknown): Promise<ActionResult> {
  const parsed = z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email address") }).safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid email");
  if (!(await rateLimit(`newsletter:${await clientIp()}`, 6, 3600))) return fail("Too many attempts. Please try again later.");
  await db.newsletterSubscriber.upsert({
    where: { email: parsed.data.email },
    create: { email: parsed.data.email },
    update: { isActive: true },
  });
  return ok("Thank you for subscribing!");
}
