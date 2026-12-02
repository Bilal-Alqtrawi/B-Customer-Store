"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground px-4">
      <div className="max-w-md rounded-3xl border border-border bg-card p-8 text-center shadow-lg shadow-black/5">
        <h1 className="text-3xl font-bold">Something went wrong</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          An unexpected error occurred while loading the page.
        </p>
        <Button className="mt-6" onClick={() => reset()}>
          Try again
        </Button>
      </div>
    </div>
  );
}
