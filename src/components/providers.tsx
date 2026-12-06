"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { AdminToaster } from "@/components/admin-toaster";

import { ThemeProvider } from "@/components/theme-provider";
import { ErrorBoundary } from "@/components/error-boundary";
import { isAuthRequiredError } from "@/lib/session-errors";

export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          // A missing/expired session will not fix itself: don't retry (SessionWatcher redirects).
          queries: {
            retry: (count, error) => !isAuthRequiredError(error) && count < 2,
            // Going back to a page shows its cached data at once instead of refetching
            // everything on every visit (default 0). Mutations still invalidate what they change,
            // and new orders arrive through the realtime listener.
            staleTime: 30_000,
          },
        },
      }),
  );

  return (
    <ErrorBoundary>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <QueryClientProvider client={queryClient}>
          {children}
          <AdminToaster />
        </QueryClientProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
