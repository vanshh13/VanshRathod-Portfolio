import { notFound } from "next/navigation";
import {
  AdminResourcePage,
  type AdminSection,
} from "@/components/admin/admin-resource-page";

const validSections = new Set<AdminSection>([
  "about",
  "analytics",
  "career",
  "clients",
  "contact",
  "creative-works",
  "profile",
  "profile-titles",
  "projects",
  "skill-categories",
  "skills",
  "social-links",
  "tags",
  "testimonials",
]);

function isAdminSection(section: string): section is AdminSection {
  return validSections.has(section as AdminSection);
}

export default async function AdminSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!isAdminSection(section)) notFound();

  return <AdminResourcePage section={section} />;
}
