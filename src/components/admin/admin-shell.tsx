"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  Briefcase,
  ExternalLink,
  FolderKanban,
  Image as ImageIcon,
  Info,
  Layers,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  Menu,
  Palette,
  Quote,
  Settings,
  Share2,
  Tags,
  Type,
  User,
  Users,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAdminAuth } from "@/components/admin/admin-auth-provider";
import { adminRequest } from "@/lib/admin-api";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  section?: string;
  apiPath?: string;
};

const ROOT = "/detective-admin";

function item(
  slug: string,
  label: string,
  icon: LucideIcon,
  apiPath?: string,
): NavItem {
  return {
    href: slug ? `${ROOT}/${slug}` : ROOT,
    label,
    icon,
    section: apiPath ? slug : undefined,
    apiPath,
  };
}

const navigationGroups: { title: string; items: NavItem[] }[] = [
  {
    title: "Dashboard",
    items: [
      item("", "Overview", LayoutDashboard),
      item("analytics", "Analytics", BarChart3, "admin/analytics/reports"),
      item("contact", "Contact messages", Mail, "admin/contact/messages"),
    ],
  },
  {
    title: "Identity",
    items: [
      item("profile", "Profile", User, "admin/profile"),
      item("profile-titles", "Profile titles", Type, "admin/profile/titles"),
      item("social-links", "Social links", Share2, "admin/profile/social-links"),
      item("about", "About", Info, "admin/about"),
    ],
  },
  {
    title: "Experience",
    items: [
      item("career", "Career", Briefcase, "admin/career"),
      item("skills", "Skills", Wrench, "admin/skills"),
      item("skill-categories", "Skill categories", Layers, "admin/skills/categories"),
      item("projects", "Projects", FolderKanban, "admin/projects"),
    ],
  },
  {
    title: "Content",
    items: [
      item("media", "Media library", ImageIcon, "admin/media"),
      item("creative-works", "Creative works", Palette, "admin/creative-works"),
      item("tags", "Creative tags", Tags, "admin/tags"),
    ],
  },
  {
    title: "Business",
    items: [
      item("clients", "Clients", Users, "admin/clients"),
      item("testimonials", "Testimonials", Quote, "admin/clients/testimonials"),
    ],
  },
  {
    title: "System",
    items: [item("site-settings", "Site settings", Settings)],
  },
];

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const iconButton = `inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-card/70 text-muted-foreground backdrop-blur transition-all duration-200 hover:border-brand/40 hover:bg-brand/10 hover:text-foreground active:scale-95 disabled:pointer-events-none disabled:opacity-50 ${focusRing}`;

function isActive(pathname: string, href: string) {
  if (href === ROOT) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { user, csrfToken, csrfError, logout } = useAdminAuth();
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const mobileSidebarRef = useRef<HTMLDialogElement>(null);

  const currentGroup = navigationGroups.find((group) =>
    group.items.some((entry) => isActive(pathname, entry.href)),
  );
  const currentItem = currentGroup?.items.find((entry) =>
    isActive(pathname, entry.href),
  );

  // Sync the native <dialog> open state with React state.
  useEffect(() => {
    const dialog = mobileSidebarRef.current;
    if (!dialog) return;

    if (isMobileSidebarOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isMobileSidebarOpen && dialog.open) {
      dialog.close();
    }
  }, [isMobileSidebarOpen]);

  // Close on navigation, including browser back/forward.
  useEffect(() => {
    mobileSidebarRef.current?.close();
  }, [pathname]);

  // Close if the viewport grows to desktop width.
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const close = () => {
      if (desktop.matches) setIsMobileSidebarOpen(false);
    };
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, []);

  // Lock body scroll while the drawer is open on small screens.
  useEffect(() => {
    if (!isMobileSidebarOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isMobileSidebarOpen]);

  function prefetchNavigationQuery({ section, apiPath }: NavItem) {
    if (!section || !apiPath) return;

    void queryClient.prefetchQuery({
      queryKey: ["admin-content", section],
      queryFn: () => adminRequest<unknown>(apiPath),
      staleTime: 60_000,
    });
  }

  async function handleLogout() {
    setLogoutError(null);
    setIsLoggingOut(true);
    try {
      await logout();
    } catch (error) {
      setLogoutError(
        error instanceof Error ? error.message : "Unable to log out.",
      );
    } finally {
      setIsLoggingOut(false);
    }
  }

  function renderBrand(onNavigate?: () => void) {
    return (
      <Link
        href={ROOT}
        onClick={onNavigate}
        className={`group flex min-w-0 items-center gap-3 rounded-xl ${focusRing}`}
      >
        <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brand/60 text-sm font-bold text-brand-foreground shadow-lg shadow-brand/30 ring-1 ring-inset ring-white/20 transition-transform duration-200 group-hover:scale-105">
          PA
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-xl bg-brand/40 opacity-0 blur-lg transition-opacity duration-300 group-hover:opacity-100"
          />
        </span>
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="truncate text-sm font-semibold tracking-tight">
            Portfolio admin
          </span>
          <span className="truncate text-[11px] text-muted-foreground">
            Content studio
          </span>
        </span>
      </Link>
    );
  }

  function renderNavigation(onNavigate?: () => void) {
    return navigationGroups.map((group) => (
      <div key={group.title} className="mb-6 last:mb-0">
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
          {group.title}
        </p>
        <div className="space-y-0.5">
          {group.items.map((entry) => {
            const active = isActive(pathname, entry.href);
            const Icon = entry.icon;

            return (
              <Link
                key={entry.href}
                href={entry.href}
                aria-current={active ? "page" : undefined}
                onMouseEnter={() => prefetchNavigationQuery(entry)}
                onFocus={() => prefetchNavigationQuery(entry)}
                onClick={onNavigate}
                className={`group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-all duration-200 ${focusRing} ${
                  active
                    ? "bg-brand/10 font-medium text-foreground shadow-[inset_0_0_0_1px_color-mix(in_oklch,var(--brand)_25%,transparent)]"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                }`}
              >
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-1.5 left-0 w-[3px] rounded-r-full bg-brand shadow-[0_0_10px_var(--brand)]"
                  />
                ) : null}
                <Icon
                  aria-hidden="true"
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    active
                      ? "text-brand"
                      : "text-muted-foreground/80 group-hover:text-foreground"
                  }`}
                />
                <span className="truncate">{entry.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    ));
  }

  function renderSidebarActions() {
    return (
      <div className="border-t border-border/60 p-3">
        {logoutError ? (
          <p
            role="alert"
            className="mb-2 rounded-lg bg-destructive/10 px-2 py-1 text-xs text-destructive"
          >
            {logoutError}
          </p>
        ) : null}
        <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/70 p-2.5 shadow-sm backdrop-blur">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand/30 to-brand/5 text-sm font-semibold uppercase text-brand ring-1 ring-inset ring-brand/25"
          >
            {user.email.charAt(0)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium" title={user.email}>
              {user.email}
            </p>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span
                aria-hidden="true"
                className={`size-1.5 shrink-0 rounded-full ${
                  csrfError
                    ? "bg-destructive"
                    : csrfToken
                      ? "bg-brand shadow-[0_0_6px_var(--brand)]"
                      : "animate-pulse bg-amber-500"
                }`}
              />
              <span className="truncate">
                {csrfError
                  ? "Session problem"
                  : csrfToken
                    ? "Signed in"
                    : "Securing session…"}
              </span>
            </p>
          </div>
          <button
            type="button"
            className={iconButton}
            aria-label={isLoggingOut ? "Signing out" : "Sign out"}
            title="Sign out"
            disabled={!csrfToken || isLoggingOut}
            onClick={handleLogout}
          >
            {isLoggingOut ? (
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
            ) : (
              <LogOut aria-hidden="true" className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    );
  }

  const navClassName =
    "min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4";

  return (
    <div className="min-h-screen text-foreground">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border/60 bg-card/80 backdrop-blur-xl lg:flex">
        <div className="flex h-16 shrink-0 items-center border-b border-border/60 px-4">
          {renderBrand()}
        </div>
        <nav aria-label="Admin dashboard" className={navClassName}>
          {renderNavigation()}
        </nav>
        {renderSidebarActions()}
      </aside>

      <div className="lg:pl-64">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-2 border-b border-border/60 bg-background/70 px-3 backdrop-blur-xl supports-[backdrop-filter]:bg-background/50 sm:gap-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              className={`${iconButton} lg:hidden`}
              aria-label="Open menu"
              aria-controls="admin-mobile-sidebar"
              aria-expanded={isMobileSidebarOpen}
              onClick={() => setIsMobileSidebarOpen(true)}
            >
              <Menu aria-hidden="true" className="h-4 w-4" />
            </button>
            <div className="flex min-w-0 items-center gap-1.5 text-sm sm:gap-2">
              <span className="hidden shrink-0 text-muted-foreground sm:inline">
                {currentGroup?.title ?? "Admin"}
              </span>
              <span
                aria-hidden="true"
                className="hidden shrink-0 text-border sm:inline"
              >
                /
              </span>
              <span className="truncate font-medium">
                {currentItem?.label ?? "Portfolio admin"}
              </span>
            </div>
          </div>
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-border/70 bg-card/70 px-2.5 text-xs font-medium shadow-sm backdrop-blur transition-all duration-200 hover:border-brand/40 hover:bg-brand/10 sm:gap-2 sm:px-3 sm:text-sm ${focusRing}`}
          >
            <span className="hidden sm:inline">View site</span>
            <span className="sm:hidden">Site</span>
            <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
          </a>
        </header>

        {/* Mobile drawer */}
        <dialog
          ref={mobileSidebarRef}
          id="admin-mobile-sidebar"
          aria-label="Admin menu"
          onClose={() => setIsMobileSidebarOpen(false)}
          onClick={(event) => {
            // Click on the backdrop (dialog itself, not its content) closes it.
            if (event.target === event.currentTarget) {
              setIsMobileSidebarOpen(false);
            }
          }}
          className={`fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 max-w-[85vw] flex-col border-0 border-r border-border/60 bg-card/95 p-0 text-foreground shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm lg:hidden ${
            isMobileSidebarOpen
              ? "flex animate-in slide-in-from-left duration-200"
              : "hidden"
          }`}
        >
          <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border/60 px-4">
            {renderBrand(() => setIsMobileSidebarOpen(false))}
            <button
              type="button"
              className={iconButton}
              aria-label="Close menu"
              onClick={() => setIsMobileSidebarOpen(false)}
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
          <nav aria-label="Admin dashboard" className={navClassName}>
            {renderNavigation(() => setIsMobileSidebarOpen(false))}
          </nav>
          {renderSidebarActions()}
        </dialog>

        {/* Main content */}
        <main className="mx-auto min-w-0 max-w-7xl px-3 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
          {[csrfError, logoutError].map((message, index) =>
            message ? (
              <p
                key={index}
                role="alert"
                className="mb-4 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm shadow-sm sm:mb-5 sm:p-4"
              >
                {message}
              </p>
            ) : null,
          )}
          {children}
        </main>
      </div>
    </div>
  );
}