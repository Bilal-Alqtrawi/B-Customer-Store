import { AnimatePresence, motion } from "motion/react";
import { ShieldCheckIcon } from "@heroicons/react/24/outline";
import { useTranslation } from "react-i18next";
import { formatPrice } from "@/storefront/lib/utils";

export type GatewayChallenge = { kind: "3ds" | "paypal"; resolve: (approved: boolean) => void } | null;

/**
 * Fake bank / PayPal sandbox window. In test mode it stands in for the 3-D Secure
 * challenge or the PayPal approval popup a real gateway would show.
 */
export default function MockGatewayDialog({
  challenge,
  amount,
  onClose,
}: {
  challenge: GatewayChallenge;
  amount: number;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const answer = (approved: boolean) => {
    challenge?.resolve(approved);
    onClose();
  };
  const isPaypal = challenge?.kind === "paypal";

  return (
    <AnimatePresence>
      {challenge && (
        <motion.div
          className="bg-ink/70 fixed inset-0 z-[150] flex items-center justify-center p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="mock-gateway-title"
        >
          <motion.div
            initial={{ y: 30, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            className="w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className={isPaypal ? "bg-[#003087] px-6 py-5 text-white" : "bg-ink text-ivory px-6 py-5"}>
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold tracking-wide">
                  {isPaypal ? "PayPal" : t("checkout.mock.bankName")}
                </span>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[0.65rem] font-semibold tracking-[0.2em] uppercase">
                  {t("checkout.mock.sandbox")}
                </span>
              </div>
            </div>
            <div className="space-y-4 px-6 py-6 text-center">
              <ShieldCheckIcon className="text-primary mx-auto size-10" strokeWidth={1.3} />
              <h2 id="mock-gateway-title" className="text-foreground text-2xl font-medium">
                {isPaypal ? t("checkout.mock.paypalTitle") : t("checkout.mock.threeDsTitle")}
              </h2>
              <p className="text-muted text-sm">
                {isPaypal ? t("checkout.mock.paypalText") : t("checkout.mock.threeDsText")}
              </p>
              <p className="text-foreground text-3xl font-bold">{formatPrice(amount)}</p>
              <div className="grid gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => answer(true)}
                  className={
                    isPaypal
                      ? "rounded-full bg-[#ffc439] py-3 text-sm font-bold text-[#003087] transition hover:brightness-95"
                      : "bg-ink text-ivory hover:bg-primary rounded-full py-3 text-sm font-bold tracking-wide transition-colors"
                  }
                >
                  {isPaypal ? t("checkout.mock.approve") : t("checkout.mock.authenticate")}
                </button>
                <button
                  type="button"
                  onClick={() => answer(false)}
                  className="text-muted hover:text-foreground rounded-full py-2.5 text-sm font-semibold transition-colors"
                >
                  {isPaypal ? t("checkout.mock.cancel") : t("checkout.mock.fail")}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
