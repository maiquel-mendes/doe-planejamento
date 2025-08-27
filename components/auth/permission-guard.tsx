"use client";

import { ShieldX } from "lucide-react";
import type { ReactNode } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { usePermissions } from "@/hooks/use-permissions";
import type { Permission } from "@/types/permissions";
import { useAuth } from "@/contexts/auth-context";

interface PermissionGuardProps {
  children: ReactNode;
  permission?: Permission;
  permissions?: Permission[];
  requireAll?: boolean;
  fallback?: ReactNode;
  showError?: boolean;
}

export function PermissionGuard({
  children,
  permission,
  permissions = [],
  requireAll = false,
  fallback,
  showError = true,
}: PermissionGuardProps) {
  const { user } = useAuth();
  const { can, canAny, canAll } = usePermissions();

  if (!user) {
    return showError ? (
      <Alert variant="destructive">
        <ShieldX className="h-4 w-4" />
        <AlertDescription>
          Você precisa estar logado para acessar este conteúdo.
        </AlertDescription>
      </Alert>
    ) : null;
  }

  let hasAccess = false;

  if (permission) {
    hasAccess = can(permission);
  } else if (permissions.length > 0) {
    hasAccess = requireAll
      ? canAll(permissions)
      : canAny(permissions);
  } else {
    hasAccess = true; // No permissions required
  }

  if (!hasAccess) {
    if (fallback) {
      return <>{fallback}</>;
    }

    return showError ? (
      <Alert variant="destructive">
        <ShieldX className="h-4 w-4" />
        <AlertDescription>
          Você não tem permissão para acessar este conteúdo. Entre em contato
          com o administrador se necessário.
        </AlertDescription>
      </Alert>
    ) : null;
  }

  return <>{children}</>;
}
