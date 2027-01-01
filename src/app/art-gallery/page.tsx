import type { Metadata } from "next";
import { ArtGallery } from "@/components/art-gallery";
import {
  ApiRequestError,
  getApi,
  publicContentRequestOptions,
} from "@/lib/api-client";
import type { PublicCreativeWork } from "@/lib/public-content-types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Creative Gallery | Vansh Rathod",
  description: "A collection of Vansh Rathod's artwork and creative media.",
  alternates: {
    canonical: "/art-gallery",
  },
  openGraph: {
    title: "Creative Gallery | Vansh Rathod",
    description: "A collection of Vansh Rathod's artwork and creative media.",
    url: "/art-gallery",
  },
  twitter: {
    title: "Creative Gallery | Vansh Rathod",
    description: "A collection of Vansh Rathod's artwork and creative media.",
  },
};

export default async function ArtGalleryPage() {
  let works: PublicCreativeWork[] = [];
  let errorMessage: string | null = null;
  try {
    const data = await getApi<{ works: PublicCreativeWork[] }>(
      "/api/v1/public/creative-works",
      publicContentRequestOptions,
    );
    works = data.works;
  } catch (error: unknown) {
    console.error("Unable to load public creative works", error);
    errorMessage =
      error instanceof ApiRequestError
        ? error.message
        : "Creative work is temporarily unavailable.";
  }

  return (
    <ArtGallery works={works} errorMessage={errorMessage} />
  );
}
