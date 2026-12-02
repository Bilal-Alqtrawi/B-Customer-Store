import { BrandMark } from "@/storefront/ui/Logo";
import { cn } from "@/storefront/lib/cn";

/**
 * Branded loading screen for `loading.tsx` (server component, no JS needed):
 * the mark draws itself, then breathes, with a slim shimmering line under it.
 */
export default function PageLoader({ dark = false, className }: { dark?: boolean; className?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex min-h-[70vh] w-full flex-col items-center justify-center gap-8",
        dark ? "bg-ink grain relative min-h-screen" : "bg-background",
        className,
      )}
    >
      <BrandMark animated className="page-loader-mark w-14" />
      <span className="bg-line relative h-px w-40 overflow-hidden">
        <span className="page-loader-line from-transparent via-gold absolute inset-y-0 w-1/2 bg-linear-to-r to-transparent" />
      </span>
      <span className="sr-only">Loading</span>
    </div>
  );
}
