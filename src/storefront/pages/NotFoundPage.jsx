"use client";

import { useTranslation } from "react-i18next";
import { Link } from "@/storefront/lib/router";
import { BrandMark } from "@/storefront/ui/Logo";

function NotFoundPage({ title = "", message = "", linkTo = "/", linkLabel = "" }) {
  const { t } = useTranslation();

  return (
    <div className="grain bg-ink text-ivory relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-24">
      <div className="bg-gold/15 absolute top-1/2 left-1/2 size-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[150px]" />
      <div className="relative flex flex-col items-center text-center">
        <div className="flex items-center gap-4 sm:gap-6" dir="ltr">
          <span className="font-latin text-gold-gradient text-[8rem] leading-none font-medium sm:text-[11rem]">4</span>
          <BrandMark animated className="w-20 sm:w-28" />
          <span className="font-latin text-gold-gradient text-[8rem] leading-none font-medium sm:text-[11rem]">4</span>
        </div>
        <h1 className="font-display mt-10 text-4xl font-medium sm:text-5xl">
          {title || t("notFound.title")}
        </h1>
        <p className="text-ivory/60 mt-4 max-w-md text-lg">{message || t("notFound.message")}</p>
        <Link
          to={linkTo}
          className="bg-gold text-ink hover:bg-gold-soft mt-10 rounded-full px-9 py-4 text-sm font-bold tracking-[0.2em] uppercase transition-colors duration-500"
        >
          {linkLabel || t("notFound.backHome")}
        </Link>
      </div>
    </div>
  );
}

export default NotFoundPage;
