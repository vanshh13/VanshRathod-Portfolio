import { type ReactNode } from "react";
import { ChevronDown, ExternalLink } from "lucide-react";

type AdminRecord = Record<string, unknown>;

const BADGE_FIELDS = ["status", "entryType", "platform", "proficiencyLevel"];
const OPTIONAL_EMPTY_COLLECTION_FIELDS = new Set([
  "images",
  "features",
  "sections",
  "links",
  "skills",
  "tags",
]);
const grid = "grid gap-px overflow-hidden rounded-xl border border-border/60 bg-border/60 sm:grid-cols-2";

function isRecord(value: unknown): value is AdminRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function formatLabel(field: string) {
  const words = field.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
  return words
    .replace(/\bid\b/g, "ID")
    .replace(/\burl\b/g, "URL")
    .replace(/^./, (letter) => letter.toUpperCase());
}

// IDs and audit timestamps are useful, but not what you usually came to read.
function isSystemField(field: string) {
  return field === "id" || /(Id|At)$/.test(field);
}

function formatDate(value: string) {
  const match = /^\d{4}-\d{2}-\d{2}(T.*)?$/.exec(value);
  const date = new Date(value);
  if (!match || Number.isNaN(date.getTime())) return null;

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    // A plain date has no time zone, so keep it on the same day everywhere.
    ...(match[1] ? { timeStyle: "short" } : { timeZone: "UTC" }),
  }).format(date);
}

function Pill({ children, on = true }: { children: ReactNode; on?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
        on ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
      }`}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

function Value({ field, value }: { field: string; value: unknown }): ReactNode {
  const empty = <span className="italic text-muted-foreground/60">Not set</span>;

  if (value === null || value === undefined || value === "") return empty;
  if (typeof value === "boolean") return <Pill on={value}>{value ? "Yes" : "No"}</Pill>;
  if (typeof value === "number") return <span className="tabular-nums">{value.toLocaleString()}</span>;

  if (typeof value === "string") {
    if (BADGE_FIELDS.includes(field)) {
      return <Pill>{formatLabel(value.toLowerCase().replaceAll("_", " "))}</Pill>;
    }
    if (/^https?:\/\/\S+$/.test(value)) {
      return (
        <a
          href={value}
          target="_blank"
          rel="noreferrer"
          className="inline-flex max-w-full items-start gap-1.5 text-primary underline-offset-4 hover:underline"
        >
          <span className="min-w-0 break-all">{value}</span>
          <ExternalLink aria-hidden="true" className="mt-1 h-3.5 w-3.5 shrink-0" />
        </a>
      );
    }
    return (
      <span className="whitespace-pre-wrap break-words">
        {formatDate(value) ?? value}
      </span>
    );
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return empty;
    return (
      <ul className="flex flex-wrap gap-2">
        {value.map((item, index) => (
          <li key={index} className="rounded-lg border border-border/60 bg-muted/40 px-3 py-1.5">
            {isRecord(item) && typeof item.name === "string" ? (
              item.name
            ) : (
              <Value field={field} value={item} />
            )}
          </li>
        ))}
      </ul>
    );
  }

  if (isRecord(value)) {
    return (
      <dl className="space-y-1">
        {Object.entries(value).map(([key, detail]) => (
          <div key={key} className="flex flex-wrap gap-x-2">
            <dt className="text-muted-foreground">{formatLabel(key)}:</dt>
            <dd className="min-w-0"><Value field={key} value={detail} /></dd>
          </div>
        ))}
      </dl>
    );
  }

  return empty;
}

function isWide(value: unknown) {
  if (typeof value === "string") return value.length > 60 || value.includes("\n");
  return typeof value === "object" && value !== null;
}

function Fields({ entries }: { entries: [string, unknown][] }) {
  // Wide values go last so short ones pair up without gaps.
  const short = entries.filter(([, value]) => !isWide(value));
  const wide = entries.filter(([, value]) => isWide(value));

  return (
    <dl className={grid}>
      {[...short, ...wide].map(([field, value], index) => {
        const fullRow = isWide(value) || (index === short.length - 1 && short.length % 2 === 1);
        return (
          <div key={field} className={`min-w-0 bg-card px-4 py-3 ${fullRow ? "sm:col-span-2" : ""}`}>
            <dt className="text-xs text-muted-foreground">{formatLabel(field)}</dt>
            <dd className="mt-1 text-sm leading-6"><Value field={field} value={value} /></dd>
          </div>
        );
      })}
    </dl>
  );
}

function isHiddenOptionalEmpty(field: string, value: unknown) {
  return (
    OPTIONAL_EMPTY_COLLECTION_FIELDS.has(field) &&
    Array.isArray(value) &&
    value.length === 0
  );
}

export function RecordDetails({
  record,
  summary,
}: {
  record: AdminRecord;
  summary: string;
}) {
  const entries = Object.entries(record).filter(
    ([field, value]) => !isHiddenOptionalEmpty(field, value),
  );
  const main = entries.filter(([field]) => !isSystemField(field));
  const system = entries.filter(([field]) => isSystemField(field));

  return (
    <details className="group/details mt-4 border-t border-border/60 pt-3">
      <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-lg px-2 py-1 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 [&::-webkit-details-marker]:hidden">
        <ChevronDown
          aria-hidden="true"
          className="h-4 w-4 transition-transform group-open/details:rotate-180"
        />
        {summary}
      </summary>
      <div className="mt-3 space-y-4">
        {main.length ? <Fields entries={main} /> : null}
        {system.length ? (
          <div>
            <h3 className="mb-2 text-xs font-medium text-muted-foreground">System information</h3>
            <Fields entries={system} />
          </div>
        ) : null}
      </div>
    </details>
  );
}