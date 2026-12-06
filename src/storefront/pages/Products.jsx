"use client";

import { useState, useMemo, memo, useCallback, startTransition } from "react";
import { useProducts } from "../features/products/useProducts";
import { useCategories } from "../features/products/useCategories";
import Error from "../ui/Error";
import ProductItem from "../features/products/ProductItem";
import { MagnifyingGlassIcon, FunnelIcon } from "@heroicons/react/24/outline";
import FilterModal from "../ui/FilterModal";
import ProductCarousel from "../features/products/ProductCarousel";
import { useSearchParams } from "@/storefront/lib/router";
import { categoryTitle } from "@/storefront/lib/utils";
import NoResult from "../ui/NoResult";
import { useTranslation } from "react-i18next";
import Loading from "../ui/Loading";
import LoadMore from "../features/products/LoadMore";

/** Cards rendered per batch. Rendering the whole catalogue at once (100+ cards, 2000+ nodes)
 *  froze weak phones; more batches load as the user nears the end. */
const PAGE_SIZE = 12;

const sortByMap = {
  relevance: "newest",
  newest: "newest",
  "price-low": "price_asc",
  "price-high": "price_desc",
  rating: "rating",
  name: "name",
};

const MemoProductItem = memo(ProductItem);

function numberParam(value) {
  if (value === null || value === "") return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { t, i18n } = useTranslation();

  const category = searchParams.get("category") || "all";
  const sortParam = searchParams.get("sortBy") || "relevance";
  const minParam = numberParam(searchParams.get("minPrice"));
  const maxParam = numberParam(searchParams.get("maxPrice"));

  const [query, setQuery] = useState(searchParams.get("search") || "");
  const [viewMode, setViewMode] = useState("grid");
  const [priceRange, setPriceRange] = useState([0, 1000]);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const { categories } = useCategories();
  const { data: allProducts = [] } = useProducts({ category: "all" });

  const { minPrice, maxPrice } = useMemo(() => {
    if (!allProducts.length) return { minPrice: 0, maxPrice: 1000 };
    const prices = allProducts.map((p) => p.price);
    return {
      minPrice: Math.floor(Math.min(...prices)),
      maxPrice: Math.ceil(Math.max(...prices)),
    };
  }, [allProducts]);

  const {
    isLoading,
    error,
    refetch,
    data: products = [],
  } = useProducts({
    category: category === "all" ? undefined : category,
    search: query.length >= 2 ? query : undefined,
    sortBy: sortByMap[sortParam] || "newest",
    minPrice: minParam,
    maxPrice: maxParam,
  });

  // Sync local state when the URL or the price bounds change (render-time
  // adjustment instead of an effect, see react.dev "you might not need an effect").
  const searchParam = searchParams.get("search") || "";
  const [syncedSearch, setSyncedSearch] = useState(searchParam);
  if (searchParam !== syncedSearch) {
    setSyncedSearch(searchParam);
    setQuery(searchParam);
  }

  const rangeKey = `${minParam ?? minPrice}:${maxParam ?? maxPrice}`;
  const [syncedRange, setSyncedRange] = useState(null);
  if (maxPrice > 0 && rangeKey !== syncedRange) {
    setSyncedRange(rangeKey);
    setPriceRange([minParam ?? minPrice, maxParam ?? maxPrice]);
  }

  const handleCategoryClick = (cat) => {
    const params = new URLSearchParams(searchParams);
    if (cat === "all") params.delete("category");
    else params.set("category", cat);
    setSearchParams(params);
  };

  const handleSortChange = (value) => {
    const params = new URLSearchParams(searchParams);
    params.set("sortBy", value);
    setSearchParams(params);
  };

  // Back to the first batch whenever the filters change (render-time reset, no effect).
  const listKey = [category, sortParam, minParam, maxParam, query].join("|");
  const [shown, setShown] = useState({ key: listKey, count: PAGE_SIZE });
  const visibleCount = shown.key === listKey ? shown.count : PAGE_SIZE;
  if (shown.key !== listKey) setShown({ key: listKey, count: PAGE_SIZE });
  // A transition: React renders the next batch in small slices, so scrolling never freezes.
  const showMore = useCallback(
    () => startTransition(() => setShown((s) => ({ key: s.key, count: s.count + PAGE_SIZE }))),
    [],
  );

  const activeCategory = categories.find((c) => c.slug === category);

  let content;
  if (isLoading) {
    content = <Loading count={8} />;
  } else if (error) {
    content = <Error message={t("products.loadError")} onRetry={refetch} />;
  } else if (products.length === 0) {
    content = <NoResult />;
  } else {
    content = (
      // No `layout` / AnimatePresence here: layout animations measure every card on each
      // filter change, a long main-thread freeze on weak phones. Cards just fade in.
      <div
        className={
          viewMode === "grid"
            ? "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            : "flex flex-col gap-4"
        }
      >
        {products.slice(0, visibleCount).map((product) => (
          <div key={product.id} className="card-in">
            <MemoProductItem product={product} />
          </div>
        ))}
      </div>
    );
    if (products.length > visibleCount) {
      content = (
        <>
          {content}
          <LoadMore onMore={showMore} remaining={products.length - visibleCount} />
        </>
      );
    }
  }

  return (
    <div className="bg-background min-h-screen">
      {allProducts.length > 0 && (
        <ProductCarousel products={allProducts.slice(0, 8)} />
      )}

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-foreground text-3xl font-bold">
            {activeCategory ? categoryTitle(activeCategory, i18n.language) : t("products.title")}
          </h1>

          <div className="flex items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <MagnifyingGlassIcon className="absolute start-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("products.searchPlaceholder")}
                aria-label={t("products.searchPlaceholder")}
                className="focus:ring-primary w-full rounded-lg border border-gray-200 py-2 ps-10 pe-4 focus:ring-2 focus:outline-none"
              />
            </div>
            <button
              onClick={() => setIsFilterOpen(true)}
              className="hover:bg-primary/10 flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2"
            >
              <FunnelIcon className="h-5 w-5" />
              {t("products.filter")}
            </button>
          </div>
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          {[{ slug: "all", name: t("products.allCategories") }, ...categories].map(
            (cat) => (
              <button
                key={cat.slug}
                onClick={() => handleCategoryClick(cat.slug)}
                aria-pressed={category === cat.slug}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  category === cat.slug
                    ? "bg-primary text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {categoryTitle(cat, i18n.language)}
              </button>
            ),
          )}
        </div>

        <div className="mb-4 flex items-center justify-between">
          <p className="text-muted text-sm" aria-live="polite">
            {isLoading ? "" : `${products.length} ${t("products.results")}`}
          </p>
          <select
            value={sortParam}
            onChange={(e) => handleSortChange(e.target.value)}
            aria-label={t("products.sortBy")}
            className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm"
          >
            <option value="relevance">{t("products.sortRelevance")}</option>
            <option value="price-low">{t("products.sortPriceLow")}</option>
            <option value="price-high">{t("products.sortPriceHigh")}</option>
            <option value="rating">{t("products.sortRating")}</option>
          </select>
        </div>

        {content}
      </div>

      <FilterModal
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        sortBy={sortParam}
        onSelectSort={handleSortChange}
        categories={categories}
        selectedCategory={category}
        onCategoryClick={handleCategoryClick}
        priceRange={priceRange}
        setPriceRange={setPriceRange}
        minPrice={minPrice}
        maxPrice={maxPrice}
        viewMode={viewMode}
        setViewMode={setViewMode}
      />
    </div>
  );
}

export default Products;
