import type { Metadata } from "next";
import { AccessDenied } from "@/components/common/AccessDenied";
import { requireModulePage } from "@/lib/permissions";
import {
  getHomepageBuilderReferences,
  listHomeSections,
} from "@/services/homepage";
import { HomepageClient } from "./HomepageClient";

export const metadata: Metadata = { title: "Homepage Builder" };

export default async function HomepagePage() {
  const access = await requireModulePage("homepage");
  if (!access.allowed) {
    return (
      <AccessDenied role={access.admin.role} moduleName="Homepage Builder" />
    );
  }

  const [sections, refs] = await Promise.all([
    listHomeSections(),
    getHomepageBuilderReferences(),
  ]);

  const stateKey = sections
    .map((s) => `${s.id}:${s.sortOrder}:${s.isActive}:${JSON.stringify(s.config)}`)
    .join("|");

  return <HomepageClient key={stateKey} initialSections={sections} refs={refs} />;
}
