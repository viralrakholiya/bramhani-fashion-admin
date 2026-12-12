import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccessDenied } from "@/components/common/AccessDenied";
import { requireModulePage } from "@/lib/permissions";
import { getPageById } from "@/services/pages";
import { PageForm } from "../../PageForm";

export const metadata: Metadata = { title: "Edit Page" };

export default async function EditStaticPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const access = await requireModulePage("pages");
  if (!access.allowed) {
    return <AccessDenied role={access.admin.role} moduleName="Pages" />;
  }

  const { id } = await params;
  const page = await getPageById(id);
  if (!page) {
    notFound();
  }

  return <PageForm initial={page} />;
}
