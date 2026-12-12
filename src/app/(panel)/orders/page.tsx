import type { Metadata } from "next";
import type {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from "@prisma/client";
import { AccessDenied } from "@/components/common/AccessDenied";
import { requireModulePage } from "@/lib/permissions";
import { listOrders, type OrderListFilters } from "@/services/orders";
import { getStoreBranding } from "@/services/site-meta";
import { OrdersClient } from "./OrdersClient";

export const metadata: Metadata = {
  title: "Orders",
};

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string;
    status?: string;
    paymentStatus?: string;
    paymentMethod?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: string;
  }>;
}) {
  const access = await requireModulePage("orders");
  if (!access.allowed) {
    return <AccessDenied role={access.admin.role} moduleName="Orders" />;
  }

  const sp = await searchParams;
  const filters: OrderListFilters = {
    search: sp.search ?? "",
    status: (sp.status as OrderStatus | "all") ?? "all",
    paymentStatus: (sp.paymentStatus as PaymentStatus | "all") ?? "all",
    paymentMethod: (sp.paymentMethod as PaymentMethod | "all") ?? "all",
    dateFrom: sp.dateFrom ?? "",
    dateTo: sp.dateTo ?? "",
    page: Math.max(1, Number(sp.page) || 1),
    pageSize: 20,
  };

  const [orderPage, branding] = await Promise.all([
    listOrders(filters),
    getStoreBranding(),
  ]);

  return (
    <OrdersClient
      items={orderPage.items}
      total={orderPage.total}
      page={orderPage.page}
      pageSize={orderPage.pageSize}
      pageCount={orderPage.pageCount}
      filters={filters}
      currency={branding.currency}
    />
  );
}
