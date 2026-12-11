import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatPrice, toNum } from "@/lib/money";
import { Badge, Empty, PageHeader, Pager, TableWrap, Td, Th } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/form";
import { deleteProductAction } from "@/actions/admin/product";
import type { Prisma } from "@/generated/prisma/client";

export const dynamic = "force-dynamic";
const PER = 25;

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  await requireAdmin("products");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.ProductWhereInput = {};
  if (sp.q) where.OR = [{ name: { contains: sp.q } }, { sku: { contains: sp.q } }];
  if (sp.status === "active") where.isActive = true;
  if (sp.status === "draft") where.isActive = false;
  const [total, rows] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER, take: PER, include: { images: { orderBy: { sortOrder: "asc" }, take: 1 }, variants: { select: { stockQuantity: true } }, categories: { select: { name: true } } } }),
  ]);
  return (
    <>
      <PageHeader title="Products" action={<Link href="/admin/products/new" className="btn-primary">+ Add product</Link>} />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Search name or SKU" aria-label="Search" className="input max-w-xs" />
        <select name="status" defaultValue={sp.status ?? ""} aria-label="Status" className="input max-w-[10rem]"><option value="">All</option><option value="active">Published</option><option value="draft">Draft</option></select>
        <button className="btn-outline">Filter</button>
      </form>
      {rows.length === 0 ? <Empty>No products found.</Empty> : (
        <TableWrap>
          <thead className="bg-gray-50"><tr><Th /><Th>Product</Th><Th>Categories</Th><Th>Price</Th><Th>Stock</Th><Th>Status</Th><Th className="text-right">Actions</Th></tr></thead>
          <tbody className="divide-y divide-gray-100">{rows.map((p) => {
            const stock = p.variants.length ? p.variants.reduce((s, v) => s + v.stockQuantity, 0) : p.stockQuantity;
            return (
              <tr key={p.id} className="hover:bg-gray-50">
                <Td>{/* eslint-disable-next-line @next/next/no-img-element */}{p.images[0] ? <img src={p.images[0].url} alt="" className="h-12 w-12 rounded object-cover" /> : <span className="flex h-12 w-12 items-center justify-center rounded bg-gray-100 text-[10px] text-gray-400">No img</span>}</Td>
                <Td><Link href={`/admin/products/${p.id}`} className="font-semibold hover:text-burgundy">{p.name}</Link>{p.sku && <p className="text-xs text-gray-400">{p.sku}</p>}</Td>
                <Td className="text-gray-500">{p.categories.map((c) => c.name).join(", ") || "—"}</Td>
                <Td>{toNum(p.regularPrice) > 0 ? <>{formatPrice(p.salePrice ?? p.regularPrice)}{p.salePrice && <span className="ml-1 text-xs text-gray-400 line-through">{formatPrice(p.regularPrice)}</span>}</> : <Badge tone="amber">No price</Badge>}</Td>
                <Td>{p.stockStatus === "OUT_OF_STOCK" || stock <= 0 ? <Badge tone="red">Out</Badge> : stock <= 5 ? <Badge tone="amber">{stock} left</Badge> : stock}</Td>
                <Td>{p.isActive ? <Badge tone="green">Published</Badge> : <Badge>Draft</Badge>}{p.isFeatured && <span className="ml-1"><Badge tone="purple">Featured</Badge></span>}</Td>
                <Td className="text-right"><div className="flex items-center justify-end gap-3"><Link href={`/admin/products/${p.id}`} className="text-sm font-semibold text-burgundy hover:underline">Edit</Link><ConfirmButton action={deleteProductAction.bind(null, p.id)} confirm="Delete this product permanently?" /></div></Td>
              </tr>
            );
          })}</tbody>
        </TableWrap>
      )}
      <Pager base="/admin/products" page={page} pages={Math.ceil(total / PER)} params={{ q: sp.q, status: sp.status }} />
    </>
  );
}
