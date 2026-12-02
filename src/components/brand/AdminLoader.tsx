import { BrandMark } from "@/storefront/ui/Logo";
import { cn } from "@/lib/utils";

/** Full-page admin loading state (server component): drawing mark + sweeping gold line. */
export function AdminLoader({ label, className }: { label: string; className?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn("flex min-h-screen flex-col items-center justify-center gap-6 bg-background", className)}
    >
      <span className="flex size-20 items-center justify-center rounded-2xl bg-ink ring-1 ring-gold/30 shadow-xl">
        <BrandMark animated className="w-9" />
      </span>
      <span className="relative h-px w-36 overflow-hidden bg-border">
        <span className="admin-loader-line absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-gold to-transparent" />
      </span>
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.32em] text-muted-foreground">{label}</p>
    </div>
  );
}
