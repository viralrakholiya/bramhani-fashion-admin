import type { SessionRole } from "./session-token";

export type AdminModule =
  | "dashboard"
  | "products"
  | "categories"
  | "collections"
  | "orders"
  | "customers"
  | "reviews"
  | "coupons"
  | "banners"
  | "homepage"
  | "menus"
  | "pages"
  | "testimonials"
  | "subscribers"
  | "settings"
  | "admins"
  | "profile";

const OWNER_MODULES: readonly AdminModule[] = [
  "dashboard",
  "products",
  "categories",
  "collections",
  "orders",
  "customers",
  "reviews",
  "coupons",
  "banners",
  "homepage",
  "menus",
  "pages",
  "testimonials",
  "subscribers",
  "settings",
  "admins",
  "profile",
];

const MANAGER_MODULES: readonly AdminModule[] = [
  "dashboard",
  "products",
  "categories",
  "collections",
  "orders",
  "customers",
  "reviews",
  "coupons",
  "banners",
  "homepage",
  "menus",
  "pages",
  "testimonials",
  "subscribers",
  "profile",
];

const STAFF_MODULES: readonly AdminModule[] = [
  "products",
  "orders",
  "profile",
];

const ROLE_MODULE_MAP: Record<SessionRole, ReadonlySet<AdminModule>> = {
  OWNER: new Set(OWNER_MODULES),
  MANAGER: new Set(MANAGER_MODULES),
  STAFF: new Set(STAFF_MODULES),
};

const ROUTE_TO_MODULE: Array<{ prefix: string; module: AdminModule }> = [
  { prefix: "/products", module: "products" },
  { prefix: "/categories", module: "categories" },
  { prefix: "/collections", module: "collections" },
  { prefix: "/orders", module: "orders" },
  { prefix: "/customers", module: "customers" },
  { prefix: "/reviews", module: "reviews" },
  { prefix: "/coupons", module: "coupons" },
  { prefix: "/banners", module: "banners" },
  { prefix: "/homepage", module: "homepage" },
  { prefix: "/menus", module: "menus" },
  { prefix: "/pages", module: "pages" },
  { prefix: "/testimonials", module: "testimonials" },
  { prefix: "/subscribers", module: "subscribers" },
  { prefix: "/settings", module: "settings" },
  { prefix: "/profile", module: "profile" },
];

export function canAccessModule(role: SessionRole, module: AdminModule): boolean {
  return ROLE_MODULE_MAP[role].has(module);
}

export function resolveModuleFromPath(pathname: string): AdminModule | null {
  if (pathname === "/") return "dashboard";
  const match = ROUTE_TO_MODULE.find(
    (item) => pathname === item.prefix || pathname.startsWith(`${item.prefix}/`)
  );
  return match?.module ?? null;
}

export function canAccessPath(role: SessionRole, pathname: string): boolean {
  const mod = resolveModuleFromPath(pathname);
  if (!mod) return true;
  return canAccessModule(role, mod);
}

export function getDefaultRouteForRole(role: SessionRole): string {
  return role === "STAFF" ? "/orders" : "/";
}
