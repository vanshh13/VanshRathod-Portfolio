import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";

const adminModules = new Set([
  "about",
  "analytics",
  "career",
  "clients",
  "contact",
  "creative-works",
  "media",
  "profile",
  "projects",
  "skills",
  "tags",
]);
const authRoutes = new Set(["csrf", "login", "logout", "me"]);
const allowedMethods = new Set(["DELETE", "GET", "PATCH", "POST", "PUT"]);

async function proxyAdminRequest(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;

  if (
    path.length < 2 ||
    path.some(
      (segment) =>
        segment === "." ||
        segment === ".." ||
        !/^[A-Za-z0-9._-]+$/.test(segment),
    ) ||
    !allowedMethods.has(request.method)
  ) {
    return NextResponse.json({ success: false, message: "Invalid admin API path" }, {
      status: 404,
    });
  }

  const [namespace, moduleOrRoute] = path;
  const isAuthPath =
    namespace === "auth" &&
    path.length === 2 &&
    authRoutes.has(moduleOrRoute);
  const isAdminPath =
    namespace === "admin" && adminModules.has(moduleOrRoute);

  if (!isAuthPath && !isAdminPath) {
    return NextResponse.json({ success: false, message: "Admin API path not found" }, {
      status: 404,
    });
  }

  const apiNamespace = isAuthPath ? "auth" : "admin";
  const apiPath = path.slice(1).map(encodeURIComponent).join("/");
  const target = new URL(
    `/api/v1/${apiNamespace}/${apiPath}`,
    env.API_BASE_URL,
  );
  target.search = request.nextUrl.search;

  const headers = new Headers({ Accept: "application/json" });
  const cookie = request.headers.get("cookie");
  const csrfToken = request.headers.get("x-csrf-token");
  const contentType = request.headers.get("content-type");

  if (cookie) headers.set("Cookie", cookie);
  if (csrfToken) headers.set("X-CSRF-Token", csrfToken);
  if (contentType) headers.set("Content-Type", contentType);

  const upstream = await fetch(target, {
    method: request.method,
    headers,
    body:
      request.method === "GET" || request.method === "HEAD"
        ? undefined
        : await request.arrayBuffer(),
    cache: "no-store",
    redirect: "manual",
  });
  const responseHeaders = new Headers();
  const upstreamContentType = upstream.headers.get("content-type");
  const setCookie = upstream.headers.get("set-cookie");

  if (upstreamContentType) responseHeaders.set("Content-Type", upstreamContentType);
  if (setCookie) responseHeaders.set("Set-Cookie", setCookie);

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export const DELETE = proxyAdminRequest;
export const GET = proxyAdminRequest;
export const PATCH = proxyAdminRequest;
export const POST = proxyAdminRequest;
export const PUT = proxyAdminRequest;
