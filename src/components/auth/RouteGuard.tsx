"use client";

import type { ReactNode } from "react";
import type { Permission } from "@/features/auth/permissions";
import { usePermission } from "@/hooks/use-permission";
import { ErrorState } from "@/components/shared/error-state";

type Props = {
  permission: Permission;
  children: ReactNode;
};

export function RouteGuard({ permission, children }: Props) {
  const allowed = usePermission(permission);

  if (!allowed) {
    return (
      <ErrorState
        title="Access denied"
        message="Your current role does not allow access to this page."
      />
    );
  }

  return <>{children}</>;
}
