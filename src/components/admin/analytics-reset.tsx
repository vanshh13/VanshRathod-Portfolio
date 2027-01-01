"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { FormStatus, TextInput } from "@/components/form-fields";
import { useAdminAuth } from "@/components/admin/admin-auth-provider";
import { AdminApiError, adminRequest } from "@/lib/admin-api";

const confirmationPhrase = "RESET ANALYTICS";

export function AnalyticsReset() {
  const { csrfToken } = useAdminAuth();
  const queryClient = useQueryClient();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  const mutation = useMutation({
    mutationFn: () =>
      adminRequest<unknown>("admin/analytics/reset", {
        method: "POST",
        body: { confirmation },
        csrfToken,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-content"] });
      setNotice("Analytics data was reset. Localhost visits are not recorded.");
      setConfirmation("");
      setIsOpen(false);
    },
  });

  function submitReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!csrfToken || confirmation !== confirmationPhrase) return;
    setNotice(null);
    mutation.mutate();
  }

  function closeDialog() {
    if (mutation.isPending) return;
    setConfirmation("");
    setIsOpen(false);
  }

  const mutationError =
    mutation.error instanceof AdminApiError || mutation.error instanceof Error
      ? mutation.error.message
      : null;

  return (
    <>
      <section className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/5 p-5 sm:p-6">
        <h2 className="font-semibold">Reset analytics data</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          Permanently clears all recorded visitors, sessions, page views, and
          events, including production traffic. Localhost visits are excluded
          from analytics going forward.
        </p>
        {notice ? (
          <div className="mt-4">
            <FormStatus message={notice} />
          </div>
        ) : null}
        <Button
          type="button"
          variant="destructive"
          className="mt-4"
          disabled={!csrfToken || mutation.isPending}
          onClick={() => setIsOpen(true)}
        >
          Reset all analytics
        </Button>
      </section>

      <dialog
        ref={dialogRef}
        aria-labelledby="analytics-reset-title"
        aria-describedby="analytics-reset-description"
        onClose={() => {
          if (!mutation.isPending) {
            setConfirmation("");
            setIsOpen(false);
          }
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDialog();
        }}
        className="fixed inset-0 m-auto w-[min(94vw,32rem)] rounded-2xl border border-border bg-background p-6 text-foreground shadow-2xl backdrop:bg-black/70"
      >
        <form onSubmit={submitReset} className="space-y-5">
          <div>
            <h2 id="analytics-reset-title" className="text-xl font-semibold">
              Confirm analytics reset
            </h2>
            <p
              id="analytics-reset-description"
              className="mt-2 text-sm leading-6 text-muted-foreground"
            >
              This permanently deletes all analytics data and cannot be undone.
              Type <strong>{confirmationPhrase}</strong> to continue.
            </p>
          </div>
          <TextInput
            label={`Type ${confirmationPhrase}`}
            name="analyticsResetConfirmation"
            autoComplete="off"
            spellCheck={false}
            value={confirmation}
            onChange={(event) => setConfirmation(event.currentTarget.value)}
          />
          {mutationError ? (
            <FormStatus message={mutationError} variant="error" />
          ) : null}
          <div className="flex flex-wrap gap-3">
            <Button
              type="submit"
              variant="destructive"
              disabled={
                !csrfToken ||
                mutation.isPending ||
                confirmation !== confirmationPhrase
              }
            >
              {mutation.isPending ? "Resetting…" : "Permanently reset"}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={mutation.isPending}
              onClick={closeDialog}
            >
              Cancel
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
