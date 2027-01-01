"use client";

import { useQuery } from "@tanstack/react-query";
import { BriefcaseBusiness, Code2, Palette, Trophy } from "lucide-react";
import { FormStatus } from "@/components/form-fields";
import { adminRequest } from "@/lib/admin-api";

type AdminRecord = Record<string, unknown>;

interface PortfolioStats {
  completedProjects: number;
  totalProjects: number;
  publicSkills: number;
  publicCareerEntries: number;
  publicCreativeWorks: number;
}

function isRecord(value: unknown): value is AdminRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readRecords(payload: unknown, key: string): AdminRecord[] {
  if (!isRecord(payload) || !Array.isArray(payload[key]) || !payload[key].every(isRecord)) {
    throw new Error(`The admin ${key} endpoint returned invalid data.`);
  }
  return payload[key];
}

async function loadPortfolioStats(): Promise<PortfolioStats> {
  const [projectPayload, skillPayload, careerPayload, workPayload] =
    await Promise.all([
      adminRequest<unknown>("admin/projects"),
      adminRequest<unknown>("admin/skills"),
      adminRequest<unknown>("admin/career"),
      adminRequest<unknown>("admin/creative-works"),
    ]);

  const projects = readRecords(projectPayload, "projects");
  const skills = readRecords(skillPayload, "skills");
  const careerEntries = readRecords(careerPayload, "entries");
  const creativeWorks = readRecords(workPayload, "works");

  return {
    completedProjects: projects.filter((project) => project.status === "COMPLETED").length,
    totalProjects: projects.length,
    publicSkills: skills.filter((skill) => skill.isPublic === true).length,
    publicCareerEntries: careerEntries.filter((entry) => entry.isPublic === true).length,
    publicCreativeWorks: creativeWorks.filter(
      (work) => work.isPublic === true && work.publishedAt !== null,
    ).length,
  };
}

function StatTile({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number;
  icon: typeof Trophy;
}) {
  return (
    <div className="rounded-2xl border border-border bg-muted/50 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <Icon aria-hidden="true" size={17} className="text-brand" />
      </div>
      <p className="mt-3 font-heading text-3xl font-semibold tabular-nums">
        {value}
      </p>
    </div>
  );
}

export function AdminStatsCard() {
  const query = useQuery({
    queryKey: ["admin-content", "rpg-stats"],
    queryFn: loadPortfolioStats,
  });
  const stats = query.data;
  const projectProgress = stats?.totalProjects
    ? Math.round((stats.completedProjects / stats.totalProjects) * 100)
    : 0;

  return (
    <section
      aria-labelledby="portfolio-stats-title"
      className="relative mt-8 overflow-hidden rounded-3xl border border-brand/25 bg-gradient-to-br from-card via-card to-brand/10 p-5 shadow-xl sm:p-7"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full bg-brand/10 blur-3xl"
      />
      <div className="relative">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">
              Character sheet
            </p>
            <h2 id="portfolio-stats-title" className="mt-2 text-2xl font-semibold">
              Portfolio stats
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Live counts from your saved portfolio content.
            </p>
          </div>
          {stats ? (
            <p className="rounded-full border border-brand/30 bg-brand/10 px-3 py-1.5 text-xs font-medium text-brand">
              Project completion · {projectProgress}%
            </p>
          ) : null}
        </div>

        {query.isLoading ? (
          <p role="status" className="mt-6 text-sm text-muted-foreground">
            Loading portfolio stats…
          </p>
        ) : null}
        {query.error ? (
          <div className="mt-6">
            <FormStatus
              message={
                query.error instanceof Error
                  ? query.error.message
                  : "Unable to load portfolio stats."
              }
              variant="error"
            />
          </div>
        ) : null}
        {stats ? (
          <>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <StatTile label="Projects shipped" value={stats.completedProjects} icon={Trophy} />
              <StatTile label="Skills equipped" value={stats.publicSkills} icon={Code2} />
              <StatTile label="Career entries" value={stats.publicCareerEntries} icon={BriefcaseBusiness} />
              <StatTile label="Public artworks" value={stats.publicCreativeWorks} icon={Palette} />
            </div>
            <div className="mt-6">
              <div className="mb-2 flex justify-between text-xs text-muted-foreground">
                <span>Project quest progress</span>
                <span>{stats.completedProjects} / {stats.totalProjects}</span>
              </div>
              <div
                role="progressbar"
                aria-label="Project quest progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={projectProgress}
                className="h-2 overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full bg-brand transition-[width] motion-reduce:transition-none"
                  style={{ width: `${projectProgress}%` }}
                />
              </div>
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}
