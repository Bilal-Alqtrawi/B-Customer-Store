import { useState } from "react";
import { BeakerIcon, ChevronDownIcon } from "@heroicons/react/24/outline";
import { useTranslation } from "react-i18next";
import { cn } from "@/storefront/lib/cn";
import { TEST_CARDS, type TestCard } from "@/storefront/lib/mock-gateway";

/** Test-mode banner with click-to-fill test cards (shown only while mock payments are on). */
export default function TestModePanel({ onPick }: { onPick: (card: TestCard) => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(true);

  return (
    <div className="border-gold/40 bg-warning/40 rounded-2xl border border-dashed">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-5 py-4 text-start"
      >
        <span className="bg-ink text-gold flex size-9 shrink-0 items-center justify-center rounded-full">
          <BeakerIcon className="size-4.5" />
        </span>
        <span className="flex-1">
          <span className="text-foreground block text-sm font-bold tracking-[0.15em] uppercase">
            {t("checkout.mock.title")}
          </span>
          <span className="text-muted block text-xs">{t("checkout.mock.subtitle")}</span>
        </span>
        <ChevronDownIcon className={cn("text-muted size-4 transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <ul className="grid gap-1.5 px-3 pb-4 sm:grid-cols-2">
          {TEST_CARDS.map((card) => (
            <li key={card.number}>
              <button
                type="button"
                onClick={() => onPick(card)}
                className="group hover:border-gold hover:bg-background flex w-full items-center justify-between gap-3 rounded-xl border border-transparent px-3 py-2 text-start transition-colors"
              >
                <span className="font-mono text-xs tracking-wider" dir="ltr">
                  {card.number}
                </span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[0.65rem] font-semibold whitespace-nowrap",
                    card.outcome === "success"
                      ? "bg-green-100 text-green-800"
                      : card.outcome === "requires_3ds"
                        ? "bg-highlight text-primary"
                        : "bg-red-100 text-red-800",
                  )}
                >
                  {t(`checkout.mock.outcomes.${card.outcome}`)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && <p className="text-muted px-5 pb-4 text-xs">{t("checkout.mock.hint")}</p>}
    </div>
  );
}
