"use client";

import { useEffect } from "react";
import ErrorState from "@/storefront/ui/Error";

export default function ShopError({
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
    <div className="container mx-auto px-4 py-32">
      <ErrorState onRetry={reset} />
    </div>
  );
}
