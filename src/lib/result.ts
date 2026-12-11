export type ActionResult = { ok: boolean; message?: string; errors?: Record<string, string>; id?: string; redirectTo?: string };
export const ok = (message?: string, extra: Partial<ActionResult> = {}): ActionResult => ({ ok: true, message, ...extra });
export const fail = (message: string, errors?: Record<string, string>): ActionResult => ({ ok: false, message, errors });
export function zodErrors(err: { issues: { path: PropertyKey[]; message: string }[] }): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of err.issues) {
    const k = i.path.map(String).join(".") || "_";
    if (!out[k]) out[k] = i.message;
  }
  return out;
}
