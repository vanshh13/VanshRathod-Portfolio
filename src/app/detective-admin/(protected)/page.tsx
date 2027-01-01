import Link from "next/link";
import {
  ArrowUpRight, BarChart3, Briefcase, FolderKanban, Image as ImageIcon,
  Info, Mail, Palette, User, Users, Wrench,
  type LucideIcon,
} from "lucide-react";
import { AdminStatsCard } from "@/components/admin/admin-stats-card";

type Section = [label: string, slug: string, description: string, icon: LucideIcon];

const groups: { title: string; sections: Section[] }[] = [
  {
    title: "Activity",
    sections: [
      ["Contact messages", "contact", "Read what visitors have sent you.", Mail],
      ["Analytics", "analytics", "See how your portfolio is performing.", BarChart3],
    ],
  },
  {
    title: "Identity and experience",
    sections: [
      ["Profile", "profile", "Update your main personal details.", User],
      ["About", "about", "Edit your story and background.", Info],
      ["Career", "career", "Keep your work history current.", Briefcase],
      ["Skills", "skills", "Manage the skills you showcase.", Wrench],
    ],
  },
  {
    title: "Work and content",
    sections: [
      ["Projects", "projects", "Add and edit featured projects.", FolderKanban],
      ["Media library", "media", "Organise your uploaded files.", ImageIcon],
      ["Creative works and tags", "creative-works", "Curate your creative pieces.", Palette],
      ["Clients and testimonials", "clients", "Manage clients and their feedback.", Users],
    ],
  },
];

export default function AdminOverviewPage() {
  return (
    <section className="space-y-8">
      <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br from-primary/15 via-card to-card p-6 sm:p-8">
        <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
        <p className="mt-2 max-w-xl text-muted-foreground">
          Everything on your portfolio, managed from one place.
        </p>
      </div>

      <AdminStatsCard />

      {groups.map((group) => (
        <div key={group.title}>
          <h2 className="mb-3 text-sm font-medium text-muted-foreground">
            {group.title}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {group.sections.map(([label, slug, description, Icon]) => (
              <Link
                key={slug}
                href={`/detective-admin/${slug}`}
                className="group flex items-start gap-4 rounded-xl border border-border/60 bg-card p-4 transition hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon aria-hidden="true" className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{label}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {description}
                  </span>
                </span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-muted-foreground/50 transition-colors group-hover:text-primary"
                />
              </Link>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}