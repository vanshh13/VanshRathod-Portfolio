"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Code2,
  Database,
  ExternalLink,
  Monitor,
  Network,
  Palette,
  PenTool,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { PortfolioMedia } from "@/components/portfolio-media";
import {
  fetchPublicContent,
  publicContentQueryKeys,
} from "@/lib/public-content-queries";
import type { Profile } from "@/lib/profile-types";
import type {
  PublicCareerEntry,
  PublicCreativeWork,
  PublicSkill,
  PublicSkillCatalog,
} from "@/lib/public-content-types";

interface ProfileCharacterCardProps {
  profile: Profile;
  name: string;
  title: string;
}

interface CharacterStats {
  skills: PublicSkill[];
  careerEntries: number;
  achievements: number;
  creativeWorks: number;
}

interface Proficiency {
  label: string;
  value: number; // 0-100
  icon: LucideIcon;
}

const PROFICIENCIES: Proficiency[] = [
  { label: "Frontend", value: 85, icon: Monitor },
  { label: "Backend", value: 82, icon: Code2 },
  { label: "Database", value: 83, icon: Database },
  { label: "System Design", value: 70, icon: Network },
  { label: "UI/UX", value: 78, icon: PenTool },
  { label: "Creativity", value: 88, icon: Palette },
];

async function loadCharacterStats(): Promise<CharacterStats> {
  const [career, catalog, creativeWorkData] = await Promise.all([
    fetchPublicContent<{ entries: PublicCareerEntry[] }>(
      "/api/public-content/career",
    ),
    fetchPublicContent<PublicSkillCatalog>("/api/public-content/skills"),
    fetchPublicContent<{ works: PublicCreativeWork[] }>(
      "/api/public-content/creative-works",
    ),
  ]);
  const skills = [
    ...catalog.categories.flatMap((category) => category.skills),
    ...catalog.uncategorizedSkills,
  ].sort((left, right) => left.displayOrder - right.displayOrder);

  return {
    skills,
    careerEntries: career.entries.length,
    achievements: career.entries.reduce(
      (total, entry) => total + entry.achievements.length,
      0,
    ),
    creativeWorks: creativeWorkData.works.length,
  };
}

/* Decorative royal crest used as a watermark. */
function RoyalCrest({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 120"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 78 L28 44 L44 58 L60 30 L76 58 L92 44 L100 78 Z" />
      <path d="M20 78 H100" />
      <path d="M30 86 H90" />
      <circle cx="28" cy="42" r="2.5" />
      <circle cx="60" cy="27" r="3" />
      <circle cx="92" cy="42" r="2.5" />
      <path d="M60 90 C56 94 54 98 54 102 C54 107 57 110 60 110 C63 110 66 107 66 102 C66 98 64 94 60 90Z" />
    </svg>
  );
}

function StatBar({
  label,
  value,
  max,
  icon: Icon,
}: {
  label: string;
  value: number;
  max: number;
  icon: LucideIcon;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;

  return (
    <li className="grid grid-cols-[1.5rem_5.75rem_1fr_1.5rem] items-center gap-2 text-xs">
      <span className="relative grid size-6 place-items-center rounded-md border border-brand/35 bg-gradient-to-br from-brand/20 to-brand/5 text-brand shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_0_10px_color-mix(in_oklch,var(--brand)_25%,transparent)]">
        <Icon aria-hidden="true" size={11} />
      </span>
      <span className="truncate text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
        {label}
      </span>

      {/* Glowing track + fill */}
      <span
        aria-hidden="true"
        className="relative h-1 overflow-hidden rounded-full bg-foreground/[0.08] ring-1 ring-inset ring-brand/15 shadow-[inset_0_1px_2px_rgb(0_0_0/0.35)]"
      >
        {/* Soft ambient glow behind the fill */}
        <span
          className="pointer-events-none absolute inset-y-0 left-0 rounded-full opacity-70 blur-[3px] transition-[width] duration-700 ease-out motion-reduce:transition-none"
          style={{
            width: `${pct}%`,
            background:
              "linear-gradient(90deg, color-mix(in oklch, var(--brand) 55%, black), var(--brand), color-mix(in oklch, var(--brand) 75%, white))",
          }}
        />
        {/* Crisp filled bar with inner highlight + outer bloom */}
        <span
          className="relative block h-full rounded-full bg-gradient-to-r from-[color-mix(in_oklch,var(--brand)_55%,black)] via-brand to-[color-mix(in_oklch,var(--brand)_75%,white)] shadow-[0_0_6px_color-mix(in_oklch,var(--brand)_80%,transparent),0_0_14px_color-mix(in_oklch,var(--brand)_55%,transparent),inset_0_1px_0_rgb(255_255_255/0.55),inset_0_-1px_1px_rgb(0_0_0/0.25)] transition-[width] duration-700 ease-out motion-reduce:transition-none"
          style={{ width: `${pct}%` }}
        />
      </span>

      <span className="text-right font-mono text-[11px] font-bold tabular-nums text-brand drop-shadow-[0_0_6px_color-mix(in_oklch,var(--brand)_55%,transparent)]">
        {value}
      </span>
    </li>
  );
}

export function ProfileCharacterCard({
  profile,
  name,
  title,
}: ProfileCharacterCardProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);

  const statsQuery = useQuery({
    queryKey: publicContentQueryKeys.characterStats(),
    queryFn: loadCharacterStats,
    enabled: isOpen,
    staleTime: 60_000,
  });
  const stats = statsQuery.data;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
      dialog.focus();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const closeDialog = () => dialogRef.current?.close();

  const setTilt = (x: number, y: number, glare: number) => {
    const card = cardRef.current;
    if (!card) return;
    card.style.setProperty("--rx", `${(0.5 - y) * 9}deg`);
    card.style.setProperty("--ry", `${(x - 0.5) * 9}deg`);
    card.style.setProperty("--mx", `${x * 100}%`);
    card.style.setProperty("--my", `${y * 100}%`);
    card.style.setProperty("--glare", `${glare}`);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = event.currentTarget.getBoundingClientRect();
    setTilt(
      (event.clientX - box.left) / box.width,
      (event.clientY - box.top) / box.height,
      1,
    );
  };

  const avatar = (sizes: string, fallbackClass: string, preload = false) =>
    profile.profileImageUrl ? (
      <PortfolioMedia
        src={profile.profileImageUrl}
        alt=""
        sizes={sizes}
        preload={preload}
        className="size-full object-cover"
      />
    ) : (
      <span aria-hidden="true" className={fallbackClass}>
        VR
      </span>
    );

  const skills = stats?.skills ?? [];

  /* Royal metallic frame — layered conic gold + brand-tinted border. */
  const faceClass =
    "absolute inset-0 rounded-[1.9rem] p-[2px] shadow-[0_34px_90px_-26px_rgb(0_0_0/0.65),0_0_0_1px_color-mix(in_oklch,var(--brand)_30%,transparent)] bg-[conic-gradient(from_135deg_at_50%_50%,color-mix(in_oklch,var(--brand)_85%,white),color-mix(in_oklch,var(--brand)_45%,var(--border)),color-mix(in_oklch,var(--brand)_95%,white),color-mix(in_oklch,var(--brand)_35%,var(--border)),color-mix(in_oklch,var(--brand)_85%,white))] transition-[visibility] delay-200 [backface-visibility:hidden] [-webkit-backface-visibility:hidden] motion-reduce:delay-0";

  const innerClass =
    "relative flex h-full flex-col overflow-y-auto rounded-[1.75rem] bg-[radial-gradient(ellipse_at_top,color-mix(in_oklch,var(--foreground)_7%,var(--card))_0%,var(--card)_60%,var(--background)_100%)] p-4 text-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.06),inset_0_0_0_1px_color-mix(in_oklch,var(--brand)_20%,transparent)] sm:p-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

  const glare = (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[1.9rem] opacity-[var(--glare,0)] transition-opacity duration-300 [background:radial-gradient(280px_circle_at_var(--mx,50%)_var(--my,50%),color-mix(in_oklch,var(--brand)_22%,transparent),color-mix(in_oklch,var(--foreground)_6%,transparent)_40%,transparent_65%)]"
    />
  );

  return (
    <>
      {/* Trigger avatar */}
      <button
        type="button"
        aria-label={`Open ${name}'s character card`}
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
        className="group relative grid size-[68%] place-items-center overflow-hidden rounded-full border border-brand/30 bg-gradient-to-br from-brand/25 via-card to-background shadow-[0_0_100px_-30px_var(--brand)] transition-all duration-500 ease-out hover:scale-[1.03] hover:border-brand/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-2 rounded-full border border-dashed border-brand/25 transition-transform duration-700 ease-out group-hover:rotate-45"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-5 rounded-full border border-brand/15"
        />
        {avatar(
          "(max-width: 1024px) 65vw, 350px",
          "select-none font-heading text-7xl font-semibold text-brand sm:text-8xl",
          true,
        )}
        <span className="absolute bottom-3 inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-background/90 px-3 py-1 text-xs font-semibold text-brand shadow-md backdrop-blur-sm transition-all duration-300 sm:translate-y-1 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:group-focus-visible:translate-y-0 sm:group-focus-visible:opacity-100">
          <Sparkles aria-hidden="true" size={12} />
          View card
        </span>
      </button>

      {/* Modal */}
      <dialog
        ref={dialogRef}
        tabIndex={-1}
        aria-labelledby="profile-character-title"
        onClose={() => {
          setIsOpen(false);
          setIsFlipped(false);
          setTilt(0.5, 0.5, 0);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDialog();
        }}
        className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none grid-cols-1 place-items-center overflow-hidden bg-transparent p-3 outline-none backdrop:bg-background/85 backdrop:backdrop-blur-sm open:grid"
      >
        <div
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setTilt(0.5, 0.5, 0)}
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("a, button")) return;
            setIsFlipped((flipped) => !flipped);
          }}
          className="h-[min(39rem,calc(100dvh-1.5rem))] w-[min(100%,26rem)] cursor-pointer select-none [perspective:1200px]"
        >
          <div
            ref={cardRef}
            style={{
              transform: `rotateX(var(--rx, 0deg)) rotateY(calc(var(--ry, 0deg) + ${isFlipped ? 180 : 0}deg))`,
            }}
            className="relative size-full transition-transform duration-500 ease-out [transform-style:preserve-3d] motion-reduce:transition-none"
          >
            {/* ---- FRONT ---- */}
            <section
              className={`${faceClass} ${isFlipped ? "invisible" : "visible"}`}
            >
              <div className={innerClass}>
                {/* Corner filigree */}
                <RoyalCrest className="pointer-events-none absolute -right-6 -top-6 size-28 text-brand/[0.08]" />
                <RoyalCrest className="pointer-events-none absolute -left-6 -bottom-6 size-28 rotate-180 text-brand/[0.06]" />

                {/* Name & title */}
                <div className="relative">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-brand/80">
                    Profile
                  </p>
                  <h2
                    id="profile-character-title"
                    className="mt-1 break-words font-heading text-2xl font-bold leading-tight tracking-tight sm:text-3xl"
                  >
                    {name}
                  </h2>
                  <div className="mt-2 flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-px w-8 bg-gradient-to-r from-brand/70 to-transparent"
                    />
                    <p className="truncate text-sm text-muted-foreground">
                      {title}
                    </p>
                  </div>
                </div>

                {/* Portrait medallion */}
                <div className="relative mt-4 flex min-h-24 flex-1 rounded-2xl border border-brand/30 bg-gradient-to-b from-brand/20 via-brand/5 to-transparent p-1.5 shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]">
                  <div className="relative grid flex-1 place-items-center overflow-hidden rounded-xl bg-[radial-gradient(circle_at_50%_30%,color-mix(in_oklch,var(--brand)_24%,var(--card)),var(--background)_78%)] ring-1 ring-inset ring-brand/20">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 opacity-50 [background:linear-gradient(115deg,transparent_35%,color-mix(in_oklch,var(--foreground)_14%,transparent)_50%,transparent_65%)]"
                    />
                    <RoyalCrest className="pointer-events-none absolute inset-0 m-auto size-20 text-brand/[0.09]" />
                    {avatar(
                      "(max-width: 480px) 90vw, 360px",
                      "relative font-heading text-5xl font-black sm:text-7xl text-brand drop-shadow-[0_0_18px_color-mix(in_oklch,var(--brand)_55%,transparent)]",
                    )}
                  </div>
                </div>

                {/* Proficiency stats */}
                <ul className="mt-3 space-y-1.5 [@media(max-height:560px)]:space-y-1">
                  {PROFICIENCIES.map((proficiency) => (
                    <StatBar
                      key={proficiency.label}
                      label={proficiency.label}
                      value={proficiency.value}
                      max={100}
                      icon={proficiency.icon}
                    />
                  ))}
                </ul>

                <p className="mt-2.5 text-center text-[10px] font-semibold uppercase tracking-[0.24em] text-muted-foreground/80">
                  Tap to flip
                </p>
              </div>
              {glare}
            </section>

            {/* ---- BACK ---- */}
            <section
              className={`${faceClass} [transform:rotateY(180deg)] ${
                isFlipped ? "visible" : "invisible"
              }`}
            >
              <div className={innerClass}>
                <RoyalCrest className="pointer-events-none absolute -right-6 -top-6 size-28 text-brand/[0.07]" />

                <div className="relative">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-brand/80">
                    About
                  </p>
                  <div
                    aria-hidden="true"
                    className="mt-2 h-px w-full bg-gradient-to-r from-brand/50 via-border to-transparent"
                  />
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">
                    {profile.introduction ||
                      "Building useful things and learning along the way."}
                  </p>
                  {profile.location ? (
                    <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand/10 px-2.5 py-1 text-xs font-medium text-brand">
                      <span
                        aria-hidden="true"
                        className="size-1.5 rounded-full bg-brand"
                      />
                      {profile.location}
                    </p>
                  ) : null}
                </div>

                <div className="relative mt-5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-brand/80">
                    Equipped skills
                  </p>
                  <div
                    aria-hidden="true"
                    className="mt-2 h-px w-full bg-gradient-to-r from-brand/50 via-border to-transparent"
                  />
                  {skills.length ? (
                    <ul className="mt-3 flex flex-wrap gap-1.5">
                      {skills.map((skill) => (
                        <li
                          key={skill.id}
                          className="rounded-md border border-brand/25 bg-brand/[0.07] px-2 py-1 text-xs font-medium text-foreground/90 transition-colors hover:border-brand/50 hover:bg-brand/15 hover:text-brand"
                        >
                          {skill.name}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm text-muted-foreground">
                      {stats
                        ? "No public skills have been added yet."
                        : "Skills are not loaded yet."}
                    </p>
                  )}
                </div>

                {profile.socialLinks.length ? (
                  <nav
                    aria-label="Social links"
                    className="relative mt-auto flex flex-wrap gap-2 pt-5"
                  >
                    {profile.socialLinks
                      .slice()
                      .sort(
                        (left, right) => left.displayOrder - right.displayOrder,
                      )
                      .map((social) => (
                        <a
                          key={social.platform}
                          href={social.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-brand/25 bg-brand/[0.06] px-3 text-xs font-medium text-foreground/90 transition-all duration-200 hover:border-brand/60 hover:bg-brand/15 hover:text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                        >
                          {social.label}
                          <ExternalLink aria-hidden="true" size={12} />
                        </a>
                      ))}
                  </nav>
                ) : null}
              </div>
              {glare}
            </section>
          </div>
        </div>

        {/* Accessible keyboard flip */}
        <button
          type="button"
          aria-pressed={isFlipped}
          onClick={() => setIsFlipped((flipped) => !flipped)}
          className="sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:left-3 focus-visible:top-3 focus-visible:rounded-full focus-visible:bg-brand focus-visible:px-4 focus-visible:py-2 focus-visible:text-brand-foreground"
        >
          Flip card
        </button>
      </dialog>
    </>
  );
}