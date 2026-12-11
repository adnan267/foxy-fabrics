"use client";
import { useState } from "react";
import Image from "next/image";

export function ProductGallery({ images, name }: { images: { url: string; alt: string | null }[]; name: string }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  if (!images.length) return <div className="flex aspect-square items-center justify-center rounded-xl bg-cream text-muted">No image available</div>;
  const cur = images[i];
  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      {images.length > 1 && (
        <div className="flex gap-2 md:flex-col" role="tablist" aria-label="Product images">
          {images.map((im, idx) => (
            <button key={idx} role="tab" aria-selected={idx === i} aria-label={`Image ${idx + 1}`} onClick={() => setI(idx)} className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 md:h-20 md:w-20 ${idx === i ? "border-burgundy" : "border-line"}`}>
              <Image src={im.url} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
      <div
        className="relative aspect-square flex-1 cursor-zoom-in overflow-hidden rounded-xl bg-cream"
        onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }); }}
        onMouseLeave={() => setZoom(null)}
      >
        <Image src={cur.url} alt={cur.alt || name} fill priority sizes="(min-width:1024px) 45vw, 100vw" className="object-cover transition-transform duration-150" style={zoom ? { transform: "scale(2)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined} />
      </div>
    </div>
  );
}
