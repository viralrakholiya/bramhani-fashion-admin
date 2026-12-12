import type { Metadata } from "next";
import { AccessDenied } from "@/components/common/AccessDenied";
import { requireModulePage } from "@/lib/permissions";
import { listSubscribers } from "@/services/subscribers";
import { SubscribersClient } from "./SubscribersClient";

export const metadata: Metadata = { title: "Subscribers" };

export default async function SubscribersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; page?: string }>;
}) {
  const access = await requireModulePage("subscribers");
  if (!access.allowed) {
    return (
      <AccessDenied role={access.admin.role} moduleName="Subscribers" />
    );
  }

  const sp = await searchParams;
  const search = sp.search ?? "";
  const page = Math.max(1, Number(sp.page) || 1);

  const subPage = await listSubscribers({ search, page, pageSize: 25 });

  return (
    <SubscribersClient
      items={subPage.items}
      total={subPage.total}
      page={subPage.page}
      pageSize={subPage.pageSize}
      pageCount={subPage.pageCount}
      search={search}
    />
  );
}
