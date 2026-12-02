import Image from "next/image";
import { useTranslation } from "react-i18next";
import { Link } from "@/storefront/lib/router";
import Button from "../../ui/Button";
import { TruckIcon } from "@heroicons/react/24/outline";
import { formatPrice } from "@/storefront/lib/utils";
import {
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_COST,
  TAX_RATE,
} from "@/storefront/lib/constants";

const PaymentIcons = () => (
  <div className="flex items-center justify-center gap-2">
    <Image
      src="https://img.icons8.com/color/48/visa.png"
      width={24}
      height={24}
      unoptimized
      alt="Visa"
      className="h-6"
    />
    <Image
      src="https://img.icons8.com/color/48/mastercard.png"
      width={24}
      height={24}
      unoptimized
      alt="Mastercard"
      className="h-6"
    />
    <Image
      src="https://img.icons8.com/color/48/paypal.png"
      width={24}
      height={24}
      unoptimized
      alt="PayPal"
      className="h-6"
    />
  </div>
);

/** Cart totals: same rules as checkout (`lib/constants.ts`, `place_guest_order`). */
function OrderSummary({ subtotal }) {
  const { t, i18n } = useTranslation();

  const shippingCost = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_COST;
  const tax = subtotal * TAX_RATE;
  const total = subtotal + tax + shippingCost;
  const toFreeShipping = FREE_SHIPPING_THRESHOLD - subtotal;

  const getDeliveryDate = () => {
    const date = new Date();
    date.setDate(date.getDate() + 5);
    return date.toLocaleDateString(i18n.language === "ar" ? "ar" : "en-US", {
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div className="bg-popover ring-line rounded-[1.75rem] p-6 ring-1 lg:sticky lg:top-28">
      <h2 className="mb-6 border-b pb-4 text-xl font-bold text-gray-800">
        {t("orderSummary.title")}
      </h2>

      {toFreeShipping > 0 && (
        <p className="bg-gold/10 text-primary mb-6 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold">
          <TruckIcon className="size-5 shrink-0" />
          {t("orderSummary.toFreeShipping", { amount: formatPrice(toFreeShipping) })}
        </p>
      )}

      <div className="space-y-4">
        <div className="flex justify-between text-gray-600">
          <span>{t("orderSummary.subtotal")}</span>
          <span className="font-medium text-gray-800">
            {formatPrice(subtotal)}
          </span>
        </div>

        <div className="flex justify-between text-gray-600">
          <span>{t("orderSummary.tax", { percent: TAX_RATE * 100 })}</span>
          <span className="font-medium text-gray-800">{formatPrice(tax)}</span>
        </div>

        <div className="flex justify-between text-gray-600">
          <span>{t("orderSummary.shipping")}</span>
          {shippingCost === 0 ? (
            <span className="flex items-center gap-1 font-medium text-green-600">
              <TruckIcon className="h-5 w-5" /> {t("orderSummary.free")}
            </span>
          ) : (
            <span className="font-medium text-gray-800">
              {formatPrice(shippingCost)}
            </span>
          )}
        </div>

        <div className="!my-6 border-t border-dashed"></div>

        <div className="flex justify-between text-lg font-bold text-gray-900">
          <span>{t("orderSummary.total")}</span>
          <span>{formatPrice(total)}</span>
        </div>
      </div>

      <Link to="/checkout" className="mt-6 block">
        <Button size="lg" className="hover:bg-primary w-full py-3.5">
          {t("orderSummary.proceedToCheckout")}
        </Button>
      </Link>

      <p className="mt-4 text-center text-sm text-gray-500">
        {t("orderSummary.estimatedDelivery")}{" "}
        <span className="font-semibold">{getDeliveryDate()}</span>
      </p>

      <div className="mt-6">
        <p className="mb-2 text-center text-xs font-medium text-gray-400 uppercase">
          {t("orderSummary.securePayments")}
        </p>
        <PaymentIcons />
      </div>
    </div>
  );
}

export default OrderSummary;
