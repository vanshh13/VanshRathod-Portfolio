"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import { PortfolioMedia } from "@/components/portfolio-media";
import type { PublicProjectMedia } from "@/lib/portfolio-content";

export function ProjectMediaGallery({
  media,
  projectTitle,
  heading = "Project gallery",
  layout = "grid",
}: {
  media: PublicProjectMedia[];
  projectTitle: string;
  heading?: string | null;
  layout?: "grid" | "stack";
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const activeMedia = selectedIndex === null ? null : media[selectedIndex];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (activeMedia && !dialog.open) {
      dialog.showModal();
    } else if (!activeMedia && dialog.open) {
      dialog.close();
    }
  }, [activeMedia]);

  function moveSelection(direction: -1 | 1) {
    if (selectedIndex === null || media.length < 2) return;
    setSelectedIndex((selectedIndex + direction + media.length) % media.length);
  }

  return (
    <>
      {media.length ? (
        <section
          aria-labelledby={heading ? "project-gallery-title" : undefined}
          aria-label={heading ? undefined : `${projectTitle} media`}
          className={heading ? "mt-12" : "mt-8"}
        >
          {heading ? (
            <h2
              id="project-gallery-title"
              className="mb-5 font-heading text-2xl font-semibold"
            >
              {heading}
            </h2>
          ) : null}
          <ul
            className={
              layout === "stack"
                ? "grid gap-10"
                : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            }
          >
            {media.map((item, index) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setSelectedIndex(index)}
                  aria-label={`View ${item.title ?? `${projectTitle} media ${index + 1}`}`}
                  className="group w-full overflow-hidden rounded-2xl border border-border bg-card/60 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <span className="relative block aspect-[16/10] overflow-hidden bg-muted">
                    {item.mediaType === "VIDEO" ? (
                      <>
                        {item.thumbnailUrl ? (
                          <PortfolioMedia
                            src={item.thumbnailUrl}
                            alt={item.thumbnailAltText ?? item.title ?? ""}
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          />
                        ) : null}
                        <span className="absolute inset-0 grid place-items-center bg-black/25 text-white">
                          <Play aria-hidden="true" size={40} fill="currentColor" />
                        </span>
                      </>
                    ) : item.publicUrl ? (
                      <PortfolioMedia
                        src={item.publicUrl}
                        alt={item.title ?? item.caption ?? `${projectTitle} screenshot ${index + 1}`}
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
                      />
                    ) : null}
                  </span>
                  {item.title || item.caption || item.description ? (
                    <span className="block space-y-1 p-4">
                      {item.title || item.caption ? (
                        <span className="block font-medium">
                          {item.title ?? item.caption}
                        </span>
                      ) : null}
                      {item.description ? (
                        <span
                          className={
                            layout === "stack"
                              ? "block whitespace-pre-wrap text-sm leading-6 text-muted-foreground"
                              : "line-clamp-2 block text-sm text-muted-foreground"
                          }
                        >
                          {item.description}
                        </span>
                      ) : null}
                    </span>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <dialog
        ref={dialogRef}
        aria-label={`${projectTitle} media viewer`}
        onClose={() => setSelectedIndex(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
        className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden border-0 bg-black/95 p-4 text-white backdrop:bg-black/90 sm:p-8"
      >
        {activeMedia ? (
          <div className="mx-auto flex h-full max-w-7xl flex-col">
            <div className="flex items-center justify-between gap-4 pb-4">
              <div className="min-w-0">
                <h2 className="truncate font-semibold">
                  {activeMedia.title ?? activeMedia.caption ?? projectTitle}
                </h2>
                <p className="text-sm text-white/65">
                  {selectedIndex! + 1} of {media.length}
                </p>
              </div>
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                aria-label="Close media viewer"
                className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10 hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <X aria-hidden="true" />
              </button>
            </div>
            <div className="relative flex min-h-0 flex-1 items-center justify-center">
              {activeMedia.mediaType === "VIDEO" && activeMedia.publicUrl ? (
                <video
                  key={activeMedia.id}
                  src={activeMedia.publicUrl}
                  controls
                  playsInline
                  preload="metadata"
                  poster={activeMedia.thumbnailUrl ?? undefined}
                  aria-label={activeMedia.title ?? activeMedia.caption ?? projectTitle}
                  className="max-h-full max-w-full"
                />
              ) : activeMedia.publicUrl ? (
                <PortfolioMedia
                  src={activeMedia.publicUrl}
                  alt={activeMedia.title ?? activeMedia.caption ?? projectTitle}
                  sizes="100vw"
                  fit="contain"
                />
              ) : null}
              {media.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() => moveSelection(-1)}
                    aria-label="Previous media"
                    className="absolute left-2 grid size-11 place-items-center rounded-full bg-black/55 hover:bg-black/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:left-4"
                  >
                    <ChevronLeft aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSelection(1)}
                    aria-label="Next media"
                    className="absolute right-2 grid size-11 place-items-center rounded-full bg-black/55 hover:bg-black/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-4"
                  >
                    <ChevronRight aria-hidden="true" />
                  </button>
                </>
              ) : null}
            </div>
            {activeMedia.description || activeMedia.caption ? (
              <p className="mx-auto max-w-3xl pt-4 text-center text-sm text-white/75">
                {[activeMedia.caption, activeMedia.description]
                  .filter(Boolean)
                  .join(" — ")}
              </p>
            ) : null}
          </div>
        ) : null}
      </dialog>
    </>
  );
}
