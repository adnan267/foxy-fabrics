import Link from "next/link";
import ResourceListPage from "../[resource]/page";

export default async function SubscribersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  return (
    <>
      <div className="mb-4 flex justify-end"><Link href="/admin/subscribers/export" prefetch={false} className="btn-outline">Export CSV</Link></div>
      {await ResourceListPage({ params: Promise.resolve({ resource: "subscribers" }), searchParams })}
    </>
  );
}
