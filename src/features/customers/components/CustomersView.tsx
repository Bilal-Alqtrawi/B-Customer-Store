"use client";

import { useMemo, useState } from "react";
import { Search, Users } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useCustomers } from ".";
import CustomersTable from "./CustomersTable";
import { CustomerDetailsSheet } from "./CustomerDetailsSheet";
import { useStoreCurrency } from "@/features/store/use-site-settings";

export function CustomersView() {
  const t = useTranslations();
  const locale = useLocale();
  const { data: customers = [], isLoading, error } = useCustomers();

  const [search, setSearch] = useState("");
  const [selectedEmail, setSelectedEmail] = useState<string | null>(null);

  const dateFormat = useMemo(() => new Intl.DateTimeFormat(locale, { dateStyle: "medium" }), [locale]);
  const storeCurrency = useStoreCurrency();
  const money = useMemo(() => new Intl.NumberFormat(locale, { style: "currency", currency: storeCurrency }), [locale, storeCurrency]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) => [c.name, c.email, c.phone].some((v) => v?.toLowerCase().includes(q)));
  }, [customers, search]);

  const selected = customers.find((c) => c.email === selectedEmail) ?? null;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <PageHeader title={t("customers.title")} description={t("customers.guestSubtitle")} />

      <div className="relative w-full max-w-xs">
        <Search className="text-muted-foreground absolute start-3 top-1/2 size-4 -translate-y-1/2" />
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("customers.searchCustomers")}
          className="ps-9"
        />
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      ) : error ? (
        <p className="text-destructive py-12 text-center">{error.message}</p>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Users} title={t("customers.noCustomers")} description={t("customers.noCustomersDescription")} />
      ) : (
        <div className="surface-premium overflow-hidden rounded-2xl border border-border/50">
          <div className="overflow-x-auto">
            <CustomersTable
              customers={filtered}
              onView={(c) => setSelectedEmail(c.email)}
              t={t}
              dateFormat={dateFormat}
              money={money}
            />
          </div>
        </div>
      )}

      <CustomerDetailsSheet customer={selected} onClose={() => setSelectedEmail(null)} />
    </div>
  );
}
