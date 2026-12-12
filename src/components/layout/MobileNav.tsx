"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Store } from "lucide-react";
import { Drawer } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { NavItem } from "@/config/navigation";
import { NavIcon } from "./Sidebar";

interface MobileNavProps {
  open: boolean;
  onClose: () => void;
  items: NavItem[];
  storeName: string;
}

export function MobileNav({
  open,
  onClose,
  items,
  storeName,
}: MobileNavProps) {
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
    <Drawer
      open={open}
      onClose={onClose}
      side="left"
      title={storeName}
      description="Store management navigation"
      className="max-w-xs"
    >
      <div className="mb-4 flex items-center gap-2.5 rounded-admin-md bg-admin-surface-muted px-3 py-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-admin-sm bg-admin-primary text-admin-primary-fg">
          <Store className="h-4 w-4" aria-hidden="true" />
        </span>
        <span className="text-sm font-semibold text-admin-fg truncate">
          {storeName}
        </span>
      </div>

      <nav className="space-y-5" aria-label="Mobile navigation">
        {grouped.map((group) => (
          <div key={group.name} className="space-y-1">
            <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-admin-fg-subtle">
              {group.name}
            </p>
            {group.items.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-admin-md px-2.5 py-2 text-sm transition-colors",
                    active
                      ? "bg-admin-sidebar-active font-medium text-admin-fg"
                      : "text-admin-fg-muted hover:bg-admin-surface-hover hover:text-admin-fg"
                  )}
                >
                  <NavIcon name={item.icon} className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </Drawer>
  );
}
