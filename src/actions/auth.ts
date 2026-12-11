"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession, hashPassword, verifyPassword } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { CART_COOKIE } from "@/lib/cart";
import { fail, ok, zodErrors, type ActionResult } from "@/lib/result";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  password: z.string().min(8, "Use at least 8 characters").max(100),
});
const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password").max(100),
});

async function adoptGuestData(userId: string) {
  const token = (await cookies()).get(CART_COOKIE)?.value;
  if (!token) return;
  await db.cart.updateMany({ where: { token, userId: null }, data: { userId } });
  const guest = await db.wishlist.findMany({ where: { guestToken: token } });
  for (const w of guest) {
    try {
      await db.wishlist.update({ where: { id: w.id }, data: { userId, guestToken: null } });
    } catch {
      await db.wishlist.delete({ where: { id: w.id } }).catch(() => {});
    }
  }
}

export async function registerAction(input: unknown): Promise<ActionResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return fail("Please fix the highlighted fields", zodErrors(parsed.error));
  if (!(await rateLimit(`register:${await clientIp()}`, 8, 3600))) return fail("Too many attempts. Please try again later.");
  const d = parsed.data;
  if (await db.user.findUnique({ where: { email: d.email } })) return fail("An account with this email already exists", { email: "Email already registered" });
  const user = await db.user.create({
    data: { name: d.name, email: d.email, phone: d.phone || null, passwordHash: await hashPassword(d.password), type: "CUSTOMER" },
  });
  await createSession(user.id);
  await adoptGuestData(user.id);
  return ok("Account created", { redirectTo: "/account" });
}

export async function loginAction(input: unknown): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return fail("Please fix the highlighted fields", zodErrors(parsed.error));
  const { email, password } = parsed.data;
  const ip = await clientIp();
  if (!(await rateLimit(`login:${ip}:${email}`, 8, 900))) return fail("Too many login attempts. Try again in 15 minutes.");
  const user = await db.user.findUnique({ where: { email } });
  // Same message for unknown email / wrong password / inactive account.
  if (!user || !user.isActive || !(await verifyPassword(password, user.passwordHash))) return fail("Incorrect email or password");
  if (user.type === "STAFF") return fail("Please sign in from the admin login page.");
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await createSession(user.id);
  await adoptGuestData(user.id);
  return ok("Welcome back", { redirectTo: "/account" });
}

export async function adminLoginAction(input: unknown): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return fail("Enter your email and password", zodErrors(parsed.error));
  const { email, password } = parsed.data;
  const ip = await clientIp();
  if (!(await rateLimit(`admin-login:${ip}`, 10, 900)) || !(await rateLimit(`admin-login:${email}`, 6, 900))) {
    return fail("Too many login attempts. Try again in 15 minutes.");
  }
  const user = await db.user.findUnique({ where: { email } });
  if (!user || user.type !== "STAFF" || !user.isActive || !(await verifyPassword(password, user.passwordHash))) {
    return fail("Incorrect email or password");
  }
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await createSession(user.id);
  return ok("Signed in", { redirectTo: "/admin" });
}

export async function logoutAction(): Promise<ActionResult> {
  await destroySession();
  return ok("Signed out", { redirectTo: "/" });
}
