"use client";

import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ArrowUpTrayIcon, CheckCircleIcon } from "@heroicons/react/24/outline";
import { uploadReceiptAction } from "@/server/actions/receipt";
import { pickText } from "@/storefront/lib/store-settings";
import { useStoreSettings } from "@/storefront/providers/StoreSettingsProvider";

const ACCEPT = "image/jpeg,image/png,image/webp,image/heic,application/pdf";

/** The merchant's account / wallet details (Store → Settings → Payments). */
export function TransferDetails({ className = "" }: { className?: string }) {
  const { t, i18n } = useTranslation();
  const { payments } = useStoreSettings();
  const details = pickText(payments.transferDetails, i18n.language, payments.transferDetails.en);
  return (
    <div className={`border-gold/40 bg-gold/5 rounded-2xl border p-4 text-sm ${className}`}>
      <p className="text-foreground font-semibold">{t("checkout.transfer.detailsTitle")}</p>
      <p className="text-foreground/80 mt-2 leading-relaxed whitespace-pre-line">
        {details || t("checkout.transfer.noDetails")}
      </p>
      <p className="text-muted mt-3 text-xs">{t("checkout.transfer.afterOrder")}</p>
    </div>
  );
}

/** After a transfer order: upload the transfer screenshot + reference number. */
export default function TransferReceipt({ orderId, email }: { orderId: string; email: string }) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast.error(t("checkout.transfer.pickFile"));
      return;
    }
    setBusy(true);
    const form = new FormData();
    form.set("orderId", orderId);
    form.set("email", email);
    form.set("reference", reference);
    form.set("file", file);
    try {
      const res = await uploadReceiptAction(form);
      if (res.ok) {
        setDone(true);
        toast.success(t("checkout.transfer.uploaded"));
      } else {
        toast.error(t(`checkout.transfer.errors.${res.error}`));
      }
    } catch {
      toast.error(t("checkout.transfer.errors.failed"));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <p className="mt-8 flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
        <CheckCircleIcon className="size-5" />
        {t("checkout.transfer.uploadedLong")}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="border-line bg-popover mt-8 w-full space-y-4 rounded-2xl border p-5 text-start">
      <TransferDetails />
      <div>
        <p className="font-semibold">{t("checkout.transfer.uploadTitle")}</p>
        <p className="text-muted text-sm">{t("checkout.transfer.uploadHint")}</p>
      </div>
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        hidden
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />
      <button
        type="button"
        onClick={() => input.current?.click()}
        className="border-line hover:border-gold flex w-full items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-4 text-sm font-semibold"
      >
        <ArrowUpTrayIcon className="size-5" />
        <span className="truncate">{file ? file.name : t("checkout.transfer.chooseFile")}</span>
      </button>
      <label className="grid gap-1.5">
        <span className="text-muted text-[0.7rem] font-semibold tracking-[0.18em] uppercase">
          {t("checkout.transfer.reference")}
        </span>
        <input
          dir="ltr"
          maxLength={60}
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          className="border-line bg-background focus:border-gold w-full rounded-xl border px-4 py-3 text-sm outline-none"
        />
      </label>
      <button
        type="submit"
        disabled={busy}
        className="bg-ink text-ivory hover:bg-primary w-full rounded-full py-3.5 text-sm font-bold tracking-[0.15em] uppercase transition-colors disabled:opacity-60"
      >
        {busy ? t("checkout.processing") : t("checkout.transfer.send")}
      </button>
    </form>
  );
}
