"use client";
import { useState } from "react";

/** Shows the ORIGINAL logo file. Falls back to a plain text name only if the image file is missing. */
export function Logo({ src, name, className = "h-14 w-auto", light = false }: { src: string; name: string; className?: string; light?: boolean }) {
  const [broken, setBroken] = useState(false);
  if (broken || !src) {
    return <span className={`font-heading text-3xl font-bold leading-none ${light ? "text-white" : "text-burgundy"}`}>{name}</span>;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={name} className={className} onError={() => setBroken(true)} />;
}
