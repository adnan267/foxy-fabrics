"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { adminLoginAction, loginAction, logoutAction, registerAction } from "@/actions/auth";

const loginSchema = z.object({ email: z.string().trim().email("Enter a valid email"), password: z.string().min(1, "Enter your password") });
const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name"),
  email: z.string().trim().email("Enter a valid email"),
  phone: z.string().trim().optional(),
  password: z.string().min(8, "Use at least 8 characters"),
});

export function LoginForm({ admin = false }: { admin?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });
  return (
    <form className="space-y-4" noValidate onSubmit={handleSubmit((v) => start(async () => {
      setErr(null);
      const r = await (admin ? adminLoginAction(v) : loginAction(v));
      if (r.ok && r.redirectTo) { router.push(r.redirectTo); router.refresh(); } else setErr(r.message ?? "Login failed");
    }))}>
      <div><label className="label" htmlFor="l-email">Email</label><input id="l-email" type="email" autoComplete="email" className="input" {...register("email")} />{errors.email && <p className="field-error">{errors.email.message}</p>}</div>
      <div><label className="label" htmlFor="l-pw">Password</label><input id="l-pw" type="password" autoComplete="current-password" className="input" {...register("password")} />{errors.password && <p className="field-error">{errors.password.message}</p>}</div>
      {err && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{err}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      {!admin && <p className="text-center text-sm text-muted">New here? <Link href="/register" className="font-semibold text-burgundy underline">Create an account</Link></p>}
    </form>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const { register, handleSubmit, setError, formState: { errors } } = useForm<z.infer<typeof registerSchema>>({ resolver: zodResolver(registerSchema) });
  return (
    <form className="space-y-4" noValidate onSubmit={handleSubmit((v) => start(async () => {
      setErr(null);
      const r = await registerAction(v);
      if (r.ok && r.redirectTo) { toast.success("Account created"); router.push(r.redirectTo); router.refresh(); return; }
      setErr(r.message ?? "Could not create account");
      for (const [k, m] of Object.entries(r.errors ?? {})) setError(k as "email", { message: m });
    }))}>
      <div><label className="label" htmlFor="r-name">Full name</label><input id="r-name" autoComplete="name" className="input" {...register("name")} />{errors.name && <p className="field-error">{errors.name.message}</p>}</div>
      <div><label className="label" htmlFor="r-email">Email</label><input id="r-email" type="email" autoComplete="email" className="input" {...register("email")} />{errors.email && <p className="field-error">{errors.email.message}</p>}</div>
      <div><label className="label" htmlFor="r-phone">Phone (optional)</label><input id="r-phone" type="tel" autoComplete="tel" className="input" {...register("phone")} /></div>
      <div><label className="label" htmlFor="r-pw">Password</label><input id="r-pw" type="password" autoComplete="new-password" className="input" {...register("password")} />{errors.password && <p className="field-error">{errors.password.message}</p>}</div>
      {err && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{err}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Creating…" : "Create account"}</button>
      <p className="text-center text-sm text-muted">Already registered? <Link href="/login" className="font-semibold text-burgundy underline">Sign in</Link></p>
    </form>
  );
}

export function LogoutButton({ className = "btn-outline" }: { className?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return <button className={className} disabled={pending} onClick={() => start(async () => { const r = await logoutAction(); router.push(r.redirectTo ?? "/"); router.refresh(); })}>Sign out</button>;
}
