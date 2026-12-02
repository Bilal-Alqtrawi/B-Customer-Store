"use client";

import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import { useTranslation } from "react-i18next";
import Button from "./Button";

/**
 * Translated error state. `error` / `message` override the default text.
 * @param {{ error?: unknown, message?: string, title?: string, onRetry?: () => void }} props
 */
function Error({ error = null, message = "", title = "", onRetry = undefined }) {
  const { t } = useTranslation();
  const text =
    message || (typeof error === "string" ? error : null) || t("common.somethingWrongText");

  return (
    <div
      role="alert"
      className="col-span-full flex min-h-[40vh] flex-col items-center justify-center gap-3 rounded-lg bg-white p-8 text-center"
    >
      <ExclamationTriangleIcon className="size-12 text-red-500" />
      <h2 className="text-xl font-bold text-gray-800">
        {title || t("common.somethingWrong")}
      </h2>
      <p className="max-w-md text-gray-500">{text}</p>
      {onRetry && (
        <Button className="mt-2" onClick={onRetry}>
          {t("common.retry")}
        </Button>
      )}
    </div>
  );
}

export default Error;
