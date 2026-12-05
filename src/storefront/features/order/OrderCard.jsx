import { useTranslation } from "react-i18next";
import { cn } from "@/storefront/lib/cn";

const STATUS_COLORS = {
  pending: "bg-amber-100 text-amber-900",
  processing: "bg-sky-100 text-sky-900",
  shipped: "bg-indigo-100 text-indigo-900",
  delivered: "bg-emerald-100 text-emerald-900",
  completed: "bg-emerald-100 text-emerald-900",
  cancelled: "bg-red-100 text-red-800",
  refunded: "bg-stone-200 text-stone-800",
};

export default function OrderCard({ order, formatPrice, onCancel, cancelling }) {
  const { t, i18n } = useTranslation();
  const payment = order.payments?.[0];

  return (
    <article className="border-line bg-popover rounded-[1.75rem] border p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-lg font-semibold" dir="ltr">
            {order.order_number ?? `#${order.id.slice(0, 8).toUpperCase()}`}
          </p>
          <p className="text-muted mt-1 text-sm">
            {new Date(order.created_at).toLocaleDateString(i18n.language, { dateStyle: "medium" })}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", STATUS_COLORS[order.status] ?? "bg-stone-100")}>
            {t(`orders.status.${order.status}`, { defaultValue: order.status })}
          </span>
          <span className="text-xl font-bold">{formatPrice(order.total_amount)}</span>
        </div>
      </header>

      {order.order_items?.length > 0 && (
        <ul className="border-line mt-5 space-y-1.5 border-t pt-4 text-sm">
          {order.order_items.map((item) => (
            <li key={item.id} className="flex justify-between gap-4">
              <span className="text-foreground/80">
                {(i18n.language === "ar" && item.product?.name_ar) || item.product?.name || t("orders.removedProduct")}
                {item.variant_label && (
                  <span className="text-muted"> ({(i18n.language === "ar" ? item.variant_label.ar : item.variant_label.en) || item.variant_label.en})</span>
                )}{" "}
                <span className="text-primary">× {item.quantity}</span>
              </span>
              <span>{formatPrice(item.subtotal ?? item.unit_price * item.quantity)}</span>
            </li>
          ))}
        </ul>
      )}

      <footer className="text-muted mt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <span>
          {payment ? `${t(`orders.method.${payment.method}`)} · ${t(`orders.paymentStatus.${payment.status}`)}` : null}
          {order.tracking_number ? ` · ${t("orders.tracking")}: ${order.tracking_number}` : null}
        </span>
        {order.status === "pending" && (
          <button
            type="button"
            disabled={cancelling}
            onClick={onCancel}
            className="cursor-pointer rounded-full border border-red-200 px-4 py-1.5 font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60"
          >
            {cancelling ? t("common.loading") : t("orders.cancel")}
          </button>
        )}
      </footer>
    </article>
  );
}
