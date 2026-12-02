/**
 * Central design tokens. Keep `src/styles/index.css` `@theme` values aligned with this file.
 */
export const colors = {
  primary: "#dc9a22",
  action: "#fe9a00",
  accent: "#f472b6",
  highlight: "#8b5cf6",
  canvas: "#f6f6f6",
  body: "#f5f5f5",
  surface: "#f9fafb",
  line: "#e5e7eb",
  lineSoft: "#d1d5db",
  foreground: "#384458",
  muted: "#9197a2",
  success: "#10b981",
  warning: "#f59e0b",
  error: "#ef4444",
  footerField: "#4a5568",
  swiperHover: "#f3f4f6",
  night: "#0f172a",
  divider: "#cccccc",
  white: "#ffffff",
  black: "#000000",
  sky: "#22d3ee",
} as const;

/** Spacing scale (rem); mirrors common Tailwind steps plus semantic aliases. */
export const spacing = {
  px: "1px",
  0: "0",
  0.5: "0.125rem",
  1: "0.25rem",
  1.5: "0.375rem",
  2: "0.5rem",
  2.5: "0.625rem",
  3: "0.75rem",
  3.5: "0.875rem",
  4: "1rem",
  5: "1.25rem",
  6: "1.5rem",
  7: "1.75rem",
  8: "2rem",
  9: "2.25rem",
  10: "2.5rem",
  11: "2.75rem",
  12: "3rem",
  14: "3.5rem",
  16: "4rem",
  20: "5rem",
  24: "6rem",
  28: "7rem",
  32: "8rem",
  sectionY: "6rem",
  sectionYLG: "8rem",
} as const;

export const typography = {
  fontFamily: {
    sans: '"Inter", ui-sans-serif, system-ui, sans-serif',
  },
  fontSize: {
    xs: ["0.75rem", { lineHeight: "1rem" }] as const,
    sm: ["0.875rem", { lineHeight: "1.25rem" }] as const,
    base: ["1rem", { lineHeight: "1.5rem" }] as const,
    md: ["1.0625rem", { lineHeight: "1.625rem" }] as const,
    lead: ["1.125rem", { lineHeight: "1.75rem" }] as const,
    lg: ["1.125rem", { lineHeight: "1.75rem" }] as const,
    xl: ["1.25rem", { lineHeight: "1.75rem" }] as const,
    "2xl": ["1.5rem", { lineHeight: "2rem" }] as const,
    "3xl": ["1.875rem", { lineHeight: "2.25rem" }] as const,
    "4xl": ["2.25rem", { lineHeight: "2.5rem" }] as const,
    "5xl": ["3rem", { lineHeight: "1" }] as const,
    "6xl": ["3.75rem", { lineHeight: "1" }] as const,
  },
  fontWeight: {
    normal: "400",
    medium: "500",
    semibold: "600",
    bold: "700",
    extrabold: "800",
  },
} as const;

export const theme = {
  colors,
  spacing,
  typography,
} as const;

export type Theme = typeof theme;
export type ThemeColor = keyof typeof colors;

export default theme;
