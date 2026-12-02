"use client";

import Link from "next/link";
import { Bell, Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { ThemeToggle } from "./theme-toggle";
import { LanguageSelector } from "./LanguageSelector";
import { cn } from "@/lib/utils";
import { useUser } from "@/hooks/use-user";
import { useNotificationCount } from "@/features/dashboard/components/NotificationsFeed";

export default function Topbar() {
  const user = useUser();

  const email = user?.email || "—";
  const name = user?.user_metadata?.full_name || "Admin";
  const initials = name
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const t = useTranslations();
  const locale = useLocale();
  const isRtl = locale === "ar";
  const notificationCount = useNotificationCount();
  const queryClient = useQueryClient();

  // Full reload after sign-out so the proxy sees no session and every cached query is dropped.
  const signOut = async () => {
    await supabase.auth.signOut();
    queryClient.clear();
    window.location.assign(`/${locale}/login`);
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-20 flex h-14 shrink-0 items-center gap-3 border-b border-border/60 bg-background/75 px-4 py-2 backdrop-blur-xl",
        "shadow-[0_10px_30px_-22px_rgba(23,19,14,0.35)] md:h-16 md:gap-4 md:px-8",
      )}
    >
      <SidebarTrigger className="md:-ms-1" aria-label={t("topbar.toggleSidebar")} />

      <div className="relative min-w-0 flex-1 md:max-w-md lg:max-w-lg">
        <Search
          className="pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          style={isRtl ? { right: "0.75rem" } : { left: "0.75rem" }}
          aria-hidden
        />
        <Input
          type="search"
          placeholder={t("common.search")}
          className="h-10 rounded-full border border-border/70 bg-card/70 text-sm shadow-none ring-0 transition-[background-color,box-shadow,border-color] placeholder:text-muted-foreground/70 focus-visible:border-gold focus-visible:bg-background focus-visible:ring-4 focus-visible:ring-gold/15"
          style={isRtl ? { paddingRight: "2.5rem" } : { paddingLeft: "2.5rem" }}
          aria-label={t("common.search")}
        />
      </div>

      <div className="ms-auto flex items-center gap-1.5 md:gap-2">
        <LanguageSelector />
        <ThemeToggle />
        <Button
          variant="ghost"
          size="icon"
          className="relative size-10 rounded-full text-muted-foreground hover:bg-muted/80 hover:text-foreground"
          aria-label={t("common.notifications")}
          asChild
        >
          <Link href={`/${locale}/dashboard/notifications`}>
            <Bell className="size-4.5" />
            {notificationCount > 0 && (
              <span className="absolute end-2 top-2 size-2 rounded-full bg-gold shadow-sm ring-2 ring-background" />
            )}
          </Link>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              className="relative size-10 rounded-full p-0 ring-offset-background hover:bg-muted/80 focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={t("common.profile")}
            >
              <Avatar className="size-10 border border-gold/40 shadow-sm">
                <AvatarFallback className="bg-ink text-sm font-semibold text-gold">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-56 rounded-xl p-1 shadow-lg"
          >
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium">
                  {name}
                  {/* {t("topbar.adminUser")} */}
                </span>
                <span className="text-xs text-muted-foreground">{email}</span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="cursor-pointer rounded-lg">
              <Link href={`/${locale}/dashboard/profile`}>{t("common.profile")}</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="cursor-pointer rounded-lg">
              <Link href={`/${locale}/dashboard/settings`}>{t("common.settings")}</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={signOut}
              className="cursor-pointer rounded-lg text-destructive focus:text-destructive"
            >
              {t("topbar.logout")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
