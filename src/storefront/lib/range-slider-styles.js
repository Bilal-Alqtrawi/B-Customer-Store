import { colors } from "@/storefront/design-system/theme";

const handleFull = {
  borderColor: colors.primary,
  backgroundColor: "white",
  borderWidth: 2,
};

/**
 * rc-slider `range` props: consistent brand track/handles/rail.
 * @param {{ rail?: boolean }} [opts] — set `rail: false` if you omit railStyle on purpose
 */
export function getRangeSliderStyles(opts = {}) {
  const { rail = true } = opts;
  return {
    trackStyle: [{ backgroundColor: colors.primary }],
    handleStyle: [handleFull, handleFull],
    ...(rail ? { railStyle: { backgroundColor: colors.line } } : {}),
  };
}
