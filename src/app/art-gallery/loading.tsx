import { SectionHeading } from "@/components/section-heading";

const skeletonSizes = [
  "col-span-1 row-span-1",
  "col-span-1 row-span-2",
  "col-span-2 row-span-2",
  "col-span-1 row-span-1",
  "col-span-1 row-span-1",
  "col-span-1 row-span-1",
  "col-span-1 row-span-2",
  "col-span-1 row-span-1",
  "col-span-2 row-span-2",
  "col-span-1 row-span-1",
  "col-span-1 row-span-1",
  "col-span-1 row-span-1",
];

export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading creative gallery"
      className="min-h-screen px-4 pb-16 pt-24 sm:px-8 sm:pb-24 sm:pt-32 lg:px-16"
    >
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          eyebrow="Creative side"
          title="Creative gallery"
          description="A living collection of artwork, video, and creative experiments."
        />
        <div className="grid grid-flow-dense auto-rows-[clamp(5.5rem,27vw,7.5rem)] grid-cols-3 gap-1.5 sm:auto-rows-[clamp(7rem,19vw,9.5rem)] sm:grid-cols-4 sm:gap-2.5 lg:auto-rows-[clamp(8.5rem,13vw,11.25rem)] lg:grid-cols-6 lg:gap-3">
          {skeletonSizes.map((size, index) => (
            <div
              key={index}
              className={`animate-pulse rounded-lg border border-border/70 bg-muted motion-reduce:animate-none sm:rounded-xl ${size}`}
            />
          ))}
        </div>
      </div>
    </main>
  );
}
