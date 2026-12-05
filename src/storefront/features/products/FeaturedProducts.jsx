import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { useSectionT } from "@/storefront/providers/SectionContent";

import { useFeaturedProducts } from "./useFeaturedProducts";
import ProductItem from "./ProductItem";
import { Link } from "@/storefront/lib/router";
import { Reveal, SectionHeading } from "@/storefront/components/experience/Reveal";

function FeaturedProducts() {
  const t = useSectionT();
  const { isLoading, data: products, error } = useFeaturedProducts(8);

  // Hide the whole section when there is nothing to feature.
  if (error || (!isLoading && !products?.length)) return null;

  return (
    <section className="bg-canvas overflow-hidden py-28">
      <div className="container mx-auto px-6 lg:px-8">
        <div className="mb-16 flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
          <SectionHeading align="start" eyebrow={t("home.bestChoices")} title={t("home.featuredProducts")} />
          <Reveal delay={0.2}>
            <Link
              to="/products"
              className="group text-foreground hover:text-primary inline-flex items-center gap-3 text-sm font-bold tracking-[0.2em] uppercase transition-colors"
            >
              {t("home.exploreAll")}
              <span className="border-foreground/20 group-hover:border-primary group-hover:bg-primary group-hover:text-ivory flex size-11 items-center justify-center rounded-full border transition-all duration-500">
                <ArrowRightIcon className="size-4 rtl:rotate-180" />
              </span>
            </Link>
          </Reveal>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-surface aspect-[3/4] animate-pulse rounded-[1.75rem]" />
            ))}
          </div>
        ) : (
          <Reveal y={60} className="product-carousel-container">
            <Swiper
              modules={[Navigation, Pagination]}
              spaceBetween={24}
              slidesPerView={1.15}
              navigation
              pagination={{ clickable: true }}
              breakpoints={{
                640: { slidesPerView: 2 },
                1024: { slidesPerView: 3 },
                1280: { slidesPerView: 4 },
              }}
              className="pb-14!"
            >
              {products?.map((product) => (
                <SwiperSlide key={product.id} className="h-auto!">
                  <ProductItem product={product} />
                </SwiperSlide>
              ))}
            </Swiper>
          </Reveal>
        )}
      </div>
    </section>
  );
}

export default FeaturedProducts;
