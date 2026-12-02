"use client";

import { useTranslations } from "next-intl";
import { Loader2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface DeleteDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isPending: boolean;
  title?: string;
  description?: string;
}

export function DeleteDialog({
  isOpen,
  onClose,
  onConfirm,
  isPending,
  title,
  description,
}: DeleteDialogProps) {
  const t = useTranslations();

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => !isPending && !open && onClose()}
    >
      <DialogContent className="max-w-sm border-border/60 sm:rounded-2xl">
        <DialogHeader className="flex flex-col items-center text-center">
          <div className="size-10 rounded-full bg-destructive/10 flex items-center justify-center text-destructive mb-2">
            <AlertTriangle className="size-5" />
          </div>
          <DialogTitle className="text-xl font-bold">
            {title || t("common.deleteConfirmTitle") || "Confirm Delete"}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground text-sm pt-1">
            {description ||
              t("common.deleteConfirmDescription") ||
              "Are you sure you want to delete this item?"}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-0 mt-2">
          <Button
            type="button"
            variant="outline"
            className="rounded-xl flex-1"
            onClick={onClose}
            disabled={isPending}
          >
            {t("common.cancel") || "Cancel"}
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="rounded-xl flex-1 shadow-sm"
            onClick={onConfirm}
            disabled={isPending}
          >
            {isPending ? (
              <>
                <Loader2 className="size-4 mr-2 animate-spin" />
                {t("common.deleting") || "Deleting..."}
              </>
            ) : (
              t("common.delete") || "Delete"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
