import { getPublicContent } from "@/lib/public-content-proxy";
import type { PublicCreativeWork } from "@/lib/public-content-types";

export const dynamic = "force-dynamic";

export function GET() {
  return getPublicContent<{ works: PublicCreativeWork[] }>(
    "/api/v1/public/creative-works",
  );
}
