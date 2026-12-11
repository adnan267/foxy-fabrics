"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertAdmin, hashPassword } from "@/lib/auth";
import { PERMISSIONS } from "@/lib/permissions";
import { parseList, toCsv } from "@/lib/list";
import { fail, ok, zodErrors, type ActionResult } from "@/lib/result";

const PERM_KEYS = new Set<string>(PERMISSIONS.map((p) => p.key));
const pw = z.string().min(10, "Password must be at least 10 characters").max(128);

async function guard() { try { return await assertAdmin("users"); } catch { return null; } }

/** Would removing super-admin power from this user leave the store with no active super admin? */
async function isLastSuperAdmin(userId: string) {
  const staff = await db.user.findMany({ where: { type: "STAFF", isActive: true }, select: { id: true, role: { select: { permissionsCsv: true } } } });
  const supers = staff.filter((u) => parseList(u.role?.permissionsCsv).includes("*"));
  return supers.length === 1 && supers[0].id === userId;
}

export async function createAdminUserAction(fd: FormData): Promise<ActionResult> {
  if (!(await guard())) return fail("You are not allowed to do that.");
  const p = z.object({ name: z.string().trim().min(2, "Name is required").max(80), email: z.string().trim().toLowerCase().email("Enter a valid email"), password: pw, roleId: z.string().min(1, "Choose a role") }).safeParse(Object.fromEntries(fd));
  if (!p.success) return fail("Please fix the highlighted fields", zodErrors(p.error));
  const role = await db.adminRole.findUnique({ where: { id: p.data.roleId } });
  if (!role) return fail("Role not found", { roleId: "Role not found" });
  if (await db.user.findUnique({ where: { email: p.data.email } })) return fail("That email is already registered", { email: "Email already in use" });
  await db.user.create({ data: { name: p.data.name, email: p.data.email, passwordHash: await hashPassword(p.data.password), type: "STAFF", roleId: role.id } });
  revalidatePath("/admin/users");
  return ok("Admin user created");
}

export async function updateAdminUserAction(id: string, fd: FormData): Promise<ActionResult> {
  const me = await guard();
  if (!me) return fail("You are not allowed to do that.");
  const p = z.object({ name: z.string().trim().min(2).max(80), roleId: z.string().min(1, "Choose a role"), password: z.string().optional() }).safeParse(Object.fromEntries(fd));
  if (!p.success) return fail("Please fix the form", zodErrors(p.error));
  const target = await db.user.findFirst({ where: { id, type: "STAFF" }, include: { role: true } });
  if (!target) return fail("User not found");
  const role = await db.adminRole.findUnique({ where: { id: p.data.roleId } });
  if (!role) return fail("Role not found");
  if (parseList(target.role?.permissionsCsv).includes("*") && !parseList(role.permissionsCsv).includes("*") && (await isLastSuperAdmin(id))) return fail("You cannot remove the last Super Admin.");
  const data: { name: string; roleId: string; passwordHash?: string } = { name: p.data.name, roleId: role.id };
  if (p.data.password) {
    const v = pw.safeParse(p.data.password);
    if (!v.success) return fail(v.error.issues[0].message, { password: v.error.issues[0].message });
    data.passwordHash = await hashPassword(p.data.password);
  }
  await db.user.update({ where: { id }, data });
  revalidatePath("/admin/users");
  return ok("User updated");
}

export async function toggleAdminUserAction(id: string, active: boolean): Promise<ActionResult> {
  const me = await guard();
  if (!me) return fail("You are not allowed to do that.");
  if (id === me.id) return fail("You cannot deactivate your own account.");
  if (!active && (await isLastSuperAdmin(id))) return fail("You cannot deactivate the last Super Admin.");
  const r = await db.user.updateMany({ where: { id, type: "STAFF" }, data: { isActive: active } });
  revalidatePath("/admin/users");
  return r.count ? ok(active ? "User activated" : "User deactivated") : fail("User not found");
}

export async function deleteAdminUserAction(id: string): Promise<ActionResult> {
  const me = await guard();
  if (!me) return fail("You are not allowed to do that.");
  if (id === me.id) return fail("You cannot delete your own account.");
  if (await isLastSuperAdmin(id)) return fail("You cannot delete the last Super Admin.");
  try { await db.user.deleteMany({ where: { id, type: "STAFF" } }); } catch { return fail("This user has linked records. Deactivate instead."); }
  revalidatePath("/admin/users");
  return ok("User deleted");
}

export async function saveRoleAction(id: string | null, fd: FormData): Promise<ActionResult> {
  if (!(await guard())) return fail("You are not allowed to do that.");
  const p = z.object({ name: z.string().trim().min(2, "Name is required").max(60), description: z.string().trim().max(200).optional() }).safeParse(Object.fromEntries(fd));
  if (!p.success) return fail("Please fix the form", zodErrors(p.error));
  const perms = fd.getAll("permissions").map(String).filter((k) => PERM_KEYS.has(k));
  if (perms.length === 0) return fail("Select at least one permission", { permissions: "Select at least one permission" });
  try {
    if (id) {
      const role = await db.adminRole.findUnique({ where: { id } });
      if (!role) return fail("Role not found");
      if (parseList(role.permissionsCsv).includes("*")) return fail("The Super Admin role cannot be edited.");
      await db.adminRole.update({ where: { id }, data: { name: p.data.name, description: p.data.description || null, permissionsCsv: toCsv(perms) } });
    } else {
      await db.adminRole.create({ data: { name: p.data.name, description: p.data.description || null, permissionsCsv: toCsv(perms) } });
    }
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return fail("A role with that name already exists", { name: "Name already used" });
    return fail("Could not save the role.");
  }
  revalidatePath("/admin/users");
  return ok("Role saved");
}

export async function deleteRoleAction(id: string): Promise<ActionResult> {
  if (!(await guard())) return fail("You are not allowed to do that.");
  const role = await db.adminRole.findUnique({ where: { id }, include: { _count: { select: { users: true } } } });
  if (!role) return fail("Role not found");
  if (role.isSystem || parseList(role.permissionsCsv).includes("*")) return fail("System roles cannot be deleted.");
  if (role._count.users > 0) return fail("Reassign the users of this role first.");
  await db.adminRole.delete({ where: { id } });
  revalidatePath("/admin/users");
  return ok("Role deleted");
}
