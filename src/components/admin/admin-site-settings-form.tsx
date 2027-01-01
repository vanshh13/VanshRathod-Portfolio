"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAdminAuth } from "@/components/admin/admin-auth-provider";
import { MediaPicker } from "@/components/admin/media-picker";
import { FormStatus } from "@/components/form-fields";
import { Button } from "@/components/ui/button";
import { adminRequest } from "@/lib/admin-api";

interface MediaAsset {
  id: string;
  publicUrl: string | null;
  originalFilename: string;
  mimeType: string;
  width: number | null;
  height: number | null;
}

interface SiteSetting {
  settingKey: string;
  settingValue: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readMediaAssetId(settingValue: unknown) {
  if (!isRecord(settingValue)) return null;
  return typeof settingValue.mediaAssetId === "string"
    ? settingValue.mediaAssetId
    : null;
}

export function AdminSiteSettingsForm() {
  const { csrfToken } = useAdminAuth();
  const queryClient = useQueryClient();
  const [draftAssetId, setDraftAssetId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const mediaQuery = useQuery({
    queryKey: ["admin-content", "media"],
    queryFn: () => adminRequest<{ assets: MediaAsset[] }>("admin/media"),
  });
  const settingsQuery = useQuery({
    queryKey: ["admin-content", "site-settings"],
    queryFn: () =>
      adminRequest<{ settings: SiteSetting[] }>("admin/contact/settings"),
  });

  const mutation = useMutation({
    mutationFn: (assetId: string | null) =>
      assetId
        ? adminRequest<unknown>("admin/contact/settings/favicon", {
            method: "PUT",
            csrfToken,
            body: {
              settingValue: { mediaAssetId: assetId },
              description: "PNG icon used as the site-wide favicon.",
            },
          })
        : adminRequest<void>("admin/contact/settings/favicon", {
            method: "DELETE",
            csrfToken,
          }),
    onSuccess: async (_result, assetId) => {
      await queryClient.invalidateQueries({
        queryKey: ["admin-content", "site-settings"],
      });
      setDraftAssetId(null);
      setFormError(null);
      setNotice(
        assetId
          ? "Favicon saved. Reload the site to see the updated icon."
          : "The default favicon is restored.",
      );
    },
  });

  const savedSetting = settingsQuery.data?.settings?.find(
    (setting) => setting.settingKey === "favicon",
  );
  const savedAssetId = readMediaAssetId(savedSetting?.settingValue);

  const allAssets = Array.isArray(mediaQuery.data?.assets)
    ? mediaQuery.data.assets
    : [];

  const pngAssets = allAssets.filter(
    (asset) => asset.mimeType === "image/png" && asset.publicUrl !== null,
  );

  const mediaOptions = pngAssets.map((asset) => ({
    value: asset.id,
    label: asset.originalFilename,
    previewUrl: asset.publicUrl ?? undefined,
    previewAlt: asset.originalFilename,
  }));

  const selectedAssetId = draftAssetId ?? savedAssetId ?? "";
  const selectedAsset = allAssets.find((asset) => asset.id === selectedAssetId);
  const selectedIsValidPng =
    selectedAsset !== undefined &&
    selectedAsset.mimeType === "image/png" &&
    selectedAsset.publicUrl !== null;

  const queryError = settingsQuery.error ?? mediaQuery.error;

  function saveFavicon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setNotice(null);

    if (!selectedAsset) {
      setFormError("Choose an uploaded PNG image for the favicon.");
      return;
    }
    if (!selectedIsValidPng) {
      setFormError(
        "The selected image is not a PNG. Choose a PNG image for the favicon.",
      );
      return;
    }
    if (!csrfToken) {
      setFormError("The security token is not ready. Reload the page and retry.");
      return;
    }

    mutation.mutate(selectedAsset.id);
  }

  function restoreDefault() {
    setFormError(null);
    setNotice(null);
    mutation.mutate(null);
  }

  return (
    <section className="max-w-3xl">
      <h1 className="text-3xl font-semibold tracking-tight">Site settings</h1>
      <form
        onSubmit={saveFavicon}
        className="mt-8 grid gap-5 rounded-2xl border border-border/70 bg-card/60 p-5"
      >
        <div className="flex items-center gap-4">
          {selectedIsValidPng && selectedAsset?.publicUrl ? (
            <Image
              src={selectedAsset.publicUrl}
              alt="Selected favicon preview"
              width={48}
              height={48}
              unoptimized
              className="size-12 rounded-lg border border-border object-contain"
            />
          ) : (
            <Image
              src="/favicon.svg"
              alt="Default favicon preview"
              width={48}
              height={48}
              className="size-12 rounded-lg border border-border object-contain"
            />
          )}
          <div>
            <h2 className="font-medium">Site-wide favicon</h2>
            <p className="text-sm text-muted-foreground">
              PNG images only. A square 32×32 or larger image is recommended.
            </p>
          </div>
        </div>

        {mediaQuery.isLoading || settingsQuery.isLoading ? (
          <p role="status" className="text-sm text-muted-foreground">
            Loading favicon settings…
          </p>
        ) : null}
        {queryError instanceof Error ? (
          <FormStatus message={queryError.message} variant="error" />
        ) : null}
        {formError ? <FormStatus message={formError} variant="error" /> : null}
        {mutation.error instanceof Error ? (
          <FormStatus message={mutation.error.message} variant="error" />
        ) : null}
        {notice ? <FormStatus message={notice} /> : null}

        <MediaPicker
          label="PNG image"
          name="faviconAssetId"
          value={selectedAssetId}
          options={mediaOptions}
          required
          disabled={mediaQuery.isLoading || settingsQuery.isLoading}
          loading={mediaQuery.isLoading || settingsQuery.isLoading}
          nullable={false}
          mimeTypeFilter="image/png"
          description="PNG images only. A square 32×32 or larger image is recommended."
          onChange={(nextValue) =>
            setDraftAssetId(nextValue === "" ? null : nextValue)
          }
        />

        {!mediaQuery.isLoading && pngAssets.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No PNG assets are available. Upload a PNG in the media library first.
          </p>
        ) : null}

        <p className="text-xs text-muted-foreground">
          The selected image is served through a public endpoint that exposes
          only the favicon URL. Changes appear after the browser reloads the
          icon.
        </p>

        <div className="flex flex-wrap gap-3">
          <Button
            type="submit"
            disabled={
              !csrfToken ||
              mutation.isPending ||
              mediaQuery.isLoading ||
              settingsQuery.isLoading ||
              pngAssets.length === 0
            }
          >
            {mutation.isPending ? "Saving…" : "Save favicon"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!csrfToken || mutation.isPending || !savedAssetId}
            onClick={restoreDefault}
          >
            Restore default
          </Button>
        </div>
      </form>
    </section>
  );
}