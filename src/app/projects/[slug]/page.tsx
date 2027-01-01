import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { cache, type ReactNode } from "react";
import { ArrowLeft, ArrowUpRight, CalendarDays, ExternalLink, Github } from "lucide-react";
import { notFound } from "next/navigation";
import { ProjectMarkdown } from "@/components/project-markdown";
import { ProjectMediaGallery } from "@/components/project-media-gallery";
import { PortfolioMedia } from "@/components/portfolio-media";
import { Badge } from "@/components/ui/badge";
import type { PublicProject } from "@/lib/portfolio-content";
import {
  ApiRequestError,
  getApi,
  publicContentRequestOptions,
} from "@/lib/api-client";

const getProject = cache(async (slug: string) => {
  try {
    const { project } = await getApi<{ project: PublicProject }>(
      `/api/v1/public/projects/${encodeURIComponent(slug)}`,
      publicContentRequestOptions,
    );
    return project;
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) return null;
    throw error;
  }
});

const getProjects = cache(async () => {
  const { projects } = await getApi<{ projects: PublicProject[] }>(
    "/api/v1/public/projects",
    publicContentRequestOptions,
  );
  return projects;
});

function formatProjectDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00.000Z`));
}

function projectDuration(project: PublicProject) {
  const { startedOn, completedOn, status } = project;
  if (startedOn && completedOn) {
    return `${formatProjectDate(startedOn)} – ${formatProjectDate(completedOn)}`;
  }
  if (startedOn && status === "IN_PROGRESS") return `${formatProjectDate(startedOn)} – Present`;
  const date = startedOn ?? completedOn;
  return date ? formatProjectDate(date) : null;
}

function statusLabel(status: PublicProject["status"]) {
  return status.replace(/_/g, " ").toLowerCase().replace(/^./, (value) => value.toUpperCase());
}

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-28 border-t border-border py-12 first:border-t-0 first:pt-0">
      <h2 id={`${id}-title`} className="mb-7 font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
        {title}
      </h2>
      {children}
    </section>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) {
    return {
      title: "Project not found",
      robots: { index: false, follow: false },
    };
  }

  const title = project.title;
  const description = project.summary
    ? truncateDescription(project.summary)
    : `${project.title} project details and technologies.`;
  const image = project.coverUrl
    ? { url: project.coverUrl, alt: project.coverAltText ?? project.title }
    : { url: "/opengraph-image", alt: "Vansh Rathod portfolio" };
  const canonical = `/projects/${encodeURIComponent(project.slug)}`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      type: "website",
      url: canonical,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image.url],
    },
  };
}

function truncateDescription(value: string): string {
  const normalized = value.replace(/\s+/g, " ").trim();
  return normalized.length > 160
    ? `${normalized.slice(0, 157).trimEnd()}...`
    : normalized;
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) notFound();

  const projects = await getProjects();
  // Same category first, then fill the remaining places with other projects.
  const otherProjects = projects.filter((item) => item.slug !== project.slug);
  const isRelated = (item: PublicProject) =>
    Boolean(project.category) && item.category === project.category;
  const suggestedProjects = [
    ...otherProjects.filter(isRelated),
    ...otherProjects.filter((item) => !isRelated(item)),
  ].slice(0, 3);

  const groupedSkills = new Map<string, PublicProject["skills"]>();
  for (const skill of project.skills) {
    const category = skill.category ?? "Other technologies";
    groupedSkills.set(category, [...(groupedSkills.get(category) ?? []), skill]);
  }

  const overview = (
    [
      ["The problem", project.details?.problem],
      ["The solution", project.details?.solution],
      ["Implementation", project.details?.implementation],
      ["Outcomes", project.details?.outcomes],
    ] as const
  ).filter(([, content]) => content);
  const documentation = project.details?.documentationMarkdown;
  const hasOverview = Boolean(overview.length || documentation || project.summary);
  const visibleMedia = project.images.filter(
    (item) => item.isVisible !== false && item.publicUrl,
  );
  const contentSections = project.sections
    .map((section) => ({
      ...section,
      media: section.media.filter((item) => item.isVisible !== false && item.publicUrl),
    }))
    .filter(
      (section) =>
        section.title ||
        section.description ||
        section.contentMarkdown ||
        section.media.length > 0,
    );
  const duration = projectDuration(project);
  const projectLinks = project.links.filter((link) => link.url);

  const sectionImageIds = new Set(
    contentSections.flatMap((section) => section.media.map((item) => item.id)),
  );
  const galleryImages = visibleMedia.filter(
    (item): item is typeof item & { publicUrl: string } =>
      item.publicUrl !== null && !sectionImageIds.has(item.id),
  );

  const contents = [
    ...(hasOverview ? [{ id: "overview", title: "Overview" }] : []),
    ...project.features.map((feature, index) => ({
      id: `feature-${index}`,
      title: feature.title,
    })),
    ...(groupedSkills.size ? [{ id: "technologies", title: "Technologies" }] : []),
    ...contentSections.map((s) => ({ id: `section-${s.sectionKey}`, title: s.title })),
    ...(galleryImages.length ? [{ id: "project-gallery-title", title: "Gallery" }] : []),
  ];
  const showSidebarNav = contents.length >= 2;

  return (
    <main className="mx-auto w-full max-w-6xl px-6 pb-10 pt-28 sm:px-10 sm:pb-14 sm:pt-32 lg:px-16">
      <Link
        href="/#projects"
        className={`-ml-3 mb-5 inline-flex min-h-5 items-center gap-2 rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground ${focusRing}`}
      >
        <ArrowLeft aria-hidden="true" size={16} />
        Back to all projects
      </Link>

      <article>
        <header>
          <h1 className="max-w-4xl text-balance font-heading text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
            {project.title}
          </h1>
          {project.summary ? (
            <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground sm:text-xl">
              {project.summary}
            </p>
          ) : null}

          {projectLinks.length ? (
            <div className="mt-8 flex flex-wrap gap-3">
              {projectLinks.map((link, index) => (
                <a
                  key={`${link.linkType}-${link.url}`}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors ${focusRing} ${
                    index === 0
                      ? "bg-brand text-brand-foreground hover:bg-brand/90"
                      : "border border-border hover:border-brand/60"
                  }`}
                >
                  {link.linkType === "REPOSITORY" ? (
                    <Github aria-hidden="true" size={16} />
                  ) : (
                    <ExternalLink aria-hidden="true" size={16} />
                  )}
                  {link.label}
                  <ArrowUpRight aria-hidden="true" size={15} />
                </a>
              ))}
            </div>
          ) : null}

          {project.coverUrl ? (
            <div className="relative mt-12 aspect-[16/10] overflow-hidden rounded-2xl border border-border bg-muted sm:aspect-[16/8]">
              <PortfolioMedia
                src={project.coverUrl}
                alt={project.coverAltText ?? `${project.title} project cover`}
                sizes="(max-width: 1152px) 100vw, 1024px"
              />
            </div>
          ) : null}

          <dl className="mt-8 flex flex-wrap gap-x-14 gap-y-5 border-b border-border pb-8 text-sm">
            <div>
              <dt className="text-muted-foreground">Status</dt>
              <dd className="mt-1 font-medium">{statusLabel(project.status)}</dd>
            </div>
            {project.category ? (
              <div>
                <dt className="text-muted-foreground">Category</dt>
                <dd className="mt-1 font-medium">{project.category}</dd>
              </div>
            ) : null}
            {duration ? (
              <div>
                <dt className="text-muted-foreground">Timeline</dt>
                <dd className="mt-1 flex items-center gap-2 font-medium">
                  <CalendarDays aria-hidden="true" size={15} />
                  {duration}
                </dd>
              </div>
            ) : null}
            {project.skills.length ? (
              <div>
                <dt className="text-muted-foreground">Built with</dt>
                <dd className="mt-2 flex flex-wrap gap-2">
                  {project.skills.slice(0, 5).map((skill) => (
                    <Badge key={skill.slug} variant="outline">{skill.name}</Badge>
                  ))}
                  {project.skills.length > 5 ? (
                    <Badge variant="outline">+{project.skills.length - 5}</Badge>
                  ) : null}
                </dd>
              </div>
            ) : null}
          </dl>
        </header>

        <div
          className={`mt-12 grid gap-12 ${
            showSidebarNav ? "lg:grid-cols-[180px_minmax(0,1fr)]" : ""
          }`}
        >
          {showSidebarNav ? (
            <nav aria-label="On this page" className="hidden lg:block">
              <ul className="sticky top-28 space-y-1 border-l border-border">
                {contents.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className={`-ml-px block border-l border-transparent py-1.5 pl-4 text-sm text-muted-foreground transition-colors hover:border-brand hover:text-foreground ${focusRing}`}
                    >
                      {item.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}

          <div className="min-w-0">
            {hasOverview ? (
              <Section id="overview" title="Project overview">
                {overview.length ? (
                  <div className="space-y-8">
                    {overview.map(([title, content]) => (
                      <div key={title} className="grid gap-2 md:grid-cols-[160px_minmax(0,1fr)] md:gap-8">
                        <h3 className="font-heading text-lg font-semibold">{title}</h3>
                        <ProjectMarkdown content={content!} />
                      </div>
                    ))}
                  </div>
                ) : null}
                {documentation ? (
                  <div className="mt-10"><ProjectMarkdown content={documentation} /></div>
                ) : null}
                {!overview.length && !documentation && project.summary ? (
                  <ProjectMarkdown content={project.summary} />
                ) : null}
              </Section>
            ) : null}

            {project.features.map((feature, index) => (
              <Section
                key={`${feature.title}-${feature.displayOrder}`}
                id={`feature-${index}`}
                title={feature.title}
              >
                {feature.iconUrl ? (
                  <div className="mb-6 overflow-hidden rounded-2xl border border-border bg-muted">
                    <Image
                      src={feature.iconUrl}
                      alt={feature.title}
                      width={1600}
                      height={1000}
                      unoptimized
                      className="h-auto max-h-[720px] w-full object-contain"
                    />
                  </div>
                ) : null}
                {feature.description ? <ProjectMarkdown content={feature.description} /> : null}
              </Section>
            ))}

            {groupedSkills.size ? (
              <Section id="technologies" title="Technical implementation">
                <div className="divide-y divide-border">
                  {[...groupedSkills.entries()].map(([category, skills]) => (
                    <div key={category} className="grid gap-4 py-6 first:pt-0 md:grid-cols-[160px_minmax(0,1fr)] md:gap-8">
                      <h3 className="font-heading text-lg font-semibold">{category}</h3>
                      <ul className="grid gap-5 sm:grid-cols-2">
                        {skills.map((skill) => (
                          <li key={skill.slug} className="flex items-start gap-3">
                            {skill.iconUrl ? (
                              <Image src={skill.iconUrl} alt="" width={20} height={20} unoptimized className="mt-0.5 size-5 object-contain" />
                            ) : null}
                            <div>
                              <p className="font-medium">{skill.name}</p>
                              {skill.description ? (
                                <p className="mt-1 text-sm leading-6 text-muted-foreground">{skill.description}</p>
                              ) : null}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </Section>
            ) : null}

            {contentSections.map((section) => (
              <Section key={section.sectionKey} id={`section-${section.sectionKey}`} title={section.title}>
                <div className="space-y-4">
                  {section.description ? <ProjectMarkdown content={section.description} /> : null}
                  {section.contentMarkdown ? <ProjectMarkdown content={section.contentMarkdown} /> : null}
                </div>
                {section.media.length ? (
                  <ProjectMediaGallery
                    media={section.media}
                    projectTitle={project.title}
                    heading={null}
                    layout="stack"
                  />
                ) : null}
              </Section>
            ))}

            {galleryImages.length ? (
              <ProjectMediaGallery media={galleryImages} projectTitle={project.title} />
            ) : null}
          </div>
        </div>

        {suggestedProjects.length ? (
          <section aria-labelledby="suggested-projects" className="mt-16 border-t border-border pt-10">
            <h2 id="suggested-projects" className="font-heading text-2xl font-semibold sm:text-3xl">
              More projects
            </h2>
            <ul className="mt-7 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {suggestedProjects.map((item) => (
                <li key={item.slug}>
                  <Link href={`/projects/${item.slug}`} className={`group block rounded-2xl ${focusRing}`}>
                    <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-border bg-muted transition-colors group-hover:border-brand/60">
                      {item.coverUrl ? (
                        <PortfolioMedia
                          src={item.coverUrl}
                          alt={item.coverAltText ?? `${item.title} project cover`}
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        />
                      ) : null}
                    </div>
                    <h3 className="mt-4 font-heading text-lg font-semibold group-hover:text-brand">{item.title}</h3>
                    {item.summary ? (
                      <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted-foreground">{item.summary}</p>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </article>
    </main>
  );
}