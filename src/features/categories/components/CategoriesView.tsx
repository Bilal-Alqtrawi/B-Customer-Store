"use client";

import { useState, useMemo, useCallback } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { FolderTree, Plus } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Category } from "@/types/commerce";

import {
  useCategories,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
} from ".";
import { useProducts } from "@/features/products/components";

import { CategoryRow } from "./CategoryRow";
import { CategoryDialog } from "./CategoryDialog";
import { DeleteDialog } from "@/components/shared/delete-dialog";

export function CategoriesView() {
  const t = useTranslations();

  const { data: products = [] } = useProducts();
  const { data: categories = [], isLoading, isError, refetch } = useCategories();

  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const deleteMutation = useDeleteCategory();

  const isPending =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending;

  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const productCountMap = useMemo(() => {
    const map: Record<string, number> = {};
    products.forEach((p) => {
      if (p.category_id) {
        map[p.category_id] = (map[p.category_id] || 0) + 1;
      }
    });
    return map;
  }, [products]);

  const openCreate = useCallback(() => {
    setEditingCategory(null);
    setDialogOpen(true);
  }, []);

  const openEdit = useCallback((category: Category) => {
    setEditingCategory(category);
    setDialogOpen(true);
  }, []);

  const tryDelete = useCallback((id: string) => {
    setDeleteId(id);
  }, []);

  const handleToggleActive = useCallback(
    (id: string, currentStatus: boolean) => {
      const target = categories.find((c) => c.id === id);
      if (!target) return;

      updateMutation.mutate(
        {
          id: target.id,
          name: target.name,
          description: target.description || "",
          is_active: !currentStatus,
          currentImageUrl: target.image_url,
        },
        {
          onSuccess: () => {
            toast.success(
              t("common.saveSuccess") || "Status updated successfully",
            );
          },
          onError: () => {
            toast.error(t("common.saveError") || "Failed to update status");
          },
        },
      );
    },
    [categories, updateMutation, t],
  );
  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteMutation.mutateAsync(deleteId);
      toast.success(t("categories.deleteSuccess") || "Category deleted");
      setDeleteId(null);
    } catch {
      toast.error(t("categories.deleteError") || "Delete failed");
    }
  };

  const handleDialogSubmit = async (values: {
    name: string;
    title_ar: string;
    slug: string;
    description: string;
    is_active: boolean;
    actualFile?: File;
  }) => {
    try {
      if (editingCategory) {
        await updateMutation.mutateAsync({
          id: editingCategory.id,
          name: values.name,
          title_ar: values.title_ar,
          slug: values.slug,
          description: values.description,
          is_active: values.is_active,
          imageFile: values.actualFile,
          currentImageUrl: editingCategory.image_url,
        });
        toast.success(t("common.saveSuccess"));
      } else {
        await createMutation.mutateAsync({
          name: values.name,
          title_ar: values.title_ar,
          slug: values.slug,
          description: values.description,
          is_active: values.is_active,
          imageFile: values.actualFile,
        });
        toast.success(t("common.createSuccess"));
      }
      setDialogOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("common.saveError"));
    }
  };

  return (
    <div className="w-full space-y-5">
      <PageHeader
        title={t("categories.title") || "Categories"}
        description={
          t("categories.description") || "Manage your product categories"
        }
      >
        <Button onClick={openCreate} className="rounded-xl shadow-sm">
          <Plus className="size-4 mr-1.5" />
          {t("categories.addCategory")}
        </Button>
      </PageHeader>

      {/* Loading must not look like "no categories" (the empty state used to flash first). */}
      {isLoading ? (
        <div className="surface-premium overflow-hidden rounded-2xl border border-border/50 bg-card shadow-sm">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-4 border-b border-border/40 px-5 py-4 last:border-0">
              <Skeleton className="size-12 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-24" />
              </div>
              <Skeleton className="h-6 w-28 rounded-full" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <EmptyState icon={FolderTree} title={t("categories.loadError")} description="">
          <Button variant="outline" className="rounded-xl" onClick={() => refetch()}>
            {t("common.retry")}
          </Button>
        </EmptyState>
      ) : categories.length === 0 ? (
        <EmptyState
          icon={FolderTree}
          title={t("categories.noCategories")}
          description={t("categories.noCategoriesDescription")}
        >
          <Button variant="outline" className="rounded-xl" onClick={openCreate}>
            <Plus className="size-4 mr-1" />
            {t("categories.createFirstCategory")}
          </Button>
        </EmptyState>
      ) : (
        <div className="surface-premium overflow-hidden rounded-2xl border border-border/50 shadow-sm bg-card">
          <ul className="divide-y divide-border/40">
            {categories.map((c) => (
              <CategoryRow
                key={c.id}
                category={c}
                productCount={productCountMap[c.id] || 0}
                isPending={isPending}
                onEdit={openEdit}
                onDelete={tryDelete}
                onToggleActive={handleToggleActive}
              />
            ))}
          </ul>
        </div>
      )}

      <CategoryDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingCategory={editingCategory}
        isPending={isPending}
        onSubmitAction={handleDialogSubmit}
      />

      <DeleteDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={confirmDelete}
        isPending={isPending}
        title={t("categories.deleteCategory")}
        description={t("categories.confirmDelete")}
      />
    </div>
  );
}
