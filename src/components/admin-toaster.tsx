"use client";

import { useTheme } from "next-themes";
import { useParams } from "next/navigation";
import { Toaster } from "sonner";
import { AlertCircle, CheckCircle2, Info, TriangleAlert } from "lucide-react";

/** Admin toasts: card surface + colored start border, follows the admin theme and RTL. */
export function AdminToaster() {
  const { resolvedTheme } = useTheme();
  const params = useParams() as { locale?: string } | null;
  const rtl = params?.locale === "ar";

  return (
    <Toaster
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      dir={rtl ? "rtl" : "ltr"}
      position={rtl ? "top-left" : "top-right"}
      duration={4000}
      closeButton
      icons={{
        success: <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />,
        error: <AlertCircle className="h-5 w-5 text-destructive" />,
        info: <Info className="h-5 w-5 text-gold" />,
        warning: <TriangleAlert className="h-5 w-5 text-amber-500" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "group relative flex w-[var(--width)] items-start gap-3 rounded-xl border border-s-4 border-border/70 bg-card/95 px-4 py-3.5 text-card-foreground shadow-lg backdrop-blur-md",
          success: "border-s-emerald-500",
          error: "border-s-destructive",
          info: "border-s-gold",
          warning: "border-s-amber-500",
          icon: "mt-0.5 shrink-0",
          content: "flex-1 space-y-0.5",
          title: "text-sm font-semibold leading-snug",
          description: "text-xs leading-relaxed text-muted-foreground",
          actionButton: "rounded-md bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground",
          cancelButton: "rounded-md bg-muted px-3 py-1 text-xs font-medium",
        },
      }}
    />
  );
}
