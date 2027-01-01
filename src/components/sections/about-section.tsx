import { SectionHeading } from "@/components/section-heading";
import { ContentSection } from "@/components/content-section";
import { EmptyState } from "@/components/empty-state";
import type { AboutSection as AboutSectionData } from "@/lib/portfolio-content";
import type { Profile } from "@/lib/profile-types";

interface AboutSectionProps {
  sections: AboutSectionData[];
  profile: Profile | null;
}

export function AboutSection({ sections, profile }: AboutSectionProps) {
  const ordered = sections
    .slice()
    .sort((left, right) => left.displayOrder - right.displayOrder);

  return (
    <ContentSection
      id="about"
      contentClassName="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16"
    >
      {/* Left: heading + summary card */}
      <div className="lg:sticky lg:top-28 lg:self-start">
        <SectionHeading
          eyebrow="Get to know me"
          title="About me"
          description={
            profile?.professionalSummary ??
            "The path, curiosity, and principles behind the work."
          }
        />

        {profile ? (
          <div className="rounded-3xl border border-border bg-card/70 p-6 shadow-sm sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
              In a nutshell
            </p>
            <p className="mt-4 font-heading text-2xl font-medium leading-snug tracking-tight">
              I enjoy turning ideas into practical, thoughtful software.
            </p>
            {profile.location ? (
              <p className="mt-5 inline-flex items-center gap-2 text-sm text-muted-foreground">
                <span
                  aria-hidden="true"
                  className="inline-block size-1.5 rounded-full bg-brand"
                />
                Based in {profile.location}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-border p-6 text-sm leading-6 text-muted-foreground">
            About details will appear here when the profile is published.
          </div>
        )}
      </div>

      {/* Right: numbered cards */}
      <div className="space-y-4">
        {ordered.length ? (
          ordered.map((section, index) => (
            <article
              key={section.sectionKey}
              className="group rounded-3xl border border-border bg-foreground/[0.025] p-6 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-brand/40 hover:bg-foreground/[0.04] hover:shadow-lg hover:shadow-brand/5 sm:p-8"
            >
              <div className="flex items-start gap-4">
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full border border-border bg-background font-mono text-xs font-semibold tabular-nums text-brand transition-colors duration-300 group-hover:border-brand/50 group-hover:bg-brand/10"
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-heading text-xl font-semibold tracking-tight sm:text-2xl">
                    {section.title}
                  </h3>
                  <p className="mt-3 whitespace-pre-line text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8">
                    {section.body}
                  </p>
                </div>
              </div>
            </article>
          ))
        ) : (
          <EmptyState
            title="No about details published yet"
            description="Published biography details will appear here when available."
          />
        )}
      </div>
    </ContentSection>
  );
}