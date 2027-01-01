import { cookies } from "next/headers";
import { env } from "@/lib/env";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
}

type AdminSessionResult =
  | { kind: "authenticated"; user: AdminUser }
  | { kind: "unauthenticated"; expired: boolean }
  | { kind: "unavailable"; message: string };

export async function getAdminSession(): Promise<AdminSessionResult> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map(({ name, value }) => `${name}=${value}`)
    .join("; ");

  if (!cookieHeader) return { kind: "unauthenticated", expired: false };

  let response: Response;
  try {
    response = await fetch(new URL("/api/v1/auth/me", env.API_BASE_URL), {
      headers: { Accept: "application/json", Cookie: cookieHeader },
      cache: "no-store",
    });
  } catch {
    return {
      kind: "unavailable",
      message: "The authentication service is unavailable. Try again shortly.",
    };
  }

  if (response.status === 401) {
    return { kind: "unauthenticated", expired: true };
  }
  if (!response.ok) {
    return {
      kind: "unavailable",
      message: `Could not verify the admin session (HTTP ${response.status}).`,
    };
  }

  const body = (await response.json()) as {
    success: boolean;
    data?: { user?: AdminUser };
    message?: string;
  };

  if (!body.success || !body.data?.user) {
    return {
      kind: "unavailable",
      message: body.message ?? "The authentication service returned an invalid response.",
    };
  }

  return { kind: "authenticated", user: body.data.user };
}
