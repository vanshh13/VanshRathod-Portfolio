import type { PublicCreativeWork } from "@/lib/public-content-types";

export type CreativeMediaType = PublicCreativeWork["mediaType"];

const INSTAGRAM_HOSTS = new Set([
  "instagram.com",
  "www.instagram.com",
  "m.instagram.com",
]);

const INSTAGRAM_PATH_PATTERN =
  /^\/(?:[A-Za-z0-9._-]+\/)?(reel|reels|p|tv)\/([A-Za-z0-9_-]+)\/?$/;

export function detectCreativeMediaUrl(
  value: string,
): { mediaType: CreativeMediaType; embedUrl: string | null } | null {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return null;

  if (INSTAGRAM_HOSTS.has(url.hostname.toLowerCase())) {
    const match = INSTAGRAM_PATH_PATTERN.exec(url.pathname);
    if (!match || url.protocol !== "https:") return null;
    const rawKind = match[1].toLowerCase();
    const kind = rawKind === "reels" ? "reel" : rawKind;
    return {
      mediaType: "INSTAGRAM_REEL",
      embedUrl: `https://www.instagram.com/${kind}/${match[2]}/embed/`,
    };
  }

  const extension = url.pathname.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1];
  if (extension && ["jpg", "jpeg", "png", "webp", "gif"].includes(extension)) {
    return { mediaType: "IMAGE", embedUrl: null };
  }
  if (extension && ["mp4", "webm"].includes(extension)) {
    return { mediaType: "VIDEO", embedUrl: null };
  }
  return null;
}

export function formatMediaTypeLabel(mediaType: CreativeMediaType): string {
  switch (mediaType) {
    case "INSTAGRAM_REEL":
      return "Instagram Reel";
    case "VIDEO":
      return "Video";
    case "IMAGE":
    default:
      return "Image";
  }
}

export function slugifyCreativeTitle(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 220);
}

