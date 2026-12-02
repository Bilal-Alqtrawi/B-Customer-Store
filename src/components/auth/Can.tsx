"use client";

import type { ReactNode } from "react";
import type { Permission } from "@/features/auth/permissions";
import { usePermission } from "@/hooks/use-permission";

type Props = {
  permission: Permission;
  children: ReactNode;
  fallback?: ReactNode;
};

export function Can({ permission, children, fallback = null }: Props) {
  const allowed = usePermission(permission);
  return <>{allowed ? children : fallback}</>;
}
