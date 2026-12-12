"use client";

import * as React from "react";
import type { NavItem } from "@/config/navigation";
import type { SessionRole } from "@/lib/session-token";
import { Sidebar } from "./Sidebar";
import { MobileNav } from "./MobileNav";
import { Topbar } from "./Topbar";
import { Breadcrumbs } from "./Breadcrumbs";

interface PanelShellProps {
  admin: {
    name: string;
    email: string;
    role: SessionRole;
  };
  storeName: string;
  navItems: NavItem[];
  homeHref: string;
  children: React.ReactNode;
}

const SIDEBAR_EVENT = "admin-sidebar-change";

function subscribeSidebar(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(SIDEBAR_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SIDEBAR_EVENT, callback);
  };
}

function getSidebarSnapshot(): boolean {
  return localStorage.getItem("admin_sidebar_collapsed") === "true";
}

export function PanelShell({
  admin,
  storeName,
  navItems,
  homeHref,
  children,
}: PanelShellProps) {
  const collapsed = React.useSyncExternalStore(
    subscribeSidebar,
    getSidebarSnapshot,
    () => false
  );
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const toggleCollapse = () => {
    const next = !collapsed;
    localStorage.setItem("admin_sidebar_collapsed", String(next));
    window.dispatchEvent(new Event(SIDEBAR_EVENT));
  };

  return (
    <div className="flex min-h-screen bg-admin-bg text-admin-fg">
      <Sidebar
        items={navItems}
        storeName={storeName}
        collapsed={collapsed}
        onToggleCollapse={toggleCollapse}
        homeHref={homeHref}
      />

      <MobileNav
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        items={navItems}
        storeName={storeName}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          admin={admin}
          navItems={navItems}
          onOpenMobileNav={() => setMobileOpen(true)}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 space-y-5">
          <Breadcrumbs homeHref={homeHref} />
          {children}
        </main>
      </div>
    </div>
  );
}
