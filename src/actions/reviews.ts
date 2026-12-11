"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { fail, ok, zodErrors, type ActionResult } from "@/lib/result";

const schema = z.object({
  productId: z.string().min(1),
  name: z.string().trim().min(2, "Enter your name").max(60),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  rating: z.number().int().min(1, "Choose a rating").max(5),
  title: z.string().trim().max(80).optional().or(z.literal("")),
  body: z.string().trim().min(10, "Please write at least 10 characters").max(1500),
});

export async function submitReviewAction(input: unknown): Promise<ActionResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail("Please fix the highlighted fields", zodErrors(parsed.error));
  if (!(await rateLimit(`review:${await clientIp()}`, 5, 3600))) return fail("Too many reviews submitted. Try again later.");
  const d = parsed.data;
  const product = await db.product.findFirst({ where: { id: d.productId, isActive: true }, select: { id: true } });
  if (!product) return fail("Product not found");
  const user = await getCurrentUser();
  const purchased = await db.orderItem.findFirst({
    where: {
      productId: d.productId,
      order: { status: "DELIVERED", OR: [{ email: d.email }, ...(user ? [{ userId: user.id }] : [])] },
    },
    select: { id: true },
  });
  await db.review.create({
    data: {
      productId: d.productId,
      userId: user?.id ?? null,
      customerName: d.name,
      customerEmail: d.email,
      rating: d.rating,
      title: d.title || null,
      body: d.body,
      verifiedPurchase: !!purchased,
      status: "PENDING",
    },
  });
  return ok("Thank you! Your review will appear after approval.");
}
