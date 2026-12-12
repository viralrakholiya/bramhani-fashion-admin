import type { Metadata } from "next";
import { AccessDenied } from "@/components/common/AccessDenied";
import { requireModulePage } from "@/lib/permissions";
import { listMenus } from "@/services/menus";
import { MenusClient } from "./MenusClient";

export const metadata: Metadata = { title: "Navigation Menus" };

export default async function MenusPage() {
  const access = await requireModulePage("menus");
  if (!access.allowed) {
    return (
      <AccessDenied role={access.admin.role} moduleName="Navigation Menus" />
    );
  }

  const menus = await listMenus();
  return <MenusClient menus={menus} />;
}
