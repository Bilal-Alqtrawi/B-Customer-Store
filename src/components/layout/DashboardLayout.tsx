"use client";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { NewOrdersListener } from "@/features/orders/live/NewOrdersListener";

import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <SidebarProvider>
      <NewOrdersListener />
      <Sidebar />
      <SidebarInset
        className={cn(
          "min-h-svh bg-background/85 backdrop-blur-sm dark:bg-background/95",
          "md:peer-data-[variant=inset]:shadow-[0_1px_3px_-1px_rgba(23,19,14,0.08)]",
        )}
      >
        <Topbar />
        <div
          data-admin-main
          className={cn(
            "flex flex-1 flex-col gap-8 overflow-auto p-4 pb-10 md:p-8 md:pb-12",
            "motion-safe:transition-[padding] motion-reduce:transition-none",
          )}
        >
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
