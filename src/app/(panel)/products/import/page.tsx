import type { Metadata } from "next";
import { AccessDenied } from "@/components/common/AccessDenied";
import { requireModulePage } from "@/lib/permissions";
import { ImportClient } from "./ImportClient";

export const metadata: Metadata = {
  title: "Import Products",
};

export default async function ImportProductsPage() {
  const access = await requireModulePage("products");
  if (!access.allowed) {
    return <AccessDenied role={access.admin.role} moduleName="Products" />;
  }

  return <ImportClient />;
}
