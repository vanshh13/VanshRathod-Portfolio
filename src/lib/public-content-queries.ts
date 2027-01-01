"use client";

import {
  useMutation,
  useQueryClient,
  type UseMutationOptions,
} from "@tanstack/react-query";
import type {
  ApiErrorBody,
  ApiSuccessBody,
} from "@/lib/api-client";

export const publicContentQueryKeys = {
  all: ["public-content"] as const,
  career: () => [...publicContentQueryKeys.all, "career"] as const,
  skills: () => [...publicContentQueryKeys.all, "skills"] as const,
  characterStats: () => [...publicContentQueryKeys.all, "character-stats"] as const,
};

export async function fetchPublicContent<T>(path: string): Promise<T> {
  const response = await fetch(path, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  const body = (await response.json()) as
    | ApiSuccessBody<T>
    | ApiErrorBody;

  if (!response.ok || !body.success) {
    throw new Error(
      "message" in body ? body.message : `API request failed (${response.status})`,
    );
  }

  return body.data;
}

export function usePublicContentMutation<TData, TVariables>(
  options: Omit<
    UseMutationOptions<TData, Error, TVariables>,
    "onSuccess"
  > & {
    onSuccess?: UseMutationOptions<TData, Error, TVariables>["onSuccess"];
  },
) {
  const queryClient = useQueryClient();
  const { onSuccess, ...mutationOptions } = options;

  return useMutation({
    ...mutationOptions,
    onSuccess: async (data, variables, onMutateResult, context) => {
      await queryClient.invalidateQueries({
        queryKey: publicContentQueryKeys.all,
      });
      await onSuccess?.(data, variables, onMutateResult, context);
    },
  });
}
