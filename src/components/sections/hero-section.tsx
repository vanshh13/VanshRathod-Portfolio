import Link from "next/link";
import {
  ArrowDown,
  ArrowUpRight,
  FileText,
  Github,
  Linkedin,
} from "lucide-react";
import { ProfileCharacterCard } from "@/components/profile-character-card";
import { RotatingHeroTitle } from "@/components/sections/rotating-hero-title";
import { resumeUrl as fallbackResumeUrl } from "@/lib/portfolio-links";
import type { Profile } from "@/lib/profile-types";

interface HeroSectionProps {
  profile: Profile | null;
}

export function HeroSection({ profile }: HeroSectionProps) {
  if (!profile) {
    return (
      <section
        id="home"
        className="flex min-h-[min(760px,100svh)] items-center px-6 pb-20 pt-32 sm:px-10 lg:px-16"
      >
        <div className="mx-auto w-full max-w-6xl">
          <p className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-brand">
            Portfolio
          </p>
          <h1 className="max-w-3xl font-heading text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
            Public profile not published yet
          </h1>
          <p className="mt-5 max-w-xl leading-7 text-muted-foreground">
            Profile details will appear here once they are published.
          </p>
        </div>
      </section>
    );
  }

  const name =
    profile.fullName.trim() || profile.displayName?.trim() || "Portfolio";
  const titles = profile.titles
    .slice()
    .sort((left, right) => left.displayOrder - right.displayOrder)
    .map(({ title }) => title.trim())
    .filter(Boolean);
  const heroTitles = titles.length
    ? titles
    : [profile.professionalTitle?.trim() || "Software Developer"];
  const title = heroTitles[0];
  const currentResumeUrl = profile.resumeUrl?.trim() || fallbackResumeUrl;

  return (
    <section
      id="home"
      className="relative isolate flex min-h-[min(860px,100svh)] items-center overflow-hidden px-6 pb-20 pt-32 sm:px-10 lg:px-16"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-60"
        style={{
          backgroundImage:
            "linear-gradient(to right, color-mix(in oklch, var(--border) 40%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in oklch, var(--border) 40%, transparent) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          maskImage: "linear-gradient(to bottom, black, transparent 80%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-36 top-1/4 -z-10 size-[30rem] rounded-full bg-brand/10 blur-[120px]"
      />

      <div className="mx-auto grid w-full max-w-6xl items-center gap-14 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <h1 className="max-w-4xl font-heading text-5xl font-semibold leading-[0.98] tracking-[-0.055em] sm:text-7xl lg:text-8xl">
            {name.split(" ").map((word, index) => (
              <span className="block" key={`${word}-${index}`}>
                {index === 0 ? word : <span className="text-brand">{word}</span>}
              </span>
            ))}
          </h1>
          <p className="mt-7 text-xl font-medium text-foreground sm:text-2xl">
            <RotatingHeroTitle titles={heroTitles} />
          </p>
          <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            {profile.introduction}
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="#projects"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground transition-transform hover:-translate-y-0.5 hover:bg-brand/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Explore projects <ArrowUpRight aria-hidden="true" size={16} />
            </Link>
            <Link
              href="#about"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-brand/50 hover:text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              More about me <ArrowDown aria-hidden="true" size={16} />
            </Link>
            <a
              href={currentResumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View resume in a new tab"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-brand/50 hover:text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <FileText aria-hidden="true" size={16} />
              View resume
              <ArrowUpRight aria-hidden="true" size={16} />
            </a>
          </div>

          {profile.socialLinks.length > 0 ? (
            <div className="mt-9 flex items-center gap-3">
              <span className="mr-1 text-xs uppercase tracking-[0.14em] text-muted-foreground">
                Find me
              </span>
              {profile.socialLinks
                .slice()
                .sort((left, right) => left.displayOrder - right.displayOrder)
                .map((social) => {
                  const Icon =
                    social.platform.toLowerCase() === "github"
                      ? Github
                      : social.platform.toLowerCase() === "linkedin"
                        ? Linkedin
                        : ArrowUpRight;

                  return (
                    <a
                      key={social.platform}
                      href={social.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={social.label}
                      className="grid size-10 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:border-brand/50 hover:text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      <Icon aria-hidden="true" size={17} />
                    </a>
                  );
                })}
            </div>
          ) : null}
        </div>

        <div className="relative mx-auto flex aspect-square w-full max-w-[25rem] items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-4 rounded-full border border-border"
          />
          <div
            aria-hidden="true"
            className="absolute inset-12 rounded-full border border-dashed border-brand/25"
          />
          <ProfileCharacterCard profile={profile} name={name} title={title} />
          {/* <div className="absolute bottom-5 left-0 max-w-[72%] break-words rounded-2xl border border-border bg-card/90 px-4 py-3 shadow-xl backdrop-blur sm:max-w-[85%]">
            <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
              Profile
            </p>
            <p className="mt-1 break-words text-sm font-medium">
              {profile.professionalSummary ?? profile.titles[0]?.title ?? title}
            </p>
          </div>
          <div className="absolute right-0 top-8 max-w-[72%] break-words rounded-2xl border border-border bg-card/90 px-4 py-3 shadow-xl backdrop-blur sm:max-w-[85%]">
            <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
              Focus
            </p>
            <p className="mt-1 break-words text-sm font-medium">{title}</p>
          </div> */}
        </div>
      </div>
    </section>
  );
}

