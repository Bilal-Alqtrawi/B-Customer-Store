"use client";

import { useEffect } from "react";
import ErrorState from "@/storefront/ui/Error";

export default function StoreError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <ErrorState onRetry={reset} />
    </div>
  );
}
