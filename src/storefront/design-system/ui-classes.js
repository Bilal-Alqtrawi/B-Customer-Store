import { cn } from "@/storefront/lib/cn";

/** Auth forms sit on the light ivory side of the auth page (Phase 9). */
export const authCardClass = "w-full";

export const authCardClassLogin = authCardClass;

/** Shared auth text fields — use `cn(authInputBase, padding)` */
export const authInputBase =
  "w-full rounded-xl border border-line bg-background py-3 text-foreground placeholder:text-muted/60 outline-none transition focus:border-gold focus:ring-4 focus:ring-gold/20 disabled:cursor-not-allowed disabled:opacity-60";

export const authInputPaddingIconLeft = "ps-10 pe-4";
export const authInputPaddingPassword = "ps-10 pe-10";

export const authLabelClass =
  "mb-2 block text-[0.7rem] font-semibold tracking-[0.18em] text-muted uppercase";

export const authFieldErrorClass = "mt-1.5 flex items-center gap-1.5 text-sm text-red-600";

/** Added to an auth input when its field has an error. */
export const authInputErrorClass =
  "border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-500/15";

export const authSubmitClass =
  "w-full cursor-pointer rounded-full bg-ink py-3.5 text-sm font-bold tracking-[0.18em] text-ivory uppercase transition-colors duration-500 hover:bg-primary disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-ink";

export const authProviderButtonClass =
  "flex w-full cursor-pointer items-center justify-center gap-3 rounded-full border border-line bg-background px-4 py-3 text-sm font-semibold text-foreground transition hover:border-gold";

export const authDividerLabelClass =
  "relative bg-ivory px-3 text-xs tracking-[0.2em] text-muted uppercase";

/** Light inputs used by the profile form. */
export const checkoutInputClass = cn(
  "w-full rounded-xl border border-line bg-background px-4 py-2.5 text-foreground placeholder:text-muted/60 transition outline-none focus:border-gold focus:ring-4 focus:ring-gold/20",
);
