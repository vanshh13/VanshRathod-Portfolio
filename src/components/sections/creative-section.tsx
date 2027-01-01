import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ContentSection } from "@/components/content-section";
import { MediaRenderer } from "@/components/media-renderer";
import { SectionHeading } from "@/components/section-heading";
import { Reveal } from "@/components/reveal";
import { getApi, publicContentRequestOptions } from "@/lib/api-client";
import type { PublicCreativeWork } from "@/lib/public-content-types";

export async function CreativeSection() {
  let works: PublicCreativeWork[] = [];
  try {
    const data = await getApi<{ works: PublicCreativeWork[] }>(
      "/api/v1/public/creative-works",
      publicContentRequestOptions,
    );
    works = data.works.slice(0, 3);
  } catch (error: unknown) {
    console.error("Unable to load creative section previews", error);
  }

  return (
    <ContentSection id="creative" contentClassName="relative">
      {/* Ambient glow behind the whole section */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[32rem] w-[32rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand/[0.06] blur-[120px]"
      />

      <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        {/* Gallery */}
        <div className="order-2 grid grid-cols-3 gap-2 sm:gap-3 lg:order-1">
          {works.map((work, index) => (
            <Reveal
              key={work.id}
              delay={index * 120}
              from={index % 2 === 0 ? "up" : "down"}
              className={
                index === 1 ? "mt-4 sm:mt-8" : index === 2 ? "-mt-2 sm:-mt-4" : ""
              }
            >
              <Link
                href="/art-gallery"
                aria-label={`View ${work.title} in the creative gallery`}
                className="group relative block aspect-[3/4] overflow-hidden rounded-xl border border-border bg-card transition-all duration-500 ease-out [transform-style:preserve-3d] hover:-translate-y-1.5 hover:border-brand/40 hover:shadow-xl hover:shadow-brand/10 sm:rounded-2xl"
              >
                {/* Index badge */}
                <span className="absolute left-2 top-2 z-10 grid size-6 place-items-center rounded-full border border-white/20 bg-black/40 text-[10px] font-semibold text-white backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-0 sm:left-3 sm:top-3">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <div className="size-full scale-100 transition-transform duration-700 ease-out group-hover:scale-110">
                  <MediaRenderer work={work} mode="card" />
                </div>

                {/* Sheen sweep on hover */}
                <span
                  aria-hidden="true"
                  className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
                />

                <span className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/80 to-transparent p-3 pt-10 text-sm font-medium text-white">
                  <span className="truncate">{work.title}</span>
                  <ArrowUpRight
                    aria-hidden="true"
                    size={14}
                    className="shrink-0 -translate-x-1 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100"
                  />
                </span>
              </Link>
            </Reveal>
          ))}

          {works.length === 0 ? (
            <Reveal className="col-span-3">
              <p className="self-center rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                New creative work will appear here after it is published.
              </p>
            </Reveal>
          ) : null}
        </div>

        {/* Copy */}
        <div className="order-1 lg:order-2">
          <Reveal from="right">
            <SectionHeading
              eyebrow="Beyond the keyboard"
              title="A creative side"
              description="A collection of visual ideas, artwork, and experiments beyond software."
            />
          </Reveal>

          <Reveal from="right" delay={120}>
            <p className="max-w-xl leading-7 text-muted-foreground">
              Explore selected creative work, including images and video, in the
              gallery.
            </p>
          </Reveal>

          <Reveal from="right" delay={220}>
            <Link
              href="/art-gallery"
              className="group mt-7 inline-flex min-h-11 items-center gap-2 overflow-hidden rounded-full border border-border px-5 py-2.5 text-sm font-medium transition-colors duration-300 hover:border-brand/50 hover:text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              View the art gallery
              <ArrowUpRight
                aria-hidden="true"
                size={16}
                className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </Link>
          </Reveal>
        </div>
      </div>
    </ContentSection>
  );
}