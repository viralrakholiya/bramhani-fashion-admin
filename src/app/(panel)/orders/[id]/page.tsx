import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccessDenied } from "@/components/common/AccessDenied";
import { canAccessModule, requireModulePage } from "@/lib/permissions";
import { getOrderById } from "@/services/orders";
import { getStoreBranding } from "@/services/site-meta";
import { OrderDetailClient } from "./OrderDetailClient";

export const metadata: Metadata = {
  title: "Order Details",
};

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const access = await requireModulePage("orders");
  if (!access.allowed) {
    return <AccessDenied role={access.admin.role} moduleName="Orders" />;
  }

  const { id } = await params;
  const [order, branding] = await Promise.all([
    getOrderById(id),
    getStoreBranding(),
  ]);

  if (!order) {
    notFound();
  }

  return (
    <OrderDetailClient
      order={order}
      branding={branding}
      canViewCustomerLink={canAccessModule(access.admin.role, "customers")}
    />
  );
}
