import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { buildMetadata } from "@/lib/seo";
import { LoginForm } from "@/components/store/auth-forms";

export const dynamic = "force-dynamic";
export const generateMetadata = (): Promise<Metadata> => buildMetadata({ title: "Login", path: "/login", noindex: true });

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/account");
  return (
    <div className="container-page max-w-md py-12">
      <h1 className="mb-6 text-center text-4xl font-bold">Welcome back</h1>
      <div className="rounded-xl border border-line p-6"><LoginForm /></div>
    </div>
  );
}
