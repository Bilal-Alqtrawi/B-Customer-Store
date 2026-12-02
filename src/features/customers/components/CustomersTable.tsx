"use client";

import { Eye } from "lucide-react";
import type { GuestCustomer } from "@/types/commerce";
import { Button } from "@/components/ui/button";

type CustomersTableProps = {
  customers: GuestCustomer[];
  onView: (customer: GuestCustomer) => void;
  t: (key: string) => string;
  dateFormat: Intl.DateTimeFormat;
  money: Intl.NumberFormat;
};

export default function CustomersTable({ customers, onView, t, dateFormat, money }: CustomersTableProps) {
  return (
    <table className="w-full min-w-[720px] text-start text-sm">
      <thead>
        <tr className="bg-muted/40 border-b border-border/60 text-muted-foreground text-xs uppercase tracking-wider">
          <th className="px-4 py-3.5 text-start font-semibold">{t("common.name")}</th>
          <th className="px-4 py-3.5 text-start font-semibold">{t("profile.phone")}</th>
          <th className="px-4 py-3.5 text-start font-semibold">{t("common.orders")}</th>
          <th className="px-4 py-3.5 text-start font-semibold">{t("customers.totalSpent")}</th>
          <th className="px-4 py-3.5 text-start font-semibold">{t("customers.lastOrder")}</th>
          <th className="w-20 px-4 py-3.5 text-end font-semibold">{t("common.actions")}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border/50">
        {customers.map((c) => (
          <tr key={c.email} className="hover:bg-muted/25 transition-colors duration-150">
            <td className="px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex size-8 items-center justify-center rounded-full border bg-muted text-xs font-semibold text-muted-foreground">
                  {(c.name || c.email).charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-medium">{c.name || "—"}</p>
                  <p className="text-muted-foreground truncate text-xs" dir="ltr">{c.email}</p>
                </div>
              </div>
            </td>
            <td className="text-muted-foreground px-4 py-3 tabular-nums" dir="ltr">{c.phone || "—"}</td>
            <td className="text-muted-foreground px-4 py-3 tabular-nums">{c.orders_count}</td>
            <td className="px-4 py-3 font-medium tabular-nums">{money.format(c.total_spent)}</td>
            <td className="text-muted-foreground px-4 py-3 text-xs tabular-nums">
              {dateFormat.format(new Date(c.last_order))}
            </td>
            <td className="px-4 py-3 text-end">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-9 rounded-lg"
                onClick={() => onView(c)}
                aria-label={t("customers.viewCustomer")}
              >
                <Eye className="size-4" />
              </Button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
