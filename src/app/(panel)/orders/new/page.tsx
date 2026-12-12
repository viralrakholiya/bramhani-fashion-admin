import type { Metadata } from "next";
import { AccessDenied } from "@/components/common/AccessDenied";
import { requireModulePage } from "@/lib/permissions";
import { getManualOrderFormData } from "@/services/orders";
import { getStoreBranding } from "@/services/site-meta";
import { ManualOrderClient } from "./ManualOrderClient";

export const metadata: Metadata = {
  title: "Create Manual Order",
};

export default async function NewManualOrderPage() {
  const access = await requireModulePage("orders");
  if (!access.allowed) {
    return <AccessDenied role={access.admin.role} moduleName="Orders" />;
  }

  const [formData, branding] = await Promise.all([
    getManualOrderFormData(),
    getStoreBranding(),
  ]);

  return (
    <ManualOrderClient
      variants={formData.variants}
      customers={formData.customers}
      currency={branding.currency}
    />
  );
}
