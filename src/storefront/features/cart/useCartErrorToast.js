import { useTranslation } from "react-i18next";
import { toast } from "sonner";

const KNOWN = ["outOfStock", "notFound", "invalid", "chooseOptions"];

/** Toast for a failed cart Server Action (`AppError.code` = outOfStock | notFound | invalid). */
export function useCartErrorToast() {
  const { t } = useTranslation();
  return (error) => {
    const code = KNOWN.includes(error?.code) ? error.code : "failed";
    toast.error(t(`cart.errors.${code}`));
  };
}
