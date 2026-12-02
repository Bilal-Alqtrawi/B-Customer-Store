import { AnimatePresence, motion } from "motion/react";
import {
  XMarkIcon,
  Squares2X2Icon,
  ViewColumnsIcon,
} from "@heroicons/react/24/outline";
import Slider from "rc-slider";
import "rc-slider/assets/index.css";
import Button from "./Button";
import { useSearchParams } from "@/storefront/lib/router";
import { useBodyScrollLock } from "../hooks/useBodyScrollLock";
import { getRangeSliderStyles } from "@/storefront/lib/range-slider-styles";
import { categoryTitle, formatPrice } from "@/storefront/lib/utils";
import { useTranslation } from "react-i18next";

const modalVariants = {
  hidden: { y: "100%" },
  visible: {
    y: 0,
    transition: {
      type: "spring",
      damping: 30,
      stiffness: 250,
      staggerChildren: 0.05,
    },
  },
  exit: {
    y: "100%",
    transition: { duration: 0.2 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 260, damping: 20 },
  },
};

const sortOptions = [
  { value: "relevance", label: "products.sortRelevance" },
  { value: "price-low", label: "products.sortPriceLow" },
  { value: "price-high", label: "products.sortPriceHigh" },
  { value: "rating", label: "products.sortRating" },
];

function FilterModal({
  isOpen,
  onClose,
  sortBy,
  onSelectSort,
  viewMode,
  setViewMode,
  categories = [],
  selectedCategory = "all",
  onCategoryClick,
  priceRange,
  setPriceRange,
  minPrice,
  maxPrice,
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { t, i18n } = useTranslation();
  useBodyScrollLock(isOpen);

  const sortByValue = searchParams.get("sortBy") || sortBy;
  const category = selectedCategory;

  function handleApply() {
    const params = new URLSearchParams(searchParams);
    // Only keep the price params when they actually narrow the range.
    if (priceRange[0] > minPrice) params.set("minPrice", priceRange[0]);
    else params.delete("minPrice");
    if (priceRange[1] < maxPrice) params.set("maxPrice", priceRange[1]);
    else params.delete("maxPrice");
    setSearchParams(params);
    onClose();
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Background */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
          />
          {/* Filter Panale */}
          <motion.div
            variants={modalVariants}
            // initial={{ y: "100%" }}
            // animate={{ y: 0 }}
            // exit={{ y: "100%" }}
            initial="hidden"
            animate="visible"
            exit="exit"
            // transition={{ type: "tween", damping: 30, stiffness: 250 }}
            transition={{
              type: "keyframes",
              damping: 30,
            }}
            role="dialog"
            aria-modal="true"
            aria-label={t("filters.title")}
            className="fixed inset-x-0 bottom-0 z-50 flex h-[86vh] flex-col rounded-t-2xl bg-gray-50"
          >
            {/* Header */}
            <motion.div
              variants={itemVariants}
              className="flex items-center justify-between border-b p-4"
            >
              <h2 className="text-lg font-bold">{t("filters.title")}</h2>
              <button onClick={onClose} aria-label={t("common.close")}>
                <XMarkIcon className="size-6" />
              </button>
            </motion.div>

            {/* Content */}
            <div className="flex-grow overflow-y-auto p-4">
              <div className="mb-6">
                <h3 className="mb-3 font-semibold">{t("filters.viewAs")}</h3>
                <div className="flex w-full rounded-lg bg-gray-200 p-1">
                  <button
                    onClick={() => setViewMode("grid")}
                    aria-label={t("filters.grid")}
                    aria-pressed={viewMode === "grid"}
                    className={`flex-1 rounded-md p-2 text-sm font-semibold transition-colors ${viewMode === "grid" ? "bg-white text-gray-800 shadow-sm" : "bg-transparent text-gray-500"}`}
                  >
                    <Squares2X2Icon className="mx-auto h-5 w-5" />
                  </button>

                  <button
                    onClick={() => setViewMode("carousel")}
                    aria-label={t("filters.carousel")}
                    aria-pressed={viewMode === "carousel"}
                    className={`flex-1 rounded-md p-2 text-sm font-semibold transition-colors ${viewMode === "carousel" ? "bg-white text-gray-800 shadow-sm" : "bg-transparent text-gray-500"}`}
                  >
                    <ViewColumnsIcon className="mx-auto h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Sort */}
              <div className="mb-6">
                <h3 className="mb-3 font-semibold">{t("products.sortBy")}</h3>
                <div className="space-y-2">
                  {sortOptions.map((option) => (
                    <label
                      key={option.value}
                      className="flex items-center justify-between rounded-lg p-2 hover:bg-gray-100"
                    >
                      <span
                        className={
                          sortByValue === option.value
                            ? "text-primary font-bold"
                            : ""
                        }
                      >
                        {t(option.label)}
                      </span>
                      <input
                        type="radio"
                        name="sort"
                        value={option.value}
                        checked={sortByValue === option.value}
                        onChange={() => onSelectSort(option.value)}
                        className="text-primary focus:ring-primary h-4 w-4"
                      />
                    </label>
                  ))}
                </div>
              </div>

              {/* Categories */}
              <div className="mb-6">
                <h3 className="mb-3 font-semibold">
                  {t("products.category")}
                </h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    key="all-categories"
                    onClick={() => onCategoryClick("all")}
                    className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${category === "all" ? "bg-action text-white" : "bg-gray-200 text-gray-800"}`}
                  >
                    {t("products.allCategories")}
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.slug}
                      onClick={() => onCategoryClick(cat.slug)}
                      className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${category === cat.slug ? "bg-action text-white" : "bg-gray-200 text-gray-800"}`}
                    >
                      {categoryTitle(cat, i18n.language)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price */}
              <div className="mb-6">
                <h3 className="mb-3 font-semibold">
                  {t("filters.priceRange")}
                </h3>
                <div className="px-2">
                  <Slider
                    range
                    min={minPrice}
                    max={maxPrice}
                    value={priceRange}
                    onChange={(value) => setPriceRange(value)}
                    reverse={i18n.dir() === "rtl"}
                    {...getRangeSliderStyles()}
                  />
                </div>
                <div className="mt-2 flex justify-between text-sm text-gray-600">
                  <span>{formatPrice(priceRange[0])}</span>
                  <span>{formatPrice(priceRange[1])}</span>
                </div>
              </div>
            </div>

            <motion.div variants={itemVariants} className="border-t p-4">
              <Button onClick={handleApply} size="lg" className="w-full">
                {t("filters.apply")}
              </Button>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export default FilterModal;
