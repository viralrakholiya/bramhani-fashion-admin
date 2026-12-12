"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Home } from "lucide-react";

const SEGMENT_LABELS: Record<string, string> = {
  products: "Products",
  categories: "Categories",
  collections: "Collections",
  orders: "Orders",
  customers: "Customers",
  reviews: "Reviews",
  coupons: "Coupons",
  banners: "Banners",
  homepage: "Homepage",
  menus: "Menus",
  pages: "Pages",
  testimonials: "Testimonials",
  subscribers: "Subscribers",
  settings: "Settings",
  profile: "Profile & Security",
  new: "New",
  edit: "Edit",
  import: "Bulk Import",
};

export function Breadcrumbs({ homeHref = "/" }: { homeHref?: string }) {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length === 0) {
    return (
      <nav aria-label="Breadcrumb" className="no-print flex items-center gap-1.5 text-xs text-admin-fg-muted">
        <Home className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="font-medium text-admin-fg">Dashboard</span>
      </nav>
    );
  }

  return (
    <nav
      aria-label="Breadcrumb"
      className="no-print flex flex-wrap items-center gap-1.5 text-xs text-admin-fg-muted"
    >
      <Link
        href={homeHref}
        className="inline-flex items-center gap-1 rounded-admin-sm px-1 py-0.5 transition-colors hover:bg-admin-surface-hover hover:text-admin-fg"
      >
        <Home className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Home</span>
      </Link>
      {segments.map((seg, idx) => {
        const href = `/${segments.slice(0, idx + 1).join("/")}`;
        const isLast = idx === segments.length - 1;
        const label =
          SEGMENT_LABELS[seg] ??
          decodeURIComponent(seg).replace(/-/g, " ");

        return (
          <span key={href} className="inline-flex items-center gap-1.5">
            <ChevronRight className="h-3.5 w-3.5 text-admin-fg-subtle" aria-hidden="true" />
            {isLast ? (
              <span className="font-medium text-admin-fg capitalize">
                {label}
              </span>
            ) : (
              <Link
                href={href}
                className="rounded-admin-sm px-1 py-0.5 capitalize transition-colors hover:bg-admin-surface-hover hover:text-admin-fg"
              >
                {label}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
