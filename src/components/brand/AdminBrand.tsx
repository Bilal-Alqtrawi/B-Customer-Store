import { BrandMark } from "@/storefront/ui/Logo";
import { cn } from "@/lib/utils";

/**
 * Admin brand lockup. Reuses the store's SVG mark (pure SVG, no store CSS needed);
 * the wordmark uses admin Tailwind classes because admin CSS does not scan `storefront/`.
 */
export function AdminBrand({
  subtitle,
  className,
  wordmarkClassName,
  compact = false,
}: {
  subtitle?: string;
  className?: string;
  wordmarkClassName?: string;
  /** Hide the wordmark (collapsed sidebar). */
  compact?: boolean;
}) {
  return (
    <span className={cn("flex items-center gap-3", className)} dir="ltr">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ink ring-1 ring-gold/30">
        <BrandMark className="w-5" />
      </span>
      {!compact && (
        <span className={cn("grid min-w-0 leading-none", wordmarkClassName)}>
          <span className="truncate font-latin text-lg font-semibold uppercase tracking-[0.16em]">
            B<span className="mx-0.5 text-gold">·</span>Customer
          </span>
          {subtitle && (
            <span className="mt-1 truncate text-[10px] font-semibold uppercase tracking-[0.3em] text-gold/80">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
