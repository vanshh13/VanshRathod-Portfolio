"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MediaCard, type MediaCardSize } from "@/components/media-card";
import { MediaRenderer } from "@/components/media-renderer";
import { formatMediaTypeLabel } from "@/lib/creative-media";
import type { PublicCreativeWork } from "@/lib/public-content-types";

const ALL_CATEGORY = "__all__";

function getExploreCardSize(
  work: PublicCreativeWork,
  index: number,
  total: number,
): MediaCardSize {
  if (total <= 2) {
    return work.mediaType === "INSTAGRAM_REEL" ? "tall" : "square";
  }
  if (work.isFeatured) return "large";
  if (work.mediaType === "INSTAGRAM_REEL") return "tall";
  if (index % 12 === 4) return "large";
  if (index % 9 === 1) return "tall";
  return "square";
}

export function MediaGrid({ works }: { works: PublicCreativeWork[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>(ALL_CATEGORY);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const categories = useMemo(() => {
    const seen = new Set<string>();
    for (const work of works) {
      const value = work.category?.trim();
      if (value) seen.add(value);
    }
    return Array.from(seen).sort((a, b) => a.localeCompare(b));
  }, [works]);

  const filteredWorks = useMemo(() => {
    if (activeCategory === ALL_CATEGORY) return works;
    return works.filter((work) => work.category?.trim() === activeCategory);
  }, [activeCategory, works]);

  const selectedIndex = filteredWorks.findIndex((work) => work.id === selectedId);
  const selectedWork = selectedIndex >= 0 ? filteredWorks[selectedIndex] : null;
  const hasMultiple = filteredWorks.length > 1;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (selectedWork && !dialog.open) dialog.showModal();
    else if (!selectedWork && dialog.open) dialog.close();
  }, [selectedWork]);

  useEffect(() => {
    if (!selectedWork) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [selectedWork]);

  useEffect(() => {
    if (!selectedWork || !hasMultiple) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        const nextIndex = (selectedIndex + 1) % filteredWorks.length;
        setSelectedId(filteredWorks[nextIndex].id);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        const prevIndex =
          (selectedIndex - 1 + filteredWorks.length) % filteredWorks.length;
        setSelectedId(filteredWorks[prevIndex].id);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [filteredWorks, hasMultiple, selectedIndex, selectedWork]);

  function stepSelection(direction: -1 | 1) {
    if (!hasMultiple || selectedIndex < 0) return;
    const nextIndex =
      (selectedIndex + direction + filteredWorks.length) % filteredWorks.length;
    setSelectedId(filteredWorks[nextIndex].id);
  }

  if (works.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
        Creative work will appear here when it has been published.
      </p>
    );
  }

  const isInstagramDetail = selectedWork?.mediaType === "INSTAGRAM_REEL";

  return (
    <>
      {categories.length >= 2 ? (
        <div
          role="tablist"
          aria-label="Filter gallery by category"
          className="mb-4 flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:mb-5 sm:flex-wrap sm:overflow-visible sm:pb-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === ALL_CATEGORY}
            onClick={() => setActiveCategory(ALL_CATEGORY)}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
              activeCategory === ALL_CATEGORY
                ? "border-brand bg-brand text-brand-foreground"
                : "border-border bg-card text-muted-foreground hover:border-brand/40 hover:text-foreground"
            }`}
          >
            All
          </button>
          {categories.map((category) => {
            const active = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(category)}
                className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                  active
                    ? "border-brand bg-brand text-brand-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-brand/40 hover:text-foreground"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="grid grid-flow-dense auto-rows-[clamp(5.5rem,27vw,7.5rem)] grid-cols-3 gap-1.5 sm:auto-rows-[clamp(7rem,19vw,9.5rem)] sm:grid-cols-4 sm:gap-2.5 lg:auto-rows-[clamp(8.5rem,13vw,11.25rem)] lg:grid-cols-6 lg:gap-3">
        {filteredWorks.map((work, index) => (
          <MediaCard
            key={work.id}
            work={work}
            onSelect={() => setSelectedId(work.id)}
            size={getExploreCardSize(work, index, filteredWorks.length)}
          />
        ))}
      </div>

      <dialog
        ref={dialogRef}
        aria-label="Creative work viewer"
        onClose={() => setSelectedId(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
        className={`m-auto max-w-none overflow-hidden overscroll-contain rounded-xl border border-border bg-card p-0 text-card-foreground shadow-2xl backdrop:bg-black/85 backdrop:backdrop-blur-sm sm:rounded-2xl ${
          isInstagramDetail
            ? "h-[min(94dvh,54rem)] w-[min(96vw,31rem)]"
            : "h-[min(94dvh,56rem)] w-[min(96vw,66rem)]"
        }`}
      >
        {selectedWork ? (
          <div className="relative flex h-full flex-col bg-black">
            <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between p-3 sm:p-4">
              {hasMultiple ? (
                <span className="pointer-events-auto rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium tabular-nums text-white/90 ring-1 ring-white/15 backdrop-blur-sm">
                  {selectedIndex + 1} / {filteredWorks.length}
                </span>
              ) : (
                <span />
              )}
              <Button
                type="button"
                variant="secondary"
                size="icon"
                onClick={() => dialogRef.current?.close()}
                aria-label="Close media viewer"
                className="pointer-events-auto rounded-full"
              >
                <X aria-hidden="true" />
              </Button>
            </div>

            <div className="relative min-h-0 flex-1">
              <MediaRenderer work={selectedWork} mode="detail" />

              {hasMultiple ? (
                <>
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    onClick={() => stepSelection(-1)}
                    aria-label="Previous media item"
                    className="absolute left-2 top-1/2 z-20 h-9 w-9 -translate-y-1/2 rounded-full bg-black/60 text-white hover:bg-black/80 sm:left-4 sm:h-10 sm:w-10"
                  >
                    <ChevronLeft aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    onClick={() => stepSelection(1)}
                    aria-label="Next media item"
                    className="absolute right-2 top-1/2 z-20 -translate-y-1/2 h-9 w-9 rounded-full bg-black/60 text-white hover:bg-black/80 sm:right-4 sm:h-10 sm:w-10"
                  >
                    <ChevronRight aria-hidden="true" />
                  </Button>
                </>
              ) : null}
            </div>

            <div className="shrink-0 border-t border-border/60 bg-card px-4 py-3.5 sm:px-6">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold leading-snug">
                  {selectedWork.title}
                </h2>
                <Badge variant="secondary" className="text-[10px] uppercase tracking-wide">
                  {formatMediaTypeLabel(selectedWork.mediaType)}
                </Badge>
                {selectedWork.category ? (
                  <Badge variant="outline" className="text-[10px]">
                    {selectedWork.category}
                  </Badge>
                ) : null}
              </div>
              {selectedWork.description ? (
                <p className="mt-1.5 max-h-20 overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground sm:max-h-28">
                  {selectedWork.description}
                </p>
              ) : null}
              {selectedWork.tags.length > 0 ? (
                <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Tags">
                  {selectedWork.tags.map((tag) => (
                    <li
                      key={tag.slug}
                      className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] text-muted-foreground"
                    >
                      #{tag.name}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
