"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { FormStatus } from "@/components/form-fields";
import { useAdminAuth } from "@/components/admin/admin-auth-provider";
import { adminRequest } from "@/lib/admin-api";

interface TagOption {
  id: string;
  name: string;
}

interface CreativeTag {
  id: string;
  name?: string;
}

export function CreativeWorkTagsManager({
  creativeWorkId,
  initialTags,
}: {
  creativeWorkId: string;
  initialTags: CreativeTag[];
}) {
  const { csrfToken } = useAdminAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [tagIds, setTagIds] = useState(initialTags.map((tag) => tag.id));

  const tagsQuery = useQuery({
    queryKey: ["admin-content", "tags"],
    queryFn: () => adminRequest<{ tags: TagOption[] }>("admin/tags"),
    enabled: open,
  });
  const mutation = useMutation({
    mutationFn: () =>
      adminRequest<void>(`admin/creative-works/${creativeWorkId}/tags`, {
        method: "PUT",
        body: { tagIds },
        csrfToken,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-content"] });
    },
  });

  return (
    <div className="mt-4 border-t border-border/70 pt-4">
      <Button
        type="button"
        size="sm"
        variant="outline"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? "Hide tag assignments" : "Manage tag assignments"}
      </Button>
      {open ? (
        <div className="mt-4 space-y-3">
          {tagsQuery.isLoading ? (
            <p role="status" className="text-sm text-muted-foreground">Loading tags…</p>
          ) : null}
          {tagsQuery.error ? (
            <FormStatus
              message={tagsQuery.error.message}
              variant="error"
            />
          ) : null}
          {tagsQuery.data ? (
            <>
              <label className="grid gap-2 text-sm font-medium">
                Tags
                <select
                  multiple
                  value={tagIds}
                  onChange={(event) =>
                    setTagIds(
                      Array.from(
                        event.currentTarget.selectedOptions,
                        (option) => option.value,
                      ),
                    )
                  }
                  className="min-h-32 rounded-xl border border-input bg-background p-3"
                >
                  {tagsQuery.data.tags.map((tag) => (
                    <option key={tag.id} value={tag.id}>{tag.name}</option>
                  ))}
                </select>
                <span className="font-normal text-muted-foreground">
                  Use Ctrl or Command to select multiple tags.
                </span>
              </label>
              {mutation.error ? (
                <FormStatus message={mutation.error.message} variant="error" />
              ) : null}
              {mutation.isSuccess ? (
                <FormStatus message="Tag assignments saved." />
              ) : null}
              <Button
                type="button"
                size="sm"
                disabled={!csrfToken || mutation.isPending}
                onClick={() => mutation.mutate()}
              >
                {mutation.isPending ? "Saving…" : "Save tags"}
              </Button>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
