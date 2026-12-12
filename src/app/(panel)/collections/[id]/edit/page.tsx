import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccessDenied } from "@/components/common/AccessDenied";
import { requireModulePage } from "@/lib/permissions";
import {
  getCollectionById,
  listCatalogProductsForPicker,
} from "@/services/collections";
import { getStoreBranding } from "@/services/site-meta";
import { CollectionForm } from "../../CollectionForm";

export const metadata: Metadata = { title: "Edit Collection" };

export default async function EditCollectionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const access = await requireModulePage("collections");
  if (!access.allowed) {
    return <AccessDenied role={access.admin.role} moduleName="Collections" />;
  }

  const { id } = await params;
  const [collection, products, branding] = await Promise.all([
    getCollectionById(id),
    listCatalogProductsForPicker(),
    getStoreBranding(),
  ]);

  if (!collection) {
    notFound();
  }

  return (
    <CollectionForm
      initial={collection}
      products={products}
      currency={branding.currency}
    />
  );
}
