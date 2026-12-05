export const RESOURCES = [
  "dashboard",
  "analytics",
  "products",
  "categories",
  "orders",
  "customers",
  "notifications",
  "settings",
  "store",
  "profile",
  "appointments",
  "ehr",
  "roles",
] as const;

export const ACTIONS = ["view", "create", "update", "delete", "manage"] as const;

export type Resource = (typeof RESOURCES)[number];
export type Action = (typeof ACTIONS)[number];
export type Permission = `${Resource}:${Action}`;
export type Role = "admin" | "manager" | "viewer";

const ALL = (resource: Resource): Permission[] =>
  ACTIONS.map((action) => `${resource}:${action}` as Permission);

export const ROLE_PERMISSIONS: Record<Role, Set<Permission>> = {
  admin: new Set(
    RESOURCES.flatMap((resource) => ALL(resource)),
  ),
  manager: new Set<Permission>([
    "dashboard:view",
    "analytics:view",
    "products:view",
    "products:create",
    "products:update",
    "categories:view",
    "categories:create",
    "categories:update",
    "orders:view",
    "orders:update",
    "customers:view",
    "customers:update",
    "notifications:view",
    "profile:view",
    "profile:update",
    "settings:view",
    "store:view",
    "store:update",
  ]),
  viewer: new Set<Permission>([
    "dashboard:view",
    "analytics:view",
    "products:view",
    "categories:view",
    "orders:view",
    "customers:view",
    "notifications:view",
    "profile:view",
  ]),
};

export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].has(permission);
}
