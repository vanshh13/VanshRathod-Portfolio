import { MediaGrid } from "@/components/media-grid";
import { SectionHeading } from "@/components/section-heading";
import type { PublicCreativeWork } from "@/lib/public-content-types";

interface ArtGalleryProps {
  works: PublicCreativeWork[];
  errorMessage: string | null;
}

export function ArtGallery({ works, errorMessage }: ArtGalleryProps) {
  return (
    <main className="min-h-screen px-4 pb-16 pt-24 sm:px-8 sm:pb-24 sm:pt-32 lg:px-16">
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          eyebrow="Creative side"
          title="Creative gallery"
          description="A living collection of artwork, video, and creative experiments."
        />
        {errorMessage ? (
          <p
            role="alert"
            className="mb-6 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm"
          >
            {errorMessage}
          </p>
        ) : null}
        <MediaGrid works={works} />
      </div>
    </main>
  );
}
