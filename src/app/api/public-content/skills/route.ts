import { getPublicContent } from "@/lib/public-content-proxy";
import type { PublicSkillCatalog } from "@/lib/public-content-types";

export const dynamic = "force-dynamic";

export function GET() {
  return getPublicContent<PublicSkillCatalog>("/api/v1/public/skills");
}
