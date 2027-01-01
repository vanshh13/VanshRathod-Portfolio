"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { adminRequest } from "@/lib/admin-api";

export interface MediaPickerOption {
  label: string;
  value: string;
  previewUrl?: string;
  previewAlt?: string;
}

interface MediaPickerProps {
  label: string;
  name: string;
  value: string;
  options: MediaPickerOption[];
  required: boolean;
  disabled: boolean;
  loading: boolean;
  nullable: boolean;
  description?: string;
  mimeTypeFilter?: string;
  onChange: (value: string) => void;
}

interface MediaPage {
  items: MediaPickerOption[];
  total: number;
}

interface MediaPageState {
  key: string;
  data?: MediaPage;
  error?: string;
}

const PAGE_SIZE = 24;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function fetchMediaPage(
  page: number,
  search: string,
  mimeTypeFilter?: string,
): Promise<MediaPage> {
  const params = new URLSearchParams({
    page: String(page),
    perPage: String(PAGE_SIZE),
    search: search.trim(),
  });
  const payload = await adminRequest<unknown>(
    `admin/media?${params.toString()}`,
  );

  if (!isRecord(payload)) {
    throw new Error("The media endpoint returned an invalid response.");
  }
  const isPagedResponse = Array.isArray(payload.items);
  const rawItems = isPagedResponse ? payload.items : payload.assets;
  if (!Array.isArray(rawItems)) {
    throw new Error("The media endpoint returned an invalid response.");
  }
  const imageOptions = rawItems.flatMap((raw): MediaPickerOption[] => {
    if (!isRecord(raw) || typeof raw.id !== "string") {
      throw new Error("The media endpoint returned an invalid item.");
    }
    if (typeof raw.mimeType !== "string") {
      throw new Error("The media endpoint returned an item without a mime type.");
    }
    if (!raw.mimeType.startsWith("image/")) return [];
    if (mimeTypeFilter && !raw.mimeType.startsWith(mimeTypeFilter)) return [];
    const fileName =
      typeof raw.fileName === "string" ? raw.fileName : raw.originalFilename;
    if (typeof fileName !== "string") {
      throw new Error("The media endpoint returned an image without a file name.");
    }
    if (raw.publicUrl != null && typeof raw.publicUrl !== "string") {
      throw new Error("The media endpoint returned an invalid image URL.");
    }
    if (raw.altText != null && typeof raw.altText !== "string") {
      throw new Error("The media endpoint returned invalid alt text.");
    }

    return [
      {
        value: raw.id,
        label: fileName,
        previewUrl: raw.publicUrl || undefined,
        previewAlt: raw.altText || undefined,
      },
    ];
  });

  if (isPagedResponse) {
    if (
      typeof payload.total !== "number" ||
      !Number.isFinite(payload.total) ||
      payload.total < 0
    ) {
      throw new Error("The media endpoint returned an invalid total.");
    }
    return { items: imageOptions, total: payload.total };
  }

  const query = search.trim().toLowerCase();
  const filteredOptions = query
    ? imageOptions.filter(
        (option) =>
          option.label.toLowerCase().includes(query) ||
          option.previewAlt?.toLowerCase().includes(query),
      )
    : imageOptions;
  const start = (page - 1) * PAGE_SIZE;
  return {
    items: filteredOptions.slice(start, start + PAGE_SIZE),
    total: filteredOptions.length,
  };
}

export function MediaPicker({
  label,
  name,
  value,
  options,
  required,
  disabled,
  loading,
  nullable,
  description,
  mimeTypeFilter,
  onChange,
}: MediaPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageState, setPageState] = useState<MediaPageState | null>(null);
  const requestKey = `${page}\u0000${debouncedSearch}\u0000${mimeTypeFilter ?? ""}`;
  const currentPageState = pageState?.key === requestKey ? pageState : null;
  const data = currentPageState?.data ?? null;
  const error = currentPageState?.error ?? null;
  const isFetching = open && currentPageState === null;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const key = `${page}\u0000${debouncedSearch}\u0000${mimeTypeFilter ?? ""}`;

    fetchMediaPage(page, debouncedSearch, mimeTypeFilter)
      .then((result) => {
        if (!cancelled) setPageState({ key, data: result });
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setPageState({
            key,
            error:
              cause instanceof Error
                ? cause.message
                : "Unable to load images.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, page, debouncedSearch, mimeTypeFilter]);

  const selectedOption = useMemo(
    () =>
      options.find((option) => option.value === value) ??
      data?.items.find((option) => option.value === value),
    [options, data, value],
  );
  const fallbackOptions = options;
  const items = error ? fallbackOptions : data?.items ?? [];
  const totalPages = error
    ? 1
    : Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE));

  const handleSelect = (nextValue: string) => {
    onChange(nextValue);
    setOpen(false);
  };

  const typeLabel = mimeTypeFilter
    ? mimeTypeFilter.split("/")[1]?.toUpperCase()
    : null;

  return (
    <div className="grid min-w-0 gap-2">
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>

      <div className="flex min-w-0 items-start gap-3">
        <button
          id={name}
          type="button"
          disabled={disabled || loading}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen(true)}
          className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl border border-input bg-background px-3.5 py-3 text-left text-sm text-foreground shadow-sm outline-none transition-colors hover:border-brand/50 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="flex min-w-0 items-center gap-3">
            {selectedOption?.previewUrl ? (
              <span className="relative size-10 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                <Image
                  src={selectedOption.previewUrl}
                  alt={selectedOption.previewAlt || selectedOption.label}
                  fill
                  sizes="40px"
                  unoptimized
                  className="object-cover"
                />
              </span>
            ) : selectedOption ? (
              <span className="grid size-10 shrink-0 place-items-center rounded-md border border-dashed border-border text-muted-foreground">
                IMG
              </span>
            ) : null}
            <span className="truncate">
              {selectedOption?.label ? String(selectedOption.label) : "Select image"}
            </span>
          </span>
          {selectedOption ? (
            <span className="shrink-0 text-xs font-semibold text-brand">
              Change
            </span>
          ) : null}
        </button>

        {nullable && !required ? (
          <button
            type="button"
            onClick={() => onChange("")}
            disabled={disabled || value === ""}
            className="shrink-0 rounded-xl border border-border bg-background px-3 py-3 text-xs font-medium text-muted-foreground hover:border-destructive/50 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-60"
          >
            Clear
          </button>
        ) : null}
      </div>

      {selectedOption?.previewUrl ? (
        <div className="flex items-center gap-4 rounded-xl border border-border/70 bg-background/50 p-3">
          <div className="relative size-20 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
            <Image
              src={selectedOption.previewUrl}
              alt={selectedOption.previewAlt || selectedOption.label}
              fill
              sizes="80px"
              unoptimized
              className="object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Selected image
            </p>
            <p className="mt-1 break-words text-sm font-medium">
              {selectedOption.label}
            </p>
            {selectedOption.previewAlt ? (
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                Alt text: {selectedOption.previewAlt}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {description ? (
        <p className="text-sm text-muted-foreground">{description}</p>
      ) : null}

      {open ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Select ${label.toLowerCase()}`}
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <aside className="flex h-full w-full max-w-md flex-col border-l border-border bg-card shadow-2xl sm:max-w-lg">
            <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold">
                  Select {typeLabel ? typeLabel.toLowerCase() : "image"}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {data?.total
                    ? `${data.total} image${data.total === 1 ? "" : "s"} available`
                    : "Search your media library"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:border-brand/50 hover:text-foreground"
              >
                Close
              </button>
            </header>

            <div className="border-b border-border px-4 py-3">
              <input
                type="search"
                aria-label="Search images"
                value={search}
                onChange={(event) => setSearch(event.currentTarget.value)}
                placeholder="Search by file name or alt text…"
                className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                autoFocus
              />
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4">
              {error ? (
                <div className="mb-4 rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
                  <p>{error}</p>
                  {fallbackOptions.length > 0 ? (
                    <p className="mt-1 text-muted-foreground">
                      Showing preloaded images instead.
                    </p>
                  ) : null}
                </div>
              ) : null}

              {isFetching ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {Array.from({ length: PAGE_SIZE }, (_, index) => (
                    <div
                      key={index}
                      className="aspect-[4/3] animate-pulse rounded-xl bg-muted"
                    />
                  ))}
                </div>
              ) : null}

              {!isFetching && !error && items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  {debouncedSearch
                    ? `No images match “${debouncedSearch}”.`
                    : `No ${typeLabel ?? ""} images uploaded yet. Upload one in the Media library first.`}
                </div>
              ) : null}

              {!isFetching && items.length > 0 ? (
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {items.map((option) => {
                    const active = option.value === value;
                    return (
                      <li key={option.value}>
                        <button
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleSelect(option.value)}
                          className={`group w-full overflow-hidden rounded-xl border text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                            active
                              ? "border-brand ring-2 ring-brand/40"
                              : "border-border/70 hover:border-brand/60"
                          }`}
                        >
                          <span className="relative block aspect-[4/3] bg-muted">
                            {option.previewUrl ? (
                              <Image
                                src={option.previewUrl}
                                alt={option.previewAlt || option.label}
                                fill
                                sizes="(max-width: 640px) 50vw, 200px"
                                unoptimized
                                className="object-cover transition-transform group-hover:scale-105"
                              />
                            ) : (
                              <span className="grid h-full place-items-center text-xs text-muted-foreground">
                                No preview
                              </span>
                            )}
                          </span>
                          <span className="block truncate px-2 py-2 text-xs">
                            {String(option.label)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>

            <footer className="flex items-center justify-between gap-3 border-t border-border px-4 py-3">
              <span className="text-xs text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1 || isFetching || Boolean(error)}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages || isFetching || Boolean(error)}
                  onClick={() => setPage((current) => current + 1)}
                  className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </footer>
          </aside>
        </div>
      ) : null}
    </div>
  );
}