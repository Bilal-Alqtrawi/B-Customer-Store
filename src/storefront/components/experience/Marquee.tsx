import { cn } from "@/storefront/lib/cn";

/** Endless ticker. The list is rendered twice and the track slides by -50%. Pauses on hover. */
export default function Marquee({ items, className }: { items: string[]; className?: string }) {
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {items.map((item, i) => (
        <li key={i} className="flex items-center">
          <span className="px-8 whitespace-nowrap">{item}</span>
          <svg viewBox="0 0 10 10" className="text-gold size-2.5 shrink-0" aria-hidden="true">
            <path d="M5 0 L10 5 L5 10 L0 5 Z" fill="currentColor" />
          </svg>
        </li>
      ))}
    </ul>
  );

  return (
    <div className={cn("group flex overflow-hidden", className)}>
      <div className="marquee-track animate-marquee flex w-max group-hover:[animation-play-state:paused]">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
