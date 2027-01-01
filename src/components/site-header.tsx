"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const navigation = [
  { label: "Home", href: "/#home", section: "home" },
  { label: "About", href: "/#about", section: "about" },
  { label: "Career", href: "/#career", section: "career" },
  { label: "Skills", href: "/#skills", section: "skills" },
  { label: "Projects", href: "/#projects", section: "projects" },
  { label: "Creative", href: "/#creative", section: "creative" },
  { label: "Contact", href: "/#contact", section: "contact" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("home");

  useEffect(() => {
    if (pathname !== "/") return;

    let frame: number | null = null;
    const updateActiveSection = () => {
      const sections = navigation
        .map(({ section }) => document.getElementById(section))
        .filter((element): element is HTMLElement => element !== null);
      if (sections.length === 0) return;

      const activationPoint = Math.min(180, window.innerHeight * 0.3);
      let currentSection = sections[0].id;
      for (const section of sections) {
        if (section.getBoundingClientRect().top > activationPoint) break;
        currentSection = section.id;
      }

      if (
        window.scrollY > 0 &&
        window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - 2
      ) {
        currentSection = sections[sections.length - 1].id;
      }

      setActiveSection(currentSection);
      const currentHash = `#${currentSection}`;
      if (window.location.hash !== currentHash) {
        window.history.replaceState(
          window.history.state,
          "",
          `${window.location.pathname}${window.location.search}${currentHash}`,
        );
      }
    };
    const scheduleUpdate = () => {
      if (frame !== null) return;
      frame = window.requestAnimationFrame(() => {
        frame = null;
        updateActiveSection();
      });
    };

    updateActiveSection();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);

    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, [pathname]);

  if (pathname.startsWith("/detective-admin")) return null;

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-5">
      <nav
        aria-label="Main navigation"
        className="relative mx-auto flex max-w-6xl items-center justify-between rounded-2xl border border-border bg-background/80 px-4 py-3 shadow-xl shadow-black/10 backdrop-blur-xl sm:rounded-full sm:px-5"
      >
        <Link
          href="/#home"
          onClick={() => setMenuOpen(false)}
          className="group inline-flex items-center gap-2.5 rounded-full"
          aria-label="Vansh Rathod, home"
        >
          <span className="grid size-9 place-items-center rounded-full bg-brand text-sm font-bold text-brand-foreground">
            V
          </span>
          <span className="text-sm font-semibold tracking-[0.08em] text-foreground">
            VANSH <span className="text-muted-foreground">RATHOD</span>
          </span>
        </Link>

        <div
          id="primary-navigation"
          className={`${menuOpen ? "flex" : "hidden"} absolute inset-x-0 top-[calc(100%+0.6rem)] flex-col gap-1 rounded-2xl border border-border bg-background/95 p-3 shadow-2xl backdrop-blur-xl md:static md:flex md:flex-row md:items-center md:gap-1 md:border-0 md:bg-transparent md:p-0 md:shadow-none`}
        >
          {navigation.map((item) => {
            const isActive =
              pathname === "/" && activeSection === item.section;
            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                aria-current={isActive ? "location" : undefined}
                className={`rounded-full px-3 py-2 text-sm transition-colors hover:bg-foreground/5 hover:text-foreground sm:px-3.5 ${
                  isActive
                    ? "bg-brand/10 font-semibold text-brand"
                    : "text-muted-foreground"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/art-gallery"
            onClick={() => setMenuOpen(false)}
            aria-current={pathname === "/art-gallery" ? "page" : undefined}
            className="rounded-full px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground md:hidden"
          >
            Art gallery
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </Button>
        </div>
      </nav>
    </header>
  );
}
