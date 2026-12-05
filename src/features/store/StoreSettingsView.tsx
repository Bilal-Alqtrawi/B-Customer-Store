"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ErrorState } from "@/components/shared/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import type { StoreSettings } from "@/storefront/lib/store-settings";
import { ImageField, LocalizedField, TextField } from "./fields";
import { firstSettingsError, parseNumber, useSaveSiteSettings, useSiteSettings } from "./use-site-settings";

export function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <Card className="surface-premium overflow-hidden">
      <CardHeader className="border-b border-border/50 px-6 py-5">
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="space-y-5 px-6 py-6">{children}</CardContent>
    </Card>
  );
}

/** Loads the settings row, then renders `children(form)` with a local draft + save bar. */
export function SettingsLoader({ children }: { children: (initial: StoreSettings) => ReactNode }) {
  const { data, isLoading, isError, refetch } = useSiteSettings();
  if (isLoading) return <Skeleton className="h-96 w-full rounded-3xl" />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;
  return <>{children(data)}</>;
}

export function SaveBar({ onSave, pending }: { onSave: () => void; pending: boolean }) {
  const t = useTranslations("store");
  return (
    <div className="bg-background/85 sticky bottom-4 z-10 flex justify-end rounded-full border border-border/60 p-2 shadow-lg backdrop-blur">
      <Button onClick={onSave} disabled={pending}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
        {t("save")}
      </Button>
    </div>
  );
}

/** Pricing inputs are kept as strings while typing (decimal comma, Arabic digits). */
function PricingFields({
  value,
  onChange,
}: {
  value: { currency: string; tax: string; fee: string; free: string };
  onChange: (v: { currency: string; tax: string; fee: string; free: string }) => void;
}) {
  const t = useTranslations("store.settings");
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <TextField
        label={t("currency")}
        hint={t("currencyHint")}
        value={value.currency}
        maxLength={3}
        onChange={(e) => onChange({ ...value, currency: e.target.value.toUpperCase() })}
      />
      <TextField
        label={t("taxPercent")}
        inputMode="decimal"
        value={value.tax}
        onChange={(e) => onChange({ ...value, tax: e.target.value })}
      />
      <TextField
        label={t("shippingFee")}
        inputMode="decimal"
        value={value.fee}
        onChange={(e) => onChange({ ...value, fee: e.target.value })}
      />
      <TextField
        label={t("freeShippingFrom")}
        hint={t("freeShippingHint")}
        inputMode="decimal"
        value={value.free}
        onChange={(e) => onChange({ ...value, free: e.target.value })}
      />
    </div>
  );
}

function SettingsForm({ initial }: { initial: StoreSettings }) {
  const t = useTranslations("store.settings");
  const ts = useTranslations("store");
  const save = useSaveSiteSettings();
  const [s, setS] = useState(initial);
  const [price, setPrice] = useState({
    currency: initial.pricing.currency,
    tax: String(Math.round(initial.pricing.taxRate * 10000) / 100),
    fee: String(initial.pricing.shippingFee),
    free: initial.pricing.freeShippingThreshold === null ? "" : String(initial.pricing.freeShippingThreshold),
  });

  const patch = <K extends keyof StoreSettings>(key: K, v: StoreSettings[K]) => setS((p) => ({ ...p, [key]: v }));

  const onSave = () => {
    const tax = parseNumber(price.tax);
    const fee = parseNumber(price.fee);
    const free = parseNumber(price.free);
    const next: StoreSettings = {
      ...s,
      pricing: {
        currency: price.currency.trim(),
        taxRate: tax === null ? 0 : Math.round(tax * 100) / 10000,
        shippingFee: fee ?? 0,
        freeShippingThreshold: free,
      },
    };
    const bad = firstSettingsError(next);
    if (bad) {
      toast.error(ts("invalidField", { field: bad }));
      return;
    }
    save.mutate(next);
  };

  return (
    <div className="space-y-6">
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <SettingsSection title={t("general")} description={t("generalDescription")}>
          <LocalizedField
            label={t("storeName")}
            value={s.name}
            maxLength={60}
            placeholder={{ en: "B-Customer", ar: "بي كستمر" }}
            onChange={(v) => patch("name", v)}
          />
          <ImageField label={t("logo")} value={s.logoUrl} onChange={(v) => patch("logoUrl", v)} />
        </SettingsSection>

        <SettingsSection title={t("pricing")} description={t("pricingDescription")}>
          <PricingFields value={price} onChange={setPrice} />
        </SettingsSection>

        <SettingsSection title={t("contact")} description={t("contactDescription")}>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              label={t("email")}
              type="email"
              dir="ltr"
              value={s.contact.email}
              onChange={(e) => patch("contact", { ...s.contact, email: e.target.value })}
            />
            <TextField
              label={t("phone")}
              dir="ltr"
              inputMode="tel"
              value={s.contact.phone}
              onChange={(e) => patch("contact", { ...s.contact, phone: e.target.value })}
            />
            <TextField
              label={t("whatsapp")}
              hint={t("whatsappHint")}
              dir="ltr"
              inputMode="tel"
              value={s.contact.whatsapp}
              onChange={(e) => patch("contact", { ...s.contact, whatsapp: e.target.value })}
            />
          </div>
          <LocalizedField
            label={t("address")}
            value={s.contact.address}
            maxLength={200}
            onChange={(v) => patch("contact", { ...s.contact, address: v })}
          />
        </SettingsSection>

        <SettingsSection title={t("socials")} description={t("socialsDescription")}>
          <div className="grid gap-5 sm:grid-cols-2">
            {(["instagram", "facebook", "tiktok", "x"] as const).map((k) => (
              <TextField
                key={k}
                label={t(`social.${k}`)}
                dir="ltr"
                type="url"
                placeholder="https://"
                value={s.socials[k]}
                onChange={(e) => patch("socials", { ...s.socials, [k]: e.target.value })}
              />
            ))}
          </div>
        </SettingsSection>

        <SettingsSection title={t("payments")} description={t("paymentsDescription")}>
          {(["cod", "transfer"] as const).map((k) => (
            <div key={k} className="flex items-center justify-between gap-4">
              <div>
                <Label htmlFor={`pay-${k}`}>{t(`pay.${k}`)}</Label>
                <p className="text-muted-foreground text-xs">{t(`pay.${k}Hint`)}</p>
              </div>
              <Switch
                id={`pay-${k}`}
                checked={s.payments[k]}
                onCheckedChange={(v) => patch("payments", { ...s.payments, [k]: v })}
              />
            </div>
          ))}
          {s.payments.transfer && (
            <LocalizedField
              label={t("pay.transferDetails")}
              multiline
              maxLength={1000}
              placeholder={{
                en: "Bank of Palestine · Name: … · IBAN: …\nPalPay / Jawwal Pay: 059…",
                ar: "بنك فلسطين · الاسم: … · IBAN: …\nبال باي / جوال باي: 059…",
              }}
              value={s.payments.transferDetails}
              onChange={(v) => patch("payments", { ...s.payments, transferDetails: v })}
            />
          )}
          {!s.payments.cod && !s.payments.transfer && (
            <p className="text-destructive text-sm">{t("pay.noneOn")}</p>
          )}
        </SettingsSection>

        <SettingsSection title={t("announcement")} description={t("announcementDescription")}>
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="ann-enabled">{t("announcementShow")}</Label>
            <Switch
              id="ann-enabled"
              checked={s.announcement.enabled}
              onCheckedChange={(v) => patch("announcement", { ...s.announcement, enabled: v })}
            />
          </div>
          <LocalizedField
            label={t("announcementText")}
            value={s.announcement.text}
            maxLength={160}
            onChange={(v) => patch("announcement", { ...s.announcement, text: v })}
          />
          <TextField
            label={t("announcementLink")}
            hint={t("announcementLinkHint")}
            dir="ltr"
            placeholder="/products"
            value={s.announcement.link}
            onChange={(e) => patch("announcement", { ...s.announcement, link: e.target.value })}
          />
        </SettingsSection>
      </div>
      <SaveBar onSave={onSave} pending={save.isPending} />
    </div>
  );
}

export function StoreSettingsView() {
  return <SettingsLoader>{(initial) => <SettingsForm initial={initial} />}</SettingsLoader>;
}
