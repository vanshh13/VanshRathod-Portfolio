"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ProjectPageError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unable to render the project details page", error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[50vh] max-w-3xl flex-col items-start justify-center px-6 py-16 sm:px-10">
      <h1 className="font-heading text-3xl font-semibold">Project details unavailable</h1>
      <p className="mt-3 text-muted-foreground">
        The project could not be loaded right now. Please try again.
      </p>
      <Button type="button" className="mt-6" onClick={reset}>
        Retry
      </Button>
    </main>
  );
}
