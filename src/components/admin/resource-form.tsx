"use client";
import Link from "next/link";
import { ActionForm, ConfirmButton, FieldGrid } from "./form";
import { deleteResourceAction, saveResourceAction } from "@/actions/admin/resource";
import type { FieldSpec } from "@/lib/admin/field-types";

export function ResourceForm({ resourceKey, id, fields, values, canDelete = true }: { resourceKey: string; id: string | null; fields: FieldSpec[]; values: Record<string, unknown>; canDelete?: boolean }) {
  return (
    <ActionForm
      action={saveResourceAction.bind(null, resourceKey, id)}
      submitLabel={id ? "Save changes" : "Create"}
      footer={<>
        <Link href={`/admin/${resourceKey}`} className="btn-outline">Cancel</Link>
        {id && canDelete && <span className="ml-auto"><ConfirmButton action={deleteResourceAction.bind(null, resourceKey, id)} redirectTo={`/admin/${resourceKey}`} /></span>}
      </>}
    >
      <FieldGrid specs={fields} values={values} />
    </ActionForm>
  );
}
