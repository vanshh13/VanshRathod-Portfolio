import type { MetadataRoute } from "next";
import {
  getApi,
  publicContentRequestOptions,
} from "@/lib/api-client";
import { env } from "@/lib/env";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { projects } = await getApi<{ projects: Array<{ slug: string }> }>(
    "/api/v1/public/projects",
    publicContentRequestOptions,
  );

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
    ...projects.map((project) => ({
      url: new URL(
        `/projects/${encodeURIComponent(project.slug)}`,
        env.SITE_URL,
      ).toString(),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
