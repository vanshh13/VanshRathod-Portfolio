"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormStatus, TextInput } from "@/components/form-fields";
import { MediaRenderer } from "@/components/media-renderer";
import { useAdminAuth } from "@/components/admin/admin-auth-provider";
import { CreativeWorkTagsManager } from "@/components/admin/creative-work-tags-manager";
import { RecordDetails } from "@/components/admin/record-details";
import {
  DynamicAdminForm,
  type AdminFieldConfig,
  type AdminRelationSource,
} from "@/components/admin/dynamic-admin-form";
import { AdminApiError, adminRequest } from "@/lib/admin-api";
import { ProjectContentEditor } from "@/components/admin/project-content-editor";
import { CreativeMediaPreview } from "@/components/admin/creative-media-preview";
import { AnalyticsReset } from "@/components/admin/analytics-reset";
import {
  formatMediaTypeLabel,
  slugifyCreativeTitle,
} from "@/lib/creative-media";
import type { PublicCreativeWork } from "@/lib/public-content-types";


type AdminRecord = Record<string, unknown>;

interface AnalyticsReport {
  summary: {
    sessions: number;
    uniqueVisitors: number;
    returningVisitors: number;
    pageViews: number;
    events: number;
  };
  popularPages: Array<{ path: string; views: number }>;
  popularProjects: Array<{ projectSlug: string; views: number }>;
  referrers: Array<{ origin: string; visits: number }>;
  daily: Array<{
    date: string;
    sessions: number;
    pageViews: number;
    uniqueVisitors: number;
  }>;
}

export type AdminSection =
  | "about"
  | "analytics"
  | "career"
  | "clients"
  | "contact"
  | "creative-works"
  | "profile"
  | "profile-titles"
  | "projects"
  | "skill-categories"
  | "skills"
  | "social-links"
  | "tags"
  | "testimonials";

interface ResourceDefinition {
  title: string;
  description: string;
  apiPath: string;
  dataKey: string;
  idKey?: string;
  labelKeys?: string[];
  inputKeys?: string[];
  initialValue?: AdminRecord;
  fieldConfig?: Record<string, AdminFieldConfig>;
  singleton?: boolean;
  readOnly?: boolean;
  statusField?: "status";
  publishProfile?: boolean;
  updateMethod?: "PATCH" | "PUT";
  tagAssociation?: boolean;
}

interface MutationInput {
  path: string;
  method: string;
  body?: unknown;
  successMessage: string;
}

const mediaSource: AdminRelationSource = {
  apiPath: "admin/media",
  dataKey: "assets",
  idKey: "id",
  labelKeys: ["originalFilename"],
};

const clientSource: AdminRelationSource = {
  apiPath: "admin/clients",
  dataKey: "clients",
  idKey: "clientId",
  labelKeys: ["name", "companyName"],
};

const projectSource: AdminRelationSource = {
  apiPath: "admin/projects",
  dataKey: "projects",
  idKey: "projectId",
  labelKeys: ["title", "slug"],
};

const resources: Record<AdminSection, ResourceDefinition> = {
  profile: {
    title: "Profile",
    description:
      "Edit the public profile fields. Publishing is controlled separately from profile content.",
    apiPath: "admin/profile",
    dataKey: "profile",
    singleton: true,
    publishProfile: true,
    inputKeys: [
      "fullName",
      "displayName",
      "professionalTitle",
      "introduction",
      "professionalSummary",
      "contactEmail",
      "location",
      "profileImageId",
      "resumeAssetId",
    ],
    fieldConfig: {
      fullName: { label: "Full name", maxLength: 150 },
      displayName: { maxLength: 100 },
      professionalTitle: { maxLength: 200 },
      introduction: { kind: "textarea", maxLength: 5000 },
      professionalSummary: { kind: "textarea", maxLength: 10000 },
      contactEmail: { maxLength: 255 },
      location: { maxLength: 200 },
      profileImageId: { kind: "relation", label: "Profile image", source: mediaSource },
      resumeAssetId: { kind: "relation", label: "Resume file", source: mediaSource },
    },
    initialValue: {
      fullName: "",
      displayName: null,
      professionalTitle: null,
      introduction: null,
      professionalSummary: null,
      contactEmail: null,
      location: null,
      profileImageId: null,
      resumeAssetId: null,
    },
  },
  "profile-titles": {
    title: "Profile titles",
    description: "Manage the ordered role and headline titles shown on the profile.",
    apiPath: "admin/profile/titles",
    dataKey: "titles",
    idKey: "titleId",
    labelKeys: ["title"],
    inputKeys: ["title", "displayOrder", "isActive"],
    fieldConfig: { title: { maxLength: 200 } },
    updateMethod: "PATCH",
    initialValue: { title: "", displayOrder: 0, isActive: true },
  },
  "social-links": {
    title: "Social links",
    description: "Manage profile links. Only links marked public appear on the public site.",
    apiPath: "admin/profile/social-links",
    dataKey: "socialLinks",
    idKey: "socialLinkId",
    labelKeys: ["label", "platform"],
    inputKeys: ["platform", "label", "url", "displayOrder", "isPublic"],
    fieldConfig: {
      platform: { maxLength: 80 },
      label: { maxLength: 100 },
      url: { maxLength: 2000 },
    },
    updateMethod: "PATCH",
    initialValue: {
      platform: "",
      label: "",
      url: "https://",
      displayOrder: 0,
      isPublic: true,
    },
  },
  about: {
    title: "About sections",
    description: "Create, order, edit, publish, or remove biography sections.",
    apiPath: "admin/about",
    dataKey: "sections",
    idKey: "sectionId",
    labelKeys: ["title", "sectionKey"],
    inputKeys: ["sectionKey", "title", "body", "displayOrder", "isPublished"],
    fieldConfig: {
      sectionKey: {
        maxLength: 100,
        pattern: "[a-z0-9]+(?:-[a-z0-9]+)*",
        description: "Use lowercase words separated by hyphens.",
      },
      title: { maxLength: 200 },
      body: { kind: "textarea", maxLength: 20000 },
    },
    updateMethod: "PATCH",
    initialValue: {
      sectionKey: "",
      title: "",
      body: "",
      displayOrder: 0,
      isPublished: false,
    },
  },
  career: {
    title: "Career and education",
    description: "Manage verified education, employment, and career timeline entries.",
    apiPath: "admin/career",
    dataKey: "entries",
    idKey: "entryId",
    labelKeys: ["title", "organization"],
    inputKeys: [
      "entryType",
      "organization",
      "title",
      "location",
      "description",
      "startedOn",
      "endedOn",
      "isCurrent",
      "isPublic",
      "displayOrder",
    ],
    fieldConfig: {
      entryType: {
        kind: "select",
        options: [
          { value: "EDUCATION", label: "Education" },
          { value: "EMPLOYMENT", label: "Employment" },
          { value: "INTERNSHIP", label: "Internship" },
          { value: "CERTIFICATION", label: "Certification" },
          { value: "MILESTONE", label: "Milestone" },
        ],
      },
      organization: { maxLength: 200 },
      title: { maxLength: 200 },
      location: { maxLength: 200 },
      description: { kind: "textarea", maxLength: 10000 },
    },
    initialValue: {
      entryType: "EDUCATION",
      organization: "",
      title: "",
      location: null,
      description: null,
      startedOn: null,
      endedOn: null,
      isCurrent: false,
      isPublic: false,
      displayOrder: 0,
    },
  },
  skills: {
    title: "Skills",
    description: "Manage skills, public visibility, category associations, and ordering.",
    apiPath: "admin/skills",
    dataKey: "skills",
    idKey: "skillId",
    labelKeys: ["name"],
    inputKeys: [
      "categoryId",
      "iconAssetId",
      "iconUrl",
      "name",
      "slug",
      "description",
      "proficiencyLevel",
      "displayOrder",
      "isPublic",
    ],
    fieldConfig: {
      categoryId: {
        kind: "relation",
        label: "Skill category",
        source: {
          apiPath: "admin/skills/categories",
          dataKey: "categories",
          idKey: "id",
          labelKeys: ["name", "slug"],
        },
      },
      iconAssetId: {
       kind: "relation",
       label: "Icon media",
       description:
         "Optional PNG from the media library. You can also use an HTTPS image URL below.",
       source: { ...mediaSource, mimeTypePrefix: "image/" },
      },
      iconUrl: {
       kind: "url",
       label: "Icon image URL",
       maxLength: 2048,
       pattern: "https://.+",
       description:
         "Optional direct HTTPS image URL. Search-result pages are not stable image links; prefer an official image URL. Google's favicon endpoint can be used for website icons.",
      },
      name: { maxLength: 100 },
      slug: { maxLength: 120, pattern: "[a-z0-9]+(?:-[a-z0-9]+)*" },
      description: { kind: "textarea", maxLength: 5000 },
      proficiencyLevel: {
        kind: "select",
        options: [
          { value: "BEGINNER", label: "Beginner" },
          { value: "INTERMEDIATE", label: "Intermediate" },
          { value: "ADVANCED", label: "Advanced" },
          { value: "EXPERT", label: "Expert" },
        ],
      },
    },
    initialValue: {
      categoryId: null,
      iconAssetId: null,
      iconUrl: null,
      name: "",
      slug: "",
      description: null,
      proficiencyLevel: null,
      displayOrder: 0,
      isPublic: true,
    },
  },
  "skill-categories": {
    title: "Skill categories",
    description: "Manage named groups for the skills shown on the public site.",
    apiPath: "admin/skills/categories",
    dataKey: "categories",
    idKey: "categoryId",
    labelKeys: ["name", "slug"],
    inputKeys: ["name", "slug", "description", "displayOrder", "isPublic"],
    fieldConfig: {
      name: { maxLength: 100 },
      slug: { maxLength: 120, pattern: "[a-z0-9]+(?:-[a-z0-9]+)*" },
      description: { kind: "textarea", maxLength: 5000 },
    },
    updateMethod: "PUT",
    initialValue: {
      name: "",
      slug: "",
      description: null,
      displayOrder: 0,
      isPublic: true,
    },
  },
  projects: {
    title: "Projects",
    description: "Manage project content, publish state, feature status, and ordering.",
    apiPath: "admin/projects",
    dataKey: "projects",
    idKey: "projectId",
    labelKeys: ["title", "slug"],
    inputKeys: [
      "clientId",
      "coverAssetId",
      "title",
      "slug",
      "summary",
      "category",
      "status",
      "startedOn",
      "completedOn",
      "isFeatured",
      "isPublic",
      "displayOrder",
    ],
    fieldConfig: {
      clientId: { kind: "relation", label: "Client", source: clientSource },
      coverAssetId: {
        kind: "relation",
        label: "Cover image",
        source: { ...mediaSource, mimeTypePrefix: "image/" },
      },
      title: { maxLength: 200 },
      slug: { maxLength: 220, pattern: "[a-z0-9]+(?:-[a-z0-9]+)*" },
      summary: { kind: "textarea", maxLength: 10000 },
      category: { maxLength: 100 },
      status: {
        kind: "select",
        options: [
          { value: "PLANNED", label: "Planned" },
          { value: "IN_PROGRESS", label: "In progress" },
          { value: "COMPLETED", label: "Completed" },
          { value: "ARCHIVED", label: "Archived" },
        ],
      },
    },
    initialValue: {
      clientId: null,
      coverAssetId: null,
      title: "",
      slug: "",
      summary: null,
      category: null,
      status: "PLANNED",
      startedOn: null,
      completedOn: null,
      isFeatured: false,
      isPublic: false,
      displayOrder: 0,
    },
  },
  clients: {
    title: "Clients",
    description: "Private client records are visible only inside this authenticated dashboard.",
    apiPath: "admin/clients",
    dataKey: "clients",
    idKey: "clientId",
    labelKeys: ["name", "companyName"],
    inputKeys: [
      "name",
      "companyName",
      "email",
      "phone",
      "websiteUrl",
      "privateNotes",
      "status",
    ],
    fieldConfig: {
      name: { label: "Client name", maxLength: 150 },
      companyName: { maxLength: 200 },
      email: { maxLength: 255 },
      phone: { maxLength: 50 },
      websiteUrl: { maxLength: 2000 },
      privateNotes: { kind: "textarea", maxLength: 10000 },
      status: {
        kind: "select",
        options: [
          { value: "LEAD", label: "Lead" },
          { value: "ACTIVE", label: "Active" },
          { value: "COMPLETED", label: "Completed" },
          { value: "INACTIVE", label: "Inactive" },
        ],
      },
    },
    initialValue: {
      name: "",
      companyName: null,
      email: null,
      phone: null,
      websiteUrl: null,
      privateNotes: null,
      status: "LEAD",
    },
  },
  testimonials: {
    title: "Testimonials",
    description: "Manage client testimonials and their public visibility and order.",
    apiPath: "admin/clients/testimonials",
    dataKey: "testimonials",
    idKey: "testimonialId",
    labelKeys: ["authorName", "authorRole"],
    inputKeys: [
      "clientId",
      "projectId",
      "authorName",
      "authorRole",
      "quote",
      "isPublished",
      "displayOrder",
    ],
    fieldConfig: {
      clientId: { kind: "relation", label: "Client", source: clientSource },
      projectId: { kind: "relation", label: "Project", source: projectSource },
      authorName: { maxLength: 150 },
      authorRole: { maxLength: 150 },
      quote: { kind: "textarea", maxLength: 10000 },
    },
    updateMethod: "PUT",
    initialValue: {
      clientId: null,
      projectId: null,
      authorName: "",
      authorRole: null,
      quote: "",
      isPublished: false,
      displayOrder: 0,
    },
  },
  "creative-works": {
    title: "Creative works",
    description:
      "Paste an image, direct video, or Instagram post URL. Media type is detected and validated automatically.",
    apiPath: "admin/creative-works",
    dataKey: "works",
    idKey: "id",
    labelKeys: ["title", "slug"],
    inputKeys: [
      "mediaUrl",
      "thumbnailUrl",
      "title",
      "slug",
      "description",
      "category",
      "createdOn",
      "isPublic",
      "displayOrder",
      "isFeatured",
    ],
    fieldConfig: {
      mediaUrl: {
        kind: "url",
        label: "Media URL",
        maxLength: 2000,
        description:
          "Supports JPG, JPEG, PNG, WebP, GIF, MP4, WebM, and Instagram Reel or post URLs.",
      },
      thumbnailUrl: {
        kind: "url",
        label: "Thumbnail URL (optional)",
        maxLength: 2000,
        description:
          "Optional cover image URL for videos or Instagram Reels. Leave blank to use a generated preview or fallback card.",
      },
      title: { maxLength: 200 },
      slug: { maxLength: 220, pattern: "[a-z0-9]+(?:-[a-z0-9]+)*" },
      description: { kind: "textarea", maxLength: 20000 },
      category: { maxLength: 100 },
    },
    tagAssociation: true,
    initialValue: {
      mediaUrl: "",
      thumbnailUrl: null,
      title: "",
      slug: "",
      description: null,
      category: null,
      createdOn: null,
      isPublic: false,
      displayOrder: 0,
      isFeatured: false,
    },
  },
  tags: {
    title: "Creative tags",
    description:
      "Manage reusable labels assigned to creative works. Deleting a tag removes its work associations.",
    apiPath: "admin/tags",
    dataKey: "tags",
    idKey: "id",
    labelKeys: ["name", "slug"],
    inputKeys: ["name", "slug"],
    fieldConfig: {
      name: { maxLength: 80 },
      slug: { maxLength: 100, pattern: "[a-z0-9]+(?:-[a-z0-9]+)*" },
    },
    initialValue: { name: "", slug: "" },
  },
  contact: {
    title: "Contact messages",
    description: "Review messages submitted through the public contact form and update their status.",
    apiPath: "admin/contact/messages",
    dataKey: "messages",
    idKey: "messageId",
    labelKeys: ["senderName", "subject"],
    readOnly: true,
    statusField: "status",
  },
  analytics: {
    title: "Analytics report",
    description: "Private, aggregate analytics provided by the consent-based analytics API.",
    apiPath: "admin/analytics/reports",
    dataKey: "report",
    readOnly: true,
  },
};

function isRecord(value: unknown): value is AdminRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function selectRecords(
  payload: unknown,
  definition: ResourceDefinition,
): AdminRecord[] {
  if (definition.singleton) {
    if (payload === null) return [];
    if (!isRecord(payload)) {
      throw new Error("The profile endpoint returned an invalid response.");
    }
    const profile = payload[definition.dataKey];
    if (profile === null || profile === undefined) return [];
    if (!isRecord(profile)) {
      throw new Error("The profile endpoint returned an invalid profile.");
    }
    return [profile];
  }

  if (!isRecord(payload)) {
    throw new Error(`The ${definition.title} endpoint returned an invalid response.`);
  }

  const records = payload[definition.dataKey];
  if (!Array.isArray(records) || !records.every(isRecord)) {
    throw new Error(`The ${definition.title} endpoint returned an invalid record list.`);
  }

  return records;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isAnalyticsReport(value: unknown): value is AnalyticsReport {
  if (!isRecord(value) || !isRecord(value.summary)) return false;

  const { summary, popularPages, popularProjects, referrers, daily } = value;
  return (
    isFiniteNumber(summary.sessions) &&
    isFiniteNumber(summary.uniqueVisitors) &&
    isFiniteNumber(summary.returningVisitors) &&
    isFiniteNumber(summary.pageViews) &&
    isFiniteNumber(summary.events) &&
    Array.isArray(popularPages) &&
    popularPages.every(
      (item) =>
        isRecord(item) &&
        typeof item.path === "string" &&
        isFiniteNumber(item.views),
    ) &&
    Array.isArray(popularProjects) &&
    popularProjects.every(
      (item) =>
        isRecord(item) &&
        typeof item.projectSlug === "string" &&
        isFiniteNumber(item.views),
    ) &&
    Array.isArray(referrers) &&
    referrers.every(
      (item) =>
        isRecord(item) &&
        typeof item.origin === "string" &&
        isFiniteNumber(item.visits),
    ) &&
    Array.isArray(daily) &&
    daily.every(
      (item) =>
        isRecord(item) &&
        typeof item.date === "string" &&
        isFiniteNumber(item.sessions) &&
        isFiniteNumber(item.pageViews) &&
        isFiniteNumber(item.uniqueVisitors),
    )
  );
}

function AnalyticsMetric({
  label,
  value,
  detail,
}: {
  label: string;
  value: number;
  detail?: string;
}) {
  return (
    <article className="rounded-xl border border-border/60 border-t-2 border-t-primary bg-card p-5">
      <p className="text-sm font-medium text-muted-foreground">
        {label}
      </p>
      <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">
        {value.toLocaleString()}
      </p>
      {detail ? (
        <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
      ) : null}
    </article>
  );
}

function AnalyticsBreakdown({
  title,
  items,
  emptyMessage,
}: {
  title: string;
  items: Array<{ label: string; value: number }>;
  emptyMessage: string;
}) {
  const maximum = Math.max(1, ...items.map((item) => item.value));

  return (
    <section className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm">
      <h2 className="text-base font-semibold">{title}</h2>
      {items.length ? (
        <ul className="mt-5 space-y-4">
          {items.map((item) => (
            <li key={item.label} className="space-y-2">
              <div className="flex items-center justify-between gap-4 text-sm">
                <span className="min-w-0 truncate" title={item.label}>
                  {item.label}
                </span>
                <span className="shrink-0 font-medium tabular-nums">
                  {item.value.toLocaleString()}
                </span>
              </div>
              <div
                aria-hidden="true"
                className="h-2 overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full bg-brand transition-[width]"
                  style={{ width: `${(item.value / maximum) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
          {emptyMessage}
        </p>
      )}
    </section>
  );
}

function DailyAnalyticsChart({ daily }: { daily: AnalyticsReport["daily"] }) {
  if (daily.length === 0) {
    return (
      <p className="mt-5 rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
        No daily activity is available for this period.
      </p>
    );
  }

  const width = 900;
  const height = 260;
  const left = 48;
  const right = 18;
  const top = 18;
  const bottom = 36;
  const chartWidth = width - left - right;
  const chartHeight = height - top - bottom;
  const maximum = Math.max(1, ...daily.map((day) => day.pageViews));
  const points = daily.map((day, index) => {
    const x =
      daily.length === 1
        ? left + chartWidth / 2
        : left + (index / (daily.length - 1)) * chartWidth;
    const y = top + chartHeight - (day.pageViews / maximum) * chartHeight;
    return { x, y, day };
  });
  const polyline = points.map(({ x, y }) => `${x},${y}`).join(" ");
  const dateLabels = [
    daily[0],
    daily[Math.floor((daily.length - 1) / 2)],
    daily[daily.length - 1],
  ].filter((day, index, dates) => dates.findIndex((date) => date.date === day.date) === index);

  return (
    <div className="mt-4">
      <svg
        role="img"
        aria-labelledby="analytics-daily-chart-title analytics-daily-chart-description"
        viewBox={`0 0 ${width} ${height}`}
        className="h-56 w-full overflow-visible"
      >
        <title id="analytics-daily-chart-title">Daily page views</title>
        <desc id="analytics-daily-chart-description">
          Page views by day across the selected reporting period.
        </desc>
        {[0, 0.5, 1].map((fraction) => {
          const y = top + chartHeight * fraction;
          const value = Math.round(maximum * (1 - fraction));
          return (
            <g key={fraction}>
              <line
                x1={left}
                x2={width - right}
                y1={y}
                y2={y}
                stroke="currentColor"
                strokeOpacity="0.12"
                strokeDasharray={fraction === 1 ? undefined : "4 6"}
              />
              <text
                x={left - 10}
                y={y + 4}
                textAnchor="end"
                className="fill-muted-foreground text-[11px]"
              >
                {value}
              </text>
            </g>
          );
        })}
        <polyline
          points={polyline}
          fill="none"
          stroke="var(--brand)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {points.map(({ x, y, day }) => (
          <circle
            key={day.date}
            cx={x}
            cy={y}
            r="3.5"
            fill="var(--brand)"
            stroke="var(--card)"
            strokeWidth="2"
          >
            <title>
              {day.date}: {day.pageViews.toLocaleString()} page views
            </title>
          </circle>
        ))}
      </svg>
      <div className="flex justify-between pl-12 text-xs text-muted-foreground">
        {dateLabels.map((day) => (
          <span key={day.date}>{day.date}</span>
        ))}
      </div>
    </div>
  );
}

function AnalyticsReportView({ report }: { report: AnalyticsReport }) {
  return (
    <div className="mt-8 space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <AnalyticsMetric label="Page views" value={report.summary.pageViews} />
        <AnalyticsMetric
          label="Unique visitors"
          value={report.summary.uniqueVisitors}
        />
        <AnalyticsMetric label="Sessions" value={report.summary.sessions} />
        <AnalyticsMetric label="Returning visitors" value={report.summary.returningVisitors} />
        <AnalyticsMetric label="Events" value={report.summary.events} />
      </div>

      <section className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
        <div>
          <h2 className="text-base font-semibold">Daily activity</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Page views over time
            {report.daily.length
              ? ` · ${report.daily[0].date} to ${report.daily[report.daily.length - 1].date}`
              : ""}
          </p>
        </div>
        <DailyAnalyticsChart daily={report.daily} />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <AnalyticsBreakdown
          title="Popular pages"
          items={report.popularPages.map(({ path, views }) => ({
            label: path,
            value: views,
          }))}
          emptyMessage="No page views recorded yet."
        />
        <AnalyticsBreakdown
          title="Popular projects"
          items={report.popularProjects.map(({ projectSlug, views }) => ({
            label: projectSlug,
            value: views,
          }))}
          emptyMessage="No project views recorded yet."
        />
        <AnalyticsBreakdown
          title="Referrers"
          items={report.referrers.map(({ origin, visits }) => ({
            label: origin,
            value: visits,
          }))}
          emptyMessage="No referrers recorded yet."
        />
      </div>
    </div>
  );
}

function recordId(record: AdminRecord, idKey: string | undefined) {
  const id = (idKey ? record[idKey] : undefined) ?? record.id;
  return typeof id === "string" ? id : null;
}

function editPayload(
  record: AdminRecord,
  definition: ResourceDefinition,
): AdminRecord {
  const fields = definition.inputKeys ?? [];
  return Object.fromEntries(
    fields
      .filter((field) => Object.hasOwn(record, field))
      .map((field) => [field, record[field]]),
  );
}

function displayLabel(record: AdminRecord, keys: string[] | undefined) {
  for (const key of keys ?? []) {
    const value = record[key];
    if (typeof value === "string" && value.length > 0) return value;
  }
  return "Untitled record";
}

function matchesSearch(record: AdminRecord, term: string) {
  const search = term.trim().toLocaleLowerCase();
  return search === "" || JSON.stringify(record).toLocaleLowerCase().includes(search);
}

function toPreviewWork(record: AdminRecord): PublicCreativeWork | null {
  const id = typeof record.id === "string" ? record.id : null;
  const title = typeof record.title === "string" ? record.title : "Untitled";
  const mediaType =
    record.mediaType === "IMAGE" ||
    record.mediaType === "VIDEO" ||
    record.mediaType === "INSTAGRAM_REEL"
      ? record.mediaType
      : null;
  if (!id || !mediaType) return null;
  return {
    id,
    title,
    slug: typeof record.slug === "string" ? record.slug : id,
    description: typeof record.description === "string" ? record.description : null,
    category: typeof record.category === "string" ? record.category : null,
    createdOn: typeof record.createdOn === "string" ? record.createdOn : null,
    displayOrder: typeof record.displayOrder === "number" ? record.displayOrder : 0,
    mediaUrl: typeof record.mediaUrl === "string" ? record.mediaUrl : null,
    mediaType,
    thumbnailUrl:
      typeof record.thumbnailUrl === "string" ? record.thumbnailUrl : null,
    embedUrl: typeof record.embedUrl === "string" ? record.embedUrl : null,
    isFeatured: record.isFeatured === true,
    tags: [],
  };
}

export function AdminResourcePage({ section }: { section: AdminSection }) {
  const definition = resources[section];
  const { csrfToken } = useAdminAuth();
  const queryClient = useQueryClient();
  const editorDialogRef = useRef<HTMLDialogElement>(null);
  const slugEditedRef = useRef(false);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [formValues, setFormValues] = useState<AdminRecord>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    const dialog = editorDialogRef.current;
    if (!dialog) return;
    if (editingKey !== null && !dialog.open) dialog.showModal();
    if (editingKey === null && dialog.open) dialog.close();
  }, [editingKey]);

  const query = useQuery({
    queryKey: ["admin-content", section],
    queryFn: () => adminRequest<unknown>(definition.apiPath),
  });
  const mutation = useMutation({
    mutationFn: async ({ path, method, body }: MutationInput) =>
      adminRequest<unknown>(path, {
        method,
        body,
        csrfToken,
      }),
    onSuccess: async (_data, variables) => {
      await queryClient.invalidateQueries({ queryKey: ["admin-content"] });
      setEditingKey(null);
      setFormError(null);
      setNotice(variables.successMessage);
    },
  });

  const records = query.data === undefined || section === "analytics"
    ? []
    : selectRecords(query.data, definition);
  const visibleRecords = records.filter((record) => matchesSearch(record, searchTerm));

  function startCreate() {
    slugEditedRef.current = false;
    setFormError(null);
    setNotice(null);
    setEditingKey("new");
    setFormValues({ ...(definition.initialValue ?? {}) });
  }

  function startEdit(record: AdminRecord, index: number) {
    slugEditedRef.current = true;
    const id = recordId(record, definition.idKey);
    setFormError(null);
    setNotice(null);
    setEditingKey(id ?? `record-${index}`);
    setFormValues({
      ...(definition.initialValue ?? {}),
      ...editPayload(record, definition),
    });
  }

  function reorderCreativeWork(fromIndex: number, toIndex: number) {
    if (
      toIndex < 0 ||
      toIndex >= records.length ||
      fromIndex === toIndex ||
      !csrfToken
    ) {
      return;
    }
    const ids = records.map((record) => recordId(record, definition.idKey));
    if (ids.some((id): id is null => id === null)) return;
    const orderedIds = [...(ids as string[])];
    const [moved] = orderedIds.splice(fromIndex, 1);
    orderedIds.splice(toIndex, 0, moved);
    mutation.mutate({
      path: "admin/creative-works/reorder",
      method: "PATCH",
      body: { orderedIds },
      successMessage: "Gallery order updated.",
    });
  }

  function submitEditor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const body = Object.fromEntries(
      (definition.inputKeys ?? [])
        .filter((field) => Object.hasOwn(formValues, field))
        .map((field) => [field, formValues[field]]),
    );

    const isNew = editingKey === "new";
    const selectedRecord = records.find(
      (record) => recordId(record, definition.idKey) === editingKey,
    );
    if (!isNew && !definition.singleton && !selectedRecord) {
      setFormError("The selected record could not be identified. Reload and try again.");
      return;
    }

    const id = selectedRecord
      ? recordId(selectedRecord, definition.idKey)
      : null;
    const path = definition.singleton
      ? definition.apiPath
      : isNew
        ? definition.apiPath
        : `${definition.apiPath}/${encodeURIComponent(id ?? "")}`;
    const method = definition.singleton
      ? "PUT"
      : isNew
        ? "POST"
        : definition.updateMethod ?? "PUT";

    mutation.mutate({
      path,
      method,
      body,
      successMessage: `${definition.title} saved successfully.`,
    });
  }

  function deleteRecord(record: AdminRecord) {
    const id = recordId(record, definition.idKey);
    if (!id || !window.confirm(`Delete "${displayLabel(record, definition.labelKeys)}"? This cannot be undone.`)) {
      return;
    }

    mutation.mutate({
      path: `${definition.apiPath}/${encodeURIComponent(id)}`,
      method: "DELETE",
      successMessage: `${definition.title} deleted.`,
    });
  }

  function changeMessageStatus(record: AdminRecord, status: string) {
    const id = recordId(record, definition.idKey);
    if (!id || !window.confirm(`Change this message to ${status.toLowerCase()}?`)) {
      return;
    }
    mutation.mutate({
      path: `${definition.apiPath}/${encodeURIComponent(id)}/status`,
      method: "PATCH",
      body: { status },
      successMessage: `Message status updated to ${status}.`,
    });
  }

  function toggleProfilePublication(record: AdminRecord) {
    const isPublished = record.isPublished === true;
    if (!window.confirm(`${isPublished ? "Unpublish" : "Publish"} the profile?`)) {
      return;
    }
    mutation.mutate({
      path: "admin/profile/publish",
      method: "PATCH",
      body: { isPublished: !isPublished },
      successMessage: `Profile ${isPublished ? "unpublished" : "published"}.`,
    });
  }

  const mutationError =
    mutation.error instanceof AdminApiError || mutation.error instanceof Error
      ? mutation.error.message
      : null;
  const report =
    section === "analytics" &&
    isRecord(query.data) &&
    isAnalyticsReport(query.data.report)
      ? query.data.report
      : null;

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/60 bg-gradient-to-br from-primary/15 via-card to-card p-6">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{definition.title}</h1>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            {definition.description}
          </p>
        </div>
        {!definition.readOnly && (!definition.singleton || records.length === 0) ? (
          <Button type="button" onClick={startCreate} disabled={!csrfToken}>
            {definition.singleton ? "Create profile" : "Add record"}
          </Button>
        ) : null}
      </div>

      {notice ? <div className="mt-5"><FormStatus message={notice} /></div> : null}
      {mutationError && editingKey === null ? (
        <div className="mt-5">
          <FormStatus message={mutationError} variant="error" />
        </div>
      ) : null}
      {query.isLoading ? (
        <p role="status" className="mt-8 text-muted-foreground">Loading…</p>
      ) : null}
      {query.error ? (
        <p role="alert" className="mt-8 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
          {query.error instanceof Error ? query.error.message : "Unable to load records."}
        </p>
      ) : null}
      {section === "analytics" && query.data !== undefined ? (
        report ? (
          <>
            <AnalyticsReportView report={report} />
            <AnalyticsReset />
          </>
        ) : (
          <p role="alert" className="mt-8 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
            The analytics endpoint returned an invalid report.
          </p>
        )
      ) : null}

      {!definition.singleton && section !== "analytics" && query.data !== undefined ? (
        <div className="mt-6 grid gap-2 rounded-xl border border-border/60 bg-card p-4">
          <TextInput
            label={`Search ${definition.title.toLowerCase()}`}
            name="recordSearch"
            type="search"
            autoComplete="off"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.currentTarget.value)}
          />
          <p aria-live="polite" className="text-xs text-muted-foreground">
            Showing {visibleRecords.length} of {records.length} records
          </p>
        </div>
      ) : null}

      <dialog
        ref={editorDialogRef}
        aria-labelledby="resource-editor-title"
        aria-describedby="resource-editor-description"
        onClose={() => {
          if (editingKey !== null) setEditingKey(null);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget && !mutation.isPending) {
            editorDialogRef.current?.close();
          }
        }}
        className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto rounded-none border-y-0 border-l-0 border-r-0 border-border bg-background p-0 text-foreground shadow-2xl backdrop:bg-black/70 sm:w-[min(94vw,48rem)] sm:rounded-l-3xl sm:border-l"
      >
        {!definition.readOnly && editingKey !== null ? (
          <form onSubmit={submitEditor} className="space-y-5 p-4 sm:p-8">
            <div className="sticky top-0 z-10 -mx-4 -mt-4 flex items-start justify-between gap-4 border-b border-border/60 bg-background/95 px-4 py-4 backdrop-blur sm:-mx-8 sm:-mt-8 sm:gap-5 sm:px-8">
              <div>
                <h2 id="resource-editor-title" className="text-xl font-semibold">
                  {editingKey === "new"
                    ? `Add ${definition.title.toLowerCase()}`
                    : `Edit ${definition.title.toLowerCase()}`}
                </h2>
                <p id="resource-editor-description" className="mt-2 text-sm text-muted-foreground">
                  Make your changes, then save or cancel to return to the same list position.
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                onClick={() => editorDialogRef.current?.close()}
                disabled={mutation.isPending}
              >
                Close
              </Button>
            </div>
            <DynamicAdminForm
              fields={definition.inputKeys ?? []}
              values={formValues}
              initialValue={definition.initialValue ?? {}}
              config={definition.fieldConfig}
              disabled={mutation.isPending}
              onChange={(field, value) => {
                if (section === "creative-works" && field === "slug") {
                  slugEditedRef.current = true;
                }
                setFormValues((current) => ({
                  ...current,
                  [field]: value,
                  ...(section === "creative-works" &&
                  editingKey === "new" &&
                  field === "title" &&
                  !slugEditedRef.current &&
                  typeof value === "string"
                    ? { slug: slugifyCreativeTitle(value) }
                    : {}),
                  ...(section === "career" && field === "isCurrent" && value === true
                    ? { endedOn: null }
                    : {}),
                }));
              }}
            />
            {section === "creative-works" ? (
              <CreativeMediaPreview values={formValues} />
            ) : null}
            {formError ? <FormStatus message={formError} variant="error" /> : null}
            {mutationError ? (
              <FormStatus message={mutationError} variant="error" />
            ) : null}
            <div className="sticky bottom-0 -mx-4 -mb-4 flex flex-wrap gap-3 border-t border-border/60 bg-background/95 px-4 py-4 backdrop-blur sm:-mx-8 sm:-mb-8 sm:px-8">
              <Button type="submit" disabled={!csrfToken || mutation.isPending}>
                {mutation.isPending ? "Saving…" : "Save changes"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => editorDialogRef.current?.close()}
                disabled={mutation.isPending}
              >
                Cancel
              </Button>
            </div>
          </form>
        ) : null}
      </dialog>

      {definition.singleton && records[0] && definition.publishProfile ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border/60 bg-card p-5 transition hover:border-primary/40">
          <div>
            <h2 className="font-medium">Public profile visibility</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Current state: {records[0].isPublished === true ? "Published" : "Unpublished"}
            </p>
          </div>
          <Button
            type="button"
            variant={records[0].isPublished === true ? "outline" : "default"}
            disabled={!csrfToken || mutation.isPending}
            onClick={() => toggleProfilePublication(records[0])}
          >
            {records[0].isPublished === true ? "Unpublish profile" : "Publish profile"}
          </Button>
        </div>
      ) : null}

      {query.data !== undefined && !definition.readOnly ? (
        <div className="mt-6 space-y-4">
          {section === "creative-works" && records.length > 0 ? (
            <p className="rounded-xl border border-border/60 bg-card/50 px-4 py-2.5 text-xs text-muted-foreground">
              Featured works appear first in the public Explore grid, ordered by display order within each group.
              {searchTerm.trim() ? " Clear search to reorder items." : ""}
            </p>
          ) : null}
          {visibleRecords.map((record, index) => {
            const id = recordId(record, definition.idKey);
            const previewWork =
              section === "creative-works" ? toPreviewWork(record) : null;
            const isSearching = searchTerm.trim() !== "";
            const initialTags = Array.isArray(record.tags)
              ? record.tags.flatMap((tag) =>
                  isRecord(tag) && typeof tag.id === "string"
                    ? [
                        {
                          id: tag.id,
                          name:
                            typeof tag.name === "string" ? tag.name : undefined,
                        },
                      ]
                    : [],
                )
              : [];
            return (
              <article
                key={id ?? `record-${index}`}
                className="rounded-xl border border-border/60 bg-card p-4 transition hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5 sm:p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between sm:gap-4">
                  <div className="flex min-w-0 items-start gap-3.5">
                    {previewWork ? (
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-border/70 bg-muted sm:h-20 sm:w-20">
                        <MediaRenderer work={previewWork} mode="card" />
                      </div>
                    ) : (
                      <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-semibold uppercase text-primary">
                        {displayLabel(record, definition.labelKeys).charAt(0)}
                      </span>
                    )}
                    <div className="min-w-0">
                      <h2 className="min-w-0 break-words font-medium leading-snug">
                        {displayLabel(record, definition.labelKeys)}
                      </h2>
                      {previewWork ? (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <Badge variant="secondary" className="text-[10px]">
                            {formatMediaTypeLabel(previewWork.mediaType)}
                          </Badge>
                          <Badge
                            variant={record.isPublic === true ? "default" : "outline"}
                            className={`text-[10px] ${
                              record.isPublic === true
                                ? "bg-brand text-brand-foreground"
                                : "text-muted-foreground"
                            }`}
                          >
                            {record.isPublic === true ? "Public" : "Private"}
                          </Badge>
                          {previewWork.isFeatured ? (
                            <Badge variant="outline" className="gap-1 border-brand/50 text-[10px] text-brand">
                              <Sparkles aria-hidden="true" className="size-2.5" />
                              Featured
                            </Badge>
                          ) : null}
                          {previewWork.category ? (
                            <Badge variant="outline" className="text-[10px]">
                              {previewWork.category}
                            </Badge>
                          ) : null}
                          <span className="text-[11px] tabular-nums text-muted-foreground">
                            Order #{previewWork.displayOrder}
                          </span>
                        </div>
                      ) : (
                        <p className="break-all text-xs text-muted-foreground">
                          {id ?? "Profile record"}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
                    {section === "creative-works" ? (
                      <>
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          aria-label={`Move ${displayLabel(record, definition.labelKeys)} up`}
                          title="Move up"
                          disabled={
                            !csrfToken ||
                            mutation.isPending ||
                            isSearching ||
                            index === 0
                          }
                          onClick={() => reorderCreativeWork(index, index - 1)}
                        >
                          <ArrowUp aria-hidden="true" className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          aria-label={`Move ${displayLabel(record, definition.labelKeys)} down`}
                          title="Move down"
                          disabled={
                            !csrfToken ||
                            mutation.isPending ||
                            isSearching ||
                            index === records.length - 1
                          }
                          onClick={() => reorderCreativeWork(index, index + 1)}
                        >
                          <ArrowDown aria-hidden="true" className="size-4" />
                        </Button>
                      </>
                    ) : null}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => startEdit(record, index)}
                    >
                      Edit
                    </Button>
                    {definition.idKey ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        disabled={!csrfToken || mutation.isPending}
                        onClick={() => deleteRecord(record)}
                      >
                        Delete
                      </Button>
                    ) : null}
                  </div>
                </div>
                <RecordDetails record={record} summary="View record details" />
                {definition.tagAssociation && id ? (
                  <CreativeWorkTagsManager
                    key={`${id}:${initialTags.map((tag) => tag.id).join(",")}`}
                    creativeWorkId={id}
                    initialTags={initialTags}
                  />
                ) : null}
              </article>
            );
          })}
          {visibleRecords.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center text-sm text-muted-foreground">
              {records.length === 0
                ? "No records yet. Add one when verified content is ready."
                : "No records match your search."}
            </p>
          ) : null}
        </div>
      ) : null}

      {definition.readOnly && section !== "analytics" && query.data !== undefined ? (
        <div className="mt-8 space-y-4">
          {visibleRecords.map((record, index) => {
            const id = recordId(record, definition.idKey);
            return (
              <article key={id ?? index} className="rounded-xl border border-border/60 bg-card p-5 transition hover:border-primary/40">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="flex items-center gap-3 font-medium">
                      <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-semibold uppercase text-primary">
                        {displayLabel(record, definition.labelKeys).charAt(0)}
                      </span>
                      <span className="min-w-0 break-words">{displayLabel(record, definition.labelKeys)}</span>
                    </h2>
                    <p className="pl-12 text-sm text-muted-foreground">
                      {typeof record.senderEmail === "string" ? record.senderEmail : ""}
                    </p>
                  </div>
                  {definition.statusField && typeof record.status === "string" ? (
                    <label className="grid gap-1 text-sm">
                      <span className="text-muted-foreground">Status</span>
                      <select
                        value={record.status}
                        onChange={(event) => changeMessageStatus(record, event.target.value)}
                        disabled={!csrfToken || mutation.isPending}
                        className="rounded-lg border border-input bg-background px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
                      >
                        {["NEW", "READ", "REPLIED", "ARCHIVED", "SPAM"].map((status) => (
                          <option key={status} value={status}>{status}</option>
                        ))}
                      </select>
                    </label>
                  ) : null}
                </div>
                <RecordDetails record={record} summary="View message details" />
              </article>
            );
          })}
          {visibleRecords.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center text-sm text-muted-foreground">
              {records.length === 0
                ? "No messages are available."
                : "No messages match your search."}
            </p>
          ) : null}
        </div>
      ) : null}
      {section === "projects" ? <ProjectContentEditor /> : null}
    </section>
  );
}
