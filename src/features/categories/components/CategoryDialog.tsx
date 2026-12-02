"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { z } from "zod";
import Image from "next/image";
import { Upload, X, Loader2 } from "lucide-react";
import type { Resolver } from "react-hook-form";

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
import { Switch } from "@/components/ui/switch";
import type { Category } from "@/types/commerce";
import { cn } from "@/lib/utils";
import { generateSlug } from "@/services/api/categories";
import { IMAGE_MIME_TYPES, MAX_IMAGE_BYTES, isAllowedImage } from "@/services/api/storage";

type FormValues = {
  name: string;
  title_ar: string;
  slug: string;
  description: string;
  is_active: boolean;
  imageFile?: FileList;
};

interface CategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingCategory: Category | null;
  isPending: boolean;
  onSubmitAction: (values: {
    name: string;
    title_ar: string;
    slug: string;
    description: string;
    is_active: boolean;
    actualFile?: File;
  }) => void;
}

export function CategoryDialog({
  open,
  onOpenChange,
  editingCategory,
  isPending,
  onSubmitAction,
}: CategoryDialogProps) {
  const t = useTranslations();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);

  const schema = useMemo(() => {
    return z.object({
      name: z
        .string()
        .min(1, t("categories.validation.nameRequired") || "Name is required"),
      title_ar: z.string().max(120),
      slug: z
        .string()
        .min(1, t("categories.validation.slugRequired") || "Slug is required")
        .regex(
          /^[a-z0-9\u0600-\u06FF_-]+$/,
          t("categories.validation.slugInvalid") || "Invalid slug format",
        ),
      description: z
        .string()
        .min(
          10,
          t("categories.validation.descriptionRequired") ||
            "Description must be at least 10 characters",
        ),
      is_active: z.boolean(),
      imageFile: z
        .custom<FileList | undefined>()
        .optional()
        .refine(
          (f) => !f?.[0] || isAllowedImage(f[0]),
          t("products.validation.imageType"),
        )
        .refine(
          (f) => !f?.[0] || f[0].size <= MAX_IMAGE_BYTES,
          t("products.validation.imageSize"),
        ),
    });
  }, [t]);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as Resolver<FormValues>,
    defaultValues: {
      name: "",
      title_ar: "",
      slug: "",
      description: "",
      is_active: true,
      imageFile: undefined,
    },
  });

  const {
    control,
    setValue,
    register,
    formState: { errors },
    handleSubmit,
    reset,
  } = form;

  const nameValue = useWatch({ control, name: "name" });
  const isActive = useWatch({ control, name: "is_active" });

  useEffect(() => {
    if (!editingCategory && nameValue) {
      setValue("slug", generateSlug(nameValue), { shouldValidate: true });
    }
  }, [nameValue, editingCategory, setValue]);

  useEffect(() => {
    if (open) {
      if (editingCategory) {
        setTimeout(() => {
          setPreviewUrl(editingCategory.image_url || null);
        }, 20);
        reset({
          name: editingCategory.name || "",
          title_ar: editingCategory.title_ar || "",
          slug: editingCategory.slug || "",
          description: editingCategory.description || "",
          is_active: editingCategory.is_active ?? true,
          imageFile: undefined,
        });
      } else {
        setTimeout(() => {
          setPreviewUrl(null);
        }, 20);
        reset({
          name: "",
          slug: "",
          description: "",
          is_active: true,
          imageFile: undefined,
        });
      }
    }
  }, [open, editingCategory, reset]);

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPending) {
      setTimeout(() => {
        setUploadProgress(15);
      }, 20);
      interval = setInterval(() => {
        setUploadProgress((prev) => (prev >= 90 ? 90 : prev + 10));
      }, 200);
    } else {
      setTimeout(() => {
        setUploadProgress(0);
      }, 20);
    }
    return () => clearInterval(interval);
  }, [isPending]);

  const removeSelectedImage = (e: React.MouseEvent) => {
    e.preventDefault();
    if (previewUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setValue("imageFile", undefined);
    setPreviewUrl(null);
  };

  const handleFormSubmit = handleSubmit((values) => {
    const fileList = values.imageFile as FileList | undefined;
    const actualFile =
      fileList && fileList.length > 0 ? fileList[0] : undefined;
    onSubmitAction({
      name: values.name,
      title_ar: values.title_ar,
      slug: values.slug,
      description: values.description,
      is_active: values.is_active,
      actualFile,
    });
  });

  return (
    <Dialog open={open} onOpenChange={(v) => !isPending && onOpenChange(v)}>
      <DialogContent className="max-w-md border-border/60 sm:rounded-2xl">
        <DialogHeader>
          <DialogTitle>
            {editingCategory
              ? t("categories.editCategory")
              : t("categories.addCategory")}
          </DialogTitle>
          <DialogDescription>
            {t("categories.nameHint") ||
              "Enter information for store layout categorization."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleFormSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="c-name">{t("categories.titleEn")}</Label>
            <Input
              id="c-name"
              className="rounded-xl"
              {...register("name")}
              disabled={isPending}
              autoFocus
            />
            {errors.name?.message && (
              <p className="text-destructive text-xs">{errors.name.message}</p>
            )}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="c-title-ar">{t("categories.titleAr")}</Label>
            <Input
              id="c-title-ar"
              dir="rtl"
              lang="ar"
              className="rounded-xl"
              {...register("title_ar")}
              disabled={isPending}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="c-slug">{t("common.slug") || "Slug"}</Label>
            <Input
              id="c-slug"
              className="rounded-xl"
              {...register("slug")}
              disabled={isPending}
              placeholder="e.g. action-toys"
            />
            {errors.slug?.message && (
              <p className="text-destructive text-xs">{errors.slug.message}</p>
            )}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="c-description">{t("common.description")}</Label>
            <Input
              id="c-description"
              className="rounded-xl"
              {...register("description")}
              disabled={isPending}
            />
            {errors.description?.message && (
              <p className="text-destructive text-xs">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between p-3 border border-border/60 rounded-xl bg-muted/10">
            <div className="space-y-0.5">
              <Label
                htmlFor="c-active"
                className="text-sm font-medium cursor-pointer"
              >
                {t("common.active") || "Active Status"}
              </Label>
              <p className="text-xs text-muted-foreground">
                {t("categories.activeHint") ||
                  "Visible to customers in the store."}
              </p>
            </div>
            <Switch
              id="c-active"
              checked={isActive}
              onCheckedChange={(checked) =>
                setValue("is_active", checked, { shouldValidate: true })
              }
              disabled={isPending}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="c-img">{t("categories.categoryImage")}</Label>
            {previewUrl ? (
              <div className="relative w-full h-36 border border-dashed rounded-xl overflow-hidden bg-muted flex items-center justify-center">
                <Image
                  src={previewUrl}
                  alt="Preview"
                  fill
                  className="object-contain p-2"
                  unoptimized
                />
                {!isPending && (
                  <Button
                    type="button"
                    size="icon"
                    variant="destructive"
                    className="absolute top-2 right-2 size-7 rounded-full shadow-md"
                    onClick={removeSelectedImage}
                  >
                    <X className="size-4" />
                  </Button>
                )}
              </div>
            ) : (
              <div className="relative flex items-center justify-center w-full">
                <label
                  className={cn(
                    "flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl cursor-pointer bg-muted/20 hover:bg-muted/40 border-border transition-colors",
                    isPending && "opacity-50 pointer-events-none",
                  )}
                >
                  <div className="flex flex-col items-center justify-center pt-4 pb-5 text-center px-4">
                    <Upload className="w-7 h-7 text-muted-foreground mb-1.5" />
                    <p className="text-xs text-muted-foreground">
                      <span className="font-semibold">
                        Click to upload banner
                      </span>{" "}
                      or drag file
                    </p>
                  </div>
                  <input
                    id="c-img"
                    type="file"
                    accept={IMAGE_MIME_TYPES.join(",")}
                    className="hidden"
                    disabled={isPending}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setValue("imageFile", e.target.files ?? undefined, {
                          shouldValidate: true,
                        });
                        setPreviewUrl(URL.createObjectURL(file));
                      }
                    }}
                  />
                </label>
              </div>
            )}

            {errors.imageFile?.message && (
              <p className="text-destructive text-xs">
                {String(errors.imageFile.message)}
              </p>
            )}

            {isPending && uploadProgress > 0 && (
              <div className="w-full space-y-1 mt-1">
                <div className="flex justify-between text-xs text-muted-foreground font-medium">
                  <span>Uploading...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300 ease-out"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 mt-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="submit"
              className="rounded-xl min-w-[100px]"
              disabled={isPending}
            >
              {isPending ? (
                <>
                  <Loader2 className="size-4 mr-2 animate-spin" />
                  {t("common.saving") || "Saving..."}
                </>
              ) : editingCategory ? (
                t("common.save")
              ) : (
                t("common.create")
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
