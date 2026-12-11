"use client";
import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type HeroSlideData = {
  id: string; desktopImage: string; mobileImage: string | null; heading: string;
  subheading: string | null; description: string | null; ctaText: string | null; ctaUrl: string | null;
};

export function HeroSlider({ slides }: { slides: HeroSlideData[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = slides.length;
  const go = useCallback((d: number) => setI((x) => (x + d + n) % n), [n]);
  useEffect(() => {
    if (n < 2 || paused) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 6000);
    return () => clearInterval(t);
  }, [n, paused]);

  return (
    <section aria-roledescription="carousel" aria-label="Featured collections" className="relative overflow-hidden bg-cream" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="relative aspect-[4/5] w-full sm:aspect-[16/9] lg:aspect-[16/6.2]">
        {slides.map((s, idx) => (
          <div key={s.id} aria-hidden={idx !== i} className={`absolute inset-0 transition-opacity duration-700 ${idx === i ? "opacity-100" : "pointer-events-none opacity-0"}`}>
            <Image src={s.mobileImage || s.desktopImage} alt="" fill priority={idx === 0} sizes="100vw" className={`object-cover ${s.mobileImage ? "md:hidden" : "hidden"}`} />
            <Image src={s.desktopImage} alt="" fill priority={idx === 0} sizes="100vw" className={`object-cover ${s.mobileImage ? "hidden md:block" : ""}`} />
            <div className="absolute inset-0 bg-gradient-to-r from-cream/90 via-cream/50 to-transparent max-md:bg-gradient-to-t" />
            <div className="container-page relative flex h-full items-end pb-10 md:items-center md:pb-0">
              <div className="max-w-md md:max-w-lg">
                {s.subheading && <p className="font-[family-name:var(--font-script)] text-4xl text-burgundy md:text-6xl">{s.subheading}</p>}
                <h2 className="text-5xl font-bold leading-[0.95] text-charcoal md:text-7xl">{s.heading}</h2>
                {s.description && <p className="mt-3 max-w-sm text-sm text-charcoal/80 md:text-base">{s.description}</p>}
                {s.ctaText && s.ctaUrl && <Link href={s.ctaUrl} tabIndex={idx === i ? 0 : -1} className="btn-primary mt-5 rounded-full px-8">{s.ctaText} →</Link>}
              </div>
            </div>
          </div>
        ))}
      </div>
      {n > 1 && (
        <>
          <button onClick={() => go(-1)} aria-label="Previous slide" className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow hover:bg-white"><ChevronLeft /></button>
          <button onClick={() => go(1)} aria-label="Next slide" className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow hover:bg-white"><ChevronRight /></button>
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
            {slides.map((s, idx) => <button key={s.id} onClick={() => setI(idx)} aria-label={`Go to slide ${idx + 1}`} aria-current={idx === i} className={`h-2.5 rounded-full transition-all ${idx === i ? "w-7 bg-burgundy" : "w-2.5 bg-burgundy/40"}`} />)}
          </div>
        </>
      )}
    </section>
  );
}
