"use client";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { submitReviewAction } from "@/actions/reviews";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name"),
  email: z.string().trim().email("Enter a valid email"),
  rating: z.number().int().min(1, "Choose a rating").max(5),
  title: z.string().trim().max(80).optional(),
  body: z.string().trim().min(10, "Please write at least 10 characters").max(1500),
});
type V = z.infer<typeof schema>;

export function ReviewForm({ productId, defaultName = "", defaultEmail = "" }: { productId: string; defaultName?: string; defaultEmail?: string }) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<V>({ resolver: zodResolver(schema), defaultValues: { name: defaultName, email: defaultEmail, rating: 0 } });
  const rating = watch("rating");
  if (done) return <p className="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800">Thank you! Your review will appear once it has been approved.</p>;
  return (
    <form
      className="space-y-3"
      onSubmit={handleSubmit((v) => start(async () => {
        const r = await submitReviewAction({ ...v, productId });
        if (r.ok) { setDone(true); toast.success(r.message); } else toast.error(r.message ?? "Could not submit review");
      }))}
    >
      <div>
        <span className="label">Your rating</span>
        <div className="flex gap-1" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setValue("rating", n, { shouldValidate: true })} className="p-1">
              <Star size={26} className={n <= rating ? "text-gold" : "text-gray-300"} fill="currentColor" strokeWidth={0} />
            </button>
          ))}
        </div>
        {errors.rating && <p className="field-error">{errors.rating.message}</p>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label" htmlFor="rv-name">Name</label><input id="rv-name" className="input" {...register("name")} />{errors.name && <p className="field-error">{errors.name.message}</p>}</div>
        <div><label className="label" htmlFor="rv-email">Email (not shown publicly)</label><input id="rv-email" type="email" className="input" {...register("email")} />{errors.email && <p className="field-error">{errors.email.message}</p>}</div>
      </div>
      <div><label className="label" htmlFor="rv-title">Title (optional)</label><input id="rv-title" className="input" {...register("title")} /></div>
      <div><label className="label" htmlFor="rv-body">Your review</label><textarea id="rv-body" className="input" {...register("body")} />{errors.body && <p className="field-error">{errors.body.message}</p>}</div>
      <button className="btn-primary" disabled={pending}>{pending ? "Submitting…" : "Submit review"}</button>
    </form>
  );
}
