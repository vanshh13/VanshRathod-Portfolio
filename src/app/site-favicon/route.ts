import { NextResponse } from "next/server";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

function fallbackIcon(request: Request) {
  return NextResponse.redirect(new URL("/favicon.svg", request.url), {
    status: 307,
    headers: { "Cache-Control": "no-store" },
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function GET(request: Request) {
  let response: Response;
  try {
    response = await fetch(
      `${env.API_BASE_URL}/api/v1/public/site-settings/favicon`,
      {
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(3_000),
      },
    );
  } catch (error) {
    if (
      error instanceof TypeError ||
      (error instanceof DOMException && error.name === "TimeoutError")
    ) {
      console.error("Unable to load the public favicon setting.", error);
      return fallbackIcon(request);
    }
    throw error;
  }

  if (!response.ok) {
    console.error(
      `The public favicon endpoint returned status ${response.status}.`,
    );
    return fallbackIcon(request);
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      console.error("The public favicon endpoint returned invalid JSON.", error);
      return fallbackIcon(request);
    }
    throw error;
  }

  if (
    !isRecord(body) ||
    body.success !== true ||
    !isRecord(body.data) ||
    typeof body.data.faviconUrl !== "string"
  ) {
    if (
      isRecord(body) &&
      body.success === true &&
      isRecord(body.data) &&
      body.data.faviconUrl === null
    ) {
      return fallbackIcon(request);
    }
    console.error("The public favicon endpoint returned an invalid payload.");
    return fallbackIcon(request);
  }

  let faviconUrl: URL;
  try {
    faviconUrl = new URL(body.data.faviconUrl);
  } catch (error) {
    if (error instanceof TypeError) {
      console.error("The configured favicon URL is invalid.", error);
      return fallbackIcon(request);
    }
    throw error;
  }

  if (
    faviconUrl.protocol !== "https:" ||
    faviconUrl.hostname !== "res.cloudinary.com"
  ) {
    console.error("The configured favicon must be hosted on Cloudinary HTTPS.");
    return fallbackIcon(request);
  }

  return NextResponse.redirect(faviconUrl, {
    status: 307,
    headers: { "Cache-Control": "no-store" },
  });
}
