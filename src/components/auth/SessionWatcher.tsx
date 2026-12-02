"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { isAuthRequiredError } from "@/lib/session-errors";

/**
 * Sends the admin to /login once when a query or mutation fails because the
 * session is missing or expired (instead of repeating 401 errors).
 */
export function SessionWatcher() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams() as { locale?: string } | null;
  const t = useTranslations("adminLogin");
  const redirecting = useRef(false);

  useEffect(() => {
    redirecting.current = false;
  }, [pathname]);

  useEffect(() => {
    const locale = params?.locale ?? "en";
    const handle = (error: unknown) => {
      if (!isAuthRequiredError(error) || redirecting.current) return;
      if (pathname?.startsWith(`/${locale}/login`)) return;
      redirecting.current = true;
      queryClient.cancelQueries();
      toast.error(t("sessionExpired"));
      router.replace(`/${locale}/login`);
      router.refresh();
    };

    const unsubQueries = queryClient.getQueryCache().subscribe((event) => {
      if (event.type === "updated" && event.action.type === "error") handle(event.action.error);
    });
    const unsubMutations = queryClient.getMutationCache().subscribe((event) => {
      if (event.type === "updated" && event.action.type === "error") handle(event.action.error);
    });
    return () => {
      unsubQueries();
      unsubMutations();
    };
  }, [queryClient, router, pathname, params?.locale, t]);

  return null;
}
