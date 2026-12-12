"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  FolderTree,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  Mail,
  Menu,
  MessageSquareQuote,
  Package,
  Settings,
  ShoppingBag,
  Star,
  Store,
  Ticket,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { NavIconName, NavItem } from "@/config/navigation";

const ICON_MAP: Record<NavIconName, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  ShoppingBag,
  Package,
  FolderTree,
  Layers,
  Users,
  Star,
  Ticket,
  Mail,
  Image: ImageIcon,
  LayoutTemplate,
  Menu,
  FileText,
  MessageSquareQuote,
  Settings,
};

export function NavIcon({
  name,
  className,
}: {
  name: NavIconName;
  className?: string;
}) {
  const Icon = ICON_MAP[name];
  return <Icon className={className} aria-hidden="true" />;
}

interface SidebarProps {
  items: NavItem[];
  storeName: string;
  collapsed: boolean;
  onToggleCollapse: () => void;
  homeHref: string;
}

export function Sidebar({
  items,
  storeName,
  collapsed,
  onToggleCollapse,
  homeHref,
}: SidebarProps) {
  const pathname = usePathname();

  const grouped = React.useMemo(() => {
    const groups: Array<{ name: NavItem["group"]; items: NavItem[] }> = [];
    for (const item of items) {
      let bucket = groups.find((g) => g.name === item.group);
      if (!bucket) {
        bucket = { name: item.group, items: [] };
        groups.push(bucket);
      }
      bucket.items.push(item);
    }
    return groups;
  }, [items]);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <aside
      aria-label="Primary navigation"
      className={cn(
        "no-print hidden lg:flex lg:flex-col lg:shrink-0 border-r border-admin-border bg-admin-sidebar transition-[width] duration-200 ease-out",
        collapsed ? "w-[70px]" : "w-64"
      )}
    >
      <div className="flex h-14 items-center justify-between border-b border-admin-border px-3.5">
        <Link
          href={homeHref}
          className="flex items-center gap-2.5 overflow-hidden rounded-admin-md py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-ring"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-admin-md bg-admin-primary text-admin-primary-fg shadow-admin-sm">
            <Store className="h-4 w-4" aria-hidden="true" />
          </span>
          {!collapsed && (
            <span className="truncate text-sm font-semibold text-admin-fg">
              {storeName}
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-admin-sm text-admin-fg-muted transition-colors hover:bg-admin-surface-hover hover:text-admin-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-ring cursor-pointer"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
        {grouped.map((group) => (
          <div key={group.name} className="space-y-1">
            {!collapsed && (
              <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-admin-fg-subtle">
                {group.name}
              </p>
            )}
            {group.items.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex items-center gap-2.5 rounded-admin-md px-2.5 py-2 text-sm transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-ring",
                    collapsed && "justify-center px-0",
                    active
                      ? "bg-admin-sidebar-active font-medium text-admin-fg"
                      : "text-admin-fg-muted hover:bg-admin-surface-hover hover:text-admin-fg"
                  )}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-admin-primary"
                    />
                  )}
                  <NavIcon
                    name={item.icon}
                    className={cn(
                      "h-4 w-4 shrink-0",
                      active
                        ? "text-admin-fg"
                        : "text-admin-fg-subtle group-hover:text-admin-fg"
                    )}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}
