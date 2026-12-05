"use client";

import { Toaster } from "sonner";
import {
  HiCheckCircle,
  HiExclamationCircle,
  HiInformationCircle,
  HiExclamation,
} from "react-icons/hi";

/**
 * Store toasts in the "Noir & Or" brand: ink card, ivory text, gold accent.
 * Same library (sonner) as the admin, but styled separately.
 */
export default function StoreToaster({ rtl }: { rtl: boolean }) {
  return (
    <Toaster
      dir={rtl ? "rtl" : "ltr"}
      position={rtl ? "top-left" : "top-right"}
      duration={3500}
      gap={10}
      // Below the fixed navbar, so a toast never covers the cart button.
      offset={{ top: 96, right: 20, left: 20 }}
      mobileOffset={{ top: 88, right: 12, left: 12 }}
      closeButton
      icons={{
        success: <HiCheckCircle className="text-gold size-5" />,
        error: <HiExclamationCircle className="size-5 text-red-400" />,
        info: <HiInformationCircle className="text-gold-soft size-5" />,
        warning: <HiExclamation className="size-5 text-amber-300" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "group bg-ink text-ivory border-gold/25 relative flex w-[var(--width)] items-start gap-3 rounded-2xl border border-s-4 px-4 py-3.5 font-sans shadow-[0_18px_50px_-12px_rgba(16,13,10,0.55)]",
          success: "border-s-gold",
          error: "border-s-red-400",
          info: "border-s-gold-soft",
          warning: "border-s-amber-300",
          icon: "mt-0.5 shrink-0",
          content: "flex-1 space-y-0.5",
          title: "text-sm font-semibold leading-snug",
          description: "text-ivory/65 text-xs leading-relaxed",
          closeButton:
            "!bg-ink-soft !text-ivory/70 hover:!text-ivory !border-gold/30 !start-auto !-end-2 !-top-2 !left-auto",
          actionButton:
            "bg-gold text-ink rounded-full px-3 py-1 text-xs font-bold tracking-wide",
        },
      }}
    />
  );
}
