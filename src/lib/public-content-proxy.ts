import { NextResponse } from "next/server";
import {
  ApiRequestError,
  getApi,
  publicContentRequestOptions,
} from "@/lib/api-client";
import { env } from "@/lib/env";

export async function getPublicContent<T>(path: string) {
  try {
    const data = await getApi<T>(path, publicContentRequestOptions);
    return NextResponse.json(
      { success: true, data },
      {
        headers: {
          "Cache-Control":
            "public, max-age=0, s-maxage=60, stale-while-revalidate=120",
        },
      },
    );
  } catch (error) {
    if (error instanceof ApiRequestError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: error.status },
      );
    }

    throw error;
  }
}

export async function forwardPublicRequest(request: Request, path: string) {
  const method = request.method.toUpperCase();
  const body =
    method === "GET" || method === "HEAD"
      ? undefined
      : await request.arrayBuffer();
  const upstream = await fetch(`${env.API_BASE_URL}${path}`, {
    method,
    headers: {
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body,
    cache: "no-store",
  });

  return new NextResponse(upstream.status === 204 ? null : upstream.body, {
    status: upstream.status,
    headers: {
      "Content-Type":
        upstream.headers.get("content-type") ?? "application/json",
    },
  });
}
