import { colors } from "@/storefront/design-system/theme";

/** Animated backgrounds for full-page motion layers (auth, email confirm). */
export const authPageMotionBackgrounds = [
  `linear-gradient(120deg, ${colors.highlight}, ${colors.accent}, ${colors.warning})`,
  `linear-gradient(120deg, ${colors.warning}, ${colors.sky}, ${colors.highlight})`,
  `linear-gradient(120deg, ${colors.sky}, ${colors.highlight}, ${colors.accent})`,
];

/** Checkout hero wash (motion background cycle). */
export const checkoutMotionBackgrounds = [
  `linear-gradient(120deg, ${colors.action}, ${colors.accent}, ${colors.highlight})`,
  `linear-gradient(120deg, ${colors.primary}, ${colors.highlight}, ${colors.success})`,
  `linear-gradient(120deg, ${colors.warning}, ${colors.accent}, ${colors.highlight})`,
];
