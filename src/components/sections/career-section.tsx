"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Award, BriefcaseBusiness, GraduationCap, MapPin } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { ContentSection } from "@/components/content-section";
import { EmptyState } from "@/components/empty-state";
import { SectionHeading } from "@/components/section-heading";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type {
  CareerEntryType,
  PublicCareerEntry,
} from "@/lib/public-content-types";
import {
  fetchPublicContent,
  publicContentQueryKeys,
} from "@/lib/public-content-queries";

const entryLabels: Record<CareerEntryType, string> = {
  EDUCATION: "Education",
  EMPLOYMENT: "Employment",
  INTERNSHIP: "Internship",
  CERTIFICATION: "Certification",
  MILESTONE: "Milestone",
};

const entryIcons = {
  EDUCATION: GraduationCap,
  EMPLOYMENT: BriefcaseBusiness,
  INTERNSHIP: BriefcaseBusiness,
  CERTIFICATION: Award,
  MILESTONE: Award,
};

const DESCRIPTION_MAX_CHARS = 220;

const ROAD_W = 120;
const DOT_X_RIGHT = 96;
const DOT_X_LEFT = 24;
const CARD_GAP = 28;

function formatMonth(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en", {
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatPeriod(entry: PublicCareerEntry): string {
  const start = formatMonth(entry.startedOn);
  const end = entry.isCurrent ? "Present" : formatMonth(entry.endedOn);
  if (start && end) {
    if (start === end) return start;
    return `${start} – ${end}`;
  }
  if (start) return start;
  return end ?? "Date not specified";
}

function ClampedText({
  text,
  maxChars = DESCRIPTION_MAX_CHARS,
}: {
  text: string;
  maxChars?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const isLong = text.length > maxChars;
  const shown =
    expanded || !isLong ? text : `${text.slice(0, maxChars).trimEnd()}…`;

  return (
    <div>
      <p className="whitespace-pre-line text-sm leading-7 text-muted-foreground sm:text-[15px]">
        {shown}
      </p>
      {isLong ? (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-1.5 text-xs font-semibold text-brand hover:underline"
          aria-expanded={expanded}
        >
          {expanded ? "Show less" : "Read more"}
        </button>
      ) : null}
    </div>
  );
}

/**
 * Reveals children as soon as their top enters the viewport. Used for
 * cards so they are fully visible before the road passes them.
 */
function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transform-gpu transition-all duration-700 ease-out ${
        visible ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function CareerSection({
  entries: initialEntries,
}: {
  entries: PublicCareerEntry[];
}) {
  const careerQuery = useQuery({
    queryKey: publicContentQueryKeys.career(),
    queryFn: () =>
      fetchPublicContent<{ entries: PublicCareerEntry[] }>(
        "/api/public-content/career",
      ).then(({ entries }) => entries),
    initialData: initialEntries,
    retry: 2,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
    staleTime: 60_000,
  });

  const entries = careerQuery.data;
  const orderedEntries = useMemo(
    () =>
      entries
        .slice()
        .sort(
          (left, right) =>
            left.displayOrder - right.displayOrder ||
            (right.startedOn ?? "").localeCompare(left.startedOn ?? ""),
        ),
    [entries],
  );

  const timelineRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState<string | null>(null);
  const itemRefs = useRef<Record<string, HTMLLIElement | null>>({});

  const [layout, setLayout] = useState<{
    totalHeight: number;
    centers: number[];
  }>({ totalHeight: 0, centers: [] });

  const lastLayoutRef = useRef<{
    totalHeight: number;
    centers: number[];
  }>({ totalHeight: 0, centers: [] });

  useLayoutEffect(() => {
    const list = timelineRef.current;
    if (!list) return;

    let raf = 0;

    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const listRect = list.getBoundingClientRect();
        const centers: number[] = [];
        orderedEntries.forEach((entry) => {
          const el = itemRefs.current[entry.id];
          if (!el) {
            centers.push(0);
            return;
          }
          const r = el.getBoundingClientRect();
          centers.push(r.top - listRect.top + r.height / 2);
        });

        const totalHeight = list.scrollHeight;

        const prev = lastLayoutRef.current;
        const sameHeight = Math.abs(prev.totalHeight - totalHeight) < 0.5;
        const sameCenters =
          prev.centers.length === centers.length &&
          centers.every(
            (c, i) => Math.abs((prev.centers[i] ?? 0) - c) < 0.5,
          );

        if (sameHeight && sameCenters) return;

        lastLayoutRef.current = { totalHeight, centers };
        setLayout({ totalHeight, centers });
      });
    };

    measure();

    const ro = new ResizeObserver(measure);
    ro.observe(list);
    orderedEntries.forEach((entry) => {
      const el = itemRefs.current[entry.id];
      if (el) ro.observe(el);
    });

    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [orderedEntries]);

  // Scroll progress: 0 when the timeline top hits 85% of the viewport,
  // 1 when the timeline bottom passes 35% of the viewport. This means
  // the road finishes drawing slightly before the last card leaves.
  useEffect(() => {
    const node = timelineRef.current;
    if (!node) return;

    const onScroll = () => {
      const rect = node.getBoundingClientRect();
      const viewport = window.innerHeight;
      const start = viewport * 0.85;
      const end = viewport * 0.35;
      const total = rect.height + (start - end);
      const scrolled = start - rect.top;
      const p = Math.min(1, Math.max(0, scrolled / total));
      setProgress(p);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [orderedEntries.length]);

  function scrollToEntry(id: string) {
    const el = itemRefs.current[id];
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const viewport = window.innerHeight;
    const targetY = rect.top + window.scrollY - viewport * 0.35;
    window.scrollTo({ top: targetY, behavior: "smooth" });
    setActiveId(id);
    window.setTimeout(
      () => setActiveId((cur) => (cur === id ? null : cur)),
      1800,
    );
  }

  // ---- ONE continuous path across all anchors ------------------------
  const road = useMemo(() => {
    const centers = layout.centers;
    if (!centers.length || layout.totalHeight === 0) {
      return {
        fullD: "",
        pathLen: 0,
        anchors: [] as { x: number; y: number }[],
        anchorLengths: [] as number[],
      };
    }

    const anchors = centers.map((cy, i) => ({
      x: i % 2 === 0 ? DOT_X_RIGHT : DOT_X_LEFT,
      y: cy,
    }));

    // The road starts at the FIRST anchor's y, not at y=0, so there is
    // no long empty lead-in before the first card.
    const first = anchors[0];
    let d = `M ${first.x} ${first.y}`;

    const anchorLengths: number[] = [0];
    let cumulative = 0;

    for (let i = 1; i < anchors.length; i++) {
      const p0 = anchors[i - 1];
      const p1 = anchors[i];
      const midY = (p0.y + p1.y) / 2;
      const c1x = p0.x;
      const c1y = midY;
      const c2x = p1.x;
      const c2y = midY;

      d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p1.x} ${p1.y}`;

      let segLen = 0;
      let prevX = p0.x;
      let prevY = p0.y;
      const STEPS = 32;
      for (let k = 1; k <= STEPS; k++) {
        const t = k / STEPS;
        const mt = 1 - t;
        const x =
          mt * mt * mt * p0.x +
          3 * mt * mt * t * c1x +
          3 * mt * t * t * c2x +
          t * t * t * p1.x;
        const y =
          mt * mt * mt * p0.y +
          3 * mt * mt * t * c1y +
          3 * mt * t * t * c2y +
          t * t * t * p1.y;
        segLen += Math.hypot(x - prevX, y - prevY);
        prevX = x;
        prevY = y;
      }

      cumulative += segLen;
      anchorLengths.push(cumulative);
    }

    return {
      fullD: d,
      pathLen: cumulative,
      anchors,
      anchorLengths,
    };
  }, [layout]);

  const drawnLength = road.pathLen * progress;

  // A dot lights up slightly BEFORE the stroke arrives (lead of 24px),
  // so the card isn't dim when the road visually reaches it.
  const anchorReached = road.anchorLengths.map(
    (len) => drawnLength >= len - 24,
  );

  return (
    <ContentSection id="career" contentClassName="relative">
      <SectionHeading
        eyebrow="The journey"
        title="Career & education"
        description="Professional experience, education, and milestones."
      />

      {careerQuery.isError ? (
        <div
          role="status"
          className="mb-8 inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3.5 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur-sm"
        >
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-amber-500/80"
          />
          Career details could not be refreshed. Showing the last available
          content.
        </div>
      ) : careerQuery.isFetching ? (
        <div
          role="status"
          className="mb-8 inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3.5 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur-sm"
        >
          <span
            aria-hidden="true"
            className="size-1.5 animate-pulse rounded-full bg-brand"
          />
          Refreshing career details…
        </div>
      ) : null}

      {orderedEntries.length ? (
        <div
          ref={timelineRef}
          className="relative pl-[150px] sm:pl-[170px]"
        >
          {/* ONE continuous SVG road for the whole list */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 overflow-visible"
            width={ROAD_W}
            height={Math.max(layout.totalHeight, 1)}
            viewBox={`0 0 ${ROAD_W} ${Math.max(layout.totalHeight, 1)}`}
          >
            <defs>
              <linearGradient id="careerRoadGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.95" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0.4" />
              </linearGradient>
            </defs>

            {road.fullD ? (
              <>
                <path
                  d={road.fullD}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.14"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d={road.fullD}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.22"
                  strokeWidth="2"
                  strokeDasharray="6 10"
                  strokeLinecap="round"
                />
                <path
                  d={road.fullD}
                  fill="none"
                  stroke="url(#careerRoadGrad)"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-brand"
                  style={{
                    strokeDasharray: road.pathLen,
                    strokeDashoffset: road.pathLen - drawnLength,
                    transition: "stroke-dashoffset 140ms linear",
                  }}
                />
              </>
            ) : null}
          </svg>

          <ol className="relative">
            {orderedEntries.map((entry, index) => {
              const Icon = entryIcons[entry.entryType];
              const achievements = entry.achievements
                .slice()
                .sort((left, right) => left.displayOrder - right.displayOrder);
              const hasBody =
                Boolean(entry.description) ||
                Boolean(entry.location) ||
                achievements.length > 0 ||
                entry.skills.length > 0;

              const reached = anchorReached[index] ?? false;
              const isActive = activeId === entry.id;
              const anchor = road.anchors[index];
              const dotX =
                anchor?.x ?? (index % 2 === 0 ? DOT_X_RIGHT : DOT_X_LEFT);
              const dotY = anchor?.y ?? layout.centers[index] ?? 0;

              return (
                <Reveal key={entry.id} delay={Math.min(index * 90, 450)}>
                  <li
                    ref={(el) => {
                      itemRefs.current[entry.id] = el;
                    }}
                    id={`career-${entry.id}`}
                    className="group relative scroll-mt-24"
                    style={{ marginBottom: CARD_GAP }}
                  >
                    {/* Dot + navigable icon */}
                    <svg
                      aria-hidden="true"
                      className="pointer-events-none absolute left-0 top-0 overflow-visible"
                      width={ROAD_W}
                      height={Math.max(layout.totalHeight, 1)}
                      viewBox={`0 0 ${ROAD_W} ${Math.max(layout.totalHeight, 1)}`}
                      style={{ height: Math.max(layout.totalHeight, 1) }}
                    >
                      <g
                        className="pointer-events-auto cursor-pointer"
                        onClick={() => scrollToEntry(entry.id)}
                        role="button"
                        tabIndex={0}
                        aria-label={`Jump to ${entry.title}`}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            scrollToEntry(entry.id);
                          }
                        }}
                      >
                        {reached ? (
                          <circle
                            cx={dotX}
                            cy={dotY}
                            r="10"
                            className="fill-brand/30"
                            style={{
                              transformOrigin: `${dotX}px ${dotY}px`,
                              animation: "roadPing 2s ease-out infinite",
                            }}
                          />
                        ) : null}
                        <circle
                          cx={dotX}
                          cy={dotY}
                          r={isActive ? 16 : 11}
                          className={`transition-all duration-500 ${
                            reached
                              ? "fill-brand stroke-brand"
                              : "fill-background stroke-border"
                          }`}
                          strokeWidth="3"
                          style={{
                            transformOrigin: `${dotX}px ${dotY}px`,
                            transform: isActive ? "scale(1.25)" : "scale(1)",
                            transition:
                              "r 400ms ease-out, transform 400ms ease-out",
                          }}
                        />
                        <foreignObject
                          x={dotX - 12}
                          y={dotY - 12}
                          width="24"
                          height="24"
                          className="pointer-events-none"
                        >
                          <div className="grid h-full w-full place-items-center">
                            <Icon
                              size={14}
                              className={
                                reached
                                  ? "text-background"
                                  : "text-muted-foreground"
                              }
                            />
                          </div>
                        </foreignObject>
                      </g>
                    </svg>

                    {/* Connector from dot to card */}
                    <span
                      aria-hidden="true"
                      className="absolute hidden h-px bg-gradient-to-r from-brand/70 to-brand/10 sm:block"
                      style={{
                        left: `${dotX}px`,
                        top: `${dotY}px`,
                        width: `calc(170px - ${dotX}px)`,
                      }}
                    />
                    <span
                      aria-hidden="true"
                      className="absolute block h-px bg-gradient-to-r from-brand/70 to-brand/10 sm:hidden"
                      style={{
                        left: `${dotX}px`,
                        top: `${dotY}px`,
                        width: `calc(150px - ${dotX}px)`,
                      }}
                    />

                    {/* Card — always full opacity once revealed; only the
                        active-entry zoom is driven by activeId. */}
                    <div
                      className="relative w-[calc(100%-150px)] sm:w-[calc(100%-170px)]"
                      style={{
                        marginLeft: "auto",
                        transform: `scale(${isActive ? 1.04 : 1})`,
                        transition:
                          "transform 500ms cubic-bezier(0.22,1,0.36,1)",
                        transformOrigin: "left center",
                      }}
                    >
                      <Card className="overflow-hidden border-border bg-card/60 backdrop-blur-sm transition-all duration-300 ease-out group-hover:border-brand/40 group-hover:bg-card/80 group-hover:shadow-lg group-hover:shadow-brand/5">
                        <CardHeader className="gap-4 sm:pb-5">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0 space-y-1.5">
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
                                  {entryLabels[entry.entryType]}
                                </span>
                                <span
                                  aria-hidden="true"
                                  className="h-px w-5 bg-brand/40"
                                />
                              </div>
                              <CardTitle className="text-xl font-semibold tracking-tight sm:text-2xl">
                                {entry.title}
                              </CardTitle>
                              <p className="text-sm font-medium text-muted-foreground">
                                {entry.organization}
                              </p>
                            </div>
                            <Badge
                              variant="outline"
                              className="shrink-0 border-border bg-background/60 font-mono text-[11px] font-medium tabular-nums text-muted-foreground"
                            >
                              {formatPeriod(entry)}
                            </Badge>
                          </div>
                        </CardHeader>

                        {hasBody ? (
                          <CardContent className="space-y-5 pt-0 sm:pt-0">
                            {(entry.location || entry.description) && (
                              <div className="space-y-2.5">
                                {entry.location ? (
                                  <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                                    <MapPin
                                      aria-hidden="true"
                                      size={14}
                                      className="text-brand/70"
                                    />
                                    {entry.location}
                                  </p>
                                ) : null}
                                {entry.description ? (
                                  <ClampedText text={entry.description} />
                                ) : null}
                              </div>
                            )}

                            {achievements.length ? (
                              <div className="border-t border-border/80 pt-4">
                                <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                                  Highlights
                                </p>
                                <ul className="space-y-3">
                                  {achievements.map((achievement) => (
                                    <li
                                      key={achievement.id}
                                      className="relative pl-4 before:absolute before:left-0 before:top-2 before:size-1.5 before:rounded-full before:bg-brand/70"
                                    >
                                      <p className="text-sm font-medium text-foreground">
                                        {achievement.title}
                                      </p>
                                      {achievement.description ? (
                                        <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted-foreground">
                                          {achievement.description}
                                        </p>
                                      ) : null}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ) : null}

                            {entry.skills.length ? (
                              <div className="flex flex-wrap items-center gap-1.5 border-t border-border/80 pt-4">
                                {entry.skills.map((skill) => (
                                  <Badge
                                    key={skill.id}
                                    variant="secondary"
                                    className="rounded-full bg-foreground/[0.06] px-2.5 py-0.5 text-xs font-medium text-foreground/80 hover:bg-brand/10 hover:text-brand"
                                  >
                                    {skill.name}
                                  </Badge>
                                ))}
                              </div>
                            ) : null}
                          </CardContent>
                        ) : null}
                      </Card>
                    </div>
                  </li>
                </Reveal>
              );
            })}
          </ol>
        </div>
      ) : (
        <EmptyState
          title="No career entries published yet"
          description="Published career and education details will appear here when available."
        />
      )}

      <style jsx global>{`
        @keyframes roadPing {
          0% {
            transform: scale(1);
            opacity: 0.6;
          }
          100% {
            transform: scale(3);
            opacity: 0;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .fill-brand\\/30 {
            animation: none !important;
          }
        }
      `}</style>
    </ContentSection>
  );
}