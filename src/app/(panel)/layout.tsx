import type { ReactNode } from "react";
import { PanelShell } from "@/components/layout/PanelShell";
import { getVisibleNavItems } from "@/config/navigation";
import {
  getDefaultRouteForRole,
  requireSessionAdmin,
} from "@/lib/permissions";
import { getStoreBranding } from "@/services/site-meta";

export default async function PanelLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [admin, branding] = await Promise.all([
    requireSessionAdmin(),
    getStoreBranding(),
  ]);

  const navItems = getVisibleNavItems(admin.role);
  const homeHref = getDefaultRouteForRole(admin.role);

  return (
    <PanelShell
      admin={{
        name: admin.name,
        email: admin.email,
        role: admin.role,
      }}
      storeName={branding.name}
      navItems={navItems}
      homeHref={homeHref}
    >
      {children}
    </PanelShell>
  );
}
