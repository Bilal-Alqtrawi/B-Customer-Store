"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import {
  Activity,
  Bell,
  FileText,
  LayoutTemplate,
  Search,
  Store,
  Truck,
  LayoutDashboard,
  Package,
  ShoppingCart,
  Settings,
  Tags,
  User,
  Users,
} from "lucide-react";

import {
  Sidebar as SidebarRoot,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import { usePermission } from "@/hooks/use-permission";
import { AdminBrand } from "@/components/brand/AdminBrand";
import { useNewOrders } from "@/features/orders/live/new-orders-store";

const NAV = [
  {
    titleKey: "navigation.dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    permission: "dashboard:view",
  },
  {
    titleKey: "navigation.analytics",
    href: "/dashboard/analytics",
    icon: Activity,
    permission: "analytics:view",
  },
  {
    titleKey: "navigation.products",
    href: "/dashboard/products",
    icon: Package,
    permission: "products:view",
  },
  {
    titleKey: "navigation.categories",
    href: "/dashboard/categories",
    icon: Tags,
    permission: "categories:view",
  },
  {
    titleKey: "navigation.orders",
    href: "/dashboard/orders",
    icon: ShoppingCart,
    permission: "orders:view",
  },
  {
    titleKey: "navigation.customers",
    href: "/dashboard/customers",
    icon: Users,
    permission: "customers:view",
  },
  {
    titleKey: "navigation.activityLogs",
    href: "/dashboard/activity",
    icon: Activity,
    permission: "analytics:view",
  },
] as const;

/** Store content (Phase 11): what the public store shows. */
const STORE_NAV = [
  {
    titleKey: "navigation.storeLanding",
    href: "/dashboard/store/landing",
    icon: LayoutTemplate,
    permission: "store:view",
  },
  {
    titleKey: "navigation.storePages",
    href: "/dashboard/store/pages",
    icon: FileText,
    permission: "store:view",
  },
  {
    titleKey: "navigation.storeSettings",
    href: "/dashboard/store/settings",
    icon: Store,
    permission: "store:view",
  },
  {
    titleKey: "navigation.storeDelivery",
    href: "/dashboard/store/delivery",
    icon: Truck,
    permission: "store:view",
  },
  {
    titleKey: "navigation.storeSeo",
    href: "/dashboard/store/seo",
    icon: Search,
    permission: "store:view",
  },
] as const;

const ADMIN_NAV = [
  {
    titleKey: "navigation.profile",
    href: "/dashboard/profile",
    icon: User,
    permission: "profile:view",
  },
  {
    titleKey: "navigation.notifications",
    href: "/dashboard/notifications",
    icon: Bell,
    permission: "notifications:view",
  },
  {
    titleKey: "navigation.settings",
    href: "/dashboard/settings",
    icon: Settings,
    permission: "settings:view",
  },
] as const;

function isNavActive(pathname: string | null, href: string) {
  const p = pathname ?? "";
  if (href === "/dashboard") {
    return p === "/dashboard" || p === "/dashboard/";
  }
  return p === href || p.startsWith(`${href}/`);
}

export default function Sidebar() {
  const locale = useLocale();
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  const t = useTranslations();
  const canViewSettings = usePermission("settings:view");
  const canViewProfile = usePermission("profile:view");
  const canViewNotifications = usePermission("notifications:view");
  const canViewDashboard = usePermission("dashboard:view");
  const canViewAnalytics = usePermission("analytics:view");
  const canViewProducts = usePermission("products:view");
  const canViewCategories = usePermission("categories:view");
  const canViewOrders = usePermission("orders:view");
  const canViewCustomers = usePermission("customers:view");
  const canViewStore = usePermission("store:view");
  const newOrders = useNewOrders((s) => s.count);

  const permissionsMap = {
    "settings:view": canViewSettings,
    "profile:view": canViewProfile,
    "notifications:view": canViewNotifications,
    "dashboard:view": canViewDashboard,
    "analytics:view": canViewAnalytics,
    "products:view": canViewProducts,
    "categories:view": canViewCategories,
    "orders:view": canViewOrders,
    "customers:view": canViewCustomers,
    "store:view": canViewStore,
  } as const;

  const closeMobile = () => {
    if (isMobile) setOpenMobile(false);
  };

  const createLocalizedHref = (href: string) => {
    return `/${locale}${href}`;
  };

  return (
    <SidebarRoot
      variant="inset"
      collapsible="icon"
      side={locale === "ar" ? "right" : "left"}
    >
      <SidebarHeader className="gap-3 border-b border-sidebar-border/80 px-4 py-5">
        <Link
          href={createLocalizedHref("/dashboard")}
          onClick={closeMobile}
          className="flex items-center gap-3 rounded-xl outline-none ring-sidebar-ring transition-[transform,box-shadow] hover:scale-[1.01] focus-visible:ring-2"
        >
          <AdminBrand
            subtitle={t("common.controlPanel")}
            className="text-sidebar-foreground"
            wordmarkClassName="group-data-[collapsible=icon]:hidden"
          />
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-2 py-4 overflow-x-hidden">
        <SidebarGroup>
          <SidebarGroupLabel className="px-2 text-[11px] font-semibold uppercase tracking-[0.25em] text-gold/70">
            {t("common.menu")}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">
              {NAV.filter((item) => permissionsMap[item.permission]).map(
                (item) => {
                  const active = isNavActive(pathname, item.href);
                  const Icon = item.icon;
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={t(item.titleKey)}
                        className="h-10 rounded-lg px-3 text-sidebar-foreground/75 transition-[background-color,box-shadow,color] duration-200 hover:text-sidebar-foreground data-[active=true]:bg-sidebar-accent data-[active=true]:text-gold data-[active=true]:shadow-[inset_2px_0_0_var(--gold)] rtl:data-[active=true]:shadow-[inset_-2px_0_0_var(--gold)]"
                      >
                        <Link
                          href={createLocalizedHref(item.href)}
                          onClick={closeMobile}
                        >
                          <Icon className="size-4 shrink-0" aria-hidden />
                          <span>{t(item.titleKey)}</span>
                        </Link>
                      </SidebarMenuButton>
                      {item.href === "/dashboard/orders" && newOrders > 0 && (
                        <SidebarMenuBadge
                          aria-label={t("orders.live.badge", { count: newOrders })}
                          className="rtl:right-auto rtl:left-1 rounded-full bg-gold text-ink peer-hover/menu-button:text-ink peer-data-[active=true]/menu-button:text-ink"
                        >
                          {newOrders > 99 ? "99+" : newOrders}
                        </SidebarMenuBadge>
                      )}
                    </SidebarMenuItem>
                  );
                },
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {canViewStore && (
          <>
            <SidebarSeparator />

            <SidebarGroup>
              <SidebarGroupLabel className="px-2 text-[11px] font-semibold uppercase tracking-[0.25em] text-gold/70">
                {t("navigation.store")}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-0.5">
                  {STORE_NAV.filter(
                    (item) => permissionsMap[item.permission],
                  ).map((item) => {
                    const active = isNavActive(pathname, item.href);
                    const Icon = item.icon;
                    return (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton
                          asChild
                          isActive={active}
                          tooltip={t(item.titleKey)}
                          className="h-10 rounded-lg px-3 text-sidebar-foreground/75 transition-[background-color,box-shadow,color] duration-200 hover:text-sidebar-foreground data-[active=true]:bg-sidebar-accent data-[active=true]:text-gold data-[active=true]:shadow-[inset_2px_0_0_var(--gold)] rtl:data-[active=true]:shadow-[inset_-2px_0_0_var(--gold)]"
                        >
                          <Link
                            href={createLocalizedHref(item.href)}
                            onClick={closeMobile}
                          >
                            <Icon className="size-4 shrink-0" aria-hidden />
                            <span>{t(item.titleKey)}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </>
        )}

        <SidebarSeparator />

        <SidebarGroup>
          <SidebarGroupLabel className="px-2 text-[11px] font-semibold uppercase tracking-[0.25em] text-gold/70">
            {t("common.admin")}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">
              {ADMIN_NAV.filter((item) => permissionsMap[item.permission]).map(
                (item) => {
                  const active = isNavActive(pathname, item.href);
                  const Icon = item.icon;
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={t(item.titleKey)}
                        className="h-10 rounded-lg px-3 text-sidebar-foreground/75 transition-[background-color,box-shadow,color] duration-200 hover:text-sidebar-foreground data-[active=true]:bg-sidebar-accent data-[active=true]:text-gold data-[active=true]:shadow-[inset_2px_0_0_var(--gold)] rtl:data-[active=true]:shadow-[inset_-2px_0_0_var(--gold)]"
                      >
                        <Link
                          href={createLocalizedHref(item.href)}
                          onClick={closeMobile}
                        >
                          <Icon className="size-4 shrink-0" aria-hidden />
                          <span>{t(item.titleKey)}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                },
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarRail
        aria-label={t("topbar.toggleSidebar")}
        title={t("topbar.toggleSidebar")}
      />
    </SidebarRoot>
  );
}
