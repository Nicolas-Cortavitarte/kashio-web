"use client";

import Image from "next/image";
import { useState } from "react";

interface ProductPhotoProps {
  src: string | null | undefined;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  fallbackLabel?: string;
  fallbackClassName?: string;
}

export function ProductPhoto({
  src,
  alt,
  sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw",
  priority = false,
  className = "object-cover",
  fallbackLabel = "Kashio",
  fallbackClassName,
}: ProductPhotoProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const canRender = Boolean(src && src.startsWith("https://") && failedSrc !== src);

  if (!canRender || !src) {
    if (!fallbackLabel) {
      return null;
    }

    return (
      <div
        className={
          fallbackClassName ??
          "flex h-full w-full flex-col items-center justify-center px-3 text-center"
        }
      >
        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground/75">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className={className}
    />
  );
}
