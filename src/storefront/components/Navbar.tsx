import { Suspense, useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "@/storefront/lib/router";
import StoreLogo from "@/storefront/ui/StoreLogo";
import AnnouncementBar from "./AnnouncementBar";
import { useStoreSettings } from "@/storefront/providers/StoreSettingsProvider";
import { storeName } from "@/storefront/lib/store-settings";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from "motion/react";
import SearchBar from "./SearchBar";

/** SearchBar reads the URL query (useSearchParams), so only it waits behind Suspense, not the whole navbar. */
function NavSearch() {
  return (
    <Suspense fallback={<div className="nav-pill border-line size-11 shrink-0 rounded-full border" />}>
      <SearchBar />
    </Suspense>
  );
}
import {
  ChevronRightIcon,
  ClipboardDocumentListIcon,
  HeartIcon,
  HomeIcon,
  ShoppingBagIcon,
  Squares2X2Icon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { useCart } from "../features/cart/useCart";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";
import { cn } from "@/storefront/lib/cn";
import { useBodyScrollLock } from "../hooks/useBodyScrollLock";
import { CART_ADDED_EVENT } from "../features/cart/useCartAddedFeedback";
import { EASE_LUXE } from "./experience/Reveal";

const LINKS = [
  { to: "/", labelKey: "navbar.home" },
  { to: "/products", labelKey: "navbar.products" },
  { to: "/wishlist", labelKey: "navbar.wishlist" },
  { to: "/orders", labelKey: "navbar.orders" },
];

const LINK_ICONS: Record<string, typeof HomeIcon> = {
  "/": HomeIcon,
  "/products": Squares2X2Icon,
  "/wishlist": HeartIcon,
  "/orders": ClipboardDocumentListIcon,
};

function Navbar() {
  const { itemCount } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";

  const [hidden, setHidden] = useState(false);
  // Bumped on every "added to cart": re-keys the badge so it pulses, and shows the navbar.
  const [cartPulse, setCartPulse] = useState(0);
  useEffect(() => {
    const onAdded = () => {
      setHidden(false);
      setCartPulse((n) => n + 1);
    };
    window.addEventListener(CART_ADDED_EVENT, onAdded);
    return () => window.removeEventListener(CART_ADDED_EVENT, onAdded);
  }, []);
  const [atTop, setAtTop] = useState(true);
  const { scrollY } = useScroll();
  const location = useLocation();

  // Transparent with light text while sitting over the dark home hero.
  const overHero = location.pathname === "/" && atTop && !menuOpen;
  const links = LINKS;

  useMotionValueEvent(scrollY, "change", (latest) => {
    const previous = scrollY.getPrevious() ?? 0;
    setHidden(latest > previous && latest > 150);
    setAtTop(latest < 40);
  });

  // Hash links (e.g. "/#aboutUs") scroll to their section.
  useEffect(() => {
    if (!location.hash) return;
    document.querySelector(location.hash)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [location]);

  const isActive = (path: string) => location.pathname === path;
  const settings = useStoreSettings();
  const siteName = storeName(settings, i18n.language);

  // Drawer: lock the page behind it, close on Escape and when the route changes.
  useBodyScrollLock(menuOpen);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);
  const [menuPath, setMenuPath] = useState(location.pathname);
  if (menuPath !== location.pathname) {
    setMenuPath(location.pathname);
    if (menuOpen) setMenuOpen(false);
  }

  const cartAction = (
    <NavLink
      to="/cart"
      onClick={() => setMenuOpen(false)}
      aria-label={t("navbar.cartWithCount", { count: itemCount })}
      className={cn(
        "relative inline-flex items-center gap-2 rounded-full px-3.5 py-2.5 sm:px-5 text-xs font-bold tracking-[0.18em] uppercase transition-colors duration-500",
        overHero
          ? "bg-gold text-ink hover:bg-gold-soft"
          : "bg-ink text-ivory hover:bg-primary",
      )}
    >
      <ShoppingBagIcon className="size-4" aria-hidden />
      <span className="hidden sm:inline">{t("navbar.cart")}</span>
      {itemCount > 0 && (
        <motion.span
          key={cartPulse}
          initial={cartPulse ? { scale: 1.8 } : false}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 420, damping: 14 }}
          className={cn(
            "flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[0.65rem] tracking-normal",
            overHero ? "bg-ink text-gold" : "bg-gold text-ink",
          )}
        >
          {itemCount > 99 ? "99+" : itemCount}
        </motion.span>
      )}
    </NavLink>
  );

  return (
    <>
    <motion.nav
      variants={{ visible: { y: 0 }, hidden: { y: "-100%" } }}
      animate={hidden && !menuOpen ? "hidden" : "visible"}
      transition={{ duration: 0.5, ease: EASE_LUXE }}
      className={cn(
        "fixed inset-x-0 top-0 z-50 h-[calc(5rem+var(--bar-h,0px))] w-full transition-[background-color,border-color,box-shadow] duration-500",
        overHero
          ? "border-b border-transparent bg-transparent"
          : // Phones: a solid bar. A backdrop blur on a fixed bar re-blurs the page under it on
            // every scroll frame, the main source of scroll lag on weak phones.
            "border-line/70 bg-background/[0.97] border-b shadow-[0_10px_40px_-20px_rgba(23,19,14,0.25)] md:bg-background/80 md:backdrop-blur-xl",
      )}
    >
      <AnnouncementBar />
      <div className="container mx-auto flex h-20 items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" aria-label={siteName} className="group flex shrink-0 items-center">
          <StoreLogo onDark={overHero} />
        </Link>

        <ul className="hidden items-center gap-1 lg:flex">
          {links.map((link) => (
            <li key={link.to}>
              <NavLink
                to={link.to}
                className={cn(
                  "group relative px-3.5 py-2 text-[0.8rem] font-semibold tracking-[0.14em] uppercase transition-colors duration-300",
                  overHero
                    ? isActive(link.to)
                      ? "text-gold"
                      : "text-ivory/75 hover:text-ivory"
                    : isActive(link.to)
                      ? "text-primary"
                      : "text-foreground/70 hover:text-foreground",
                )}
              >
                {t(link.labelKey)}
                <span
                  className={cn(
                    "bg-gold absolute inset-x-3.5 -bottom-0.5 h-px origin-left transition-transform duration-500 ease-luxe rtl:origin-right",
                    isActive(link.to) ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
                  )}
                />
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2 sm:gap-3" data-on-dark={overHero || undefined}>
          <div className="hidden items-center gap-2 sm:flex sm:gap-3">
            <NavSearch />
            <LanguageSwitcher />
          </div>
          {cartAction}
          <button
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={t("navbar.toggleMenu")}
            className="relative flex size-11 items-center justify-center lg:hidden"
          >
            <span
              className={cn(
                "absolute h-px w-6 transition-all duration-500 ease-luxe",
                overHero ? "bg-ivory" : "bg-foreground",
                menuOpen ? "rotate-45" : "-translate-y-1",
              )}
            />
            <span
              className={cn(
                "absolute h-px transition-all duration-500 ease-luxe",
                overHero ? "bg-ivory" : "bg-foreground",
                menuOpen ? "w-6 -rotate-45" : "w-4 translate-x-1 translate-y-1 rtl:-translate-x-1",
              )}
            />
          </button>
        </div>
      </div>
    </motion.nav>

      {/* Mobile: side drawer from the start edge (right in Arabic). Sibling of <nav>: the nav's
          transform/backdrop-filter would otherwise trap `position: fixed` inside the header. */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              key="drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              onClick={() => setMenuOpen(false)}
              className="bg-ink/60 fixed inset-0 z-[60] lg:hidden"
              aria-hidden
            />
            <motion.aside
              key="drawer"
              id="mobile-menu"
              role="dialog"
              aria-modal="true"
              aria-label={t("navbar.toggleMenu")}
              initial={{ x: isRTL ? "100%" : "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: isRTL ? "100%" : "-100%" }}
              transition={{ duration: 0.45, ease: EASE_LUXE }}
              data-lenis-prevent
              className="bg-background fixed inset-y-0 start-0 z-[61] flex w-[86vw] max-w-sm flex-col shadow-2xl lg:hidden"
            >
              <div className="border-line flex h-20 shrink-0 items-center justify-between border-b px-5">
                <Link to="/" onClick={() => setMenuOpen(false)} aria-label={siteName}>
                  <StoreLogo />
                </Link>
                <button
                  onClick={() => setMenuOpen(false)}
                  aria-label={t("common.close")}
                  className="hover:bg-ink hover:text-ivory flex size-10 items-center justify-center rounded-full transition-colors"
                >
                  <XMarkIcon className="size-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">
                <div className="mb-5 flex items-center gap-3 sm:hidden">
                  <NavSearch />
                  <LanguageSwitcher />
                </div>

                <ul className="flex flex-col gap-1">
                  {links.map((link, i) => {
                    const Icon = LINK_ICONS[link.to];
                    const active = isActive(link.to);
                    return (
                      <motion.li
                        key={link.to}
                        initial={{ opacity: 0, x: isRTL ? 16 : -16 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.4, delay: 0.1 + i * 0.05, ease: EASE_LUXE }}
                      >
                        <NavLink
                          to={link.to}
                          onClick={() => setMenuOpen(false)}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "flex items-center gap-4 rounded-2xl px-4 py-3.5 text-base font-semibold transition-colors",
                            active ? "bg-ink text-ivory" : "text-foreground hover:bg-line-soft",
                          )}
                        >
                          {Icon && <Icon className={cn("size-5", active ? "text-gold" : "text-primary")} />}
                          <span className="flex-1">{t(link.labelKey)}</span>
                          <ChevronRightIcon className="size-4 opacity-50 rtl:rotate-180" />
                        </NavLink>
                      </motion.li>
                    );
                  })}
                </ul>
              </div>

              <div className="border-line shrink-0 border-t p-5">
                <NavLink
                  to="/cart"
                  onClick={() => setMenuOpen(false)}
                  className="bg-ink text-ivory hover:bg-primary flex items-center justify-center gap-3 rounded-full py-3.5 text-sm font-bold transition-colors"
                >
                  <ShoppingBagIcon className="size-5" />
                  {t("navbar.cart")}
                  {itemCount > 0 && (
                    <span className="bg-gold text-ink flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs">
                      {itemCount > 99 ? "99+" : itemCount}
                    </span>
                  )}
                </NavLink>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

export default Navbar;
