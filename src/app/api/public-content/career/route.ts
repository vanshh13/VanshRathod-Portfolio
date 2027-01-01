import { getPublicContent } from "@/lib/public-content-proxy";
import type { PublicCareerEntry } from "@/lib/public-content-types";

export const dynamic = "force-dynamic";

export function GET() {
  return getPublicContent<{ entries: PublicCareerEntry[] }>(
    "/api/v1/public/career",
  );
}
