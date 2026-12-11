import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "@/components/store/auth-forms";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin login | Foxy Fabrics", robots: { index: false, follow: false } };

export default async function AdminLoginPage() {
  const u = await getCurrentUser();
  if (u?.type === "STAFF") redirect("/admin");
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream p-4">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-white p-7 shadow-lg">
        <h1 className="text-center text-3xl font-bold text-burgundy">Foxy Fabrics</h1>
        <p className="mb-6 mt-1 text-center text-sm text-muted">Admin sign in</p>
        <LoginForm admin />
      </div>
    </div>
  );
}
