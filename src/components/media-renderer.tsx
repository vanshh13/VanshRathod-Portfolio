"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Clapperboard, ImageOff, Play } from "lucide-react";
import type { PublicCreativeWork } from "@/lib/public-content-types";
import { detectCreativeMediaUrl } from "@/lib/creative-media";

interface MediaRendererProps {
  work: PublicCreativeWork;
  mode: "card" | "detail";
  hovered?: boolean;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function MediaSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 animate-pulse bg-gradient-to-br from-muted via-card to-muted/70 motion-reduce:animate-none"
    />
  );
}

function MediaFallback({ work }: { work: PublicCreativeWork }) {
  const isInstagram = work.mediaType === "INSTAGRAM_REEL";
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-gradient-to-br from-muted via-card to-brand/10 px-4 text-muted-foreground">
      {isInstagram ? (
        <Clapperboard aria-hidden="true" size={28} />
      ) : work.mediaType === "IMAGE" ? (
        <ImageOff aria-hidden="true" size={28} />
      ) : (
        <Play aria-hidden="true" size={28} />
      )}
      <span className="text-center text-xs leading-snug">
        {isInstagram ? "Reel preview unavailable" : "Preview unavailable"}
      </span>
    </div>
  );
}

function MediaRendererInner({
  work,
  mode,
  hovered = false,
}: MediaRendererProps) {
  const [failed, setFailed] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [videoNearViewport, setVideoNearViewport] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [hoverPreviewFailed, setHoverPreviewFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const detected = work.mediaUrl
    ? detectCreativeMediaUrl(work.mediaUrl)
    : null;
  const embedUrl = work.embedUrl ?? detected?.embedUrl ?? null;
  const imageSource =
    work.mediaType === "IMAGE"
      ? work.thumbnailUrl ?? work.mediaUrl
      : work.thumbnailUrl;

  // Lazy-load direct video metadata only when the card nears the viewport.
  useEffect(() => {
    if (
      mode !== "card" ||
      work.mediaType !== "VIDEO" ||
      work.thumbnailUrl ||
      !videoRef.current
    ) {
      return;
    }

    const video = videoRef.current;
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVideoNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "250px" },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [mode, work.mediaType, work.thumbnailUrl]);

  // Muted hover preview playback for direct video cards without a custom thumbnail.
  useEffect(() => {
    if (mode !== "card" || work.mediaType !== "VIDEO" || work.thumbnailUrl) {
      return;
    }
    const video = videoRef.current;
    if (!video || failed) return;

    if (hovered && !prefersReducedMotion()) {
      video.muted = true;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          // Ignore autoplay rejections gracefully.
        });
      }
    } else if (!video.paused) {
      video.pause();
    }
  }, [failed, hovered, mode, work.mediaType, work.thumbnailUrl]);

  if (failed && mode === "detail") return <MediaFallback work={work} />;
  if (work.mediaType === "VIDEO" && !work.mediaUrl) {
    return <MediaFallback work={work} />;
  }

  // Instagram Reel embedded player inside the modal.
  if (mode === "detail" && work.mediaType === "INSTAGRAM_REEL") {
    return embedUrl ? (
      <div className="relative flex size-full flex-col items-center justify-center gap-3 bg-black/95 p-3 sm:p-5">
        <div className="relative min-h-0 w-full max-w-[440px] flex-1 overflow-hidden rounded-xl bg-card/10">
          {!iframeLoaded ? <MediaSkeleton /> : null}
          <iframe
            src={embedUrl}
            title={`Instagram Reel: ${work.title}`}
            allow="autoplay; encrypted-media; picture-in-picture; web-share"
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => setIframeLoaded(true)}
            className={`size-full rounded-xl border-0 bg-white transition-opacity duration-300 ${
              iframeLoaded ? "opacity-100" : "opacity-0"
            }`}
          />
        </div>
        <p className="max-w-md text-center text-xs text-white/65">
          If this Reel cannot be played here, it may be private, removed, or have embedding disabled.
        </p>
      </div>
    ) : (
      <MediaFallback work={work} />
    );
  }

  // Direct video detail modal — starts muted so videos never autoplay with sound.
  if (work.mediaType === "VIDEO" && mode === "detail") {
    return (
      <video
        src={work.mediaUrl ?? undefined}
        poster={work.thumbnailUrl ?? undefined}
        controls
        autoPlay
        muted
        playsInline
        preload="metadata"
        aria-label={work.title}
        onError={() => setFailed(true)}
        className="size-full bg-black object-contain"
      >
        Your browser does not support video playback.
      </video>
    );
  }

  if (failed || (work.mediaType !== "VIDEO" && !imageSource)) {
    return <MediaFallback work={work} />;
  }

  // Direct video card without a manual thumbnail: lazy metadata frame + muted hover preview.
  if (work.mediaType === "VIDEO" && mode === "card" && !work.thumbnailUrl) {
    return (
      <div className="absolute inset-0 bg-muted">
        {!videoReady ? <MediaSkeleton /> : null}
        <video
          ref={videoRef}
          src={work.mediaUrl ?? undefined}
          muted
          loop
          playsInline
          preload={
            videoNearViewport ||
            hovered ||
            typeof IntersectionObserver === "undefined"
              ? "metadata"
              : "none"
          }
          onLoadedData={() => setVideoReady(true)}
          onError={() => setFailed(true)}
          aria-hidden="true"
          className={`size-full object-cover transition duration-500 group-hover:scale-105 motion-reduce:transition-none ${
            videoReady && !failed ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>
    );
  }

  if (!imageSource) return <MediaFallback work={work} />;

  // Image card, Instagram thumbnail card, video-with-thumbnail card, or image lightbox.
  const shouldPlayVideoOverlay =
    mode === "card" &&
    work.mediaType === "VIDEO" &&
    Boolean(work.mediaUrl) &&
    hovered &&
    !hoverPreviewFailed &&
    !prefersReducedMotion();

  return (
    <div className="absolute inset-0">
      {!imageLoaded ? <MediaSkeleton /> : null}
      <Image
        src={imageSource}
        alt={mode === "detail" ? work.title : ""}
        fill
        unoptimized
        loading="lazy"
        sizes={
          mode === "detail"
            ? "94vw"
            : "(max-width: 640px) 33vw, (max-width: 1024px) 25vw, 18vw"
        }
        onLoad={() => setImageLoaded(true)}
        onError={() => setFailed(true)}
        className={`${
          mode === "detail" ? "object-contain" : "object-cover"
        } transition duration-500 ${
          imageLoaded ? "opacity-100" : "opacity-0"
        } ${
          mode === "card" ? "group-hover:scale-105" : ""
        } motion-reduce:transition-none`}
      />
      {shouldPlayVideoOverlay ? (
        <video
          src={work.mediaUrl ?? undefined}
          poster={imageSource}
          muted
          loop
          autoPlay
          playsInline
          preload="auto"
          aria-hidden="true"
          onError={() => setHoverPreviewFailed(true)}
          className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
        />
      ) : null}
    </div>
  );
}

export function MediaRenderer({
  work,
  mode,
  hovered = false,
}: MediaRendererProps) {
  const renderKey = `${work.id}:${mode}:${work.mediaType}:${work.mediaUrl ?? ""}:${work.thumbnailUrl ?? ""}:${work.embedUrl ?? ""}`;
  return <MediaRendererInner key={renderKey} work={work} mode={mode} hovered={hovered} />;
}
