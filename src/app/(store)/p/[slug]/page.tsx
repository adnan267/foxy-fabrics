import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import { getPublicPage } from "@/lib/queries";
import { buildMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/store/listing";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPublicPage((await params).slug);
  if (!p) return {};
  return buildMetadata({ title: p.seoTitle || p.title, description: p.seoDescription, path: `/p/${p.slug}` });
}

export default async function InfoPage({ params }: Props) {
  const p = await getPublicPage((await params).slug);
  if (!p) notFound();
  return (
    <div className="container-page max-w-3xl py-10">
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: p.title }]} />
      <h1 className="mb-6 text-4xl font-bold">{p.title}</h1>
      <div className="prose-ff"><ReactMarkdown skipHtml>{p.content}</ReactMarkdown></div>
    </div>
  );
}
