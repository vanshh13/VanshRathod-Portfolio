"use client";

import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import { ContentSection } from "@/components/content-section";
import { EmptyState } from "@/components/empty-state";
import { SectionHeading } from "@/components/section-heading";
import type {
  PublicSkill,
  PublicSkillCatalog,
} from "@/lib/public-content-types";
import {
  fetchPublicContent,
  publicContentQueryKeys,
} from "@/lib/public-content-queries";

const PROFICIENCY_LEVELS: Record<string, number> = {
  beginner: 1,
  basic: 1,
  novice: 1,
  intermediate: 2,
  competent: 2,
  proficient: 2,
  advanced: 3,
  expert: 3,
  master: 3,
};

function getProficiencyDots(level: string | null | undefined): number {
  if (!level) return 0;
  const key = level.trim().toLowerCase();
  return PROFICIENCY_LEVELS[key] ?? 2;
}

function SkillTile({ skill }: { skill: PublicSkill }) {
  const dots = getProficiencyDots(skill.proficiencyLevel);

  return (
    <div
      title={
        skill.proficiencyLevel
          ? `${skill.name}: ${skill.proficiencyLevel.toLowerCase()}`
          : skill.name
      }
      className="group/skill relative flex items-center gap-3 rounded-2xl border border-border/70 bg-foreground/[0.02] p-3 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-brand/40 hover:bg-brand/[0.06] hover:shadow-sm"
    >
      {/* Icon frame — centered & balanced */}
      <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-border/70 bg-background/85 shadow-inner transition-colors duration-200 group-hover/skill:border-brand/40 group-hover/skill:bg-brand/10">
        {skill.iconUrl ? (
          <Image
            src={skill.iconUrl}
            alt=""
            aria-hidden="true"
            width={22}
            height={22}
            unoptimized
            referrerPolicy="no-referrer"
            className="size-[22px] object-contain object-center"
          />
        ) : (
          <span
            aria-hidden="true"
            className="font-heading text-sm font-bold text-brand/80"
          >
            {skill.name.slice(0, 1).toUpperCase()}
          </span>
        )}
      </span>

      {/* Name + proficiency */}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-foreground/95">
          {skill.name}
        </span>
        {skill.proficiencyLevel ? (
          <span className="mt-1 flex items-center gap-1.5">
            {dots > 0 ? (
              <span aria-hidden="true" className="flex items-center gap-0.5">
                {[1, 2, 3].map((step) => (
                  <span
                    key={step}
                    className={`size-1.5 rounded-full transition-colors duration-200 ${
                      step <= dots
                        ? "bg-brand"
                        : "bg-foreground/15 group-hover/skill:bg-foreground/25"
                    }`}
                  />
                ))}
              </span>
            ) : null}
            <span className="truncate text-[11px] font-medium capitalize text-muted-foreground">
              {skill.proficiencyLevel.toLowerCase()}
            </span>
          </span>
        ) : null}
      </span>
    </div>
  );
}

export function SkillsSection({
  catalog: initialCatalog,
}: {
  catalog: PublicSkillCatalog;
}) {
  const skillsQuery = useQuery({
    queryKey: publicContentQueryKeys.skills(),
    queryFn: () =>
      fetchPublicContent<PublicSkillCatalog>("/api/public-content/skills"),
    initialData: initialCatalog,
  });
  const catalog = skillsQuery.data;
  const categories = catalog.categories
    .slice()
    .sort((left, right) => left.displayOrder - right.displayOrder);
  const groups = [
    ...categories
      .filter((category) => category.skills.length > 0)
      .map((category) => ({
        id: category.id,
        title: category.name,
        description: category.description,
        skills: category.skills,
      })),
    ...(catalog.uncategorizedSkills.length
      ? [
          {
            id: "uncategorized",
            title: "Other skills",
            description: null,
            skills: catalog.uncategorizedSkills,
          },
        ]
      : []),
  ];

  return (
    <ContentSection id="skills" contentClassName="relative">
      <SectionHeading
        eyebrow="Tools of the trade"
        title="Skills & technologies"
        description="Technologies and tools included in the published skills catalog."
      />

      {skillsQuery.isError ? (
        <div
          role="status"
          className="mb-8 inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3.5 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur-sm"
        >
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-amber-500/80"
          />
          Skills could not be refreshed. Showing the last available content.
        </div>
      ) : skillsQuery.isFetching ? (
        <div
          role="status"
          className="mb-8 inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3.5 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur-sm"
        >
          <span
            aria-hidden="true"
            className="size-1.5 animate-pulse rounded-full bg-brand"
          />
          Refreshing skills…
        </div>
      ) : null}

      {groups.length ? (
        <div className="grid gap-6 md:grid-cols-2">
          {groups.map((group) => (
            <article
              key={group.id}
              className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card/60 p-6 backdrop-blur-sm transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-brand/40 hover:bg-card/80 hover:shadow-lg hover:shadow-brand/5 sm:p-7"
            >
              {/* Top brand accent */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand/50 to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-100"
              />
              {/* Corner glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 size-40 rounded-full bg-brand/[0.08] opacity-70 blur-3xl transition-opacity duration-300 group-hover:opacity-100"
              />

              {/* Header */}
              <div className="relative flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand/90">
                    Category
                  </p>
                  <h3 className="mt-1.5 font-heading text-xl font-semibold tracking-tight sm:text-2xl">
                    {group.title}
                  </h3>
                  {group.description ? (
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {group.description}
                    </p>
                  ) : null}
                </div>
                <span className="shrink-0 rounded-full border border-border/70 bg-background/70 px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums text-muted-foreground">
                  {group.skills.length}{" "}
                  {group.skills.length === 1 ? "skill" : "skills"}
                </span>
              </div>

              {/* Skill grid */}
              <div className="relative mt-5 grid flex-1 grid-cols-1 content-start gap-2.5 sm:grid-cols-2">
                {group.skills.map((skill) => (
                  <SkillTile key={skill.id} skill={skill} />
                ))}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No skills published yet"
          description="Published skills will appear here once they are added to the catalog."
        />
      )}
    </ContentSection>
  );
}