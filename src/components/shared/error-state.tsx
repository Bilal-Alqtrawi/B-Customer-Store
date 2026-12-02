import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ErrorState({
  title = "Something went wrong",
  message = "We couldn’t load this data. Check your connection and try again.",
  onRetry,
  className,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "border-destructive/25 bg-destructive/5 flex flex-col items-center justify-center gap-4 rounded-2xl border px-6 py-14 text-center",
        className
      )}
      role="alert"
    >
      <div className="bg-destructive/15 flex size-14 items-center justify-center rounded-2xl">
        <AlertTriangle className="text-destructive size-7" aria-hidden />
      </div>
      <div className="max-w-md space-y-2">
        <p className="text-foreground text-lg font-semibold">{title}</p>
        <p className="text-muted-foreground text-sm leading-relaxed">{message}</p>
      </div>
      {onRetry ? (
        <Button type="button" variant="outline" className="rounded-xl" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}
