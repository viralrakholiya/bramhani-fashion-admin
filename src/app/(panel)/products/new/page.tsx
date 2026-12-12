import type { Metadata } from "next";
import { AccessDenied } from "@/components/common/AccessDenied";
import { ProductForm } from "@/components/products/ProductForm";
import { requireModulePage } from "@/lib/permissions";
import { listCategories } from "@/services/categories";
import { listCollections } from "@/services/collections";

export const metadata: Metadata = {
  title: "New Product",
};

export default async function NewProductPage() {
  const access = await requireModulePage("products");
  if (!access.allowed) {
    return <AccessDenied role={access.admin.role} moduleName="Products" />;
  }

  const [categories, collections] = await Promise.all([
    listCategories(),
    listCollections(),
  ]);

  return <ProductForm categories={categories} collections={collections} />;
}
