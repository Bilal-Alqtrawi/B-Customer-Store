"use client";

import { useRef, useState, type DragEvent } from "react";
import { ChevronLeft, ChevronRight, ImagePlus, Star, X } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import { PRODUCT_MAX_IMAGES, type GalleryImage } from "@/services/api/products";
import { IMAGE_MIME_TYPES, MAX_IMAGE_BYTES, isAllowedImage } from "@/services/api/storage";

const REORDER_TYPE = "application/x-gallery-index";

interface ProductGalleryFieldProps {
  value: GalleryImage[];
  onChange: (next: GalleryImage[]) => void;
  disabled?: boolean;
}

export function srcOf(img: GalleryImage) {
  return img.kind === "url" ? img.url : img.preview;
}

/** Frees the object URLs of new (unsaved) files. */
export function revokePreviews(images: GalleryImage[]) {
  for (const img of images) if (img.kind === "file") URL.revokeObjectURL(img.preview);
}

function move<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/**
 * Up to 4 images. Slot 1 is the cover (large 3x3 tile, the 3 others stack beside it). Add by click or drop,
 * reorder by dragging or with the arrow buttons, "star" sets the cover.
 */
export function ProductGalleryField({ value, onChange, disabled }: ProductGalleryFieldProps) {
  const t = useTranslations("products");
  const inputRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [dragOver, setDragOver] = useState<number | "zone" | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);

  const free = PRODUCT_MAX_IMAGES - value.length;

  function addFiles(files: FileList | File[]) {
    const list = Array.from(files);
    const problems: string[] = [];
    const accepted: GalleryImage[] = [];

    for (const file of list) {
      if (!isAllowedImage(file)) problems.push(`${file.name}: ${t("validation.imageType")}`);
      else if (file.size > MAX_IMAGE_BYTES) problems.push(`${file.name}: ${t("validation.imageSize")}`);
      else accepted.push({ kind: "file", id: crypto.randomUUID(), file, preview: "" });
    }

    const kept = accepted.slice(0, Math.max(free, 0));
    const skipped = accepted.length - kept.length;
    if (skipped > 0) problems.push(t("gallery.tooMany", { max: PRODUCT_MAX_IMAGES, count: skipped }));

    setErrors(problems);
    if (kept.length) {
      onChange([
        ...value,
        ...kept.map((k) => (k.kind === "file" ? { ...k, preview: URL.createObjectURL(k.file) } : k)),
      ]);
    }
  }

  function remove(index: number) {
    revokePreviews([value[index]]);
    onChange(value.filter((_, i) => i !== index));
    setErrors([]);
  }

  const reorder = (from: number, to: number) => {
    if (from === to || to < 0 || to >= value.length) return;
    onChange(move(value, from, to));
  };

  function onDrop(e: DragEvent, target: number | "zone") {
    e.preventDefault();
    setDragOver(null);
    if (disabled) return;
    const from = e.dataTransfer.getData(REORDER_TYPE);
    if (from !== "") {
      reorder(Number(from), target === "zone" ? value.length - 1 : Math.min(target, value.length - 1));
    } else if (e.dataTransfer.files?.length) {
      addFiles(e.dataTransfer.files);
    }
  }

  const dropProps = (target: number | "zone") => ({
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = e.dataTransfer.types.includes(REORDER_TYPE) ? "move" : "copy";
      if (dragOver !== target) setDragOver(target);
    },
    onDragLeave: () => setDragOver((d) => (d === target ? null : d)),
    onDrop: (e: DragEvent) => onDrop(e, target),
  });

  const openPicker = () => !disabled && free > 0 && inputRef.current?.click();

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 grid-rows-3 gap-2.5 sm:gap-3">
        {Array.from({ length: PRODUCT_MAX_IMAGES }).map((_, i) => {
          const img = value[i];
          const isCover = i === 0;
          const tile = cn(
            "relative overflow-hidden rounded-xl border transition-all",
            isCover ? "col-span-3 row-span-3" : "col-span-1 aspect-square",
          );

          if (!img) {
            const isNextFree = i === value.length;
            return (
              <button
                key={`empty-${i}`}
                type="button"
                onClick={openPicker}
                disabled={disabled || !isNextFree}
                {...dropProps("zone")}
                className={cn(
                  tile,
                  "flex flex-col items-center justify-center gap-1.5 border-dashed p-2 text-center",
                  isNextFree
                    ? "hover:border-[var(--gold)] hover:bg-muted/40 cursor-pointer"
                    : "bg-muted/20 cursor-default opacity-60",
                  dragOver === "zone" && isNextFree && "border-[var(--gold)] bg-muted/50 ring-2 ring-[var(--gold)]/30",
                )}
                aria-label={t("gallery.add")}
              >
                {isNextFree ? (
                  <>
                    <ImagePlus className={cn("text-muted-foreground", isCover ? "size-8" : "size-5")} />
                    <span className={cn("font-medium", isCover ? "text-sm" : "text-[11px] leading-tight")}>
                      {dragOver === "zone" ? t("gallery.drop") : t("gallery.add")}
                    </span>
                    {isCover && (
                      <span className="text-muted-foreground text-xs">{t("gallery.browse")}</span>
                    )}
                  </>
                ) : (
                  <span className="text-muted-foreground text-xs tabular-nums">{i + 1}</span>
                )}
                {isCover && (
                  <span className="bg-background/90 absolute start-2 top-2 rounded-full border px-2 py-0.5 text-[10px] font-semibold">
                    {t("gallery.cover")}
                  </span>
                )}
              </button>
            );
          }

          return (
            <div
              key={img.id}
              draggable={!disabled}
              onDragStart={(e) => {
                e.dataTransfer.setData(REORDER_TYPE, String(i));
                e.dataTransfer.effectAllowed = "move";
                setDragging(i);
              }}
              onDragEnd={() => {
                setDragging(null);
                setDragOver(null);
              }}
              {...dropProps(i)}
              className={cn(
                tile,
                "group bg-muted/30 cursor-grab active:cursor-grabbing",
                isCover && "ring-2 ring-[var(--gold)]/70",
                dragging === i && "opacity-40",
                dragOver === i && dragging !== i && "ring-2 ring-[var(--gold)] scale-[0.98]",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={srcOf(img)} alt="" draggable={false} className="size-full object-cover" />

              <div className="pointer-events-none absolute start-1.5 top-1.5 flex flex-wrap gap-1">
                {isCover && (
                  <span className="rounded-full bg-[var(--ink)] px-2 py-0.5 text-[10px] font-semibold text-white">
                    {t("gallery.cover")}
                  </span>
                )}
                {img.kind === "file" && (
                  <span className="bg-background/90 rounded-full px-2 py-0.5 text-[10px] font-semibold">
                    {t("gallery.new")}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => remove(i)}
                disabled={disabled}
                className="bg-background/90 hover:bg-destructive absolute end-1.5 top-1.5 rounded-full p-1 shadow-sm transition-colors hover:text-white"
                aria-label={t("gallery.remove")}
              >
                <X className="size-3.5" />
              </button>

              {/* Toolbar: visible on hover/focus (always on touch screens). */}
              <div className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-between gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                <div className="flex gap-1">
                  <IconBtn
                    label={t("gallery.moveEarlier")}
                    onClick={() => reorder(i, i - 1)}
                    disabled={disabled || i === 0}
                  >
                    <ChevronLeft className="size-3.5 rtl:rotate-180" />
                  </IconBtn>
                  <IconBtn
                    label={t("gallery.moveLater")}
                    onClick={() => reorder(i, i + 1)}
                    disabled={disabled || i === value.length - 1}
                  >
                    <ChevronRight className="size-3.5 rtl:rotate-180" />
                  </IconBtn>
                </div>
                {!isCover && (
                  <IconBtn label={t("gallery.makeCover")} onClick={() => reorder(i, 0)} disabled={disabled}>
                    <Star className="size-3.5" />
                  </IconBtn>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <input
        ref={inputRef}
        type="file"
        multiple
        hidden
        accept={IMAGE_MIME_TYPES.join(",")}
        onChange={(e) => {
          if (e.target.files) addFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <div className="text-muted-foreground flex flex-wrap items-start justify-between gap-x-4 gap-y-1 text-xs">
        <p className="max-w-md">
          {t("gallery.hint", { max: PRODUCT_MAX_IMAGES })} {t("imageHint")}
        </p>
        <span className="font-medium tabular-nums">
          {t("gallery.count", { count: value.length, max: PRODUCT_MAX_IMAGES })}
        </span>
      </div>
      {value.length === 0 && <p className="text-xs text-amber-600">{t("gallery.noImages")}</p>}
      {free === 0 && <p className="text-muted-foreground text-xs">{t("gallery.full")}</p>}
      {errors.map((msg) => (
        <p key={msg} className="text-destructive text-xs">
          {msg}
        </p>
      ))}
    </div>
  );
}

function IconBtn({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="bg-background/90 hover:bg-background rounded-full p-1 shadow-sm transition disabled:pointer-events-none disabled:opacity-30"
    >
      {children}
    </button>
  );
}
