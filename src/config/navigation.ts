import type { AdminModule } from "@/lib/route-permissions";
import type { SessionRole } from "@/lib/session-token";
import { canAccessModule } from "@/lib/route-permissions";

export type NavIconName =
  | "LayoutDashboard"
  | "ShoppingBag"
  | "Package"
  | "FolderTree"
  | "Layers"
  | "Users"
  | "Star"
  | "Ticket"
  | "Mail"
  | "Image"
  | "LayoutTemplate"
  | "Menu"
  | "FileText"
  | "MessageSquareQuote"
  | "Settings";

export interface NavItem {
  label: string;
  href: string;
  module: AdminModule;
  icon: NavIconName;
  group: "Overview" | "Catalog" | "Customers" | "Online Store" | "System";
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    href: "/",
    module: "dashboard",
    icon: "LayoutDashboard",
    group: "Overview",
  },
  {
    label: "Orders",
    href: "/orders",
    module: "orders",
    icon: "ShoppingBag",
    group: "Overview",
  },
  {
    label: "Products",
    href: "/products",
    module: "products",
    icon: "Package",
    group: "Catalog",
  },
  {
    label: "Categories",
    href: "/categories",
    module: "categories",
    icon: "FolderTree",
    group: "Catalog",
  },
  {
    label: "Collections",
    href: "/collections",
    module: "collections",
    icon: "Layers",
    group: "Catalog",
  },
  {
    label: "Customers",
    href: "/customers",
    module: "customers",
    icon: "Users",
    group: "Customers",
  },
  {
    label: "Reviews",
    href: "/reviews",
    module: "reviews",
    icon: "Star",
    group: "Customers",
  },
  {
    label: "Coupons",
    href: "/coupons",
    module: "coupons",
    icon: "Ticket",
    group: "Customers",
  },
  {
    label: "Subscribers",
    href: "/subscribers",
    module: "subscribers",
    icon: "Mail",
    group: "Customers",
  },
  {
    label: "Banners",
    href: "/banners",
    module: "banners",
    icon: "Image",
    group: "Online Store",
  },
  {
    label: "Homepage",
    href: "/homepage",
    module: "homepage",
    icon: "LayoutTemplate",
    group: "Online Store",
  },
  {
    label: "Menus",
    href: "/menus",
    module: "menus",
    icon: "Menu",
    group: "Online Store",
  },
  {
    label: "Pages",
    href: "/pages",
    module: "pages",
    icon: "FileText",
    group: "Online Store",
  },
  {
    label: "Testimonials",
    href: "/testimonials",
    module: "testimonials",
    icon: "MessageSquareQuote",
    group: "Online Store",
  },
  {
    label: "Settings",
    href: "/settings",
    module: "settings",
    icon: "Settings",
    group: "System",
  },
];

export function getVisibleNavItems(role: SessionRole): NavItem[] {
  return NAV_ITEMS.filter((item) => canAccessModule(role, item.module));
}
