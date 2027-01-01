"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Github,
  Instagram,
  Linkedin,
  Mail,
  Youtube,
} from "lucide-react";
import { SectionHeading } from "@/components/section-heading";
import { ContentSection } from "@/components/content-section";
import { ContactForm } from "@/components/contact-form";
import type { Profile } from "@/lib/profile-types";

interface ContactSectionProps {
  profile: Profile | null;
}

const socialIcons = {
  github: Github,
  linkedin: Linkedin,
  instagram: Instagram,
  youtube: Youtube,
};

/**
 * Reveals children with a fade + "drop in from above" animation the
 * first time they scroll into view. Mirrors the CareerSection reveal
 * so motion feels consistent across the page.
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
          // Toggle both ways (instead of unobserving after the first
          // hit) so the animation replays whether the user scrolls
          // down into it or back up into it again.
          setVisible(entry.isIntersecting);
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transform-gpu transition-all duration-700 ease-out ${
        visible
          ? "translate-y-0 opacity-100 blur-0"
          : "-translate-y-10 opacity-0 blur-[2px]"
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function ContactSection({ profile }: ContactSectionProps) {
  const email = profile?.contactEmail;
  const socialLinks = (profile?.socialLinks ?? [])
    .slice()
    .sort((left, right) => left.displayOrder - right.displayOrder);

  return (
    <ContentSection id="contact" contentClassName="relative">
      <Reveal>
        <SectionHeading
          eyebrow="Get in touch"
          title="Let's connect."
          description={
            profile
              ? "Open to discussing new opportunities, collaborations, or simply having a conversation."
              : "Contact details will appear here when the profile is published."
          }
        />
      </Reveal>

      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <Reveal delay={120}>
          <ContactForm />
        </Reveal>

        <div className="flex flex-col gap-5">
          {/* Email card */}
          <Reveal delay={220}>
            <div
              className={`group relative overflow-hidden rounded-3xl border border-border bg-card/60 p-6 backdrop-blur-sm transition-all duration-300 ease-out sm:p-8 ${
                email
                  ? "hover:-translate-y-0.5 hover:border-brand/40 hover:bg-card/80 hover:shadow-lg hover:shadow-brand/5"
                  : ""
              }`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-14 -top-14 size-36 rounded-full bg-brand/[0.07] opacity-70 blur-3xl transition-opacity duration-300 group-hover:opacity-100"
              />

              <div className="relative flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <span
                    aria-hidden="true"
                    className="block h-px w-6 bg-brand/50"
                  />
                  <p className="mt-3 text-xs font-semibold uppercase tracking-[0.18em] text-brand">
                    Direct email
                  </p>
                </div>
                <span className="grid size-11 shrink-0 place-items-center rounded-full border border-brand/25 bg-brand/10 text-brand transition-transform duration-300 group-hover:scale-105">
                  <Mail aria-hidden="true" size={19} />
                </span>
              </div>

              <div className="relative mt-8 flex items-end justify-between gap-4">
                <span className="min-w-0">
                  <span className="block text-sm text-muted-foreground">
                    Email
                  </span>
                  {email ? (
                    <a
                      className="mt-1 block break-all text-lg font-medium tracking-tight transition-colors hover:text-brand"
                      href={`mailto:${email}`}
                    >
                      {email}
                    </a>
                  ) : (
                    <span className="mt-1 block text-lg font-medium text-muted-foreground">
                      Email address not available
                    </span>
                  )}
                </span>
                {email ? (
                  <ArrowUpRight
                    aria-hidden="true"
                    className="shrink-0 text-muted-foreground transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand"
                    size={20}
                  />
                ) : null}
              </div>
            </div>
          </Reveal>

          {/* Social links card */}
          <Reveal delay={320} className="flex-1">
            <div className="relative h-full overflow-hidden rounded-3xl border border-border bg-card/60 p-6 backdrop-blur-sm transition-all duration-300 ease-out hover:border-brand/30 hover:bg-card/75 sm:p-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-16 -left-16 size-36 rounded-full bg-brand/[0.05] blur-3xl"
              />

              <div className="relative">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="block h-px w-6 bg-brand/50"
                  />
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
                    Elsewhere online
                  </p>
                </div>

                <div className="mt-5 grid gap-1.5">
                  {socialLinks.map((social, index) => {
                    const Icon =
                      socialIcons[
                        social.platform.toLowerCase() as keyof typeof socialIcons
                      ] ?? ArrowUpRight;

                    return (
                      <Reveal key={social.platform} delay={380 + index * 70}>
                        <a
                          href={social.url}
                          target="_blank"
                          rel="noreferrer"
                          className="group/link flex items-center justify-between rounded-2xl border border-transparent px-3 py-2.5 text-sm font-medium text-foreground/90 transition-all duration-200 ease-out hover:border-border/70 hover:bg-foreground/[0.035] hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                        >
                          <span className="inline-flex items-center gap-3">
                            <span className="grid size-8 place-items-center rounded-full border border-border/70 bg-background/60 text-muted-foreground transition-colors duration-200 group-hover/link:border-brand/40 group-hover/link:bg-brand/10 group-hover/link:text-brand">
                              <Icon aria-hidden="true" size={15} />
                            </span>
                            {social.label}
                          </span>
                          <ArrowUpRight
                            aria-hidden="true"
                            size={15}
                            className="text-muted-foreground transition-all duration-200 group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5 group-hover/link:text-brand"
                          />
                        </a>
                      </Reveal>
                    );
                  })}

                  {socialLinks.length === 0 ? (
                    <p className="rounded-xl px-3 py-3 text-sm text-muted-foreground">
                      Social links are not published yet.
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </ContentSection>
  );
}