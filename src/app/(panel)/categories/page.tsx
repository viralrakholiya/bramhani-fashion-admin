import type { Metadata } from "next";
import { AccessDenied } from "@/components/common/AccessDenied";
import { requireModulePage } from "@/lib/permissions";
import { listCategories } from "@/services/categories";
import { CategoriesClient } from "./CategoriesClient";

export const metadata: Metadata = {
  title: "Categories",
};

export default async function CategoriesPage() {
  const access = await requireModulePage("categories");
  if (!access.allowed) {
    return <AccessDenied role={access.admin.role} moduleName="Categories" />;
  }

  const categories = await listCategories();

  return <CategoriesClient categories={categories} />;
}
