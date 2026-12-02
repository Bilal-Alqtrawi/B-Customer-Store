"use client";

import { hasPermission, type Permission } from "@/features/auth/permissions";
import { useUserSettingsStore } from "@/store/user-settings-store";

export function usePermission(permission: Permission): boolean {
  const role = useUserSettingsStore((s) => s.role);
  return hasPermission(role, permission);
}
