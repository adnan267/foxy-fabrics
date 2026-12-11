import { parseList } from "@/lib/list";
import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { hasPermission, type Permission } from "@/lib/permissions";

export const SESSION_COOKIE = "ff_session";
const SESSION_DAYS = 14;

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET must be set (min 32 characters)");
  return new TextEncoder().encode(s);
}

export const hashPassword = (pw: string) => bcrypt.hash(pw, 12);
export const verifyPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

export async function createSession(userId: string) {
  const token = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secret());
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

async function readUserId(): Promise<string | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return typeof payload.uid === "string" ? payload.uid : null;
  } catch {
    return null;
  }
}

/** Current user (fresh from DB on every request so role/permission changes apply immediately). */
export const getCurrentUser = cache(async () => {
  const uid = await readUserId();
  if (!uid) return null;
  const user = await db.user.findUnique({ where: { id: uid }, include: { role: true } });
  if (!user || !user.isActive) return null;
  return user;
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Server-side authorization for the admin area. Call at the top of every admin page and action. */
export async function requireAdmin(permission?: Permission) {
  const user = await getCurrentUser();
  if (!user || user.type !== "STAFF") redirect("/admin/login");
  const perms = parseList(user.role?.permissionsCsv);
  if (permission && !hasPermission(perms, permission)) redirect("/admin?denied=1");
  return { user, permissions: perms };
}

/** Same as requireAdmin but throws instead of redirecting (for API routes / actions returning JSON). */
export async function assertAdmin(permission: Permission) {
  const user = await getCurrentUser();
  if (!user || user.type !== "STAFF") throw new Error("UNAUTHORIZED");
  if (!hasPermission(parseList(user.role?.permissionsCsv), permission)) throw new Error("FORBIDDEN");
  return user;
}
