import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { parseList } from "@/lib/list";
import { PERMISSIONS } from "@/lib/permissions";
import { Badge, Card, PageHeader, fmtDate } from "@/components/admin/ui";
import { ActionForm, ConfirmButton, QuickButton } from "@/components/admin/form";
import { createAdminUserAction, deleteAdminUserAction, deleteRoleAction, saveRoleAction, toggleAdminUserAction, updateAdminUserAction } from "@/actions/admin/user";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const { user: me } = await requireAdmin("users");
  const [users, roles] = await Promise.all([
    db.user.findMany({ where: { type: "STAFF" }, orderBy: { createdAt: "asc" }, include: { role: true } }),
    db.adminRole.findMany({ orderBy: { createdAt: "asc" }, include: { _count: { select: { users: true } } } }),
  ]);
  const roleOpts = roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>);
  return (
    <>
      <PageHeader title="Admin Users & Roles" subtitle="Control who can sign in to /admin and what they can change. Permissions are enforced on the server." />
      <h2 className="mb-3 text-lg font-bold">Admin users</h2>
      <div className="space-y-3">
        {users.map((u) => (
          <Card key={u.id}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div><b>{u.name}</b> <span className="text-sm text-gray-500">{u.email}</span>{u.id === me.id && <span className="ml-2"><Badge tone="purple">You</Badge></span>}
                <p className="text-xs text-gray-400">{u.lastLoginAt ? `Last login ${fmtDate(u.lastLoginAt)}` : "Never logged in"}</p></div>
              <div className="flex items-center gap-3">{u.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="red">Inactive</Badge>}
                {u.id !== me.id && <QuickButton label={u.isActive ? "Deactivate" : "Activate"} action={toggleAdminUserAction.bind(null, u.id, !u.isActive)} />}
                {u.id !== me.id && <ConfirmButton action={deleteAdminUserAction.bind(null, u.id)} confirm="Delete this admin user?" />}</div>
            </div>
            <ActionForm action={updateAdminUserAction.bind(null, u.id)} stay submitLabel="Update" className="grid items-end gap-3 md:grid-cols-[1fr_1fr_1fr_auto]">
              <div><label className="label">Name</label><input name="name" defaultValue={u.name} className="input" /></div>
              <div><label className="label">Role</label><select name="roleId" defaultValue={u.roleId ?? ""} className="input">{roleOpts}</select></div>
              <div><label className="label">New password (optional)</label><input name="password" type="password" autoComplete="new-password" placeholder="Min 10 characters" className="input" /></div>
            </ActionForm>
          </Card>
        ))}
      </div>
      <Card className="mt-4">
        <h3 className="mb-3 font-bold">Add admin user</h3>
        <ActionForm action={createAdminUserAction} resetOnSuccess stay submitLabel="Create user" className="grid items-end gap-3 md:grid-cols-5">
          <div><label className="label">Name</label><input name="name" required className="input" /></div>
          <div><label className="label">Email</label><input name="email" type="email" required className="input" /></div>
          <div><label className="label">Password</label><input name="password" type="password" required minLength={10} autoComplete="new-password" className="input" /></div>
          <div><label className="label">Role</label><select name="roleId" required className="input">{roleOpts}</select></div>
        </ActionForm>
      </Card>

      <h2 className="mb-3 mt-10 text-lg font-bold">Roles</h2>
      <div className="space-y-3">
        {roles.map((r) => {
          const locked = parseList(r.permissionsCsv).includes("*");
          return (
            <details key={r.id} className="rounded-xl border border-gray-200 bg-white shadow-sm">
              <summary className="flex cursor-pointer items-center justify-between p-4"><span><b>{r.name}</b> <span className="text-sm text-gray-500">· {r._count.users} user(s)</span>{r.description && <span className="block text-xs text-gray-400">{r.description}</span>}</span>{locked && <Badge tone="purple">Full access</Badge>}</summary>
              <div className="border-t border-gray-100 p-4">
                {locked ? <p className="text-sm text-gray-500">Super Admin has access to everything and cannot be edited.</p> : (
                  <ActionForm action={saveRoleAction.bind(null, r.id)} stay submitLabel="Save role" footer={!r.isSystem && <span className="ml-auto"><ConfirmButton action={deleteRoleAction.bind(null, r.id)} label="Delete role" confirm="Delete this role?" /></span>}>
                    <div className="grid gap-3 md:grid-cols-2"><div><label className="label">Name</label><input name="name" defaultValue={r.name} className="input" /></div><div><label className="label">Description</label><input name="description" defaultValue={r.description ?? ""} className="input" /></div></div>
                    <div className="grid gap-2 sm:grid-cols-2">{PERMISSIONS.map((p) => <label key={p.key} className="flex items-center gap-2 text-sm"><input type="checkbox" name="permissions" value={p.key} defaultChecked={parseList(r.permissionsCsv).includes(p.key)} className="accent-[#780d29]" />{p.label}</label>)}</div>
                  </ActionForm>
                )}
              </div>
            </details>
          );
        })}
      </div>
      <Card className="mt-4">
        <h3 className="mb-3 font-bold">Create a role</h3>
        <ActionForm action={saveRoleAction.bind(null, null)} resetOnSuccess stay submitLabel="Create role">
          <div className="grid gap-3 md:grid-cols-2"><div><label className="label">Name</label><input name="name" required className="input" /></div><div><label className="label">Description</label><input name="description" className="input" /></div></div>
          <div className="grid gap-2 sm:grid-cols-2">{PERMISSIONS.map((p) => <label key={p.key} className="flex items-center gap-2 text-sm"><input type="checkbox" name="permissions" value={p.key} className="accent-[#780d29]" />{p.label}</label>)}</div>
        </ActionForm>
      </Card>
    </>
  );
}
