"use client";

export class AdminApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "AdminApiError";
  }
}

interface AdminApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export interface AdminRequestOptions
  extends Omit<RequestInit, "body" | "headers"> {
  body?: unknown;
  csrfToken?: string | null;
  headers?: HeadersInit;
}

export const ADMIN_CSRF_UPDATED_EVENT = "admin-csrf-token-updated";
export const ADMIN_SESSION_EXPIRED_EVENT = "admin-session-expired";

let pendingCsrfRefresh: Promise<string> | null = null;

function isCsrfError(status: number, message: string | undefined): boolean {
  if (status !== 403 || !message) return false;
  const normalized = message.toLowerCase();
  return (
    normalized.includes("invalid csrf token") ||
    normalized.includes("csrf token is required")
  );
}

/**
 * Deduplicated CSRF token refresh shared by AdminAuthProvider and retry logic
 * so concurrent tabs/requests do not race and overwrite each other.
 */
export async function refreshAdminCsrfToken(): Promise<string> {
  if (pendingCsrfRefresh) return pendingCsrfRefresh;

  pendingCsrfRefresh = (async () => {
    const response = await fetch("/api/admin/auth/csrf", {
      method: "POST",
      headers: { Accept: "application/json" },
      credentials: "same-origin",
      cache: "no-store",
    });

    if (response.status === 401 && typeof window !== "undefined") {
      window.dispatchEvent(new Event(ADMIN_SESSION_EXPIRED_EVENT));
      throw new AdminApiError("Session expired", 401);
    }

    let body: AdminApiResponse<{ csrfToken: string }>;
    try {
      body = (await response.json()) as AdminApiResponse<{ csrfToken: string }>;
    } catch {
      throw new AdminApiError(
        `Admin API returned an invalid response (${response.status})`,
        response.status,
      );
    }

    if (!response.ok || !body.success || !body.data?.csrfToken) {
      throw new AdminApiError(
        body.message ?? `Admin API request failed (${response.status})`,
        response.status,
      );
    }

    const token = body.data.csrfToken;
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent(ADMIN_CSRF_UPDATED_EVENT, {
          detail: { csrfToken: token },
        }),
      );
    }
    return token;
  })().finally(() => {
    pendingCsrfRefresh = null;
  });

  return pendingCsrfRefresh;
}

export async function adminRequest<T>(
  path: string,
  options: AdminRequestOptions = {},
): Promise<T> {
  return executeAdminRequest<T>(path, options, false);
}

async function executeAdminRequest<T>(
  path: string,
  options: AdminRequestOptions,
  isCsrfRetry: boolean,
): Promise<T> {
  const safePath = path.replace(/^\/+/, "");
  const queryIndex = safePath.indexOf("?");
  const requestPath =
    queryIndex === -1 ? safePath : safePath.slice(0, queryIndex);
  const [namespace, route] = requestPath.split("/");

  if (
    !["admin", "auth"].includes(namespace ?? "") ||
    !route ||
    requestPath.split("/").some(
      (segment) =>
        segment === "." ||
        segment === ".." ||
        !/^[A-Za-z0-9._-]+$/.test(segment),
    )
  ) {
    throw new Error("Invalid admin API path");
  }

  const method = (options.method ?? "GET").toUpperCase();
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  const formDataBody =
    typeof FormData !== "undefined" && options.body instanceof FormData
      ? options.body
      : null;

  if (options.body !== undefined && !formDataBody) {
    headers.set("Content-Type", "application/json");
  }

  const requiresCsrf =
    !["GET", "HEAD", "OPTIONS"].includes(method) &&
    safePath !== "auth/login" &&
    safePath !== "auth/csrf";

  if (requiresCsrf) {
    const token = options.csrfToken ?? (await refreshAdminCsrfToken());
    headers.set("X-CSRF-Token", token);
  }

  const response = await fetch(`/api/admin/${safePath}`, {
    ...options,
    method,
    headers,
    body:
      formDataBody ??
      (options.body === undefined ? undefined : JSON.stringify(options.body)),
    credentials: "same-origin",
    cache: "no-store",
  });

  if (response.status === 401 && typeof window !== "undefined") {
    window.dispatchEvent(new Event(ADMIN_SESSION_EXPIRED_EVENT));
  }

  if (response.status === 204) {
    if (!response.ok) {
      throw new AdminApiError(
        `Admin API request failed (${response.status})`,
        response.status,
      );
    }
    return undefined as T;
  }

  let body: AdminApiResponse<T>;
  try {
    body = (await response.json()) as AdminApiResponse<T>;
  } catch {
    throw new AdminApiError(
      `Admin API returned an invalid response (${response.status})`,
      response.status,
    );
  }

  // If another tab rotated the CSRF token, refresh once, sync all tabs, and retry.
  if (
    requiresCsrf &&
    !isCsrfRetry &&
    isCsrfError(response.status, body.message)
  ) {
    const freshToken = await refreshAdminCsrfToken();
    return executeAdminRequest<T>(
      path,
      { ...options, csrfToken: freshToken },
      true,
    );
  }

  if (!response.ok || !body.success) {
    throw new AdminApiError(
      body.message ?? `Admin API request failed (${response.status})`,
      response.status,
    );
  }

  return body.data as T;
}
