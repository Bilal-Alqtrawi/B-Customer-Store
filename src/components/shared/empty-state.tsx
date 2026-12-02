import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function EmptyState({
  icon: Icon,
  title,
  description,
  className,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "glass-panel flex flex-col items-center justify-center gap-4 rounded-2xl px-6 py-16 text-center",
        className
      )}
    >
      <div className="bg-muted/70 flex size-16 items-center justify-center rounded-2xl shadow-inner ring-1 ring-border/40">
        <Icon className="text-muted-foreground size-8" aria-hidden />
      </div>
      <div className="max-w-md space-y-2">
        <p className="text-foreground text-lg font-semibold">{title}</p>
        <p className="text-muted-foreground text-sm leading-relaxed">
          {description}
        </p>
      </div>
      {children}
    </div>
  );
}
