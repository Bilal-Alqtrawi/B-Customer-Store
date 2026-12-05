"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeftIcon,
  BanknotesIcon,
  BuildingLibraryIcon,
  ChatBubbleLeftRightIcon,
  CheckIcon,
  CreditCardIcon,
  LockClosedIcon,
  WalletIcon,
} from "@heroicons/react/24/outline";
import { Link } from "@/storefront/lib/router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { cn } from "@/storefront/lib/cn";
import { PAYMENT_METHODS } from "@/storefront/lib/constants";
import { formatPrice, calculateCartSummary, productName } from "@/storefront/lib/utils";
import { scrollToTop } from "@/storefront/components/experience/SmoothScroll";
import { cardBrand, formatCardNumber, formatExpiry, mockReference } from "@/storefront/lib/mock-gateway";
import { useCart } from "@/storefront/features/cart/useCart";
import { getSavedCustomerAction } from "@/server/actions/customer";
import { usePaymentSettings } from "@/storefront/hooks/usePaymentSettings";
import { placeOrder } from "@/storefront/services/orders.service";
import { authorizePayment, PaymentDeclinedError } from "@/storefront/services/payments.service";
import TestModePanel from "@/storefront/features/checkout/TestModePanel";
import MockGatewayDialog from "@/storefront/features/checkout/MockGatewayDialog";
import SpinnerFullPage from "@/storefront/ui/SpinnerFullPage";
import { BrandMark } from "@/storefront/ui/Logo";
import TransferReceipt, { TransferDetails } from "@/storefront/features/checkout/TransferReceipt";
import { useDeliveryZones, useStoreSettings } from "@/storefront/providers/StoreSettingsProvider";
import { variantLabel } from "@/storefront/lib/variants";
import { whatsappLink } from "@/lib/order-message";

const METHOD_ICONS = {
  credit_card: CreditCardIcon,
  paypal: WalletIcon,
  cash_on_delivery: BanknotesIcon,
  bank_transfer: BuildingLibraryIcon,
};

const fieldClass =
  "border-line bg-background text-foreground placeholder:text-muted/60 focus:border-gold focus:ring-gold/30 w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:ring-4";

const invalidClass = "border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-500/15";

function Field({ label, className, invalid, ...props }) {
  return (
    <label className={cn("grid gap-1.5", className)}>
      <span className={cn("text-[0.7rem] font-semibold tracking-[0.18em] uppercase", invalid ? "text-red-700" : "text-muted")}>
        {label}
      </span>
      <input className={cn(fieldClass, invalid && invalidClass)} aria-invalid={invalid || undefined} {...props} />
    </label>
  );
}

/** Server-side checkout failure; code is a checkout.errors.* key. */
class CheckoutError extends Error {
  constructor(code, fields = []) {
    super(code);
    this.code = code;
    this.fields = fields;
  }
}

function Card({ step, title, children }) {
  return (
    <section className="border-line bg-popover rounded-[1.75rem] border p-6 sm:p-8">
      <h2 className="mb-6 flex items-center gap-4 text-2xl font-medium">
        <span className="bg-ink text-gold flex size-9 items-center justify-center rounded-full font-sans text-sm font-bold">
          {step}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function Checkout() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const { cart, isLoading: cartLoading } = useCart();
  const { data: saved, isLoading: savedLoading } = useQuery({
    queryKey: ["customer"],
    queryFn: () => getSavedCustomerAction(),
    staleTime: Infinity,
  });
  const [rememberMe, setRememberMe] = useState(true);
  const [invalidFields, setInvalidFields] = useState([]);
  const { mockPaymentsEnabled, isLoading: settingsLoading } = usePaymentSettings();
  const [chosenMethod, setChosenMethod] = useState("credit_card");
  const [result, setResult] = useState(null);
  const [challenge, setChallenge] = useState(null);
  const [stage, setStage] = useState("");

  // Methods switched on in Store → Settings (card/PayPal only exist in test mode).
  const settings = useStoreSettings();
  const zones = useDeliveryZones();
  const enabled = PAYMENT_METHODS.filter((m) =>
    m.id === "cash_on_delivery"
      ? settings.payments.cod
      : m.id === "bank_transfer"
        ? settings.payments.transfer
        : mockPaymentsEnabled,
  );
  const methods = enabled.length ? enabled : PAYMENT_METHODS.filter((m) => m.id === "cash_on_delivery");
  const [zoneId, setZoneId] = useState(null);
  const zone = zones.length === 1 ? zones[0] : zones.find((z) => z.id === zoneId);
  const shippingPending = zones.length > 0 && !zone;
  const paymentMethod = methods.some((m) => m.id === chosenMethod) ? chosenMethod : methods[0].id;

  const [shippingData, setShippingData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    zipCode: "",
    country: "",
  });
  const [card, setCard] = useState({ cardNumber: "", expiryDate: "", cvv: "", cardholderName: "" });

  // Prefill once from the details remembered on this device (adjust state during render, not in an effect).
  const [prefilled, setPrefilled] = useState(false);
  if (saved && !prefilled) {
    setPrefilled(true);
    const a = saved.address;
    const c = saved.contact;
    setShippingData((cur) => ({
      ...cur,
      firstName: cur.firstName || a?.first_name || "",
      lastName: cur.lastName || a?.last_name || "",
      email: cur.email || c?.email || "",
      phone: cur.phone || c?.phone || "",
      address: cur.address || a?.address || "",
      city: cur.city || a?.city || "",
      zipCode: cur.zipCode || a?.zip_code || "",
      country: cur.country || a?.country || "",
    }));
  }

  const subtotal = useMemo(
    () =>
      cart?.cart_items?.reduce(
        (total, item) => total + (item?.unit_price || 0) * (item?.quantity || 1),
        0,
      ) || 0,
    [cart],
  );
  const summary = useMemo(() => calculateCartSummary(subtotal, zone?.fee), [subtotal, zone?.fee]);
  const lang = i18n.language === "ar" ? "ar" : "en";

  /** Opens the fake bank / PayPal window and waits for the answer. */
  const askGateway = (kind) => new Promise((resolve) => setChallenge({ kind, resolve }));

  const { mutateAsync, isPending: isSubmitting } = useMutation({
    mutationFn: async () => {
      if (!cart?.cart_items?.length) throw new CheckoutError("cartEmpty");
      if (shippingPending) throw new CheckoutError("zoneRequired", ["zoneId"]);

      // 1) Gateway first: a decline keeps the cart intact.
      if (paymentMethod === "paypal" && !(await askGateway("paypal"))) {
        throw new PaymentDeclinedError("paypal_cancelled");
      }
      setStage(t("checkout.mock.stageAuthorizing"));
      const paymentDetails = await authorizePayment({
        method: paymentMethod,
        cardData: paymentMethod === "credit_card" ? card : undefined,
        confirm3ds: () => askGateway("3ds"),
      });

      // 2) Server Action: re-prices the cart cookie from the DB, creates the order,
      //    captures the test payment and remembers the details (encrypted cookie).
      setStage(t("checkout.mock.stagePlacing"));
      const res = await placeOrder({
        ...shippingData,
        paymentMethod,
        paymentData: paymentDetails,
        paymentReference:
          paymentMethod === "credit_card" || paymentMethod === "paypal" ? mockReference() : undefined,
        zoneId: zone?.id ?? null,
        rememberMe,
        locale: i18n.language === "ar" ? "ar" : "en",
      });
      if (!res.ok) throw new CheckoutError(res.error, res.fields);
      const { order, payment } = res;
      return { order, payment, method: paymentMethod, email: shippingData.email };
    },
    onSuccess: (data) => {
      setResult(data);
      // The confirm button sits low on long forms: show the confirmation from the top.
      scrollToTop();
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["customer"] });
      toast.success(t("checkout.orderCreated"));
    },
    onError: (error) => {
      if (error instanceof PaymentDeclinedError) {
        toast.error(t("checkout.mock.errors." + error.code));
        return;
      }
      if (error instanceof CheckoutError) {
        setInvalidFields(error.fields);
        if (error.code === "outOfStock") queryClient.invalidateQueries({ queryKey: ["cart"] });
        toast.error(t("checkout.errors." + error.code));
        return;
      }
      toast.error(t("checkout.orderFailed"));
    },
    onSettled: () => setStage(""),
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await mutateAsync();
    } catch {
      /* shown by onError */
    }
  };

  if (cartLoading || savedLoading || settingsLoading) return <SpinnerFullPage />;

  if (result) {
    const { order, payment, method, email } = result;
    const paid = payment?.status === "paid";
    const waText = `${t("checkout.whatsapp.message", { number: order.order_number })} ${formatPrice(order.total_amount)}`;
    const waHref = whatsappLink(settings.contact.whatsapp, waText);
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center px-6 py-24 text-center">
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 16 }}
          className="bg-ink relative mb-8 flex size-24 items-center justify-center rounded-full"
        >
          {/* The B mark is the built-in brand: a merchant with its own name/logo gets a plain check. */}
          {settings.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={settings.logoUrl} alt="" className="size-12 object-contain" />
          ) : settings.name.en || settings.name.ar ? (
            <CheckIcon className="text-gold size-10" strokeWidth={2} />
          ) : (
            <BrandMark animated className="w-10" />
          )}
          <span className="bg-gold text-ink absolute -end-1 -bottom-1 flex size-9 items-center justify-center rounded-full">
            <CheckIcon className="size-5" strokeWidth={2.5} />
          </span>
        </motion.div>
        <h1 className="text-5xl font-medium">{t("checkout.successTitle")}</h1>
        <p className="text-muted mt-4 text-lg">
          {t("checkout.successMessage")}{" "}
          <span className="text-foreground font-mono font-semibold" dir="ltr">{order.order_number}</span>
        </p>

        <dl className="border-line bg-popover mt-10 grid w-full gap-px overflow-hidden rounded-2xl border text-start sm:grid-cols-3">
          <div className="p-5">
            <dt className="text-muted text-[0.7rem] font-semibold tracking-[0.18em] uppercase">{t("checkout.total")}</dt>
            <dd className="mt-1 text-xl font-bold">{formatPrice(order.total_amount)}</dd>
          </div>
          <div className="p-5">
            <dt className="text-muted text-[0.7rem] font-semibold tracking-[0.18em] uppercase">{t("checkout.payment")}</dt>
            <dd className={cn("mt-1 font-semibold", paid ? "text-green-700" : "text-primary")}>
              {paid ? t("checkout.mock.paid") : t("checkout.mock.pendingPayment")}
            </dd>
          </div>
          <div className="p-5">
            <dt className="text-muted text-[0.7rem] font-semibold tracking-[0.18em] uppercase">{t("checkout.mock.reference")}</dt>
            <dd className="mt-1 truncate font-mono text-sm" dir="ltr">
              {payment?.transaction_id ?? "—"}
            </dd>
          </div>
        </dl>
        {payment?.payment_data?.mode === "test" && (
          <p className="text-muted mt-4 text-xs">{t("checkout.mock.testNote")}</p>
        )}

        {method === "bank_transfer" && <TransferReceipt orderId={order.id} email={email} />}

        {waHref && (
          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-7 py-3.5 text-sm font-bold text-white transition-opacity hover:opacity-90"
          >
            <ChatBubbleLeftRightIcon className="size-5" />
            {t("checkout.whatsapp.confirm")}
          </a>
        )}

        <Link
          to="/orders"
          className="bg-ink text-ivory hover:bg-primary mt-10 rounded-full px-9 py-4 text-sm font-bold tracking-[0.18em] uppercase transition-colors duration-500"
        >
          {t("checkout.viewOrders")}
        </Link>
      </div>
    );
  }

  const brand = cardBrand(card.cardNumber);

  return (
    <div className="bg-canvas min-h-screen">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <Link
          to="/cart"
          className="text-muted hover:text-foreground mb-6 inline-flex items-center gap-2 text-sm font-semibold"
        >
          <ArrowLeftIcon className="size-4 rtl:rotate-180" />
          {t("checkout.backToCart")}
        </Link>
        <h1 className="mb-10 text-5xl font-medium sm:text-6xl">{t("checkout.checkout")}</h1>

        <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-[1fr_24rem]">
          <div className="space-y-6">
            <Card step="1" title={t("checkout.shipping")}>
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  ["firstName", "first_name", "given-name"],
                  ["lastName", "last_name", "family-name"],
                  ["email", "email", "email"],
                  ["phone", "phone", "tel"],
                  ["city", "city", "address-level2"],
                  ["address", "address", "street-address"],
                ].map(([key, label, autoComplete]) => (
                  <Field
                    key={key}
                    required
                    label={t(`checkout.${label}`)}
                    type={key === "email" ? "email" : key === "phone" ? "tel" : "text"}
                    dir={key === "email" || key === "phone" ? "ltr" : undefined}
                    invalid={invalidFields.includes(key)}
                    autoComplete={autoComplete}
                    className={key === "address" || key === "city" ? "sm:col-span-2" : undefined}
                    value={shippingData[key]}
                    onChange={(e) => {
                      setShippingData((s) => ({ ...s, [key]: e.target.value }));
                      if (invalidFields.includes(key)) setInvalidFields((f) => f.filter((x) => x !== key));
                    }}
                  />
                ))}
              </div>
              {zones.length > 0 && (
                <fieldset className="mt-6">
                  <legend
                    className={cn(
                      "mb-3 text-[0.7rem] font-semibold tracking-[0.18em] uppercase",
                      invalidFields.includes("zoneId") ? "text-red-700" : "text-muted",
                    )}
                  >
                    {t("checkout.deliveryArea")}
                  </legend>
                  <div role="radiogroup" className="grid gap-3 sm:grid-cols-2">
                    {zones.map((z) => {
                      const active = zone?.id === z.id;
                      return (
                        <button
                          key={z.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            setZoneId(z.id);
                            setInvalidFields((f) => f.filter((x) => x !== "zoneId"));
                          }}
                          className={cn(
                            "flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-start text-sm font-semibold transition-all",
                            active ? "border-gold bg-ink text-ivory" : "border-line bg-background hover:border-gold/60",
                            invalidFields.includes("zoneId") && !active && "border-red-300",
                          )}
                        >
                          <span>{z.name[lang]}</span>
                          <span className={active ? "text-gold" : "text-muted"}>
                            {summary.subtotal > 0 && calculateCartSummary(subtotal, z.fee).shipping === 0
                              ? t("checkout.free")
                              : formatPrice(z.fee)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              )}
              <label className="text-muted mt-5 flex cursor-pointer items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="accent-ink mt-0.5 size-4"
                />
                <span>{t("checkout.rememberMe")}</span>
              </label>
            </Card>

            <Card step="2" title={t("checkout.payment")}>
              <div className="space-y-5">
                {mockPaymentsEnabled && paymentMethod === "credit_card" && (
                  <TestModePanel
                    onPick={(c) =>
                      setCard((p) => ({
                        ...p,
                        cardNumber: c.number,
                        expiryDate: p.expiryDate || "12/34",
                        cvv: p.cvv || (c.brand === "amex" ? "1234" : "123"),
                        cardholderName: p.cardholderName || [shippingData.firstName, shippingData.lastName].filter(Boolean).join(" ") || "Test User",
                      }))
                    }
                  />
                )}

                <div role="radiogroup" aria-label={t("checkout.paymentMethod")} className="grid gap-3 sm:grid-cols-3">
                  {methods.map((opt) => {
                    const Icon = METHOD_ICONS[opt.id];
                    const active = paymentMethod === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setChosenMethod(opt.id)}
                        className={cn(
                          "flex items-center gap-3 rounded-2xl border px-4 py-4 text-start text-sm font-semibold transition-all duration-300",
                          active
                            ? "border-gold bg-ink text-ivory shadow-lg"
                            : "border-line bg-background hover:border-gold/60",
                        )}
                      >
                        <Icon className={cn("size-5", active ? "text-gold" : "text-muted")} />
                        {t(opt.labelKey)}
                      </button>
                    );
                  })}
                </div>


                <AnimatePresence mode="wait">
                  {paymentMethod === "credit_card" && (
                    <motion.div
                      key="card"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="grid gap-4 sm:grid-cols-2"
                    >
                      <label className="grid gap-1.5 sm:col-span-2">
                        <span className="text-muted text-[0.7rem] font-semibold tracking-[0.18em] uppercase">
                          {t("checkout.cardNumber")}
                        </span>
                        <span className="relative">
                          <input
                            required
                            dir="ltr"
                            inputMode="numeric"
                            autoComplete="cc-number"
                            placeholder="4242 4242 4242 4242"
                            className={cn(fieldClass, "pe-24 font-mono tracking-wider")}
                            value={card.cardNumber}
                            onChange={(e) => setCard((p) => ({ ...p, cardNumber: formatCardNumber(e.target.value) }))}
                          />
                          {brand !== "unknown" && (
                            <span className="text-primary absolute end-4 top-1/2 -translate-y-1/2 text-xs font-bold tracking-widest uppercase">
                              {brand}
                            </span>
                          )}
                        </span>
                      </label>
                      <Field
                        required
                        dir="ltr"
                        label={t("checkout.expiryDate")}
                        placeholder="MM/YY"
                        autoComplete="cc-exp"
                        inputMode="numeric"
                        value={card.expiryDate}
                        onChange={(e) => setCard((p) => ({ ...p, expiryDate: formatExpiry(e.target.value) }))}
                      />
                      <Field
                        required
                        dir="ltr"
                        label={t("checkout.cvv")}
                        placeholder="123"
                        autoComplete="cc-csc"
                        inputMode="numeric"
                        maxLength={4}
                        value={card.cvv}
                        onChange={(e) => setCard((p) => ({ ...p, cvv: e.target.value.replace(/\D/g, "") }))}
                      />
                      <Field
                        required
                        className="sm:col-span-2"
                        label={t("checkout.cardholderName")}
                        autoComplete="cc-name"
                        value={card.cardholderName}
                        onChange={(e) => setCard((p) => ({ ...p, cardholderName: e.target.value }))}
                      />
                    </motion.div>
                  )}
                  {paymentMethod === "paypal" && (
                    <motion.p key="paypal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-muted text-sm">
                      {t("checkout.mock.paypalNote")}
                    </motion.p>
                  )}
                  {paymentMethod === "bank_transfer" && (
                    <motion.div key="transfer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                      <TransferDetails />
                    </motion.div>
                  )}
                  {paymentMethod === "cash_on_delivery" && (
                    <motion.p key="cod" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-muted text-sm">
                      {t("checkout.codNote")}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </Card>
          </div>

          <aside className="grain bg-ink text-ivory relative h-fit overflow-hidden rounded-[1.75rem] p-7 lg:sticky lg:top-28">
            <h2 className="text-3xl font-medium">{t("checkout.orderSummary")}</h2>
            <ul className="border-ivory/10 mt-6 space-y-3 border-b pb-5">
              {cart?.cart_items?.map((item) => (
                <li key={item.id} className="flex justify-between gap-4 text-sm">
                  <span className="text-ivory/75">
                    {productName(item.product, i18n.language)}
                    {item.variant_values?.length > 0 && (
                      <span className="text-ivory/50"> ({variantLabel(item.product.options ?? [], item.variant_values, i18n.language)})</span>
                    )}{" "}
                    <span className="text-gold">× {item.quantity}</span>
                  </span>
                  <span>{formatPrice(item.unit_price * item.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-2.5 py-5 text-sm">
              <div className="flex justify-between">
                <dt className="text-ivory/60">{t("checkout.subtotal")}</dt>
                <dd>{formatPrice(summary.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ivory/60">{t("checkout.shipping")}</dt>
                <dd>
                  {shippingPending
                    ? t("checkout.chooseArea")
                    : summary.shipping === 0
                      ? t("checkout.free")
                      : formatPrice(summary.shipping)}
                </dd>
              </div>
              {summary.tax > 0 && (
                <div className="flex justify-between">
                  <dt className="text-ivory/60">{t("checkout.tax")}</dt>
                  <dd>{formatPrice(summary.tax)}</dd>
                </div>
              )}
              <div className="border-ivory/10 flex items-baseline justify-between border-t pt-4">
                <dt className="font-semibold">{t("checkout.total")}</dt>
                <dd className="text-gold-gradient text-3xl font-bold">
                  {formatPrice(shippingPending ? summary.total - summary.shipping : summary.total)}
                </dd>
              </div>
            </dl>

            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-gold text-ink hover:bg-gold-soft flex w-full items-center justify-center gap-2 rounded-full py-4 text-sm font-bold tracking-[0.18em] uppercase transition-colors duration-500 disabled:opacity-60"
            >
              <LockClosedIcon className="size-4" />
              {isSubmitting ? stage || t("checkout.processing") : t("checkout.placeOrder")}
            </button>
            <p className="text-ivory/45 mt-4 flex items-center justify-center gap-2 text-xs">
              <LockClosedIcon className="size-3.5" />
              {mockPaymentsEnabled ? t("checkout.mock.secureTest") : t("checkout.sslEncrypted")}
            </p>
          </aside>
        </form>
      </div>

      <MockGatewayDialog challenge={challenge} amount={summary.total} onClose={() => setChallenge(null)} />
    </div>
  );
}
