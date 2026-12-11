import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { buildMetadata } from "@/lib/seo";
import { RegisterForm } from "@/components/store/auth-forms";

export const dynamic = "force-dynamic";
export const generateMetadata = (): Promise<Metadata> => buildMetadata({ title: "Create account", path: "/register", noindex: true });

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/account");
  return (
    <div className="container-page max-w-md py-12">
      <h1 className="mb-6 text-center text-4xl font-bold">Create your account</h1>
      <div className="rounded-xl border border-line p-6"><RegisterForm /></div>
    </div>
  );
}
