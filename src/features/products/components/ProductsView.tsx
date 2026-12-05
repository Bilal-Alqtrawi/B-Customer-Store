"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, ImageIcon, Package, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import { Can } from "@/components/auth/Can";
import { DeleteDialog } from "@/components/shared/delete-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { LOW_STOCK_THRESHOLD } from "@/features/dashboard/api";
import { getCategories } from "@/services/api/categories";
import { PRODUCT_MAX_IMAGES, type GalleryImage, type ProductInput, type VariantsInput } from "@/services/api/products";
import type { Category, Product } from "@/types/commerce";
import { categoryTitle } from "@/lib/category-title";
import { useCreateProduct, useDeleteProduct, useProducts, useUpdateProduct } from ".";
import { ProductFormDialog } from "./ProductFormDialog";
import { useStoreCurrency } from "@/features/store/use-site-settings";

export function ProductsView() {
  const t = useTranslations();
  const locale = useLocale();
  const { data: products = [], isLoading, error, refetch } = useProducts();
  const { data: categories = [], isLoading: categoriesLoading } = useQuery<Category[]>({
    queryKey: ["categories"],
    queryFn: getCategories,
    staleTime: 60_000,
  });

  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();
  const deleteMutation = useDeleteProduct();

  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);

  const storeCurrency = useStoreCurrency();
  const money = useMemo(
    () => new Intl.NumberFormat(locale, { style: "currency", currency: storeCurrency }),
    [locale, storeCurrency],
  );
  const categoryName = useMemo(() => {
    const map = new Map(categories.map((c) => [c.id, categoryTitle(c, locale)]));
    return (id: string | null) => (id && map.get(id)) || "—";
  }, [categories, locale]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      [p.name, p.name_ar, p.sku, categoryName(p.category_id)].some((v) => v?.toLowerCase().includes(q)),
    );
  }, [products, search, categoryName]);

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const handleSubmit = (input: ProductInput, gallery: GalleryImage[], variants: VariantsInput | null) => {
    const done = {
      onSuccess: () => {
        toast.success(editing ? t("products.updateSuccess") : t("products.createSuccess"));
        setDialogOpen(false);
      },
      onError: (err: Error) => toast.error(err.message),
    };
    if (editing) updateMutation.mutate({ product: editing, input, gallery, variants }, done);
    else createMutation.mutate({ input, gallery, variants }, done);
  };

  const confirmDelete = () => {
    if (!deleting) return;
    deleteMutation.mutate(deleting, {
      onSuccess: (result) => {
        toast.success(
          result === "archived" ? t("products.archivedInstead") : t("products.deleteSuccess"),
        );
        setDeleting(null);
      },
      onError: (err) => toast.error(err.message),
    });
  };

  if (isLoading || categoriesLoading) {
    return (
      <div className="mx-auto w-full max-w-7xl space-y-4">
        <Skeleton className="h-10 w-64 rounded-xl" />
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState icon={AlertTriangle} title={t("products.loadError")} description={error.message}>
        <Button onClick={() => refetch()} variant="outline" className="rounded-xl">
          {t("common.retry")}
        </Button>
      </EmptyState>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <PageHeader title={t("products.title")} description={t("products.subtitle")}>
        <Can permission="products:create">
          <Button className="rounded-xl shadow-sm" onClick={openCreate} disabled={categories.length === 0}>
            <Plus className="size-4" />
            {t("products.addProduct")}
          </Button>
        </Can>
      </PageHeader>

      {categories.length === 0 ? (
        <EmptyState
          icon={Package}
          title={t("products.needCategory")}
          description={t("products.needCategoryDescription")}
        />
      ) : (
        <>
          <div className="relative max-w-md">
            <Search className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("products.searchProducts")}
              className="h-11 rounded-xl ps-10"
            />
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={Search}
              title={t("products.noProducts")}
              description={t("products.noProductsDescription")}
            />
          ) : (
            <div className="surface-premium overflow-hidden rounded-2xl border border-border/50">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-start text-sm">
                  <thead>
                    <tr className="bg-muted/40 border-b border-border/60 text-muted-foreground text-xs uppercase tracking-wider">
                      <th className="px-4 py-3.5 text-start font-semibold">{t("products.productName")}</th>
                      <th className="px-4 py-3.5 text-start font-semibold">{t("products.productCategory")}</th>
                      <th className="px-4 py-3.5 text-start font-semibold">{t("products.productPrice")}</th>
                      <th className="px-4 py-3.5 text-start font-semibold">{t("products.stock")}</th>
                      <th className="px-4 py-3.5 text-start font-semibold">{t("common.status")}</th>
                      <th className="w-28 px-4 py-3.5 text-end font-semibold">{t("common.actions")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {filtered.map((p) => (
                      <tr key={p.id} className="hover:bg-muted/25 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {p.image_urls?.[0] ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={p.image_urls[0]} alt="" className="size-11 rounded-xl border object-cover" />
                            ) : (
                              <div className="flex size-11 items-center justify-center rounded-xl border bg-muted">
                                <Package className="text-muted-foreground size-4" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="truncate font-medium">
                                {locale === "ar" ? p.name_ar || p.name : p.name}
                              </p>
                              <div className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                                {p.sku && <span>{p.sku}</span>}
                                <span className="inline-flex items-center gap-1">
                                  <ImageIcon className="size-3" />
                                  {p.image_urls.length}/{PRODUCT_MAX_IMAGES}
                                </span>
                                {!p.name_ar && (
                                  <Badge variant="warning" className="px-1.5 py-0 text-[10px]">
                                    {t("products.arabicMissing")}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="secondary" className="rounded-lg font-normal">
                            {categoryName(p.category_id)}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 tabular-nums">{money.format(p.price)}</td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={
                              p.stock === 0 ? "destructive" : p.stock <= LOW_STOCK_THRESHOLD ? "warning" : "muted"
                            }
                            className="tabular-nums"
                          >
                            {p.stock}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            <Badge variant={p.is_active ? "success" : "muted"}>
                              {p.is_active ? t("products.active") : t("products.archived")}
                            </Badge>
                            {p.is_featured && <Badge variant="secondary">{t("products.featured")}</Badge>}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-end">
                          <div className="flex justify-end gap-1">
                            <Button
                              size="icon"
                              variant="ghost"
                              className="size-9 rounded-lg"
                              onClick={() => {
                                setEditing(p);
                                setDialogOpen(true);
                              }}
                              aria-label={t("products.editProduct")}
                            >
                              <Pencil className="size-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="text-destructive hover:text-destructive size-9 rounded-lg"
                              onClick={() => setDeleting(p)}
                              aria-label={t("products.deleteProduct")}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      <ProductFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        product={editing}
        categories={categories}
        isPending={createMutation.isPending || updateMutation.isPending}
        onSubmit={handleSubmit}
      />

      <DeleteDialog
        isOpen={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        isPending={deleteMutation.isPending}
        title={t("products.deleteProduct")}
        description={t("products.confirmDelete")}
      />
    </div>
  );
}
