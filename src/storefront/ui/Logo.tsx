import { useId, type CSSProperties } from "react";
import { cn } from "@/storefront/lib/cn";
import {
  BRAND_VIEWBOX,
  B_PATH,
  DOT_PATH,
  DROP_PATH,
  GOLD_STOPS,
  STRIPES,
} from "@/storefront/lib/brand-mark";

type Tone = "gold" | "ink" | "ivory";

interface BrandMarkProps {
  className?: string;
  tone?: Tone;
  /** Draw the stripes and the letter in with CSS (see `.bm-draw` in store.css). */
  animated?: boolean;
  /** Delay before the draw starts, in seconds. */
  delay?: number;
}

/** The drop monogram on its own. Pure SVG + CSS, so it also works in server components. */
export function BrandMark({ className, tone = "gold", animated = false, delay = 0 }: BrandMarkProps) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const paint =
    tone === "gold" ? `url(#g-${id})` : tone === "ivory" ? "#fbf8f2" : "currentColor";

  return (
    <svg
      viewBox={BRAND_VIEWBOX}
      className={cn("h-auto", animated && "bm-draw", className)}
      style={animated ? ({ "--bm-delay": `${delay}s` } as CSSProperties) : undefined}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`g-${id}`} x1="0" y1="0" x2="1" y2="1">
          {GOLD_STOPS.map((s) => (
            <stop key={s.offset} offset={s.offset} stopColor={s.color} />
          ))}
        </linearGradient>
        <clipPath id={`c-${id}`}>
          <path d={DROP_PATH} />
        </clipPath>
        {/* A halo around the letter (and its counters) cuts the stripes so the B reads clearly. */}
        <mask id={`m-${id}`} maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="156">
          <rect width="120" height="156" fill="white" />
          <path d={B_PATH} fill="black" stroke="black" strokeWidth="17" strokeLinejoin="round" />
        </mask>
      </defs>

      <g clipPath={`url(#c-${id})`} mask={`url(#m-${id})`}>
        {STRIPES.map((d, i) => (
          <path
            key={d}
            d={d}
            pathLength={1}
            className="bm-stroke"
            style={{ "--i": i } as CSSProperties}
            stroke={paint}
            strokeWidth="5.5"
            strokeLinecap="round"
            fill="none"
          />
        ))}
      </g>

      <path
        d={B_PATH}
        pathLength={1}
        className="bm-stroke bm-letter"
        fill="none"
        stroke={paint}
        strokeWidth="7.5"
        strokeLinejoin="round"
        strokeLinecap="square"
      />
      <path d={DOT_PATH} className="bm-dot" fill={paint} />
    </svg>
  );
}

interface LogoProps {
  className?: string;
  /** "full" = mark + wordmark, "mark" = drop only. */
  variant?: "full" | "mark";
  /** Light text for dark backgrounds. */
  onDark?: boolean;
}

/** Brand lockup: drop mark + Latin serif wordmark (same in both languages). */
function Logo({ className, variant = "full", onDark = false }: LogoProps) {
  if (variant === "mark") return <BrandMark className={cn("w-9", className)} />;

  return (
    <span className={cn("inline-flex items-center gap-3", className)} dir="ltr">
      <BrandMark className="w-8 shrink-0 transition-transform duration-700 ease-luxe group-hover:-rotate-6 group-hover:scale-110" />
      <span
        className={cn(
          "font-latin text-[1.45rem] leading-none font-semibold tracking-[0.18em] uppercase",
          onDark ? "text-ivory" : "text-foreground",
        )}
      >
        B<span className="text-gold mx-0.5">·</span>Customer
      </span>
    </span>
  );
}

export default Logo;
