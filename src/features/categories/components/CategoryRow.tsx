"use client";

import React from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Pencil, Trash2, Link2, Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import type { Category } from "@/types/commerce";
import { cn } from "@/lib/utils";
import { categoryTitle, categoryTitleEn } from "@/lib/category-title";

interface CategoryRowProps {
  category: Category;
  productCount: number;
  isPending: boolean;
  onEdit: (c: Category) => void;
  onDelete: (id: string) => void;
  onToggleActive: (id: string, currentStatus: boolean) => void;
}

export const CategoryRow = React.memo(
  ({
    category,
    productCount,
    isPending,
    onEdit,
    onDelete,
    onToggleActive,
  }: CategoryRowProps) => {
    const t = useTranslations();
    const locale = useLocale();
    const isAr = locale === "ar";
    const title = categoryTitle(category, locale);
    // The other language, shown under the title so both are visible at a glance.
    const other = isAr ? categoryTitleEn(category) : category.title_ar;
    const missingAr = !category.title_ar;

    return (
      <li
        className={cn(
          "flex items-center justify-between gap-4 px-5 py-4 transition-all group border-b border-border/45 last:border-0",
          category.is_active
            ? "hover:bg-muted/10 bg-transparent"
            : "bg-muted/5 opacity-60 grayscale-[20%]",
        )}
      >
        <div className="flex items-center gap-4 flex-1 min-w-0 text-start">
          {/* Category Image */}
          <div className="relative size-12 shrink-0 overflow-hidden rounded-xl border border-border/40 bg-muted shadow-sm">
            <Image
              src={
                category.image_url ||
                "https://placehold.co/150x150/png?text=No+Image"
              }
              alt={title}
              fill
              className="object-cover"
              sizes="48px"
              unoptimized
            />
          </div>

          {/* Details */}
          <div className="flex-1 min-w-0 space-y-1 text-start">
            {/* تم عزل النصوص هنا عبر bdi والخصائص المنطقية لمنع التداخل في الـ RTL */}
            <div className="flex items-center gap-2 flex-wrap text-start">
              <span className="font-semibold text-foreground text-base tracking-tight chunk-name">
                <bdi>{title}</bdi>
              </span>

              {/* Displaying the Slug cleanly */}
              <Badge
                variant="secondary"
                className="font-mono text-[10px] px-2 py-0.5 rounded-md tracking-tight flex items-center gap-1 max-w-[180px] shrink-0"
                dir="ltr"
              >
                <Link2 className="size-2.5 shrink-0 text-muted-foreground" />
                <span className="truncate">{category.slug}</span>
              </Badge>
            </div>

            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground inline-flex shrink-0 items-center rounded border border-border/60 px-1.5 text-[10px] font-semibold tracking-wider">
                {isAr ? "EN" : "AR"}
              </span>
              {other && !(isAr && missingAr) ? (
                <bdi
                  dir={isAr ? "ltr" : "rtl"}
                  lang={isAr ? "en" : "ar"}
                  className="text-foreground/80 truncate"
                >
                  {other}
                </bdi>
              ) : null}
              {missingAr && (
                <button
                  type="button"
                  onClick={() => onEdit(category)}
                  className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-700 hover:bg-amber-500/20 dark:text-amber-400"
                >
                  <Languages className="size-3" />
                  {t("categories.arabicMissing")}
                </button>
              )}
            </div>

            {category.description && (
              <p className="text-muted-foreground text-sm truncate max-w-xl text-start">
                {category.description}
              </p>
            )}

            <p className="text-primary text-xs font-medium text-start">
              {productCount} {t("common.products")}
            </p>
          </div>
        </div>

        {/* Actions Section */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center pe-3 border-e border-border/60 h-6">
            <Switch
              dir="ltr"
              checked={category.is_active}
              disabled={isPending}
              onCheckedChange={() =>
                onToggleActive(category.id, category.is_active)
              }
              aria-label="Toggle active status"
            />
          </div>

          <div className="flex items-center gap-0.5 opacity-90 group-hover:opacity-100 transition-opacity">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-9 rounded-lg hover:bg-muted"
              onClick={() => onEdit(category)}
              disabled={isPending}
            >
              <Pencil className="size-4" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="text-destructive hover:text-destructive/90 size-9 rounded-lg hover:bg-destructive/10"
              onClick={() => onDelete(category.id)}
              disabled={isPending}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        </div>
      </li>
    );
  },
);

CategoryRow.displayName = "CategoryRow";
