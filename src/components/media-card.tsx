"use client";

import { useState } from "react";
import { Clapperboard, Play, Sparkles } from "lucide-react";
import { MediaRenderer } from "@/components/media-renderer";
import type { PublicCreativeWork } from "@/lib/public-content-types";

export type MediaCardSize = "square" | "tall" | "large";

interface MediaCardProps {
  work: PublicCreativeWork;
  onSelect: () => void;
  size?: MediaCardSize;
  /** @deprecated Prefer `size="large"` */
  featuredSize?: boolean;
}

const SIZE_CLASSES: Record<MediaCardSize, string> = {
  square: "col-span-1 row-span-1",
  tall: "col-span-1 row-span-2",
  large: "col-span-2 row-span-2",
};

export function MediaCard({
  work,
  onSelect,
  size,
  featuredSize = false,
}: MediaCardProps) {
  const [hovered, setHovered] = useState(false);
  const resolvedSize: MediaCardSize = size ?? (featuredSize ? "large" : "square");
  const isInstagram = work.mediaType === "INSTAGRAM_REEL";
  const isDirectVideo = work.mediaType === "VIDEO";

  return (
    <button
      type="button"
      onClick={onSelect}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      aria-label={`View ${work.title}${work.category ? `, ${work.category}` : ""}`}
      className={`group relative min-h-0 overflow-hidden rounded-lg border border-border/70 bg-card text-left shadow-sm transition-all duration-300 hover:z-10 hover:border-brand/40 hover:shadow-xl hover:shadow-brand/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:rounded-xl ${SIZE_CLASSES[resolvedSize]}`}
    >
      <MediaRenderer work={work} mode="card" hovered={hovered} />

      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20 opacity-65 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
      />

      {isInstagram || isDirectVideo ? (
        <>
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-300 ${
              isDirectVideo ? "group-hover:opacity-0" : "group-hover:opacity-95"
            }`}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white ring-1 ring-white/25 backdrop-blur-sm transition-transform duration-300 group-hover:scale-110 sm:h-11 sm:w-11">
              <Play size={14} fill="currentColor" className="translate-x-0.5 sm:h-[18px] sm:w-[18px]" />
            </span>
          </span>
          <span
            aria-hidden="true"
            className="absolute right-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-black/60 px-1.5 py-0.5 text-white shadow-sm ring-1 ring-white/15 backdrop-blur-sm sm:right-2.5 sm:top-2.5 sm:px-2 sm:py-1"
          >
            {isInstagram ? (
              <>
                <Clapperboard size={11} className="sm:h-3 sm:w-3" />
                <span className="hidden text-[10px] font-semibold uppercase tracking-wide sm:inline">
                  Reel
                </span>
              </>
            ) : (
              <Play size={11} fill="currentColor" className="sm:h-3 sm:w-3" />
            )}
          </span>
        </>
      ) : null}

      {work.isFeatured ? (
        <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-brand px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-foreground shadow-sm sm:left-2.5 sm:top-2.5 sm:px-2 sm:py-1">
          <Sparkles aria-hidden="true" size={10} />
          <span className="hidden sm:inline">Featured</span>
        </span>
      ) : null}

      <span className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-0 p-2 text-white opacity-100 transition duration-300 sm:translate-y-1 sm:p-3 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:group-focus-visible:translate-y-0 sm:group-focus-visible:opacity-100">
        <span className="block truncate text-xs font-semibold sm:text-sm">
          {work.title}
        </span>
        {work.category ? (
          <span className="mt-0.5 block truncate text-[11px] text-white/75">
            {work.category}
          </span>
        ) : null}
      </span>
    </button>
  );
}
