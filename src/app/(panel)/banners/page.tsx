import type { Metadata } from "next";
import { AccessDenied } from "@/components/common/AccessDenied";
import { requireModulePage } from "@/lib/permissions";
import { listBanners } from "@/services/banners";
import { BannersClient } from "./BannersClient";

export const metadata: Metadata = { title: "Banners" };

export default async function BannersPage() {
  const access = await requireModulePage("banners");
  if (!access.allowed) {
    return <AccessDenied role={access.admin.role} moduleName="Banners" />;
  }

  const banners = await listBanners();
  return <BannersClient banners={banners} />;
}
