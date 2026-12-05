"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, ExternalLink, FileText, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { getReceiptUrl } from "@/services/api/orders";
import type { Payment } from "@/types/commerce";
import { useSetPaymentStatus } from ".";

/**
 * Bank / e-wallet transfer: the customer's receipt (private bucket, signed link) and
 * Approve (payment → paid) / Reject (→ failed). The order status is changed separately.
 */
export function TransferReceiptPanel({
  payment,
  t,
}: {
  payment: Payment;
  t: (key: string, values?: Record<string, string | number>) => string;
}) {
  const data = (payment.payment_data ?? {}) as Record<string, unknown>;
  const path = typeof data.receipt_path === "string" ? data.receipt_path : null;
  const reference = typeof data.reference === "string" ? data.reference : null;
  const setStatus = useSetPaymentStatus();

  const { data: url, isLoading, isError } = useQuery({
    queryKey: ["receipt", path],
    queryFn: () => getReceiptUrl(path!),
    enabled: !!path,
    staleTime: 5 * 60_000,
  });

  const decide = (status: "paid" | "failed") =>
    setStatus.mutate(
      { paymentId: payment.id, status },
      {
        onSuccess: () => toast.success(t(status === "paid" ? "orders.transfer.approved" : "orders.transfer.rejected")),
        onError: (e) => toast.error(e.message),
      },
    );

  const isPdf = path?.endsWith(".pdf");

  return (
    <div className="space-y-3 rounded-xl border border-dashed p-3 text-xs">
      {!path ? (
        <p className="text-amber-700 dark:text-amber-300">{t("orders.transfer.noReceipt")}</p>
      ) : (
        <>
          {reference && (
            <p>
              <strong>{t("orders.transfer.reference")}:</strong> <span className="font-mono">{reference}</span>
            </p>
          )}
          {isLoading && <div className="bg-muted h-40 animate-pulse rounded-lg" />}
          {isError && <p className="text-destructive">{t("orders.transfer.loadFailed")}</p>}
          {url &&
            (isPdf ? (
              <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 underline">
                <FileText className="size-4" /> {t("orders.transfer.openPdf")}
              </a>
            ) : (
              <a href={url} target="_blank" rel="noreferrer" className="block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={t("orders.transfer.receipt")} className="max-h-72 w-full rounded-lg border object-contain" />
                <span className="text-muted-foreground mt-1 inline-flex items-center gap-1">
                  <ExternalLink className="size-3" /> {t("orders.transfer.openFull")}
                </span>
              </a>
            ))}
        </>
      )}
      {payment.status === "pending" && (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" disabled={setStatus.isPending} onClick={() => decide("paid")}>
            <Check className="size-4" /> {t("orders.transfer.approve")}
          </Button>
          <Button size="sm" variant="outline" disabled={setStatus.isPending} onClick={() => decide("failed")}>
            <X className="size-4" /> {t("orders.transfer.reject")}
          </Button>
        </div>
      )}
    </div>
  );
}
