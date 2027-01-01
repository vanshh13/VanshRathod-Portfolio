import { getPublicContent } from "@/lib/public-content-proxy";
import type { PublicSocialPost } from "@/lib/public-content-types";

export const dynamic = "force-dynamic";

export function GET() {
  return getPublicContent<{ posts: PublicSocialPost[] }>(
    "/api/v1/public/social-posts",
  );
}
