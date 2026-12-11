"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { assertAdmin } from "@/lib/auth";
import { DEFAULT_SETTINGS, type SettingGroup } from "@/lib/settings";
import { SETTINGS_CONFIG } from "@/lib/admin/settings-config";
import { fail, ok, type ActionResult } from "@/lib/result";
import type { Prisma } from "@/generated/prisma/client";

const URL_FIELDS = new Set(["facebook", "instagram", "youtube", "tiktok"]);

export async function saveSettingsAction(group: string, fd: FormData): Promise<ActionResult> {
  try { await assertAdmin("settings"); } catch { return fail("You are not allowed to do that."); }
  if (!(group in SETTINGS_CONFIG)) return fail("Unknown settings group");
  const g = group as SettingGroup;
  const errors: Record<string, string> = {};
  const out: Record<string, unknown> = JSON.parse(JSON.stringify(DEFAULT_SETTINGS[g]));
  for (const sec of SETTINGS_CONFIG[g].sections) {
    for (const f of sec.fields) {
      const path = f.name.split(".");
      let target = out as Record<string, unknown>;
      for (const p of path.slice(0, -1)) target = (target[p] ?? (target[p] = {})) as Record<string, unknown>;
      const key = path[path.length - 1];
      let v: unknown;
      if (f.type === "boolean") v = fd.get(f.name) === "on";
      else if (f.type === "number") {
        const n = Number(fd.get(f.name) || 0);
        if (!Number.isFinite(n) || n < 0) { errors[f.name] = `${f.label}: enter 0 or more`; continue; }
        v = n;
      } else {
        v = String(fd.get(f.name) ?? "").trim().slice(0, f.type === "textarea" ? 2000 : 500);
        if (f.type === "select" && !f.options?.some((o) => o.value === v)) { errors[f.name] = `${f.label}: invalid choice`; continue; }
        if (URL_FIELDS.has(f.name) && v && !/^https?:\/\//i.test(v as string)) { errors[f.name] = `${f.label}: must start with https://`; continue; }
        if ((f.type === "image") && v && !/^(https:\/\/|\/)/.test(v as string)) { errors[f.name] = `${f.label}: invalid image URL`; continue; }
        if (f.name === "number") {
          const digits = (v as string).replace(/\D/g, "");
          if (v && (digits.length < 10 || digits.length > 15)) { errors[f.name] = "WhatsApp number must include the country code (e.g. 923001234567)"; continue; }
          v = digits;
        }
        if (f.name === "email" && v && !/^\S+@\S+\.\S+$/.test(v as string)) { errors[f.name] = "Enter a valid email"; continue; }
        if (f.name === "titleTemplate" && v && !(v as string).includes("%s")) { errors[f.name] = "Title template must contain %s"; continue; }
      }
      target[key] = v;
    }
  }
  if (Object.keys(errors).length) return fail("Please fix the highlighted fields", errors);
  await db.storeSetting.upsert({ where: { key: g }, create: { key: g, value: out as Prisma.InputJsonObject }, update: { value: out as Prisma.InputJsonObject } });
  revalidatePath("/", "layout");
  return ok("Settings saved");
}
