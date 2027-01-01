"use client";

import Image from "next/image";
import { useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { FormStatus, TextInput } from "@/components/form-fields";
import { useAdminAuth } from "@/components/admin/admin-auth-provider";
import { adminRequest } from "@/lib/admin-api";

interface MediaAsset {
  id: string;
  publicUrl: string | null;
  originalFilename: string;
  mimeType: string;
  fileSizeBytes: number;
  width: number | null;
  height: number | null;
  altText: string | null;
  createdAt: string;
}

interface MediaMutation {
  path: string;
  method: string;
  body?: unknown;
}

function formatBytes(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.ceil(bytes / 1024)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AdminMediaPage() {
  const { csrfToken } = useAdminAuth();
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadAltText, setUploadAltText] = useState("");
  const [altTextDrafts, setAltTextDrafts] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["admin-content", "media"],
    queryFn: () => adminRequest<{ assets: MediaAsset[] }>("admin/media"),
  });
  const mutation = useMutation({
    mutationFn: ({ path, method, body }: MediaMutation) =>
      adminRequest<unknown>(path, { method, body, csrfToken }),
    onSuccess: async (_result, variables) => {
      await queryClient.invalidateQueries({ queryKey: ["admin-content"] });
      setFormError(null);
      setNotice("Media library updated.");
      if (variables.path === "admin/media" && variables.method === "POST") {
        setSelectedFile(null);
        setUploadAltText("");
        if (fileInput.current) fileInput.current.value = "";
      }
    },
  });

  function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setNotice(null);
    if (!selectedFile) {
      setFormError("Choose an image or video to upload.");
      return;
    }
    const maxFileSize = selectedFile.type.startsWith("video/")
      ? 50 * 1024 * 1024
      : 10 * 1024 * 1024;
    if (selectedFile.size > maxFileSize) {
      setFormError(
        selectedFile.type.startsWith("video/")
          ? "Videos must be 50 MB or smaller."
          : "Images must be 10 MB or smaller.",
      );
      return;
    }

    const formData = new FormData();
    formData.set("file", selectedFile);
    formData.set("altText", uploadAltText.trim());
    mutation.mutate({
      path: "admin/media",
      method: "POST",
      body: formData,
    });
  }

  function updateAltText(asset: MediaAsset) {
    mutation.mutate({
      path: `admin/media/${encodeURIComponent(asset.id)}`,
      method: "PATCH",
      body: {
        altText: altTextDrafts[asset.id] ?? asset.altText,
      },
    });
  }

  function deleteAsset(asset: MediaAsset) {
    if (
      !window.confirm(
        `Delete "${asset.originalFilename}" from Cloudinary? Referenced assets cannot be deleted.`,
      )
    ) {
      return;
    }
    mutation.mutate({
      path: `admin/media/${encodeURIComponent(asset.id)}`,
      method: "DELETE",
    });
  }

  const assets = query.data?.assets ?? [];
  const error =
    formError ??
    (query.error instanceof Error
      ? query.error.message
      : mutation.error instanceof Error
        ? mutation.error.message
        : null);

  return (
    <section>
      <h1 className="text-3xl font-semibold tracking-tight">Media library</h1>
      <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
        Upload JPEG, PNG, GIF, or WebP images (up to 10 MB), or MP4, QuickTime,
        or WebM videos (up to 50 MB) to Cloudinary. Files must have a matching
        signature. Add descriptive alt text or an accessible description before
        using media in public content.
      </p>

      <form
        onSubmit={upload}
        className="mt-8 grid gap-5 rounded-2xl border border-border/70 bg-card/60 p-5"
      >
        <h2 className="text-lg font-semibold">Upload media</h2>
        <label className="grid gap-2 text-sm font-medium">
          Image or video file
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/quicktime,video/webm"
            required
            onChange={(event) =>
              setSelectedFile(event.currentTarget.files?.[0] ?? null)
            }
            className="block w-full min-w-0 rounded-xl border border-input bg-background p-3 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-2 file:text-primary-foreground"
          />
        </label>
        <TextInput
          label="Alt text"
          name="altText"
          maxLength={500}
          value={uploadAltText}
          onChange={(event) => setUploadAltText(event.target.value)}
          description="Describe the image for people using screen readers."
        />
        {error ? <FormStatus message={error} variant="error" /> : null}
        {notice ? <FormStatus message={notice} /> : null}
        <div>
          <Button type="submit" disabled={!csrfToken || mutation.isPending}>
            {mutation.isPending ? "Uploading…" : "Upload media"}
          </Button>
        </div>
      </form>

      {query.isLoading ? (
        <p role="status" className="mt-8 text-sm text-muted-foreground">Loading media…</p>
      ) : null}
      {assets.length === 0 && query.data ? (
        <p className="mt-8 rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          No media assets have been uploaded.
        </p>
      ) : null}
      {assets.length > 0 ? (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {assets.map((asset) => (
            <li
              key={asset.id}
              className="overflow-hidden rounded-2xl border border-border/70 bg-card/60"
            >
              <div className="relative aspect-[4/3] bg-muted">
                {asset.publicUrl && asset.mimeType.startsWith("video/") ? (
                  <video
                    src={asset.publicUrl}
                    controls
                    preload="metadata"
                    aria-label={asset.altText ?? asset.originalFilename}
                    className="size-full object-contain"
                  />
                ) : asset.publicUrl ? (
                  <Image
                    src={asset.publicUrl}
                    alt={asset.altText ?? ""}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                    className="object-cover"
                  />
                ) : (
                  <p className="p-4 text-sm text-muted-foreground">No public URL</p>
                )}
              </div>
              <div className="space-y-4 p-4">
                <div>
                  <h2 className="break-all font-medium">{asset.originalFilename}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {asset.mimeType} · {formatBytes(asset.fileSizeBytes)}
                    {asset.width && asset.height
                      ? ` · ${asset.width}×${asset.height}`
                      : ""}
                  </p>
                  <p className="mt-1 break-all font-mono text-[11px] text-muted-foreground">
                    {asset.id}
                  </p>
                </div>
                <TextInput
                  label="Alt text"
                  name={`altText-${asset.id}`}
                  maxLength={500}
                  value={altTextDrafts[asset.id] ?? asset.altText ?? ""}
                  onChange={(event) =>
                    setAltTextDrafts((drafts) => ({
                      ...drafts,
                      [asset.id]: event.target.value,
                    }))
                  }
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!csrfToken || mutation.isPending}
                    onClick={() => updateAltText(asset)}
                  >
                    Save alt text
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={!csrfToken || mutation.isPending}
                    onClick={() => deleteAsset(asset)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
