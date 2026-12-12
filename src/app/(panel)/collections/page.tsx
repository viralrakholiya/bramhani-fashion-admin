import type { Metadata } from "next";
import { AccessDenied } from "@/components/common/AccessDenied";
import { requireModulePage } from "@/lib/permissions";
import { listCollections } from "@/services/collections";
import { CollectionsClient } from "./CollectionsClient";

export const metadata: Metadata = { title: "Collections" };

export default async function CollectionsPage() {
  const access = await requireModulePage("collections");
  if (!access.allowed) {
    return <AccessDenied role={access.admin.role} moduleName="Collections" />;
  }

  const collections = await listCollections();
  return <CollectionsClient collections={collections} />;
}
