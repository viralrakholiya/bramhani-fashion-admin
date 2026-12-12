import type { Metadata } from "next";
import { AccessDenied } from "@/components/common/AccessDenied";
import { requireModulePage } from "@/lib/permissions";
import { listCategories } from "@/services/categories";
import { listCollections } from "@/services/collections";
import { listProducts, type ProductListFilters } from "@/services/products";
import { getStoreBranding } from "@/services/site-meta";
import { ProductsClient } from "./ProductsClient";

export const metadata: Metadata = {
  title: "Products",
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string;
    category?: string;
    status?: string;
    stock?: string;
    page?: string;
  }>;
}) {
  const access = await requireModulePage("products");
  if (!access.allowed) {
    return <AccessDenied role={access.admin.role} moduleName="Products" />;
  }

  const sp = await searchParams;
  const filters: ProductListFilters = {
    search: sp.search ?? "",
    categoryId: sp.category ?? "all",
    status: (sp.status as ProductListFilters["status"]) ?? "all",
    stock: (sp.stock as ProductListFilters["stock"]) ?? "all",
    page: Math.max(1, Number(sp.page) || 1),
    pageSize: 20,
  };

  const [productPage, categories, collections, branding] = await Promise.all([
    listProducts(filters),
    listCategories(),
    listCollections(),
    getStoreBranding(),
  ]);

  return (
    <ProductsClient
      items={productPage.items}
      total={productPage.total}
      page={productPage.page}
      pageSize={productPage.pageSize}
      pageCount={productPage.pageCount}
      filters={filters}
      categories={categories}
      collections={collections}
      currency={branding.currency}
    />
  );
}
