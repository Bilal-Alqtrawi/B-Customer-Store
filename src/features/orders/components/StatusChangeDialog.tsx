"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Order, OrderStatus } from "@/types/commerce";

interface StatusChangeDialogProps {
  change: { order: Order; status: OrderStatus } | null;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: (trackingNumber?: string) => void;
}

/** Confirms shipped / cancelled / refunded, and asks for a tracking number when shipping. */
export function StatusChangeDialog({
  change,
  isPending,
  onCancel,
  onConfirm,
}: StatusChangeDialogProps) {
  const t = useTranslations();
  const [tracking, setTracking] = useState("");

  const status = change?.status;
  const destructive = status === "cancelled" || status === "refunded";

  return (
    <Dialog
      open={!!change}
      onOpenChange={(open) => {
        if (!open && !isPending) {
          setTracking("");
          onCancel();
        }
      }}
    >
      <DialogContent className="max-w-md sm:rounded-2xl">
        <DialogHeader>
          <DialogTitle>
            {status &&
              t("orders.confirmStatusTitle", {
                status: t(`orders.status.${status}`),
              })}
          </DialogTitle>
          <DialogDescription>
            {status && t(`orders.confirmStatus.${status}`)}
          </DialogDescription>
        </DialogHeader>

        {status === "shipped" && (
          <div className="space-y-2">
            <Label htmlFor="tracking">{t("orders.trackingNumber")}</Label>
            <Input
              id="tracking"
              value={tracking}
              maxLength={100}
              onChange={(e) => setTracking(e.target.value)}
              placeholder={t("orders.trackingOptional")}
            />
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={onCancel} disabled={isPending}>
            {t("common.cancel")}
          </Button>
          <Button
            type="button"
            variant={destructive ? "destructive" : "default"}
            disabled={isPending}
            onClick={() => {
              onConfirm(tracking.trim() || undefined);
              setTracking("");
            }}
          >
            {isPending ? t("common.saving") : t("common.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
