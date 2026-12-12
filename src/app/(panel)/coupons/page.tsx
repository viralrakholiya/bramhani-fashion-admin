import type { Metadata } from "next";
import { AccessDenied } from "@/components/common/AccessDenied";
import { requireModulePage } from "@/lib/permissions";
import { listCoupons } from "@/services/coupons";
import { getStoreBranding } from "@/services/site-meta";
import { CouponsClient } from "./CouponsClient";

export const metadata: Metadata = {
  title: "Coupons",
};

export default async function CouponsPage() {
  const access = await requireModulePage("coupons");
  if (!access.allowed) {
    return <AccessDenied role={access.admin.role} moduleName="Coupons" />;
  }

  const [coupons, branding] = await Promise.all([
    listCoupons(),
    getStoreBranding(),
  ]);

  return <CouponsClient coupons={coupons} currency={branding.currency} />;
}
