"use client";
import { useRef } from "react";
import Image from "next/image";
import { BadgeCheck, ChevronLeft, ChevronRight } from "lucide-react";
import { Stars } from "./stars";

export type ReviewCardData = { id: string; name: string; photoUrl: string | null; rating: number; body: string; productName: string | null; verified: boolean };

export function ReviewsCarousel({ reviews }: { reviews: ReviewCardData[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (d: number) => ref.current?.scrollBy({ left: d * (ref.current.clientWidth * 0.8), behavior: "smooth" });
  return (
    <div className="relative">
      <div ref={ref} className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-2">
        {reviews.map((r) => (
          <figure key={r.id} className="w-[85%] shrink-0 snap-start rounded-xl border border-line bg-white p-5 shadow-sm sm:w-[46%] lg:w-[32%]">
            <div className="flex items-center gap-3">
              {r.photoUrl ? <Image src={r.photoUrl} alt="" width={48} height={48} className="h-12 w-12 rounded-full object-cover" /> : <span className="flex h-12 w-12 items-center justify-center rounded-full bg-burgundy text-lg font-bold text-white">{r.name.charAt(0).toUpperCase()}</span>}
              <div>
                <figcaption className="font-semibold">{r.name}</figcaption>
                <Stars value={r.rating} />
              </div>
            </div>
            <blockquote className="mt-3 text-sm leading-relaxed text-charcoal/90">“{r.body}”</blockquote>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
              {r.productName && <span>on {r.productName}</span>}
              {r.verified && <span className="inline-flex items-center gap-1 font-medium text-emerald-700"><BadgeCheck size={14} /> Verified purchase</span>}
            </div>
          </figure>
        ))}
      </div>
      {reviews.length > 2 && (
        <>
          <button onClick={() => scroll(-1)} aria-label="Previous reviews" className="absolute -left-2 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow lg:flex"><ChevronLeft size={18} /></button>
          <button onClick={() => scroll(1)} aria-label="Next reviews" className="absolute -right-2 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow lg:flex"><ChevronRight size={18} /></button>
        </>
      )}
    </div>
  );
}
