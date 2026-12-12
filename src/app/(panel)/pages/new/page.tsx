import type { Metadata } from "next";
import { AccessDenied } from "@/components/common/AccessDenied";
import { requireModulePage } from "@/lib/permissions";
import { PageForm } from "../PageForm";

export const metadata: Metadata = { title: "New Page" };

export default async function NewStaticPage() {
  const access = await requireModulePage("pages");
  if (!access.allowed) {
    return <AccessDenied role={access.admin.role} moduleName="Pages" />;
  }
  return <PageForm />;
}
