import type { Metadata } from "next";
import { AccessDenied } from "@/components/common/AccessDenied";
import { requireModulePage } from "@/lib/permissions";
import { listCustomers } from "@/services/customers";
import { getStoreBranding } from "@/services/site-meta";
import { CustomersClient } from "./CustomersClient";

export const metadata: Metadata = {
  title: "Customers",
};

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; page?: string }>;
}) {
  const access = await requireModulePage("customers");
  if (!access.allowed) {
    return <AccessDenied role={access.admin.role} moduleName="Customers" />;
  }

  const sp = await searchParams;
  const search = sp.search ?? "";
  const page = Math.max(1, Number(sp.page) || 1);

  const [customerPage, branding] = await Promise.all([
    listCustomers({ search, page, pageSize: 20 }),
    getStoreBranding(),
  ]);

  return (
    <CustomersClient
      items={customerPage.items}
      total={customerPage.total}
      page={customerPage.page}
      pageSize={customerPage.pageSize}
      pageCount={customerPage.pageCount}
      search={search}
      currency={branding.currency}
    />
  );
}
