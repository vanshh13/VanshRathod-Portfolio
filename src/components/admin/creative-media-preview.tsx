"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Clapperboard,
  Image as ImageIcon,
  Info,
  Play,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { MediaRenderer } from "@/components/media-renderer";
import {
  detectCreativeMediaUrl,
  formatMediaTypeLabel,
} from "@/lib/creative-media";
import type { PublicCreativeWork } from "@/lib/public-content-types";

export function CreativeMediaPreview({
  values,
}: {
  values: Record<string, unknown>;
}) {
  const [hovered, setHovered] = useState(false);

  const mediaUrl =
    typeof values.mediaUrl === "string" ? values.mediaUrl.trim() : "";
  const detected = detectCreativeMediaUrl(mediaUrl);
  const title =
    typeof values.title === "string" && values.title.trim()
      ? values.title.trim()
      : "Media preview";
  const thumbnailUrl =
    typeof values.thumbnailUrl === "string" && values.thumbnailUrl.trim()
      ? values.thumbnailUrl.trim()
      : null;

  const isInstagram = detected?.mediaType === "INSTAGRAM_REEL";

  const work: PublicCreativeWork | null = detected
    ? {
        id: "preview",
        title,
        slug: "preview",
        description: null,
        category: null,
        createdOn: null,
        displayOrder: 0,
        mediaUrl,
        mediaType: detected.mediaType,
        thumbnailUrl,
        embedUrl: detected.embedUrl,
        isFeatured: values.isFeatured === true,
        tags: [],
      }
    : null;

  const MediaIcon = isInstagram
    ? Clapperboard
    : detected?.mediaType === "VIDEO"
      ? Play
      : ImageIcon;

  return (
    <section className="grid gap-3 rounded-xl border border-border/70 bg-card/60 p-3.5 sm:p-4 md:col-span-2">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold">Detected media &amp; preview</h3>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {detected
              ? isInstagram
                ? thumbnailUrl
                  ? "Using your Thumbnail URL as the grid card cover image."
                  : "Optional: paste a Thumbnail URL above for a custom cover image. Otherwise a fallback card is shown and the Reel opens in the embedded player."
                : detected.mediaType === "VIDEO"
                  ? "Hover the preview below to test muted video playback."
                  : "Image proportions are preserved inside the gallery lightbox."
              : mediaUrl
                ? "Unsupported URL format. Use JPG, PNG, WebP, GIF, MP4, WebM, or an HTTPS Instagram Reel/post URL."
                : "Paste an image, MP4/WebM video, or Instagram Reel URL to auto-detect its type and preview."}
          </p>
        </div>

        {detected ? (
          <Badge
            variant="default"
            className="shrink-0 gap-1.5 bg-brand text-brand-foreground"
          >
            <CheckCircle2 aria-hidden="true" className="size-3" />
            <MediaIcon aria-hidden="true" className="size-3" />
            {formatMediaTypeLabel(detected.mediaType)}
          </Badge>
        ) : (
          <Badge
            variant="outline"
            className="shrink-0 gap-1.5 text-muted-foreground"
          >
            <Info aria-hidden="true" className="size-3" />
            Waiting for URL
          </Badge>
        )}
      </div>

      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="group relative aspect-[4/3] max-h-60 overflow-hidden rounded-xl border border-border bg-muted sm:max-h-72"
      >
        {work ? (
          <>
            <MediaRenderer work={work} mode="card" hovered={hovered} />
            {isInstagram && thumbnailUrl ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/55 text-white ring-1 ring-white/25 backdrop-blur-sm">
                  <Play size={18} fill="currentColor" className="translate-x-0.5" />
                </span>
              </span>
            ) : null}
          </>
        ) : (
          <div className="flex size-full items-center justify-center px-4 text-center text-xs text-muted-foreground sm:px-6 sm:text-sm">
            Supported images, direct videos, and Instagram Reels will preview here.
          </div>
        )}
      </div>
    </section>
  );
}
