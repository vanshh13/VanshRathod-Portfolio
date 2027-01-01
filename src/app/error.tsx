"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("An error occurred while rendering the portfolio route", error);
  }, [error]);

  return (
    <main className="grid min-h-[70vh] place-items-center px-6 pt-24">
      <div className="max-w-lg text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">
          Something went wrong
        </p>
        <h1 className="mt-4 font-heading text-3xl font-semibold tracking-tight">
          This page could not be loaded
        </h1>
        <p className="mt-3 text-muted-foreground">
          Please try again. Your portfolio content has not been changed.
        </p>
        <Button type="button" className="mt-7" onClick={() => reset()}>
          Try again
        </Button>
      </div>
    </main>
  );
}
