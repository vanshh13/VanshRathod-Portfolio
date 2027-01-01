"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import type { MouseEvent } from "react";

export function SiteFooter() {
  const pathname = usePathname();
  const router = useRouter();

  if (pathname.startsWith("/detective-admin")) return null;

  const handleBackToTop = (event: MouseEvent<HTMLAnchorElement>) => {
    const isHome = pathname === "/" || pathname === "";

    if (isHome) {
      // Same page: prevent the no-op hash navigation and scroll smoothly.
      event.preventDefault();
      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });

      // Keep the URL clean without adding a stuck #home hash.
      if (window.location.hash) {
        history.replaceState(null, "", window.location.pathname);
      }
      return;
    }

    // Different page: use Next's router so it navigates to / and scrolls to #home.
    event.preventDefault();
    router.push("/#home", { scroll: true });
  };

  return (
    <footer className="border-t border-border px-6 py-8 sm:px-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} Vansh Rathod</p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link
            href="/#home"
            onClick={handleBackToTop}
            className="transition-colors hover:text-foreground"
          >
            Back to top
          </Link>
          <Link
            className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
            href="/art-gallery"
          >
            Art gallery <ArrowUpRight aria-hidden="true" size={14} />
          </Link>
        </div>
      </div>
    </footer>
  );
}