import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: env.SITE_URL,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: new URL("/art-gallery", env.SITE_URL).toString(),
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];
}
