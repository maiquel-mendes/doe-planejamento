import { useAuth } from '@/contexts/auth-context';
import { hasPermission, hasAnyPermission, hasAllPermissions } from '@/lib/permissions';
import type { Permission } from '@/types/permissions';

export const usePermissions = () => {
  const { user } = useAuth();
  const userRole = user?.role || 'user'; // Default to 'user' as the lowest valid role

  return {
    can: (permission: Permission) => hasPermission(userRole, permission),
    canAny: (permissions: Permission[]) => hasAnyPermission(userRole, permissions),
    canAll: (permissions: Permission[]) => hasAllPermissions(userRole, permissions),
    userRole,
  };
};