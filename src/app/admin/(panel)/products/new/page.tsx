import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/product-form";

export default async function NewProductPage() {
  await requireAdmin("products");
  const cats = await db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  return (<><PageHeader title="New product" /><ProductForm id={null} categories={cats.map((c) => ({ value: c.id, label: c.name }))} values={{ stockStatus: "IN_STOCK", stockQuantity: 0, regularPrice: "" }} /></>);
}
