import { Suspense, type ReactNode } from "react";
import { AboutSection } from "@/components/sections/about-section";
import { CareerSection } from "@/components/sections/career-section";
import { ContactSection } from "@/components/sections/contact-section";
import { CreativeSection } from "@/components/sections/creative-section";
import { HeroSection } from "@/components/sections/hero-section";
import { ProjectGrid } from "@/components/sections/project-grid";
import { SkillsSection } from "@/components/sections/skills-section";
import {
  legacyAboutSections,
  legacyProfile,
  toPortfolioProject,
  type AboutSection as AboutSectionData,
  type PublicProject,
} from "@/lib/portfolio-content";
import type { Profile } from "@/lib/profile-types";
import {
  ApiRequestError,
  getApi,
  publicContentRequestOptions,
} from "@/lib/api-client";
import type {
  PublicCareerEntry,
  PublicSkillCatalog,
} from "@/lib/public-content-types";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

const emptySkillCatalog: PublicSkillCatalog = {
  categories: [],
  uncategorizedSkills: [],
};

interface PublicDataResult<T> {
  data: T;
  usedFallback: boolean;
}

async function loadPublicData<T>(
  label: string,
  request: Promise<T>,
  fallback: T,
  notFound?: T,
): Promise<PublicDataResult<T>> {
  try {
    return { data: await request, usedFallback: false };
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) {
      return {
        data: notFound === undefined ? fallback : notFound,
        usedFallback: false,
      };
    }

    console.error(`Unable to load public ${label} from the API`, error);
    return { data: fallback, usedFallback: true };
  }
}

const bone = "animate-pulse bg-muted/60 motion-reduce:animate-none";

function Bones({ count, className }: { count: number; className: string }) {
  return Array.from({ length: count }, (_, index) => (
    <div key={index} className={`${bone} ${className}`} />
  ));
}

function SectionFallback({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-busy="true"
      className="mx-auto max-w-6xl px-6 py-20 sm:px-10 lg:px-16"
    >
      <p role="status" className="sr-only">
        Loading {label}
      </p>
      <div className={`${bone} h-9 w-48 rounded-lg`} />
      <div className={`${bone} mt-4 h-4 max-w-md rounded-full`} />
      <div className="mt-10">{children}</div>
    </section>
  );
}

function HeroFallback() {
  return (
    <section
      aria-busy="true"
      className="mx-auto grid min-h-[min(860px,100svh)] max-w-6xl items-center gap-14 px-6 pb-20 pt-32 sm:px-10 lg:grid-cols-[1.2fr_0.8fr] lg:px-16"
    >
      <p role="status" className="sr-only">
        Loading introduction
      </p>
      <div className="space-y-5">
        <div className={`${bone} h-8 w-48 rounded-full`} />
        <div className={`${bone} h-32 max-w-lg rounded-2xl`} />
        <Bones count={2} className="h-4 max-w-xl rounded-full" />
        <div className="flex gap-3 pt-4">
          <Bones count={2} className="h-11 w-36 rounded-full" />
        </div>
      </div>
      <div className={`${bone} mx-auto aspect-square w-full max-w-[25rem] rounded-full`} />
    </section>
  );
}

const cardsFallback = (
  <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
    <Bones count={3} className="h-80 rounded-2xl" />
  </div>
);

const rowsFallback = (
  <div className="space-y-4">
    <Bones count={3} className="h-28 rounded-2xl" />
  </div>
);

const chipsFallback = (
  <div className="flex flex-wrap gap-3">
    <Bones count={10} className="h-10 w-28 rounded-full" />
  </div>
);

function FallbackNotice() {
  return (
    <p
      role="status"
      className="mx-auto mt-8 w-fit max-w-[90%] rounded-full border border-border bg-card/60 px-4 py-2 text-center text-sm text-muted-foreground"
    >
      Some of the latest content couldn’t load. Please try again shortly.
    </p>
  );
}

type ProfileResult = PublicDataResult<Profile | null>;

async function ProfileContent({ result }: { result: Promise<ProfileResult> }) {
  const profileResult = await result;
  return (
    <>
      {profileResult.data ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Person",
              name: profileResult.data.fullName,
              url: env.SITE_URL,
              jobTitle: profileResult.data.professionalTitle,
              description:
                profileResult.data.professionalSummary ??
                profileResult.data.introduction,
              sameAs: profileResult.data.socialLinks.map((link) => link.url),
            }).replace(/</g, "\\u003c"),
          }}
        />
      ) : null}
      {profileResult.usedFallback ? <FallbackNotice /> : null}
      <HeroSection profile={profileResult.data} />
    </>
  );
}

async function AboutContent({ profileResult }: { profileResult: Promise<ProfileResult> }) {
  const [result, profile] = await Promise.all([
    loadPublicData(
      "about sections",
      getApi<{ sections: AboutSectionData[] }>(
        "/api/v1/public/about",
        publicContentRequestOptions,
      ).then(({ sections }) => sections),
      legacyAboutSections,
      [],
    ),
    profileResult,
  ]);
  return (
    <>
      {result.usedFallback ? <FallbackNotice /> : null}
      <AboutSection sections={result.data} profile={profile.data} />
    </>
  );
}

async function CareerContent() {
  const result = await loadPublicData(
    "career",
    getApi<{ entries: PublicCareerEntry[] }>(
      "/api/v1/public/career",
      publicContentRequestOptions,
    ).then(({ entries }) => entries),
    [],
  );
  return (
    <>
      {result.usedFallback ? <FallbackNotice /> : null}
      <CareerSection entries={result.data} />
    </>
  );
}

async function SkillsContent() {
  const result = await loadPublicData(
    "skills",
    getApi<PublicSkillCatalog>(
      "/api/v1/public/skills",
      publicContentRequestOptions,
    ),
    emptySkillCatalog,
  );
  return (
    <>
      {result.usedFallback ? <FallbackNotice /> : null}
      <SkillsSection catalog={result.data} />
    </>
  );
}

async function ProjectsContent() {
  const result = await loadPublicData(
    "projects",
    getApi<{ projects: PublicProject[] }>(
      "/api/v1/public/projects",
      publicContentRequestOptions,
    ).then(({ projects }) => projects.map(toPortfolioProject)),
    [],
    [],
  );
  return (
    <>
      {result.usedFallback ? <FallbackNotice /> : null}
      <ProjectGrid projects={result.data} />
    </>
  );
}

async function ContactContent({ result }: { result: Promise<ProfileResult> }) {
  const profileResult = await result;
  return <ContactSection profile={profileResult.data} />;
}

export default function Home() {
  const profileResult = loadPublicData<Profile | null>(
    "profile",
    getApi<{ profile: Profile }>(
      "/api/v1/public/profile",
      publicContentRequestOptions,
    ).then(({ profile }) => profile),
    legacyProfile,
    null,
  );

  return (
    <main className="overflow-x-clip [&>section+section]:border-t [&>section+section]:border-border">
      <Suspense fallback={<HeroFallback />}>
        <ProfileContent result={profileResult} />
      </Suspense>
      <Suspense fallback={<SectionFallback label="about">{rowsFallback}</SectionFallback>}>
        <AboutContent profileResult={profileResult} />
      </Suspense>
      <Suspense fallback={<SectionFallback label="career">{rowsFallback}</SectionFallback>}>
        <CareerContent />
      </Suspense>
      <Suspense fallback={<SectionFallback label="skills">{chipsFallback}</SectionFallback>}>
        <SkillsContent />
      </Suspense>
      <Suspense fallback={<SectionFallback label="projects">{cardsFallback}</SectionFallback>}>
        <ProjectsContent />
      </Suspense>
      <Suspense fallback={<SectionFallback label="creative">{cardsFallback}</SectionFallback>}>
        <CreativeSection />
      </Suspense>
      <Suspense fallback={<SectionFallback label="contact">{rowsFallback}</SectionFallback>}>
        <ContactContent result={profileResult} />
      </Suspense>
    </main>
  );
}