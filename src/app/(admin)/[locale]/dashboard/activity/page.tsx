"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ActivityRow } from "@/features/activity/ActivityRow";
import { useActivityLogs, type ActivityKind } from "@/features/activity/useActivityLogs";

const FILTERS: Array<"all" | ActivityKind> = ["all", "order", "payment", "user"];

export default function ActivityLogsPage() {
  const t = useTranslations("activityLogs");
  const tc = useTranslations("common");
  const { data = [], isLoading, isError, refetch } = useActivityLogs(100);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");

  const rows = filter === "all" ? data : data.filter((e) => e.kind === filter);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <PageHeader title={t("title")} description={t("description")} />

      <div role="tablist" aria-label={t("filterLabel")} className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            role="tab"
            aria-selected={filter === f}
            onClick={() => setFilter(f)}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
              filter === f
                ? "border-transparent bg-primary text-primary-foreground"
                : "border-border/70 bg-card hover:bg-muted",
            )}
          >
            {t(`filters.${f}`)}
          </button>
        ))}
      </div>

      <Card>
        <CardContent className="px-6 py-2">
          {isLoading ? (
            <div className="divide-y">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 py-4">
                  <Skeleton className="size-10 rounded-2xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-3 w-40" />
                  </div>
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="space-y-3 py-10 text-center">
              <p className="text-destructive text-sm">{t("loadError")}</p>
              <Button variant="outline" className="rounded-xl" onClick={() => refetch()}>
                {tc("retry")}
              </Button>
            </div>
          ) : rows.length === 0 ? (
            <p className="text-muted-foreground py-10 text-center text-sm">{t("empty")}</p>
          ) : (
            <ul className="divide-y">
              {rows.map((entry) => (
                <ActivityRow key={entry.log.id} entry={entry} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
