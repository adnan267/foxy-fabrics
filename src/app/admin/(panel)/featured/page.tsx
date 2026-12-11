import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatPrice } from "@/lib/money";
import { Badge, Empty, PageHeader, TableWrap, Td, Th } from "@/components/admin/ui";
import { QuickButton } from "@/components/admin/form";
import { toggleProductFlagAction } from "@/actions/admin/product";

export const dynamic = "force-dynamic";

export default async function FeaturedPage() {
  await requireAdmin("products");
  const rows = await db.product.findMany({ orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }], include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } } });
  return (
    <>
      <PageHeader title="Featured Products" subtitle="Choose which products appear in the homepage “Featured Products” and “New arrivals” sections. (You can also pick products manually in Homepage Sections.)" />
      {rows.length === 0 ? <Empty>No products yet.</Empty> : (
        <TableWrap>
          <thead className="bg-gray-50"><tr><Th /><Th>Product</Th><Th>Price</Th><Th>Published</Th><Th>Featured</Th><Th>New arrival</Th></tr></thead>
          <tbody className="divide-y divide-gray-100">{rows.map((p) => (
            <tr key={p.id}>
              <Td>{/* eslint-disable-next-line @next/next/no-img-element */}{p.images[0] ? <img src={p.images[0].url} alt="" className="h-10 w-10 rounded object-cover" /> : null}</Td>
              <Td className="font-semibold">{p.name}</Td><Td>{formatPrice(p.regularPrice)}</Td>
              <Td>{p.isActive ? <Badge tone="green">Yes</Badge> : <Badge>Draft</Badge>}</Td>
              <Td><QuickButton label={p.isFeatured ? "★ Featured (remove)" : "Mark featured"} action={toggleProductFlagAction.bind(null, p.id, "isFeatured", !p.isFeatured)} /></Td>
              <Td><QuickButton label={p.isNewArrival ? "New (remove)" : "Mark new"} action={toggleProductFlagAction.bind(null, p.id, "isNewArrival", !p.isNewArrival)} /></Td>
            </tr>
          ))}</tbody>
        </TableWrap>
      )}
    </>
  );
}
