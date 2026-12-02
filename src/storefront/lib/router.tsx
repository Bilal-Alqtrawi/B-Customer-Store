"use client";

/**
 * Thin react-router-compatible layer on top of the Next.js App Router.
 * Store components keep writing `to="/products"`; the locale prefix is added here.
 */
import NextLink from "next/link";
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams as useNextSearchParams,
} from "next/navigation";
import {
  forwardRef,
  useCallback,
  useMemo,
  type ComponentProps,
  type ReactNode,
} from "react";

function useLocale(): string {
  const params = useParams<{ locale?: string }>();
  return params?.locale ?? "en";
}

function withLocale(locale: string, to: string): string {
  if (/^(https?:|mailto:|tel:|#)/.test(to)) return to;
  const path = to.startsWith("/") ? to : `/${to}`;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

function stripLocale(pathname: string, locale: string): string {
  const prefix = `/${locale}`;
  if (pathname === prefix) return "/";
  return pathname.startsWith(`${prefix}/`) ? pathname.slice(prefix.length) : pathname;
}

type LinkProps = Omit<ComponentProps<typeof NextLink>, "href"> & { to: string };

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { to, ...rest },
  ref,
) {
  const locale = useLocale();
  return <NextLink ref={ref} href={withLocale(locale, to)} {...rest} />;
});

type NavLinkProps = Omit<LinkProps, "className" | "children"> & {
  className?: string | ((s: { isActive: boolean }) => string);
  children?: ReactNode | ((s: { isActive: boolean }) => ReactNode);
  end?: boolean;
};

export const NavLink = forwardRef<HTMLAnchorElement, NavLinkProps>(
  function NavLink({ to, className, children, end, ...rest }, ref) {
    const locale = useLocale();
    const pathname = stripLocale(usePathname() ?? "/", locale);
    const target = to.split(/[?#]/)[0] || "/";
    const isActive =
      pathname === target || (!end && target !== "/" && pathname.startsWith(`${target}/`));
    return (
      <Link
        ref={ref}
        to={to}
        className={typeof className === "function" ? className({ isActive }) : className}
        {...rest}
      >
        {typeof children === "function" ? children({ isActive }) : children}
      </Link>
    );
  },
);

export function useNavigate() {
  const router = useRouter();
  const locale = useLocale();
  return useCallback(
    (to: string | number, opts?: { replace?: boolean }) => {
      if (typeof to === "number") {
        if (to < 0) router.back();
        else router.forward();
        return;
      }
      const href = withLocale(locale, to);
      // Lets RouteProgress show the loading line for programmatic navigation too.
      if (typeof window !== "undefined") window.dispatchEvent(new Event("bc:navstart"));
      if (opts?.replace) router.replace(href);
      else router.push(href);
    },
    [router, locale],
  );
}

export function useLocation() {
  const locale = useLocale();
  const pathname = stripLocale(usePathname() ?? "/", locale);
  // Not using useSearchParams here: it would force a Suspense boundary around the navbar.
  const search = typeof window !== "undefined" ? window.location.search : "";
  const hash = typeof window !== "undefined" ? window.location.hash : "";
  return useMemo(() => ({ pathname, search, hash }), [pathname, search, hash]);
}

export function useSearchParams(): [
  URLSearchParams,
  (next: URLSearchParams | string | Record<string, string>) => void,
] {
  const sp = useNextSearchParams();
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const current = useMemo(() => new URLSearchParams(sp?.toString() ?? ""), [sp]);
  const set = useCallback(
    (next: URLSearchParams | string | Record<string, string>) => {
      const qs = new URLSearchParams(next as never).toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname],
  );
  return [current, set];
}

export { useLocale };
