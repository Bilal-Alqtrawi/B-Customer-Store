"use client";

import { motion, type HTMLMotionProps } from "motion/react";
import { cn } from "@/storefront/lib/cn";

export const EASE_LUXE = [0.22, 1, 0.36, 1] as const;

interface RevealProps extends HTMLMotionProps<"div"> {
  delay?: number;
  /** Start offset in px (y). */
  y?: number;
}

/** Fades and lifts its children in once when scrolled into view. */
export function Reveal({ delay = 0, y = 40, className, children, ...rest }: RevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.9, delay, ease: EASE_LUXE }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/** Text revealed from behind a mask, line by line (one line per string). */
export function MaskText({
  lines,
  className,
  lineClassName,
  delay = 0,
  as = "h2",
}: {
  lines: string[];
  className?: string;
  lineClassName?: string;
  delay?: number;
  as?: "h1" | "h2" | "p";
}) {
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-60px" }}
    >
      {lines.map((line, i) => (
        <span key={i} className="block overflow-hidden pb-[0.08em]">
          <motion.span
            className={cn("block", lineClassName)}
            variants={{ hidden: { y: "110%" }, visible: { y: "0%" } }}
            transition={{ duration: 1.05, delay: delay + i * 0.12, ease: EASE_LUXE }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

/** Eyebrow + serif title + optional lead, used by every home section. */
export function SectionHeading({
  eyebrow,
  title,
  lead,
  align = "center",
  onDark = false,
  className,
}: {
  eyebrow: string;
  title: string;
  lead?: string;
  align?: "center" | "start";
  onDark?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-5",
        align === "center" ? "items-center text-center" : "items-start text-start",
        className,
      )}
    >
      <Reveal y={16} className="flex items-center gap-3">
        <span className="bg-gold h-px w-10" />
        <span className="text-primary text-xs font-semibold tracking-[0.35em] uppercase">
          {eyebrow}
        </span>
        {align === "center" && <span className="bg-gold h-px w-10" />}
      </Reveal>
      <MaskText
        lines={[title]}
        className={cn(
          "font-display text-4xl leading-[1.05] font-medium sm:text-5xl lg:text-6xl",
          onDark ? "text-ivory" : "text-foreground",
        )}
      />
      {lead && (
        <Reveal delay={0.15} y={20}>
          <p
            className={cn(
              "max-w-2xl text-lg leading-relaxed",
              onDark ? "text-ivory/65" : "text-muted",
            )}
          >
            {lead}
          </p>
        </Reveal>
      )}
    </div>
  );
}
