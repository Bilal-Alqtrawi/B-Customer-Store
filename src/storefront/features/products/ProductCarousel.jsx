"use client";

import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination } from "swiper/modules";
import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import { useTranslation } from "react-i18next";
import HorizontalProductCard from "./HorizontalProductCard";

import "swiper/css";
import "swiper/css/pagination";

const arrowClass =
  "border-line bg-background text-foreground hover:border-gold hover:bg-ink hover:text-ivory flex size-11 items-center justify-center rounded-full border transition-colors duration-300 disabled:pointer-events-none disabled:opacity-35";

/**
 * "Featured picks" strip at the top of the products page: own container + heading,
 * arrows in the heading row (they used to sit on top of the cards and their cart button).
 */
function ProductCarousel({ products }) {
  const { t, i18n } = useTranslation();
  const rtl = i18n.language === "ar";

  return (
    <section className="product-carousel-container mx-auto max-w-7xl px-4 pt-10 sm:px-6 sm:pt-14 lg:px-8">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <span className="text-primary flex items-center gap-3 text-xs font-semibold tracking-[0.3em] uppercase rtl:tracking-normal">
            <span className="bg-gold h-px w-8" />
            {t("products.featuredEyebrow")}
          </span>
          <h2 className="font-display text-foreground mt-2 text-3xl font-medium sm:text-4xl">
            {t("products.featuredTitle")}
          </h2>
        </div>
        <div className="hidden gap-2 sm:flex">
          <button type="button" className={`pc-prev ${arrowClass}`} aria-label={t("products.previous")}>
            <ChevronLeftIcon className="size-5 rtl:rotate-180" />
          </button>
          <button type="button" className={`pc-next ${arrowClass}`} aria-label={t("products.next")}>
            <ChevronRightIcon className="size-5 rtl:rotate-180" />
          </button>
        </div>
      </div>

      <Swiper
        key={rtl ? "rtl" : "ltr"}
        dir={rtl ? "rtl" : "ltr"}
        modules={[Navigation, Pagination]}
        spaceBetween={20}
        slidesPerView={1.08}
        navigation={{ prevEl: ".pc-prev", nextEl: ".pc-next" }}
        pagination={{ clickable: true }}
        className="w-full"
        breakpoints={{
          640: { slidesPerView: 1.3, spaceBetween: 20 },
          768: { slidesPerView: 2, spaceBetween: 24 },
        }}
      >
        {products.map((product) => (
          <SwiperSlide key={product.id} className="h-auto! pb-12">
            <HorizontalProductCard product={product} />
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}

export default ProductCarousel;
