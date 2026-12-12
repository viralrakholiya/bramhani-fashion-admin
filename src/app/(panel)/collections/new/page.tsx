import type { Metadata } from "next";
import { AccessDenied } from "@/components/common/AccessDenied";
import { requireModulePage } from "@/lib/permissions";
import { listCatalogProductsForPicker } from "@/services/collections";
import { getStoreBranding } from "@/services/site-meta";
import { CollectionForm } from "../CollectionForm";

export const metadata: Metadata = { title: "New Collection" };

export default async function NewCollectionPage() {
  const access = await requireModulePage("collections");
  if (!access.allowed) {
    return <AccessDenied role={access.admin.role} moduleName="Collections" />;
  }

  const [products, branding] = await Promise.all([
    listCatalogProductsForPicker(),
    getStoreBranding(),
  ]);

  return <CollectionForm products={products} currency={branding.currency} />;
}
