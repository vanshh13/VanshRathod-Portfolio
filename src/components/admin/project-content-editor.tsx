"use client";

import Image from "next/image";
import { useMemo, useRef, useState, type DragEvent, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormStatus, TextArea, TextInput } from "@/components/form-fields";
import { useAdminAuth } from "@/components/admin/admin-auth-provider";
import { MediaPicker } from "@/components/admin/media-picker";
import { adminRequest } from "@/lib/admin-api";

type LinkType = "REPOSITORY" | "LIVE_DEMO" | "DOCUMENTATION" | "OTHER";

interface ProjectMediaDraft {
  mediaAssetId: string;
  title: string | null;
  description: string | null;
  mediaType: "IMAGE" | "VIDEO";
  thumbnailAssetId: string | null;
  caption: string | null;
  displayOrder: number;
  isVisible: boolean;
}

interface ProjectFeatureDraft {
  iconAssetId: string | null;
  title: string;
  description: string | null;
  displayOrder: number;
  isVisible: boolean;
}

interface ProjectSectionDraft {
  sectionKey: string;
  title: string;
  description: string | null;
  contentMarkdown: string | null;
  displayOrder: number;
  isVisible: boolean;
  mediaAssetIds: string[];
}

interface ProjectLinkDraft {
  linkType: LinkType;
  label: string;
  url: string;
  displayOrder: number;
}

interface ProjectRecord {
  id: string;
  title: string;
  slug: string;
  details: {
    problem: string | null;
    solution: string | null;
    implementation: string | null;
    outcomes: string | null;
    documentationMarkdown: string | null;
  } | null;
  images: Array<ProjectMediaDraft & { id: string }>;
  features: Array<ProjectFeatureDraft & { id: string; iconUrl: string | null }>;
  sections: Array<ProjectSectionDraft & {
    id: string;
    media: Array<{ mediaAssetId: string; displayOrder: number }>;
  }>;
  links: ProjectLinkDraft[];
  skills: Array<{ id: string; name: string }>;
}

interface MediaAsset {
  id: string;
  publicUrl: string | null;
  originalFilename: string;
  mimeType: string;
  altText: string | null;
}

interface SkillRecord {
  id: string;
  name: string;
  slug: string;
  isPublic: boolean;
}

interface ProjectDetailsDraft {
  problem: string;
  solution: string;
  implementation: string;
  outcomes: string;
  documentationMarkdown: string;
}

const emptyDetails: ProjectDetailsDraft = {
  problem: "",
  solution: "",
  implementation: "",
  outcomes: "",
  documentationMarkdown: "",
};

interface ProjectDraft {
  details: ProjectDetailsDraft;
  media: ProjectMediaDraft[];
  features: ProjectFeatureDraft[];
  sections: ProjectSectionDraft[];
  links: ProjectLinkDraft[];
  skillIds: string[];
}

type DraftUpdate<T> = T | ((current: T) => T);

function createProjectDraft(project: ProjectRecord): ProjectDraft {
  return {
    details: {
      problem: project.details?.problem ?? "",
      solution: project.details?.solution ?? "",
      implementation: project.details?.implementation ?? "",
      outcomes: project.details?.outcomes ?? "",
      documentationMarkdown: project.details?.documentationMarkdown ?? "",
    },
    media: project.images.map((item, index) => ({
      mediaAssetId: item.mediaAssetId,
      title: item.title,
      description: item.description,
      mediaType: item.mediaType,
      thumbnailAssetId: item.thumbnailAssetId,
      caption: item.caption,
      displayOrder: index,
      isVisible: item.isVisible,
    })),
    features: project.features.map((feature, index) => ({
      iconAssetId: feature.iconAssetId,
      title: feature.title,
      description: feature.description,
      displayOrder: index,
      isVisible: feature.isVisible,
    })),
    sections: project.sections.map((section, index) => ({
      sectionKey: section.sectionKey,
      title: section.title,
      description: section.description,
      contentMarkdown: section.contentMarkdown,
      displayOrder: index,
      isVisible: section.isVisible,
      mediaAssetIds: section.media
        .slice()
        .sort((left, right) => left.displayOrder - right.displayOrder)
        .map((item) => item.mediaAssetId),
    })),
    links: project.links.map((link, index) => ({
      linkType: link.linkType,
      label: link.label,
      url: link.url,
      displayOrder: index,
    })),
    skillIds: project.skills.map((skill) => skill.id),
  };
}

const inputClassName =
  "w-full rounded-xl border border-input bg-background px-3.5 py-3 text-sm text-foreground shadow-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30";
const labelClassName = "grid gap-2 text-sm font-medium";
const noProjects: ProjectRecord[] = [];
const noAssets: MediaAsset[] = [];
const noSkills: SkillRecord[] = [];

function moveItem<T>(items: T[], from: number, to: number) {
  if (to < 0 || to >= items.length || from === to) return items;
  const updated = [...items];
  const [moved] = updated.splice(from, 1);
  updated.splice(to, 0, moved);
  return updated;
}

function isVideoAsset(asset: MediaAsset | undefined) {
  return asset?.mimeType.startsWith("video/") ?? false;
}

function mediaTypeFor(asset: MediaAsset): "IMAGE" | "VIDEO" {
  return asset.mimeType.startsWith("video/") ? "VIDEO" : "IMAGE";
}

export function ProjectContentEditor() {
  const { csrfToken } = useAdminAuth();
  const queryClient = useQueryClient();
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [projectDrafts, setProjectDrafts] = useState<Record<string, ProjectDraft>>({});
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadAltText, setUploadAltText] = useState("");
  const [draggingItem, setDraggingItem] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});

  const projectsQuery = useQuery({
    queryKey: ["admin-content", "projects"],
    queryFn: () => adminRequest<{ projects: ProjectRecord[] }>("admin/projects"),
  });
  const mediaQuery = useQuery({
    queryKey: ["admin-content", "media"],
    queryFn: () => adminRequest<{ assets: MediaAsset[] }>("admin/media"),
  });
  const skillsQuery = useQuery({
    queryKey: ["admin-content", "skills"],
    queryFn: () => adminRequest<{ skills: SkillRecord[] }>("admin/skills"),
  });

  const projects = projectsQuery.data?.projects ?? noProjects;
  const assets = mediaQuery.data?.assets ?? noAssets;
  const skills = (skillsQuery.data?.skills ?? noSkills).filter((skill) => skill.isPublic);
  const activeProjectId = selectedProjectId || projects[0]?.id || "";
  const selectedProject = projects.find((project) => project.id === activeProjectId);
  const projectDraft = selectedProject
    ? projectDrafts[selectedProject.id] ?? createProjectDraft(selectedProject)
    : null;
  const detailsDraft = projectDraft?.details ?? emptyDetails;
  const mediaDrafts = projectDraft?.media ?? [];
  const featureDrafts = projectDraft?.features ?? [];
  const sectionDrafts = projectDraft?.sections ?? [];
  const linkDrafts = projectDraft?.links ?? [];
  const selectedSkillIds = projectDraft?.skillIds ?? [];
  const assetsById = useMemo(
    () => new Map(assets.map((asset) => [asset.id, asset])),
    [assets],
  );
  const imageOptions = useMemo(
    () =>
      assets
        .filter((asset) => asset.mimeType.startsWith("image/"))
        .map((asset) => ({
          value: asset.id,
          label: asset.originalFilename,
          previewUrl: asset.publicUrl ?? undefined,
          previewAlt: asset.altText ?? undefined,
        })),
    [assets],
  );

  function isBlockOpen(key: "media" | "features" | "sections" | "links", count: number) {
    return openSections[key] ?? count > 0;
  }

  function toggleBlock(key: "media" | "features" | "sections" | "links", open: boolean) {
    setOpenSections((current) => ({ ...current, [key]: open }));
  }

  function updateDraft<K extends keyof ProjectDraft>(
    key: K,
    update: DraftUpdate<ProjectDraft[K]>,
  ) {
    if (!selectedProject) return;
    setProjectDrafts((current) => {
      const draft = current[selectedProject.id] ?? createProjectDraft(selectedProject);
      const value =
        typeof update === "function"
          ? (update as (value: ProjectDraft[K]) => ProjectDraft[K])(draft[key])
          : update;
      return {
        ...current,
        [selectedProject.id]: { ...draft, [key]: value },
      };
    });
  }

  const setDetailsDraft = (update: DraftUpdate<ProjectDetailsDraft>) =>
    updateDraft("details", update);
  const setMediaDrafts = (update: DraftUpdate<ProjectMediaDraft[]>) =>
    updateDraft("media", update);
  const setFeatureDrafts = (update: DraftUpdate<ProjectFeatureDraft[]>) =>
    updateDraft("features", update);
  const setSectionDrafts = (update: DraftUpdate<ProjectSectionDraft[]>) =>
    updateDraft("sections", update);
  const setLinkDrafts = (update: DraftUpdate<ProjectLinkDraft[]>) =>
    updateDraft("links", update);
  const setSelectedSkillIds = (update: DraftUpdate<string[]>) =>
    updateDraft("skillIds", update);

  const contentMutation = useMutation({
    mutationFn: (body: {
      media: ProjectMediaDraft[];
      features: ProjectFeatureDraft[];
      sections: ProjectSectionDraft[];
      links: ProjectLinkDraft[];
    }) => {
      if (!selectedProject) throw new Error("Choose a project to edit.");
      return adminRequest<unknown>(
        `admin/projects/${encodeURIComponent(selectedProject.id)}/content`,
        { method: "PUT", body, csrfToken },
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-content", "projects"] });
      setNotice("Project content saved.");
    },
  });

  const detailsMutation = useMutation({
    mutationFn: (body: ProjectDetailsDraft) => {
      if (!selectedProject) throw new Error("Choose a project to edit.");
      return adminRequest<unknown>(
        `admin/projects/${encodeURIComponent(selectedProject.id)}/details`,
        { method: "PUT", body, csrfToken },
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-content", "projects"] });
      setNotice("Project overview saved.");
    },
  });

  const skillsMutation = useMutation({
    mutationFn: (skillIds: string[]) => {
      if (!selectedProject) throw new Error("Choose a project to edit.");
      return adminRequest<unknown>(
        `admin/projects/${encodeURIComponent(selectedProject.id)}/skills`,
        { method: "PUT", body: { skillIds }, csrfToken },
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-content", "projects"] });
      setNotice("Project technologies saved.");
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!selectedFile) throw new Error("Choose an image or video to upload.");
      const maxSize = selectedFile.type.startsWith("video/")
        ? 50 * 1024 * 1024
        : 10 * 1024 * 1024;
      if (selectedFile.size > maxSize) {
        throw new Error(
          selectedFile.type.startsWith("video/")
            ? "Videos must be 50 MB or smaller."
            : "Images must be 10 MB or smaller.",
        );
      }
      const formData = new FormData();
      formData.set("file", selectedFile);
      formData.set("altText", uploadAltText.trim());
      return adminRequest<{ asset: MediaAsset }>("admin/media", {
        method: "POST",
        body: formData,
        csrfToken,
      });
    },
    onSuccess: async ({ asset }) => {
      queryClient.setQueryData<{ assets: MediaAsset[] }>(
        ["admin-content", "media"],
        (current) => ({ assets: [asset, ...(current?.assets ?? [])] }),
      );
      const mediaType = mediaTypeFor(asset);
      setMediaDrafts((current) => [
        ...current,
        {
          mediaAssetId: asset.id,
          title: asset.originalFilename,
          description: null,
          mediaType,
          thumbnailAssetId: null,
          caption: null,
          displayOrder: current.length,
          isVisible: true,
        },
      ]);
      await queryClient.invalidateQueries({ queryKey: ["admin-content", "media"] });
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setUploadAltText("");
      setNotice("Media uploaded and added to this project.");
    },
  });

  function saveContent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    contentMutation.mutate({
      media: mediaDrafts.map((item, displayOrder) => ({
        mediaAssetId: item.mediaAssetId,
        title: item.title,
        description: item.description,
        mediaType: item.mediaType,
        thumbnailAssetId: item.thumbnailAssetId,
        caption: item.caption,
        displayOrder,
        isVisible: item.isVisible,
      })),
      features: featureDrafts.map((item, displayOrder) => ({
        iconAssetId: item.iconAssetId,
        title: item.title,
        description: item.description,
        displayOrder,
        isVisible: item.isVisible,
      })),
      sections: sectionDrafts.map((item, displayOrder) => ({
        sectionKey: item.sectionKey,
        title: item.title,
        description: item.description,
        contentMarkdown: item.contentMarkdown,
        displayOrder,
        isVisible: item.isVisible,
        mediaAssetIds: item.mediaAssetIds,
      })),
      links: linkDrafts.map((item, displayOrder) => ({
        linkType: item.linkType,
        label: item.label,
        url: item.url,
        displayOrder,
      })),
    });
  }

  function saveDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    detailsMutation.mutate(detailsDraft);
  }

  function saveSkills(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    skillsMutation.mutate(selectedSkillIds);
  }

  function moveDraft<T extends { displayOrder: number }>(
    items: T[],
    setItems: (items: T[]) => void,
    from: number,
    to: number,
  ) {
    setItems(moveItem(items, from, to).map((item, displayOrder) => ({
      ...item,
      displayOrder,
    })));
  }

  function dropItem<T extends { displayOrder: number }>(
    event: DragEvent<HTMLElement>,
    group: "media" | "feature" | "section",
    items: T[],
    setItems: (items: T[]) => void,
    destination: number,
  ) {
    event.preventDefault();
    const [dragGroup, sourceText] = draggingItem?.split(":") ?? [];
    const source = Number(sourceText);
    if (dragGroup === group && Number.isInteger(source)) {
      moveDraft(items, setItems, source, destination);
    }
    setDraggingItem(null);
  }

  const errorMessage =
    projectsQuery.error instanceof Error
      ? projectsQuery.error.message
      : mediaQuery.error instanceof Error
        ? mediaQuery.error.message
        : skillsQuery.error instanceof Error
          ? skillsQuery.error.message
          : contentMutation.error instanceof Error
            ? contentMutation.error.message
            : detailsMutation.error instanceof Error
              ? detailsMutation.error.message
              : skillsMutation.error instanceof Error
                ? skillsMutation.error.message
                : uploadMutation.error instanceof Error
                  ? uploadMutation.error.message
                  : null;

  return (
    <section className="mt-10 border-t border-border/70 pt-8">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Project content and media</h2>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Manage the detailed page content, media gallery, technologies, features, and custom sections. Uploads are stored in the shared media library.
        </p>
      </div>

      {projectsQuery.isLoading ? (
        <p role="status" className="mt-6 text-sm text-muted-foreground">Loading projects…</p>
      ) : null}
      {!projectsQuery.isLoading && projects.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">
          Create a project above before editing its detailed content.
        </p>
      ) : null}
      {errorMessage ? (
        <div className="mt-5">
          <FormStatus message={errorMessage} variant="error" />
        </div>
      ) : null}
      {notice ? (
        <div className="mt-5">
          <FormStatus message={notice} />
        </div>
      ) : null}

      {projects.length ? (
        <>
          <label className={`${labelClassName} mt-6 max-w-xl`}>
            Project
            <select
              value={activeProjectId}
              onChange={(event) => {
                setSelectedProjectId(event.currentTarget.value);
                setNotice(null);
              }}
              className={inputClassName}
            >
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.title} · /projects/{project.slug}
                </option>
              ))}
            </select>
          </label>

          {selectedProject ? (
            <div className="mt-7 space-y-8">
              <form onSubmit={saveDetails} className="grid gap-5 rounded-2xl border border-border/70 bg-card/60 p-5">
                <div>
                  <h3 className="text-lg font-semibold">Project overview</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    These fields support Markdown headings, paragraphs, and lists.
                  </p>
                </div>
                {([
                  ["problem", "Problem and target users"],
                  ["solution", "Solution"],
                  ["implementation", "Implementation and architecture"],
                  ["outcomes", "Outcomes and lessons learned"],
                  ["documentationMarkdown", "Additional documentation"],
                ] as const).map(([field, label]) => (
                  <TextArea
                    key={field}
                    label={label}
                    name={field}
                    value={detailsDraft[field]}
                    maxLength={field === "documentationMarkdown" ? 50000 : 20000}
                    rows={field === "documentationMarkdown" ? 8 : 5}
                    onChange={(event) => {
                      const value = event.currentTarget.value;
                      setDetailsDraft((current) => ({ ...current, [field]: value }));
                    }}
                  />
                ))}
                <div>
                  <Button type="submit" disabled={!csrfToken || detailsMutation.isPending}>
                    {detailsMutation.isPending ? "Saving…" : "Save overview"}
                  </Button>
                </div>
              </form>

              <form onSubmit={saveContent} className="grid gap-5">
                <details
                  open={isBlockOpen("media", mediaDrafts.length)}
                  onToggle={(event) => toggleBlock("media", event.currentTarget.open)}
                  className="group/block rounded-2xl border border-border/70 bg-card/60 p-4 sm:p-5"
                >
                  <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <ChevronDown
                        aria-hidden="true"
                        className="size-4 shrink-0 text-muted-foreground transition-transform group-open/block:rotate-180"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-semibold">Project media</h3>
                          <Badge variant="outline" className="text-[10px] font-normal text-muted-foreground">
                            Optional
                          </Badge>
                          {mediaDrafts.length > 0 ? (
                            <Badge variant="secondary" className="text-[10px] tabular-nums">
                              {mediaDrafts.length} {mediaDrafts.length === 1 ? "item" : "items"}
                            </Badge>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          Upload images or videos here. Hidden items are not sent to public pages.
                        </p>
                      </div>
                    </div>
                  </summary>
                  <div className="mt-5 grid gap-5">
                  <label className={labelClassName}>
                    Upload image or video
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/quicktime,video/webm"
                      onChange={(event) =>
                        setSelectedFile(event.currentTarget.files?.[0] ?? null)
                      }
                      className="block w-full min-w-0 rounded-xl border border-input bg-background p-3 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-2 file:text-primary-foreground"
                    />
                  </label>
                  <TextInput
                    label="Alt text or accessible description"
                    name="projectMediaAltText"
                    maxLength={500}
                    value={uploadAltText}
                    onChange={(event) => setUploadAltText(event.currentTarget.value)}
                  />
                  <div>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={!csrfToken || !selectedFile || uploadMutation.isPending}
                      onClick={() => uploadMutation.mutate()}
                    >
                      {uploadMutation.isPending ? "Uploading…" : "Upload and attach"}
                    </Button>
                  </div>

                  {mediaDrafts.map((media, index) => {
                    const asset = assetsById.get(media.mediaAssetId);
                    return (
                      <article
                        key={`${media.mediaAssetId}-${index}`}
                        draggable
                        onDragStart={() => setDraggingItem(`media:${index}`)}
                        onDragOver={(event) => event.preventDefault()}
                        onDrop={(event) => dropItem(event, "media", mediaDrafts, setMediaDrafts, index)}
                        onDragEnd={() => setDraggingItem(null)}
                        className="grid gap-4 rounded-xl border border-border/70 bg-background/50 p-4 sm:grid-cols-[10rem_1fr]"
                      >
                        <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-muted">
                          {asset?.publicUrl && isVideoAsset(asset) ? (
                            <video
                              src={asset.publicUrl}
                              controls
                              preload="metadata"
                              className="size-full object-contain"
                            />
                          ) : asset?.publicUrl ? (
                            <Image
                              src={asset.publicUrl}
                              alt={asset.altText ?? ""}
                              fill
                              unoptimized
                              sizes="160px"
                              className="object-contain"
                            />
                          ) : (
                            <span className="grid size-full place-items-center text-xs text-muted-foreground">
                              Preview unavailable
                            </span>
                          )}
                        </div>
                        <div className="grid gap-3">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="text-sm font-medium">
                              {media.mediaType} · {asset?.originalFilename ?? media.mediaAssetId}
                            </p>
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={index === 0}
                                onClick={() => moveDraft(mediaDrafts, setMediaDrafts, index, index - 1)}
                                aria-label={`Move media ${index + 1} up`}
                              >
                                Up
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={index === mediaDrafts.length - 1}
                                onClick={() => moveDraft(mediaDrafts, setMediaDrafts, index, index + 1)}
                                aria-label={`Move media ${index + 1} down`}
                              >
                                Down
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="destructive"
                                onClick={() =>
                                  setMediaDrafts((current) =>
                                    current
                                      .filter((_, itemIndex) => itemIndex !== index)
                                      .map((item, displayOrder) => ({ ...item, displayOrder })),
                                  )
                                }
                              >
                                Remove
                              </Button>
                            </div>
                          </div>
                          <TextInput
                            label="Media title"
                            name={`media-title-${index}`}
                            maxLength={200}
                            value={media.title ?? ""}
                            onChange={(event) => {
                              const value = event.currentTarget.value || null;
                              setMediaDrafts((current) =>
                                current.map((item, itemIndex) =>
                                  itemIndex === index ? { ...item, title: value } : item,
                                ),
                              );
                            }}
                          />
                          <TextArea
                            label="Media description"
                            name={`media-description-${index}`}
                            maxLength={5000}
                            value={media.description ?? ""}
                            onChange={(event) => {
                              const value = event.currentTarget.value || null;
                              setMediaDrafts((current) =>
                                current.map((item, itemIndex) =>
                                  itemIndex === index ? { ...item, description: value } : item,
                                ),
                              );
                            }}
                          />
                          <TextInput
                            label="Caption"
                            name={`media-caption-${index}`}
                            maxLength={500}
                            value={media.caption ?? ""}
                            onChange={(event) => {
                              const value = event.currentTarget.value || null;
                              setMediaDrafts((current) =>
                                current.map((item, itemIndex) =>
                                  itemIndex === index ? { ...item, caption: value } : item,
                                ),
                              );
                            }}
                          />
                          <label className={labelClassName}>
                            Video thumbnail image
                            <select
                              value={media.thumbnailAssetId ?? ""}
                              disabled={media.mediaType !== "VIDEO"}
                              onChange={(event) => {
                                const value = event.currentTarget.value || null;
                                setMediaDrafts((current) =>
                                  current.map((item, itemIndex) =>
                                    itemIndex === index
                                      ? { ...item, thumbnailAssetId: value }
                                      : item,
                                  ),
                                );
                              }}
                              className={inputClassName}
                            >
                              <option value="">No custom thumbnail</option>
                              {assets
                                .filter((candidate) => candidate.mimeType.startsWith("image/"))
                                .map((candidate) => (
                                  <option key={candidate.id} value={candidate.id}>
                                    {candidate.originalFilename}
                                  </option>
                                ))}
                            </select>
                          </label>
                          <label className="flex items-center gap-3 text-sm">
                            <input
                              type="checkbox"
                              checked={media.isVisible}
                              onChange={(event) => {
                                const isVisible = event.currentTarget.checked;
                                setMediaDrafts((current) =>
                                  current.map((item, itemIndex) =>
                                    itemIndex === index ? { ...item, isVisible } : item,
                                  ),
                                );
                              }}
                              className="size-4 accent-primary"
                            />
                            Visible on the public project page
                          </label>
                        </div>
                      </article>
                    );
                  })}
                  {!mediaDrafts.length ? (
                    <p className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">
                      No gallery media added yet. Leave empty to hide the gallery on the public page.
                    </p>
                  ) : null}
                  </div>
                </details>

                <details
                  open={isBlockOpen("features", featureDrafts.length)}
                  onToggle={(event) => toggleBlock("features", event.currentTarget.open)}
                  className="group/block rounded-2xl border border-border/70 bg-card/60 p-4 sm:p-5"
                >
                  <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <ChevronDown
                        aria-hidden="true"
                        className="size-4 shrink-0 text-muted-foreground transition-transform group-open/block:rotate-180"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-semibold">Key features</h3>
                          <Badge variant="outline" className="text-[10px] font-normal text-muted-foreground">
                            Optional
                          </Badge>
                          {featureDrafts.length > 0 ? (
                            <Badge variant="secondary" className="text-[10px] tabular-nums">
                              {featureDrafts.length} {featureDrafts.length === 1 ? "item" : "items"}
                            </Badge>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          Each feature is its own section: a full image plus a description. Add as many as the project needs.
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        toggleBlock("features", true);
                        setFeatureDrafts((current) => [
                          ...current,
                          {
                            iconAssetId: null,
                            title: "",
                            description: null,
                            displayOrder: current.length,
                            isVisible: true,
                          },
                        ]);
                      }}
                    >
                      Add feature
                    </Button>
                  </summary>
                  <div className="mt-5 grid gap-4">
                  {featureDrafts.map((feature, index) => (
                    <article
                      key={index}
                      draggable
                      onDragStart={() => setDraggingItem(`feature:${index}`)}
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => dropItem(event, "feature", featureDrafts, setFeatureDrafts, index)}
                      onDragEnd={() => setDraggingItem(null)}
                      className="grid gap-4 rounded-xl border border-border/70 bg-background/50 p-4 sm:grid-cols-2"
                    >
                      <TextInput
                        label="Feature title"
                        name={`feature-title-${index}`}
                        maxLength={200}
                        value={feature.title}
                        required
                        onChange={(event) => {
                          const title = event.currentTarget.value;
                          setFeatureDrafts((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index ? { ...item, title } : item,
                            ),
                          );
                        }}
                      />
                      <div className="sm:col-span-2">
                        <MediaPicker
                          label="Feature image"
                          name={`feature-image-${index}`}
                          value={feature.iconAssetId ?? ""}
                          options={imageOptions}
                          required={false}
                          disabled={false}
                          loading={mediaQuery.isLoading}
                          nullable
                          description="Choose an image from the media library. The same image can be used on more than one feature."
                          mimeTypeFilter="image/"
                          onChange={(nextValue) => {
                            const iconAssetId = nextValue || null;
                            setFeatureDrafts((current) =>
                              current.map((item, itemIndex) =>
                                itemIndex === index ? { ...item, iconAssetId } : item,
                              ),
                            );
                          }}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <TextArea
                          label="Feature description"
                          name={`feature-description-${index}`}
                          maxLength={5000}
                          value={feature.description ?? ""}
                          onChange={(event) => {
                            const description = event.currentTarget.value || null;
                            setFeatureDrafts((current) =>
                              current.map((item, itemIndex) =>
                                itemIndex === index ? { ...item, description } : item,
                              ),
                            );
                          }}
                        />
                      </div>
                      <label className="flex items-center gap-3 text-sm">
                        <input
                          type="checkbox"
                          checked={feature.isVisible}
                          onChange={(event) => {
                            const isVisible = event.currentTarget.checked;
                            setFeatureDrafts((current) =>
                              current.map((item, itemIndex) =>
                                itemIndex === index ? { ...item, isVisible } : item,
                              ),
                            );
                          }}
                          className="size-4 accent-primary"
                        />
                        Visible on public page
                      </label>
                      <Button
                        type="button"
                        variant="destructive"
                        onClick={() =>
                          setFeatureDrafts((current) =>
                            current
                              .filter((_, itemIndex) => itemIndex !== index)
                              .map((item, displayOrder) => ({ ...item, displayOrder })),
                          )
                        }
                      >
                        Remove feature
                      </Button>
                    </article>
                  ))}
                  {!featureDrafts.length ? (
                    <p className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">
                      No features added yet. Click &ldquo;Add feature&rdquo; if you want to highlight key features.
                    </p>
                  ) : null}
                  </div>
                </details>

                <details
                  open={isBlockOpen("sections", sectionDrafts.length)}
                  onToggle={(event) => toggleBlock("sections", event.currentTarget.open)}
                  className="group/block rounded-2xl border border-border/70 bg-card/60 p-4 sm:p-5"
                >
                  <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <ChevronDown
                        aria-hidden="true"
                        className="size-4 shrink-0 text-muted-foreground transition-transform group-open/block:rotate-180"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-semibold">Custom content sections</h3>
                          <Badge variant="outline" className="text-[10px] font-normal text-muted-foreground">
                            Optional
                          </Badge>
                          {sectionDrafts.length > 0 ? (
                            <Badge variant="secondary" className="text-[10px] tabular-nums">
                              {sectionDrafts.length} {sectionDrafts.length === 1 ? "item" : "items"}
                            </Badge>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          Each section can include Markdown and several gallery images. Checked images show here with their descriptions, and are left out of the bottom gallery.
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        toggleBlock("sections", true);
                        setSectionDrafts((current) => [
                          ...current,
                          {
                            sectionKey: `section-${current.length + 1}`,
                            title: "",
                            description: null,
                            contentMarkdown: null,
                            displayOrder: current.length,
                            isVisible: true,
                            mediaAssetIds: [],
                          },
                        ]);
                      }}
                    >
                      Add section
                    </Button>
                  </summary>
                  <div className="mt-5 grid gap-4">
                  {sectionDrafts.map((section, index) => (
                    <article
                      key={index}
                      draggable
                      onDragStart={() => setDraggingItem(`section:${index}`)}
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => dropItem(event, "section", sectionDrafts, setSectionDrafts, index)}
                      onDragEnd={() => setDraggingItem(null)}
                      className="grid gap-4 rounded-xl border border-border/70 bg-background/50 p-4 sm:grid-cols-2"
                    >
                      <TextInput
                        label="Section key (lowercase, hyphen-separated)"
                        name={`section-key-${index}`}
                        maxLength={120}
                        pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                        value={section.sectionKey}
                        required
                        onChange={(event) => {
                          const sectionKey = event.currentTarget.value;
                          setSectionDrafts((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index ? { ...item, sectionKey } : item,
                            ),
                          );
                        }}
                      />
                      <TextInput
                        label="Section title"
                        name={`section-title-${index}`}
                        maxLength={200}
                        value={section.title}
                        required
                        onChange={(event) => {
                          const title = event.currentTarget.value;
                          setSectionDrafts((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index ? { ...item, title } : item,
                            ),
                          );
                        }}
                      />
                      <div className="sm:col-span-2">
                        <TextArea
                          label="Section description"
                          name={`section-description-${index}`}
                          maxLength={10000}
                          value={section.description ?? ""}
                          onChange={(event) => {
                            const description = event.currentTarget.value || null;
                            setSectionDrafts((current) =>
                              current.map((item, itemIndex) =>
                                itemIndex === index ? { ...item, description } : item,
                              ),
                            );
                          }}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <TextArea
                          label="Section Markdown content"
                          name={`section-content-${index}`}
                          maxLength={20000}
                          rows={8}
                          value={section.contentMarkdown ?? ""}
                          onChange={(event) => {
                            const contentMarkdown = event.currentTarget.value || null;
                            setSectionDrafts((current) =>
                              current.map((item, itemIndex) =>
                                itemIndex === index ? { ...item, contentMarkdown } : item,
                              ),
                            );
                          }}
                        />
                      </div>
                      <fieldset className="grid gap-2 sm:col-span-2">
                        <legend className="text-sm font-medium">Associated project media</legend>
                        {mediaDrafts.map((media) => {
                          const asset = assetsById.get(media.mediaAssetId);
                          return (
                            <label key={media.mediaAssetId} className="flex items-center gap-3 text-sm">
                              <input
                                type="checkbox"
                                checked={section.mediaAssetIds.includes(media.mediaAssetId)}
                                onChange={(event) => {
                                  const checked = event.currentTarget.checked;
                                  setSectionDrafts((current) =>
                                    current.map((item, itemIndex) => {
                                      if (itemIndex !== index) return item;
                                      const mediaAssetIds = checked
                                        ? [...item.mediaAssetIds, media.mediaAssetId]
                                        : item.mediaAssetIds.filter((id) => id !== media.mediaAssetId);
                                      return { ...item, mediaAssetIds };
                                    }),
                                  );
                                }}
                                className="size-4 accent-primary"
                              />
                              <span>{asset?.originalFilename ?? media.mediaAssetId}</span>
                              <span className="text-xs text-muted-foreground">({media.mediaType.toLowerCase()})</span>
                            </label>
                          );
                        })}
                        {!mediaDrafts.length ? (
                          <p className="text-sm text-muted-foreground">
                            Add project media before associating it with a section.
                          </p>
                        ) : null}
                      </fieldset>
                      <label className="flex items-center gap-3 text-sm">
                        <input
                          type="checkbox"
                          checked={section.isVisible}
                          onChange={(event) => {
                            const isVisible = event.currentTarget.checked;
                            setSectionDrafts((current) =>
                              current.map((item, itemIndex) =>
                                itemIndex === index ? { ...item, isVisible } : item,
                              ),
                            );
                          }}
                          className="size-4 accent-primary"
                        />
                        Visible on public page
                      </label>
                      <Button
                        type="button"
                        variant="destructive"
                        onClick={() =>
                          setSectionDrafts((current) =>
                            current
                              .filter((_, itemIndex) => itemIndex !== index)
                              .map((item, displayOrder) => ({ ...item, displayOrder })),
                          )
                        }
                      >
                        Remove section
                      </Button>
                    </article>
                  ))}
                  {!sectionDrafts.length ? (
                    <p className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">
                      No custom sections added yet. Click &ldquo;Add section&rdquo; to include extra Markdown sections.
                    </p>
                  ) : null}
                  </div>
                </details>

                <details
                  open={isBlockOpen("links", linkDrafts.length)}
                  onToggle={(event) => toggleBlock("links", event.currentTarget.open)}
                  className="group/block rounded-2xl border border-border/70 bg-card/60 p-4 sm:p-5"
                >
                  <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <ChevronDown
                        aria-hidden="true"
                        className="size-4 shrink-0 text-muted-foreground transition-transform group-open/block:rotate-180"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-semibold">Project links</h3>
                          <Badge variant="outline" className="text-[10px] font-normal text-muted-foreground">
                            Optional
                          </Badge>
                          {linkDrafts.length > 0 ? (
                            <Badge variant="secondary" className="text-[10px] tabular-nums">
                              {linkDrafts.length} {linkDrafts.length === 1 ? "item" : "items"}
                            </Badge>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          Add live demos, repositories, and documentation.
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        toggleBlock("links", true);
                        setLinkDrafts((current) => [
                          ...current,
                          {
                            linkType: "OTHER",
                            label: "",
                            url: "https://",
                            displayOrder: current.length,
                          },
                        ]);
                      }}
                    >
                      Add link
                    </Button>
                  </summary>
                  <div className="mt-5 grid gap-4">
                  {linkDrafts.map((link, index) => (
                    <div key={index} className="grid gap-4 rounded-xl border border-border/70 bg-background/50 p-4 sm:grid-cols-3">
                      <label className={labelClassName}>
                        Link type
                        <select
                          value={link.linkType}
                          onChange={(event) => {
                            const linkType = event.currentTarget.value as LinkType;
                            setLinkDrafts((current) =>
                              current.map((item, itemIndex) =>
                                itemIndex === index ? { ...item, linkType } : item,
                              ),
                            );
                          }}
                          className={inputClassName}
                        >
                          <option value="LIVE_DEMO">Live demo</option>
                          <option value="REPOSITORY">Repository</option>
                          <option value="DOCUMENTATION">Documentation</option>
                          <option value="OTHER">Other</option>
                        </select>
                      </label>
                      <TextInput
                        label="Link label"
                        name={`link-label-${index}`}
                        maxLength={100}
                        value={link.label}
                        required
                        onChange={(event) => {
                          const label = event.currentTarget.value;
                          setLinkDrafts((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index ? { ...item, label } : item,
                            ),
                          );
                        }}
                      />
                      <TextInput
                        label="URL"
                        name={`link-url-${index}`}
                        type="url"
                        maxLength={2000}
                        value={link.url}
                        required
                        onChange={(event) => {
                          const url = event.currentTarget.value;
                          setLinkDrafts((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index ? { ...item, url } : item,
                            ),
                          );
                        }}
                      />
                      <div className="sm:col-span-3">
                        <Button
                          type="button"
                          variant="destructive"
                          onClick={() =>
                            setLinkDrafts((current) =>
                              current.filter((_, itemIndex) => itemIndex !== index),
                            )
                          }
                        >
                          Remove link
                        </Button>
                      </div>
                    </div>
                  ))}
                  {!linkDrafts.length ? (
                    <p className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">
                      No links added yet. Click &ldquo;Add link&rdquo; to attach a live demo or repository.
                    </p>
                  ) : null}
                  </div>
                </details>

                <div>
                  <Button type="submit" disabled={!csrfToken || contentMutation.isPending}>
                    {contentMutation.isPending ? "Saving…" : "Save media and project content"}
                  </Button>
                </div>
              </form>

              <form onSubmit={saveSkills} className="grid gap-4 rounded-2xl border border-border/70 bg-card/60 p-5">
                <div>
                  <h3 className="text-lg font-semibold">Technical stack</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Select public skills to use as project technologies. Category, icon, and description come from the skill record.
                  </p>
                </div>
                {skills.map((skill) => (
                  <label key={skill.id} className="flex items-center gap-3 text-sm">
                    <input
                      type="checkbox"
                      checked={selectedSkillIds.includes(skill.id)}
                      onChange={(event) => {
                        const checked = event.currentTarget.checked;
                        setSelectedSkillIds((current) =>
                          checked
                            ? [...current, skill.id]
                            : current.filter((id) => id !== skill.id),
                        );
                      }}
                      className="size-4 accent-primary"
                    />
                    {skill.name} <span className="text-xs text-muted-foreground">({skill.slug})</span>
                  </label>
                ))}
                {!skills.length ? (
                  <p className="text-sm text-muted-foreground">
                    Add public skills in the Skills section before assigning technologies.
                  </p>
                ) : null}
                <div>
                  <Button type="submit" disabled={!csrfToken || skillsMutation.isPending}>
                    {skillsMutation.isPending ? "Saving…" : "Save technologies"}
                  </Button>
                </div>
              </form>
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
