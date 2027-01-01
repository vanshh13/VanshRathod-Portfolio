"use client";

import { useQuery } from "@tanstack/react-query";
import { FormStatus, TextArea, TextInput } from "@/components/form-fields";
import { MediaPicker } from "@/components/admin/media-picker";
import { adminRequest } from "@/lib/admin-api";

export type AdminFieldKind =
  | "text"
  | "textarea"
  | "number"
  | "checkbox"
  | "date"
  | "datetime-local"
  | "email"
  | "url"
  | "select"
  | "relation";

export interface AdminFieldOption {
  label: string;
  value: string;
  previewUrl?: string;
  previewAlt?: string;
}

export interface AdminRelationSource {
  apiPath: string;
  dataKey: string;
  idKey: string;
  labelKeys: string[];
  mimeTypePrefix?: string;
}

export interface AdminFieldConfig {
  kind?: AdminFieldKind;
  label?: string;
  description?: string;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: string;
  options?: AdminFieldOption[];
  source?: AdminRelationSource;
}

type AdminRecord = Record<string, unknown>;

interface DynamicAdminFormProps {
  fields: string[];
  values: AdminRecord;
  initialValue: AdminRecord;
  config: Record<string, AdminFieldConfig> | undefined;
  disabled: boolean;
  onChange: (field: string, value: unknown) => void;
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const fieldShell =
  "w-full rounded-xl border border-input bg-background px-3.5 py-3 text-sm text-foreground shadow-sm outline-none transition-colors hover:border-brand/40 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-60";

function isRecord(value: unknown): value is AdminRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function formatFieldLabel(field: string) {
  return field
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\bId\b/g, "ID")
    .replace(/\bUrl\b/g, "URL")
    .replace(/^./, (letter) => letter.toUpperCase());
}

function inferFieldKind(field: string, value: unknown): AdminFieldKind {
  if (typeof value === "boolean") return "checkbox";
  if (typeof value === "number") return "number";
  if (["startedOn", "endedOn", "completedOn", "createdOn"].includes(field)) {
    return "date";
  }
  if (field === "postedAt") return "datetime-local";
  if (field === "email" || field === "contactEmail") return "email";
  if (field === "url" || field.endsWith("Url")) return "url";
  return "text";
}

function toInputString(value: unknown) {
  return typeof value === "string" || typeof value === "number"
    ? String(value)
    : "";
}

function toLocalDateTime(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  const localTime = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localTime.toISOString().slice(0, 16);
}

function readRelationOptions(
  payload: unknown,
  source: AdminRelationSource,
): AdminFieldOption[] {
  if (!isRecord(payload)) {
    throw new Error("The related admin endpoint returned an invalid response.");
  }

  const records = payload[source.dataKey];
  if (!Array.isArray(records)) {
    throw new Error("The related admin endpoint returned an invalid response.");
  }
  if (!records.every(isRecord)) {
    throw new Error("The related admin endpoint returned invalid records.");
  }

  return records.flatMap((record) => {
    if (
      source.mimeTypePrefix &&
      (typeof record.mimeType !== "string" ||
        !record.mimeType.startsWith(source.mimeTypePrefix))
    ) {
      return [];
    }
    const id = record[source.idKey];
    if (typeof id !== "string") return [];
    const label = source.labelKeys
      .map((key) => record[key])
      .find((value): value is string => typeof value === "string" && value.length > 0);
    const previewUrl =
      source.apiPath === "admin/media" &&
      typeof record.mimeType === "string" &&
      record.mimeType.startsWith("image/") &&
      typeof record.publicUrl === "string"
        ? record.publicUrl
        : undefined;
    return [
      {
        value: id,
        label: label ? `${label} (${id.slice(0, 8)})` : id,
        previewUrl,
        previewAlt:
          typeof record.altText === "string" ? record.altText : undefined,
      },
    ];
  });
}

function DynamicAdminField({
  field,
  value,
  initialValue,
  config,
  disabled,
  onChange,
}: {
  field: string;
  value: unknown;
  initialValue: unknown;
  config: AdminFieldConfig;
  disabled: boolean;
  onChange: (value: unknown) => void;
}) {
  const source = config.source;
  const optionsQuery = useQuery({
    queryKey: ["admin-content", "form-options", source?.apiPath ?? "none"],
    enabled: source !== undefined,
    queryFn: async () => {
      if (!source) throw new Error("This field has no related option source.");
      const payload = await adminRequest<unknown>(source.apiPath);
      return readRelationOptions(payload, source);
    },
    staleTime: 30_000,
  });

  const kind = config.kind ?? inferFieldKind(field, initialValue);
  const label = config.label ?? formatFieldLabel(field);
  const nullable = initialValue === null;
  const required =
    !nullable && initialValue !== undefined && kind !== "checkbox";
  const stringValue = toInputString(value);

  if (kind === "checkbox") {
    return (
      <label
        className={`flex items-start gap-3 rounded-xl border border-border/70 bg-card/70 p-3.5 shadow-sm backdrop-blur transition-colors hover:border-brand/40 ${
          disabled ? "opacity-60" : ""
        }`}
      >
        <input
          type="checkbox"
          name={field}
          checked={value === true}
          disabled={disabled}
          onChange={(event) => onChange(event.currentTarget.checked)}
          className={`mt-1 size-4 accent-brand ${focusRing}`}
        />
        <span className="grid gap-1">
          <span className="text-sm font-medium text-foreground">{label}</span>
          {config.description ? (
            <span className="text-sm text-muted-foreground">
              {config.description}
            </span>
          ) : null}
        </span>
      </label>
    );
  }

  if (kind === "textarea") {
    return (
      <TextArea
        label={label}
        name={field}
        required={required}
        maxLength={config.maxLength}
        description={config.description}
        value={stringValue}
        disabled={disabled}
        onChange={(event) =>
          onChange(
            nullable && event.currentTarget.value === ""
              ? null
              : event.currentTarget.value,
          )
        }
      />
    );
  }

  if (kind === "relation" && source?.apiPath === "admin/media") {
    const options = optionsQuery.data ?? [];
    const selectedValue = typeof value === "string" ? value : "";
    return (
      <div className="grid gap-2">
        <MediaPicker
          label={label}
          name={field}
          value={selectedValue}
          options={options}
          required={required}
          disabled={disabled}
          loading={optionsQuery.isLoading}
          nullable={nullable}
          description={config.description}
          mimeTypeFilter={source.mimeTypePrefix}
          onChange={(nextValue) =>
            onChange(nullable && nextValue === "" ? null : nextValue)
          }
        />
        {optionsQuery.error ? (
          <FormStatus
            message={
              optionsQuery.error instanceof Error
                ? optionsQuery.error.message
                : "Unable to load related records."
            }
            variant="error"
          />
        ) : null}
        {!optionsQuery.isLoading && options.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border bg-card/50 p-3 text-sm text-muted-foreground">
            No matching media assets are uploaded yet. Upload an image in the
            Media library first.
          </p>
        ) : null}
      </div>
    );
  }

  if (kind === "select" || kind === "relation") {
    const options =
      kind === "relation" ? optionsQuery.data ?? [] : config.options ?? [];
    const selectedValue = typeof value === "string" ? value : "";
    return (
      <div className="grid gap-2">
        <label htmlFor={field} className="text-sm font-medium text-foreground">
          {label}
        </label>
        <select
          id={field}
          name={field}
          required={required}
          disabled={disabled || (kind === "relation" && optionsQuery.isLoading)}
          value={selectedValue}
          onChange={(event) =>
            onChange(
              nullable && event.currentTarget.value === ""
                ? null
                : event.currentTarget.value,
            )
          }
          className={`${fieldShell} appearance-none bg-[length:1rem] bg-[right_0.75rem_center] bg-no-repeat pr-10`}
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='none' stroke='currentColor' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 8l4 4 4-4'/%3E%3C/svg%3E\")",
          }}
        >
          <option value="" disabled={required}>
            {kind === "relation" && optionsQuery.isLoading
              ? "Loading options…"
              : nullable
                ? "Not set"
                : `Choose ${label.toLowerCase()}`}
          </option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {config.description ? (
          <p className="text-sm text-muted-foreground">{config.description}</p>
        ) : null}
        {kind === "relation" && optionsQuery.error ? (
          <FormStatus
            message={
              optionsQuery.error instanceof Error
                ? optionsQuery.error.message
                : "Unable to load related records."
            }
            variant="error"
          />
        ) : null}
        {kind === "relation" &&
        !optionsQuery.isLoading &&
        options.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border bg-card/50 p-3 text-sm text-muted-foreground">
            No related records are available. Add one in its management section
            first.
          </p>
        ) : null}
      </div>
    );
  }

  const inputType = kind === "datetime-local" ? "datetime-local" : kind;
  const inputValue =
    kind === "datetime-local" && typeof value === "string"
      ? toLocalDateTime(value)
      : stringValue;

  return (
    <TextInput
      label={label}
      name={field}
      type={inputType}
      required={required}
      maxLength={kind === "number" ? undefined : config.maxLength}
      min={kind === "number" ? config.min ?? 0 : undefined}
      max={kind === "number" ? config.max ?? 100000 : undefined}
      pattern={config.pattern ?? (kind === "url" ? "https?://.+" : undefined)}
      description={config.description}
      value={inputValue}
      disabled={disabled}
      onChange={(event) => {
        const nextValue = event.currentTarget.value;
        if (kind === "number") {
          onChange(
            nextValue === "" ? (nullable ? null : "") : Number(nextValue),
          );
        } else if (kind === "datetime-local") {
          onChange(
            nextValue === "" ? null : new Date(nextValue).toISOString(),
          );
        } else {
          onChange(nullable && nextValue === "" ? null : nextValue);
        }
      }}
    />
  );
}

export function DynamicAdminForm({
  fields,
  values,
  initialValue,
  config,
  disabled,
  onChange,
}: DynamicAdminFormProps) {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {fields.map((field) => {
        const isWide =
          config?.[field]?.kind === "textarea" ||
          [
            "introduction",
            "professionalSummary",
            "description",
            "body",
            "summary",
            "privateNotes",
            "quote",
            "caption",
          ].includes(field);
        return (
          <div
            key={field}
            className={isWide ? "min-w-0 md:col-span-2" : "min-w-0"}
          >
            <DynamicAdminField
              field={field}
              value={values[field]}
              initialValue={initialValue[field]}
              config={config?.[field] ?? {}}
              disabled={disabled}
              onChange={(value) => onChange(field, value)}
            />
          </div>
        );
      })}
    </div>
  );
}