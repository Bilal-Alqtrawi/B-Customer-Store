"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/error-state";
import { getDeliveryZonesAdmin, saveDeliveryZones, type DeliveryZoneRow } from "@/services/api/store-content";
import { cn } from "@/lib/utils";
import { SaveBar, SettingsSection } from "./StoreSettingsView";
import { parseNumber } from "./use-site-settings";

const KEY = ["admin", "delivery-zones"];

type Draft = Omit<DeliveryZoneRow, "fee"> & { fee: string; key: string };

const toDraft = (z: DeliveryZoneRow): Draft => ({ ...z, fee: String(z.fee), key: z.id ?? crypto.randomUUID() });

function ZonesForm({ initial }: { initial: DeliveryZoneRow[] }) {
  const t = useTranslations("store.delivery");
  const ts = useTranslations("store");
  const qc = useQueryClient();
  const [zones, setZones] = useState<Draft[]>(initial.map(toDraft));
  const [removed, setRemoved] = useState<string[]>([]);

  const save = useMutation({
    mutationFn: (rows: DeliveryZoneRow[]) => saveDeliveryZones(rows, removed),
    onSuccess: (next) => {
      qc.setQueryData(KEY, next);
      setZones(next.map(toDraft));
      setRemoved([]);
      toast.success(ts("saved"));
    },
    onError: () => toast.error(ts("saveFailed")),
  });

  const update = (i: number, patch: Partial<Draft>) => setZones((all) => all.map((z, j) => (j === i ? { ...z, ...patch } : z)));
  const move = (i: number, d: -1 | 1) =>
    setZones((all) => {
      const j = i + d;
      if (j < 0 || j >= all.length) return all;
      const next = [...all];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const onSave = () => {
    const rows: DeliveryZoneRow[] = [];
    for (const z of zones) {
      const fee = parseNumber(z.fee);
      if (!z.name_en.trim() && !z.name_ar.trim()) return toast.error(t("nameRequired"));
      if (fee === null || Number.isNaN(fee) || fee < 0) return toast.error(t("feeInvalid"));
      rows.push({
        id: z.id,
        name_en: z.name_en.trim() || z.name_ar.trim(),
        name_ar: z.name_ar.trim() || z.name_en.trim(),
        fee,
        is_active: z.is_active,
      });
    }
    save.mutate(rows);
  };

  return (
    <div className="space-y-6">
      <SettingsSection title={t("title")} description={t("description")}>
        <div className="space-y-3">
          {zones.map((z, i) => (
            <div
              key={z.key}
              className={cn(
                "grid items-center gap-3 rounded-2xl border border-border/60 p-3 sm:grid-cols-[auto_1fr_1fr_8rem_auto_auto]",
                !z.is_active && "opacity-60",
              )}
            >
              <div className="flex sm:flex-col">
                <Button variant="ghost" size="icon" className="size-7" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t("moveUp")}>
                  <ArrowUp className="size-4" />
                </Button>
                <Button variant="ghost" size="icon" className="size-7" disabled={i === zones.length - 1} onClick={() => move(i, 1)} aria-label={t("moveDown")}>
                  <ArrowDown className="size-4" />
                </Button>
              </div>
              <Input
                dir="ltr"
                placeholder={t("nameEn")}
                aria-label={t("nameEn")}
                maxLength={80}
                value={z.name_en}
                onChange={(e) => update(i, { name_en: e.target.value })}
              />
              <Input
                dir="rtl"
                placeholder={t("nameAr")}
                aria-label={t("nameAr")}
                maxLength={80}
                value={z.name_ar}
                onChange={(e) => update(i, { name_ar: e.target.value })}
              />
              <Input
                inputMode="decimal"
                placeholder={t("fee")}
                aria-label={t("fee")}
                value={z.fee}
                onChange={(e) => update(i, { fee: e.target.value })}
              />
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={z.is_active} onCheckedChange={(v) => update(i, { is_active: v })} />
                {z.is_active ? t("active") : t("hidden")}
              </label>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("remove")}
                onClick={() => {
                  if (z.id) setRemoved((r) => [...r, z.id!]);
                  setZones((all) => all.filter((_, j) => j !== i));
                }}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
          {zones.length === 0 && <p className="text-muted-foreground text-sm">{t("empty")}</p>}
        </div>
        <Button
          variant="outline"
          onClick={() =>
            setZones((all) => [...all, { key: crypto.randomUUID(), name_en: "", name_ar: "", fee: "0", is_active: true }])
          }
        >
          <Plus className="size-4" />
          {t("add")}
        </Button>
        <p className="text-muted-foreground text-xs">{t("hint")}</p>
      </SettingsSection>
      <SaveBar onSave={onSave} pending={save.isPending} />
    </div>
  );
}

export function DeliveryZonesView() {
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: KEY, queryFn: getDeliveryZonesAdmin });
  if (isLoading) return <Skeleton className="h-72 w-full rounded-3xl" />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;
  return <ZonesForm initial={data} />;
}
