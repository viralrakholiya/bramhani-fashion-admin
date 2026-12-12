import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccessDenied } from "@/components/common/AccessDenied";
import { ProductForm } from "@/components/products/ProductForm";
import { requireModulePage } from "@/lib/permissions";
import { listCategories } from "@/services/categories";
import { listCollections } from "@/services/collections";
import { getProductById } from "@/services/products";

export const metadata: Metadata = {
  title: "Edit Product",
};

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const access = await requireModulePage("products");
  if (!access.allowed) {
    return <AccessDenied role={access.admin.role} moduleName="Products" />;
  }

  const { id } = await params;
  const [product, categories, collections] = await Promise.all([
    getProductById(id),
    listCategories(),
    listCollections(),
  ]);

  if (!product) {
    notFound();
  }

  return (
    <ProductForm
      key={product.updatedAt}
      initial={product}
      categories={categories}
      collections={collections}
    />
  );
}
