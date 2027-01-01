import { env } from "@/lib/env";

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

export interface ApiErrorBody {
  success: false;
  message: string;
}

export interface ApiSuccessBody<T> {
  success: true;
  data: T;
}

export const publicContentRequestOptions = {
  cache: "force-cache",
  next: { revalidate: 60 },
} satisfies RequestInit;

export async function getApi<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${env.API_BASE_URL}${path}`, {
    ...options,
    headers: {
      Accept: "application/json",
      ...options.headers,
    },
    signal: options.signal ?? AbortSignal.timeout(10_000),
    cache: options.cache ?? "no-store",
  });

  const body = (await response.json()) as ApiSuccessBody<T> | ApiErrorBody;

  if (!response.ok || !body.success) {
    throw new ApiRequestError(
      "message" in body ? body.message : `API request failed (${response.status})`,
      response.status,
    );
  }

  return body.data;
}
