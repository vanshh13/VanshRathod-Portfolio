import { forwardPublicRequest } from "@/lib/public-content-proxy";

export const dynamic = "force-dynamic";

export function POST(request: Request) {
  return forwardPublicRequest(request, "/api/v1/public/analytics/forget");
}
