"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ExternalLink, Github } from "lucide-react";
import { ContentSection } from "@/components/content-section";
import { EmptyState } from "@/components/empty-state";
import { PortfolioMedia } from "@/components/portfolio-media";
import { SectionHeading } from "@/components/section-heading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { PortfolioProject } from "@/lib/portfolio-content";

interface ProjectGridProps {
  projects: PortfolioProject[];
}

export function ProjectGrid({ projects }: ProjectGridProps) {
  const [showAll, setShowAll] = useState(false);

  const displayedProjects = showAll ? projects : projects.slice(0, 6);

  return (
    <ContentSection id="projects">
        <SectionHeading
          eyebrow="Selected work"
          title="Projects"
          description="A selection of web applications, platforms, and experiments."
        />

        {projects.length ? (
          <>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {displayedProjects.map((project) => (
                <Card
                  key={`${project.title}-${project.links[0]?.url ?? "project"}`}
                  className="group min-w-0 gap-0 border-border bg-card/60 py-0 transition duration-300 hover:-translate-y-1 hover:border-brand/35 hover:bg-card"
                >
                  <Link
                    href={`/projects/${project.slug}`}
                    className="block rounded-t-xl text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    aria-label={`View details for ${project.title}`}
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                      {project.imageUrls[0] ? (
                        <PortfolioMedia
                          src={project.imageUrls[0]}
                          alt={`${project.title} project preview`}
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-[1.035] motion-reduce:transition-none"
                        />
                      ) : (
                        <div className="grid size-full place-items-center text-muted-foreground">
                          <span className="font-heading text-5xl font-semibold">
                            {project.title.slice(0, 1)}
                          </span>
                        </div>
                      )}
                      <span className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                      {project.category ? (
                        <Badge
                          variant="secondary"
                          className="absolute bottom-3 left-3 border border-white/10 bg-black/55 text-white backdrop-blur"
                        >
                          {project.category}
                        </Badge>
                      ) : null}
                    </div>

                    <CardHeader className="px-5 pb-2 pt-5">
                      <CardTitle className="text-lg font-semibold">
                        {project.title}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="px-5 pb-5">
                      <p className="line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-muted-foreground">
                        {project.summary}
                      </p>
                      <div className="mt-4 flex min-h-6 flex-wrap gap-1.5">
                        {project.skills.slice(0, 4).map((skill) => (
                          <Badge
                            key={skill}
                            variant="outline"
                            className="h-6 border-border text-[0.68rem] font-normal text-muted-foreground"
                          >
                            {skill}
                          </Badge>
                        ))}
                        {project.skills.length > 4 ? (
                          <Badge
                            variant="outline"
                            className="h-6 border-border text-[0.68rem] font-normal text-muted-foreground"
                          >
                            +{project.skills.length - 4}
                          </Badge>
                        ) : null}
                      </div>
                    </CardContent>
                  </Link>
                  {project.links.length ? (
                    <CardContent className="px-5 pb-5 pt-0">
                      <div className="flex flex-wrap gap-2">
                        {project.links.map((link) => (
                          <a
                            key={`${link.label}-${link.url}`}
                            href={link.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:border-brand/40 hover:text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                          >
                            {link.type === "REPOSITORY" ? (
                              <Github aria-hidden="true" size={14} />
                            ) : (
                              <ExternalLink aria-hidden="true" size={14} />
                            )}
                            {link.label}
                          </a>
                        ))}
                      </div>
                    </CardContent>
                  ) : null}
                </Card>
              ))}
            </div>
            {projects.length > 6 ? (
              <div className="mt-10 flex justify-center">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => setShowAll((value) => !value)}
                >
                  {showAll ? "Show fewer projects" : "See all projects"}
                  <ArrowUpRight aria-hidden="true" />
                </Button>
              </div>
            ) : null}
          </>
        ) : (
          <EmptyState
            title="No published projects yet"
            description="Published projects will appear here as soon as they are available."
          />
        )}
    </ContentSection>
  );
}
