import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/detective-admin/login") {
    return NextResponse.next();
  }

  const cookie = request.headers.get("cookie");
  if (!cookie) {
    return NextResponse.redirect(new URL("/detective-admin/login", request.url));
  }

  try {
    const response = await fetch(new URL("/api/v1/auth/me", env.API_BASE_URL), {
      headers: { Accept: "application/json", Cookie: cookie },
      cache: "no-store",
    });

    if (response.status === 401) {
      return NextResponse.redirect(
        new URL("/detective-admin/login?expired=1", request.url),
      );
    }
  } catch {
    // The protected layout renders an explicit unavailable state if auth cannot be reached.
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/detective-admin/:path*"],
};
