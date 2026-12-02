import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Page title block shared by every dashboard page: gold eyebrow, serif title, description, actions. */
export function PageHeader({
  title,
  description,
  eyebrow = "B·Customer",
  children,
  className,
}: {
  title: string;
  description?: string;
  /** Small label above the title. */
  eyebrow?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "animate-fade-up flex flex-col gap-5 border-b border-border/60 pb-7 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0 space-y-3">
        <p className="admin-eyebrow">{eyebrow}</p>
        <h1 className="text-foreground text-4xl font-medium leading-none md:text-5xl">{title}</h1>
        {description ? (
          <p className="text-muted-foreground max-w-2xl text-sm leading-relaxed md:text-base">
            {description}
          </p>
        ) : null}
      </div>
      {children ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>
      ) : null}
    </div>
  );
}
