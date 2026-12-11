"use client";
import { createContext, useContext, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Upload, X } from "lucide-react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/result";
import type { FieldSpec } from "@/lib/admin/field-types";

const ErrCtx = createContext<Record<string, string>>({});

export function ActionForm({ action, children, submitLabel = "Save", className = "space-y-5", stay = false, footer, resetOnSuccess = false }: {
  action: (fd: FormData) => Promise<ActionResult>;
  children: React.ReactNode; submitLabel?: string; className?: string; stay?: boolean; footer?: React.ReactNode; resetOnSuccess?: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  return (
    <ErrCtx.Provider value={errors}>
      <form
        className={className}
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const fd = new FormData(form);
          start(async () => {
            const r = await action(fd);
            setErrors(r.errors ?? {});
            if (!r.ok) {
              toast.error(r.message ?? "Please check the form");
              return;
            }
            toast.success(r.message ?? "Saved");
            if (resetOnSuccess) form.reset();
            if (r.redirectTo && !stay) router.push(r.redirectTo);
            router.refresh();
          });
        }}
      >
        {children}
        {Object.keys(errors).length > 0 && (
          <ul role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{Object.entries(errors).map(([k, v]) => <li key={k}>• {v}</li>)}</ul>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : submitLabel}</button>
          {footer}
        </div>
      </form>
    </ErrCtx.Provider>
  );
}

export function ConfirmButton({ action, label = "Delete", confirm = "Are you sure? This cannot be undone.", className = "text-sm font-medium text-red-700 hover:underline", redirectTo }: {
  action: () => Promise<ActionResult>; label?: string; confirm?: string; className?: string; redirectTo?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} className={className} onClick={() => {
      if (!window.confirm(confirm)) return;
      start(async () => {
        const r = await action();
        if (r.ok) { toast.success(r.message ?? "Done"); if (redirectTo) router.push(redirectTo); router.refresh(); } else toast.error(r.message ?? "Failed");
      });
    }}>{pending ? "…" : label}</button>
  );
}

export function QuickButton({ action, label, className = "rounded-md border border-line px-3 py-1.5 text-xs font-semibold hover:border-burgundy hover:text-burgundy" }: {
  action: () => Promise<ActionResult>; label: string; className?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} className={className} onClick={() => start(async () => {
      const r = await action();
      if (r.ok) { if (r.message) toast.success(r.message); router.refresh(); } else toast.error(r.message ?? "Failed");
    })}>{pending ? "…" : label}</button>
  );
}

export async function uploadImage(file: File): Promise<{ url: string; publicId: string }> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Upload failed");
  return json;
}

export function ImageField({ name, label, defaultValue = "", help }: { name: string; label: string; defaultValue?: string | null; help?: string }) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  return (
    <div>
      <span className="label">{label}</span>
      <input type="hidden" name={name} value={url} />
      <div className="flex items-start gap-3">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-cream text-xs text-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : "No image"}
        </div>
        <div className="space-y-2">
          <label className="btn-outline !min-h-10 cursor-pointer !px-4 text-xs">
            <Upload size={14} /> {busy ? "Uploading…" : url ? "Replace" : "Upload"}
            <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={busy} onChange={async (e) => {
              const f = e.target.files?.[0]; if (!f) return;
              setBusy(true);
              try { const r = await uploadImage(f); setUrl(r.url); toast.success("Image uploaded"); } catch (err) { toast.error((err as Error).message); }
              setBusy(false); e.target.value = "";
            }} />
          </label>
          {url && <button type="button" onClick={() => setUrl("")} className="flex items-center gap-1 text-xs text-red-700"><X size={12} /> Remove</button>}
          <input type="text" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="…or paste an image URL" className="input !min-h-9 !text-xs" aria-label={`${label} URL`} />
        </div>
      </div>
      {help && <p className="mt-1 text-xs text-muted">{help}</p>}
    </div>
  );
}

export function Field({ spec, value }: { spec: FieldSpec; value?: unknown }) {
  const errors = useContext(ErrCtx);
  const err = errors[spec.name];
  const id = `f-${spec.name}`;
  const wrap = (child: React.ReactNode) => (
    <div className={spec.full || spec.type === "textarea" || spec.type === "image" ? "md:col-span-2" : ""}>
      {child}
      {spec.help && <p className="mt-1 text-xs text-muted">{spec.help}</p>}
      {err && <p className="field-error">{err}</p>}
    </div>
  );
  if (spec.type === "image") return wrap(<ImageField name={spec.name} label={spec.label} defaultValue={value as string} />);
  if (spec.type === "boolean")
    return wrap(<label className="flex min-h-11 items-center gap-2 text-sm font-medium"><input type="checkbox" name={spec.name} defaultChecked={!!value} className="h-4 w-4 accent-[#780d29]" /> {spec.label}</label>);
  const label = <label htmlFor={id} className="label">{spec.label}{spec.required && <span className="text-red-600"> *</span>}</label>;
  if (spec.type === "textarea") return wrap(<>{label}<textarea id={id} name={spec.name} rows={spec.rows ?? 5} defaultValue={(value as string) ?? ""} placeholder={spec.placeholder} className="input" /></>);
  if (spec.type === "select")
    return wrap(<>{label}<select id={id} name={spec.name} defaultValue={(value as string) ?? ""} className="input">{!spec.required && <option value="">— None —</option>}{spec.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></>);
  if (spec.type === "color")
    return wrap(<>{label}<div className="flex gap-2"><input type="color" aria-label={`${spec.label} picker`} defaultValue={(value as string) || "#780d29"} onChange={(e) => { const t = document.getElementById(id) as HTMLInputElement | null; if (t) t.value = e.target.value; }} className="h-11 w-14 rounded border border-line" /><input id={id} name={spec.name} defaultValue={(value as string) ?? ""} placeholder="#780D29" className="input" /></div></>);
  const val = spec.type === "tags" ? (Array.isArray(value) ? (value as string[]).join(", ") : typeof value === "string" ? value.split(",").join(", ") : "") : (value as string | number | null | undefined) ?? "";
  const htmlType = spec.type === "datetime" ? "datetime-local" : spec.type === "number" || spec.type === "decimal" ? "number" : spec.type === "email" ? "email" : spec.type === "password" ? "password" : "text";
  return wrap(<>{label}<input id={id} name={spec.name} type={htmlType} step={spec.type === "decimal" ? "0.01" : undefined} min={spec.min} defaultValue={val as string} placeholder={spec.placeholder ?? (spec.type === "tags" ? "comma, separated" : undefined)} className="input" /></>);
}

export function FieldGrid({ specs, values }: { specs: FieldSpec[]; values: Record<string, unknown> }) {
  return <div className="grid gap-4 md:grid-cols-2">{specs.map((s) => <Field key={s.name} spec={s} value={values[s.name]} />)}</div>;
}
