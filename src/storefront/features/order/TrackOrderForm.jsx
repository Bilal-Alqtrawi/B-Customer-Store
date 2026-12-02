import { useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { trackOrder } from "@/storefront/services/orders.service";
import { cn } from "@/storefront/lib/cn";

const fieldClass =
  "border-line bg-background text-foreground placeholder:text-muted/60 focus:border-gold focus:ring-gold/30 w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:ring-4";
const errorField = "border-red-400 focus:border-red-500 focus:ring-red-500/15";

/** Look up an order by number + email (adds it to this device's list). */
export default function TrackOrderForm({ onFound }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ defaultValues: { orderNumber: "", email: "" } });

  const track = useMutation({
    mutationFn: ({ orderNumber, email }) => trackOrder(orderNumber, email),
    onSuccess: (order) => {
      setServerError(null);
      reset();
      toast.success(t("orders.trackFound", { number: order.order_number }));
      onFound?.(order);
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (err) => {
      const code = ["notFound", "rateLimited", "invalid"].includes(err?.code) ? err.code : "failed";
      setServerError(code);
    },
  });

  return (
    <section className="border-line bg-popover mt-12 rounded-[1.75rem] border p-6 sm:p-8">
      <h2 className="text-2xl font-medium">{t("orders.trackTitle")}</h2>
      <p className="text-muted mt-1 text-sm">{t("orders.trackHint")}</p>

      <form
        noValidate
        onSubmit={handleSubmit((v) => track.mutate(v))}
        onChange={() => serverError && setServerError(null)}
        className="mt-6 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-start"
      >
        <div>
          <input
            dir="ltr"
            aria-label={t("orders.orderNumberLabel")}
            aria-invalid={errors.orderNumber ? true : undefined}
            placeholder="BC-100001"
            className={cn(fieldClass, "font-mono uppercase", errors.orderNumber && errorField)}
            {...register("orderNumber", {
              required: t("orders.errors.numberRequired"),
              pattern: { value: /^\s*bc-\d{6,10}\s*$/i, message: t("orders.errors.numberFormat") },
            })}
          />
          {errors.orderNumber && <p role="alert" className="mt-1.5 text-sm text-red-600">{errors.orderNumber.message}</p>}
        </div>
        <div>
          <input
            type="email"
            autoComplete="email"
            aria-label={t("checkout.email")}
            aria-invalid={errors.email ? true : undefined}
            placeholder="you@example.com"
            className={cn(fieldClass, errors.email && errorField)}
            {...register("email", {
              required: t("validation.emailRequired"),
              pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: t("validation.invalidEmail") },
            })}
          />
          {errors.email && <p role="alert" className="mt-1.5 text-sm text-red-600">{errors.email.message}</p>}
        </div>
        <button
          type="submit"
          disabled={track.isPending}
          className="bg-ink text-ivory hover:bg-primary cursor-pointer rounded-full px-7 py-3 text-xs font-bold tracking-[0.18em] uppercase transition-colors duration-500 disabled:opacity-60"
        >
          {track.isPending ? t("common.loading") : t("orders.trackButton")}
        </button>
      </form>

      {serverError && (
        <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {t(`orders.errors.${serverError}`)}
        </p>
      )}
    </section>
  );
}
