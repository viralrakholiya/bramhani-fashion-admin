import type { Metadata } from "next";
import { AccessDenied } from "@/components/common/AccessDenied";
import { requireModulePage } from "@/lib/permissions";
import { listPages } from "@/services/pages";
import { PagesClient } from "./PagesClient";

export const metadata: Metadata = { title: "Pages" };

export default async function PagesListPage() {
  const access = await requireModulePage("pages");
  if (!access.allowed) {
    return <AccessDenied role={access.admin.role} moduleName="Pages" />;
  }

  const pages = await listPages();
  return <PagesClient pages={pages} />;
}
