import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { useOutsideClick } from "@/storefront/hooks/useOutsideClick";
import { useNavigate, useSearchParams } from "@/storefront/lib/router";
import { useProducts } from "@/storefront/features/products/useProducts";

import { useTranslation } from "react-i18next";
import type { ProductView } from "@/storefront/types/commerce";
import { productName } from "@/storefront/lib/utils";

function SearchBar() {
  const { t, i18n } = useTranslation();
  const { data: products } = useProducts();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [searchOpen, setSearchOpen] = useState(false);
  const urlQuery = searchParams.get("search") || "";
  const [query, setQuery] = useState(urlQuery);
  const [syncedUrlQuery, setSyncedUrlQuery] = useState(urlQuery);

  // Keep the input in sync when the URL search changes (adjust state during
  // render instead of an effect).
  if (urlQuery !== syncedUrlQuery) {
    setSyncedUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

  const suggestions = useMemo<ProductView[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return ((products as ProductView[] | undefined) ?? [])
      .filter((product) =>
        [product.name, product.nameAr].some((n) => n?.toLowerCase().includes(q)),
      )
      .slice(0, 6);
  }, [query, products]);

  const close = () => setSearchOpen(false);

  const ref = useOutsideClick(close);

  function handleSelect(title: string) {
    navigate(`/products?search=${encodeURIComponent(title)}`);
    close();
  }

  return (
    <motion.div
      className="nav-pill border-line bg-background/85 focus-within:border-gold relative flex items-center rounded-full border backdrop-blur transition-colors"
      animate={{ width: searchOpen ? "280px" : "44px" }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      ref={ref as React.RefObject<HTMLDivElement>}
    >
      <button
        onClick={() => setSearchOpen(!searchOpen)}
        className="hover:text-primary text-foreground/70 z-10 flex size-11 shrink-0 items-center justify-center transition-colors"
      >
        <MagnifyingGlassIcon className="size-5" />
      </button>

      <AnimatePresence>
        {searchOpen && (
          <motion.input
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="absolute inset-y-0 start-11 end-4 bg-transparent text-foreground placeholder:text-muted/70 text-sm focus:outline-none"
            placeholder={t("products.search")}
            aria-label={t("products.search")}
            autoFocus
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {searchOpen && suggestions.length > 0 && (
          <motion.ul
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute start-0 end-0 top-14 z-50 overflow-hidden border-line bg-popover rounded-2xl border shadow-[0_30px_60px_-20px_rgba(23,19,14,0.3)]"
          >
            {suggestions.map((item) => (
              <li
                key={item.id}
                onClick={() => handleSelect(productName(item, i18n.language))}
                className="flex cursor-pointer items-center gap-3 px-4 py-3 text-foreground/80 hover:bg-canvas hover:text-primary text-sm transition-colors"
              >
                <MagnifyingGlassIcon className="text-gold size-4 shrink-0" />
                <span className="truncate">{productName(item, i18n.language)}</span>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default SearchBar;
