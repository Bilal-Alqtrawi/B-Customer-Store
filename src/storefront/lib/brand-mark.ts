/**
 * Geometry of the B-Customer brand mark (viewBox 0 0 120 156).
 * A perfume-drop silhouette built from diagonal stripes, with a Kufic "B" cut through it.
 * The diamond under the drop turns the bottom stroke of the B into an Arabic "ب".
 * Keep `src/app/(store)/[locale]/icon.svg` and `public/logo.svg` in sync if this changes.
 */
export const BRAND_VIEWBOX = "0 0 120 156";

/** Drop silhouette: tip at the top, round belly at the bottom. */
export const DROP_PATH =
  "M60 6 C72 30 104 52 104 94 A44 44 0 0 1 16 94 C16 52 48 30 60 6 Z";

/** Kufic B: stem plus two squared bowls, drawn as one stroke. */
export const B_PATH =
  "M46 118 V52 H65 Q75 52 75 62 V74 Q75 84 65 84 H46 M46 84 H68 Q80 84 80 96 V106 Q80 118 68 118 H38";

/** Diamond dot under the drop ("ب"). */
export const DOT_PATH = "M60 140 L66 147 L60 154 L54 147 Z";

/** Diagonal stripes, clipped to the drop. */
export const STRIPES: string[] = Array.from({ length: 19 }, (_, i) => {
  const x1 = -50 + i * 11.5;
  return `M${x1} 150 L${x1 + 120} 0`;
});

export const GOLD_STOPS = [
  { offset: "0%", color: "#8f6526" },
  { offset: "35%", color: "#e9cf8f" },
  { offset: "60%", color: "#b8893d" },
  { offset: "100%", color: "#f2dfaa" },
] as const;
