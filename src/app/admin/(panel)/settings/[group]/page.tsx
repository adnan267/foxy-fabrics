import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getSettings, type SettingGroup } from "@/lib/settings";
import { SETTINGS_CONFIG } from "@/lib/admin/settings-config";
import { PageHeader, Card } from "@/components/admin/ui";
import { ActionForm, Field } from "@/components/admin/form";
import { saveSettingsAction } from "@/actions/admin/settings";

export const dynamic = "force-dynamic";

export default async function SettingsPage({ params }: { params: Promise<{ group: string }> }) {
  await requireAdmin("settings");
  const { group } = await params;
  if (!(group in SETTINGS_CONFIG)) notFound();
  const cfg = SETTINGS_CONFIG[group as SettingGroup];
  const settings = (await getSettings())[group as SettingGroup] as Record<string, unknown>;
  const get = (path: string) => path.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), settings);
  return (
    <>
      <PageHeader title={cfg.title} subtitle={cfg.subtitle} action={group === "shipping" ? <Link href="/admin/shipping-zones" className="btn-outline">Manage shipping zones</Link> : undefined} />
      <ActionForm action={saveSettingsAction.bind(null, group)} stay submitLabel="Save settings">
        {cfg.sections.map((s, i) => (
          <Card key={i}>
            {s.title && <h2 className="text-base font-bold">{s.title}</h2>}
            {s.hint && <p className="mb-3 text-xs text-gray-500">{s.hint}</p>}
            <div className="mt-3 grid gap-4 md:grid-cols-2">{s.fields.map((f) => <Field key={f.name} spec={f} value={get(f.name)} />)}</div>
          </Card>
        ))}
      </ActionForm>
    </>
  );
}
